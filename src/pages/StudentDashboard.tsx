import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  DownloadCloud,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { StudentShell } from '../components/StudentShell';
import { useAttendly } from '../context/AttendlyContext';
import { fetchSessionsWithCache } from '../services/syncService';

export const StudentDashboard: React.FC = () => {
  const {
    user,
    attendanceRecords,
    sessions,
    pendingCount,
    isOnline,
    isSyncing,
    runSyncNow,
    refreshData,
  } = useAttendly();

  const [preparingOffline, setPreparingOffline] = useState(false);
  const [prepMessage, setPrepMessage] = useState('');

  const myRecords = attendanceRecords.filter((r) => !user || r.studentId === user.id);
  const presentCount = myRecords.filter((r) => r.status === 'present').length;
  const totalCount = Math.max(myRecords.length, 1);
  const attendancePct = Math.round((presentCount / totalCount) * 100);

  const todayStr = new Date().toISOString().slice(0, 10);
  const todayMarked = myRecords.some((r) => r.date === todayStr && r.status === 'present');

  // SVG progress ring math
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (attendancePct / 100) * circumference;

  const handlePrepareOffline = async () => {
    setPreparingOffline(true);
    setPrepMessage('');
    try {
      const syncedSessions = await fetchSessionsWithCache(isOnline);
      await refreshData();
      setPrepMessage(
        `Prepared ${syncedSessions.length} session verification keys & OTP commitments in IndexedDB. Ready for Airplane Mode.`
      );
    } finally {
      setPreparingOffline(false);
    }
  };

  return (
    <StudentShell title="Student Attendance">
      {/* Student Profile Hero Card + Scan CTA */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <img
                src={user?.avatarUrl || '/src/assets/images/avatar_student_profile_1795208559641.jpg'}
                alt={user?.name || 'Student'}
                referrerPolicy="no-referrer"
                className="h-14 w-14 rounded-2xl object-cover border border-slate-200 shrink-0"
              />
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold text-slate-900 truncate">
                  {user?.name || 'Maya Lin'}
                </h2>
                <p className="font-mono text-xs text-slate-600 tabular-nums">
                  {user?.rollNumber || 'CS-2026-042'} · {user?.className || 'B.Tech CS-3A'}
                </p>
                <p className="text-xs text-slate-500">{user?.section || 'Section A'}</p>
              </div>
            </div>

            {/* Attendance Ring */}
            <div className="relative h-22 w-22 shrink-0 flex items-center justify-center">
              <svg className="h-22 w-22 -rotate-90" viewBox="0 0 96 96">
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="8"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  fill="none"
                  stroke="#1E3A8A"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                />
              </svg>
              <span className="absolute font-mono text-sm font-bold text-navy-900 tabular-nums">
                {attendancePct}%
              </span>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4">
            <div>
              <p className="text-[11px] text-slate-500">Today’s Status</p>
              <p className="mt-1 text-xs font-semibold text-slate-900 flex items-center gap-1">
                {todayMarked ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Marked Present
                  </>
                ) : (
                  <>
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    Awaiting Scan
                  </>
                )}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Network</p>
              <p className="mt-1 text-xs font-semibold text-slate-900 flex items-center gap-1">
                {isOnline ? (
                  <>
                    <Wifi className="w-3.5 h-3.5 text-emerald-600" /> Online
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3.5 h-3.5 text-amber-600" /> Offline
                  </>
                )}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Pending Sync</p>
              <p className="mt-1 font-mono text-xs font-bold text-slate-900 tabular-nums">
                {pendingCount} records
              </p>
            </div>
          </div>
        </div>

        {/* Primary Action: Scan Teacher QR */}
        <div className="lg:col-span-5 rounded-2xl bg-linear-to-br from-navy-950 via-navy-900 to-indigo-950 p-6 text-white flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-300">
              <ShieldCheck className="w-4 h-4" />
              Offline-Ready Verification
            </div>
            <h3 className="mt-2 font-display text-xl font-bold">
              Mark Classroom Attendance
            </h3>
            <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
              Scan the rotating QR code displayed by your teacher and enter the classroom OTP they
              announce verbally. Works in Airplane Mode once prepared.
            </p>
          </div>

          <div className="mt-6 space-y-2.5">
            <Link
              to="/student/scanner"
              className="flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl bg-white px-5 py-3 text-sm font-bold text-navy-900 hover:bg-slate-100 transition-colors"
            >
              <QrCode className="w-5 h-5" />
              Scan QR Code
            </Link>

            <button
              type="button"
              disabled={preparingOffline || !isOnline}
              onClick={handlePrepareOffline}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/15 disabled:opacity-50 cursor-pointer"
            >
              <DownloadCloud className="w-4 h-4" />
              {preparingOffline
                ? 'Caching Keys...'
                : `Prepare Offline Keys (${sessions.length} sessions cached)`}
            </button>
          </div>
        </div>
      </div>

      {prepMessage && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
          {prepMessage}
        </div>
      )}

      {/* Pending Sync Action Bar */}
      {pendingCount > 0 && (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-amber-950">
              {pendingCount} attendance record(s) waiting in local IndexedDB
            </p>
            <p className="text-xs text-amber-800">
              Records stay safely stored on your device until confirmed by the server.
            </p>
          </div>
          <button
            type="button"
            disabled={!isOnline || isSyncing}
            onClick={() => runSyncNow('manual')}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-amber-900 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-950 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Syncing...' : 'Sync Now'}
          </button>
        </div>
      )}

      {/* Recent Attendance History */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Recent Attendance History
          </h3>
          <Link to="/student/sync" className="text-xs font-semibold text-indigo-700 hover:underline">
            Sync Details
          </Link>
        </div>

        {myRecords.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            No attendance records yet. Tap Scan QR Code during class to mark attendance.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {myRecords.map((rec) => (
              <div
                key={rec.eventId}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-4"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {rec.subject}{' '}
                    <span className="text-xs font-normal text-slate-500">· {rec.className}</span>
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                    {rec.date} ·{' '}
                    {new Date(rec.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    · {rec.sessionId}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <StatusBadge type={rec.status} />
                  <StatusBadge type={rec.syncStatus} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </StudentShell>
  );
};
