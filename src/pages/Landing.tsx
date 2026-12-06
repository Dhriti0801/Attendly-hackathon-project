import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  KeyRound,
  Lock,
  QrCode,
  Radio,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  WifiOff,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';

const FEATURES = [
  {
    num: '01',
    title: 'Offline Attendance',
    desc: 'Students verify QR tokens and classroom OTPs in Airplane Mode using pre-cached ECDSA public keys and IndexedDB storage.',
    span: 'lg:col-span-2',
    icon: WifiOff,
  },
  {
    num: '02',
    title: 'Teacher-Controlled QR Codes',
    desc: 'Authenticated teachers project cryptographically signed QR tokens that automatically rotate every 15 seconds.',
    span: 'lg:col-span-1',
    icon: QrCode,
  },
  {
    num: '03',
    title: 'Classroom OTP Verification',
    desc: 'Teachers announce a temporary 6-digit verbal OTP never embedded inside the QR payload, stopping remote screenshot sharing.',
    span: 'lg:col-span-1',
    icon: KeyRound,
  },
  {
    num: '04',
    title: 'Smart Synchronization',
    desc: 'Service Workers and background network listeners automatically upload pending IndexedDB events when connectivity returns.',
    span: 'lg:col-span-2',
    icon: RefreshCw,
  },
  {
    num: '05',
    title: 'Duplicate Prevention',
    desc: 'Every attendance event carries a unique UUID and enforces UNIQUE(student_id, session_id) across local and server stores.',
    span: 'lg:col-span-1',
    icon: Database,
  },
  {
    num: '06',
    title: 'Secure Verification',
    desc: 'Web Crypto ECDSA P-256 signatures and PBKDF2-salted OTP verifiers validate authenticity locally with rate limiting.',
    span: 'lg:col-span-1',
    icon: ShieldCheck,
  },
  {
    num: '07',
    title: 'Real-Time Dashboard',
    desc: 'Monitor active classroom counts, weekly attendance trends, and device synchronization queues from a single workspace.',
    span: 'lg:col-span-1',
    icon: BarChart3,
  },
  {
    num: '08',
    title: 'Attendance Reports',
    desc: 'Filter records by class, date, and verification status, then export clean CSV sheets or printable session summaries.',
    span: 'lg:col-span-1',
    icon: FileSpreadsheet,
  },
];

const STEPS = [
  {
    step: 'Step 1',
    title: 'Teacher starts an attendance session',
    detail: 'Faculty authenticates, sets class strength and OTP validity window, and generates session ECDSA P-256 keys.',
  },
  {
    step: 'Step 2',
    title: 'Teacher displays a rotating QR code and announces a temporary OTP',
    detail: 'The projector displays a signed QR token rotating every 15 seconds while the teacher keeps the verbal OTP private.',
  },
  {
    step: 'Step 3',
    title: 'Students scan the QR code and enter the OTP',
    detail: 'Student devices verify the ECDSA signature, check the 15-second expiry window, and enter the spoken 6-digit OTP.',
  },
  {
    step: 'Step 4',
    title: 'Attendance is verified and stored locally',
    detail: 'Even without Wi-Fi or cellular data, verified records persist immediately inside IndexedDB with a unique event ID.',
  },
  {
    step: 'Step 5',
    title: 'Records synchronize when internet connectivity returns',
    detail: '60+ student devices can reconnect together; idempotent server endpoints deduplicate retries without data loss.',
  },
];

