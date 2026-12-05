'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Edit3,
  Plus,
  Save,
  School,
  Trash2,
  UserCheck,
  UserMinus,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import AppDialog from '@/components/shared/AppDialog';

interface ClassesTabProps {
  classes: any[];
  setClasses: React.Dispatch<React.SetStateAction<any[]>>;
  teachers: any[];
  students?: any[];
}

function sortClassList(list: any[]): any[] {
  return [...list].sort((a, b) => {
    const numA = /^\d+$/.test(String(a?.classId || '')) ? Number(a.classId) : null;
    const numB = /^\d+$/.test(String(b?.classId || '')) ? Number(b.classId) : null;
    if (numA !== null && numB !== null) return numA - numB;
    const ordA = Number.isFinite(Number(a?.order)) ? Number(a.order) : numA !== null ? numA * 10 : 1000;
    const ordB = Number.isFinite(Number(b?.order)) ? Number(b.order) : numB !== null ? numB * 10 : 1000;
    if (ordA !== ordB) return ordA - ordB;
    return String(a?.name || a?.classId || '').localeCompare(String(b?.name || b?.classId || ''));
  });
}

function deriveClassIdFromName(name: string): string {
  const trimmed = name.trim();
  const match = trimmed.match(/^class\s+(\d+)$/i);
  if (match) return match[1];
  return trimmed.replace(/\s+/g, '-');
}

