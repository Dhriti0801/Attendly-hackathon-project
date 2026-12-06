import React, { useState } from 'react';
import { CheckCircle2, Database, Radio, ShieldCheck } from 'lucide-react';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { TeacherShell } from '../components/Sidebar';
import { useAttendly } from '../context/AttendlyContext';

export const SettingsPage: React.FC = () => {
  const { user, sessions, attendanceRecords, pendingCount, isOnline, toggleSimulatedOffline, simulatedOffline } =
    useAttendly();
  const [defaultOtpSec, setDefaultOtpSec] = useState(30);
  const [qrWindowSec] = useState(15);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <TeacherShell title="Workspace Settings" breadcrumb="Attendly / Settings">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-5"
        >
          <div className="border-b border-slate-100 pb-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Classroom Verification Defaults
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Configure session timing parameters and offline verification behavior.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Faculty Account
              </label>
              <input
                type="text"
                disabled
                value={`${user?.name || 'Prof. Elena Vance'} (${user?.email || ''})`}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                QR Rotation Interval
              </label>
              <input
                type="text"
                disabled
                value={`${qrWindowSec} seconds (ECDSA P-256)`}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Default Verbal OTP Validity
            </label>
            <select
              value={defaultOtpSec}
              onChange={(e) => setDefaultOtpSec(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            >
              <option value={15}>15 seconds</option>
              <option value={30}>30 seconds (Recommended)</option>
              <option value={45}>45 seconds</option>
              <option value={60}>60 seconds</option>
            </select>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div>
              <p className="text-xs font-semibold text-slate-900">Offline Airplane Mode Simulation</p>
              <p className="text-[11px] text-slate-500">
                Current state: {isOnline ? 'Online' : simulatedOffline ? 'Simulated Offline' : 'Browser Offline'}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleSimulatedOffline}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {simulatedOffline ? 'Disable Simulation' : 'Enable Simulation'}
            </button>
          </div>

          {savedNotice && (
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
              Preferences saved.
            </div>
          )}

          <button
            type="submit"
            className="rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 cursor-pointer"
          >
            Save Preferences
          </button>
        </form>

        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2 font-display text-sm font-semibold text-navy-900">
              <Database className="w-4 h-4 text-indigo-600" />
              Local IndexedDB Storage & PWA
            </div>
            <div className="space-y-2 text-xs text-slate-600 font-mono tabular-nums">
              <div className="flex justify-between">
                <span>Cached Sessions</span>
                <span className="font-semibold text-slate-900">{sessions.length}</span>
              </div>
              <div className="flex justify-between">
                <span>Local Attendance Events</span>
                <span className="font-semibold text-slate-900">{attendanceRecords.length}</span>
              </div>
              <div className="flex justify-between">
                <span>Pending Sync Queue</span>
                <span className="font-semibold text-amber-700">{pendingCount}</span>
              </div>
            </div>
            <PWAInstallButton variant="card" />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-2">
            <div className="flex items-center gap-2 font-display text-sm font-semibold text-navy-900">
              <Radio className="w-4 h-4 text-indigo-600" />
              Future Classroom Proximity Hooks
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              The verification schema reserves optional telemetry slots for BLE classroom beacons,
              Wi-Fi RTT ranging, and ultrasonic chirp validation to pair with QR + OTP checks.
            </p>
            <div className="pt-2 flex items-center gap-1.5 text-[11px] font-medium text-indigo-700">
              <ShieldCheck className="w-3.5 h-3.5" />
              Layer 5 extensible verification ready
            </div>
          </div>
        </div>
      </div>
    </TeacherShell>
  );
};
