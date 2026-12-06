import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Database,
  Play,
  RefreshCw,
  Server,
  ShieldCheck,
  Smartphone,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { TeacherShell } from '../components/Sidebar';
import { StatCard } from '../components/StatCard';
import { StudentShell } from '../components/StudentShell';
import { useAttendly } from '../context/AttendlyContext';
import {
  fetchServerSyncStatus,
  simulateSixtyReconnections,
} from '../services/syncService';
import type { SyncLogEntry } from '../types/attendance';

export const SyncDashboard: React.FC = () => {
  const {
    user,
    activeSession,
    sessions,
    attendanceRecords,
    pendingCount,
    lastSyncAt,
    isOnline,
    simulatedOffline,
    toggleSimulatedOffline,
    isSyncing,
    runSyncNow,
    refreshData,
  } = useAttendly();

  const [serverLogs, setServerLogs] = useState<SyncLogEntry[]>([]);
  const [simRunning, setSimRunning] = useState(false);
  const [includeDupes, setIncludeDupes] = useState(true);
  const [simResult, setSimResult] = useState<{
    totalRequests: number;
    accepted: number;
    duplicates: number;
    rejected: number;
    durationMs: number;
  } | null>(null);
  const [syncNotice, setSyncNotice] = useState('');

  useEffect(() => {
    if (!isOnline) return;
    fetchServerSyncStatus().then((res) => {
      if (res?.logs) setServerLogs(res.logs);
    });
  }, [isOnline, attendanceRecords.length]);

  const totalLocal = attendanceRecords.length;
  const failedCount = attendanceRecords.filter((r) => r.syncStatus === 'failed').length;
  const syncedCount = attendanceRecords.filter((r) => r.syncStatus === 'synced').length;

  const handleManualSync = async () => {
    const summary = await runSyncNow('manual');
    setSyncNotice(summary.message);
    if (isOnline) {
      const status = await fetchServerSyncStatus();
      if (status?.logs) setServerLogs(status.logs);
    }
  };

  const handleSimulate60 = async () => {
    if (!isOnline) {
      setSyncNotice('Turn network back Online to test 60 simultaneous device reconnections against the Express server.');
      return;
    }
    setSimRunning(true);
    setSimResult(null);
    setSyncNotice('');
    try {
      const targetSession = activeSession || sessions[0];
      const res = await simulateSixtyReconnections({
        sessionId: targetSession?.id || `SES-SIM-${Date.now().toString().slice(-4)}`,
        className: targetSession?.className || 'B.Tech CS-3A',
        section: targetSession?.section || 'Section A',
        subject: targetSession?.subject || 'Distributed Systems',
        includeDuplicates: includeDupes,
      });
      setSimResult(res);
      await refreshData();
      const status = await fetchServerSyncStatus();
      if (status?.logs) setServerLogs(status.logs);
    } finally {
      setSimRunning(false);
    }
  };

  const content = (
    <div className="space-y-6">
      {/* Architecture Clarity Notice */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
        <div>
          <span className="font-semibold text-navy-900">Sync Architecture Scope:</span>{' '}
          IndexedDB local queueing, automatic reconnect upload, and Express idempotent deduplication
          are live. Server persistence uses a local file-backed relational store (PostgreSQL-schema
          compatible), and the 60-student burst fires concurrent simulated device payloads.
        </div>
        <button
          type="button"
          onClick={toggleSimulatedOffline}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
            simulatedOffline
              ? 'border-amber-300 bg-amber-50 text-amber-900'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
          }`}
        >
          {isOnline ? <Wifi className="w-3.5 h-3.5 text-emerald-600" /> : <WifiOff className="w-3.5 h-3.5 text-amber-700" />}
          {simulatedOffline ? 'Resume Connectivity' : 'Simulate Offline Mode'}
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Locally Stored"
          value={totalLocal}
          helper="IndexedDB attendance store"
          icon={Database}
          tone="navy"
        />
        <StatCard
          label="Pending Records"
          value={pendingCount}
          helper="Retained safely until confirmed"
          icon={RefreshCw}
          tone="amber"
        />
        <StatCard
          label="Successfully Synchronized"
          value={syncedCount}
          helper={lastSyncAt ? `Last sync ${new Date(lastSyncAt).toLocaleTimeString()}` : 'Ready'}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Failed / Retry Queued"
          value={failedCount}
          helper="Never deleted before confirmation"
          icon={Server}
          tone="rose"
        />
      </div>

      {/* Animated Sync Visualization + Sync Now Control */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Device-to-Server Idempotent Pipeline
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Records stay marked pending in IndexedDB until the Express server returns explicit
              confirmation after enforcing UNIQUE(student_id, session_id).
            </p>
          </div>
          <button
            type="button"
            disabled={isSyncing || !isOnline}
            onClick={handleManualSync}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-linear-to-r from-navy-900 via-indigo-900 to-purple-800 px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Synchronizing...' : 'Sync Now'}
          </button>
        </div>

        {/* Visual Pipeline Diagram */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2.5 font-semibold text-sm text-navy-900">
              <Smartphone className="w-5 h-5 text-indigo-600" />
              Student IndexedDB Queue
            </div>
            <p className="mt-2 font-mono text-xs text-slate-600 tabular-nums">
              {pendingCount} pending · {totalLocal} total events
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Signed ECDSA QR + OTP verified locally
            </p>
          </div>

          <div className="flex flex-col items-center justify-center py-2">
            <div className="relative h-8 w-full max-w-[240px] overflow-hidden flex items-center">
              <div className="h-0.5 w-full bg-slate-200" />
              {isOnline && (isSyncing || simRunning || pendingCount > 0) && (
                <div className="animate-packet-flow absolute left-0 h-3 w-8 rounded-full bg-linear-to-r from-indigo-600 to-purple-600" />
              )}
            </div>
            <p className="mt-1 text-[11px] font-mono text-slate-500">
              {isOnline
                ? 'POST /api/attendance/sync (Idempotent)'
                : 'Paused offline · Local records preserved'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-navy-950 p-4 text-white">
            <div className="flex items-center gap-2.5 font-semibold text-sm">
              <Cloud className="w-5 h-5 text-sky-400" />
              Express + Unique Constraint Store
            </div>
            <p className="mt-2 font-mono text-xs text-slate-300 tabular-nums">
              UNIQUE(student_id, session_id)
            </p>
            <p className="mt-1 text-[11px] text-emerald-300 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Server ECDSA signature check active
            </p>
          </div>
        </div>

        {syncNotice && (
          <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-medium text-indigo-900">
            {syncNotice}
          </div>
        )}
      </div>

      {/* 60 Simultaneous Student Reconnections Simulator (Visible to Teachers, or demo bench) */}
      {user?.role === 'teacher' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                60 Simultaneous Student Reconnections Bench
              </h3>
              <p className="mt-1 text-xs text-slate-600 max-w-2xl">
                Simulates 60 students regaining Wi-Fi simultaneously at the end of a lecture and
                uploading queued IndexedDB attendance records in parallel waves, optionally with
                duplicate retries.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeDupes}
                  onChange={(e) => setIncludeDupes(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-navy-900"
                />
                Include 10 duplicate retries
              </label>
              <button
                type="button"
                disabled={simRunning || !isOnline}
                onClick={handleSimulate60}
                className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                {simRunning ? 'Running 60-Device Burst...' : 'Simulate 60 Reconnections'}
              </button>
            </div>
          </div>

          {simResult && (
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-5 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div>
                <p className="text-[11px] text-slate-500">Requests Dispatched</p>
                <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {simResult.totalRequests}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">New Accepted</p>
                <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                  {simResult.accepted}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Duplicates Blocked</p>
                <p className="mt-1 font-mono text-lg font-bold text-indigo-700 tabular-nums">
                  {simResult.duplicates}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Rejected</p>
                <p className="mt-1 font-mono text-lg font-bold text-rose-700 tabular-nums">
                  {simResult.rejected}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Batch Latency</p>
                <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {simResult.durationMs} ms
                </p>
              </div>
            </div>
          )}

          {serverLogs.length > 0 && (
            <div className="mt-6 border-t border-slate-100 pt-5">
              <h4 className="text-xs font-semibold text-slate-700 mb-3">
                Recent Server Synchronization Batches
              </h4>
              <div className="space-y-2">
                {serverLogs.slice(0, 6).map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3.5 py-2 text-xs"
                  >
                    <span className="font-mono text-slate-700 tabular-nums">
                      {new Date(log.timestamp).toLocaleTimeString()} · {log.mode.toUpperCase()}
                    </span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      Batch {log.batchSize} · Accepted {log.accepted} · Deduped {log.duplicates} ·{' '}
                      {log.durationMs}ms
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (user?.role === 'student') {
    return <StudentShell title="Synchronization Status">{content}</StudentShell>;
  }

  return (
    <TeacherShell title="Synchronization Dashboard" breadcrumb="Attendly / Offline Sync">
      {content}
    </TeacherShell>
  );
};
