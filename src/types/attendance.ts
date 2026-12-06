export type SyncStatus = 'pending' | 'synced' | 'failed';

export interface AttendanceRecord {
  eventId: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  className: string;
  section: string;
  subject: string;
  sessionId: string;
  date: string;
  timestamp: number;
  status: 'present' | 'absent';
  qrTokenId: string;
  qrVerified: boolean;
  otpVerified: boolean;
  syncStatus: SyncStatus;
  syncedAt?: number;
  syncError?: string;
  qrPayload?: {
    v: 1;
    sessionId: string;
    timeWindow: number;
    issuedAt: number;
    expiresAt: number;
    tokenId: string;
    otpSlot: number;
    otpExpiresAt: number;
  };
  qrSignature?: string;
  otpSlot?: number;
  source?: 'live-scan' | 'seeded' | 'sim-60';
}

export interface WeeklyAttendancePoint {
  day: string;
  date: string;
  present: number;
  total: number;
  rate: number;
}

export interface SyncLogEntry {
  id: string;
  timestamp: number;
  batchSize: number;
  accepted: number;
  duplicates: number;
  rejected: number;
  mode: 'auto' | 'manual' | 'sim-60';
  durationMs: number;
}
