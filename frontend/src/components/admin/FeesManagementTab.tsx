'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  DollarSign,
  Edit3,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { api } from '@/lib/api';
import AppDialog from '@/components/shared/AppDialog';
import { computeFeeRowTotal } from '@/components/accountant/accountantUtils';

interface CustomFeeBox {
  id: string;
  name: string;
  amount: number;
}

interface FeesManagementTabProps {
  feeStructures: any[];
  setFeeStructures: React.Dispatch<React.SetStateAction<any[]>>;
  examFees: any[];
  setExamFees: React.Dispatch<React.SetStateAction<any[]>>;
  invoices: any[];
  onDeleteInvoice: (invoiceId: string) => void;
  onToast: (msg: string) => void;
  onError: (msg: string | null) => void;
  Badge: React.ComponentType<{ text: string; color: string }>;
  feeColor: (status: string) => string;
}

function normalizeCustomFeesFromRow(row: any): CustomFeeBox[] {
  if (Array.isArray(row?.customFees)) {
    return row.customFees.map((cf: any, idx: number) => ({
      id: String(cf.id || `cf-${idx}-${Date.now()}`),
      name: String(cf.name || ''),
      amount: Math.max(0, Number(cf.amount) || 0),
    }));
  }
  const boxes: CustomFeeBox[] = [];
  if (Number(row?.transport) > 0) boxes.push({ id: 'cf-tr', name: 'Transport Fee', amount: Number(row.transport) });
  if (Number(row?.computer) > 0) boxes.push({ id: 'cf-cm', name: 'Computer Fee', amount: Number(row.computer) });
  if (Number(row?.lab) > 0) boxes.push({ id: 'cf-lb', name: 'Lab Fee', amount: Number(row.lab) });
  if (Number(row?.other) > 0) boxes.push({ id: 'cf-ot', name: 'Other Fee', amount: Number(row.other) });
  return boxes;
}

