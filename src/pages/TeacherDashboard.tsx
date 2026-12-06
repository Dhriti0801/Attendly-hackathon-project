import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  CloudUpload,
  PlusCircle,
  QrCode,
  TrendingUp,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import { TeacherShell } from '../components/Sidebar';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import { useAttendly } from '../context/AttendlyContext';
import { getAuthHeaders } from '../services/authService';
import { offlineDb } from '../services/database';
import type { WeeklyAttendancePoint } from '../types/attendance';

export const TeacherDashboard: React.FC = () => {
  const {
    user,
    activeSession,
    sessions,
    attendanceRecords,
    pendingCount,
    isOnline,
    refreshData,
  } = useAttendly();

  const [weekly, setWeekly] = useState<WeeklyAttendancePoint[]>([
    { day: 'Mon', date: '2026-11-16', present: 55, total: 62, rate: 89 },
    { day: 'Tue', date: '2026-11-17', present: 57, total: 62, rate: 92 },
    { day: 'Wed', date: '2026-11-18', present: 54, total: 62, rate: 87 },
    { day: 'Thu', date: '2026-11-19', present: 58, total: 62, rate: 94 },
    { day: 'Fri', date: '2026-11-20', present: 56, total: 62, rate: 90 },
  ]);
  const [hoveredDay, setHoveredDay] = useState<WeeklyAttendancePoint | null>(null);
  const [endingSession, setEndingSession] = useState(false);

  useEffect(() => {
    if (!isOnline) return;
    fetch('/api/reports', { headers: getAuthHeaders() })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.weekly) setWeekly(data.weekly);
      })
      .catch(() => undefined);
  }, [isOnline, attendanceRecords.length]);

  const referenceSession = activeSession || sessions[0] || null;
  const totalStudents = referenceSession?.totalStrength || 62;

  const presentStudents = activeSession
    ? attendanceRecords.filter((r) => r.sessionId === activeSession.id && r.status === 'present').length
    : attendanceRecords.filter((r) => r.status === 'present').length;

  const displayPresent = activeSession ? presentStudents : Math.min(totalStudents, presentStudents || 54);
  const absentStudents = Math.max(0, totalStudents - displayPresent);
  const attendancePct = totalStudents > 0 ? Math.round((displayPresent / totalStudents) * 100) : 0;

  const handleEndSession = async () => {
    if (!activeSession) return;
    setEndingSession(true);
    try {
      const updated = { ...activeSession, status: 'ended' as const, endedAt: Date.now() };
      await offlineDb.saveSession(updated);
      if (isOnline) {
        await fetch(`/api/sessions/${encodeURIComponent(activeSession.id)}/end`, {
          method: 'POST',
          headers: getAuthHeaders(),
        });
      }
      await refreshData();
    } finally {
      setEndingSession(false);
    }
  };

  const recentActivity = attendanceRecords.slice(0, 6);

  return (
    <TeacherShell title="Teacher Overview" breadcrumb="Attendly / Faculty Workspace">
      {/* Welcome Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Welcome back, {user?.name || 'Prof. Elena Vance'}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {user?.department || 'Computer Science & Distributed Systems'} · Offline-first classroom control center
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to="/teacher/create-session"
            className="inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-navy-900 via-indigo-900 to-purple-800 px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 whitespace-nowrap shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            Create Session
          </Link>
          {activeSession && (
            <Link
              to={`/teacher/qr/${activeSession.id}`}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <QrCode className="w-4 h-4" />
              Project QR & OTP
            </Link>
          )}
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Students"
          value={totalStudents}
          helper={referenceSession ? `${referenceSession.className} · ${referenceSession.section}` : 'Enrolled cohort'}
          icon={Users}
          tone="navy"
        />
        <StatCard
          label="Present Students"
          value={displayPresent}
          helper={activeSession ? 'Verified in active session' : 'Latest recorded total'}
          icon={UserCheck}
          tone="emerald"
        />
        <StatCard
          label="Absent Students"
          value={absentStudents}
          helper="Remaining in cohort"
          icon={UserX}
          tone="rose"
        />
        <StatCard
          label="Attendance Percentage"
          value={`${attendancePct}%`}
          helper={`${pendingCount} pending sync in IndexedDB`}
          icon={TrendingUp}
          tone="indigo"
        />
      </div>

      {/* Active Session Card + Weekly Attendance Chart */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Active Attendance Session */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Active Attendance Session
              </h3>
              {activeSession ? (
                <StatusBadge type="active" label="Live Session" />
              ) : (
                <StatusBadge type="ended" label="No Active Session" />
              )}
            </div>

            {activeSession ? (
              <div className="mt-5 space-y-3.5 text-sm">
                <div className="flex items-center justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Class & Section</span>
                  <span className="font-semibold text-slate-900">
                    {activeSession.className} · {activeSession.section}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Subject</span>
                  <span className="font-semibold text-slate-900">{activeSession.subject}</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Session ID</span>
                  <span className="font-mono text-xs font-semibold text-indigo-700 tabular-nums">
                    {activeSession.id}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Present Students</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {presentStudents} / {activeSession.totalStrength}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">QR Rotation</span>
                  <span className="font-medium text-emerald-700">Rotating every 15s (ECDSA)</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-slate-500">OTP Status</span>
                  <span className="font-medium text-slate-900">
                    {activeSession.activeOtpExpiresAt > Date.now()
                      ? `Active (${activeSession.otpValiditySeconds}s window)`
                      : 'Ready to generate on QR screen'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
                <QrCode className="mx-auto h-8 w-8 text-slate-400" />
                <p className="mt-3 text-sm font-medium text-slate-800">
                  No classroom session is currently active
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Start a new session to project a 15-second rotating QR code and verbal classroom OTP.
                </p>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100">
            {activeSession ? (
              <>
                <Link
                  to={`/teacher/qr/${activeSession.id}`}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-navy-800 whitespace-nowrap"
                >
                  <QrCode className="w-4 h-4" />
                  Open QR Screen
                </Link>
                <button
                  type="button"
                  disabled={endingSession}
                  onClick={handleEndSession}
                  className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer whitespace-nowrap"
                >
                  {endingSession ? 'Ending...' : 'End Session'}
                </button>
              </>
            ) : (
              <Link
                to="/teacher/create-session"
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-navy-800"
              >
                <PlusCircle className="w-4 h-4" />
                Start New Attendance Session
              </Link>
            )}
          </div>
        </div>

        {/* Weekly Attendance Chart */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Weekly Classroom Attendance Trend
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Daily verified attendance across CS-3A lectures
              </p>
            </div>
            <div className="text-right font-mono text-xs text-slate-600 tabular-nums">
              {hoveredDay
                ? `${hoveredDay.day}: ${hoveredDay.present}/${hoveredDay.total} (${hoveredDay.rate}%)`
                : 'Hover bar for details'}
            </div>
          </div>

          {/* Crisp Responsive Bar Visualization */}
          <div className="mt-8 grid grid-cols-5 gap-4 items-end h-52 pt-4">
            {weekly.map((point) => (
              <button
                key={point.day}
                type="button"
                onMouseEnter={() => setHoveredDay(point)}
                onMouseLeave={() => setHoveredDay(null)}
                onFocus={() => setHoveredDay(point)}
                className="group flex flex-col items-center h-full justify-end cursor-pointer focus:outline-none"
              >
                <span className="mb-2 font-mono text-xs font-semibold text-slate-700 tabular-nums">
                  {point.rate}%
                </span>
                <div className="w-full max-w-[54px] h-36 rounded-lg bg-slate-100 flex items-end overflow-hidden p-1">
                  <div
                    className="w-full rounded-md bg-linear-to-t from-navy-900 via-indigo-700 to-purple-600 transition-transform duration-200 group-hover:opacity-90 origin-bottom"
                    style={{ height: `${Math.max(12, point.rate)}%` }}
                  />
                </div>
                <span className="mt-2.5 text-xs font-medium text-slate-700">{point.day}</span>
                <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                  {point.present}/{point.total}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <span className="flex items-center gap-2">
              <CloudUpload className="w-4 h-4 text-indigo-600" />
              Pending synchronization queue: <strong className="font-mono tabular-nums">{pendingCount}</strong> records
            </span>
            <Link to="/teacher/sync" className="font-semibold text-indigo-700 hover:underline">
              Open Sync Dashboard
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Attendance Activity */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Recent Attendance Activity
          </h3>
          <Link to="/teacher/records" className="text-xs font-semibold text-indigo-700 hover:underline">
            View All Records
          </Link>
        </div>

        <div className="divide-y divide-slate-100">
          {recentActivity.map((item) => (
            <div
              key={item.eventId}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-6 py-3.5 text-sm"
            >
              <div className="flex items-center gap-3 min-w-0">
                {item.status === 'present' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <Clock className="w-4 h-4 text-rose-500 shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 truncate">
                    {item.studentName}{' '}
                    <span className="font-mono text-xs text-slate-500">({item.rollNumber})</span>
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {item.className} · {item.subject} · {item.sessionId}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4 shrink-0 pl-7 sm:pl-0">
                <StatusBadge type={item.syncStatus} />
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {new Date(item.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </TeacherShell>
  );
};
