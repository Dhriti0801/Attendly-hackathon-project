import QRCode from 'qrcode';
import { signPayloadEcdsa, verifyPayloadEcdsa } from './cryptoService';
import { offlineDb } from './database';
import type { AttendanceSession, QRTokenPayload, SignedQRToken } from '../types/session';

export const QR_ROTATION_SECONDS = 15;

export async function createSignedQRToken(params: {
  sessionId: string;
  privateKeyJwk: JsonWebKey;
  otpSlot: number;
  otpExpiresAt: number;
}): Promise<SignedQRToken> {
  const now = Date.now();
  const payload: QRTokenPayload = {
    v: 1,
    sessionId: params.sessionId,
    timeWindow: Math.floor(now / (QR_ROTATION_SECONDS * 1000)),
    issuedAt: now,
    expiresAt: now + QR_ROTATION_SECONDS * 1000,
    tokenId: `qr-${crypto.randomUUID().slice(0, 12)}`,
    otpSlot: params.otpSlot,
    otpExpiresAt: params.otpExpiresAt,
  };
  const signature = await signPayloadEcdsa(payload, params.privateKeyJwk);
  return { payload, signature };
}

export async function renderQRDataUrl(token: SignedQRToken): Promise<string> {
  const serialized = JSON.stringify(token);
  return QRCode.toDataURL(serialized, {
    width: 360,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0F1E3D',
      light: '#FFFFFF',
    },
  });
}

export interface QRVerificationResult {
  valid: boolean;
  reason?: 'malformed' | 'unknown_session' | 'session_ended' | 'invalid_signature' | 'expired';
  message: string;
  token?: SignedQRToken;
  session?: AttendanceSession;
}

export async function verifyScannedQRLocally(
  rawText: string,
  fetchSessionOnline?: (sessionId: string) => Promise<AttendanceSession | null>
): Promise<QRVerificationResult> {
  let parsed: SignedQRToken;
  try {
    parsed = JSON.parse(rawText.trim()) as SignedQRToken;
    if (!parsed || !parsed.payload || !parsed.signature || !parsed.payload.sessionId) {
      return {
        valid: false,
        reason: 'malformed',
        message: 'Invalid attendance session.',
      };
    }
  } catch {
    return {
      valid: false,
      reason: 'malformed',
      message: 'Invalid attendance session.',
    };
  }

  let session = await offlineDb.getSession(parsed.payload.sessionId);
  if (!session && fetchSessionOnline) {
    const fetched = await fetchSessionOnline(parsed.payload.sessionId);
    if (fetched) {
      await offlineDb.saveSession(fetched);
      session = fetched;
    }
  }

  if (!session) {
    return {
      valid: false,
      reason: 'unknown_session',
      message: 'Invalid attendance session.',
    };
  }

  if (session.status === 'ended') {
    return {
      valid: false,
      reason: 'session_ended',
      message: 'Invalid attendance session. This session has ended.',
    };
  }

  const sigValid = await verifyPayloadEcdsa(
    parsed.payload,
    parsed.signature,
    session.publicKeyJwk
  );

  if (!sigValid) {
    return {
      valid: false,
      reason: 'invalid_signature',
      message: 'Invalid QR signature. Potential tampering detected.',
    };
  }

  // Check 15-second QR window expiry (allow 1.5s clock skew tolerance)
  if (Date.now() > parsed.payload.expiresAt + 1500) {
    return {
      valid: false,
      reason: 'expired',
      message: 'QR code expired. Scan the latest code.',
    };
  }

  return {
    valid: true,
    message: 'QR signature verified locally.',
    token: parsed,
    session,
  };
}
