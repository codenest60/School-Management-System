'use client';

import React, { useState, useMemo } from 'react';
import {
  Award, Plus, Trash2, Edit3, Eye, Search, Calendar, Clock,
  MapPin, UserCheck, BookOpen, X, Check, Save, School
} from 'lucide-react';
import { api, getSubjectsForClass } from '@/lib/api';
import { getExamDefaults, normalizeExamKey, SCHOOL_EXAMS } from '@/lib/examGrading';
import AppDialog from '@/components/shared/AppDialog';

interface ExamsTabProps {
  exams: any[];
  setExams: React.Dispatch<React.SetStateAction<any[]>>;
  classes: any[];
  teachers: any[];
  subjects?: any[];
}

const EMPTY_EXAM = {
  examName: 'Half-Yearly Examination',
  className: 'Class 10',
  section: 'All',
  subject: '',
  date: new Date().toISOString().split('T')[0],
  time: '10:00 AM - 01:00 PM',
  room: 'Exam Hall 1',
  totalMarks: 100,
  passMarks: 40,
  invigilator: '',
  syllabus: '',
  status: 'Upcoming'
};

export default function ExamsTab({ exams, setExams, classes, teachers, subjects = [] }: ExamsTabProps) {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [sectionTabsByClass, setSectionTabsByClass] = useState<Record<string, string>>({});
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewingExam, setViewingExam] = useState<any | null>(null);
  const [editingExam, setEditingExam] = useState<any | null>(null);
  const [isAddMode, setIsAddMode] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return exams.filter(e => {
      const matchSearch =
        !q ||
        e.examName?.toLowerCase().includes(q) ||
        e.subject?.toLowerCase().includes(q) ||
        e.invigilator?.toLowerCase().includes(q) ||
        e.room?.toLowerCase().includes(q);
      const matchClass = classFilter === 'all' || e.className === classFilter;
      const matchStatus = statusFilter === 'all' || e.status === statusFilter;
      return matchSearch && matchClass && matchStatus;
    });
  }, [exams, search, classFilter, statusFilter]);

  // Display classes in clear class-by-class sections (ordered Class 10 down or in classes list order; show selected class or classes that have exams / all if searching)
  const visibleClasses = useMemo(() => {
    const ordered = [...classes].sort((a, b) => Number(b.classId) - Number(a.classId));
    if (classFilter !== 'all') {
      return ordered.filter(c => c.name === classFilter);
    }
    const withExams = ordered.filter(c => filtered.some(e => e.className === c.name));
    return withExams.length > 0 ? withExams : ordered;
  }, [classes, classFilter, filtered]);

  const openAddModal = (presetClassName?: string, presetSection?: string) => {
    setIsAddMode(true);
    const targetCls =
      presetClassName || (classFilter !== 'all' ? classFilter : classes[classes.length - 1]?.name || 'Class 10');
    const clsSubjects = getSubjectsForClass(subjects, targetCls);
    setEditingExam({
      ...EMPTY_EXAM,
      className: targetCls,
      section: presetSection || 'All',
      subject: clsSubjects[0] || '',
      invigilator: teachers[0]?.name || ''
    });
  };

  const openEditModal = (exam: any) => {
    setIsAddMode(false);
    setEditingExam({ ...exam });
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExam) return;
    setActionError(null);

    const examDefaults = getExamDefaults(editingExam.examName);
    if (isAddMode) {
      const payload = {
        ...editingExam,
        id: `EXM-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`,
        totalMarks: Number(editingExam.totalMarks) || examDefaults.fullMarks,
        passMarks: Number(editingExam.passMarks) || examDefaults.passMarks
      };
      const res = await api.createExamSecure(payload);
      if (!res.ok && !res.networkError) {
        setActionError(res.message || 'Failed to save exam to MongoDB.');
        return;
      }
      const created = res.ok && res.data ? res.data : payload;
      const updated = [created, ...exams];
      setExams(updated);
      if (typeof window !== 'undefined') {
        localStorage.setItem('bornomala_exams', JSON.stringify(updated));
      }
    } else {
      const payload = {
        ...editingExam,
        totalMarks: Number(editingExam.totalMarks) || examDefaults.fullMarks,
        passMarks: Number(editingExam.passMarks) || examDefaults.passMarks
      };
      const res = await api.updateExamSecure(editingExam.id, payload);
      if (!res.ok && !res.networkError) {
        setActionError(res.message || 'Failed to update exam in MongoDB.');
        return;
      }
      const saved = res.ok && res.data ? res.data : payload;
      const updated = exams.map(ex => (ex.id === editingExam.id ? saved : ex));
      setExams(updated);
      if (typeof window !== 'undefined') {
        localStorage.setItem('bornomala_exams', JSON.stringify(updated));
      }
    }

    setEditingExam(null);
  };

  const handleDeleteExam = async (id: string) => {
    setActionError(null);
    const res = await api.deleteExamSecure(id);
    if (!res.ok && !res.networkError) {
      setActionError(res.message || 'Failed to delete exam from MongoDB.');
      setConfirmDeleteId(null);
      return;
    }
    const updated = exams.filter(ex => ex.id !== id);
    setExams(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_exams', JSON.stringify(updated));
    }
    setConfirmDeleteId(null);
  };

  const statusBadgeColor = (status: string) => {
    if (status === 'Published') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300';
    if (status === 'Completed') return 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300';
    if (status === 'Ongoing') return 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300';
    return 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300';
  };

  return (
    <div className="space-y-5">
      {actionError && (
        <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-bold flex items-center justify-between">
          <span>{actionError}</span>
          <button onClick={() => setActionError(null)} className="text-red-500 hover:text-red-700"><X size={14} /></button>
        </div>
      )}
      {/* Top Controls */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:flex-initial">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search exam, subject, hall..."
              className="pl-9 pr-4 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl text-xs sm:text-sm w-full sm:w-56 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            aria-label="Filter exams by status"
            className="border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 text-xs sm:text-sm outline-none"
          >
            <option value="all">All Status</option>
            <option value="Upcoming">Upcoming</option>
          </select>
        </div>

        <button
          onClick={() => openAddModal()}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow transition"
        >
          <Plus size={16} />
          <span>Add Exam Details</span>
        </button>
      </div>

      {/* Class Selector Quick Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 bg-white dark:bg-slate-900 p-2 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm">
        <button
          onClick={() => setClassFilter('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
            classFilter === 'all'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800'
          }`}
        >
          All Classes ({exams.length})
        </button>
        {classes.map(c => {
          const count = exams.filter(e => e.className === c.name).length;
          const active = classFilter === c.name;
          return (
            <button
              key={c.classId}
              onClick={() => setClassFilter(c.name)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                active
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800'
              }`}
            >
              <span>{c.name}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  active ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Separate Class-Wise Exam Sections */}
      <div className="space-y-6">
        {visibleClasses.map(clsObj => {
          const classExams = filtered.filter(e => e.className === clsObj.name);
          const classSections: string[] = clsObj.sections?.length ? clsObj.sections : ['A', 'B'];
          const activeSecTab = sectionTabsByClass[clsObj.name] || 'all';
          const sectionFilteredExams =
            activeSecTab === 'all'
              ? classExams
              : classExams.filter(e => e.section === activeSecTab || e.section === 'All');

          return (
            <div
              key={clsObj.classId}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden"
            >
              {/* Class Header & Per-Class Section Switcher */}
              <div className="px-5 sm:px-6 py-4 bg-gradient-to-r from-indigo-50/80 to-purple-50/50 dark:from-indigo-950/30 dark:to-purple-950/20 border-b border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold shadow-sm">
                    <School size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base flex items-center gap-2">
                      <span>{clsObj.name} Examination Schedule</span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-300 shadow-sm">
                        {classExams.length} {classExams.length === 1 ? 'Exam' : 'Exams'}
                      </span>
                    </h3>
                    <p className="text-[11px] text-gray-500 dark:text-slate-400">
                      Available Sections: {classSections.join(', ')} &bull; {clsObj.room || 'Exam Block'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Section Tabs Inside Class (only when more than 1 section exists) */}
                  {classSections.length > 1 && (
                    <div className="flex flex-wrap items-center bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl p-1 text-xs font-bold gap-1">
                      <button
                        onClick={() => setSectionTabsByClass(prev => ({ ...prev, [clsObj.name]: 'all' }))}
                        className={`px-2.5 py-1 rounded-lg transition ${
                          activeSecTab === 'all'
                            ? 'bg-indigo-600 text-white'
                            : 'text-gray-500 hover:text-gray-800 dark:hover:text-slate-200'
                        }`}
                      >
                        All Sections
                      </button>
                      {classSections.map(sec => (
                        <button
                          key={sec}
                          onClick={() => setSectionTabsByClass(prev => ({ ...prev, [clsObj.name]: sec }))}
                          className={`px-2.5 py-1 rounded-lg transition ${
                            activeSecTab === sec
                              ? 'bg-indigo-600 text-white'
                              : 'text-gray-500 hover:text-gray-800 dark:hover:text-slate-200'
                          }`}
                        >
                          Section {sec}
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    onClick={() =>
                      openAddModal(
                        clsObj.name,
                        classSections.length <= 1 ? 'All' : activeSecTab === 'all' ? 'All' : activeSecTab
                      )
                    }
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1 shadow-sm transition"
                  >
                    <Plus size={14} />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              {/* Section Table */}
              <div tabIndex={0} role="region" aria-label={`${clsObj.name} Examination Schedule`} className="responsive-table-wrap">
                <table className="responsive-stack-table w-full text-xs sm:text-sm min-w-[820px]">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-slate-800/80 text-gray-500 border-b border-gray-100 dark:border-slate-800">
                      <th className="text-left px-4 py-3 font-semibold">Exam &amp; Term</th>
                      <th className="text-left px-4 py-3 font-semibold">Section</th>
                      <th className="text-left px-4 py-3 font-semibold">Subject</th>
                      <th className="text-left px-4 py-3 font-semibold">Date &amp; Time</th>
                      <th className="text-left px-4 py-3 font-semibold">Room &amp; Invigilator</th>
                      <th className="text-center px-4 py-3 font-semibold">Marks (Full/Pass)</th>
                      <th className="text-center px-4 py-3 font-semibold">Status</th>
                      <th className="text-right px-4 py-3 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
                    {sectionFilteredExams.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="text-center py-6 text-gray-400 text-xs">
                          No exams scheduled for {clsObj.name} ({activeSecTab === 'all' ? 'Any Section' : `Section ${activeSecTab}`}).
                        </td>
                      </tr>
                    ) : (
                      sectionFilteredExams.map(ex => {
                        const isConfirming = confirmDeleteId === ex.id;
                        return (
                          <tr key={ex.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                            <td data-label="Exam" className="px-4 py-3">
                              <p className="font-bold text-gray-800 dark:text-slate-100">{ex.examName}</p>
                              <p className="text-[10px] font-mono text-gray-400">{ex.id}</p>
                            </td>
                            <td data-label="Section" className="px-4 py-3">
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300">
                                {ex.section === 'All' ? 'All Sections' : `Section ${ex.section}`}
                              </span>
                            </td>
                            <td data-label="Subject" className="px-4 py-3 font-bold text-indigo-600 dark:text-indigo-400">
                              {ex.subject}
                            </td>
                            <td data-label="Date & Time" className="px-4 py-3">
                              <p className="font-mono text-xs text-gray-700 dark:text-slate-200">{ex.date}</p>
                              <p className="text-[11px] text-gray-400">{ex.time}</p>
                            </td>
                            <td data-label="Room & Invigilator" className="px-4 py-3">
                              <p className="text-xs font-medium text-gray-700 dark:text-slate-200">{ex.room}</p>
                              <p className="text-[11px] text-gray-400">
                                Invigilator: {ex.invigilator || 'TBD'}
                              </p>
                            </td>
                            <td data-label="Marks" className="px-4 py-3 text-center font-mono text-xs font-bold">
                              {ex.totalMarks} / <span className="text-emerald-600">{ex.passMarks}</span>
                            </td>
                            <td data-label="Status" className="px-4 py-3 text-center">
                              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusBadgeColor(ex.status)}`}>
                                {ex.status}
                              </span>
                            </td>
                            <td data-label="Actions" className="px-4 py-3 text-right">
                              {isConfirming ? (
                                <div className="inline-flex items-center gap-1 bg-red-50 dark:bg-red-950/50 px-2 py-1 rounded-xl border border-red-200 dark:border-red-900">
                                  <span className="text-[10px] font-bold text-red-600">Remove?</span>
                                  <button
                                    onClick={() => handleDeleteExam(ex.id)}
                                    className="p-1.5 bg-red-600 text-white rounded-lg"
                                    title="Confirm delete"
                                  >
                                    <Check size={12} />
                                  </button>
                                  <button
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="p-1.5 bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-slate-200 rounded-lg"
                                    title="Cancel"
                                  >
                                    <X size={12} />
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    onClick={() => setViewingExam(ex)}
                                    className="p-2 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-indigo-600"
                                    aria-label="View Full Exam Details"
                                    title="View Full Exam Details"
                                  >
                                    <Eye size={15} />
                                  </button>
                                  <button
                                    onClick={() => openEditModal(ex)}
                                    className="p-2 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-950/50 text-amber-600"
                                    aria-label="Edit Exam Details"
                                    title="Edit Exam Details"
                                  >
                                    <Edit3 size={15} />
                                  </button>
                                  <button
                                    onClick={() => setConfirmDeleteId(ex.id)}
                                    className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/50 text-red-500"
                                    aria-label="Remove Exam"
                                    title="Remove Exam"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>

      {/* View Full Exam Details Modal */}
      {viewingExam && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setViewingExam(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg shadow-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6 space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-gray-800 dark:text-slate-100">
                  {viewingExam.examName}
                </h2>
                <p className="text-xs text-indigo-600 font-semibold">
                  {viewingExam.className} (Section {viewingExam.section}) &bull; {viewingExam.subject}
                </p>
              </div>
              <button
                onClick={() => setViewingExam(null)}
                className="p-1 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg text-gray-400"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl flex items-center gap-2">
                <Calendar size={15} className="text-indigo-600 shrink-0" />
                <div>
                  <span className="text-gray-400 block text-[10px]">Date</span>
                  <strong className="text-gray-800 dark:text-slate-100">{viewingExam.date}</strong>
                </div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl flex items-center gap-2">
                <Clock size={15} className="text-indigo-600 shrink-0" />
                <div>
                  <span className="text-gray-400 block text-[10px]">Time Slot</span>
                  <strong className="text-gray-800 dark:text-slate-100">{viewingExam.time}</strong>
                </div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl flex items-center gap-2">
                <MapPin size={15} className="text-indigo-600 shrink-0" />
                <div>
                  <span className="text-gray-400 block text-[10px]">Exam Hall / Room</span>
                  <strong className="text-gray-800 dark:text-slate-100">{viewingExam.room}</strong>
                </div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl flex items-center gap-2">
                <UserCheck size={15} className="text-indigo-600 shrink-0" />
                <div>
                  <span className="text-gray-400 block text-[10px]">Invigilator</span>
                  <strong className="text-gray-800 dark:text-slate-100">{viewingExam.invigilator || 'Unassigned'}</strong>
                </div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                <span className="text-gray-400 block text-[10px]">Marks Structure</span>
                <strong className="text-gray-800 dark:text-slate-100">
                  Full: {viewingExam.totalMarks} | Pass: {viewingExam.passMarks}
                </strong>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                <span className="text-gray-400 block text-[10px]">Status</span>
                <span className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[11px] font-bold ${statusBadgeColor(viewingExam.status)}`}>
                  {viewingExam.status}
                </span>
              </div>
            </div>

            <div className="p-3.5 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 rounded-2xl text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-indigo-700 dark:text-indigo-300">
                <BookOpen size={14} />
                <span>Syllabus &amp; Exam Instructions</span>
              </div>
              <p className="text-gray-700 dark:text-slate-300 leading-relaxed">
                {viewingExam.syllabus || 'Standard term syllabus applies.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Exam Details Modal (Protected from outside-click close) */}
      <AppDialog
        open={Boolean(editingExam)}
        onClose={() => setEditingExam(null)}
        titleId="add-edit-exam-title"
        title={isAddMode ? 'Add New Exam Details' : 'Edit Exam Information'}
        subtitle="4 Exams: 1st CT (20/7) • Half-Yearly (100/40) • 2nd CT (20/7) • Annual (100/40)"
        maxWidthClass="max-w-xl"
        allowBackdropClose={false}
        headerClassName="bg-indigo-700 text-white"
      >
        {editingExam && (
          <form onSubmit={handleSaveExam} className="space-y-4 text-xs sm:text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-500 block mb-1">Exam Term *</label>
                <select
                  required
                  value={getExamDefaults(editingExam.examName).routineName}
                  onChange={e => {
                    const nextName = e.target.value;
                    const defs = getExamDefaults(nextName);
                    setEditingExam({
                      ...editingExam,
                      examName: nextName,
                      totalMarks: defs.fullMarks,
                      passMarks: defs.passMarks,
                    });
                  }}
                  className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none font-bold"
                >
                  {SCHOOL_EXAMS.map(ex => (
                    <option key={ex.key} value={ex.routineName}>
                      {ex.routineName} ({ex.fullMarks}, Pass {ex.passMarks})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500 block mb-1">Subject *</label>
                {(() => {
                  const classSubOptions = getSubjectsForClass(subjects, editingExam.className);
                  const allOpts = Array.from(
                    new Set([
                      ...classSubOptions,
                      ...(editingExam.subject ? [String(editingExam.subject)] : []),
                      'All Subjects',
                    ])
                  );
                  return (
                    <select
                      required
                      value={editingExam.subject || ''}
                      onChange={e => setEditingExam({ ...editingExam, subject: e.target.value })}
                      className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none font-semibold"
                    >
                      <option value="">-- Select Subject --</option>
                      {allOpts.map(subName => (
                        <option key={subName} value={subName}>
                          {subName}
                        </option>
                      ))}
                    </select>
                  );
                })()}
              </div>
              <div>
                <label className="text-xs text-gray-500 block mb-1">Class *</label>
                <select
                  value={editingExam.className}
                  onChange={e => {
                    const nextCls = e.target.value;
                    const secs = classes.find(c => c.name === nextCls)?.sections || ['A', 'B'];
                    const nextSubOpts = getSubjectsForClass(subjects, nextCls);
                    setEditingExam({
                      ...editingExam,
                      className: nextCls,
                      section: editingExam.section === 'All' || secs.includes(editingExam.section) ? editingExam.section : 'All',
                      subject:
                        nextSubOpts.includes(editingExam.subject) || editingExam.subject === 'All Subjects'
                          ? editingExam.subject
                          : nextSubOpts[0] || editingExam.subject || '',
                    });
                  }}
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                  >
                    {classes.map(c => (
                      <option key={c.classId} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                {(classes.find(c => c.name === editingExam.className)?.sections || ['A', 'B']).length > 1 && (
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Section</label>
                    <select
                      value={editingExam.section}
                      onChange={e => setEditingExam({ ...editingExam, section: e.target.value })}
                      className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                    >
                      <option value="All">All Sections</option>
                      {(classes.find(c => c.name === editingExam.className)?.sections || ['A', 'B']).map((sec: string) => (
                        <option key={sec} value={sec}>
                          Section {sec}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Exam Date *</label>
                  <input
                    type="date"
                    required
                    value={editingExam.date}
                    onChange={e => setEditingExam({ ...editingExam, date: e.target.value })}
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Time Slot *</label>
                  <input
                    required
                    value={editingExam.time}
                    onChange={e => setEditingExam({ ...editingExam, time: e.target.value })}
                    placeholder="10:00 AM - 01:00 PM"
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Exam Hall / Room</label>
                  <input
                    value={editingExam.room}
                    onChange={e => setEditingExam({ ...editingExam, room: e.target.value })}
                    placeholder="Exam Hall 1 (Room 302)"
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Assigned Invigilator</label>
                  <select
                    value={editingExam.invigilator}
                    onChange={e => setEditingExam({ ...editingExam, invigilator: e.target.value })}
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                  >
                    <option value="">-- Select Teacher --</option>
                    {teachers.map(t => (
                      <option key={t.id} value={t.name}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Total Marks</label>
                  <input
                    type="number"
                    required
                    value={editingExam.totalMarks}
                    onChange={e => setEditingExam({ ...editingExam, totalMarks: e.target.value })}
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Pass Marks</label>
                  <input
                    type="number"
                    required
                    value={editingExam.passMarks}
                    onChange={e => setEditingExam({ ...editingExam, passMarks: e.target.value })}
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs text-gray-500 block mb-1">Status</label>
                  <select
                    value={isAddMode ? 'Upcoming' : editingExam.status}
                    onChange={e => setEditingExam({ ...editingExam, status: e.target.value })}
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                  >
                    <option value="Upcoming">Upcoming</option>
                    {!isAddMode && (
                      <>
                        <option value="Ongoing">Ongoing</option>
                        <option value="Completed">Completed</option>
                        <option value="Published">Published</option>
                      </>
                    )}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs text-gray-500 block mb-1">Syllabus &amp; Exam Instructions</label>
                  <textarea
                    rows={3}
                    value={editingExam.syllabus}
                    onChange={e => setEditingExam({ ...editingExam, syllabus: e.target.value })}
                    placeholder="Chapters covered, required materials, instructions..."
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingExam(null)}
                  className="px-4 py-2 rounded-xl text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-xl font-bold shadow flex items-center gap-1.5"
                >
                  <Save size={15} />
                  <span>{isAddMode ? 'Add Exam' : 'Save Exam Changes'}</span>
                </button>
              </div>
            </form>
        )}
      </AppDialog>
    </div>
  );
}
