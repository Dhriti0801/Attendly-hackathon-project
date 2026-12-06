import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CloudOff, Home, LogOut, QrCode, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { useAttendly } from '../context/AttendlyContext';
import { PWAInstallButton } from './PWAInstallButton';

interface StudentShellProps {
  title: string;
  children: React.ReactNode;
}

export const StudentShell: React.FC<StudentShellProps> = ({ title, children }) => {
  const {
    user,
    logout,
    isOnline,
    simulatedOffline,
    toggleSimulatedOffline,
    pendingCount,
  } = useAttendly();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const tabs = [
    { label: 'Overview', to: '/student/dashboard', icon: Home },
    { label: 'Scan QR', to: '/student/scanner', icon: QrCode },
    { label: 'Sync Queue', to: '/student/sync', icon: RefreshCw, badge: pendingCount },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col pb-20 lg:pb-8">
      {/* Compact Sticky Header (<= 56px on mobile) */}
      <header className="sticky top-0 z-30 h-14 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6 min-w-0">
            <Link
              to="/student/dashboard"
              className="font-display text-base font-bold tracking-tight text-navy-900 flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-linear-to-br from-navy-900 to-indigo-700 text-white text-xs font-bold">
                A
              </span>
              Attendly
            </Link>

            <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
              {tabs.map((tab) => {
                const active = location.pathname === tab.to;
                return (
                  <Link
                    key={tab.to}
                    to={tab.to}
                    className={`whitespace-nowrap shrink-0 transition-colors ${
                      active ? 'text-navy-900 font-semibold' : 'text-slate-500 hover:text-navy-900'
                    }`}
                  >
                    {tab.label}
                    {tab.badge ? ` (${tab.badge})` : ''}
                  </Link>
                );
              })}
            </nav>
          </div>

          <span className="lg:hidden text-sm font-semibold text-slate-900 truncate">{title}</span>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton />
            </div>
            <button
              type="button"
              onClick={toggleSimulatedOffline}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                isOnline
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-300 bg-amber-50 text-amber-900'
              }`}
            >
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {isOnline ? 'Online' : simulatedOffline ? 'Airplane (Sim)' : 'Offline'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Logout"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden md:inline ml-1.5">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {!isOnline && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-900">
          <div className="mx-auto max-w-6xl flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <CloudOff className="w-4 h-4 shrink-0" />
              Offline Mode — Attendance saves to IndexedDB and syncs automatically when online.
            </span>
            {simulatedOffline && (
              <button
                type="button"
                onClick={toggleSimulatedOffline}
                className="underline font-semibold whitespace-nowrap cursor-pointer"
              >
                Go Online
              </button>
            )}
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-6">
        <div className="mb-5 hidden lg:flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">
              {user?.className || 'B.Tech CS-3A'} · {user?.rollNumber || 'Student Portal'}
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-900">{title}</h1>
          </div>
        </div>
        {children}
      </main>

      {/* Mobile Bottom Thumb-Zone Tab Bar (<= 64px height) */}
      <nav
        aria-label="Student mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 lg:hidden border-t border-slate-200 bg-white/95 backdrop-blur-md"
      >
        <div className="grid grid-cols-3 h-16">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = location.pathname === tab.to;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={`relative flex flex-col items-center justify-center min-h-[44px] ${
                  active ? 'text-navy-900 font-semibold' : 'text-slate-500'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="mt-1 text-[11px] leading-none">{tab.label}</span>
                {tab.badge ? (
                  <span className="absolute top-2 right-1/4 rounded-full bg-amber-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums">
                    {tab.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
