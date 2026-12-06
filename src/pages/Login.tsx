import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, GraduationCap, Lock, Mail, ShieldCheck, UserCheck } from 'lucide-react';
import { useAttendly } from '../context/AttendlyContext';
import type { UserRole } from '../types/session';

export const Login: React.FC = () => {
  const { login, isOnline } = useAttendly();
  const navigate = useNavigate();

  const [role, setRole] = useState<UserRole>('teacher');
  const [email, setEmail] = useState('prof.vance@attendly.edu');
  const [password, setPassword] = useState('Teacher@2026');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showForgot, setShowForgot] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);

  const handleRoleSwitch = (nextRole: UserRole) => {
    setRole(nextRole);
    setError('');
    if (nextRole === 'teacher') {
      setEmail('prof.vance@attendly.edu');
      setPassword('Teacher@2026');
    } else {
      setEmail('maya.lin@student.attendly.edu');
      setPassword('Student@2026');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const signedIn = await login({ email, password, role });
      navigate(signedIn.role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (demoRole: UserRole, demoEmail: string, demoPassword: string) => {
    setRole(demoRole);
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
    setLoading(true);
    try {
      const signedIn = await login({
        email: demoEmail,
        password: demoPassword,
        role: demoRole,
        demoQuickLogin: true,
      });
      navigate(signedIn.role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="mx-auto w-full max-w-5xl">
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-navy-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Attendly Home
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* Left Panel: Role Context & Permissions */}
          <div className="lg:col-span-5 bg-linear-to-br from-navy-950 via-navy-900 to-indigo-950 p-8 text-white flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 font-display text-sm font-bold">
                  A
                </span>
                <span className="font-display text-lg font-bold tracking-tight">Attendly</span>
              </div>

              <h1 className="mt-8 font-display text-2xl font-bold leading-snug">
                Role-separated classroom verification
              </h1>
              <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
                Sign in as a Teacher to launch sessions, project rotating QR codes, and control verbal
                OTPs—or as a Student to scan and verify attendance even offline.
              </p>

              <div className="mt-8 space-y-4 border-t border-white/15 pt-6">
                <div>
                  <p className="text-xs font-semibold text-indigo-300">Teacher Permissions</p>
                  <p className="mt-1 text-xs text-slate-300">
                    Create sessions, generate ECDSA QR codes, control verbal OTPs, export CSV reports,
                    and monitor sync queues.
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-sky-300">Student Permissions</p>
                  <p className="mt-1 text-xs text-slate-300">
                    Scan teacher QR codes, enter verbal OTPs offline, view personal history, and sync
                    queued records. QR generation is strictly blocked.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 rounded-xl border border-white/15 bg-white/5 p-4 text-xs text-slate-300">
              <div className="flex items-center gap-2 font-semibold text-white">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Express Backend + Demo Quick Access
              </div>
              <p className="mt-1 leading-relaxed">
                Credentials verify against the Express API with scrypt hashes. New emails automatically
                provision a demo account under the selected role.
              </p>
            </div>
          </div>

          {/* Right Panel: Form */}
          <div className="lg:col-span-7 p-6 sm:p-10">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-slate-900">Sign in to Attendly</h2>
              <span className="text-xs font-medium text-slate-500">
                {isOnline ? 'Server Connected' : 'Offline Mode'}
              </span>
            </div>

            {/* Role Selector */}
            <div className="mt-6">
              <label className="block text-xs font-medium text-slate-600 mb-2">Select Your Role</label>
              <div className="grid grid-cols-2 gap-3 p-1 rounded-xl bg-slate-100">
                <button
                  type="button"
                  onClick={() => handleRoleSwitch('teacher')}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                    role === 'teacher'
                      ? 'bg-white text-navy-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <UserCheck className="w-4 h-4" />
                  Teacher
                </button>
                <button
                  type="button"
                  onClick={() => handleRoleSwitch('student')}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                    role === 'student'
                      ? 'bg-white text-navy-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <GraduationCap className="w-4 h-4" />
                  Student
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">Institutional Email</label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@university.edu"
                    className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Password</label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-navy-900 focus:ring-indigo-600"
                  />
                  Cache profile for offline classroom mode
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setShowForgot(!showForgot);
                    setForgotSent(false);
                  }}
                  className="font-medium text-indigo-700 hover:text-indigo-800 cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>

              {showForgot && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
                  {forgotSent ? (
                    <span className="flex items-center gap-1.5 text-emerald-700 font-medium">
                      <CheckCircle2 className="w-4 h-4" />
                      Demo reset guidance: use quick-sign-in buttons below or sign in with any 6+ char password on a new email.
                    </span>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <span>Reset link for {email || 'your account'}?</span>
                      <button
                        type="button"
                        onClick={() => setForgotSent(true)}
                        className="rounded-lg bg-navy-900 px-3 py-1.5 text-white font-medium cursor-pointer"
                      >
                        Send Reset
                      </button>
                    </div>
                  )}
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-linear-to-r from-navy-900 via-indigo-900 to-purple-800 py-3 text-sm font-semibold text-white shadow-xs hover:opacity-95 disabled:opacity-60 transition-opacity cursor-pointer"
              >
                {loading ? 'Authenticating...' : `Login as ${role === 'teacher' ? 'Teacher' : 'Student'}`}
              </button>
            </form>

            {/* Quick Demo Accounts */}
            <div className="mt-7 border-t border-slate-200 pt-5">
              <p className="text-xs font-semibold text-slate-500">
                One-Click Demo Authentication
              </p>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    handleQuickDemo('teacher', 'prof.vance@attendly.edu', 'Teacher@2026')
                  }
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <img
                    src="/src/assets/images/avatar_teacher_profile_1795208559313.jpg"
                    alt="Prof. Elena Vance"
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 rounded-full object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">Prof. Elena Vance</p>
                    <p className="truncate text-[11px] text-slate-500">Teacher · Faculty Portal</p>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    handleQuickDemo('student', 'maya.lin@student.attendly.edu', 'Student@2026')
                  }
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <img
                    src="/src/assets/images/avatar_student_profile_1795208559641.jpg"
                    alt="Maya Lin"
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 rounded-full object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">Maya Lin</p>
                    <p className="truncate text-[11px] text-slate-500">Student · CS-2026-042</p>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
