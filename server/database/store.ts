import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { AttendanceRecord, SyncLogEntry, WeeklyAttendancePoint } from '../../src/types/attendance.ts';
import type { AttendanceSession, OtpVerifierEntry, UserProfile, UserRole } from '../../src/types/session.ts';

export interface StoredUser extends UserProfile {
  passwordHash: string;
}

export interface ServerDatabaseState {
  users: StoredUser[];
  sessions: AttendanceSession[];
  attendance: AttendanceRecord[];
  syncLogs: SyncLogEntry[];
  qrTokensIssued: number;
  otpRotations: number;
}

const DATA_DIR = path.resolve(process.cwd(), '.attendly-data');
const DB_FILE = path.join(DATA_DIR, 'store.json');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function generateInitialSeedState(): ServerDatabaseState {
  const teacherPassHash = hashPassword('Teacher@2026');
  const studentPassHash = hashPassword('Student@2026');

  const users: StoredUser[] = [
    {
      id: 'tch-001',
      name: 'Prof. Elena Vance',
      email: 'prof.vance@attendly.edu',
      role: 'teacher',
      avatarUrl: '/src/assets/images/avatar_teacher_profile_1795208559313.jpg',
      department: 'Computer Science & Distributed Systems',
      passwordHash: teacherPassHash,
    },
    {
      id: 'stu-001',
      name: 'Liam Patel',
      email: 'liam.patel@student.attendly.edu',
      role: 'student',
      avatarUrl: '/src/assets/images/avatar_student_profile_1795208559641.jpg',
      rollNumber: 'CS-2026-041',
      className: 'B.Tech CS-3A',
      section: 'Section A',
      passwordHash: studentPassHash,
    },
    {
      id: 'stu-002',
      name: 'Maya Lin',
      email: 'maya.lin@student.attendly.edu',
      role: 'student',
      avatarUrl: '/src/assets/images/avatar_student_profile_1795208559641.jpg',
      rollNumber: 'CS-2026-042',
      className: 'B.Tech CS-3A',
      section: 'Section A',
      passwordHash: studentPassHash,
    },
  ];

  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);

  const sampleRoster = [
    { id: 'stu-001', name: 'Liam Patel', roll: 'CS-2026-041', status: 'present' as const },
    { id: 'stu-002', name: 'Maya Lin', roll: 'CS-2026-042', status: 'present' as const },
    { id: 'stu-003', name: 'Arjun Mehta', roll: 'CS-2026-043', status: 'present' as const },
    { id: 'stu-004', name: 'Sofia Alvarez', roll: 'CS-2026-044', status: 'present' as const },
    { id: 'stu-005', name: 'Noah Kim', roll: 'CS-2026-045', status: 'absent' as const },
    { id: 'stu-006', name: 'Priya Nair', roll: 'CS-2026-046', status: 'present' as const },
    { id: 'stu-007', name: 'Ethan Brooks', roll: 'CS-2026-047', status: 'present' as const },
    { id: 'stu-008', name: 'Zara Hassan', roll: 'CS-2026-048', status: 'absent' as const },
    { id: 'stu-009', name: 'Lucas Meyer', roll: 'CS-2026-049', status: 'present' as const },
    { id: 'stu-010', name: 'Aisha Okafor', roll: 'CS-2026-050', status: 'present' as const },
  ];

  // Generate a default ECDSA keypair for the historical reference session
  const { publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const publicKeyJwk = publicKey.export({ format: 'jwk' }) as JsonWebKey;

  const sessions: AttendanceSession[] = [
    {
      id: 'SES-CS301-HIST1',
      className: 'B.Tech CS-3A',
      subject: 'Distributed Systems',
      section: 'Section A',
      date: yesterday,
      totalStrength: 62,
      otpValiditySeconds: 30,
      status: 'ended',
      teacherId: 'tch-001',
      teacherName: 'Prof. Elena Vance',
      createdAt: Date.now() - 86400000,
      endedAt: Date.now() - 82800000,
      publicKeyJwk,
      verifierPepper: 'hist-pepper-01',
      otpVerifiers: [],
      presentCount: 56,
      activeOtpSlot: 0,
      activeOtpExpiresAt: 0,
    },
    {
      id: 'SES-CS302-HIST2',
      className: 'B.Tech CS-3B',
      subject: 'Operating Systems',
      section: 'Section B',
      date: twoDaysAgo,
      totalStrength: 58,
      otpValiditySeconds: 30,
      status: 'ended',
      teacherId: 'tch-001',
      teacherName: 'Prof. Elena Vance',
      createdAt: Date.now() - 2 * 86400000,
      endedAt: Date.now() - 2 * 86400000 + 3600000,
      publicKeyJwk,
      verifierPepper: 'hist-pepper-02',
      otpVerifiers: [],
      presentCount: 51,
      activeOtpSlot: 0,
      activeOtpExpiresAt: 0,
    },
  ];

  const attendance: AttendanceRecord[] = [
    ...sampleRoster.map((s, idx) => ({
      eventId: `evt-hist1-${idx + 1}`,
      studentId: s.id,
      studentName: s.name,
      rollNumber: s.roll,
      className: 'B.Tech CS-3A',
      section: 'Section A',
      subject: 'Distributed Systems',
      sessionId: 'SES-CS301-HIST1',
      date: yesterday,
      timestamp: Date.now() - 86000000 + idx * 14000,
      status: s.status,
      qrTokenId: s.status === 'present' ? `tok-hist1-${idx + 1}` : '—',
      qrVerified: s.status === 'present',
      otpVerified: s.status === 'present',
      syncStatus: 'synced' as const,
      syncedAt: Date.now() - 85900000 + idx * 14000,
      source: 'seeded' as const,
    })),
    ...sampleRoster.slice(0, 6).map((s, idx) => ({
      eventId: `evt-hist2-${idx + 1}`,
      studentId: s.id,
      studentName: s.name,
      rollNumber: s.roll,
      className: 'B.Tech CS-3A',
      section: 'Section A',
      subject: 'Computer Networks',
      sessionId: 'SES-CS302-HIST2',
      date: twoDaysAgo,
      timestamp: Date.now() - 2 * 86000000 + idx * 18000,
      status: idx === 4 ? ('absent' as const) : ('present' as const),
      qrTokenId: idx === 4 ? '—' : `tok-hist2-${idx + 1}`,
      qrVerified: idx !== 4,
      otpVerified: idx !== 4,
      syncStatus: 'synced' as const,
      syncedAt: Date.now() - 2 * 85900000 + idx * 18000,
      source: 'seeded' as const,
    })),
  ];

  // Add one historical record from earlier today for Liam & Maya on another course
  attendance.unshift({
    eventId: 'evt-today-seed-1',
    studentId: 'stu-002',
    studentName: 'Maya Lin',
    rollNumber: 'CS-2026-042',
    className: 'B.Tech CS-3A',
    section: 'Section A',
    subject: 'Database Engineering',
    sessionId: 'SES-CS304-AM',
    date: today,
    timestamp: Date.now() - 7200000,
    status: 'present',
    qrTokenId: 'tok-am-042',
    qrVerified: true,
    otpVerified: true,
    syncStatus: 'synced',
    syncedAt: Date.now() - 7195000,
    source: 'seeded',
  });

  const syncLogs: SyncLogEntry[] = [
    {
      id: 'sync-seed-1',
      timestamp: Date.now() - 85000000,
      batchSize: 56,
      accepted: 56,
      duplicates: 0,
      rejected: 0,
      mode: 'auto',
      durationMs: 142,
    },
  ];

  return {
    users,
    sessions,
    attendance,
    syncLogs,
    qrTokensIssued: 148,
    otpRotations: 24,
  };
}