export default function ClassesTab({ classes, setClasses, teachers, students = [] }: ClassesTabProps) {
  const [modalMode, setModalMode] = useState<'add' | 'edit' | null>(null);
  const [editingClass, setEditingClass] = useState<any | null>(null);
  const [newSectionInput, setNewSectionInput] = useState('');
  const [classError, setClassError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDeleteClassId, setConfirmDeleteClassId] = useState<string | null>(null);

  const getActualClassStudentCount = (classId: string | number) =>
    students.filter(s => String(s.class) === String(classId)).length;

  const openAddModal = () => {
    setModalError(null);
    setClassError(null);
    setEditingClass({
      classId: '',
      name: '',
      room: '',
      sections: ['A'],
      classTeacher: '',
      sectionTeachers: {},
      totalStudents: 0,
    });
    setNewSectionInput('');
    setModalMode('add');
  };

  const openEditModal = (cls: any) => {
    setModalError(null);
    setClassError(null);
    setEditingClass({
      ...cls,
      totalStudents: getActualClassStudentCount(cls.classId),
      sections: [...(cls.sections || [])],
      sectionTeachers: { ...(cls.sectionTeachers || {}) },
    });
    setNewSectionInput('');
    setModalMode('edit');
  };

  const closeModal = () => {
    setModalMode(null);
    setEditingClass(null);
    setModalError(null);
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
      sections: [...editingClass.sections, sec],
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
      sectionTeachers: updatedSectionTeachers,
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
        [sec]: teacherName,
      },
    });
  };

  const handleRemoveSectionTeacher = (sec: string) => {
    if (!editingClass) return;
    const updated = { ...(editingClass.sectionTeachers || {}) };
    delete updated[sec];
    setEditingClass({
      ...editingClass,
      sectionTeachers: updated,
    });
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClass || isSaving) return;
    setModalError(null);

    const cleanName = String(editingClass.name || '').trim();
    if (!cleanName) {
      setModalError('Class Name is required.');
      return;
    }

    const finalSections =
      Array.isArray(editingClass.sections) && editingClass.sections.length > 0
        ? editingClass.sections
        : ['A'];

    if (modalMode === 'add') {
      const cleanId = String(editingClass.classId || deriveClassIdFromName(cleanName)).trim();
      if (!cleanId) {
        setModalError('Valid Class ID is required.');
        return;
      }

      const duplicate = classes.find(
        c =>
          String(c.classId).toLowerCase() === cleanId.toLowerCase() ||
          String(c.name || '').trim().toLowerCase() === cleanName.toLowerCase()
      );
      if (duplicate) {
        setModalError(`"${duplicate.name}" (${duplicate.classId}) already exists.`);
        return;
      }

      const payload = {
        ...editingClass,
        classId: cleanId,
        name: cleanName,
        sections: finalSections,
        room: String(editingClass.room || '').trim() || 'Room TBD',
        totalStudents: 0,
      };

      setIsSaving(true);
      const res = await api.createClassSecure(payload);
      setIsSaving(false);

      if (!res.ok && !res.networkError) {
        setModalError(res.message || 'Failed to add class to database.');
        return;
      }

      const createdClass = res.ok && res.data ? res.data : payload;
      const updated = sortClassList([...classes, createdClass]);
      setClasses(updated);
      if (typeof window !== 'undefined') {
        localStorage.setItem('bornomala_classes', JSON.stringify(updated));
      }
      closeModal();
      return;
    }

    // Edit existing class
    const updatePayload = {
      ...editingClass,
      name: cleanName,
      sections: finalSections,
    };

    setIsSaving(true);
    const res = await api.updateClassSecure(editingClass.classId, updatePayload);
    setIsSaving(false);

    if (!res.ok && !res.networkError) {
      setModalError(res.message || 'Failed to save class updates to database.');
      return;
    }
    const savedClass = res.ok && res.data ? res.data : updatePayload;
    const updated = sortClassList(
      classes.map(c => (String(c.classId) === String(editingClass.classId) ? savedClass : c))
    );
    setClasses(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_classes', JSON.stringify(updated));
    }
    closeModal();
  };

  const handleDeleteClass = async (classId: string) => {
    setClassError(null);
    const studentCount = getActualClassStudentCount(classId);
    if (studentCount > 0) {
      setClassError(`Cannot delete this class while ${studentCount} enrolled student(s) remain in it.`);
      setConfirmDeleteClassId(null);
      return;
    }

    const res = await api.deleteClassSecure(classId);
    if (!res.ok && !res.networkError) {
      setClassError(res.message || 'Failed to delete class from database.');
      setConfirmDeleteClassId(null);
      return;
    }

    const updated = classes.filter(c => String(c.classId) !== String(classId));
    setClasses(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_classes', JSON.stringify(updated));
    }
    setConfirmDeleteClassId(null);
  };

  return (
    <div className="space-y-4">
      {classError && (
        <div
          role="alert"
          className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2">
            <AlertCircle size={15} />
            {classError}
          </span>
          <button type="button" onClick={() => setClassError(null)} className="text-rose-500 hover:text-rose-700">
            <X size={14} />
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 px-5 py-3.5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-gray-700 dark:text-slate-200">
            <School size={17} className="text-indigo-600" />
            <span>Manage Classes, Sections &amp; Assigned Class Teachers ({classes.length} Classes)</span>
          </div>
          <p className="text-[11px] text-gray-400 mt-0.5">
            Add new classes (e.g. Play, Nursery, KG, Class 11) or edit sections and teachers
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 shadow transition shrink-0"
        >
          <Plus size={16} />
          <span>Add New Class</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {classes.map((c: any) => {
          const isConfirmingDel = confirmDeleteClassId === String(c.classId);
          return (
            <div
              key={c.classId}
              className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-gray-100 dark:border-slate-800 shadow-sm space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-bold text-lg text-indigo-700 dark:text-indigo-400 truncate">
                      {c.name}
                    </h3>
                    <span className="text-[10px] font-mono text-gray-400">ID: {c.classId}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {c.room && (
                      <span className="text-xs text-gray-500 bg-gray-100 dark:bg-slate-800 px-2 py-0.5 rounded-lg">
                        {c.room}
                      </span>
                    )}
                    <button
                      type="button"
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
                    <strong className="text-indigo-700 dark:text-indigo-300">
                      {getActualClassStudentCount(c.classId)}
                    </strong>
                    <span className="text-[10px] text-gray-400 ml-1">(auto)</span>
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

              {isConfirmingDel ? (
                <div className="mt-2 flex items-center justify-between gap-2 bg-rose-50 dark:bg-rose-950/40 px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-800 text-[11px]">
                  <span className="font-bold text-rose-700 dark:text-rose-300">Delete {c.name}?</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleDeleteClass(String(c.classId))}
                      className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold inline-flex items-center gap-0.5"
                    >
                      <Check size={12} /> Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteClassId(null)}
                      className="px-2 py-1 bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-slate-200 rounded-lg font-bold"
                    >
                      No
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(c)}
                    className="flex-1 py-2 rounded-xl border border-indigo-200 dark:border-indigo-900/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                  >
                    <Edit3 size={13} />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteClassId(String(c.classId))}
                    aria-label={`Delete ${c.name}`}
                    title="Delete Class"
                    className="p-2 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add / Edit Class, Sections & Class Teacher Modal */}
      <AppDialog
        open={Boolean(modalMode && editingClass)}
        onClose={closeModal}
        titleId="edit-class-dialog-title"
        title={
          modalMode === 'add'
            ? 'Add New Class & Sections'
            : editingClass
            ? `Edit ${editingClass.name} — Sections & Teachers`
            : 'Edit Class'
        }
        subtitle={
          modalMode === 'add'
            ? 'Configure class name, sections (at least one recommended, e.g. A), and teachers'
            : undefined
        }
        maxWidthClass="max-w-xl"
        allowBackdropClose={false}
        headerClassName="bg-indigo-700 text-white"
      >
        {editingClass && (
          <form onSubmit={handleSaveClass} className="space-y-5 text-xs sm:text-sm">
            {modalError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold"
              >
                {modalError}
              </div>
            )}

            {/* Basic Class Info */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs text-gray-500 block mb-1">Class Name *</label>
                <input
                  required
                  value={editingClass.name}
                  onChange={e => {
                    const nextName = e.target.value;
                    setEditingClass((prev: any) => ({
                      ...prev,
                      name: nextName,
                      ...(modalMode === 'add' ? { classId: deriveClassIdFromName(nextName) } : {}),
                    }));
                  }}
                  placeholder="e.g. Play / Nursery / Class 11"
                  className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                />
              </div>

              {modalMode === 'add' ? (
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Class ID / Code *</label>
                  <input
                    required
                    value={editingClass.classId}
                    onChange={e => setEditingClass({ ...editingClass, classId: e.target.value })}
                    placeholder="e.g. Play or 11"
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 font-mono outline-none"
                  />
                </div>
              ) : (
                <div>
                  <label className="text-xs text-gray-500 block mb-1">
                    Total Students <span className="text-[10px] text-indigo-600 font-bold">(Auto)</span>
                  </label>
                  <input
                    type="number"
                    readOnly
                    value={getActualClassStudentCount(editingClass.classId)}
                    className="w-full border border-indigo-200 dark:border-slate-700 bg-indigo-50/70 dark:bg-slate-800/80 text-indigo-700 dark:text-indigo-300 font-bold rounded-xl px-3 py-2 outline-none cursor-not-allowed"
                  />
                </div>
              )}

              <div>
                <label className="text-xs text-gray-500 block mb-1">Room No.</label>
                <input
                  value={editingClass.room}
                  onChange={e => setEditingClass({ ...editingClass, room: e.target.value })}
                  placeholder="e.g. Room 105"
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
                  placeholder="New section name (e.g. A, B, C, Science)"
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
                  <p className="text-xs text-amber-600 dark:text-amber-400 italic py-2 text-center">
                    No sections added. At least Section A will be saved automatically unless you add one.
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
                onClick={closeModal}
                className="px-4 py-2 rounded-xl text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white px-5 py-2 rounded-xl font-bold shadow flex items-center gap-1.5"
              >
                <Save size={15} />
                <span>{isSaving ? 'Saving...' : modalMode === 'add' ? 'Create Class' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        )}
      </AppDialog>
    </div>
  );
}
