'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, ArrowLeft, CheckCircle2, Lock, Mail, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { useInstitutionBranding } from '@/lib/useInstitutionBranding';
import AutoLogoutBanner, { getPortalPathForRole } from '@/components/shared/AutoLogoutBanner';
import { clearStoredSession, setAuthSession, setAuthToken } from '@/lib/authSession';
import CuteLoginCharacters, { LoginFocusField } from '@/components/login/CuteLoginCharacters';
import VillageBackdrop from '@/components/login/VillageBackdrop';

type UserRole = 'Admin' | 'Accountant' | 'Teacher' | 'SuperAdmin';

export default function LoginPage() {
  const router = useRouter();
  const { schoolName, bengaliName, schoolLogoUrl } = useInstitutionBranding();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [focusField, setFocusField] = useState<LoginFocusField>('none');
  const [isTypingEmail, setIsTypingEmail] = useState(false);

  const navigateToRole = (targetRole: UserRole) => {
    router.push(getPortalPathForRole(targetRole));
  };

  const resolveAllowedRole = (rawRole?: string): UserRole | null => {
    if (rawRole === 'SuperAdmin') return 'SuperAdmin';
    if (rawRole === 'Admin') return 'Admin';
    if (rawRole === 'Accountant') return 'Accountant';
    if (rawRole === 'Teacher') return 'Teacher';
    return null;
  };

  const saveSessionAndNavigate = (
    targetRole: UserRole,
    identifier: string,
    userObj?: { name?: string; userId?: string; teacherId?: string; phone?: string; email?: string }
  ) => {
    setIsSuccess(true);
    setAuthSession({
      isLoggedIn: true,
      role: targetRole,
      email: userObj?.email || identifier,
      userId: userObj?.userId || identifier,
      teacherId: userObj?.teacherId,
      phone: userObj?.phone,
      name: userObj?.name || targetRole,
      loginTime: Date.now()
    });
    navigateToRole(targetRole);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    await performLogin(email.trim(), password);
  };

  const performLogin = async (identifier: string, pass: string) => {
    setLoginError(null);
    if (!identifier || !pass) {
      setLoginError('Please enter your User ID/Email/Phone and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const idLower = identifier.toLowerCase();

      // 1. Authenticate against secured backend to get a real signed JWT token
      const backendRes: any = await api.login(identifier, pass);
      if (backendRes.ok && backendRes.data?.token && backendRes.data?.user) {
        const resolvedRole = resolveAllowedRole(backendRes.data.user.role);
        if (!resolvedRole) {
          clearStoredSession();
          setLoginError('Student portal has been disabled. Please visit the public website for routines and results.');
          return;
        }
        setAuthToken(backendRes.data.token);
        saveSessionAndNavigate(
          resolvedRole,
          backendRes.data.user.email || backendRes.data.user.userId || identifier,
          backendRes.data.user
        );
        return;
      }

      // Never allow offline fallback when backend rejected
      if (!backendRes.networkError) {
        setLoginError(backendRes.message || 'Invalid credentials');
        return;
      }

      // 2. Non-SuperAdmin offline fallback check against cached local users only when backend is unreachable
      if (typeof window !== 'undefined') {
        try {
          const storedUsersRaw = localStorage.getItem('bornomala_users');
          if (storedUsersRaw) {
            const storedUsers: any[] = JSON.parse(storedUsersRaw);
            const found = storedUsers.find(
              u =>
                u.role !== 'SuperAdmin' &&
                (u.email?.toLowerCase() === idLower ||
                  u.userId?.toLowerCase() === idLower ||
                  u.phone?.toLowerCase() === idLower)
            );
            if (found) {
              const expectedPass = found.visiblePassword || found.password;
              if (expectedPass && expectedPass !== pass) {
                setLoginError('Invalid password for this User ID / Email.');
                return;
              }
              if (found.status === 'Suspended') {
                setLoginError('This account has been suspended by Super Admin.');
                return;
              }
              const resolvedRole = resolveAllowedRole(found.role);
              if (!resolvedRole) {
                setLoginError('Student portal has been disabled.');
                return;
              }
              saveSessionAndNavigate(resolvedRole, found.email || found.userId || identifier, found);
              return;
            }
          }
        } catch {
          // Ignore parse error
        }
      }

      setLoginError('Unable to verify credentials because the authentication server is offline.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#eef1f5] dark:bg-slate-950 flex items-center justify-center p-0 sm:p-4 md:p-6 lg:p-8">
      {/* Main Split Card Container (Stacked on Phone, Split on Tablet & Desktop) */}
      <div className="w-full min-h-dvh sm:min-h-0 max-w-[1040px] bg-white dark:bg-slate-900 sm:rounded-[28px] lg:rounded-[34px] shadow-none sm:shadow-[0_24px_70px_-15px_rgba(15,23,42,0.16)] border-0 sm:border border-slate-200/80 dark:border-slate-800 overflow-hidden flex flex-col md:grid md:grid-cols-12">
        {/* Left / Top Cute Mascot Stage with Rural Village Scenery */}
        <div className="md:col-span-5 lg:col-span-6 bg-gradient-to-b from-sky-200 via-sky-100 to-emerald-500 dark:from-slate-900 dark:via-slate-800 dark:to-emerald-950 px-4 pt-4 pb-2 sm:px-6 sm:pt-6 md:p-7 lg:p-9 lg:pb-6 flex flex-col justify-between relative overflow-hidden">
          <VillageBackdrop />

          {/* Top Bar: Back Button + School Identity */}
          <div className="flex flex-wrap items-center justify-between gap-2 relative z-10">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white bg-white/90 dark:bg-slate-900/80 backdrop-blur-xs hover:bg-white px-3 py-2 rounded-xl border border-white/80 dark:border-slate-700 shadow-xs transition min-h-[38px]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Website</span>
            </Link>

            <div className="flex items-center gap-2 bg-white/90 dark:bg-slate-900/80 backdrop-blur-xs px-2.5 py-1.5 rounded-xl border border-white/80 dark:border-slate-700 shadow-xs">
              <img
                src={schoolLogoUrl}
                alt={`${schoolName} Logo`}
                className="w-7 h-7 rounded-full object-contain bg-white p-0.5 shrink-0"
              />
              <div className="leading-tight min-w-0">
                <p className="text-[11px] font-extrabold text-slate-800 dark:text-slate-100 truncate">
                  {schoolName}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bengali truncate">
                  {bengaliName}
                </p>
              </div>
            </div>
          </div>

          {/* Animated Characters Stage (Compact on Phone, Full Height on Tablet & Desktop) */}
          <div className="mt-2 sm:mt-4 md:my-auto flex items-end justify-center pt-2 md:pt-6 relative z-10">
            <CuteLoginCharacters
              focusField={focusField}
              showPassword={showPassword}
              hasError={Boolean(loginError)}
              isSuccess={isSuccess}
              isTypingEmail={isTypingEmail}
              className="w-full h-[174px] sm:h-[215px] md:h-[275px] lg:h-[325px]"
            />
          </div>

          {/* Desktop/Tablet Subtle Footer */}
          <div className="hidden md:flex items-center justify-between text-[11px] text-slate-700 dark:text-slate-200 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border border-white/70 dark:border-slate-700/80 rounded-xl px-3.5 py-2 mt-2 relative z-10 shadow-xs">
            <span className="font-semibold">Khagrachari Sadar &bull; ESTD 2016</span>
            <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Secure ERP Portal
            </span>
          </div>
        </div>

        {/* Right / Bottom Login Form Panel */}
        <div className="flex-1 md:col-span-7 lg:col-span-6 bg-white dark:bg-slate-900 px-5 py-6 sm:px-8 sm:py-8 lg:px-11 lg:py-10 flex items-center justify-center rounded-t-3xl md:rounded-none -mt-3 md:mt-0 shadow-[0_-10px_28px_-12px_rgba(15,23,42,0.12)] md:shadow-none z-10">
          <div className="max-w-md w-full">
            <AutoLogoutBanner
              variant="inline"
              onSessionCleared={() => {
                setEmail('');
                setPassword('');
              }}
            />

            {/* Header */}
            <div className="text-center md:text-left mb-5 sm:mb-6">
              <div className="hidden md:inline-flex items-center justify-center w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 mb-3 overflow-hidden">
                <img src={schoolLogoUrl} alt={`${schoolName} emblem`} className="w-8 h-8 object-contain rounded-full" />
              </div>
              <h1 className="text-2xl sm:text-[26px] font-black tracking-tight text-slate-900 dark:text-slate-100">
                Welcome back!
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                Enter your User ID, email, or phone and password to continue
              </p>
            </div>

            {loginError && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-semibold flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            {/* Login Form */}
            <form
              onSubmit={handleLoginSubmit}
              className="space-y-4 text-xs sm:text-sm"
              autoComplete="on"
            >
              <div>
                <label
                  htmlFor="login-identifier"
                  className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300"
                >
                  User ID, Email, or Phone
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-identifier"
                    type="text"
                    required
                    value={email}
                    autoComplete="username"
                    onFocus={() => setFocusField('email')}
                    onBlur={() => {
                      setFocusField(prev => (prev === 'email' ? 'none' : prev));
                      setIsTypingEmail(false);
                    }}
                    onChange={e => {
                      setEmail(e.target.value);
                      setLoginError(null);
                      setIsTypingEmail(true);
                    }}
                    placeholder="Enter your user ID"
                    className="w-full pl-10 pr-3.5 py-2.5 min-h-[46px] border-0 border-b-2 border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 rounded-t-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500 dark:focus:border-emerald-400 transition"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-bold mb-1.5 text-slate-700 dark:text-slate-300"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    autoComplete="current-password"
                    onFocus={() => setFocusField('password')}
                    onBlur={() => setFocusField(prev => (prev === 'password' ? 'none' : prev))}
                    onChange={e => {
                      setPassword(e.target.value);
                      setLoginError(null);
                    }}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-11 py-2.5 min-h-[46px] border-0 border-b-2 border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 rounded-t-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500 dark:focus:border-emerald-400 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(p => !p)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap justify-between items-center gap-2 text-xs text-slate-500 pt-1">
                <label className="flex items-center gap-2 cursor-pointer min-h-[32px]">
                  <input
                    type="checkbox"
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 hover:underline cursor-pointer font-medium"
                  onClick={() => alert('Please contact Super Admin for ID & password reset.')}
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[48px] text-white font-bold py-3 rounded-full transition shadow-lg flex items-center justify-center gap-2 mt-4 disabled:opacity-60 bg-gradient-to-r from-sky-500 via-teal-500 to-emerald-600 hover:from-sky-600 hover:via-teal-600 hover:to-emerald-700 shadow-emerald-600/25"
              >
                <span>{isSubmitting ? 'Verifying...' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <p className="md:hidden text-[11px] text-slate-400 text-center mt-7 pt-4 border-t border-slate-200 dark:border-slate-800">
              &copy; 2026 Bornomala Ideal School &bull; EIIN: 0 &bull; Code: 0
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
