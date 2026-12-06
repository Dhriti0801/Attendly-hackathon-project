import { constantTimeEqual, deriveOtpVerifierHash } from './cryptoService';
import { offlineDb } from './database';
import type { AttendanceSession, OtpVerifierEntry } from '../types/session';

const MAX_OTP_ATTEMPTS = 5;
const LOCKOUT_MS = 120_000; // 2 minutes lockout after 5 wrong attempts

export function generateSixDigitOtp(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

export async function generateSessionOtpBundle(
  sessionId: string,
  slotsCount = 30
): Promise<{
  verifierPepper: string;
  otpCodes: string[];
  otpVerifiers: OtpVerifierEntry[];
}> {
  const randomBytes = new Uint8Array(12);
  crypto.getRandomValues(randomBytes);
  const verifierPepper = Array.from(randomBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const otpCodes: string[] = [];
  const otpVerifiers: OtpVerifierEntry[] = [];

  for (let i = 0; i < slotsCount; i++) {
    const code = generateSixDigitOtp();
    const hashHex = await deriveOtpVerifierHash(code, sessionId, i, verifierPepper);
    otpCodes.push(code);
    otpVerifiers.push({ slotIndex: i, hashHex });
  }

  return { verifierPepper, otpCodes, otpVerifiers };
}

export interface OtpVerificationResult {
  valid: boolean;
  reason?: 'expired' | 'incorrect' | 'locked' | 'no_otp_active' | 'missing_verifier';
  message: string;
  remainingAttempts?: number;
  lockedSeconds?: number;
}

export async function verifyClassroomOtpOffline(params: {
  studentId: string;
  session: AttendanceSession;
  enteredOtp: string;
  otpSlot: number;
  otpExpiresAt: number;
}): Promise<OtpVerificationResult> {
  const { studentId, session, enteredOtp, otpSlot, otpExpiresAt } = params;
  const now = Date.now();

  // Check rate limiter
  const attemptState = await offlineDb.getOtpAttemptState(studentId, session.id);
  if (attemptState.lockedUntil > now) {
    const secs = Math.ceil((attemptState.lockedUntil - now) / 1000);
    return {
      valid: false,
      reason: 'locked',
      lockedSeconds: secs,
      message: `Too many incorrect OTP attempts. Try again in ${secs}s.`,
    };
  }

  // Check active OTP window
  if (!otpExpiresAt || otpSlot < 0) {
    return {
      valid: false,
      reason: 'no_otp_active',
      message: 'OTP expired. Ask your teacher for a new OTP.',
    };
  }

  if (now > otpExpiresAt) {
    return {
      valid: false,
      reason: 'expired',
      message: 'OTP expired. Ask your teacher for a new OTP.',
    };
  }

  const verifier = session.otpVerifiers.find((v) => v.slotIndex === otpSlot);
  if (!verifier) {
    return {
      valid: false,
      reason: 'missing_verifier',
      message: 'Offline OTP verification material missing for this session. Sync session metadata while online.',
    };
  }

  const candidateHash = await deriveOtpVerifierHash(
    enteredOtp,
    session.id,
    otpSlot,
    session.verifierPepper
  );

  if (!constantTimeEqual(candidateHash, verifier.hashHex)) {
    const nextAttempts = (attemptState.lockedUntil > 0 && attemptState.lockedUntil <= now ? 0 : attemptState.attempts) + 1;
    const isNowLocked = nextAttempts >= MAX_OTP_ATTEMPTS;
    await offlineDb.saveOtpAttemptState({
      key: attemptState.key,
      attempts: nextAttempts,
      lockedUntil: isNowLocked ? now + LOCKOUT_MS : 0,
      lastAttemptAt: now,
    });

    if (isNowLocked) {
      return {
        valid: false,
        reason: 'locked',
        lockedSeconds: Math.ceil(LOCKOUT_MS / 1000),
        message: 'Too many incorrect OTP attempts. Verification locked for 2 minutes.',
      };
    }

    return {
      valid: false,
      reason: 'incorrect',
      remainingAttempts: MAX_OTP_ATTEMPTS - nextAttempts,
      message: 'Incorrect OTP. Please try again.',
    };
  }

  // Reset attempt counter on success
  await offlineDb.saveOtpAttemptState({
    key: attemptState.key,
    attempts: 0,
    lockedUntil: 0,
    lastAttemptAt: now,
  });

  return {
    valid: true,
    message: 'Classroom OTP verified.',
  };
}
