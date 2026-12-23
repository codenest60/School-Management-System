'use client';

import React, { useEffect, useState } from 'react';
import { Smartphone, Send, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { api, INITIAL_SCHOOL_SETTINGS } from '@/lib/api';
import AppDialog from '@/components/shared/AppDialog';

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
  const [bkashDraft, setBkashDraft] = useState('');
  const [requestingBkash, setRequestingBkash] = useState(false);
  const [sentPopupNumber, setSentPopupNumber] = useState<string | null>(null);

  useEffect(() => {
    setForm(schoolSettings);
  }, [schoolSettings]);

  const handleRequestBkashChange = async (e: React.FormEvent) => {
    e.preventDefault();
    onError(null);
    const cleaned = bkashDraft.trim();
    if (!cleaned || cleaned.length < 6) {
      onError('Please enter a valid bKash number (at least 6 characters).');
      return;
    }
    const activeNum = String(form?.bkashNumber || schoolSettings?.bkashNumber || INITIAL_SCHOOL_SETTINGS.bkashNumber).trim();
    if (cleaned === activeNum) {
      onError('New bKash number must be different from the current active number.');
      return;
    }

    setRequestingBkash(true);
    const res = await api.requestBkashChangeSecure(cleaned);
    setRequestingBkash(false);

    if (!res.ok) {
      if (res.status === 404 || res.status === 405) {
        onError('Online backend does not have the bKash approval route deployed yet. Push & deploy the backend to Render to enable live MongoDB approval.');
      } else {
        onError(res.message || 'Failed to send bKash change request to online MongoDB.');
      }
      return;
    }

    const updated = res.data;
    setSchoolSettings(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_settings', JSON.stringify(updated));
    }
    setBkashDraft('');
    setSentPopupNumber(cleaned);
    onToast('bKash number change request saved to MongoDB & sent to Super Admin for approval!');
  };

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
        className="bg-[#f2f7fb] dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-[#bfd6e8] dark:border-slate-800 shadow-[0_2px_6px_rgba(12,74,110,0.06)] space-y-4"
      >
        <h3 className="font-bold text-[#0f2942] dark:text-slate-100 text-sm sm:text-base">
          School &amp; Shomity Institutional Information
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-xs sm:text-sm">
          <div>
            <label className="text-gray-500 text-xs block mb-1">School Name (English)</label>
            <input
              value={form.schoolName || ''}
              onChange={e => setForm({ ...form, schoolName: e.target.value })}
              placeholder="Bornomala Ideal School"
              className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
            />
          </div>
          <div>
            <label className="text-gray-500 text-xs block mb-1 font-bengali">School Name (বাংলা)</label>
            <input
              value={form.bengaliName || ''}
              onChange={e => setForm({ ...form, bengaliName: e.target.value })}
              placeholder="বর্ণমালা আইডিয়াল স্কুল"
              className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none font-bengali"
            />
          </div>
          <div>
            <label className="text-[#3f627e] text-xs font-semibold block mb-1">Shomity Name (English)</label>
            <input
              value={form.shomityName ?? INITIAL_SCHOOL_SETTINGS.shomityName}
              onChange={e => setForm({ ...form, shomityName: e.target.value })}
              placeholder="Bornomala Bohumukhi Shomobay Shomity"
              className="w-full border border-[#b9d3e7] dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-[#0284c7]/40"
            />
          </div>
          <div>
            <label className="text-[#3f627e] text-xs font-semibold block mb-1 font-bengali">Shomity Name (বাংলা)</label>
            <input
              value={form.shomityNameBn ?? INITIAL_SCHOOL_SETTINGS.shomityNameBn}
              onChange={e => setForm({ ...form, shomityNameBn: e.target.value })}
              placeholder="বর্ণমালা বহুমুখী সমবায় সমিতি"
              className="w-full border border-[#b9d3e7] dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-[#0284c7]/40 font-bengali"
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
            <label className="text-[#3f627e] text-xs font-semibold block mb-1">Emergency Helpline Mobile</label>
            <input
              value={form.emergencyPhone || ''}
              onChange={e => setForm({ ...form, emergencyPhone: e.target.value })}
              placeholder="+880 1711-234567"
              className="w-full border border-[#b9d3e7] dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-[#0284c7]/40 font-mono"
            />
          </div>
          <div>
            <label className="text-[#3f627e] text-xs font-semibold block mb-1 font-bengali">Accounts Phone (হিসাব বিভাগ)</label>
            <input
              value={form.accountsPhone || ''}
              onChange={e => setForm({ ...form, accountsPhone: e.target.value })}
              placeholder="+880 1819-876543"
              className="w-full border border-[#b9d3e7] dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-[#0284c7]/40 font-mono"
            />
          </div>
          <div>
            <label className="text-[#3f627e] text-xs font-semibold flex items-center justify-between gap-2 mb-1">
              <span>bKash Number</span>
              <span className="text-[10px] font-bold text-[#E2136E] dark:text-pink-400">
                Super Admin Approved
              </span>
            </label>
            <input
              readOnly
              value={schoolSettings?.bkashNumber || '01819-876543'}
              title="Use the bKash Number request box below to request a change from Super Admin"
              className="w-full border border-pink-200 dark:border-pink-900/60 bg-pink-50/50 dark:bg-pink-950/20 text-[#E2136E] dark:text-pink-300 font-bold rounded-xl px-3 py-2 outline-none font-mono cursor-default"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[#3f627e] text-xs font-semibold block mb-1">Address (English)</label>
            <input
              value={form.address || ''}
              onChange={e => setForm({ ...form, address: e.target.value })}
              className="w-full border border-[#b9d3e7] dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-[#0284c7]/40"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[#3f627e] text-xs font-semibold block mb-1 font-bengali">
              ক্যাম্পাস ঠিকানা (বাংলা — Homepage Contact Section)
            </label>
            <textarea
              rows={2}
              value={form.campusAddressBn ?? INITIAL_SCHOOL_SETTINGS.campusAddressBn}
              onChange={e => setForm({ ...form, campusAddressBn: e.target.value })}
              placeholder="বর্ণমালা আইডিয়াল স্কুল, মেহেদীবাগ, গঞ্জপাড়া রোড, খাগড়াছড়ি সদর, খাগড়াছড়ি - ৪৪০০, বাংলাদেশ"
              className="w-full border border-[#b9d3e7] dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-[#0284c7]/40 font-bengali"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[#3f627e] text-xs font-semibold block mb-1 font-bengali">
              অফিস পরিদর্শনের সময়সূচি (বাংলা — Homepage Contact Section)
            </label>
            <input
              value={form.officeHoursBn ?? INITIAL_SCHOOL_SETTINGS.officeHoursBn}
              onChange={e => setForm({ ...form, officeHoursBn: e.target.value })}
              placeholder="রবিবার থেকে বৃহস্পতিবার: সকাল ০৮:৩০ - বিকাল ০৩:৩০ (শুক্রবার ও সরকারি ছুটির দিন বন্ধ)"
              className="w-full border border-[#b9d3e7] dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-[#0284c7]/40 font-bengali"
            />
          </div>
        </div>
        <p className="text-[11px] text-[#0c4a6e] dark:text-sky-300 bg-[#d8e8f4]/70 dark:bg-sky-950/30 border border-[#b2d2e9] dark:border-sky-900/60 px-3 py-2 rounded-xl">
          School name, Shomity name, phone numbers, accounts helpline, campus address, office hours, email, EIIN, and school code saved here update the public Homepage, Shomity section, subpages, and Footer automatically.
        </p>
        <button
          type="submit"
          disabled={savingSettings}
          className="bg-[#0369a1] hover:bg-[#075985] disabled:opacity-60 text-white px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow-sm transition"
        >
          {savingSettings ? 'Saving to MongoDB...' : 'Save Settings'}
        </button>
      </form>

      {/* bKash Number Management (Requires Super Admin Approval) */}
      <form
        onSubmit={handleRequestBkashChange}
        className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-pink-200 dark:border-pink-900/60 shadow-sm space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#E2136E] text-white flex items-center justify-center shrink-0 shadow-sm">
              <Smartphone size={20} />
            </div>
            <div>
              <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">
                bKash Number (Fee Payment)
              </h3>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Shown on the public &ldquo;বেতন পরিশোধ&rdquo; page. Changes require Super Admin approval.
              </p>
            </div>
          </div>

          <div className="px-3.5 py-2 rounded-2xl bg-pink-50 dark:bg-pink-950/40 border border-pink-200 dark:border-pink-900 text-right">
            <span className="block text-[10px] font-bold uppercase text-pink-600 dark:text-pink-400">
              Active Approved Number
            </span>
            <span className="font-mono text-sm sm:text-base font-black text-[#E2136E] dark:text-pink-300">
              {schoolSettings?.bkashNumber || '01819-876543'}
            </span>
          </div>
        </div>

        {schoolSettings?.bkashRequestStatus === 'pending' && schoolSettings?.bkashPendingNumber && (
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs flex items-start gap-2.5">
            <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <div>
              <p className="font-bold">
                Pending Super Admin Approval: <span className="font-mono">{schoolSettings.bkashPendingNumber}</span>
              </p>
              <p className="text-[11px] opacity-85 mt-0.5">
                Requested {schoolSettings.bkashRequestedAt ? `on ${schoolSettings.bkashRequestedAt}` : ''}. The public number will update as soon as Super Admin approves.
              </p>
            </div>
          </div>
        )}

        {schoolSettings?.bkashRequestStatus === 'approved' && (
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Last bKash change request was approved by Super Admin and is now live.</span>
          </div>
        )}

        {schoolSettings?.bkashRequestStatus === 'rejected' && (
          <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
            <XCircle className="w-4 h-4 shrink-0" />
            <span>Previous bKash change request was rejected by Super Admin. Current number remains active.</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end text-xs sm:text-sm">
          <div className="flex-1">
            <label htmlFor="new-bkash-number" className="text-gray-500 text-xs block mb-1">
              Request New bKash Number
            </label>
            <input
              id="new-bkash-number"
              type="text"
              value={bkashDraft}
              onChange={e => setBkashDraft(e.target.value)}
              placeholder="e.g. 01711-000000"
              className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3.5 py-2.5 outline-none font-mono focus:ring-2 focus:ring-pink-500"
            />
          </div>
          <button
            type="submit"
            disabled={requestingBkash}
            className="bg-[#E2136E] hover:bg-[#c81060] disabled:opacity-60 text-white px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow inline-flex items-center justify-center gap-2 shrink-0 transition"
          >
            <Send size={15} />
            <span>{requestingBkash ? 'Sending...' : 'Send to Super Admin'}</span>
          </button>
        </div>
      </form>

      {/* Confirmation Popup After Sending Request to Super Admin */}
      <AppDialog
        open={Boolean(sentPopupNumber)}
        onClose={() => setSentPopupNumber(null)}
        titleId="bkash-request-sent-title"
        title="Super Admin-এর কাছে পাঠানো হয়েছে"
        subtitle="bKash Number Change Request"
        maxWidthClass="max-w-md"
        headerClassName="bg-[#E2136E] text-white"
      >
        <div className="p-6 space-y-5">
          <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-pink-50 dark:bg-pink-950/30 border border-pink-200 dark:border-pink-900/60">
            <div className="p-2.5 rounded-xl bg-[#E2136E] text-white shrink-0">
              <CheckCircle2 size={20} />
            </div>
            <div className="space-y-1.5 text-sm">
              <p className="font-bold text-gray-900 dark:text-white font-bengali">
                আপনার নতুন bKash নম্বরটি Super Admin-এর কাছে পাঠানো হয়েছে।
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-300 font-bengali leading-relaxed">
                অনুরোধকৃত নম্বর:{' '}
                <span className="font-mono font-black text-[#E2136E] dark:text-pink-400">
                  {sentPopupNumber}
                </span>
                । Super Admin অনুমোদন করলেই নম্বরটি বেতন পরিশোধ পেজে যুক্ত হবে।
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setSentPopupNumber(null)}
              className="px-6 py-2.5 rounded-xl bg-[#E2136E] hover:bg-[#c81060] text-white text-sm font-bold shadow-sm transition"
            >
              OK
            </button>
          </div>
        </div>
      </AppDialog>
    </div>
  );
}
