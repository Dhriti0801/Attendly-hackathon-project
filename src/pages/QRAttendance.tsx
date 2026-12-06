import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  StopCircle,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { QRDisplay } from '../components/QRDisplay';
import { TeacherShell } from '../components/Sidebar';
import { useAttendly } from '../context/AttendlyContext';
import { getAuthHeaders } from '../services/authService';
import { generateSigningKeyPair } from '../services/cryptoService';
import { offlineDb } from '../services/database';
import { generateSessionOtpBundle } from '../services/otpService';
import {
  createSignedQRToken,
  QR_ROTATION_SECONDS,
  renderQRDataUrl,
} from '../services/qrService';
import type { AttendanceSession, SignedQRToken, TeacherSessionSecrets } from '../types/session';

export const QRAttendance: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { sessions, attendanceRecords, pendingCount, isOnline, refreshData } = useAttendly();

  const [session, setSession] = useState<AttendanceSession | null>(null);
  const [secrets, setSecrets] = useState<TeacherSessionSecrets | null>(null);
  const [currentToken, setCurrentToken] = useState<SignedQRToken | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrSecondsLeft, setQrSecondsLeft] = useState<number>(QR_ROTATION_SECONDS);

  const [otpSlot, setOtpSlot] = useState<number>(0);
  const [otpExpiresAt, setOtpExpiresAt] = useState<number>(0);
  const [otpSecondsLeft, setOtpSecondsLeft] = useState<number>(0);
  const [otpRevealed, setOtpRevealed] = useState<boolean>(true);

  const [copiedToken, setCopiedToken] = useState(false);
  const [ending, setEnding] = useState(false);

  const secretsRef = useRef<TeacherSessionSecrets | null>(null);
  const otpSlotRef = useRef<number>(0);
  const otpExpiresAtRef = useRef<number>(0);

  secretsRef.current = secrets;
  otpSlotRef.current = otpSlot;
  otpExpiresAtRef.current = otpExpiresAt;

  // Load session and teacher secrets (or initialize secrets if teacher resumed session)
  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!sessionId) return;
      let found = sessions.find((s) => s.id === sessionId) || (await offlineDb.getSession(sessionId));
      if (!found && isOnline) {
        const res = await fetch(`/api/sessions/${encodeURIComponent(sessionId)}`, {
          headers: getAuthHeaders(),
        });
        if (res.ok) {
          const data = await res.json();
          found = data.session;
        }
      }
      if (!mounted || !found) return;

      let loadedSecrets = await offlineDb.getTeacherSecrets(found.id);
      if (!loadedSecrets) {
        // Provision fresh teacher signing material if missing on this device
        const { privateKeyJwk, publicKeyJwk } = await generateSigningKeyPair();
        const { verifierPepper, otpCodes, otpVerifiers } = await generateSessionOtpBundle(found.id, 30);
        found = { ...found, publicKeyJwk, verifierPepper, otpVerifiers };
        await offlineDb.saveSession(found);
        loadedSecrets = {
          sessionId: found.id,
          privateKeyJwk,
          otpCodes,
          currentOtpSlot: 0,
          currentOtpExpiresAt: 0,
        };
        await offlineDb.saveTeacherSecrets(loadedSecrets);
      }

      setSession(found);
      setSecrets(loadedSecrets);
      setOtpSlot(loadedSecrets.currentOtpSlot || 0);
      setOtpExpiresAt(loadedSecrets.currentOtpExpiresAt || 0);
    })();
    return () => {
      mounted = false;
    };
  }, [sessionId, sessions, isOnline]);

  const rotateQRNow = useCallback(async () => {
    if (!session || !secretsRef.current || session.status !== 'active') return;
    const token = await createSignedQRToken({
      sessionId: session.id,
      privateKeyJwk: secretsRef.current.privateKeyJwk,
      otpSlot: otpSlotRef.current,
      otpExpiresAt: otpExpiresAtRef.current,
    });
    const url = await renderQRDataUrl(token);
    setCurrentToken(token);
    setQrDataUrl(url);
    setQrSecondsLeft(QR_ROTATION_SECONDS);

    if (isOnline) {
      fetch(`/api/sessions/${encodeURIComponent(session.id)}/qr-token`, {
        method: 'POST',
        headers: getAuthHeaders(),
      }).catch(() => undefined);
    }
  }, [session, isOnline]);

  // Initial QR generation and 1-second countdown + automatic 15-second rotation
  useEffect(() => {
    if (!session || !secrets || session.status !== 'active') return;
    rotateQRNow();

    const interval = setInterval(() => {
      setQrSecondsLeft((prev) => {
        if (prev <= 1) {
          rotateQRNow();
          return QR_ROTATION_SECONDS;
        }
        return prev - 1;
      });

      const exp = otpExpiresAtRef.current;
      if (exp > Date.now()) {
        setOtpSecondsLeft(Math.ceil((exp - Date.now()) / 1000));
      } else {
        setOtpSecondsLeft(0);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [session, secrets, rotateQRNow]);

  const handleGenerateOrRegenerateOtp = async () => {
    if (!session || !secrets) return;
    const nextSlot = otpExpiresAt === 0 ? otpSlot : (otpSlot + 1) % secrets.otpCodes.length;
    const nextExpiresAt = Date.now() + session.otpValiditySeconds * 1000;

    setOtpSlot(nextSlot);
    setOtpExpiresAt(nextExpiresAt);
    setOtpSecondsLeft(session.otpValiditySeconds);
    otpSlotRef.current = nextSlot;
    otpExpiresAtRef.current = nextExpiresAt;

    const updatedSecrets: TeacherSessionSecrets = {
      ...secrets,
      currentOtpSlot: nextSlot,
      currentOtpExpiresAt: nextExpiresAt,
    };
    setSecrets(updatedSecrets);
    await offlineDb.saveTeacherSecrets(updatedSecrets);

    const updatedSession: AttendanceSession = {
      ...session,
      activeOtpSlot: nextSlot,
      activeOtpExpiresAt: nextExpiresAt,
    };
    setSession(updatedSession);
    await offlineDb.saveSession(updatedSession);

    if (isOnline) {
      fetch(`/api/sessions/${encodeURIComponent(session.id)}/otp`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ slot: nextSlot, expiresAt: nextExpiresAt }),
      }).catch(() => undefined);
    }

    // Immediately re-sign QR with new otpSlot & otpExpiresAt (plaintext OTP still NEVER included)
    await rotateQRNow();
  };

  const handleExpireOtpNow = async () => {
    if (!session || !secrets) return;
    setOtpExpiresAt(0);
    setOtpSecondsLeft(0);
    otpExpiresAtRef.current = 0;
    await offlineDb.saveTeacherSecrets({ ...secrets, currentOtpExpiresAt: 0 });
    await rotateQRNow();
  };

  const handleEndSession = async () => {
    if (!session) return;
    setEnding(true);
    try {
      const endedSession: AttendanceSession = { ...session, status: 'ended', endedAt: Date.now() };
      await offlineDb.saveSession(endedSession);
      if (isOnline) {
        await fetch(`/api/sessions/${encodeURIComponent(session.id)}/end`, {
          method: 'POST',
          headers: getAuthHeaders(),
        });
      }
      await refreshData();
      navigate('/teacher/dashboard');
    } finally {
      setEnding(false);
    }
  };

  const handleCopyToken = async () => {
    if (!currentToken) return;
    await navigator.clipboard.writeText(JSON.stringify(currentToken));
    setCopiedToken(true);
    setTimeout(() => setCopiedToken(false), 2000);
  };

  const handleDownloadQrPng = () => {
    if (!qrDataUrl || !session) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `${session.id}-qr.png`;
    link.click();
  };

  const activeOtpCode = secrets ? secrets.otpCodes[otpSlot] : '------';
  const otpActive = otpSecondsLeft > 0;
  const sessionPresentCount = session
    ? attendanceRecords.filter((r) => r.sessionId === session.id && r.status === 'present').length
    : 0;

  if (!session) {
    return (
      <TeacherShell title="QR Attendance Projector" breadcrumb="Attendly / QR Attendance">
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-700">Loading attendance session...</p>
        </div>
      </TeacherShell>
    );
  }

  return (
    <TeacherShell
      title={`${session.className} — ${session.subject}`}
      breadcrumb={`Attendly / Live QR Attendance / ${session.id}`}
    >
      {/* Top Status Strip */}
      <div className="mb-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Session ID</p>
          <p className="mt-1 font-mono text-sm font-bold text-navy-900 tabular-nums">{session.id}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Present Count</p>
          <p className="mt-1 font-mono text-sm font-bold text-emerald-700 tabular-nums flex items-center gap-1.5">
            <Users className="w-4 h-4" />
            {sessionPresentCount} / {session.totalStrength}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Pending Sync</p>
          <p className="mt-1 font-mono text-sm font-bold text-amber-700 tabular-nums">
            {pendingCount} queued
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Connectivity</p>
          <p className="mt-1 text-sm font-semibold text-slate-900 flex items-center gap-1.5">
            {isOnline ? (
              <>
                <Wifi className="w-4 h-4 text-emerald-600" /> Online
              </>
            ) : (
              <>
                <WifiOff className="w-4 h-4 text-amber-600" /> Offline-Ready
              </>
            )}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Projector-Friendly QR Center Stage */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
            <div>
              <h2 className="font-display text-xl font-bold text-navy-900">
                Scan to Mark Attendance
              </h2>
              <p className="text-xs text-slate-500">
                {session.className} · {session.section} · {session.date}
              </p>
            </div>
            <button
              type="button"
              onClick={rotateQRNow}
              disabled={session.status !== 'active'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Rotate Now
            </button>
          </div>

          <QRDisplay
            qrDataUrl={qrDataUrl}
            token={currentToken}
            secondsRemaining={qrSecondsLeft}
            rotationDuration={QR_ROTATION_SECONDS}
          />

          {/* Single-device evaluation helpers (copy signed QR payload ONLY — never includes OTP) */}
          <div className="mt-6 w-full border-t border-slate-100 pt-4 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyToken}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {copiedToken ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedToken ? 'Signed QR Token Copied' : 'Copy Signed QR Token'}
            </button>
            <button
              type="button"
              onClick={handleDownloadQrPng}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download QR PNG
            </button>
          </div>
        </div>

        {/* Teacher-Only Verbal Classroom OTP Control Panel */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-navy-950 p-6 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-indigo-300" />
                <h3 className="font-display text-base font-semibold">
                  Teacher-Only Classroom OTP
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOtpRevealed(!otpRevealed)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-white/15 cursor-pointer"
              >
                {otpRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {otpRevealed ? 'Hide' : 'Reveal'}
              </button>
            </div>

            <p className="mt-2 text-xs text-slate-300 leading-relaxed">
              Announce this code verbally to students inside the classroom. Never project this panel
              or embed the OTP inside the QR code.
            </p>

            <div className="mt-5 rounded-xl border border-white/15 bg-white/5 p-5 text-center">
              {otpActive ? (
                <>
                  <p className="text-[11px] text-indigo-300 font-medium">
                    Active Verbal OTP · Slot #{otpSlot + 1}
                  </p>
                  <p className="mt-2 font-mono text-4xl font-bold tracking-[0.25em] text-white tabular-nums">
                    {otpRevealed ? activeOtpCode : '••••••'}
                  </p>
                  <p className="mt-3 font-mono text-xs text-amber-300 tabular-nums">
                    Expires in {otpSecondsLeft}s
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-medium text-slate-200">No active OTP window</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Click Generate OTP below to open a {session.otpValiditySeconds}-second verbal window.
                  </p>
                </>
              )}
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleGenerateOrRegenerateOtp}
                disabled={session.status !== 'active'}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-linear-to-r from-indigo-600 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-4 h-4" />
                {otpActive ? 'Regenerate OTP' : 'Generate OTP'}
              </button>
              <button
                type="button"
                onClick={handleExpireOtpNow}
                disabled={!otpActive}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                Expire OTP
              </button>
            </div>
          </div>

          {/* Session Controls */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Configured OTP Window</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {session.otpValiditySeconds}s
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Cryptographic Payload</span>
              <span className="font-medium text-emerald-700">OTP excluded from QR</span>
            </div>
            <button
              type="button"
              disabled={ending || session.status !== 'active'}
              onClick={handleEndSession}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
            >
              <StopCircle className="w-4 h-4" />
              {ending ? 'Ending Session...' : 'End Attendance Session'}
            </button>
          </div>
        </div>
      </div>
    </TeacherShell>
  );
};
