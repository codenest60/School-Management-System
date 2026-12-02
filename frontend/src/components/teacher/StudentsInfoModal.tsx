'use client';

import React, { useMemo, useState } from 'react';
import { Search, Phone, Users, Droplets } from 'lucide-react';
import TeacherDialog from './TeacherDialog';
import { computeStudentAttendanceStats, sortStudentsByRoll } from './teacherUtils';

interface StudentsInfoModalProps {
  open: boolean;
  onClose: () => void;
  classId: string;
  section: string;
  students: any[];
  savedAttendanceSheets: Record<string, Record<string, 'P' | 'A' | 'L' | 'E'>>;
}

export default function StudentsInfoModal({
  open,
  onClose,
  classId,
  section,
  students,
  savedAttendanceSheets,
}: StudentsInfoModalProps) {
  const [search, setSearch] = useState('');

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = students.filter(
      s =>
        String(s.class) === String(classId) &&
        String(s.section || 'A').toUpperCase() === String(section).toUpperCase() &&
        (!q ||
          String(s.name || '').toLowerCase().includes(q) ||
          String(s.roll || '').toLowerCase().includes(q) ||
          String(s.id || '').toLowerCase().includes(q))
    );
    return sortStudentsByRoll(list);
  }, [students, classId, section, search]);

  return (
    <TeacherDialog
      open={open}
      onClose={onClose}
      titleId="students-info-modal-title"
      title={`Students Info — Class ${classId} (Section ${section})`}
      subtitle={`Showing ${filteredStudents.length} enrolled student${filteredStudents.length === 1 ? '' : 's'}`}
      maxWidthClass="max-w-4xl"
      allowBackdropClose={false}
    >
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <label htmlFor="class-students-search" className="sr-only">
              Search students by roll, name, or ID
            </label>
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              id="class-students-search"
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by roll, name, or ID..."
              className="w-full pl-9 pr-3 py-2.5 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-2 rounded-xl">
            <Users className="w-4 h-4 text-indigo-600" aria-hidden="true" />
            <span>Total: {filteredStudents.length} Students</span>
          </div>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-label={`Class ${classId} Section ${section} students info table`}
          className="responsive-table-wrap rounded-2xl border border-slate-200 dark:border-slate-700"
        >
          <table className="responsive-stack-table w-full text-left text-xs min-w-[640px]">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th scope="col" className="px-4 py-3">Roll</th>
                <th scope="col" className="px-4 py-3">Student Name</th>
                <th scope="col" className="px-4 py-3">ID &amp; Blood</th>
                <th scope="col" className="px-4 py-3">Guardian &amp; Contact</th>
                <th scope="col" className="px-4 py-3 text-right">Attendance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                    No students found in Class {classId} - Section {section}.
                  </td>
                </tr>
              ) : (
                filteredStudents.map(st => {
                  const att = computeStudentAttendanceStats(st, savedAttendanceSheets);
                  return (
                    <tr key={st.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                      <td data-label="Roll" className="px-4 py-3 font-mono font-bold text-indigo-600">
                        {st.roll}
                      </td>
                      <td data-label="Student Name" className="px-4 py-3">
                        <div className="flex items-center justify-end sm:justify-start gap-2.5">
                          <div
                            className="w-8 h-8 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0"
                            style={{ backgroundColor: st.avatarColor || '#4f46e5' }}
                          >
                            {st.avatarInitial || String(st.name || 'ST').slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-slate-800 dark:text-slate-100">{st.name}</div>
                            <div className="text-[11px] text-slate-400">{st.gender || 'Student'}</div>
                          </div>
                        </div>
                      </td>
                      <td data-label="ID & Blood" className="px-4 py-3">
                        <div className="font-mono text-slate-600 dark:text-slate-300">{st.id}</div>
                        <div className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 mt-0.5">
                          <Droplets className="w-3 h-3" aria-hidden="true" />
                          <span>{st.bloodGroup || 'N/A'}</span>
                        </div>
                      </td>
                      <td data-label="Guardian & Contact" className="px-4 py-3">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {st.guardian?.name || st.fatherName || 'N/A'}
                        </div>
                        <div className="inline-flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                          <Phone className="w-3 h-3" aria-hidden="true" />
                          <span>{st.guardian?.phone || st.phone || 'N/A'}</span>
                        </div>
                      </td>
                      <td data-label="Attendance" className="px-4 py-3 text-right">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full font-bold text-[11px] ${
                            att.percentage >= 90
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : att.percentage >= 75
                              ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                          }`}
                        >
                          {att.percentage}%
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </TeacherDialog>
  );
}
