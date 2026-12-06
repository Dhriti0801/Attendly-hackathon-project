import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Play, ShieldCheck, StopCircle } from 'lucide-react';
import { TeacherShell } from '../components/Sidebar';
import { useAttendly } from '../context/AttendlyContext';
import { getAuthHeaders } from '../services/authService';
import { generateSigningKeyPair } from '../services/cryptoService';
import { offlineDb } from '../services/database';
import { generateSessionOtpBundle } from '../services/otpService';

export const CreateSession: React.FC = () => {
  const { user, activeSession, isOnline, refreshData } = useAttendly();
  const navigate = useNavigate();

  const [className, setClassName] = useState('B.Tech CS-3A');
  const [subject, setSubject] = useState('Distributed Systems');
  const [section, setSection] = useState('Section A');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [totalStrength, setTotalStrength] = useState<number>(62);
  const [otpValiditySeconds, setOtpValiditySeconds] = useState<number>(30);
  const [creating, setCreating] = useState(false);
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState('');

  const handleStartSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || user.role !== 'teacher') {
      setError('Only authenticated teachers can start attendance sessions.');
      return;
    }
    setError('');
    setCreating(true);
    try {
      const codePrefix = subject
        .replace(/[^a-zA-Z0-9]/g, '')
        .slice(0, 4)
        .toUpperCase() || 'CLS';
      const sessionId = `SES-${codePrefix}-${Math.floor(1000 + Math.random() * 9000)}`;

      // Generate ECDSA P-256 keypair (private stays in teacher IndexedDB, public shared with students/server)
      const { privateKeyJwk, publicKeyJwk } = await generateSigningKeyPair();

      // Generate 30 pre-committed PBKDF2 OTP verifiers so offline student devices can validate locally
      const { verifierPepper, otpCodes, otpVerifiers } = await generateSessionOtpBundle(sessionId, 30);

      const newSessionLocal = {
        id: sessionId,
        className: className.trim(),
        subject: subject.trim(),
        section: section.trim(),
        date,
        totalStrength: Number(totalStrength) || 60,
        otpValiditySeconds: Number(otpValiditySeconds) || 30,
        status: 'active' as const,
        teacherId: user.id,
        teacherName: user.name,
        createdAt: Date.now(),
        publicKeyJwk,
        verifierPepper,
        otpVerifiers,
        presentCount: 0,
        activeOtpSlot: 0,
        activeOtpExpiresAt: 0,
      };

      // Save teacher-only private key & OTP codes locally in IndexedDB
      await offlineDb.saveTeacherSecrets({
        sessionId,
        privateKeyJwk,
        otpCodes,
        currentOtpSlot: 0,
        currentOtpExpiresAt: 0,
      });

      // Persist session in local IndexedDB
      await offlineDb.saveSession(newSessionLocal);

      // Register session on Express backend if online
      if (isOnline) {
        const res = await fetch('/api/sessions', {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            id: sessionId,
            className: newSessionLocal.className,
            subject: newSessionLocal.subject,
            section: newSessionLocal.section,
            date: newSessionLocal.date,
            totalStrength: newSessionLocal.totalStrength,
            otpValiditySeconds: newSessionLocal.otpValiditySeconds,
            publicKeyJwk,
            verifierPepper,
            otpVerifiers,
          }),
        });
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error(errBody.error || 'Failed to register session on server.');
        }
      }

      await refreshData();
      navigate(`/teacher/qr/${sessionId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start session.');
    } finally {
      setCreating(false);
    }
  };

  const handleEndActive = async () => {
    if (!activeSession) return;
    setEnding(true);
    try {
      await offlineDb.saveSession({ ...activeSession, status: 'ended', endedAt: Date.now() });
      if (isOnline) {
        await fetch(`/api/sessions/${encodeURIComponent(activeSession.id)}/end`, {
          method: 'POST',
          headers: getAuthHeaders(),
        });
      }
      await refreshData();
    } finally {
      setEnding(false);
    }
  };

  return (
    <TeacherShell title="Create Attendance Session" breadcrumb="Attendly / Sessions / New">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <form
            onSubmit={handleStartSession}
            className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6"
          >
            <div className="border-b border-slate-100 pb-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Session Configuration
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Starting a session generates a fresh ECDSA P-256 signing keypair and pre-commits
                verifiers for offline student validation.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">Class Name</label>
                <input
                  type="text"
                  required
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="e.g. B.Tech CS-3A"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Class Section</label>
                <select
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
                >
                  <option value="Section A">Section A</option>
                  <option value="Section B">Section B</option>
                  <option value="Section C">Section C</option>
                  <option value="Honors Lab">Honors Lab</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">Subject</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Distributed Systems"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Session Date</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Total Student Strength
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  required
                  value={totalStrength}
                  onChange={(e) => setTotalStrength(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm tabular-nums focus:border-indigo-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  OTP Validity Duration
                </label>
                <select
                  value={otpValiditySeconds}
                  onChange={(e) => setOtpValiditySeconds(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
                >
                  <option value={15}>15 seconds (High security)</option>
                  <option value={30}>30 seconds (Default)</option>
                  <option value={45}>45 seconds</option>
                  <option value={60}>60 seconds (Large hall)</option>
                </select>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={creating}
                className="inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-navy-900 via-indigo-900 to-purple-800 px-6 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                {creating ? 'Generating Keys & Starting...' : 'Start Attendance Session'}
              </button>

              {activeSession && (
                <button
                  type="button"
                  disabled={ending}
                  onClick={handleEndActive}
                  className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  <StopCircle className="w-4 h-4" />
                  {ending ? 'Ending...' : `End Current (${activeSession.id})`}
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Security Briefing Side Panel */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2 font-display text-sm font-semibold text-navy-900">
              <ShieldCheck className="w-5 h-5 text-indigo-600" />
              Cryptographic Session Setup
            </div>
            <ul className="space-y-3 text-xs text-slate-600 leading-relaxed">
              <li>
                <strong className="text-slate-900">ECDSA P-256 Keypair:</strong> Private signing key
                remains strictly inside your teacher browser. Public verification key is provisioned
                to student devices.
              </li>
              <li>
                <strong className="text-slate-900">15-Second QR Rotation:</strong> Tokens expire
                automatically every 15 seconds to block forwarded screenshots.
              </li>
              <li>
                <strong className="text-slate-900">Verbal Classroom OTP:</strong> Pre-committed
                salted hashes let offline students verify the spoken OTP without exposing it in the
                QR code.
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2 font-display text-sm font-semibold text-navy-900">
              <KeyRound className="w-5 h-5 text-indigo-600" />
              Teacher-Only Enforcement
            </div>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              The Express API verifies your Teacher Bearer token before registering any session ID.
              Student accounts receive <code className="font-mono">403 Forbidden</code> on session
              creation routes.
            </p>
          </div>
        </div>
      </div>
    </TeacherShell>
  );
};
