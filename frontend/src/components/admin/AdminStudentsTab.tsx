'use client';

import React, { useMemo } from 'react';
import {
  ArrowUpCircle,
  CheckCircle,
  Eye,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { computeStudentFeeStatus } from '@/components/accountant/accountantUtils';
import { AdminBadge } from './AdminSharedUI';

interface AdminStudentsTabProps {
  students: any[];
  classes: any[];
  payments: any[];
  examFees: any[];
  search: string;
  setSearch: (val: string) => void;
  classFilter: string;
  setClassFilter: (val: string) => void;
  statusFilter: string;
  setStatusFilter: (val: string) => void;
  promoToast: string | null;
  setPromoToast: (val: string | null) => void;
  onOpenPromote: (student?: any) => void;
  onOpenAddStudent: () => void;
  onOpenViewStudent: (student: any) => void;
  onDeleteStudent: (studentId: string) => void;
}

export default function AdminStudentsTab({
  students,
  classes,
  payments,
  examFees,
  search,
  setSearch,
  classFilter,
  setClassFilter,
  statusFilter,
  setStatusFilter,
  promoToast,
  setPromoToast,
  onOpenPromote,
  onOpenAddStudent,
  onOpenViewStudent,
  onDeleteStudent,
}: AdminStudentsTabProps) {
  const enrichedStudents = useMemo(() => {
    return students.map(s => ({
      student: s,
      feeSummary: computeStudentFeeStatus(s, payments, examFees, s.academicYear),
    }));
  }, [students, payments, examFees]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedStudents.filter(({ student: s, feeSummary }) => {
      const ms =
        !q ||
        s.name?.toLowerCase().includes(q) ||
        s.id?.toLowerCase().includes(q) ||
        String(s.roll || '').toLowerCase().includes(q);
      const mc = classFilter === 'all' || String(s.class) === String(classFilter);
      const mst =
        statusFilter === 'all' ||
        (statusFilter === 'paid' && feeSummary.isPaid) ||
        (statusFilter === 'due' && !feeSummary.isPaid);
      return ms && mc && mst;
    });
  }, [enrichedStudents, search, classFilter, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 sm:flex-initial">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search student..."
              className="pl-9 pr-4 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-xs sm:text-sm w-full sm:w-60 focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
          <select
            value={classFilter}
            onChange={e => setClassFilter(e.target.value)}
            className="border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm outline-none"
          >
            <option value="all">All Classes</option>
            {classes.map((c: any) => (
              <option key={c.classId} value={String(c.classId)}>
                {c.name}
              </option>
            ))}
            <option value="Graduated">Graduated</option>
          </select>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm outline-none"
          >
            <option value="all">All Fee Status</option>
            <option value="paid">Paid</option>
            <option value="due">Has Monthly / Exam Due</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenPromote()}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow transition"
          >
            <ArrowUpCircle size={16} />
            <span>Upgrade Class</span>
          </button>
          <button
            type="button"
            onClick={onOpenAddStudent}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow transition"
          >
            <UserPlus size={16} />
            <span>Add Student</span>
          </button>
        </div>
      </div>

      {promoToast && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle size={16} />
            {promoToast}
          </span>
          <button type="button" onClick={() => setPromoToast(null)} className="text-emerald-500 hover:text-emerald-700">
            <X size={14} />
          </button>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden">
        <div tabIndex={0} role="region" aria-label="Student Directory" className="responsive-table-wrap">
          <table className="responsive-stack-table w-full text-xs sm:text-sm min-w-[680px]">
            <thead>
              <tr className="bg-gray-50 dark:bg-slate-800/80 text-gray-500 border-b border-gray-100 dark:border-slate-800">
                <th scope="col" className="text-left px-4 py-3 font-semibold">Student (Click Name for Details)</th>
                <th scope="col" className="text-left px-4 py-3 font-semibold">ID</th>
                <th scope="col" className="text-left px-4 py-3 font-semibold">Class</th>
                <th scope="col" className="text-left px-4 py-3 font-semibold">Roll</th>
                <th scope="col" className="text-left px-4 py-3 font-semibold">Attendance</th>
                <th scope="col" className="text-left px-4 py-3 font-semibold">Fee Status (Months + Running Exam)</th>
                <th scope="col" className="text-right px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
              {filtered.map(({ student: s, feeSummary }) => (
                <tr key={s.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                  <td data-label="Student" className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onOpenViewStudent(s)}
                      className="flex items-center gap-3 text-left group w-full justify-end sm:justify-start"
                      title="Click to view all student details"
                    >
                      {s.photo ? (
                        <img
                          src={s.photo}
                          alt={s.name}
                          className="w-8 h-8 rounded-full object-cover shrink-0 border border-gray-200 dark:border-slate-700"
                        />
                      ) : (
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                          style={{ background: s.avatarColor || '#4f46e5' }}
                        >
                          {s.avatarInitial || s.name?.slice(0, 2)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-bold text-gray-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:underline truncate">
                          {s.name}
                        </p>
                        <p className="text-[11px] text-gray-400">
                          {s.gender} &bull; {s.bloodGroup || 'B+'}
                        </p>
                      </div>
                    </button>
                  </td>
                  <td data-label="Student ID" className="px-4 py-3 text-gray-600 dark:text-slate-300 font-mono text-xs">
                    {s.id}
                  </td>
                  <td data-label="Class" className="px-4 py-3 text-gray-600 dark:text-slate-300 font-semibold">
                    {s.class}-{s.section}
                  </td>
                  <td data-label="Roll" className="px-4 py-3 text-gray-600 dark:text-slate-300">
                    {s.roll}
                  </td>
                  <td data-label="Attendance" className="px-4 py-3">
                    <span className={`font-bold ${(s.attendance || 0) >= 90 ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {s.attendance || 0}%
                    </span>
                  </td>
                  <td data-label="Fee Status" className="px-4 py-3">
                    <AdminBadge text={feeSummary.label} color={feeSummary.badgeColor} />
                  </td>
                  <td data-label="Actions" className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenPromote(s)}
                        className="p-2 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-emerald-600"
                        aria-label={`Promote ${s.name}`}
                        title="Upgrade / Promote to Next Class"
                      >
                        <ArrowUpCircle size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenViewStudent(s)}
                        className="p-2 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-indigo-600"
                        aria-label={`View ${s.name}`}
                        title="View Full Profile"
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteStudent(s.id)}
                        className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/50 text-red-500"
                        aria-label={`Delete ${s.name}`}
                        title="Delete Student"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-gray-100 dark:border-slate-800 text-xs text-gray-500">
          Showing {filtered.length} of {students.length} students
        </div>
      </div>
    </div>
  );
}
