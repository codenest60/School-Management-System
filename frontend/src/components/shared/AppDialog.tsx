'use client';

import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface AppDialogProps {
  open: boolean;
  onClose: () => void;
  titleId: string;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  allowBackdropClose?: boolean;
  headerClassName?: string;
  children: React.ReactNode;
}

export default function AppDialog({
  open,
  onClose,
  titleId,
  title,
  subtitle,
  maxWidthClass = 'max-w-xl',
  allowBackdropClose = false,
  headerClassName = 'bg-slate-900 text-white',
  children
}: AppDialogProps) {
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
        e.preventDefault();
        onClose();
      }}
      onClick={e => {
        if (allowBackdropClose && e.target === dialogRef.current) {
          onClose();
        }
      }}
      className={`m-auto w-[95vw] ${maxWidthClass} rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0 shadow-2xl backdrop:bg-slate-950/70 backdrop:backdrop-blur-sm text-slate-800 dark:text-slate-100 open:animate-in open:fade-in open:zoom-in-95`}
    >
      <div className={`px-5 py-4 flex items-center justify-between gap-3 rounded-t-2xl ${headerClassName}`}>
        <div className="min-w-0">
          <h3 id={titleId} className="text-base font-extrabold truncate">
            {title}
          </h3>
          {subtitle && <p className="text-xs opacity-80 mt-0.5 truncate">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-current transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="p-5 max-h-[82dvh] overflow-y-auto">{children}</div>
    </dialog>
  );
}
