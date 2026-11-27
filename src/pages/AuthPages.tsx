import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Loader2, Phone } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ContactDrawer } from '../components/ContactPanel';
import { ProfessorLogo } from '../components/ProfessorLogo';
import { GradeLevel } from '../types';

const GRADES: GradeLevel[] = ['2nd Secondary', '3rd Secondary', 'Baccalaureate'];

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  if (user) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedIn = await login(email, password);
      navigate(loggedIn.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#101827] px-4 py-8 sm:px-6">
      <div className="mx-auto flex max-w-md items-center justify-between">
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-slate-300 transition-colors hover:text-[#D4AF37]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Welcome
        </Link>
        <button
          type="button"
          onClick={() => setContactOpen(true)}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[#D4AF37] hover:underline"
        >
          <Phone className="h-4 w-4" />
          Contact Teacher
        </button>
      </div>

      <div className="mx-auto mt-6 max-w-md rounded-2xl bg-white p-6 shadow-xl sm:p-8">
        <div className="flex flex-col items-center text-center">
          <ProfessorLogo size={52} />
          <h1 className="mt-4 font-display text-2xl font-bold text-[#101827]">Sign In to The Professor</h1>
          <p className="mt-1 text-sm text-slate-600">Continue your English curriculum and exams</p>
        </div>

        {error && (
          <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="login-email" className="block text-sm font-semibold text-[#101827]">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@example.com"
              className="mt-1.5 block w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#101827] placeholder:text-slate-400 focus:border-[#D4AF37] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/25"
              required
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-semibold text-[#101827]">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="block w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 pr-11 text-sm text-[#101827] placeholder:text-slate-400 focus:border-[#D4AF37] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/25"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-1 flex min-w-[40px] items-center justify-center text-slate-500 hover:text-[#101827]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-bold text-[#101827] transition-colors hover:bg-[#C19B26] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          New student?{' '}
          <Link to="/signup" className="font-semibold text-[#101827] underline decoration-[#D4AF37] decoration-2 underline-offset-4 hover:text-[#C19B26]">
            Create an account
          </Link>
        </p>
      </div>

      <ContactDrawer isOpen={contactOpen} onClose={() => setContactOpen(false)} />
    </div>
  );
}

export function SignUpPage() {
  const { user, signup } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [grade, setGrade] = useState<GradeLevel>('3rd Secondary');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < 3) {
      setError('Please enter your full name (at least 3 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    const cleanPhone = phone.replace(/\s+/g, '');
    if (!/^01[0125][0-9]{8}$/.test(cleanPhone) && cleanPhone.length < 10) {
      setError('Please enter a valid Egyptian phone number (e.g. 01142807919).');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await signup({ fullName, email, phone: cleanPhone, grade, password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#101827] px-4 py-8 sm:px-6">
      <div className="mx-auto flex max-w-md items-center justify-between">
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-slate-300 transition-colors hover:text-[#D4AF37]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Welcome
        </Link>
        <button
          type="button"
          onClick={() => setContactOpen(true)}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[#D4AF37] hover:underline"
        >
          <Phone className="h-4 w-4" />
          Contact Teacher
        </button>
      </div>

      <div className="mx-auto mt-6 max-w-md rounded-2xl bg-white p-6 shadow-xl sm:p-8">
        <div className="flex flex-col items-center text-center">
          <ProfessorLogo size={52} />
          <h1 className="mt-4 font-display text-2xl font-bold text-[#101827]">Student Registration</h1>
          <p className="mt-1 text-sm text-slate-600">Join Mr. Safwat Mohamed Qutb&apos;s English platform</p>
        </div>

        {error && (
          <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="signup-name" className="block text-sm font-semibold text-[#101827]">
              Full Name
            </label>
            <input
              id="signup-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Omar Khaled Mansour"
              className="mt-1.5 block w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#101827] placeholder:text-slate-400 focus:border-[#D4AF37] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/25"
              required
            />
          </div>

          <div>
            <label htmlFor="signup-email" className="block text-sm font-semibold text-[#101827]">
              Email Address
            </label>
            <input
              id="signup-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@example.com"
              className="mt-1.5 block w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#101827] placeholder:text-slate-400 focus:border-[#D4AF37] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/25"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="signup-phone" className="block text-sm font-semibold text-[#101827]">
                Phone Number
              </label>
              <input
                id="signup-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01012345678"
                className="mt-1.5 block w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#101827] placeholder:text-slate-400 focus:border-[#D4AF37] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/25"
                required
              />
            </div>

            <div>
              <label htmlFor="signup-grade" className="block text-sm font-semibold text-[#101827]">
                Academic Grade
              </label>
              <select
                id="signup-grade"
                value={grade}
                onChange={(e) => setGrade(e.target.value as GradeLevel)}
                className="mt-1.5 block w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#101827] focus:border-[#D4AF37] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/25"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="signup-password" className="block text-sm font-semibold text-[#101827]">
              Password
            </label>
            <input
              id="signup-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="mt-1.5 block w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#101827] placeholder:text-slate-400 focus:border-[#D4AF37] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/25"
              required
            />
          </div>

          <div>
            <label htmlFor="signup-confirm" className="block text-sm font-semibold text-[#101827]">
              Confirm Password
            </label>
            <input
              id="signup-confirm"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="mt-1.5 block w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#101827] placeholder:text-slate-400 focus:border-[#D4AF37] focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/25"
              required
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-bold text-[#101827] transition-colors hover:bg-[#C19B26] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#101827] underline decoration-[#D4AF37] decoration-2 underline-offset-4 hover:text-[#C19B26]">
            Sign in
          </Link>
        </p>
      </div>

      <ContactDrawer isOpen={contactOpen} onClose={() => setContactOpen(false)} />
    </div>
  );
}
