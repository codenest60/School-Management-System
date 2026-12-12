'use client';

import React, { useEffect, useState } from 'react';
import {
  Bell,
  Cloud,
  Download,
  ExternalLink,
  FileText,
  Gauge,
  Megaphone,
  Plus,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import AppDialog from '@/components/shared/AppDialog';
import { AdminBadge, priorityColor } from './AdminSharedUI';

const MAX_NOTICE_PDF_BYTES = 10 * 1024 * 1024;

interface AdminNoticesTabProps {
  notices: any[];
  urgentNotices: any[];
  onPublishNotice: (payload: {
    title: string;
    priority: string;
    targetAudience: string;
    content: string;
    pdfBase64?: string;
    pdfFileName?: string;
    pdfExternalUrl?: string;
  }) => Promise<boolean>;
  onDeleteNotice: (id: number) => void;
  onPublishUrgent: (text: string) => Promise<boolean>;
  onDeleteUrgent: (id: string) => void;
  tickerSpeed?: number;
  onUpdateTickerSpeed?: (seconds: number) => Promise<boolean>;
}

const TICKER_SPEED_PRESETS = [
  { label: 'Very Fast (15s)', value: 15 },
  { label: 'Fast (25s)', value: 25 },
  { label: 'Normal (45s)', value: 45 },
  { label: 'Slow (65s)', value: 65 },
  { label: 'Very Slow (85s)', value: 85 },
];

export default function AdminNoticesTab({
  notices,
  urgentNotices,
  onPublishNotice,
  onDeleteNotice,
  onPublishUrgent,
  onDeleteUrgent,
  tickerSpeed = 45,
  onUpdateTickerSpeed,
}: AdminNoticesTabProps) {
  const [urgentText, setUrgentText] = useState('');
  const [isPublishingUrgent, setIsPublishingUrgent] = useState(false);
  const [speedDraft, setSpeedDraft] = useState<number>(Number(tickerSpeed) || 45);
  const [savingSpeed, setSavingSpeed] = useState(false);

  useEffect(() => {
    setSpeedDraft(Math.max(10, Math.min(120, Number(tickerSpeed) || 45)));
  }, [tickerSpeed]);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isPublishingNotice, setIsPublishingNotice] = useState(false);
  const [driveStatus, setDriveStatus] = useState<{ configured: boolean; checked: boolean }>({
    configured: false,
    checked: false,
  });
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [selectedPdf, setSelectedPdf] = useState<{
    fileName: string;
    sizeBytes: number;
    base64: string;
  } | null>(null);
  const [noticeForm, setNoticeForm] = useState({
    title: '',
    priority: 'Medium',
    targetAudience: 'All',
    content: '',
    pdfExternalUrl: '',
  });

  useEffect(() => {
    if (!isCreateOpen || driveStatus.checked) return;
    api.getNoticeDriveStatusSecure().then(res => {
      setDriveStatus({
        configured: Boolean(res.ok && res.data?.configured),
        checked: true,
      });
    });
  }, [isCreateOpen, driveStatus.checked]);

  const handlePdfSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPdfError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const isPdfMime = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdfMime) {
      setPdfError('Please select a valid PDF file (.pdf).');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_NOTICE_PDF_BYTES) {
      setPdfError('PDF size exceeds 10 MB limit.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const cleanBase64 = result.replace(/^data:application\/pdf;base64,/i, '');
      setSelectedPdf({
        fileName: file.name,
        sizeBytes: file.size,
        base64: cleanBase64,
      });
      setNoticeForm(prev => ({ ...prev, pdfExternalUrl: '' }));
    };
    reader.onerror = () => setPdfError('Failed to read selected PDF file.');
    reader.readAsDataURL(file);
  };

  const handleUrgentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = urgentText.trim();
    if (!clean || isPublishingUrgent) return;
    setIsPublishingUrgent(true);
    try {
      const ok = await onPublishUrgent(clean);
      if (ok) setUrgentText('');
    } finally {
      setIsPublishingUrgent(false);
    }
  };

  const handleNoticeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeForm.title.trim() || !noticeForm.content.trim() || isPublishingNotice) return;
    setIsPublishingNotice(true);
    try {
      const ok = await onPublishNotice({
        title: noticeForm.title.trim(),
        priority: noticeForm.priority,
        targetAudience: noticeForm.targetAudience,
        content: noticeForm.content.trim(),
        ...(selectedPdf
          ? { pdfBase64: selectedPdf.base64, pdfFileName: selectedPdf.fileName }
          : noticeForm.pdfExternalUrl.trim()
          ? { pdfExternalUrl: noticeForm.pdfExternalUrl.trim() }
          : {}),
      });
      if (ok) {
        setNoticeForm({
          title: '',
          priority: 'Medium',
          targetAudience: 'All',
          content: '',
          pdfExternalUrl: '',
        });
        setSelectedPdf(null);
        setPdfError(null);
        setIsCreateOpen(false);
      }
    } finally {
      setIsPublishingNotice(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* ─── SECTION A: JORURI NOTICE (HOMEPAGE RIGHT-TO-LEFT TICKER) ─── */}
      <section
        aria-labelledby="joruri-notice-heading"
        className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-rose-200 dark:border-rose-900/60 shadow-sm space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Megaphone size={18} />
            </div>
            <div>
              <h3 id="joruri-notice-heading" className="font-extrabold text-gray-900 dark:text-white text-sm sm:text-base">
                Joruri Notice — Homepage Scrolling Ticker (জরুরি নোটিশ)
              </h3>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Notices published here scroll right-to-left across the top ticker bar on the public Homepage.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-bold">
            {urgentNotices.length} Live Ticker Item{urgentNotices.length === 1 ? '' : 's'}
          </span>
        </div>

        <form onSubmit={handleUrgentSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            required
            value={urgentText}
            onChange={e => setUrgentText(e.target.value)}
            placeholder="Type urgent ticker announcement in Bangla or English..."
            aria-label="Joruri notice ticker text"
            className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm outline-none focus:ring-2 focus:ring-rose-500"
          />
          <button
            type="submit"
            disabled={isPublishingUrgent}
            className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow transition shrink-0"
          >
            <Send size={15} />
            <span>{isPublishingUrgent ? 'Publishing...' : 'Publish'}</span>
          </button>
        </form>

        {/* Joruri Ticker Speed Control */}
        {onUpdateTickerSpeed && (
          <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gauge size={16} className="text-rose-600 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-gray-800 dark:text-slate-100">
                    Ticker Scroll Speed Control (জরুরি নোটিশ গতি)
                  </p>
                  <p className="text-[11px] text-gray-500 dark:text-slate-400">
                    Lower seconds = faster scrolling on Homepage ({speedDraft}s per full loop)
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={savingSpeed}
                onClick={async () => {
                  setSavingSpeed(true);
                  await onUpdateTickerSpeed(speedDraft);
                  setSavingSpeed(false);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold shadow transition"
              >
                {savingSpeed ? 'Saving...' : 'Save Speed'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {TICKER_SPEED_PRESETS.map(preset => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={async () => {
                    setSpeedDraft(preset.value);
                    setSavingSpeed(true);
                    await onUpdateTickerSpeed(preset.value);
                    setSavingSpeed(false);
                  }}
                  className={`px-3 py-1 rounded-xl text-[11px] font-bold border transition ${
                    speedDraft === preset.value
                      ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                      : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-rose-300'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
              <div className="flex items-center gap-2 ml-auto">
                <span className="text-[11px] font-semibold text-gray-500">Fast</span>
                <input
                  type="range"
                  min={10}
                  max={120}
                  step={5}
                  value={speedDraft}
                  onChange={e => setSpeedDraft(Number(e.target.value))}
                  aria-label="Joruri ticker scroll duration in seconds"
                  className="w-28 accent-rose-600 cursor-pointer"
                />
                <span className="text-[11px] font-semibold text-gray-500">Slow</span>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700">
                  {speedDraft}s
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-2">
          {urgentNotices.length === 0 ? (
            <p className="text-xs text-gray-400 italic py-3 text-center">
              No urgent scrolling notices published right now.
            </p>
          ) : (
            urgentNotices.map((u, idx) => (
              <div
                key={u.id || idx}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="text-rose-600 font-black shrink-0 mt-0.5">★</span>
                  <p className="text-xs sm:text-sm font-medium text-gray-800 dark:text-slate-100 break-words">
                    {u.text}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteUrgent(u.id)}
                  aria-label="Delete urgent notice"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-rose-100 text-rose-600 border border-rose-200 dark:border-rose-800 text-xs font-bold shrink-0 transition"
                >
                  <Trash2 size={13} />
                  <span>Delete</span>
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* ─── SECTION B: OFFICIAL SCHOOL NOTICES (NO CATEGORY OPTION) ─── */}
      <section aria-labelledby="official-notices-heading" className="space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <div className="flex items-center gap-2">
            <Bell size={18} className="text-indigo-600" />
            <h3 id="official-notices-heading" className="text-gray-700 dark:text-slate-200 text-sm sm:text-base font-bold">
              Official Notices ({notices.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow transition"
          >
            <Plus size={16} />
            <span>Create Notice</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {notices.map((n: any) => (
            <div
              key={n.id}
              className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-gray-100 dark:border-slate-800 shadow-sm space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <AdminBadge text={n.priority} color={priorityColor(n.priority)} />
                  <AdminBadge
                    text={
                      n.targetAudience === 'Teachers'
                        ? 'Teachers Only'
                        : n.targetAudience === 'Public'
                        ? 'Public Only'
                        : 'All'
                    }
                    color={
                      n.targetAudience === 'Teachers'
                        ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                        : n.targetAudience === 'Public'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteNotice(n.id)}
                  aria-label={`Delete notice ${n.title}`}
                  className="p-1.5 hover:bg-red-50 dark:hover:bg-red-950/40 text-red-500 rounded-lg transition"
                >
                  <Trash2 size={15} />
                </button>
              </div>
              <h4 className="font-bold text-gray-800 dark:text-slate-100 text-sm">{n.title}</h4>
              <p className="text-xs text-gray-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {n.content}
              </p>
              {n.pdfUrl && (
                <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-900 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText size={15} className="text-rose-600 shrink-0" />
                    <span className="font-semibold text-gray-800 dark:text-slate-200 truncate">
                      {n.pdfFileName || 'Notice Attachment.pdf'}
                    </span>
                    {n.pdfStorage === 'google-drive' && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 shrink-0">
                        Google Drive
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <a
                      href={api.resolveNoticePdfUrl(n.pdfViewUrl || n.pdfUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-bold text-[11px] inline-flex items-center gap-1 hover:bg-indigo-50"
                    >
                      <ExternalLink size={12} /> View
                    </a>
                    <a
                      href={api.resolveNoticePdfUrl(n.pdfUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      download={n.pdfFileName || 'notice.pdf'}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] inline-flex items-center gap-1"
                    >
                      <Download size={12} /> PDF
                    </a>
                  </div>
                </div>
              )}
              <p className="text-[11px] text-gray-400 pt-1">
                {n.author} &bull; {n.date}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ─── CREATE NOTICE MODAL (Top-level AppDialog -> zero cursor focus loss, X close only, no Category) ─── */}
      <AppDialog
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        titleId="create-official-notice-title"
        title="Create Official Notice"
        subtitle="Publish a notice to Homepage Notice Board and/or Teacher Portal"
        maxWidthClass="max-w-lg"
        allowBackdropClose={false}
        headerClassName="bg-indigo-700 text-white"
      >
        <form onSubmit={handleNoticeSubmit} className="space-y-4 text-xs sm:text-sm">
          <div>
            <label htmlFor="admin-notice-title" className="text-xs font-bold text-gray-600 dark:text-slate-300 block mb-1">
              Notice Title *
            </label>
            <input
              id="admin-notice-title"
              required
              value={noticeForm.title}
              onChange={e => setNoticeForm(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Enter notice title..."
              className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="admin-notice-priority" className="text-xs font-bold text-gray-600 dark:text-slate-300 block mb-1">
                Priority
              </label>
              <select
                id="admin-notice-priority"
                value={noticeForm.priority}
                onChange={e => setNoticeForm(prev => ({ ...prev, priority: e.target.value }))}
                className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2.5 outline-none"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div>
              <label htmlFor="admin-notice-audience" className="text-xs font-bold text-gray-600 dark:text-slate-300 block mb-1">
                Target Audience
              </label>
              <select
                id="admin-notice-audience"
                value={noticeForm.targetAudience}
                onChange={e => setNoticeForm(prev => ({ ...prev, targetAudience: e.target.value }))}
                className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2.5 outline-none"
              >
                <option value="All">All (Public &amp; Teachers)</option>
                <option value="Teachers">Teachers Only</option>
                <option value="Public">Public Only</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="admin-notice-content" className="text-xs font-bold text-gray-600 dark:text-slate-300 block mb-1">
              Detailed Content *
            </label>
            <textarea
              id="admin-notice-content"
              required
              rows={4}
              value={noticeForm.content}
              onChange={e => setNoticeForm(prev => ({ ...prev, content: e.target.value }))}
              placeholder="Write complete notice details..."
              className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Optional PDF Upload (Google Drive / MongoDB Fallback) */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="admin-notice-pdf" className="text-xs font-bold text-gray-700 dark:text-slate-200 flex items-center gap-1.5">
                <Upload size={14} className="text-indigo-600" />
                <span>Attach PDF Notice (Optional, Max 10 MB)</span>
              </label>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  driveStatus.configured
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                }`}
              >
                <Cloud size={11} />
                {driveStatus.configured
                  ? 'Google Drive Connected (15 GB)'
                  : 'MongoDB Backup Storage (Add Drive OAuth keys to use 15 GB Drive)'}
              </span>
            </div>

            {selectedPdf ? (
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText size={16} className="text-rose-600 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-gray-800 dark:text-slate-100 truncate">
                      {selectedPdf.fileName}
                    </p>
                    <p className="text-[10px] text-gray-500">
                      {(selectedPdf.sizeBytes / 1024).toFixed(1)} KB &bull; Ready to upload
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPdf(null)}
                  aria-label="Remove attached PDF"
                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <input
                  id="admin-notice-pdf"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handlePdfSelect}
                  className="block w-full text-xs text-gray-600 dark:text-slate-300 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 cursor-pointer"
                />
                <input
                  type="url"
                  value={noticeForm.pdfExternalUrl}
                  onChange={e => setNoticeForm(prev => ({ ...prev, pdfExternalUrl: e.target.value }))}
                  placeholder="Or paste an existing Google Drive / PDF URL (optional)"
                  aria-label="Or paste external PDF URL"
                  className="w-full border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            {pdfError && (
              <p role="alert" className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                {pdfError}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="px-4 py-2 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPublishingNotice}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl font-bold shadow"
            >
              {isPublishingNotice ? 'Publishing...' : 'Publish Notice'}
            </button>
          </div>
        </form>
      </AppDialog>
    </div>
  );
}
