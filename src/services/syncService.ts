import { getAuthHeaders, getAuthToken } from './authService';
import { offlineDb } from './database';
import type { AttendanceRecord, SyncLogEntry } from '../types/attendance';
import type { AttendanceSession } from '../types/session';

export interface SyncBatchSummary {
  attempted: number;
  accepted: number;
  duplicates: number;
  rejected: number;
  failed: number;
  durationMs: number;
  message: string;
}

export async function fetchSessionsWithCache(isOnline: boolean): Promise<AttendanceSession[]> {
  if (isOnline && getAuthToken()) {
    try {
      const res = await fetch('/api/sessions', { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.sessions)) {
          await offlineDb.saveSessions(data.sessions);
          return data.sessions;
        }
      }
    } catch {
      // Fallback to IndexedDB cache
    }
  }
  return offlineDb.listSessions();
}

export async function fetchSessionByIdOnline(sessionId: string): Promise<AttendanceSession | null> {
  if (!getAuthToken()) return null;
  try {
    const res = await fetch(`/api/sessions/${encodeURIComponent(sessionId)}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.session || null;
  } catch {
    return null;
  }
}

export async function fetchAttendanceWithCache(isOnline: boolean): Promise<AttendanceRecord[]> {
  if (isOnline && getAuthToken()) {
    try {
      const res = await fetch('/api/attendance', { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.records)) {
          await offlineDb.upsertAttendanceRecordsFromServer(data.records);
        }
      }
    } catch {
      // Fallback to IndexedDB
    }
  }
  return offlineDb.listAttendanceRecords();
}

export async function syncPendingRecords(
  isOnline: boolean,
  mode: 'auto' | 'manual' = 'manual'
): Promise<SyncBatchSummary> {
  const pending = await offlineDb.listPendingAttendanceRecords();
  if (pending.length === 0) {
    return {
      attempted: 0,
      accepted: 0,
      duplicates: 0,
      rejected: 0,
      failed: 0,
      durationMs: 0,
      message: 'All local IndexedDB records are already synchronized.',
    };
  }

  if (!isOnline) {
    return {
      attempted: pending.length,
      accepted: 0,
      duplicates: 0,
      rejected: 0,
      failed: pending.length,
      durationMs: 0,
      message: 'Device is offline. Pending records preserved safely in IndexedDB.',
    };
  }

  if (!getAuthToken()) {
    return {
      attempted: pending.length,
      accepted: 0,
      duplicates: 0,
      rejected: 0,
      failed: pending.length,
      durationMs: 0,
      message: 'Sign in with an active session token to upload pending records.',
    };
  }

  const startedAt = Date.now();
  try {
    const res = await fetch('/api/attendance/sync', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ records: pending, mode }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const reason = errData.error || `Server error (${res.status})`;
      // Preserve pending records locally and mark failed for retry
      for (const rec of pending) {
        await offlineDb.markRecordSyncStatus(rec.eventId, 'failed', reason);
      }
      return {
        attempted: pending.length,
        accepted: 0,
        duplicates: 0,
        rejected: 0,
        failed: pending.length,
        durationMs: Date.now() - startedAt,
        message: `${reason}. Local records retained for retry.`,
      };
    }

    const data = await res.json();
    const results: Array<{ eventId: string; outcome: 'accepted' | 'duplicate' | 'rejected'; reason?: string }> =
      data.results || [];

    // Mark synced ONLY after server confirmation
    for (const item of results) {
      if (item.outcome === 'accepted' || item.outcome === 'duplicate') {
        await offlineDb.markRecordSyncStatus(item.eventId, 'synced');
      } else {
        await offlineDb.markRecordSyncStatus(item.eventId, 'failed', item.reason || 'Rejected by server');
      }
    }

    await offlineDb.setMeta('lastSyncAt', Date.now());

    return {
      attempted: pending.length,
      accepted: data.accepted || 0,
      duplicates: data.duplicates || 0,
      rejected: data.rejected || 0,
      failed: 0,
      durationMs: data.durationMs || Date.now() - startedAt,
      message: `Synchronized ${data.accepted} new and ${data.duplicates} idempotent records.`,
    };
  } catch {
    for (const rec of pending) {
      await offlineDb.markRecordSyncStatus(rec.eventId, 'failed', 'Network interruption during upload');
    }
    return {
      attempted: pending.length,
      accepted: 0,
      duplicates: 0,
      rejected: 0,
      failed: pending.length,
      durationMs: Date.now() - startedAt,
      message: 'Network interruption. Pending records preserved locally for automatic retry.',
    };
  }
}

export async function simulateSixtyReconnections(params: {
  sessionId: string;
  className: string;
  section: string;
  subject: string;
  includeDuplicates?: boolean;
}): Promise<{
  totalRequests: number;
  accepted: number;
  duplicates: number;
  rejected: number;
  durationMs: number;
}> {
  const startedAt = Date.now();
  const batchId = Date.now().toString(36);
  const simulatedRecords: AttendanceRecord[] = Array.from({ length: 60 }, (_, idx) => {
    const num = idx + 1;
    return {
      eventId: `sim60-${batchId}-${num}`,
      studentId: `sim-stu-${String(num).padStart(3, '0')}`,
      studentName: `Student ${String(num).padStart(2, '0')} (Sim)`,
      rollNumber: `CS-2026-${String(100 + num)}`,
      className: params.className,
      section: params.section,
      subject: params.subject,
      sessionId: params.sessionId,
      date: new Date().toISOString().slice(0, 10),
      timestamp: Date.now() - (60 - idx) * 200,
      status: 'present',
      qrTokenId: `qr-sim-${Math.floor(idx / 15) + 1}`,
      qrVerified: true,
      otpVerified: true,
      syncStatus: 'pending',
      source: 'sim-60',
    };
  });

  // Optionally include 10 duplicate retries of the first 10 students to demonstrate UNIQUE constraint
  const payloadRecords = params.includeDuplicates
    ? [...simulatedRecords, ...simulatedRecords.slice(0, 10)]
    : simulatedRecords;

  // Send in 6 parallel waves of 10+ devices reconnecting simultaneously
  const chunkSize = 12;
  const chunks: AttendanceRecord[][] = [];
  for (let i = 0; i < payloadRecords.length; i += chunkSize) {
    chunks.push(payloadRecords.slice(i, i + chunkSize));
  }

  let accepted = 0;
  let duplicates = 0;
  let rejected = 0;

  await Promise.all(
    chunks.map(async (chunk) => {
      const res = await fetch('/api/attendance/sync', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ records: chunk, mode: 'sim-60' }),
      });
      if (res.ok) {
        const data = await res.json();
        accepted += data.accepted || 0;
        duplicates += data.duplicates || 0;
        rejected += data.rejected || 0;
      } else {
        rejected += chunk.length;
      }
    })
  );

  await offlineDb.setMeta('lastSyncAt', Date.now());
  return {
    totalRequests: payloadRecords.length,
    accepted,
    duplicates,
    rejected,
    durationMs: Date.now() - startedAt,
  };
}

export async function fetchServerSyncStatus(): Promise<{
  totalServerRecords: number;
  syncedCount: number;
  lastSyncAt: number | null;
  logs: SyncLogEntry[];
  qrTokensIssued: number;
  otpRotations: number;
} | null> {
  if (!getAuthToken()) return null;
  try {
    const res = await fetch('/api/sync/status', { headers: getAuthHeaders() });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
