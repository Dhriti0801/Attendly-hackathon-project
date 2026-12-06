import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAttendly } from '../context/AttendlyContext';

export const Navbar: React.FC = () => {
  const { user } = useAttendly();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardHref =
    user?.role === 'teacher' ? '/teacher/dashboard' : user?.role === 'student' ? '/student/dashboard' : '/login';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-3.5">
        {/* Zone 1: Single clean wordmark */}
        <Link
          to="/"
          className="font-display text-lg font-bold tracking-tight text-navy-900 whitespace-nowrap shrink-0 flex items-center gap-2.5"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-linear-to-br from-navy-900 to-indigo-700 text-white text-sm font-bold">
            A
          </span>
          Attendly
        </Link>

        {/* Zone 2: 5 single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <a href="#home" className="hover:text-navy-900 transition-colors whitespace-nowrap shrink-0">
            Home
          </a>
          <a href="#features" className="hover:text-navy-900 transition-colors whitespace-nowrap shrink-0">
            Features
          </a>
          <a href="#how-it-works" className="hover:text-navy-900 transition-colors whitespace-nowrap shrink-0">
            How It Works
          </a>
          <a href="#security" className="hover:text-navy-900 transition-colors whitespace-nowrap shrink-0">
            Security
          </a>
          <a href="#contact" className="hover:text-navy-900 transition-colors whitespace-nowrap shrink-0">
            Contact
          </a>
        </nav>

        {/* Zone 3: Primary CTA */}
        <div className="hidden md:flex items-center gap-4 shrink-0">
          <Link
            to="/login"
            className="text-sm font-medium text-slate-700 hover:text-navy-900 transition-colors whitespace-nowrap shrink-0"
          >
            {user ? 'Switch Account' : 'Login'}
          </Link>
          <Link
            to={dashboardHref}
            className="rounded-lg bg-linear-to-r from-navy-900 via-indigo-900 to-purple-800 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
          >
            {user ? 'Open Dashboard' : 'Get Started'}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation menu"
          className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-6 py-4 space-y-3">
          <div className="flex flex-col space-y-2 text-sm font-medium text-slate-700">
            <a href="#home" onClick={() => setMobileOpen(false)} className="py-2">Home</a>
            <a href="#features" onClick={() => setMobileOpen(false)} className="py-2">Features</a>
            <a href="#how-it-works" onClick={() => setMobileOpen(false)} className="py-2">How It Works</a>
            <a href="#security" onClick={() => setMobileOpen(false)} className="py-2">Security</a>
            <a href="#contact" onClick={() => setMobileOpen(false)} className="py-2">Contact</a>
          </div>
          <div className="pt-2 border-t border-slate-100 flex items-center gap-3">
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="flex-1 rounded-lg border border-slate-200 py-2.5 text-center text-sm font-medium text-slate-700"
            >
              Login
            </Link>
            <Link
              to={dashboardHref}
              onClick={() => setMobileOpen(false)}
              className="flex-1 rounded-lg bg-navy-900 py-2.5 text-center text-sm font-semibold text-white"
            >
              Get Started
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
