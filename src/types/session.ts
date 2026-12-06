export type UserRole = 'teacher' | 'student';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl: string;
  department?: string;
  rollNumber?: string;
  className?: string;
  section?: string;
}

export interface OtpVerifierEntry {
  slotIndex: number;
  hashHex: string;
}

export interface AttendanceSession {
  id: string;
  className: string;
  subject: string;
  section: string;
  date: string;
  totalStrength: number;
  otpValiditySeconds: number;
  status: 'active' | 'ended';
  teacherId: string;
  teacherName: string;
  createdAt: number;
  endedAt?: number;
  publicKeyJwk: JsonWebKey;
  verifierPepper: string;
  otpVerifiers: OtpVerifierEntry[];
  presentCount: number;
  activeOtpSlot: number;
  activeOtpExpiresAt: number;
}

export interface QRTokenPayload {
  v: 1;
  sessionId: string;
  timeWindow: number;
  issuedAt: number;
  expiresAt: number;
  tokenId: string;
  otpSlot: number;
  otpExpiresAt: number;
}

export interface SignedQRToken {
  payload: QRTokenPayload;
  signature: string;
}

export interface TeacherSessionSecrets {
  sessionId: string;
  privateKeyJwk: JsonWebKey;
  otpCodes: string[];
  currentOtpSlot: number;
  currentOtpExpiresAt: number;
}
