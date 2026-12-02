'use client';

import React, { useState } from 'react';
import { Bell, Megaphone, Plus, Send, Trash2 } from 'lucide-react';
import AppDialog from '@/components/shared/AppDialog';
import { AdminBadge, priorityColor } from './AdminSharedUI';

interface AdminNoticesTabProps {
  notices: any[];
  urgentNotices: any[];
  onPublishNotice: (payload: {
    title: string;
    priority: string;
    targetAudience: string;
    content: string;
  }) => Promise<boolean>;
  onDeleteNotice: (id: number) => void;
  onPublishUrgent: (text: string) => Promise<boolean>;
  onDeleteUrgent: (id: string) => void;
}

export default function AdminNoticesTab({
  notices,
  urgentNotices,
  onPublishNotice,
  onDeleteNotice,
  onPublishUrgent,
  onDeleteUrgent,
}: AdminNoticesTabProps) {
  const [urgentText, setUrgentText] = useState('');
  const [isPublishingUrgent, setIsPublishingUrgent] = useState(false);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isPublishingNotice, setIsPublishingNotice] = useState(false);
  const [noticeForm, setNoticeForm] = useState({
    title: '',
    priority: 'Medium',
    targetAudience: 'All',
    content: '',
  });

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
      });
      if (ok) {
        setNoticeForm({ title: '', priority: 'Medium', targetAudience: 'All', content: '' });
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
