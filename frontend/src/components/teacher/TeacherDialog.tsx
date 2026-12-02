'use client';

import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface TeacherDialogProps {
  open: boolean;
  onClose: () => void;
  titleId: string;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  allowBackdropClose?: boolean;
  allowEscapeClose?: boolean;
  children: React.ReactNode;
}

export default function TeacherDialog({
  open,
  onClose,
  titleId,
  title,
  subtitle,
  maxWidthClass = 'max-w-2xl',
  allowBackdropClose = false,
  allowEscapeClose = true,
  children,
}: TeacherDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={e => {
        if (!allowEscapeClose) {
          e.preventDefault();
        } else {
          e.preventDefault();
          onClose();
        }
      }}
      onClick={e => {
        if (!allowBackdropClose) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const clickedOutside =
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom;
        if (clickedOutside) onClose();
      }}
      className={`m-auto w-[calc(100%-1.5rem)] ${maxWidthClass} rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0 text-slate-800 dark:text-slate-100 shadow-2xl overflow-hidden`}
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 px-5 sm:px-6 py-4 bg-slate-50/80 dark:bg-slate-800/50">
        <div className="min-w-0">
          <h1 id={titleId} className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{subtitle}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${title}`}
          className="min-h-[40px] min-w-[40px] shrink-0 flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 transition"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="max-h-[78dvh] overflow-y-auto p-5 sm:p-6">
        {children}
      </div>
    </dialog>
  );
}
