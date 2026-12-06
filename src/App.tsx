import React from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { AttendlyProvider, useAttendly } from './context/AttendlyContext';
import { CreateSession } from './pages/CreateSession';
import { Landing } from './pages/Landing';
import { Login } from './pages/Login';
import { QRAttendance } from './pages/QRAttendance';
import { Records } from './pages/Records';
import { Scanner } from './pages/Scanner';
import { SettingsPage } from './pages/Settings';
import { StudentDashboard } from './pages/StudentDashboard';
import { SyncDashboard } from './pages/SyncDashboard';
import { TeacherDashboard } from './pages/TeacherDashboard';
import type { UserRole } from './types/session';

const RoleGuard: React.FC<{ allowedRole: UserRole; children: React.ReactNode }> = ({
  allowedRole,
  children,
}) => {
  const { user, authReady } = useAttendly();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-600">
        Restoring Attendly session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== allowedRole) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-600" />
          <h1 className="mt-4 font-display text-xl font-bold text-slate-900">
            Access Restricted ({allowedRole === 'teacher' ? 'Teacher Only' : 'Student Only'})
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Student accounts cannot access teacher QR generation, OTP control, or session creation
            screens.
          </p>
          <Link
            to={user.role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard'}
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800"
          >
            Return to Your Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export default function App() {
  return (
    <AttendlyProvider>
      <BrowserRouter basename="/Attendly-hackathon-project">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />

          {/* Teacher-only Routes */}
          <Route
            path="/teacher/dashboard"
            element={
              <RoleGuard allowedRole="teacher">
                <TeacherDashboard />
              </RoleGuard>
            }
          />
          <Route
            path="/teacher/create-session"
            element={
              <RoleGuard allowedRole="teacher">
                <CreateSession />
              </RoleGuard>
            }
          />
          <Route
            path="/teacher/qr/:sessionId"
            element={
              <RoleGuard allowedRole="teacher">
                <QRAttendance />
              </RoleGuard>
            }
          />
          <Route
            path="/teacher/records"
            element={
              <RoleGuard allowedRole="teacher">
                <Records mode="records" />
              </RoleGuard>
            }
          />
          <Route
            path="/teacher/reports"
            element={
              <RoleGuard allowedRole="teacher">
                <Records mode="reports" />
              </RoleGuard>
            }
          />
          <Route
            path="/teacher/sync"
            element={
              <RoleGuard allowedRole="teacher">
                <SyncDashboard />
              </RoleGuard>
            }
          />
          <Route
            path="/teacher/settings"
            element={
              <RoleGuard allowedRole="teacher">
                <SettingsPage />
              </RoleGuard>
            }
          />

          {/* Student-only Routes */}
          <Route
            path="/student/dashboard"
            element={
              <RoleGuard allowedRole="student">
                <StudentDashboard />
              </RoleGuard>
            }
          />
          <Route
            path="/student/scanner"
            element={
              <RoleGuard allowedRole="student">
                <Scanner />
              </RoleGuard>
            }
          />
          <Route
            path="/student/sync"
            element={
              <RoleGuard allowedRole="student">
                <SyncDashboard />
              </RoleGuard>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AttendlyProvider>
  );
}
