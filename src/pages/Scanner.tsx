import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CloudOff,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import { OTPInput } from '../components/OTPInput';
import { QRScanner } from '../components/QRScanner';
import { StudentShell } from '../components/StudentShell';
import { useAttendly } from '../context/AttendlyContext';
import { getAuthHeaders, getAuthToken } from '../services/authService';
import { offlineDb } from '../services/database';
import { verifyClassroomOtpOffline } from '../services/otpService';
import { verifyScannedQRLocally } from '../services/qrService';
import { fetchSessionByIdOnline } from '../services/syncService';
import type { AttendanceRecord } from '../types/attendance';
import type { AttendanceSession, SignedQRToken } from '../types/session';

export const Scanner: React.FC = () => {
  const { user, isOnline, refreshData } = useAttendly();

  const [step, setStep] = useState<'scan' | 'otp' | 'done'>('scan');
  const [scannedToken, setScannedToken] = useState<SignedQRToken | null>(null);
  const [scannedSession, setScannedSession] = useState<AttendanceSession | null>(null);
  const [otp, setOtp] = useState('');
  const [verifying, setVerifying] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'offline' | 'error';
    message: string;
    detail?: string;
  } | null>(null);

  const handleQRDecoded = async (rawText: string) => {
    setFeedback(null);

    const qrResult = await verifyScannedQRLocally(
      rawText,
      isOnline ? fetchSessionByIdOnline : undefined
    );

    if (!qrResult.valid || !qrResult.token || !qrResult.session) {
      setFeedback({
        type: 'error',
        message: qrResult.message,
      });
      return;
    }

    // Check duplicate locally before asking for OTP
    const studentId = user?.id || 'stu-002';
    const existing = await offlineDb.hasStudentSessionRecord(studentId, qrResult.session.id);
    if (existing) {
      setFeedback({
        type: 'error',
        message: 'Attendance already recorded.',
        detail: `Verified earlier at ${new Date(existing.timestamp).toLocaleTimeString()}.`,
      });
      return;
    }

    setScannedToken(qrResult.token);
    setScannedSession(qrResult.session);
    setOtp('');
    setStep('otp');
    setFeedback({
      type: 'success',
      message: 'ECDSA QR signature verified locally. Enter the verbal OTP announced by your teacher.',
    });
  };

  const handleVerifyAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scannedToken || !scannedSession || !user) return;
    if (otp.trim().length !== 6) {
      setFeedback({ type: 'error', message: 'Please enter the full 6-digit classroom OTP.' });
      return;
    }

    setVerifying(true);
    setFeedback(null);
    try {
      // Re-check duplicate constraint
      const duplicateCheck = await offlineDb.hasStudentSessionRecord(user.id, scannedSession.id);
      if (duplicateCheck) {
        setFeedback({ type: 'error', message: 'Attendance already recorded.' });
        return;
      }

      // Verify OTP locally using pre-provisioned PBKDF2 verifiers + rate limiting
      const otpRes = await verifyClassroomOtpOffline({
        studentId: user.id,
        session: scannedSession,
        enteredOtp: otp,
        otpSlot: scannedToken.payload.otpSlot,
        otpExpiresAt: scannedToken.payload.otpExpiresAt,
      });

      if (!otpRes.valid) {
        const extra =
          otpRes.remainingAttempts !== undefined
            ? ` (${otpRes.remainingAttempts} attempt(s) remaining before lockout)`
            : '';
        setFeedback({
          type: 'error',
          message: otpRes.message,
          detail: extra || undefined,
        });
        return;
      }

      const newRecord: AttendanceRecord = {
        eventId: `evt-${crypto.randomUUID()}`,
        studentId: user.id,
        studentName: user.name,
        rollNumber: user.rollNumber || 'CS-2026-042',
        className: scannedSession.className,
        section: scannedSession.section,
        subject: scannedSession.subject,
        sessionId: scannedSession.id,
        date: scannedSession.date,
        timestamp: Date.now(),
        status: 'present',
        qrTokenId: scannedToken.payload.tokenId,
        qrVerified: true,
        otpVerified: true,
        syncStatus: 'pending',
        qrPayload: scannedToken.payload,
        qrSignature: scannedToken.signature,
        otpSlot: scannedToken.payload.otpSlot,
        source: 'live-scan',
      };

      // Step 1: Always save locally to IndexedDB first (offline-first guarantee)
      const localSave = await offlineDb.saveAttendanceRecord(newRecord);
      if (localSave.duplicate) {
        setFeedback({ type: 'error', message: 'Attendance already recorded.' });
        return;
      }

      // Step 2: If online and authenticated with server token, attempt immediate sync
      if (isOnline && getAuthToken()) {
        try {
          const res = await fetch('/api/attendance/verify', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ record: newRecord }),
          });
          if (res.ok) {
            await offlineDb.markRecordSyncStatus(newRecord.eventId, 'synced');
            await offlineDb.setMeta('lastSyncAt', Date.now());
            await refreshData();
            setStep('done');
            setFeedback({
              type: 'success',
              message: 'Attendance marked successfully.',
              detail: `Event ${newRecord.eventId.slice(0, 12)} verified and synchronized with server.`,
            });
            return;
          }
          if (res.status === 409) {
            await offlineDb.markRecordSyncStatus(newRecord.eventId, 'synced');
            await refreshData();
            setFeedback({ type: 'error', message: 'Attendance already recorded.' });
            return;
          }
        } catch {
          // Fall through cleanly to offline saved message
        }
      }

      // Offline or deferred sync path
      await refreshData();
      setStep('done');
      setFeedback({
        type: 'offline',
        message: 'Record saved offline and waiting for synchronization.',
        detail: `Stored safely in IndexedDB (${newRecord.eventId.slice(0, 12)}). Will auto-sync when internet returns.`,
      });
    } finally {
      setVerifying(false);
    }
  };

  return (
    <StudentShell title="QR Scanner & OTP Verification">
      <div className="mb-4 flex items-center justify-between">
        <Link
          to="/student/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Student Dashboard
        </Link>
        <span className="font-mono text-xs text-slate-500">
          Step {step === 'scan' ? '1 / 2' : '2 / 2'}
        </span>
      </div>

      {feedback && (
        <div
          className={`mb-5 rounded-xl border p-4 text-sm flex items-start gap-3 ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : feedback.type === 'offline'
              ? 'border-amber-200 bg-amber-50 text-amber-950'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          {feedback.type === 'success' && <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600 mt-0.5" />}
          {feedback.type === 'offline' && <CloudOff className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />}
          {feedback.type === 'error' && <AlertCircle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />}
          <div>
            <p className="font-semibold">{feedback.message}</p>
            {feedback.detail && <p className="mt-0.5 text-xs opacity-90">{feedback.detail}</p>}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Scanner Panel */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900">
              1. Scan Teacher QR Code
            </h2>
            {scannedToken && (
              <button
                type="button"
                onClick={() => {
                  setStep('scan');
                  setScannedToken(null);
                  setScannedSession(null);
                  setFeedback(null);
                }}
                className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
              >
                Scan Different QR
              </button>
            )}
          </div>

          <QRScanner
            disabled={step === 'done'}
            onScanSuccess={handleQRDecoded}
            onCameraError={(msg) => setFeedback({ type: 'error', message: msg })}
          />
        </div>

        {/* OTP Verification Panel */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-navy-900" />
            <h2 className="font-display text-base font-semibold text-slate-900">
              2. Classroom OTP Verification
            </h2>
          </div>

          {scannedSession && scannedToken ? (
            <form onSubmit={handleVerifyAttendance} className="mt-4 space-y-5">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Session</span>
                  <span className="font-mono font-semibold text-navy-900">{scannedSession.id}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Course</span>
                  <span className="font-medium text-slate-900">
                    {scannedSession.className} · {scannedSession.subject}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Signature</span>
                  <span className="text-emerald-700 font-semibold flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    ECDSA P-256 Valid
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-3">
                  Enter the 6-digit OTP announced verbally by {scannedSession.teacherName}
                </label>
                <OTPInput
                  value={otp}
                  onChange={setOtp}
                  disabled={verifying || step === 'done'}
                />
              </div>

              {step === 'done' ? (
                <div className="space-y-2.5">
                  <Link
                    to="/student/dashboard"
                    className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-navy-900 text-sm font-semibold text-white hover:bg-navy-800"
                  >
                    Return to Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('scan');
                      setScannedToken(null);
                      setScannedSession(null);
                      setOtp('');
                      setFeedback(null);
                    }}
                    className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Scan Another Session
                  </button>
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={verifying || otp.length !== 6}
                  className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-linear-to-r from-navy-900 via-indigo-900 to-purple-800 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50 cursor-pointer"
                >
                  {verifying ? 'Verifying Cryptographically...' : 'Verify Attendance'}
                </button>
              )}
            </form>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
              <p className="text-sm font-medium text-slate-700">Waiting for QR scan</p>
              <p className="mt-1 text-xs text-slate-500">
                Scan the teacher’s rotating QR code first. Once the ECDSA signature is verified
                locally, the 6-digit OTP entry unlocks here.
              </p>
            </div>
          )}
        </div>
      </div>
    </StudentShell>
  );
};
