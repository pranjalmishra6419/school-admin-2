import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Lock,
  Mail,
  School,
  ArrowRight,
  KeyRound,
  ShieldCheck,
  Loader2,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  ExternalLink,
  BookOpen,
  CalendarCheck,
  Receipt,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { resolveMediaUrl } from '../api/client';

export default function LoginPage() {
  const [mode, setMode] = useState('login'); // 'login' | 'forgot'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [schoolInfo, setSchoolInfo] = useState({
    schoolName: 'School Management ERP',
    schoolMotto: 'Institutional Portal',
    schoolLogo: '',
    activeSessionName: '',
  });

  // Forgot Password via Gmail OTP state
  const [resetStep, setResetStep] = useState(1);
  const [resetEmail, setResetEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [previewOtp, setPreviewOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetMsg, setResetMsg] = useState('');

  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const publicSiteUrl = import.meta.env.VITE_PUBLIC_SITE_URL || 'http://localhost:5174';

  useEffect(() => {
    api
      .get('/public/site-data', { silentError: true })
      .then((res) => {
        if (res.data?.settings) {
          setSchoolInfo({
            schoolName: res.data.settings.schoolName || 'School Management ERP',
            schoolMotto: res.data.settings.schoolMotto || 'Institutional Portal',
            schoolLogo: res.data.settings.schoolLogo || '',
            activeSessionName: res.data.settings.activeSessionName || '',
          });
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const loggedUser = await login(email, password);
      toast?.success(`Welcome back, ${loggedUser.name}!`, 'Signed In');
      navigate('/');
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed';
      setError(msg);
      toast?.error(msg, 'Sign In Failed');
    } finally {
      setLoading(false);
    }
  };

  const openForgotMode = () => {
    setMode('forgot');
    setResetStep(1);
    setResetEmail(email || '');
    setOtp('');
    setPreviewOtp('');
    setNewPassword('');
    setConfirmPassword('');
    setResetMsg('');
    setError('');
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setResetMsg('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: resetEmail });
      setResetMsg(data.message);
      setPreviewOtp(data.previewOtp || '');
      toast?.success(data.emailSent ? 'OTP sent to your registered email!' : 'OTP generated!', 'OTP Sent');
      setResetStep(2);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/verify-reset-otp', { email: resetEmail, otp });
      setResetMsg(data.message);
      toast?.success('OTP verified! Set your new password.', 'Verified');
      setResetStep(3);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 6) {
      return setError('Password must be at least 6 characters');
    }
    if (newPassword !== confirmPassword) {
      return setError('Passwords do not match');
    }
    setLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        email: resetEmail,
        otp,
        newPassword,
      });
      toast?.success(data.message, 'Password Reset');
      setEmail(resetEmail);
      setPassword('');
      setMode('login');
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#071E3D] via-[#0B3B78] to-[#12468A] p-4">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-white/10 bg-white shadow-2xl md:grid-cols-2">
        {/* Clean Institutional Left Panel — Zero Exposed User/Role Data */}
        <div className="flex flex-col justify-between bg-[#0B2D5B] p-8 text-white sm:p-10">
          <div>
            <div className="flex items-center gap-3.5">
              {schoolInfo.schoolLogo ? (
                <img
                  src={resolveMediaUrl(schoolInfo.schoolLogo)}
                  alt="School Logo"
                  className="h-12 w-12 rounded-xl bg-white object-contain p-1 shadow"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-400 text-slate-950 shadow">
                  <School className="h-6 w-6" />
                </div>
              )}
              <div className="min-w-0">
                <h1 className="truncate text-lg font-extrabold leading-tight">
                  {schoolInfo.schoolName}
                </h1>
                <p className="truncate text-xs font-semibold text-amber-300">
                  {schoolInfo.schoolMotto}
                </p>
              </div>
            </div>

            <div className="mt-8 space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-amber-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Secure Institutional ERP Portal
              </div>
              <h2 className="text-2xl font-extrabold leading-snug text-white">
                Unified Campus Access for Staff, Students & Parents
              </h2>
              <p className="text-sm leading-relaxed text-slate-200/90">
                Sign in with the official email and password issued by your school administration.
              </p>
            </div>

            <div className="mt-7 space-y-3">
              {[
                { icon: CalendarCheck, text: 'Attendance, Timetable & Academic Progress' },
                { icon: Receipt, text: 'Fee Ledger & Digitally Signed Receipts' },
                { icon: BookOpen, text: 'Homework, Exams, Library & Circulars' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.text}
                    className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-slate-100"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-amber-300" />
                    <span>{item.text}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-white/15 pt-4 text-xs text-slate-300">
            <span>
              {schoolInfo.activeSessionName
                ? `Session ${schoolInfo.activeSessionName}`
                : 'Academic ERP System'}
            </span>
            <a
              href={publicSiteUrl}
              className="inline-flex items-center gap-1 font-bold text-amber-300 hover:underline"
            >
              School Website <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Right Sign-In / Password Reset Form */}
        {mode === 'login' ? (
          <form onSubmit={handleSubmit} className="flex flex-col justify-center p-8 sm:p-10">
            <h2 className="text-2xl font-extrabold text-[#0B2D5B]">Sign In to ERP</h2>
            <p className="mt-1 text-sm font-medium text-slate-500">
              Enter your registered institutional credentials
            </p>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
                {error}
              </div>
            )}

            <div className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Registered Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="name@school.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3.5 text-sm font-medium text-slate-900 focus:border-[#0B2D5B] focus:ring-2 focus:ring-blue-100 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700">Password</label>
                  <button
                    type="button"
                    onClick={openForgotMode}
                    className="text-xs font-bold text-[#0B2D5B] hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-10 text-sm font-medium text-slate-900 focus:border-[#0B2D5B] focus:ring-2 focus:ring-blue-100 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-2.5 rounded p-0.5 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B2D5B] py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#124076] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Signing in...
                </>
              ) : (
                <>
                  Sign In <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-600">
              New student? Apply on the{' '}
              <a href={`${publicSiteUrl}/registration`} className="font-bold text-[#0B2D5B] hover:underline">
                Online Registration Page
              </a>
              . After Super Admin approval, your login email and password will be sent to your inbox.
            </div>
          </form>
        ) : (
          <div className="flex flex-col justify-center p-8 sm:p-10">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className="mb-4 inline-flex items-center gap-1.5 self-start text-xs font-bold text-slate-500 hover:text-[#0B2D5B]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
            </button>

            <div className="flex items-center gap-2">
              <div className="rounded-xl bg-amber-100 p-2 text-amber-700">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-[#0B2D5B]">Reset Password via Email OTP</h2>
                <p className="text-xs font-semibold text-slate-500">Step {resetStep} of 3</p>
              </div>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
                {error}
              </div>
            )}

            {resetMsg && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-800">
                {resetMsg}
                {previewOtp && (
                  <div className="mt-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 font-mono text-sm font-extrabold text-[#0B2D5B]">
                    Verification OTP: {previewOtp}
                  </div>
                )}
              </div>
            )}

            {resetStep === 1 && (
              <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Registered Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      required
                      placeholder="yourname@gmail.com"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm font-medium focus:border-[#0B2D5B] focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B2D5B] py-3 text-sm font-extrabold text-white hover:bg-[#124076] disabled:opacity-60"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                  {loading ? 'Sending OTP...' : 'Send 6-Digit OTP'}
                </button>
              </form>
            )}

            {resetStep === 2 && (
              <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Enter 6-Digit OTP sent to {resetEmail}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="Enter 6-digit OTP"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-center font-mono text-lg font-extrabold tracking-widest focus:border-[#0B2D5B] focus:outline-none"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleSendOtp}
                    className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Resend OTP
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-extrabold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                    {loading ? 'Verifying...' : 'Verify OTP'}
                  </button>
                </div>
              </form>
            )}

            {resetStep === 3 && (
              <form onSubmit={handleResetPassword} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">New Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Minimum 6 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium focus:border-[#0B2D5B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">Confirm New Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium focus:border-[#0B2D5B] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-extrabold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  {loading ? 'Updating Password...' : 'Save New Password'}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
