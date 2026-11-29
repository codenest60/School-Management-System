'use client';

import React, { useState } from 'react';
import { Edit3, Plus, Trash2, X, UserCheck, UserMinus, Save, School } from 'lucide-react';
import { api } from '@/lib/api';

interface ClassesTabProps {
  classes: any[];
  setClasses: React.Dispatch<React.SetStateAction<any[]>>;
  teachers: any[];
}

export default function ClassesTab({ classes, setClasses, teachers }: ClassesTabProps) {
  const [editingClass, setEditingClass] = useState<any | null>(null);
  const [newSectionInput, setNewSectionInput] = useState('');

  const openEditModal = (cls: any) => {
    setEditingClass({
      ...cls,
      sections: [...(cls.sections || [])],
      sectionTeachers: { ...(cls.sectionTeachers || {}) }
    });
    setNewSectionInput('');
  };

  const handleAddSection = () => {
    const sec = newSectionInput.trim().toUpperCase();
    if (!sec || !editingClass) return;
    if (editingClass.sections.includes(sec)) {
      setNewSectionInput('');
      return;
    }
    setEditingClass({
      ...editingClass,
      sections: [...editingClass.sections, sec]
    });
    setNewSectionInput('');
  };

  const handleRemoveSection = (sec: string) => {
    if (!editingClass) return;
    const updatedSectionTeachers = { ...(editingClass.sectionTeachers || {}) };
    delete updatedSectionTeachers[sec];
    setEditingClass({
      ...editingClass,
      sections: editingClass.sections.filter((s: string) => s !== sec),
      sectionTeachers: updatedSectionTeachers
    });
  };

  const handleAssignMainTeacher = (teacherName: string) => {
    if (!editingClass) return;
    setEditingClass({ ...editingClass, classTeacher: teacherName });
  };

  const handleRemoveMainTeacher = () => {
    if (!editingClass) return;
    setEditingClass({ ...editingClass, classTeacher: '' });
  };

  const handleAssignSectionTeacher = (sec: string, teacherName: string) => {
    if (!editingClass) return;
    setEditingClass({
      ...editingClass,
      sectionTeachers: {
        ...(editingClass.sectionTeachers || {}),
        [sec]: teacherName
      }
    });
  };

  const handleRemoveSectionTeacher = (sec: string) => {
    if (!editingClass) return;
    const updated = { ...(editingClass.sectionTeachers || {}) };
    delete updated[sec];
    setEditingClass({
      ...editingClass,
      sectionTeachers: updated
    });
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClass) return;

    const res = await api.updateClassSecure(editingClass.classId, editingClass);
    if (!res.ok && !res.networkError) {
      alert(res.message || 'Failed to save class updates to database.');
      return;
    }
    const savedClass = res.ok && res.data ? res.data : editingClass;
    const updated = classes.map(c =>
      c.classId === editingClass.classId ? savedClass : c
    );
    setClasses(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_classes', JSON.stringify(updated));
    }
    setEditingClass(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white dark:bg-slate-900 px-5 py-3.5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-gray-600 dark:text-slate-300">
          <School size={17} className="text-indigo-600" />
          <span>Manage Classes, Sections &amp; Assigned Class Teachers ({classes.length} Classes)</span>
        </div>
        <span className="text-[11px] text-gray-400">Click Edit on any class to add/remove sections or class teachers</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {classes.map((c: any) => (
          <div
            key={c.classId}
            className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-gray-100 dark:border-slate-800 shadow-sm space-y-3 flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-lg text-indigo-700 dark:text-indigo-400">{c.name}</h3>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-gray-500 bg-gray-100 dark:bg-slate-800 px-2 py-0.5 rounded-lg">
                    {c.room}
                  </span>
                  <button
                    onClick={() => openEditModal(c)}
                    className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900 text-indigo-600 dark:text-indigo-300 transition"
                    title="Edit Class, Sections & Teacher"
                  >
                    <Edit3 size={14} />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-gray-600 dark:text-slate-300">
                <p>
                  Sections:{' '}
                  <strong className="text-gray-800 dark:text-slate-100">
                    {c.sections?.length > 0 ? c.sections.join(', ') : 'None'}
                  </strong>
                </p>
                <p>
                  Total Students:{' '}
                  <strong className="text-gray-800 dark:text-slate-100">{c.totalStudents}</strong>
                </p>
                <p className="flex items-center gap-1 flex-wrap">
                  <span>Class Teacher:</span>
                  {c.classTeacher ? (
                    <strong className="text-emerald-600 dark:text-emerald-400">{c.classTeacher}</strong>
                  ) : (
                    <span className="text-amber-600 dark:text-amber-400 font-semibold">Unassigned</span>
                  )}
                </p>
              </div>

              <div className="pt-2 space-y-1.5 border-t border-gray-100 dark:border-slate-800">
                {c.sections?.length === 0 ? (
                  <span className="text-[11px] text-gray-400 italic">No sections configured</span>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {c.sections?.map((s: string) => {
                      const secTeacher = c.sectionTeachers?.[s];
                      return (
                        <div
                          key={s}
                          className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 rounded-xl text-[11px] font-semibold flex flex-col"
                        >
                          <span>Section {s}</span>
                          {secTeacher && (
                            <span className="text-[10px] font-normal text-gray-500 dark:text-slate-400">
                              {secTeacher}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={() => openEditModal(c)}
              className="w-full mt-2 py-2 rounded-xl border border-indigo-200 dark:border-indigo-900/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-xs font-bold flex items-center justify-center gap-1.5 transition"
            >
              <Edit3 size={13} />
              <span>Edit Class &amp; Sections</span>
            </button>
          </div>
        ))}
      </div>

      {/* Edit Class, Sections & Class Teacher Modal */}
      {editingClass && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setEditingClass(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4 border-b border-gray-100 dark:border-slate-800 pb-3">
              <h2 className="text-base sm:text-lg font-bold text-gray-800 dark:text-slate-100">
                Edit {editingClass.name} — Sections &amp; Teachers
              </h2>
              <button
                onClick={() => setEditingClass(null)}
                className="p-1 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg text-gray-400"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveClass} className="space-y-5 text-xs sm:text-sm">
              {/* Basic Class Info */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Class Name</label>
                  <input
                    required
                    value={editingClass.name}
                    onChange={e => setEditingClass({ ...editingClass, name: e.target.value })}
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Room No.</label>
                  <input
                    value={editingClass.room}
                    onChange={e => setEditingClass({ ...editingClass, room: e.target.value })}
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Total Students</label>
                  <input
                    type="number"
                    value={editingClass.totalStudents}
                    onChange={e =>
                      setEditingClass({ ...editingClass, totalStudents: Number(e.target.value) || 0 })
                    }
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                  />
                </div>
              </div>

              {/* Primary Class Teacher Add / Remove */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-gray-700 dark:text-slate-200 flex items-center gap-1.5">
                    <UserCheck size={14} className="text-emerald-600" />
                    <span>Primary Class Teacher</span>
                  </label>
                  {editingClass.classTeacher && (
                    <button
                      type="button"
                      onClick={handleRemoveMainTeacher}
                      className="text-[11px] font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 px-2 py-1 rounded-lg flex items-center gap-1 transition"
                    >
                      <UserMinus size={12} />
                      <span>Remove Class Teacher</span>
                    </button>
                  )}
                </div>
                <select
                  value={editingClass.classTeacher || ''}
                  onChange={e => handleAssignMainTeacher(e.target.value)}
                  className="w-full border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 outline-none text-xs sm:text-sm"
                >
                  <option value="">-- Unassigned (No Class Teacher) --</option>
                  {teachers.map(t => (
                    <option key={t.id} value={t.name}>
                      {t.name} ({t.designation})
                    </option>
                  ))}
                  {editingClass.classTeacher &&
                    !teachers.some(t => t.name === editingClass.classTeacher) && (
                      <option value={editingClass.classTeacher}>{editingClass.classTeacher}</option>
                    )}
                </select>
              </div>

              {/* Sections Add / Remove & Per-Section Class Teacher */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-3">
                <label className="text-xs font-bold text-gray-700 dark:text-slate-200 block">
                  Sections &amp; Section Class Teachers
                </label>

                {/* Add New Section Bar */}
                <div className="flex gap-2">
                  <input
                    value={newSectionInput}
                    onChange={e => setNewSectionInput(e.target.value)}
                    placeholder="New section name (e.g. C, D, Science)"
                    className="flex-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 text-xs outline-none"
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSection();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleAddSection}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1 shrink-0"
                  >
                    <Plus size={14} />
                    <span>Add Section</span>
                  </button>
                </div>

                {/* Section List with Teacher Assign/Remove + Remove Section */}
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {editingClass.sections.length === 0 ? (
                    <p className="text-xs text-gray-400 italic py-2 text-center">
                      No sections yet. Add a section above.
                    </p>
                  ) : (
                    editingClass.sections.map((sec: string) => {
                      const assignedTeacher = editingClass.sectionTeachers?.[sec] || '';
                      return (
                        <div
                          key={sec}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-gray-200 dark:border-slate-700"
                        >
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="px-2.5 py-1 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-lg text-xs font-bold">
                              Section {sec}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 flex-1">
                            <select
                              value={assignedTeacher}
                              onChange={e => handleAssignSectionTeacher(sec, e.target.value)}
                              className="flex-1 border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-lg px-2.5 py-1.5 text-xs outline-none"
                            >
                              <option value="">-- Assign Section Teacher --</option>
                              {teachers.map(t => (
                                <option key={t.id} value={t.name}>
                                  {t.name}
                                </option>
                              ))}
                              {assignedTeacher && !teachers.some(t => t.name === assignedTeacher) && (
                                <option value={assignedTeacher}>{assignedTeacher}</option>
                              )}
                            </select>

                            {assignedTeacher && (
                              <button
                                type="button"
                                onClick={() => handleRemoveSectionTeacher(sec)}
                                className="p-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-lg"
                                title="Remove section teacher"
                              >
                                <UserMinus size={14} />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleRemoveSection(sec)}
                              className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg"
                              title="Remove section"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingClass(null)}
                  className="px-4 py-2 rounded-xl text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-xl font-bold shadow flex items-center gap-1.5"
                >
                  <Save size={15} />
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
