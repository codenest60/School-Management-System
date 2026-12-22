'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ShieldAlert, LogOut, Shield, X } from 'lucide-react';
import { clearStoredSession, getAuthSessionRaw } from '@/lib/authSession';

export { clearStoredSession };

export interface ActivePortalSession {
  role: string;
  name: string;
  email?: string;
  userId?: string;
}

const ALLOWED_PORTAL_ROLES = ['SuperAdmin', 'Admin', 'Accountant', 'Teacher'];
const AUTO_LOGOUT_DURATION_SEC = 120;

export function getPortalPathForRole(role?: string): string {
  if (role === 'SuperAdmin') return '/super-admin';
  if (role === 'Accountant') return '/accountant';
  if (role === 'Teacher') return '/teacher';
  return '/admin';
}

interface AutoLogoutBannerProps {
  variant?: 'floating' | 'inline';
  onSessionCleared?: () => void;
}

export default function AutoLogoutBanner({
  variant = 'floating',
  onSessionCleared
}: AutoLogoutBannerProps) {
  const [activeSession, setActiveSession] = useState<ActivePortalSession | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(AUTO_LOGOUT_DURATION_SEC);
  const [logoutNotice, setLogoutNotice] = useState<string | null>(null);

  const performLogout = useCallback(
    (reason: string) => {
      clearStoredSession();
      setActiveSession(null);
      setSecondsLeft(AUTO_LOGOUT_DURATION_SEC);
      setLogoutNotice(reason);
      onSessionCleared?.();
    },
    [onSessionCleared]
  );

  const syncSessionFromStorage = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = getAuthSessionRaw();
      if (!raw) {
        setActiveSession(null);
        return;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.isLoggedIn || !ALLOWED_PORTAL_ROLES.includes(parsed.role)) {
        clearStoredSession();
        setActiveSession(null);
        return;
      }
      setActiveSession(prev => {
        if (!prev || prev.role !== parsed.role || prev.userId !== parsed.userId) {
          setSecondsLeft(AUTO_LOGOUT_DURATION_SEC);
        }
        return {
          role: parsed.role,
          name: parsed.name || parsed.role,
          email: parsed.email,
          userId: parsed.userId
        };
      });
      setLogoutNotice(null);
    } catch {
      clearStoredSession();
      setActiveSession(null);
    }
  }, []);

  useEffect(() => {
    syncSessionFromStorage();
    const handleSync = () => syncSessionFromStorage();
    window.addEventListener('pageshow', handleSync);
    window.addEventListener('focus', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('pageshow', handleSync);
      window.removeEventListener('focus', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [syncSessionFromStorage]);

  useEffect(() => {
    if (!activeSession) return;
    const timer = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          performLogout('নিরাপত্তার স্বার্থে ২ মিনিট অতিক্রান্ত হওয়ায় আপনার সেশন স্বয়ংক্রিয়ভাবে লগআউট হয়েছে।');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeSession, performLogout]);

  useEffect(() => {
    if (!logoutNotice) return;
    const timer = setTimeout(() => {
      setLogoutNotice(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [logoutNotice]);

  if (!activeSession && !logoutNotice) return null;

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const portalPath = getPortalPathForRole(activeSession?.role);
  const roleLabel = activeSession?.role === 'SuperAdmin' ? 'Super Admin' : activeSession?.role;

  if (variant === 'inline') {
    return (
      <div className="mb-5">
        {activeSession && (
          <div className="rounded-xl border border-amber-300 dark:border-amber-500/50 bg-amber-50 dark:bg-amber-950/70 p-3.5 text-slate-800 dark:text-amber-100 shadow-md">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 border border-amber-300 dark:border-amber-400/30">
                <ShieldAlert className="w-4 h-4 animate-pulse" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className="text-xs font-black tracking-wide text-amber-800 dark:text-amber-300">
                    অটো-লগআউট নিরাপত্তা ({mins}:{secs})
                  </p>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200/70 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-400/30">
                    {roleLabel}
                  </span>
                </div>
                <p className="text-[11px] text-slate-700 dark:text-amber-100/85 leading-relaxed mb-2.5">
                  আপনি বর্তমানে <strong>{activeSession.name}</strong> ({roleLabel}) হিসেবে লগইন আছেন। ২ মিনিটের মধ্যে সেশন স্বয়ংক্রিয়ভাবে লগআউট হয়ে যাবে।
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={portalPath}
                    className="flex-1 text-center py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold rounded-lg transition-colors"
                  >
                    পোর্টালে ফিরে যান
                  </Link>
                  <button
                    type="button"
                    onClick={() => performLogout('আপনি সফলভাবে সেশন থেকে লগআউট করেছেন।')}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold rounded-lg transition-colors flex items-center gap-1"
                  >
                    <LogOut className="w-3 h-3" /> এখনই লগআউট
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {logoutNotice && (
          <div className="rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/80 p-3 text-rose-800 dark:text-rose-100 flex items-center justify-between gap-2 text-xs font-medium shadow-sm">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-rose-600 dark:text-rose-300 shrink-0" />
              <span>{logoutNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setLogoutNotice(null)}
              aria-label="Close alert"
              className="p-1 rounded hover:bg-rose-200/60 dark:hover:bg-white/10 text-rose-700 dark:text-rose-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="fixed bottom-5 right-5 z-[9999] max-w-sm w-full font-sans">
      {activeSession && (
        <div className="bg-white/95 backdrop-blur-md border border-amber-300 shadow-2xl rounded-xl p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5 animate-pulse" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1">
              <h4 className="text-xs font-extrabold text-slate-900">অটো-লগআউট নিরাপত্তা</h4>
              <span className="text-xs font-bold px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-mono">
                {mins}:{secs}
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mb-2 leading-relaxed">
              আপনি <strong>{roleLabel}</strong> হিসেবে লগইন আছেন। ২ মিনিটের মধ্যে সেশন স্বয়ংক্রিয়ভাবে লগআউট হবে।
            </p>
            <div className="flex items-center gap-2">
              <Link
                href={portalPath}
                className="flex-1 text-center py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold rounded shadow-sm transition-colors"
              >
                পোর্টালে ফিরে যান
              </Link>
              <button
                type="button"
                onClick={() => performLogout('আপনি সফলভাবে সেশন থেকে লগআউট করেছেন।')}
                className="px-2.5 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 text-[11px] font-bold rounded transition-colors flex items-center gap-1"
              >
                <LogOut className="w-3 h-3" /> এখনই লগআউট
              </button>
            </div>
          </div>
        </div>
      )}

      {logoutNotice && (
        <div className="bg-slate-900 border border-slate-700 text-white shadow-2xl rounded-xl p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs font-medium text-slate-200">
            <Shield className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{logoutNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setLogoutNotice(null)}
            className="text-slate-400 hover:text-white p-1"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
