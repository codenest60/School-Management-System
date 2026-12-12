'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface AdminSettingsTabProps {
  schoolSettings: any;
  setSchoolSettings: React.Dispatch<React.SetStateAction<any>>;
  onToast: (msg: string) => void;
  onError: (msg: string | null) => void;
}

export default function AdminSettingsTab({
  schoolSettings,
  setSchoolSettings,
  onToast,
  onError,
}: AdminSettingsTabProps) {
  const [form, setForm] = useState(schoolSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setForm(schoolSettings);
  }, [schoolSettings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    onError(null);
    setSavingSettings(true);
    const res = await api.updateSettingsSecure(form);
    setSavingSettings(false);
    if (!res.ok && !res.networkError) {
      onError(res.message || 'Failed to save institutional settings to MongoDB.');
      return;
    }
    const saved = res.ok && res.data ? res.data : form;
    setSchoolSettings(saved);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_settings', JSON.stringify(saved));
    }
    onToast('School settings saved to MongoDB!');
  };

  return (
    <div className="max-w-2xl space-y-6">
      <form
        onSubmit={handleSaveSettings}
        className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm space-y-4"
      >
        <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">
          School Institutional Information
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-xs sm:text-sm">
          <div>
            <label className="text-gray-500 text-xs block mb-1">School Name</label>
            <input
              value={form.schoolName || ''}
              onChange={e => setForm({ ...form, schoolName: e.target.value })}
              className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
            />
          </div>
          <div>
            <label className="text-gray-500 text-xs block mb-1">Bengali Name</label>
            <input
              value={form.bengaliName || ''}
              onChange={e => setForm({ ...form, bengaliName: e.target.value })}
              className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
            />
          </div>
          <div>
            <label className="text-gray-500 text-xs block mb-1">EIIN</label>
            <input
              value={form.eiin ?? '0'}
              onChange={e => setForm({ ...form, eiin: e.target.value })}
              className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
            />
          </div>
          <div>
            <label className="text-gray-500 text-xs block mb-1">School Code</label>
            <input
              value={form.schoolCode ?? '0'}
              onChange={e => setForm({ ...form, schoolCode: e.target.value })}
              className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
            />
          </div>
          <div>
            <label className="text-gray-500 text-xs block mb-1">Academic Year</label>
            <input
              value={form.academicYear || ''}
              onChange={e => setForm({ ...form, academicYear: e.target.value })}
              className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
            />
          </div>
          <div>
            <label className="text-gray-500 text-xs block mb-1">School Email</label>
            <input
              type="email"
              value={form.email || ''}
              onChange={e => setForm({ ...form, email: e.target.value })}
              placeholder="info@bornomalaschool.edu.bd"
              className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
            />
          </div>
          <div>
            <label className="text-gray-500 text-xs block mb-1">Office Phone / Telephone</label>
            <input
              value={form.phone || ''}
              onChange={e => setForm({ ...form, phone: e.target.value })}
              placeholder="+880 2-9876543"
              className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none font-mono"
            />
          </div>
          <div>
            <label className="text-gray-500 text-xs block mb-1">Emergency Helpline Mobile</label>
            <input
              value={form.emergencyPhone || ''}
              onChange={e => setForm({ ...form, emergencyPhone: e.target.value })}
              placeholder="+880 1711-234567"
              className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none font-mono"
            />
          </div>
          <div>
            <label className="text-gray-500 text-xs block mb-1">Accounts Dept. Phone</label>
            <input
              value={form.accountsPhone || ''}
              onChange={e => setForm({ ...form, accountsPhone: e.target.value })}
              placeholder="+880 1819-876543"
              className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none font-mono"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-gray-500 text-xs block mb-1">Address</label>
            <input
              value={form.address || ''}
              onChange={e => setForm({ ...form, address: e.target.value })}
              className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
            />
          </div>
        </div>
        <p className="text-[11px] text-indigo-600 dark:text-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/60 px-3 py-2 rounded-xl">
          Phone numbers, email, EIIN, and school code saved here update the public Homepage Top Bar, Helpline Box, Contact Section, and Footer automatically.
        </p>
        <button
          type="submit"
          disabled={savingSettings}
          className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow"
        >
          {savingSettings ? 'Saving to MongoDB...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
}