class AttendlyStore {
  private state: ServerDatabaseState;

  constructor() {
    this.state = this.load();
  }

  private load(): ServerDatabaseState {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as ServerDatabaseState;
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.sessions)) {
          return parsed;
        }
      }
    } catch {
      // Fallback to fresh seed if corrupted
    }
    const seed = generateInitialSeedState();
    this.persist(seed);
    return seed;
  }

  private persist(nextState: ServerDatabaseState = this.state): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(nextState, null, 2), 'utf-8');
    } catch {
      // Non-fatal in read-only environments
    }
  }

  findUserByEmail(email: string, role?: UserRole): StoredUser | undefined {
    const normalized = email.trim().toLowerCase();
    return this.state.users.find(
      (u) => u.email.toLowerCase() === normalized && (!role || u.role === role)
    );
  }

  findUserById(id: string): StoredUser | undefined {
    return this.state.users.find((u) => u.id === id);
  }

  createDemoUser(email: string, role: UserRole): StoredUser {
    const cleanEmail = email.trim().toLowerCase();
    const namePart = cleanEmail.split('@')[0].replace(/[._-]+/g, ' ');
    const displayName = namePart
      .split(' ')
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ') || (role === 'teacher' ? 'Faculty Instructor' : 'Classroom Student');

    const newUser: StoredUser = {
      id: `${role === 'teacher' ? 'tch' : 'stu'}-${crypto.randomUUID().slice(0, 6)}`,
      name: role === 'teacher' ? `Prof. ${displayName}` : displayName,
      email: cleanEmail,
      role,
      avatarUrl:
        role === 'teacher'
          ? '/src/assets/images/avatar_teacher_profile_1795208559313.jpg'
          : '/src/assets/images/avatar_student_profile_1795208559641.jpg',
      department: role === 'teacher' ? 'Computer Science' : undefined,
      rollNumber: role === 'student' ? `CS-2026-${Math.floor(100 + Math.random() * 899)}` : undefined,
      className: role === 'student' ? 'B.Tech CS-3A' : undefined,
      section: role === 'student' ? 'Section A' : undefined,
      passwordHash: hashPassword('AttendlyDemo@2026'),
    };
    this.state.users.push(newUser);
    this.persist();
    return newUser;
  }

  listSessions(): AttendanceSession[] {
    return [...this.state.sessions].sort((a, b) => b.createdAt - a.createdAt);
  }

  getSessionById(id: string): AttendanceSession | undefined {
    return this.state.sessions.find((s) => s.id === id);
  }

  createSession(input: {
    id: string;
    className: string;
    subject: string;
    section: string;
    date: string;
    totalStrength: number;
    otpValiditySeconds: number;
    teacherId: string;
    teacherName: string;
    publicKeyJwk: JsonWebKey;
    verifierPepper: string;
    otpVerifiers: OtpVerifierEntry[];
  }): AttendanceSession {
    // End any previous active sessions for the same teacher cleanly
    for (const s of this.state.sessions) {
      if (s.teacherId === input.teacherId && s.status === 'active') {
        s.status = 'ended';
        s.endedAt = Date.now();
      }
    }

    const session: AttendanceSession = {
      id: input.id,
      className: input.className,
      subject: input.subject,
      section: input.section,
      date: input.date,
      totalStrength: input.totalStrength,
      otpValiditySeconds: input.otpValiditySeconds,
      status: 'active',
      teacherId: input.teacherId,
      teacherName: input.teacherName,
      createdAt: Date.now(),
      publicKeyJwk: input.publicKeyJwk,
      verifierPepper: input.verifierPepper,
      otpVerifiers: input.otpVerifiers,
      presentCount: 0,
      activeOtpSlot: 0,
      activeOtpExpiresAt: 0,
    };
    this.state.sessions.unshift(session);
    this.persist();
    return session;
  }

  endSession(id: string): AttendanceSession | undefined {
    const session = this.getSessionById(id);
    if (!session) return undefined;
    session.status = 'ended';
    session.endedAt = Date.now();
    this.persist();
    return session;
  }

  recordQrTokenIssued(): void {
    this.state.qrTokensIssued += 1;
    this.persist();
  }

  updateActiveOtp(id: string, slot: number, expiresAt: number): AttendanceSession | undefined {
    const session = this.getSessionById(id);
    if (!session) return undefined;
    session.activeOtpSlot = slot;
    session.activeOtpExpiresAt = expiresAt;
    this.state.otpRotations += 1;
    this.persist();
    return session;
  }

  /**
   * Idempotent insert enforcing:
   * 1. UNIQUE(event_id)
   * 2. UNIQUE(student_id, session_id)
   */
  insertAttendanceIdempotent(record: AttendanceRecord): {
    outcome: 'accepted' | 'duplicate' | 'rejected';
    reason?: string;
    record?: AttendanceRecord;
  } {
    // Check UNIQUE(event_id)
    const existingByEvent = this.state.attendance.find((r) => r.eventId === record.eventId);
    if (existingByEvent) {
      return { outcome: 'duplicate', reason: 'Event ID already stored (idempotent no-op)', record: existingByEvent };
    }

    // Check UNIQUE(student_id, session_id)
    const existingByStudentSession = this.state.attendance.find(
      (r) => r.studentId === record.studentId && r.sessionId === record.sessionId
    );
    if (existingByStudentSession) {
      return {
        outcome: 'duplicate',
        reason: 'UNIQUE(student_id, session_id) constraint satisfied — duplicate prevented',
        record: existingByStudentSession,
      };
    }

    const storedRecord: AttendanceRecord = {
      ...record,
      syncStatus: 'synced',
      syncedAt: Date.now(),
    };
    this.state.attendance.unshift(storedRecord);

    // Update session presentCount
    const session = this.getSessionById(record.sessionId);
    if (session && storedRecord.status === 'present') {
      session.presentCount = this.state.attendance.filter(
        (r) => r.sessionId === session.id && r.status === 'present'
      ).length;
    }

    this.persist();
    return { outcome: 'accepted', record: storedRecord };
  }

  listAttendance(filters?: {
    studentId?: string;
    sessionId?: string;
    className?: string;
    date?: string;
    status?: string;
  }): AttendanceRecord[] {
    let list = [...this.state.attendance];
    if (filters?.studentId) {
      list = list.filter((r) => r.studentId === filters.studentId);
    }
    if (filters?.sessionId) {
      list = list.filter((r) => r.sessionId === filters.sessionId);
    }
    if (filters?.className && filters.className !== 'all') {
      list = list.filter((r) => r.className === filters.className);
    }
    if (filters?.date) {
      list = list.filter((r) => r.date === filters.date);
    }
    if (filters?.status && filters.status !== 'all') {
      list = list.filter((r) => r.status === filters.status);
    }
    return list.sort((a, b) => b.timestamp - a.timestamp);
  }

  addSyncLog(entry: SyncLogEntry): void {
    this.state.syncLogs.unshift(entry);
    if (this.state.syncLogs.length > 30) {
      this.state.syncLogs = this.state.syncLogs.slice(0, 30);
    }
    this.persist();
  }

  getSyncSummary() {
    const syncedCount = this.state.attendance.filter((r) => r.syncStatus === 'synced').length;
    return {
      totalServerRecords: this.state.attendance.length,
      syncedCount,
      lastSyncAt: this.state.syncLogs[0]?.timestamp || null,
      logs: this.state.syncLogs,
      qrTokensIssued: this.state.qrTokensIssued,
      otpRotations: this.state.otpRotations,
    };
  }

  getWeeklyReport(): WeeklyAttendancePoint[] {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    const baseRates = [89, 92, 87, 94, 91];
    const now = new Date();
    const liveTodayCount = this.state.attendance.filter(
      (r) => r.date === now.toISOString().slice(0, 10) && r.status === 'present'
    ).length;

    return days.map((day, i) => {
      const total = 62;
      const present = i === 4 && liveTodayCount > 0 ? Math.min(total, 50 + liveTodayCount) : Math.round((baseRates[i] / 100) * total);
      const rate = Math.round((present / total) * 100);
      const d = new Date(Date.now() - (4 - i) * 86400000).toISOString().slice(0, 10);
      return { day, date: d, present, total, rate };
    });
  }
}

export const db = new AttendlyStore();
