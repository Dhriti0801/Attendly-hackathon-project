import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CloudOff,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  QrCode,
  RefreshCw,
  Settings,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useAttendly } from '../context/AttendlyContext';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarLayoutProps {
  title: string;
  breadcrumb?: string;
  children: React.ReactNode;
}

export const TeacherShell: React.FC<SidebarLayoutProps> = ({ title, breadcrumb, children }) => {
  const {
    user,
    logout,
    activeSession,
    pendingCount,
    isOnline,
    simulatedOffline,
    toggleSimulatedOffline,
    isSyncing,
    runSyncNow,
    lastSyncBanner,
    clearSyncBanner,
  } = useAttendly();

  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const qrTarget = activeSession ? `/teacher/qr/${activeSession.id}` : '/teacher/create-session';

  const navItems = [
    { label: 'Overview', to: '/teacher/dashboard', icon: LayoutDashboard },
    { label: 'Create Session', to: '/teacher/create-session', icon: PlusCircle },
    { label: 'QR Attendance', to: qrTarget, icon: QrCode, matchPrefix: '/teacher/qr' },
    { label: 'Student Records', to: '/teacher/records', icon: Users },
    { label: 'Reports', to: '/teacher/reports', icon: FileSpreadsheet },
    { label: 'Sync Status', to: '/teacher/sync', icon: RefreshCw, badge: pendingCount > 0 ? pendingCount : undefined },
    { label: 'Settings', to: '/teacher/settings', icon: Settings },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const renderNavLinks = (onItemClick?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active =
          location.pathname === item.to ||
          (item.matchPrefix && location.pathname.startsWith(item.matchPrefix));
        return (
          <Link
            key={item.label}
            to={item.to}
            onClick={onItemClick}
            className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
              active
                ? 'bg-navy-900 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
            }`}
          >
            <span className="flex items-center gap-3">
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </span>
            {item.badge !== undefined && (
              <span
                className={`rounded-md px-1.5 py-0.5 font-mono text-xs tabular-nums ${
                  active ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
                }`}
              >
                {item.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-navy-900 flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-linear-to-br from-navy-900 to-indigo-700 text-white text-sm font-bold">
              A
            </span>
            Attendly
          </Link>
        </div>

        {renderNavLinks()}

        <div className="border-t border-slate-200 p-4 space-y-3">
          <div className="flex items-center gap-3">
            <img
              src={user?.avatarUrl || '/src/assets/images/avatar_teacher_profile_1795208559313.jpg'}
              alt={user?.name || 'Teacher'}
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-full object-cover border border-slate-200 shrink-0"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
              <p className="truncate text-xs text-slate-500">Faculty · Teacher</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white border-r border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <span className="font-display text-lg font-bold text-navy-900">Attendly</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNavLinks(() => setMobileOpen(false))}
            <div className="border-t border-slate-200 p-4">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
          <div className="flex items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open sidebar"
                className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                {breadcrumb && (
                  <p className="text-xs text-slate-500 truncate">{breadcrumb}</p>
                )}
                <h1 className="font-display text-lg font-semibold text-slate-900 truncate">
                  {title}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <PWAInstallButton />

              <button
                type="button"
                onClick={toggleSimulatedOffline}
                title="Toggle simulated offline airplane mode for testing"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isOnline
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                }`}
              >
                {isOnline ? (
                  <>
                    <Wifi className="w-3.5 h-3.5" />
                    <span>Online</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3.5 h-3.5" />
                    <span>{simulatedOffline ? 'Offline (Sim)' : 'Offline'}</span>
                  </>
                )}
              </button>

              {pendingCount > 0 && (
                <button
                  type="button"
                  onClick={() => runSyncNow('manual')}
                  disabled={isSyncing || !isOnline}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span className="tabular-nums">Sync ({pendingCount})</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {!isOnline && (
          <div className="border-b border-amber-200 bg-amber-50 px-6 py-2 text-xs font-medium text-amber-900 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <CloudOff className="w-4 h-4 shrink-0" />
              Offline Mode active — Classroom sessions and attendance records are served from local IndexedDB.
            </span>
            {simulatedOffline && (
              <button
                type="button"
                onClick={toggleSimulatedOffline}
                className="underline font-semibold hover:text-amber-950 cursor-pointer whitespace-nowrap ml-4"
              >
                Reconnect
              </button>
            )}
          </div>
        )}

        {lastSyncBanner && (
          <div className="border-b border-emerald-200 bg-emerald-50 px-6 py-2 text-xs font-medium text-emerald-900 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 shrink-0" />
              {lastSyncBanner}
            </span>
            <button
              type="button"
              onClick={clearSyncBanner}
              className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