export default function FeesManagementTab({
  feeStructures,
  setFeeStructures,
  examFees,
  setExamFees,
  invoices,
  onDeleteInvoice,
  onToast,
  onError,
  Badge,
  feeColor,
}: FeesManagementTabProps) {
  const [editingClassRow, setEditingClassRow] = useState<{
    index: number;
    data: {
      key?: string;
      classId?: string;
      classGroup: string;
      tuition: number;
      customFees: CustomFeeBox[];
      order?: number;
    };
  } | null>(null);

  const [newExamClassId, setNewExamClassId] = useState<string>('1');
  const [newExamType, setNewExamType] = useState<'Half Yearly' | 'Annual'>('Half Yearly');
  const [newExamAmount, setNewExamAmount] = useState<string>('');
  const [examClassFilter, setExamClassFilter] = useState<string>('all');
  const [examTypeFilter, setExamTypeFilter] = useState<'all' | 'Half Yearly' | 'Annual'>('all');

  const [editingExamIndex, setEditingExamIndex] = useState<number | null>(null);
  const [editingExamDraft, setEditingExamDraft] = useState<{
    classId: string;
    examType: 'Half Yearly' | 'Annual';
    amount: string;
  }>({
    classId: '1',
    examType: 'Half Yearly',
    amount: '',
  });
  const [isSavingExamFees, setIsSavingExamFees] = useState(false);

  const handleOpenEditClassFee = (index: number, row: any) => {
    setEditingClassRow({
      index,
      data: {
        key: row.key,
        classId: row.classId,
        classGroup: row.classGroup,
        tuition: Math.max(0, Number(row.tuition) || 0),
        customFees: normalizeCustomFeesFromRow(row),
        order: row.order,
      },
    });
  };

  const handleAddCustomFeeBox = () => {
    if (!editingClassRow) return;
    setEditingClassRow({
      ...editingClassRow,
      data: {
        ...editingClassRow.data,
        customFees: [
          ...editingClassRow.data.customFees,
          { id: `cf-${Date.now()}-${editingClassRow.data.customFees.length}`, name: '', amount: 0 },
        ],
      },
    });
  };

  const handleRemoveCustomFeeBox = (boxId: string) => {
    if (!editingClassRow) return;
    setEditingClassRow({
      ...editingClassRow,
      data: {
        ...editingClassRow.data,
        customFees: editingClassRow.data.customFees.filter(cf => cf.id !== boxId),
      },
    });
  };

  const handleUpdateCustomFeeBox = (boxId: string, field: 'name' | 'amount', val: string) => {
    if (!editingClassRow) return;
    setEditingClassRow({
      ...editingClassRow,
      data: {
        ...editingClassRow.data,
        customFees: editingClassRow.data.customFees.map(cf =>
          cf.id === boxId
            ? { ...cf, [field]: field === 'amount' ? Math.max(0, Number(val) || 0) : val }
            : cf
        ),
      },
    });
  };

  const handleSaveClassFee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClassRow) return;
    onError(null);

    const d = editingClassRow.data;
    const cleanCustomFees = d.customFees
      .filter(cf => cf.name.trim().length > 0)
      .map((cf, i) => ({
        id: cf.id || `cf-${i}-${Date.now()}`,
        name: cf.name.trim(),
        amount: Math.max(0, Number(cf.amount) || 0),
      }));

    const tuition = Math.max(0, Number(d.tuition) || 0);
    const total = tuition + cleanCustomFees.reduce((s, c) => s + c.amount, 0);

    const updatedRow = {
      ...feeStructures[editingClassRow.index],
      key: d.key || (d.classId ? `class-${d.classId}` : `group-${editingClassRow.index + 1}`),
      classId: d.classId,
      classGroup: d.classGroup,
      tuition,
      customFees: cleanCustomFees,
      transport: 0,
      computer: 0,
      lab: 0,
      other: 0,
      total,
    };

    const updatedList = feeStructures.map((item, idx) =>
      idx === editingClassRow.index ? updatedRow : item
    );

    const res = await api.updateFeeStructuresSecure(updatedList);
    if (!res.ok && !res.networkError) {
      onError(res.message || 'Failed to save fee structure to database.');
      return;
    }

    const savedList = res.ok && Array.isArray(res.data) ? res.data : updatedList;
    setFeeStructures(savedList);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_fee_structures', JSON.stringify(savedList));
    }
    setEditingClassRow(null);
    onToast(`Monthly fee structure updated for ${updatedRow.classGroup}!`);
  };

  const persistExamFees = async (nextExamList: any[], toastMsg: string) => {
    onError(null);
    setIsSavingExamFees(true);
    const ordered = nextExamList.map((item, idx) => ({
      ...item,
      order: idx + 1,
      academicYear: item.academicYear || '2026',
      isActive: item.isActive !== false,
    }));

    const res = await api.updateExamFeesSecure(ordered);
    setIsSavingExamFees(false);
    if (!res.ok && !res.networkError) {
      onError(res.message || 'Failed to save exam fees to database.');
      return;
    }
    const saved = res.ok && Array.isArray(res.data) ? res.data : ordered;
    setExamFees(saved);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_exam_fees', JSON.stringify(saved));
    }
    onToast(toastMsg);
  };

  const handleAddOrUpdateExamFee = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(newExamAmount);
    if (!Number.isFinite(amt) || amt < 0) {
      onError('Please enter a valid non-negative exam fee amount.');
      return;
    }

    const className = `Class ${newExamClassId}`;
    const existingIdx = examFees.findIndex(
      ex => String(ex.classId || '') === String(newExamClassId) && (ex.examType || ex.examName) === newExamType
    );

    if (existingIdx !== -1) {
      const nextList = examFees.map((item, idx) =>
        idx === existingIdx
          ? { ...item, classId: newExamClassId, className, examType: newExamType, examName: newExamType, amount: amt, isActive: true }
          : item
      );
      await persistExamFees(nextList, `Updated ${className} — ${newExamType} fee to ৳${amt.toLocaleString()}!`);
    } else {
      const nextItem = {
        id: `EXMF-${newExamClassId}-${newExamType === 'Annual' ? 'AN' : 'HY'}-${Date.now().toString().slice(-4)}`,
        classId: newExamClassId,
        className,
        examType: newExamType,
        examName: newExamType,
        amount: amt,
        order: examFees.length + 1,
        academicYear: '2026',
        isActive: true,
      };
      await persistExamFees([...examFees, nextItem], `Added ${className} — ${newExamType} (৳${amt.toLocaleString()})!`);
    }
    setNewExamAmount('');
  };

  const handleSaveEditedExam = async (originalIdx: number) => {
    const amt = Number(editingExamDraft.amount);
    if (!Number.isFinite(amt) || amt < 0) {
      onError('Valid non-negative exam amount is required.');
      return;
    }
    const className = `Class ${editingExamDraft.classId}`;
    const nextList = examFees.map((item, i) =>
      i === originalIdx
        ? {
            ...item,
            classId: editingExamDraft.classId,
            className,
            examType: editingExamDraft.examType,
            examName: editingExamDraft.examType,
            amount: amt,
          }
        : item
    );
    setEditingExamIndex(null);
    await persistExamFees(nextList, `Updated ${className} — ${editingExamDraft.examType} exam fee!`);
  };

  const handleToggleExamActive = async (originalIdx: number) => {
    const target = examFees[originalIdx];
    const nextActive = target?.isActive === false;
    const nextList = examFees.map((item, i) =>
      i === originalIdx ? { ...item, isActive: nextActive } : item
    );
    await persistExamFees(
      nextList,
      `${target.className || ''} ${target.examName} marked ${nextActive ? 'Running (Active)' : 'Inactive'}.`
    );
  };

  const handleMoveExam = async (originalIdx: number, dir: -1 | 1) => {
    const target = originalIdx + dir;
    if (target < 0 || target >= examFees.length) return;
    const copy = [...examFees];
    const [moved] = copy.splice(originalIdx, 1);
    copy.splice(target, 0, moved);
    await persistExamFees(copy, 'Exam fee sequence updated!');
  };

  const handleDeleteExam = async (originalIdx: number) => {
    const removed = examFees[originalIdx];
    const nextList = examFees.filter((_, i) => i !== originalIdx);
    await persistExamFees(nextList, `Removed ${removed?.className || ''} ${removed?.examName || 'Exam'} from Exam Fees.`);
  };

  const filteredExamEntries = useMemo(() => {
    return examFees
      .map((ex, originalIdx) => ({ ex, originalIdx }))
      .filter(({ ex }) => {
        const matchCls = examClassFilter === 'all' || String(ex.classId || '') === String(examClassFilter);
        const typeVal = ex.examType || (String(ex.examName || '').toLowerCase().includes('annual') ? 'Annual' : 'Half Yearly');
        const matchType = examTypeFilter === 'all' || typeVal === examTypeFilter;
        return matchCls && matchType;
      });
  }, [examFees, examClassFilter, examTypeFilter]);

  const modalCustomTotal = editingClassRow
    ? editingClassRow.data.customFees.reduce((s, c) => s + (Number(c.amount) || 0), 0)
    : 0;
  const modalGrandTotal = editingClassRow
    ? (Number(editingClassRow.data.tuition) || 0) + modalCustomTotal
    : 0;

  return (
    <div className="space-y-6">
      {/* ─── SECTION 1: CLASS-WISE MONTHLY FEE CHART (CLASS 1–10) ─── */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 dark:border-slate-800 pb-3">
          <div>
            <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base flex items-center gap-2">
              <DollarSign size={18} className="text-indigo-600" />
              <span>Class-Wise Monthly Fee Chart (Class 1 – Class 10)</span>
            </h3>
            <p className="text-xs text-gray-400">
              Edit each class&apos;s fixed Monthly Fee and add or remove extra fee boxes (Name &amp; Amount).
            </p>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300">
            {feeStructures.length} Classes Configured
          </span>
        </div>

        <div tabIndex={0} role="region" aria-label="Class-wise Monthly Fee Chart" className="responsive-table-wrap">
          <table className="responsive-stack-table w-full text-xs sm:text-sm min-w-[680px]">
            <thead>
              <tr className="bg-gray-50 dark:bg-slate-800 text-gray-500 border-b border-gray-100 dark:border-slate-800">
                <th scope="col" className="text-left px-4 py-3 font-semibold">Class</th>
                <th scope="col" className="px-4 py-3 font-semibold text-right">Monthly Fee</th>
                <th scope="col" className="px-4 py-3 font-semibold text-left">Additional Fee Boxes</th>
                <th scope="col" className="px-4 py-3 font-semibold text-right">Total Monthly</th>
                <th scope="col" className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
              {feeStructures.map((f, i) => {
                const boxes = normalizeCustomFeesFromRow(f);
                const rowTotal = computeFeeRowTotal(f);
                return (
                  <tr key={f.key || i} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                    <td data-label="Class" className="px-4 py-3 font-bold text-gray-800 dark:text-slate-100">
                      {f.classGroup}
                    </td>
                    <td data-label="Monthly Fee" className="px-4 py-3 text-right font-semibold">
                      ৳{Number(f.tuition || 0).toLocaleString()}
                    </td>
                    <td data-label="Additional Fees" className="px-4 py-3">
                      {boxes.length === 0 ? (
                        <span className="text-[11px] text-gray-400 italic">No extra boxes</span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {boxes.map(cf => (
                            <span
                              key={cf.id}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-semibold"
                            >
                              <span>{cf.name}:</span>
                              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                                ৳{cf.amount.toLocaleString()}
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td data-label="Total Monthly" className="px-4 py-3 text-right font-black text-indigo-600">
                      ৳{rowTotal.toLocaleString()}
                    </td>
                    <td data-label="Action" className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenEditClassFee(i, f)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900 text-indigo-600 dark:text-indigo-300 text-xs font-bold transition"
                      >
                        <Edit3 size={13} />
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── SECTION 2: CLASS-WISE EXAM FEES MANAGEMENT (HALF YEARLY / ANNUAL) ─── */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 dark:border-slate-800 pb-3">
          <div>
            <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base flex items-center gap-2">
              <Award size={18} className="text-emerald-600" />
              <span>Class-Wise Exam Fees Management (Half Yearly &amp; Annual)</span>
            </h3>
            <p className="text-xs text-gray-400">
              Select Class and Exam Type (Half Yearly / Annual) to configure fee boxes used in Accountant Collection &amp; Student Due Status
            </p>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
            {examFees.filter(e => e.isActive !== false).length} Running / Active
          </span>
        </div>

        {/* Add / Update Class Exam Fee Form */}
        <form
          onSubmit={handleAddOrUpdateExamFee}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 items-end"
        >
          <div className="sm:col-span-3">
            <label htmlFor="admin-exam-fee-class" className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1">
              Select Class *
            </label>
            <select
              id="admin-exam-fee-class"
              value={newExamClassId}
              onChange={e => setNewExamClassId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-semibold outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(num => (
                <option key={num} value={String(num)}>
                  Class {num}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4">
            <label htmlFor="admin-exam-fee-type" className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1">
              Select Exam (Half Yearly / Annual) *
            </label>
            <select
              id="admin-exam-fee-type"
              value={newExamType}
              onChange={e => setNewExamType(e.target.value as 'Half Yearly' | 'Annual')}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="Half Yearly">Half Yearly</option>
              <option value="Annual">Annual</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="admin-new-exam-amount" className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1">
              Exam Fee (৳) *
            </label>
            <input
              id="admin-new-exam-amount"
              type="number"
              min="0"
              required
              value={newExamAmount}
              onChange={e => setNewExamAmount(e.target.value)}
              placeholder="e.g. 700"
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={isSavingExamFees}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 shadow transition"
            >
              <Plus size={15} />
              <span>Set Exam Fee</span>
            </button>
          </div>
        </form>

        {/* Quick Class / Exam Filter */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={examClassFilter}
            onChange={e => setExamClassFilter(e.target.value)}
            aria-label="Filter exam fees by class"
            className="px-3 py-1.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
          >
            <option value="all">All Classes (Class 1–10)</option>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(num => (
              <option key={num} value={String(num)}>
                Class {num}
              </option>
            ))}
          </select>

          <select
            value={examTypeFilter}
            onChange={e => setExamTypeFilter(e.target.value as any)}
            aria-label="Filter exam fees by exam type"
            className="px-3 py-1.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
          >
            <option value="all">All Exam Types</option>
            <option value="Half Yearly">Half Yearly</option>
            <option value="Annual">Annual</option>
          </select>
        </div>

        {/* Exam Fees List */}
        <div tabIndex={0} role="region" aria-label="Configured Class Exam Fees" className="responsive-table-wrap">
          <table className="responsive-stack-table w-full text-xs sm:text-sm min-w-[680px]">
            <thead>
              <tr className="bg-gray-50 dark:bg-slate-800 text-gray-500 border-b border-gray-100 dark:border-slate-800">
                <th scope="col" className="text-left px-4 py-3 font-semibold">Class</th>
                <th scope="col" className="text-left px-4 py-3 font-semibold">Exam Type</th>
                <th scope="col" className="text-left px-4 py-3 font-semibold">Status</th>
                <th scope="col" className="text-right px-4 py-3 font-semibold w-36">Fee Amount (৳)</th>
                <th scope="col" className="text-right px-4 py-3 font-semibold w-52">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {filteredExamEntries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-gray-400 text-xs">
                    No class exam fees match the filter. Add above.
                  </td>
                </tr>
              ) : (
                filteredExamEntries.map(({ ex, originalIdx }) => {
                  const isEditing = editingExamIndex === originalIdx;
                  const resolvedType: 'Half Yearly' | 'Annual' =
                    ex.examType === 'Annual' || String(ex.examName || '').toLowerCase().includes('annual')
                      ? 'Annual'
                      : 'Half Yearly';
                  const isRunning = ex.isActive !== false;

                  return (
                    <tr key={ex.id || originalIdx} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                      <td data-label="Class" className="px-4 py-3 font-bold text-indigo-700 dark:text-indigo-300">
                        {isEditing ? (
                          <select
                            value={editingExamDraft.classId}
                            onChange={e =>
                              setEditingExamDraft({ ...editingExamDraft, classId: e.target.value })
                            }
                            className="px-2 py-1 rounded-lg border border-indigo-300 bg-white dark:bg-slate-900 font-semibold text-xs"
                          >
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(num => (
                              <option key={num} value={String(num)}>
                                Class {num}
                              </option>
                            ))}
                          </select>
                        ) : (
                          ex.className || (ex.classId && ex.classId !== 'all' ? `Class ${ex.classId}` : 'All Classes')
                        )}
                      </td>

                      <td data-label="Exam Type" className="px-4 py-3">
                        {isEditing ? (
                          <select
                            value={editingExamDraft.examType}
                            onChange={e =>
                              setEditingExamDraft({
                                ...editingExamDraft,
                                examType: e.target.value as 'Half Yearly' | 'Annual',
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 font-semibold outline-none"
                          >
                            <option value="Half Yearly">Half Yearly</option>
                            <option value="Annual">Annual</option>
                          </select>
                        ) : (
                          <span className="font-bold text-gray-800 dark:text-slate-100">{resolvedType}</span>
                        )}
                      </td>

                      <td data-label="Status" className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleToggleExamActive(originalIdx)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                            isRunning
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {isRunning ? 'Running / Active' : 'Inactive'}
                        </button>
                      </td>

                      <td data-label="Fee Amount" className="px-4 py-3 text-right">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            value={editingExamDraft.amount}
                            onChange={e =>
                              setEditingExamDraft({ ...editingExamDraft, amount: e.target.value })
                            }
                            className="w-28 ml-auto px-2.5 py-1.5 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 font-mono font-bold text-right outline-none"
                          />
                        ) : (
                          <span className="font-mono font-black text-emerald-600">
                            ৳{Number(ex.amount || 0).toLocaleString()}
                          </span>
                        )}
                      </td>

                      <td data-label="Actions" className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1 justify-end">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleSaveEditedExam(originalIdx)}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingExamIndex(null)}
                                className="px-2.5 py-1.5 rounded-lg bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-slate-200 text-xs font-bold"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={originalIdx === 0}
                                onClick={() => handleMoveExam(originalIdx, -1)}
                                aria-label={`Move ${ex.className} ${ex.examName} up`}
                                className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 disabled:opacity-30 text-gray-500"
                              >
                                <ArrowUp size={14} />
                              </button>
                              <button
                                type="button"
                                disabled={originalIdx === examFees.length - 1}
                                onClick={() => handleMoveExam(originalIdx, 1)}
                                aria-label={`Move ${ex.className} ${ex.examName} down`}
                                className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 disabled:opacity-30 text-gray-500"
                              >
                                <ArrowDown size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingExamIndex(originalIdx);
                                  setEditingExamDraft({
                                    classId: String(ex.classId && ex.classId !== 'all' ? ex.classId : '1'),
                                    examType: resolvedType,
                                    amount: String(ex.amount ?? 0),
                                  });
                                }}
                                aria-label={`Edit ${ex.className} ${ex.examName}`}
                                className="p-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/60 text-indigo-600"
                              >
                                <Edit3 size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteExam(originalIdx)}
                                aria-label={`Delete ${ex.className} ${ex.examName}`}
                                className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/60 text-red-500"
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── SECTION 3: STUDENT INVOICES ─── */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm space-y-4">
        <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">
          Student Invoices ({invoices.length})
        </h3>
        <div tabIndex={0} role="region" aria-label="Student Invoices" className="responsive-table-wrap">
          <table className="responsive-stack-table w-full text-xs sm:text-sm min-w-[650px]">
            <thead>
              <tr className="bg-gray-50 dark:bg-slate-800 text-gray-500 border-b border-gray-100 dark:border-slate-800">
                <th scope="col" className="text-left px-4 py-3 font-semibold">Invoice #</th>
                <th scope="col" className="text-left px-4 py-3 font-semibold">Student</th>
                <th scope="col" className="text-left px-4 py-3 font-semibold">Class</th>
                <th scope="col" className="px-4 py-3 font-semibold text-right">Total</th>
                <th scope="col" className="px-4 py-3 font-semibold text-right">Paid</th>
                <th scope="col" className="px-4 py-3 font-semibold text-right">Due</th>
                <th scope="col" className="text-right px-4 py-3 font-semibold">Status</th>
                <th scope="col" className="text-right px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
              {invoices.map((inv: any, i: number) => (
                <tr key={inv.invoiceId || i} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                  <td data-label="Invoice #" className="px-4 py-3 font-mono text-xs font-semibold text-indigo-600">
                    {inv.invoiceId}
                  </td>
                  <td data-label="Student" className="px-4 py-3 font-bold text-gray-800 dark:text-slate-100">
                    {inv.studentName}
                  </td>
                  <td data-label="Class" className="px-4 py-3 text-gray-600 dark:text-slate-300">
                    {inv.class} {inv.section}
                  </td>
                  <td data-label="Total" className="px-4 py-3 text-right font-bold">
                    ৳{inv.totalAmount?.toLocaleString()}
                  </td>
                  <td data-label="Paid" className="px-4 py-3 text-right text-emerald-600 font-semibold">
                    ৳{inv.paidAmount?.toLocaleString()}
                  </td>
                  <td data-label="Due" className="px-4 py-3 text-right text-rose-600 font-bold">
                    ৳{inv.dueAmount?.toLocaleString()}
                  </td>
                  <td data-label="Status" className="px-4 py-3 text-right">
                    <Badge text={inv.status} color={feeColor(inv.status)} />
                  </td>
                  <td data-label="Action" className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteInvoice(inv.invoiceId)}
                      className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/50 text-red-500"
                      aria-label={`Delete invoice ${inv.invoiceId}`}
                      title="Delete Invoice"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── MODAL: EDIT CLASS MONTHLY FEE + DYNAMIC CUSTOM BOXES (Close via X/Cancel only) ─── */}
      <AppDialog
        open={Boolean(editingClassRow)}
        onClose={() => setEditingClassRow(null)}
        titleId="edit-monthly-fee-dialog-title"
        title={editingClassRow ? `Edit Monthly Fee — ${editingClassRow.data.classGroup}` : 'Edit Monthly Fee'}
        subtitle="Fixed Monthly Fee + Add/Remove additional fee boxes"
        maxWidthClass="max-w-lg"
        allowBackdropClose={false}
        headerClassName="bg-indigo-700 text-white"
      >
        {editingClassRow && (
          <form onSubmit={handleSaveClassFee} className="space-y-4 text-xs sm:text-sm">
            {/* Fixed Monthly Fee Box */}
            <div>
              <label className="text-xs font-bold text-gray-600 dark:text-slate-300 block mb-1">
                Monthly Fee (Fixed Box) (৳) *
              </label>
              <input
                type="number"
                min="0"
                required
                value={editingClassRow.data.tuition}
                onChange={e =>
                  setEditingClassRow({
                    ...editingClassRow,
                    data: { ...editingClassRow.data, tuition: Math.max(0, Number(e.target.value) || 0) },
                  })
                }
                className="w-full border border-indigo-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3.5 py-2.5 outline-none font-bold text-indigo-700 dark:text-indigo-300"
              />
            </div>

            {/* Dynamic Add/Remove Additional Fee Boxes */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-gray-700 dark:text-slate-200">
                  Additional Fee Items (Name &amp; Amount)
                </span>
                <button
                  type="button"
                  onClick={handleAddCustomFeeBox}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold shadow-xs transition"
                >
                  <Plus size={13} />
                  <span>Add Box</span>
                </button>
              </div>

              {editingClassRow.data.customFees.length === 0 ? (
                <p className="text-xs text-gray-400 italic text-center py-2">
                  No additional fee items. Click <strong>Add Box</strong> to add Lab, Computer, Transport, etc.
                </p>
              ) : (
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {editingClassRow.data.customFees.map(cf => (
                    <div key={cf.id} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        required
                        value={cf.name}
                        onChange={e => handleUpdateCustomFeeBox(cf.id, 'name', e.target.value)}
                        placeholder="Fee Name (e.g. Lab Fee)"
                        aria-label="Fee box name"
                        className="col-span-7 px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold outline-none"
                      />
                      <input
                        type="number"
                        min="0"
                        required
                        value={cf.amount}
                        onChange={e => handleUpdateCustomFeeBox(cf.id, 'amount', e.target.value)}
                        placeholder="৳"
                        aria-label="Fee box amount"
                        className="col-span-4 px-2.5 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-right outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomFeeBox(cf.id)}
                        aria-label={`Remove ${cf.name || 'fee box'}`}
                        title="Remove Box"
                        className="col-span-1 p-2 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex justify-center"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl flex items-center justify-between font-bold text-indigo-700 dark:text-indigo-300">
              <span>Total Monthly Fee (Accountant Box Amount):</span>
              <span className="text-base font-mono">৳{modalGrandTotal.toLocaleString()}</span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingClassRow(null)}
                className="px-4 py-2 rounded-xl text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-xl font-bold shadow flex items-center gap-1.5"
              >
                <Save size={14} />
                <span>Save Class Fee</span>
              </button>
            </div>
          </form>
        )}
      </AppDialog>
    </div>
  );
}
