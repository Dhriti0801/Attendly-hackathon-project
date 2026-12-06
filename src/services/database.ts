import type { AttendanceRecord } from '../types/attendance';
import type { AttendanceSession, TeacherSessionSecrets, UserProfile } from '../types/session';

const DB_NAME = 'attendly-offline-db';
const DB_VERSION = 1;

export interface OtpAttemptState {
  key: string; // `${studentId}::${sessionId}`
  attempts: number;
  lockedUntil: number;
  lastAttemptAt: number;
}

class AttendlyIndexedDB {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private open(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('profiles')) {
          db.createObjectStore('profiles', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('sessions')) {
          db.createObjectStore('sessions', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('teacherSecrets')) {
          db.createObjectStore('teacherSecrets', { keyPath: 'sessionId' });
        }
        if (!db.objectStoreNames.contains('attendance')) {
          const store = db.createObjectStore('attendance', { keyPath: 'eventId' });
          store.createIndex('sessionId', 'sessionId', { unique: false });
          store.createIndex('studentId', 'studentId', { unique: false });
          store.createIndex('syncStatus', 'syncStatus', { unique: false });
          store.createIndex('studentSession', ['studentId', 'sessionId'], { unique: true });
        }
        if (!db.objectStoreNames.contains('otpAttempts')) {
          db.createObjectStore('otpAttempts', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return this.dbPromise;
  }

  private async tx<T>(
    storeName: string,
    mode: IDBTransactionMode,
    fn: (store: IDBObjectStore) => IDBRequest<T>
  ): Promise<T> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, mode);
      const store = transaction.objectStore(storeName);
      const req = fn(store);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  private async getAll<T>(storeName: string): Promise<T[]> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as T[]) || []);
      req.onerror = () => reject(req.error);
    });
  }

  // User Profiles (non-secret metadata cached for offline mode)
  async saveUserProfile(profile: UserProfile): Promise<void> {
    await this.tx('profiles', 'readwrite', (s) => s.put(profile));
    await this.setMeta('activeUserId', profile.id);
  }

  async getActiveUserProfile(): Promise<UserProfile | null> {
    const activeId = await this.getMeta<string>('activeUserId');
    if (!activeId) return null;
    const result = await this.tx<UserProfile | undefined>('profiles', 'readonly', (s) => s.get(activeId));
    return result || null;
  }

  async clearActiveUser(): Promise<void> {
    await this.setMeta('activeUserId', null);
  }

  // Sessions & Public Verification Material
  async saveSession(session: AttendanceSession): Promise<void> {
    await this.tx('sessions', 'readwrite', (s) => s.put(session));
  }

  async saveSessions(sessions: AttendanceSession[]): Promise<void> {
    const db = await this.open();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('sessions', 'readwrite');
      const store = tx.objectStore('sessions');
      for (const s of sessions) {
        store.put(s);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async getSession(id: string): Promise<AttendanceSession | undefined> {
    return this.tx<AttendanceSession | undefined>('sessions', 'readonly', (s) => s.get(id));
  }

  async listSessions(): Promise<AttendanceSession[]> {
    const all = await this.getAll<AttendanceSession>('sessions');
    return all.sort((a, b) => b.createdAt - a.createdAt);
  }

  // Teacher-only Secrets (ECDSA private key + OTP codes)
  async saveTeacherSecrets(secrets: TeacherSessionSecrets): Promise<void> {
    await this.tx('teacherSecrets', 'readwrite', (s) => s.put(secrets));
  }

  async getTeacherSecrets(sessionId: string): Promise<TeacherSessionSecrets | undefined> {
    return this.tx<TeacherSessionSecrets | undefined>('teacherSecrets', 'readonly', (s) => s.get(sessionId));
  }

  // Attendance Records
  async hasStudentSessionRecord(studentId: string, sessionId: string): Promise<AttendanceRecord | undefined> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('attendance', 'readonly');
      const index = tx.objectStore('attendance').index('studentSession');
      const req = index.get([studentId, sessionId]);
      req.onsuccess = () => resolve(req.result as AttendanceRecord | undefined);
      req.onerror = () => reject(req.error);
    });
  }

  async saveAttendanceRecord(record: AttendanceRecord): Promise<{ saved: boolean; duplicate: boolean }> {
    const existing = await this.hasStudentSessionRecord(record.studentId, record.sessionId);
    if (existing) {
      return { saved: false, duplicate: true };
    }
    await this.tx('attendance', 'readwrite', (s) => s.put(record));
    return { saved: true, duplicate: false };
  }

  async upsertAttendanceRecordsFromServer(records: AttendanceRecord[]): Promise<void> {
    const db = await this.open();
    const existingAll = await this.listAttendanceRecords();
    const existingMap = new Map<string, AttendanceRecord>();
    for (const rec of existingAll) {
      existingMap.set(`${rec.studentId}::${rec.sessionId}`, rec);
    }

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('attendance', 'readwrite');
      const store = tx.objectStore('attendance');
      for (const rec of records) {
        const key = `${rec.studentId}::${rec.sessionId}`;
        const local = existingMap.get(key);
        // Never overwrite an unsynced local record unless server already has it synced
        if (!local || local.syncStatus === 'synced' || rec.syncStatus === 'synced') {
          if (local && local.eventId !== rec.eventId) {
            store.delete(local.eventId);
          }
          store.put(rec);
        }
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async markRecordSyncStatus(
    eventId: string,
    syncStatus: 'pending' | 'synced' | 'failed',
    syncError?: string
  ): Promise<void> {
    const existing = await this.tx<AttendanceRecord | undefined>('attendance', 'readonly', (s) => s.get(eventId));
    if (!existing) return;
    const updated: AttendanceRecord = {
      ...existing,
      syncStatus,
      syncedAt: syncStatus === 'synced' ? Date.now() : existing.syncedAt,
      syncError: syncStatus === 'failed' ? syncError : undefined,
    };
    await this.tx('attendance', 'readwrite', (s) => s.put(updated));
  }

  async listAttendanceRecords(): Promise<AttendanceRecord[]> {
    const all = await this.getAll<AttendanceRecord>('attendance');
    return all.sort((a, b) => b.timestamp - a.timestamp);
  }

  async listPendingAttendanceRecords(): Promise<AttendanceRecord[]> {
    const all = await this.listAttendanceRecords();
    return all.filter((r) => r.syncStatus === 'pending' || r.syncStatus === 'failed');
  }

  // OTP Rate Limiting
  async getOtpAttemptState(studentId: string, sessionId: string): Promise<OtpAttemptState> {
    const key = `${studentId}::${sessionId}`;
    const found = await this.tx<OtpAttemptState | undefined>('otpAttempts', 'readonly', (s) => s.get(key));
    return (
      found || {
        key,
        attempts: 0,
        lockedUntil: 0,
        lastAttemptAt: 0,
      }
    );
  }

  async saveOtpAttemptState(state: OtpAttemptState): Promise<void> {
    await this.tx('otpAttempts', 'readwrite', (s) => s.put(state));
  }

  // Generic Metadata
  async setMeta(key: string, value: unknown): Promise<void> {
    await this.tx('meta', 'readwrite', (s) => s.put({ key, value }));
  }

  async getMeta<T>(key: string): Promise<T | null> {
    const row = await this.tx<{ key: string; value: T } | undefined>('meta', 'readonly', (s) => s.get(key));
    return row ? row.value : null;
  }
}

export const offlineDb = new AttendlyIndexedDB();
