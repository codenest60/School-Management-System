'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, ArrowLeft, CheckCircle2, Lock, Mail, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { api } from '@/lib/api';

type UserRole = 'Admin' | 'Accountant' | 'Teacher' | 'Student';

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<UserRole>('Admin');
  const [email, setEmail] = useState('admin@bornomala.edu.bd');
  const [password, setPassword] = useState('admin123');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const handleRoleSelect = (r: UserRole) => {
    setRole(r);
    setLoginError(null);
    if (r === 'Admin') { setEmail('admin@bornomala.edu.bd'); setPassword('admin123'); }
    else if (r === 'Accountant') { setEmail('accounts@bornomala.edu.bd'); setPassword('accounts123'); }
    else if (r === 'Teacher') { setEmail('farhan.hossain@bornomala.edu.bd'); setPassword('teacher123'); }
    else if (r === 'Student') { setEmail('rahim.ahmed@student.bornomala.edu.bd'); setPassword('student123'); }
  };

  const navigateToRole = (targetRole: UserRole) => {
    if (targetRole === 'Admin') router.push('/admin');
    else if (targetRole === 'Accountant') router.push('/accountant');
    else if (targetRole === 'Teacher') router.push('/teacher');
    else if (targetRole === 'Student') router.push('/student');
  };

  const saveSessionAndNavigate = (targetRole: UserRole, identifier: string, name?: string) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_auth_session', JSON.stringify({
        isLoggedIn: true,
        role: targetRole,
        email: identifier,
        name: name || targetRole,
        loginTime: Date.now()
      }));
    }
    navigateToRole(targetRole);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(role, email.trim(), password);
  };

  const performLogin = async (selectedRole: UserRole, identifier: string, pass: string) => {
    setLoginError(null);
    const idLower = identifier.toLowerCase();

    // 1. Authenticate against secured backend to get a real signed JWT token
    const backendRes: any = await api.login(identifier, pass);
    if (backendRes.ok && backendRes.data?.token && backendRes.data?.user) {
      if (typeof window !== 'undefined') {
        localStorage.setItem('bornomala_token', backendRes.data.token);
      }
      const resolvedRole: UserRole =
        backendRes.data.user.role === 'Staff' ? 'Admin' : (backendRes.data.user.role as UserRole) || selectedRole;
      saveSessionAndNavigate(resolvedRole, backendRes.data.user.email || identifier, backendRes.data.user.name);
      return;
    }

    // If backend explicitly rejected (401/403/429), verify against localStorage Admin-created users only if networkError or un-synced user
    if (!backendRes.networkError && backendRes.status === 403) {
      setLoginError(backendRes.message || 'Account is suspended.');
      return;
    }

    // 2. Fallback check against Admin-managed localStorage users (in case user was created while offline)
    if (typeof window !== 'undefined') {
      try {
        const storedUsersRaw = localStorage.getItem('bornomala_users');
        if (storedUsersRaw) {
          const storedUsers: any[] = JSON.parse(storedUsersRaw);
          const found = storedUsers.find(
            u =>
              u.email?.toLowerCase() === idLower ||
              u.userId?.toLowerCase() === idLower
          );
          if (found) {
            const expectedPass = found.visiblePassword || found.password;
            if (expectedPass && expectedPass !== pass) {
              setLoginError('Invalid password for this User ID / Email.');
              return;
            }
            if (found.status === 'Suspended') {
              setLoginError('This account has been suspended by Admin.');
              return;
            }
            const resolvedRole: UserRole =
              found.role === 'Staff' ? 'Admin' : (found.role as UserRole) || selectedRole;
            saveSessionAndNavigate(resolvedRole, found.email || identifier, found.name);
            return;
          }
        }
      } catch {
        // Ignore parse error
      }
    }

    if (!backendRes.ok && !backendRes.networkError) {
      setLoginError(backendRes.message || 'Invalid credentials');
      return;
    }

    saveSessionAndNavigate(selectedRole, identifier);
  };

  const quickDemo = (r: UserRole) => {
    handleRoleSelect(r);
    const demoCreds: Record<UserRole, { email: string; pass: string }> = {
      Admin: { email: 'admin@bornomala.edu.bd', pass: 'admin123' },
      Accountant: { email: 'accounts@bornomala.edu.bd', pass: 'accounts123' },
      Teacher: { email: 'farhan.hossain@bornomala.edu.bd', pass: 'teacher123' },
      Student: { email: 'rahim.ahmed@student.bornomala.edu.bd', pass: 'student123' },
    };
    const creds = demoCreds[r];
    performLogin(r, creds.email, creds.pass);
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col md:flex-row">
      
      {/* Left Branding Panel */}
      <div className="md:w-5/12 bg-gradient-to-br from-[#0b172a] via-[#16365f] to-[#1e4b85] p-6 sm:p-8 md:p-12 text-white flex flex-col justify-between">
        <div>
          <Link href="/" className="inline-flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-white bg-white/10 px-3 py-1.5 rounded-lg border border-white/20 mb-8 transition">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to School Website</span>
          </Link>

          <div className="flex items-center gap-3 mb-6">
            <img src="/logo.png" alt="Logo" className="w-12 h-12 object-contain" />
            <div>
              <h2 className="text-xl font-extrabold tracking-tight">Bornomala Ideal School</h2>
              <p className="text-xs text-blue-200 font-bengali">বর্ণমালা আইডিয়াল স্কুল • ESTD 2000</p>
            </div>
          </div>

          <div className="space-y-4 my-8">
            <div className="inline-block bg-white/15 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold text-amber-300">
              ✨ Enterprise School ERP 2.0
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold leading-tight">
              A Unified Educational Management Ecosystem
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-light">
              Securely connecting school administrators, financial accountants, faculty educators, and students under a centralized, real-time database.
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
                <span>Student portal with class routines, homework &amp; results</span>
              </div>
            </div>
          </div>
        </div>

        <div className="text-[11px] text-slate-400 border-t border-white/10 pt-4">
          &copy; 2026 Bornomala Ideal School. Registered under Board of Intermediate &amp; Secondary Education, Dhaka (EIIN: 134215).
        </div>
      </div>

      {/* Right Login Panel */}
      <div className="md:w-7/12 bg-white dark:bg-slate-900 p-6 sm:p-8 md:p-12 flex items-center justify-center">
        <div className="max-w-md w-full">
          
          <div className="mb-6">
            <h3 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">Welcome Back! 👋</h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">Select your role to access your personalized dashboard</p>
          </div>

          {/* 4 Role Selectors */}
          <div className="mb-6">
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-2">Select Your Role:</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { r: 'Admin', icon: '🛡️', label: 'Admin' },
                { r: 'Accountant', icon: '💼', label: 'Accounts' },
                { r: 'Teacher', icon: '👨‍🏫', label: 'Teacher' },
                { r: 'Student', icon: '🎓', label: 'Student' },
              ].map(item => (
                <button
                  key={item.r}
                  type="button"
                  onClick={() => handleRoleSelect(item.r as UserRole)}
                  className={`p-2.5 rounded-xl border text-center transition flex flex-col items-center gap-1 ${
                    role === item.r 
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold shadow-sm' 
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                  }`}
                >
                  <span className="text-lg">{item.icon}</span>
                  <span className="text-[11px]">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Active Role Status Indicator */}
          <div className="bg-blue-50/60 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-xl p-3 flex items-center gap-2 text-xs font-bold text-blue-700 dark:text-blue-300 mb-6">
            <span className="w-2 h-2 rounded-full bg-blue-600 pulse-dot"></span>
            <span>Signing in as {role}</span>
          </div>

          {loginError && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs sm:text-sm">
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">User ID or Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="User ID (e.g. STD-2026-001) or email"
                  className="w-full pl-9 pr-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full pl-9 pr-10 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(p => !p)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex justify-between items-center text-xs text-slate-500 pt-1">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" defaultChecked className="rounded text-blue-600" />
                <span>Remember me</span>
              </label>
              <span className="text-blue-600 hover:underline cursor-pointer" onClick={() => alert("Please contact IT Desk at admin@bornomala.edu.bd for password reset.")}>
                Forgot password?
              </span>
            </div>

            <button
              type="submit"
              className="w-full bg-[#16365f] hover:bg-blue-900 text-white font-bold py-3 rounded-xl transition shadow-lg shadow-blue-900/20 flex items-center justify-center gap-2 mt-4"
            >
              <span>Sign In as {role}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* 1-Click Fast Evaluation Demo Chips */}
          <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
            <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">
              ⚡ 1-Click Instant Evaluation Login:
            </span>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => quickDemo('Admin')} className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg transition">
                🛡️ Admin
              </button>
              <button onClick={() => quickDemo('Accountant')} className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg transition">
                💼 Accountant
              </button>
              <button onClick={() => quickDemo('Teacher')} className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg transition">
                👨‍🏫 Teacher
              </button>
              <button onClick={() => quickDemo('Student')} className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg transition">
                🎓 Student
              </button>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
