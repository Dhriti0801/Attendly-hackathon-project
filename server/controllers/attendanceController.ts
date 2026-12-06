import crypto from 'node:crypto';
import type { Response } from 'express';
import { db } from '../database/store.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import type { AttendanceRecord } from '../../src/types/attendance.ts';

function verifyEcdsaSignatureNode(
  publicKeyJwk: JsonWebKey,
  payload: unknown,
  signatureB64Url: string
): boolean {
  try {
    const publicKey = crypto.createPublicKey({ key: publicKeyJwk as crypto.JsonWebKey, format: 'jwk' });
    const message = Buffer.from(JSON.stringify(payload), 'utf-8');
    const signature = Buffer.from(signatureB64Url, 'base64url');
    return crypto.verify(
      'sha256',
      message,
      { key: publicKey, dsaEncoding: 'ieee-p1363' },
      signature
    );
  } catch {
    return false;
  }
}

export function listAttendanceController(req: AuthenticatedRequest, res: Response): void {
  const { sessionId, className, date, status } = req.query as Record<string, string | undefined>;
  const studentFilter = req.user?.role === 'student' ? req.user.sub : (req.query.studentId as string | undefined);

  const records = db.listAttendance({
    studentId: studentFilter,
    sessionId,
    className,
    date,
    status,
  });
  res.json({ records });
}

export function verifyAttendanceController(req: AuthenticatedRequest, res: Response): void {
  const { record } = req.body as { record?: AttendanceRecord };
  if (!record || !record.eventId || !record.studentId || !record.sessionId) {
    res.status(400).json({ error: 'Invalid attendance payload.' });
    return;
  }

  const session = db.getSessionById(record.sessionId);
  if (session && record.qrPayload && record.qrSignature) {
    const validSig = verifyEcdsaSignatureNode(session.publicKeyJwk, record.qrPayload, record.qrSignature);
    if (!validSig) {
      res.status(400).json({ error: 'Server rejected record: invalid ECDSA QR signature.' });
      return;
    }
  }

  const result = db.insertAttendanceIdempotent(record);
  if (result.outcome === 'duplicate') {
    res.status(409).json({
      error: 'Attendance already recorded for this student and session.',
      outcome: 'duplicate',
      record: result.record,
    });
    return;
  }
  res.status(201).json({ outcome: 'accepted', record: result.record });
}

export function syncAttendanceBatchController(req: AuthenticatedRequest, res: Response): void {
  const startedAt = Date.now();
  const { records, mode } = req.body as {
    records?: AttendanceRecord[];
    mode?: 'auto' | 'manual' | 'sim-60';
  };

  if (!Array.isArray(records)) {
    res.status(400).json({ error: 'Expected an array of attendance records.' });
    return;
  }

  const results: Array<{
    eventId: string;
    outcome: 'accepted' | 'duplicate' | 'rejected';
    reason?: string;
  }> = [];

  let accepted = 0;
  let duplicates = 0;
  let rejected = 0;

  for (const record of records) {
    if (!record || !record.eventId || !record.studentId || !record.sessionId) {
      rejected += 1;
      results.push({ eventId: record?.eventId || 'unknown', outcome: 'rejected', reason: 'Missing required identifiers' });
      continue;
    }

    // Verify ECDSA signature on server if payload & session exist
    const session = db.getSessionById(record.sessionId);
    if (session && record.qrPayload && record.qrSignature) {
      const sigOk = verifyEcdsaSignatureNode(session.publicKeyJwk, record.qrPayload, record.qrSignature);
      if (!sigOk) {
        rejected += 1;
        results.push({ eventId: record.eventId, outcome: 'rejected', reason: 'Invalid ECDSA signature' });
        continue;
      }
    }

    const resInsert = db.insertAttendanceIdempotent(record);
    if (resInsert.outcome === 'accepted') {
      accepted += 1;
    } else if (resInsert.outcome === 'duplicate') {
      duplicates += 1;
    } else {
      rejected += 1;
    }
    results.push({ eventId: record.eventId, outcome: resInsert.outcome, reason: resInsert.reason });
  }

  const durationMs = Math.max(12, Date.now() - startedAt);
  db.addSyncLog({
    id: `sync-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: Date.now(),
    batchSize: records.length,
    accepted,
    duplicates,
    rejected,
    mode: mode || 'manual',
    durationMs,
  });

  res.json({
    accepted,
    duplicates,
    rejected,
    durationMs,
    results,
    syncedAt: Date.now(),
  });
}

export function reportsController(_req: AuthenticatedRequest, res: Response): void {
  const weekly = db.getWeeklyReport();
  const records = db.listAttendance();
  const sessions = db.listSessions();
  res.json({ weekly, records, sessions });
}

export function syncStatusController(_req: AuthenticatedRequest, res: Response): void {
  res.json(db.getSyncSummary());
}
