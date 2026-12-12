'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Eye,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import { api } from '@/lib/api';
import { AdminBadge, AdminKPI } from './AdminSharedUI';

interface AdminAttendanceTabProps {
  students: any[];
  classes: any[];
}

interface AttendanceEntry {
  studentId: string;
  status: 'Present' | 'Absent' | 'Late' | 'Excused';
  takenBy: string;
}

const SHORT_STATUS_MAP: Record<string, AttendanceEntry['status']> = {
  P: 'Present',
  A: 'Absent',
  L: 'Late',
  E: 'Excused',
  Present: 'Present',
  Absent: 'Absent',
  Late: 'Late',
  Excused: 'Excused',
};

function getDhakaTodayIso(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
}

function getStatusBadgeStyle(status: AttendanceEntry['status'] | 'Pending'): string {
  if (status === 'Present') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
  if (status === 'Absent') return 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';
  if (status === 'Late') return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
  if (status === 'Excused') return 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300';
  return 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400';
}

export default function AdminAttendanceTab({
  students,
  classes,
}: AdminAttendanceTabProps) {
  const [attDate, setAttDate] = useState<string>(() => getDhakaTodayIso());
  const [attClass, setAttClass] = useState<string>('all');
  const [attSec, setAttSec] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Present' | 'Absent' | 'Pending'>('all');
  const [search, setSearch] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [serverRecords, setServerRecords] = useState<any[]>([]);
  const [localSheets, setLocalSheets] = useState<Record<string, Record<string, string>>>({});

  const fetchAttendance = useCallback(async () => {
    setLoading(true);
    try {
      if (typeof window !== 'undefined') {
        try {
          const raw = localStorage.getItem('bornomala_attendance_sheets');
          setLocalSheets(raw ? JSON.parse(raw) : {});
        } catch {
          setLocalSheets({});
        }
      }

      const res = await api.getAttendanceSecure(`date=${encodeURIComponent(attDate)}`);
      if (res.ok && Array.isArray(res.data)) {
        setServerRecords(res.data);
      } else {
        setServerRecords([]);
      }
    } finally {
      setLoading(false);
    }
  }, [attDate]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  const classOptions = useMemo(() => {
    if (classes.length > 0) {
      return [...classes]
        .sort((a, b) => Number(a.classId) - Number(b.classId))
        .map(c => ({ id: String(c.classId), name: c.name || `Class ${c.classId}`, sections: c.sections || ['A', 'B'] }));
    }
    return Array.from({ length: 10 }, (_, i) => ({
      id: String(i + 1),
      name: `Class ${i + 1}`,
      sections: ['A', 'B'],
    }));
  }, [classes]);

  const activeSections = useMemo(() => {
    if (attClass === 'all') {
      const set = new Set<string>();
      classOptions.forEach(c => c.sections.forEach((s: string) => set.add(String(s).toUpperCase())));
      return Array.from(set).sort();
    }
    const found = classOptions.find(c => c.id === attClass);
    return (found?.sections || ['A', 'B']).map((s: string) => String(s).toUpperCase());
  }, [attClass, classOptions]);

  // Merge local saved sheets + authoritative backend attendance records by studentId for attDate
  const attendanceMap = useMemo(() => {
    const map = new Map<string, AttendanceEntry>();

    // 1. Seed from Teacher local sheets matching date (`YYYY-MM-DD__classId__section`)
    for (const [key, sheet] of Object.entries(localSheets)) {
      const [sheetDate] = key.split('__');
      if (sheetDate !== attDate || !sheet || typeof sheet !== 'object') continue;
      for (const [stuId, code] of Object.entries(sheet)) {
        const mapped = SHORT_STATUS_MAP[String(code)];
        if (mapped) {
          map.set(stuId, { studentId: stuId, status: mapped, takenBy: 'Class Teacher' });
        }
      }
    }

    // 2. Overlay authoritative MongoDB / backend records
    for (const rec of serverRecords) {
      if (!rec?.studentId) continue;
      const mapped = SHORT_STATUS_MAP[String(rec.status)] || 'Present';
      map.set(String(rec.studentId), {
        studentId: String(rec.studentId),
        status: mapped,
        takenBy: rec.takenBy || 'Class Teacher',
      });
    }

    return map;
  }, [attDate, localSheets, serverRecords]);

  // Enrolled students scoped by Class & Section filters (without Status/Search so KPI counts stay accurate)
  const scopedStudents = useMemo(() => {
    return [...students]
      .filter(s => {
        if (attClass !== 'all' && String(s.class) !== String(attClass)) return false;
        if (attSec !== 'all' && String(s.section || 'A').toUpperCase() !== attSec) return false;
        return true;
      })
      .sort((a, b) => {
        const clsDiff = Number(a.class) - Number(b.class);
        if (clsDiff !== 0) return clsDiff;
        const secDiff = String(a.section || 'A').localeCompare(String(b.section || 'A'));
        if (secDiff !== 0) return secDiff;
        return (Number(a.roll) || 0) - (Number(b.roll) || 0);
      });
  }, [students, attClass, attSec]);

  const kpiSummary = useMemo(() => {
    let present = 0;
    let absent = 0;
    let pending = 0;
    for (const st of scopedStudents) {
      const entry = attendanceMap.get(String(st.id));
      if (!entry) pending += 1;
      else if (entry.status === 'Absent') absent += 1;
      else present += 1;
    }
    return {
      total: scopedStudents.length,
      present,
      absent,
      pending,
    };
  }, [scopedStudents, attendanceMap]);

  // Class-wise overview cards for quick drill-down across all classes
  const classSummaryCards = useMemo(() => {
    return classOptions
      .map(c => {
        const cohort = students.filter(s => String(s.class) === c.id);
        let present = 0;
        let absent = 0;
        let pending = 0;
        for (const st of cohort) {
          const entry = attendanceMap.get(String(st.id));
          if (!entry) pending += 1;
          else if (entry.status === 'Absent') absent += 1;
          else present += 1;
        }
        return {
          classId: c.id,
          className: c.name,
          total: cohort.length,
          present,
          absent,
          pending,
        };
      })
      .filter(item => item.total > 0);
  }, [classOptions, students, attendanceMap]);

  // Final filtered rows for table
  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedStudents
      .map(st => {
        const entry = attendanceMap.get(String(st.id));
        const status: AttendanceEntry['status'] | 'Pending' = entry ? entry.status : 'Pending';
        const takenBy = entry?.takenBy || '—';
        return { student: st, status, takenBy };
      })
      .filter(({ student: s, status }) => {
        if (statusFilter === 'Present' && status !== 'Present' && status !== 'Late') return false;
        if (statusFilter === 'Absent' && status !== 'Absent') return false;
        if (statusFilter === 'Pending' && status !== 'Pending') return false;
        if (q) {
          const hit =
            String(s.name || '').toLowerCase().includes(q) ||
            String(s.id || '').toLowerCase().includes(q) ||
            String(s.roll || '').toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      });
  }, [scopedStudents, attendanceMap, statusFilter, search]);

  return (
    <div className="space-y-5">
      {/* Read-Only Monitoring Banner */}
      <div className="p-3.5 sm:p-4 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs sm:text-sm text-indigo-900 dark:text-indigo-200 font-semibold">
          <Eye className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" aria-hidden="true" />
          <span>
            Read-Only Attendance Monitor &bull; Attendance is taken by Class Teachers; Admin can view who is Present or Absent per class.
          </span>
        </div>
        <button
          type="button"
          onClick={fetchAttendance}
          disabled={loading}
          className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-slate-700 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/60 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      {/* Filters Row */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm flex flex-wrap gap-2.5 items-center justify-between">
        <div className="flex flex-wrap gap-2 items-center">
          <input
            type="date"
            value={attDate}
            aria-label="Attendance Date"
            onChange={e => setAttDate(e.target.value)}
            className="border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <select
            value={attClass}
            aria-label="Filter by Class"
            onChange={e => {
              setAttClass(e.target.value);
              setAttSec('all');
            }}
            className="border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Classes</option>
            {classOptions.map(c => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={attSec}
            aria-label="Filter by Section"
            onChange={e => setAttSec(e.target.value)}
            className="border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Sections</option>
            {activeSections.map(sec => (
              <option key={sec} value={sec}>
                Section {sec}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            aria-label="Filter by Attendance Status"
            onChange={e => setStatusFilter(e.target.value as any)}
            className="border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Statuses</option>
            <option value="Present">Present Only</option>
            <option value="Absent">Absent Only</option>
            <option value="Pending">Not Marked Yet</option>
          </select>
        </div>

        <div className="relative flex-1 sm:flex-initial min-w-[200px]">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search name, ID or roll..."
            aria-label="Search student attendance"
            className="w-full pl-9 pr-3 py-2 border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs sm:text-sm outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <AdminKPI
          label="Total Students"
          value={kpiSummary.total}
          icon={Users}
          color="bg-indigo-600"
          sub={attClass === 'all' ? 'Across all classes' : `${classOptions.find(c => c.id === attClass)?.name || `Class ${attClass}`}${attSec === 'all' ? '' : `-${attSec}`}`}
        />
        <AdminKPI
          label="Present"
          value={kpiSummary.present}
          icon={UserCheck}
          color="bg-emerald-600"
          sub={kpiSummary.total > 0 ? `${Math.round((kpiSummary.present / kpiSummary.total) * 100)}% attendance` : undefined}
        />
        <AdminKPI
          label="Absent"
          value={kpiSummary.absent}
          icon={UserX}
          color="bg-rose-600"
          sub={attDate}
        />
        <AdminKPI
          label="Not Marked Yet"
          value={kpiSummary.pending}
          icon={Clock}
          color="bg-amber-500"
          sub="Awaiting Teacher entry"
        />
      </div>

      {/* Quick Class-by-Class Cards */}
      {classSummaryCards.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {classSummaryCards.map(item => {
            const active = attClass === item.classId;
            return (
              <button
                key={item.classId}
                type="button"
                onClick={() => {
                  setAttClass(active ? 'all' : item.classId);
                  setAttSec('all');
                }}
                className={`p-3 rounded-2xl border text-left transition ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                    : 'bg-white dark:bg-slate-900 border-gray-100 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className={`text-xs font-extrabold ${active ? 'text-white' : 'text-gray-800 dark:text-slate-100'}`}>
                    {item.className}
                  </span>
                  <span className={`text-[10px] font-mono ${active ? 'text-indigo-100' : 'text-gray-400'}`}>
                    {item.total} stu
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                  <span className={active ? 'text-emerald-200' : 'text-emerald-600'}>
                    P: {item.present}
                  </span>
                  <span className={active ? 'text-rose-200' : 'text-rose-600'}>
                    A: {item.absent}
                  </span>
                  {item.pending > 0 && (
                    <span className={active ? 'text-amber-200' : 'text-amber-600'}>
                      Pending: {item.pending}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Read-Only Student Attendance Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden">
        <div tabIndex={0} role="region" aria-label="Class Attendance Report Table" className="responsive-table-wrap">
          <table className="responsive-stack-table w-full text-xs sm:text-sm min-w-[580px]">
            <thead>
              <tr className="bg-gray-50 dark:bg-slate-800 text-gray-500 border-b border-gray-100 dark:border-slate-800">
                <th scope="col" className="text-left px-4 py-3 font-semibold">Class &amp; Section</th>
                <th scope="col" className="text-left px-4 py-3 font-semibold">Roll</th>
                <th scope="col" className="text-left px-4 py-3 font-semibold">Student</th>
                <th scope="col" className="px-4 py-3 font-semibold text-center">Attendance Status</th>
                <th scope="col" className="text-left px-4 py-3 font-semibold">Marked By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-10 text-gray-400 text-xs">
                    No matching students or attendance records for {attDate}.
                  </td>
                </tr>
              ) : (
                visibleRows.map(({ student: s, status, takenBy }) => (
                  <tr key={s.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                    <td data-label="Class & Sec" className="px-4 py-3 font-bold text-gray-700 dark:text-slate-200">
                      Class {s.class} - {s.section || 'A'}
                    </td>
                    <td data-label="Roll" className="px-4 py-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {s.roll}
                    </td>
                    <td data-label="Student" className="px-4 py-3">
                      <div className="font-bold text-gray-900 dark:text-slate-100">{s.name}</div>
                      <div className="text-[11px] font-mono text-gray-400">{s.id}</div>
                    </td>
                    <td data-label="Status" className="px-4 py-3 text-center">
                      <AdminBadge
                        text={status === 'Pending' ? 'Not Marked' : status}
                        color={getStatusBadgeStyle(status)}
                      />
                    </td>
                    <td data-label="Marked By" className="px-4 py-3 text-xs text-gray-600 dark:text-slate-300 font-medium">
                      {takenBy}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
