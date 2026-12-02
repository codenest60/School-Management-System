'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, ArrowLeft, CheckCircle2, Lock, Mail, Eye, EyeOff, AlertCircle, ShieldAlert } from 'lucide-react';
import { api } from '@/lib/api';
import AutoLogoutBanner, { getPortalPathForRole } from '@/components/shared/AutoLogoutBanner';

type UserRole = 'Admin' | 'Accountant' | 'Teacher' | 'SuperAdmin';

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<UserRole>('Admin');
  const [email, setEmail] = useState('admin@bornomala.edu.bd');
  const [password, setPassword] = useState('admin123');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRoleSelect = (r: UserRole) => {
    setRole(r);
    setLoginError(null);
    if (r === 'Admin') { setEmail('admin@bornomala.edu.bd'); setPassword('admin123'); }
    else if (r === 'Accountant') { setEmail('accounts@bornomala.edu.bd'); setPassword('accounts123'); }
    else if (r === 'Teacher') { setEmail('farhan.hossain@bornomala.edu.bd'); setPassword('teacher123'); }
    else if (r === 'SuperAdmin') { setEmail(''); setPassword(''); }
  };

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
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_auth_session', JSON.stringify({
        isLoggedIn: true,
        role: targetRole,
        email: userObj?.email || identifier,
        userId: userObj?.userId || identifier,
        teacherId: userObj?.teacherId,
        phone: userObj?.phone,
        name: userObj?.name || targetRole,
        loginTime: Date.now()
      }));
    }
    navigateToRole(targetRole);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    await performLogin(role, email.trim(), password);
  };

  const performLogin = async (selectedRole: UserRole, identifier: string, pass: string) => {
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
          if (typeof window !== 'undefined') {
            localStorage.removeItem('bornomala_token');
            localStorage.removeItem('bornomala_auth_session');
          }
          setLoginError('Student portal has been disabled. Please visit the public website for routines and results.');
          return;
        }
        if (selectedRole === 'SuperAdmin' && resolvedRole !== 'SuperAdmin') {
          setLoginError('This account does not have Super Admin privileges.');
          return;
        }
        if (typeof window !== 'undefined') {
          localStorage.setItem('bornomala_token', backendRes.data.token);
        }
        saveSessionAndNavigate(
          resolvedRole,
          backendRes.data.user.email || backendRes.data.user.userId || identifier,
          backendRes.data.user
        );
        return;
      }

      // Never allow offline fallback when backend rejected or when SuperAdmin is selected
      if (!backendRes.networkError) {
        setLoginError(backendRes.message || 'Invalid credentials');
        return;
      }

      if (selectedRole === 'SuperAdmin') {
        setLoginError('Super Admin authentication requires an active backend server connection.');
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
    <div className="min-h-dvh bg-slate-900 flex flex-col md:flex-row">
      
      {/* Left Branding Panel */}
      <div className="md:w-5/12 bg-gradient-to-br from-[#0b172a] via-[#16365f] to-[#1e4b85] p-5 sm:p-8 md:p-12 text-white flex flex-col justify-between">
        <div>
          <Link href="/" className="inline-flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-white bg-white/10 px-3 py-2 rounded-lg border border-white/20 mb-5 md:mb-8 transition min-h-[40px]">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to School Website</span>
          </Link>

          <div className="flex items-center gap-3 mb-3 md:mb-6">
            <img src="/school_logo.jpeg" alt="Logo" className="w-11 h-11 md:w-12 md:h-12 rounded-full object-contain bg-white p-0.5 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">Bornomala Ideal School</h2>
              <p className="text-xs text-blue-200 font-bengali">বর্ণমালা আইডিয়াল স্কুল • ESTD 2016</p>
            </div>
          </div>

          <div className="hidden md:block space-y-4 my-8">
            <div className="inline-block bg-white/15 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold text-amber-300">
              ✨ Enterprise School ERP 2.0
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold leading-tight">
              A Unified Educational Management Ecosystem
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-light">
              Securely connecting school administrators, financial accountants, and faculty educators under a centralized, real-time database.
            </p>

            <div className="space-y-3 pt-4 text-xs sm:text-sm">
              <div className="flex items-center gap-3 text-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Real-time attendance &amp; exam gradebook analytics</span>
              </div>
              <div className="flex items-center gap-3 text-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Automated bKash, Nagad &amp; Cash fee collection</span>
              </div>
              <div className="flex items-center gap-3 text-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Public class routines, exam schedules &amp; live academic results</span>
              </div>
            </div>
          </div>
        </div>

        <div className="hidden md:block text-[11px] text-slate-400 border-t border-white/10 pt-4">
          &copy; 2026 Bornomala Ideal School. Mehedibag, Gonjopara Road, Khagrachari Sadar, Khagrachari - 4400 (EIIN: 0 | Code: 0).
        </div>
      </div>

      {/* Right Login Panel */}
      <div className="flex-1 md:w-7/12 bg-white dark:bg-slate-900 p-5 sm:p-8 md:p-12 flex items-center justify-center">
        <div className="max-w-md w-full">
          
          <AutoLogoutBanner
            variant="inline"
            onSessionCleared={() => {
              if (role === 'SuperAdmin') {
                setEmail('');
                setPassword('');
              }
            }}
          />

          <div className="mb-6">
            <h3 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">Welcome Back! 👋</h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">Select your role to access your personalized dashboard</p>
          </div>

          {/* 4 Role Selectors (SuperAdmin has NO auto-fill) */}
          <div className="mb-6">
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-2">Select Your Role:</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { r: 'Admin', icon: '🛡️', label: 'Admin' },
                { r: 'Accountant', icon: '💼', label: 'Accounts' },
                { r: 'Teacher', icon: '👨‍🏫', label: 'Teacher' },
                { r: 'SuperAdmin', icon: '🔐', label: 'Super Admin' },
              ].map(item => {
                const isSelected = role === item.r;
                const activeClasses =
                  item.r === 'SuperAdmin'
                    ? 'border-rose-600 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 font-bold shadow-sm'
                    : 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold shadow-sm';
                return (
                  <button
                    key={item.r}
                    type="button"
                    onClick={() => handleRoleSelect(item.r as UserRole)}
                    className={`p-2.5 min-h-[60px] rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                      isSelected
                        ? activeClasses
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-lg">{item.icon}</span>
                    <span className="text-[11px]">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Role Status Indicator */}
          <div
            className={`rounded-xl p-3 flex items-center justify-between gap-2 text-xs font-bold mb-6 border ${
              role === 'SuperAdmin'
                ? 'bg-rose-50/70 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300'
                : 'bg-blue-50/60 dark:bg-blue-950/40 border-blue-200 dark:border-blue-900 text-blue-700 dark:text-blue-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full pulse-dot ${role === 'SuperAdmin' ? 'bg-rose-600' : 'bg-blue-600'}`}></span>
              <span>Signing in as {role === 'SuperAdmin' ? 'Super Admin' : role}</span>
            </div>
            {role === 'SuperAdmin' && (
              <span className="text-[10px] font-semibold inline-flex items-center gap-1 text-rose-600 dark:text-rose-300">
                <ShieldAlert className="w-3.5 h-3.5" /> Manual Entry Only
              </span>
            )}
          </div>

          {loginError && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs sm:text-sm" autoComplete={role === 'SuperAdmin' ? 'off' : 'on'}>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">User ID, Email, or Phone</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                <input
                  type="text"
                  required
                  value={email}
                  autoComplete={role === 'SuperAdmin' ? 'off' : 'username'}
                  onChange={e => setEmail(e.target.value)}
                  placeholder={role === 'SuperAdmin' ? 'Enter Super Admin ID or phone' : 'ID (e.g. TCH-001), email, or phone'}
                  className="w-full pl-9 pr-3 py-2.5 min-h-[44px] border border-slate-200 dark:border-slate-700 rounded-xl dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  autoComplete={role === 'SuperAdmin' ? 'new-password' : 'current-password'}
                  onChange={e => setPassword(e.target.value)}
                  placeholder={role === 'SuperAdmin' ? 'Enter Super Admin password' : 'Enter password'}
                  className="w-full pl-9 pr-10 py-2.5 min-h-[44px] border border-slate-200 dark:border-slate-700 rounded-xl dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(p => !p)}
                  className="absolute right-2 top-1.5 p-2 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap justify-between items-center gap-2 text-xs text-slate-500 pt-1">
              <label className="flex items-center gap-2 cursor-pointer min-h-[32px]">
                <input type="checkbox" defaultChecked={role !== 'SuperAdmin'} className="rounded text-blue-600" />
                <span>Remember me</span>
              </label>
              <button type="button" className="text-blue-600 hover:underline cursor-pointer" onClick={() => alert("Please contact Super Admin for ID & password reset.")}>
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full min-h-[46px] text-white font-bold py-3 rounded-xl transition shadow-lg flex items-center justify-center gap-2 mt-4 disabled:opacity-60 ${
                role === 'SuperAdmin'
                  ? 'bg-rose-700 hover:bg-rose-800 shadow-rose-900/20'
                  : 'bg-[#16365f] hover:bg-blue-900 shadow-blue-900/20'
              }`}
            >
              <span>{isSubmitting ? 'Verifying...' : `Sign In as ${role === 'SuperAdmin' ? 'Super Admin' : role}`}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="md:hidden text-[11px] text-slate-400 text-center mt-8 pt-4 border-t border-slate-200 dark:border-slate-800">
            &copy; 2026 Bornomala Ideal School &bull; EIIN: 0 &bull; Code: 0
          </p>

        </div>
      </div>

    </div>
  );
}
