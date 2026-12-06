import type { Response } from 'express';
import { db } from '../database/store.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import type { OtpVerifierEntry } from '../../src/types/session.ts';

export function listSessionsController(_req: AuthenticatedRequest, res: Response): void {
  const sessions = db.listSessions();
  res.json({ sessions });
}

export function getSessionController(req: AuthenticatedRequest, res: Response): void {
  const id = String(req.params.id || '');
  const session = db.getSessionById(id);
  if (!session) {
    res.status(404).json({ error: 'Attendance session not found.' });
    return;
  }
  res.json({ session });
}

export function createSessionController(req: AuthenticatedRequest, res: Response): void {
  const {
    id,
    className,
    subject,
    section,
    date,
    totalStrength,
    otpValiditySeconds,
    publicKeyJwk,
    verifierPepper,
    otpVerifiers,
  } = req.body as {
    id?: string;
    className?: string;
    subject?: string;
    section?: string;
    date?: string;
    totalStrength?: number;
    otpValiditySeconds?: number;
    publicKeyJwk?: JsonWebKey;
    verifierPepper?: string;
    otpVerifiers?: OtpVerifierEntry[];
  };

  if (!id || !className || !subject || !section || !date || !publicKeyJwk || !verifierPepper) {
    res.status(400).json({ error: 'Missing required session parameters or ECDSA public key.' });
    return;
  }

  const session = db.createSession({
    id,
    className,
    subject,
    section,
    date,
    totalStrength: Number(totalStrength) || 60,
    otpValiditySeconds: Number(otpValiditySeconds) || 30,
    teacherId: req.user!.sub,
    teacherName: req.user!.name,
    publicKeyJwk,
    verifierPepper,
    otpVerifiers: Array.isArray(otpVerifiers) ? otpVerifiers : [],
  });

  res.status(201).json({ session });
}

export function endSessionController(req: AuthenticatedRequest, res: Response): void {
  const id = String(req.params.id || '');
  const session = db.endSession(id);
  if (!session) {
    res.status(404).json({ error: 'Session not found.' });
    return;
  }
  res.json({ session });
}

export function issueQrTokenMetaController(req: AuthenticatedRequest, res: Response): void {
  const id = String(req.params.id || '');
  const session = db.getSessionById(id);
  if (!session) {
    res.status(404).json({ error: 'Session not found.' });
    return;
  }
  if (session.status !== 'active') {
    res.status(400).json({ error: 'Cannot rotate QR token on an ended session.' });
    return;
  }
  db.recordQrTokenIssued();
  res.json({ ok: true, sessionId: session.id, issuedAt: Date.now() });
}

export function updateOtpMetaController(req: AuthenticatedRequest, res: Response): void {
  const id = String(req.params.id || '');
  const { slot, expiresAt } = req.body as { slot?: number; expiresAt?: number };
  if (typeof slot !== 'number' || typeof expiresAt !== 'number') {
    res.status(400).json({ error: 'Invalid OTP slot metadata.' });
    return;
  }
  const session = db.updateActiveOtp(id, slot, expiresAt);
  if (!session) {
    res.status(404).json({ error: 'Session not found.' });
    return;
  }
  res.json({ session });
}
