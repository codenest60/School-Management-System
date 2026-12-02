'use client';

import React, { useEffect, useRef } from 'react';
import { Printer, ShieldCheck, X } from 'lucide-react';

interface ReceiptModalProps {
  receipt: any | null;
  onClose: () => void;
  officerName: string;
}

export default function ReceiptModal({
  receipt,
  onClose,
  officerName,
}: ReceiptModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (receipt && !dialog.open) dialog.showModal();
    else if (!receipt && dialog.open) dialog.close();
  }, [receipt]);

  if (!receipt) return null;

  const items: { name: string; amount: number }[] =
    Array.isArray(receipt.items) && receipt.items.length > 0
      ? receipt.items
      : [{ name: 'School Fee Collection', amount: Number(receipt.amount) || 0 }];

  const handlePrintWindow = () => {
    const printWin = window.open('', '_blank', 'width=820,height=740');
    if (!printWin) {
      window.print();
      return;
    }

    const itemRows = items
      .map(
        (it, idx) => `
        <tr>
          <td>${idx + 1}</td>
          <td>${it.name}</td>
          <td class="num">৳ ${Number(it.amount || 0).toLocaleString()}</td>
        </tr>
      `
      )
      .join('');

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Money Receipt - ${receipt.receiptNo}</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; padding: 32px; color: #0f172a; max-width: 760px; margin: 0 auto; }
          .header { text-align: center; border-bottom: 3px solid #047857; padding-bottom: 14px; margin-bottom: 18px; }
          .header h1 { margin: 0; font-size: 22px; color: #065f46; }
          .header p { margin: 4px 0 0; font-size: 12px; color: #475569; }
          .sec-badge { display: inline-block; margin-top: 8px; padding: 5px 14px; border-radius: 99px; background: #ecfdf5; border: 1px solid #10b981; color: #065f46; font-weight: 800; font-size: 12px; font-family: monospace; }
          .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 18px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px; font-size: 12px; margin-bottom: 18px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 18px; }
          th, td { border: 1px solid #cbd5e1; padding: 9px 11px; text-align: left; }
          th { background: #f1f5f9; font-weight: 700; }
          .num { text-align: right; font-family: monospace; font-weight: 700; }
          .total td { background: #ecfdf5; font-weight: 800; font-size: 13px; color: #065f46; }
          .sigs { margin-top: 48px; display: flex; justify-content: space-between; font-size: 12px; }
          .sig { border-top: 1px dashed #64748b; width: 220px; text-align: center; padding-top: 6px; }
          .foot { margin-top: 22px; text-align: center; font-size: 11px; color: #64748b; }
          @media print { body { padding: 12px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>BORNOMALA IDEAL SCHOOL (বর্ণমালা আইডিয়াল স্কুল)</h1>
          <p>Mehedibag, Gonjopara Road, Khagrachari Sadar, Khagrachari - 4400 &bull; EIIN: 0 &bull; Code: 0</p>
          <div class="sec-badge">SECURITY CODE: ${receipt.securityCode || '00000000'}</div>
        </div>

        <div class="meta">
          <div><strong>Receipt No:</strong> <span style="font-family:monospace">${receipt.receiptNo}</span></div>
          <div><strong>Payment Date:</strong> ${receipt.date || receipt.paymentDateIso || ''}</div>
          <div><strong>Student Name:</strong> ${receipt.studentName}</div>
          <div><strong>Student ID / Roll:</strong> ${receipt.studentId} &bull; ${receipt.class} (Roll ${receipt.roll})</div>
          <div><strong>Payment Method:</strong> ${receipt.method}</div>
          <div><strong>Reference / TrxID:</strong> <span style="font-family:monospace">${receipt.trxId || 'N/A'}</span></div>
          <div><strong>Account Officer:</strong> ${receipt.receivedBy || officerName}</div>
          <div><strong>8-Digit Security Code:</strong> <strong style="font-family:monospace">${receipt.securityCode || 'N/A'}</strong></div>
        </div>

        <table>
          <thead>
            <tr>
              <th style="width:45px">#</th>
              <th>Fee Particulars</th>
              <th class="num" style="width:140px">Amount (৳)</th>
            </tr>
          </thead>
          <tbody>
            ${itemRows}
            <tr class="total">
              <td colspan="2">Total Paid Amount</td>
              <td class="num">৳ ${Number(receipt.amount || 0).toLocaleString()}</td>
            </tr>
          </tbody>
        </table>

        <div class="sigs">
          <div class="sig">Student / Guardian Signature</div>
          <div class="sig">
            <strong>${receipt.receivedBy || officerName}</strong><br/>
            <span style="font-size:10px;color:#64748b">Account Officer</span>
          </div>
        </div>

        <div class="foot">
          Computer-generated official money receipt &bull; Security Verification Code: <strong>${receipt.securityCode || 'N/A'}</strong>
        </div>
        <script>window.onload = function() { window.focus(); window.print(); };</script>
      </body>
      </html>
    `);
    printWin.document.close();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="money-receipt-title"
      onCancel={e => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto w-[calc(100%-1.25rem)] max-w-xl rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0 text-slate-800 dark:text-slate-100 shadow-2xl overflow-hidden"
    >
      {/* Controls */}
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-5 py-3.5 bg-slate-50 dark:bg-slate-800/60">
        <span id="money-receipt-title" className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          Official Money Receipt
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrintWindow}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print Copy</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt modal"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Receipt Preview */}
      <div className="max-h-[78dvh] overflow-y-auto p-5 sm:p-7 space-y-5">
        <div className="text-center space-y-1 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="text-lg sm:text-xl font-black text-emerald-700 dark:text-emerald-400">
            BORNOMALA IDEAL SCHOOL
          </div>
          <div className="text-xs font-bengali text-slate-600 dark:text-slate-300">
            বর্ণমালা আইডিয়াল স্কুল &bull; খাগড়াছড়ি সদর, খাগড়াছড়ি - ৪৪০০
          </div>
          <div className="inline-flex items-center gap-1.5 mt-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-xs font-mono font-extrabold">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>8-Digit Security Code: {receipt.securityCode || 'N/A'}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
          <div>
            <span className="text-slate-400 block">Receipt No:</span>
            <span className="font-mono font-bold text-emerald-600">{receipt.receiptNo}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Payment Date:</span>
            <span className="font-semibold">{receipt.date || receipt.paymentDateIso}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Student Name:</span>
            <span className="font-bold">{receipt.studentName}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Class &amp; Roll:</span>
            <span className="font-semibold">
              {receipt.studentId} &bull; {receipt.class} (Roll {receipt.roll})
            </span>
          </div>
          <div>
            <span className="text-slate-400 block">Payment Method:</span>
            <span className="font-bold">{receipt.method}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Account Officer:</span>
            <span className="font-bold text-indigo-600 dark:text-indigo-400">
              {receipt.receivedBy || officerName}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold">
              <tr>
                <th scope="col" className="p-3">Fee Particulars</th>
                <th scope="col" className="p-3 text-right">Amount (৳)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((it, idx) => (
                <tr key={idx}>
                  <td className="p-3">{it.name}</td>
                  <td className="p-3 text-right font-mono font-bold">
                    ৳ {Number(it.amount || 0).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-emerald-50 dark:bg-emerald-950/40 font-extrabold border-t border-slate-200 dark:border-slate-700">
              <tr>
                <td className="p-3">Total Paid</td>
                <td className="p-3 text-right font-mono text-emerald-700 dark:text-emerald-300">
                  ৳ {Number(receipt.amount || 0).toLocaleString()}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </dialog>
  );
}
