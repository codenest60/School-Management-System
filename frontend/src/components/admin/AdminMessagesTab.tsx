'use client';

import React, { useMemo, useState } from 'react';
import { Mail, Phone, Search, Trash2, Clock, MessageSquare } from 'lucide-react';

export interface OnlineMessageRecord {
  messageId: string;
  _id?: string;
  senderName: string;
  phone: string;
  subject?: string;
  message: string;
  submittedAt?: string;
  createdAt?: string;
  status?: string;
}

interface AdminMessagesTabProps {
  messages: OnlineMessageRecord[];
  onDeleteMessage: (messageId: string) => void;
}

export default function AdminMessagesTab({ messages, onDeleteMessage }: AdminMessagesTabProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(m =>
      [m.senderName, m.phone, m.subject, m.message, m.messageId]
        .filter(Boolean)
        .some(val => String(val).toLowerCase().includes(q))
    );
  }, [messages, query]);

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white">
                Online Messages &amp; Inquiries
              </h2>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Messages submitted from the homepage online inquiry form
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
              Total: {messages.length} Message{messages.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        <search className="mt-4 block">
          <label htmlFor="admin-message-search" className="sr-only">
            Search online messages
          </label>
          <div className="relative max-w-md">
            <Search
              className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="admin-message-search"
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search by name, mobile number, subject or text..."
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-800 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
        </search>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 p-12 text-center shadow-sm">
          <MessageSquare className="w-10 h-10 text-gray-300 dark:text-slate-600 mx-auto mb-3" aria-hidden="true" />
          <h3 className="text-sm font-bold text-gray-700 dark:text-slate-200">
            {messages.length === 0 ? 'No Online Messages Yet' : 'No Matching Messages Found'}
          </h3>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
            {messages.length === 0
              ? 'Messages sent through the homepage "অনলাইন বার্তা ও অনুসন্ধান পাঠান" form will appear here.'
              : 'Try adjusting your search query.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map(item => {
            const idKey = item.messageId || item._id || '';
            const timestampLabel =
              item.submittedAt ||
              (item.createdAt
                ? new Date(item.createdAt).toLocaleString('en-US', {
                    timeZone: 'Asia/Dhaka',
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : 'Recent');

            return (
              <article
                key={idKey}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-5 hover:border-indigo-200 dark:hover:border-indigo-800 transition"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm sm:text-base font-bold text-gray-900 dark:text-white">
                        {item.senderName}
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 inline-flex items-center gap-1">
                        <Phone className="w-3 h-3" aria-hidden="true" />
                        <span>{item.phone}</span>
                      </span>
                      {item.subject && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                          {item.subject}
                        </span>
                      )}
                      {item.messageId && (
                        <span className="text-[11px] font-mono text-gray-400">
                          #{item.messageId}
                        </span>
                      )}
                    </div>

                    <p className="text-xs sm:text-sm text-gray-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed bg-gray-50/80 dark:bg-slate-800/70 rounded-xl p-3.5 border border-gray-100 dark:border-slate-800">
                      {item.message}
                    </p>

                    <div className="flex items-center gap-1.5 text-[11px] text-gray-400">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{timestampLabel}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteMessage(idKey)}
                    aria-label={`Delete message from ${item.senderName}`}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-bold transition shrink-0"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