export const Landing: React.FC = () => {
  const [heroQrUrl, setHeroQrUrl] = useState<string>('');
  const [previewTick, setPreviewTick] = useState<number>(15);
  const [contactForm, setContactForm] = useState({ name: '', email: '', institution: '', message: '' });
  const [contactError, setContactError] = useState('');
  const [contactSubmitted, setContactSubmitted] = useState(false);

  useEffect(() => {
    const windowIdx = Math.floor(Date.now() / 15000);
    QRCode.toDataURL(
      JSON.stringify({ session: 'SES-CS301-DEMO', window: windowIdx, sig: 'ecdsa-p256-preview' }),
      { width: 200, margin: 1, color: { dark: '#0F1E3D', light: '#FFFFFF' } }
    ).then(setHeroQrUrl);

    const timer = setInterval(() => {
      const secLeft = 15 - (Math.floor(Date.now() / 1000) % 15);
      setPreviewTick(secLeft);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactError('');
    if (!contactForm.name.trim() || !contactForm.email.includes('@') || !contactForm.message.trim()) {
      setContactError('Please enter your name, a valid institutional email, and a short message.');
      return;
    }
    setContactSubmitted(true);
  };

  return (
    <div id="home" className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      {/* HERO SECTION */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-indigo-700">
                Offline-First Classroom Verification
              </p>
              <h1
                className="mt-3 font-display font-extrabold tracking-tight text-navy-900"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)', lineHeight: 1.08, textWrap: 'balance' }}
              >
                Attendance That Works Even Without Internet.
              </h1>
              <p className="mt-5 max-w-xl text-base sm:text-lg leading-relaxed text-slate-600">
                Experience smarter classroom attendance with offline-first technology,
                teacher-controlled rotating QR codes, and classroom OTP verification.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-navy-900 via-indigo-900 to-purple-800 px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Features
                </a>
              </div>

              {/* Architectural Classroom Photo Preview */}
              <div className="mt-10 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                <img
                  src="/src/assets/images/hero_classroom_tech_1795208559668.jpg"
                  alt="Modern lecture hall equipped for offline-first classroom attendance"
                  referrerPolicy="no-referrer"
                  className="h-48 w-full object-cover"
                />
              </div>
            </div>

            {/* Interactive System Visual Mockup: Teacher Dashboard + Rotating QR + Student Scanner & OTP */}
            <div className="lg:col-span-6 flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3.5">
                <div>
                  <p className="font-display text-sm font-semibold text-navy-900">
                    Live Classroom Workflow Preview
                  </p>
                  <p className="text-xs text-slate-500">
                    CS-301 Distributed Systems · Section A
                  </p>
                </div>
                <span className="font-mono text-xs font-medium text-slate-600 tabular-nums">
                  {previewTick}s window
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
                {/* Teacher Projector Card */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold text-navy-900">Teacher Projector</span>
                      <span className="font-mono tabular-nums">15s QR</span>
                    </div>
                    <div className="mt-3 flex justify-center rounded-lg border border-slate-100 bg-slate-50 p-3">
                      {heroQrUrl ? (
                        <img
                          src={heroQrUrl}
                          alt="Rotating ECDSA QR code preview"
                          className="h-32 w-32 object-contain"
                        />
                      ) : (
                        <div className="h-32 w-32 bg-slate-100 rounded-md" />
                      )}
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500">Verbal OTP (Teacher Only)</span>
                    <span className="font-mono font-bold text-indigo-700 tracking-widest tabular-nums">
                      482910
                    </span>
                  </div>
                </div>

                {/* Student Scanner & OTP Verification Card */}
                <div className="rounded-xl border border-slate-200 bg-navy-900 p-4 text-white flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-300">
                      <span className="font-semibold text-white">Student Offline Device</span>
                      <span className="font-mono text-amber-300">Airplane Mode</span>
                    </div>
                    <div className="mt-3 rounded-lg border border-white/10 bg-white/5 p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-300">ECDSA Signature</span>
                        <span className="text-emerald-300 font-medium flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Verified
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-300">Token Freshness</span>
                        <span className="font-mono text-slate-200 tabular-nums">Valid</span>
                      </div>
                    </div>
                    <div className="mt-3">
                      <p className="text-[11px] text-slate-300">Classroom OTP Entered</p>
                      <div className="mt-1.5 grid grid-cols-6 gap-1.5">
                        {['4', '8', '2', '9', '1', '0'].map((d, i) => (
                          <div
                            key={i}
                            className="h-8 rounded-md bg-white/10 border border-white/15 flex items-center justify-center font-mono text-sm font-bold tabular-nums"
                          >
                            {d}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 rounded-lg bg-emerald-500/15 border border-emerald-400/25 px-3 py-2 text-xs text-emerald-200">
                    Saved in IndexedDB · Queued for auto-sync
                  </div>
                </div>
              </div>

              {/* Teacher Metrics Mini Strip */}
              <div className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-200 pt-4 text-center">
                <div className="rounded-lg bg-white border border-slate-200 py-2.5 px-2">
                  <p className="font-mono text-lg font-bold text-navy-900 tabular-nums">58 / 62</p>
                  <p className="text-[11px] text-slate-500">Present Today</p>
                </div>
                <div className="rounded-lg bg-white border border-slate-200 py-2.5 px-2">
                  <p className="font-mono text-lg font-bold text-indigo-700 tabular-nums">15s</p>
                  <p className="text-[11px] text-slate-500">QR Rotation</p>
                </div>
                <div className="rounded-lg bg-white border border-slate-200 py-2.5 px-2">
                  <p className="font-mono text-lg font-bold text-emerald-700 tabular-nums">0 Dupes</p>
                  <p className="text-[11px] text-slate-500">Unique IDs</p>
                </div>
              </div>
            </div>
          </div>

          {/* 5-Column Statistics Strip below hero */}
          <div className="mt-14 grid grid-cols-2 md:grid-cols-5 gap-6 border-t border-slate-200 pt-10">
            <div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-navy-900 tabular-nums">100%</p>
              <p className="mt-1 text-xs text-slate-600">Offline-ready verification workflow</p>
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-navy-900 tabular-nums">15 sec</p>
              <p className="mt-1 text-xs text-slate-600">Rotating ECDSA QR code window</p>
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-navy-900 tabular-nums">30 sec</p>
              <p className="mt-1 text-xs text-slate-600">Configurable verbal OTP validity</p>
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-navy-900 tabular-nums">60+</p>
              <p className="mt-1 text-xs text-slate-600">Simultaneous reconnections design target</p>
            </div>
            <div className="col-span-2 md:col-span-1">
              <p className="font-display text-2xl sm:text-3xl font-bold text-navy-900">UNIQUE</p>
              <p className="mt-1 text-xs text-slate-600">Duplicate prevention via event & session IDs</p>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES SECTION (Bento Grid) */}
      <section id="features" className="mx-auto max-w-7xl px-6 py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-indigo-700">Platform Capabilities</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-navy-900">
            Engineered for dead-zone lecture halls and strict academic integrity
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Eight coordinated modules handle offline cryptographic checks, verbal OTP validation,
            and burst reconnection without duplicate records.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.num}
                className={`${feat.span} rounded-2xl border border-slate-200 bg-white p-6 transition-colors hover:border-slate-300 flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-indigo-700 tabular-nums">
                      {feat.num}.
                    </span>
                    <Icon className="w-5 h-5 text-navy-900" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-slate-900">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{feat.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section id="how-it-works" className="border-y border-slate-200 bg-white py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-indigo-700">Teacher-Controlled Workflow</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-navy-900">
              Five deterministic steps from session launch to cloud sync
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-5 gap-5">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-slate-200 bg-slate-50 p-5 flex flex-col justify-between"
              >
                <div>
                  <p className="font-mono text-xs font-semibold text-indigo-700">{item.step}</p>
                  <h3 className="mt-2.5 font-display text-base font-semibold text-slate-900 leading-snug">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECURITY ARCHITECTURE SECTION */}
      <section id="security" className="mx-auto max-w-7xl px-6 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold text-indigo-700">Security Architecture</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-navy-900">
              Cryptographic trust verified locally on every device
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Attendly pairs asymmetric Web Crypto signatures with teacher-controlled verbal OTPs
              and database uniqueness constraints. Students never hold signing keys or QR generators.
            </p>

            {/* Layer 5 Honest Physical Presence Callout */}
            <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                <Radio className="w-4 h-4 text-indigo-600" />
                Classroom Presence Scope & Extensibility
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                15-second QR rotation and verbal OTPs dramatically reduce remote proxy attendance,
                though neither can physically guarantee seat presence if shared within seconds.
                Attendly’s verification schema includes an extensible proximity slot for future
                BLE beacons, Wi-Fi RTT, or ultrasonic classroom checks.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <Lock className="w-5 h-5 text-navy-900" />
              <h3 className="mt-3 font-display text-base font-semibold text-slate-900">
                Rotating ECDSA P-256 QR Tokens
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Every 15 seconds, the teacher’s browser signs a fresh window payload with an ECDSA
                P-256 private key. Student devices validate the signature locally via provisioned
                public keys.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <KeyRound className="w-5 h-5 text-navy-900" />
              <h3 className="mt-3 font-display text-base font-semibold text-slate-900">
                Keyed Verbal OTP Commitments
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Plaintext OTPs are never placed in the QR code or student storage. Student devices
                receive salted PBKDF2 verifiers ahead of class and rate-limit wrong attempts.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <Database className="w-5 h-5 text-navy-900" />
              <h3 className="mt-3 font-display text-base font-semibold text-slate-900">
                Idempotent Duplicate Prevention
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Each attendance record uses a globally unique event UUID plus a strict{' '}
                <code className="font-mono text-[11px] text-indigo-700">UNIQUE(student_id, session_id)</code>{' '}
                constraint so simultaneous retries never duplicate rows.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <Smartphone className="w-5 h-5 text-navy-900" />
              <h3 className="mt-3 font-display text-base font-semibold text-slate-900">
                Role-Enforced Backend RBAC
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Express middleware enforces teacher role checks on session creation, QR issuance,
                OTP updates, and report exports—never relying on UI button hiding alone.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CONTACT SECTION */}
      <section id="contact" className="border-t border-slate-200 bg-white py-20">
        <div className="mx-auto max-w-4xl px-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
            <div className="md:col-span-5">
              <p className="text-xs font-semibold text-indigo-700">Campus Deployment</p>
              <h2 className="mt-2 font-display text-2xl font-bold text-navy-900">
                Deploy Attendly across your department
              </h2>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                Test the live teacher and student workspaces right away with demo credentials, or
                reach out for multi-department campus deployment architecture.
              </p>
              <div className="mt-6">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:text-indigo-800"
                >
                  Launch Interactive Demo
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="md:col-span-7">
              {contactSubmitted ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
                  <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                    <CheckCircle2 className="w-5 h-5" />
                    Inquiry received
                  </div>
                  <p className="mt-2 text-sm text-emerald-900">
                    Thank you, {contactForm.name}. Our team will follow up at {contactForm.email}.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setContactSubmitted(false);
                      setContactForm({ name: '', email: '', institution: '', message: '' });
                    }}
                    className="mt-4 text-xs font-semibold text-emerald-800 underline cursor-pointer"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleContactSubmit}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-6 space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700">Full Name</label>
                      <input
                        type="text"
                        value={contactForm.name}
                        onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                        placeholder="Dr. Arvind Mehta"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">Work Email</label>
                      <input
                        type="email"
                        value={contactForm.email}
                        onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                        placeholder="dean@university.edu"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Institution</label>
                    <input
                      type="text"
                      value={contactForm.institution}
                      onChange={(e) => setContactForm({ ...contactForm, institution: e.target.value })}
                      placeholder="Department of Computer Science"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Message</label>
                    <textarea
                      rows={3}
                      value={contactForm.message}
                      onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                      placeholder="Tell us about your lecture hall connectivity and student capacity..."
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                    />
                  </div>
                  {contactError && <p className="text-xs font-medium text-rose-600">{contactError}</p>}
                  <button
                    type="submit"
                    className="rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 cursor-pointer"
                  >
                    Send Inquiry
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* QUIET FOOTER */}
      <footer className="border-t border-slate-200 bg-slate-50 py-10">
        <div className="mx-auto max-w-7xl px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="font-display text-base font-bold text-navy-900">Attendly</p>
            <p className="mt-1 text-xs text-slate-500">
              Offline-First Smart Attendance System · ECDSA P-256 QR + Classroom OTP + IndexedDB Sync
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600">
            <a href="#features" className="hover:text-navy-900">Features</a>
            <a href="#how-it-works" className="hover:text-navy-900">How It Works</a>
            <a href="#security" className="hover:text-navy-900">Security</a>
            <Link to="/login" className="hover:text-navy-900">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
