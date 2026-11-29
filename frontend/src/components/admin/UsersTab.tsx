'use client';

import React, { useState, useMemo } from 'react';
import {
  UserPlus, GraduationCap, Users, Briefcase, Search,
  Trash2, Lock, Unlock, X, Check, Eye, EyeOff, KeyRound, Sparkles
} from 'lucide-react';
import { api, INITIAL_CLASSES } from '@/lib/api';

interface UsersTabProps {
  users: any[];
  setUsers: React.Dispatch<React.SetStateAction<any[]>>;
  students?: any[];
  classes?: any[];
}

type UserCategoryFilter = 'all' | 'Student' | 'Teacher' | 'Staff';

export default function UsersTab({
  users,
  setUsers,
  students = [],
  classes = INITIAL_CLASSES,
}: UsersTabProps) {
  const [sectionFilter, setSectionFilter] = useState<UserCategoryFilter>('all');
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});
  const [showModalPassword, setShowModalPassword] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Student linking selectors inside Create User modal
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');

  const [newUser, setNewUser] = useState({
    userId: '',
    name: '',
    email: '',
    password: 'password123',
    role: 'Student' as 'Student' | 'Teacher' | 'Staff' | 'Accountant' | 'Admin',
    department: '',
    status: 'Active',
    studentId: '',
  });

  // Find all students who do NOT have a Student user account yet
  const unlinkedStudents = useMemo(() => {
    return students.filter(s => {
      const hasAccount = users.some(
        u =>
          u.role === 'Student' &&
          ((u.studentId && u.studentId === s.id) ||
            (u.userId && s.id && u.userId.toLowerCase().includes(s.id.replace('BIS-', '').toLowerCase())) ||
            (u.email && s.email && u.email.toLowerCase() === s.email.toLowerCase()) ||
            (u.name && s.name && u.name.trim().toLowerCase() === s.name.trim().toLowerCase()))
      );
      return !hasAccount;
    });
  }, [students, users]);

  // Available sections for the chosen class in modal
  const classSections = useMemo(() => {
    if (!selectedClass) return ['A', 'B'];
    const cls = classes.find((c: any) => String(c.classId) === String(selectedClass));
    return cls?.sections?.length ? cls.sections : ['A', 'B'];
  }, [classes, selectedClass]);

  // Filtered unlinked students by selectedClass & selectedSection
  const filteredUnlinkedStudents = useMemo(() => {
    return unlinkedStudents.filter(s => {
      const matchClass = !selectedClass || String(s.class) === String(selectedClass);
      const matchSec = selectedSection === 'all' || !selectedSection || s.section === selectedSection;
      return matchClass && matchSec;
    });
  }, [unlinkedStudents, selectedClass, selectedSection]);

  const q = search.toLowerCase();
  const matchesSearch = (u: any) =>
    !q ||
    u.name?.toLowerCase().includes(q) ||
    u.email?.toLowerCase().includes(q) ||
    u.userId?.toLowerCase().includes(q) ||
    u.id?.toLowerCase().includes(q) ||
    u.department?.toLowerCase().includes(q);

  const studentUsers = users.filter(u => u.role === 'Student' && matchesSearch(u));
  const teacherUsers = users.filter(u => u.role === 'Teacher' && matchesSearch(u));
  const staffUsers = users.filter(
    u => (u.role === 'Staff' || u.role === 'Admin' || u.role === 'Accountant') && matchesSearch(u)
  );

  const saveUsers = (updated: any[]) => {
    setUsers(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_users', JSON.stringify(updated));
    }
  };

  const toggleRowPassword = (uid: string) => {
    setRevealedPasswords(prev => ({ ...prev, [uid]: !prev[uid] }));
  };

  const generateUserId = (role: string, linkedStudent?: any) => {
    if (linkedStudent) {
      return `STD-${linkedStudent.id.replace('BIS-', '')}`;
    }
    const prefix =
      role === 'Admin'
        ? 'ADM'
        : role === 'Accountant'
        ? 'ACC'
        : role === 'Teacher'
        ? 'TCH'
        : role === 'Staff'
        ? 'STF'
        : 'STD';
    return `${prefix}-${Date.now().toString().slice(-4)}`;
  };

  const handleOpenCreateModal = () => {
    const firstUnlinked = unlinkedStudents[0];
    setSelectedClass(firstUnlinked ? String(firstUnlinked.class) : String(classes[0]?.classId || '10'));
    setSelectedSection(firstUnlinked ? firstUnlinked.section : 'all');
    setSelectedStudentId('');
    setShowModalPassword(false);
    setNewUser({
      userId: generateUserId('Student'),
      name: '',
      email: '',
      password: 'password123',
      role: 'Student',
      department: '',
      status: 'Active',
      studentId: '',
    });
    setShowCreateModal(true);
  };

  const handleSelectUnlinkedStudent = (stuId: string) => {
    setSelectedStudentId(stuId);
    const stu = unlinkedStudents.find(s => s.id === stuId);
    if (!stu) return;
    setSelectedClass(String(stu.class));
    setSelectedSection(stu.section || 'A');
    const generatedEmail =
      stu.email ||
      `${stu.name.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@student.bornomala.edu.bd`;
    setNewUser(prev => ({
      ...prev,
      name: stu.name,
      email: generatedEmail,
      department: `Class ${stu.class} - ${stu.section}`,
      userId: generateUserId('Student', stu),
      studentId: stu.id,
    }));
  };

  const handleToggleStatus = async (u: any) => {
    setActionError(null);
    const nextStatus = u.status === 'Active' ? 'Suspended' : 'Active';
    const targetKey = u._id || u.id || u.userId || u.email;
    const res = await api.updateUserStatusSecure(targetKey, nextStatus);
    if (!res.ok && !res.networkError) {
      setActionError(res.message || 'Failed to update user status in MongoDB.');
      return;
    }
    const uid = u._id || u.id || u.userId || u.email;
    const updated = users.map(item =>
      (item._id || item.id || item.userId || item.email) === uid
        ? (res.ok && res.data ? res.data : { ...item, status: nextStatus })
        : item
    );
    saveUsers(updated);
  };

  const handleDeleteUser = async (u: any) => {
    setActionError(null);
    const targetKey = u._id || u.id || u.userId || u.email;
    const res = await api.deleteUserSecure(targetKey);
    if (!res.ok && !res.networkError) {
      setActionError(res.message || 'Failed to delete user from MongoDB.');
      setConfirmDeleteId(null);
      return;
    }
    const uid = u._id || u.id || u.userId || u.email;
    const updated = users.filter(item => (item._id || item.id || item.userId || item.email) !== uid);
    saveUsers(updated);
    setConfirmDeleteId(null);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    const id = `U-${Date.now().toString().slice(-5)}`;
    const userId = newUser.userId.trim() || generateUserId(newUser.role);
    const avatar = newUser.name
      .replace(/^(Mr\.|Ms\.|Md\.|Dr\.)\s*/i, '')
      .slice(0, 2)
      .toUpperCase();
    const payload = {
      id,
      userId,
      name: newUser.name.trim(),
      email: newUser.email.trim().toLowerCase(),
      password: newUser.password,
      visiblePassword: newUser.password,
      role: newUser.role,
      department: newUser.department.trim() || newUser.role,
      status: newUser.status,
      studentId: newUser.role === 'Student' ? newUser.studentId || selectedStudentId || undefined : undefined,
      avatar,
    };
    const res = await api.createUserSecure(payload);
    if (!res.ok && !res.networkError) {
      setActionError(res.message || 'Failed to create user in MongoDB.');
      return;
    }
    const created = res.ok && res.data ? res.data : payload;
    const updated = [created, ...users];
    saveUsers(updated);
    setSelectedStudentId('');
    setNewUser({
      userId: '',
      name: '',
      email: '',
      password: 'password123',
      role: 'Student',
      department: '',
      status: 'Active',
      studentId: '',
    });
    setShowCreateModal(false);
  };

  const roleBadgeColor = (r: string) => {
    if (r === 'Admin') return 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300';
    if (r === 'Accountant') return 'bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300';
    if (r === 'Staff') return 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300';
    if (r === 'Teacher') return 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300';
    return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300';
  };

  const renderSectionCard = (
    title: string,
    subtitle: string,
    icon: React.ReactNode,
    accentClass: string,
    rows: any[]
  ) => (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden">
      <div className={`px-5 sm:px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between ${accentClass}`}>
        <div className="flex items-center gap-2.5">
          {icon}
          <div>
            <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">
              {title}
            </h3>
            <p className="text-[11px] text-gray-500 dark:text-slate-400">{subtitle}</p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/80 dark:bg-slate-800 text-gray-700 dark:text-slate-200 shadow-sm">
          {rows.length} {rows.length === 1 ? 'User' : 'Users'}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs sm:text-sm min-w-[780px]">
          <thead>
            <tr className="bg-gray-50 dark:bg-slate-800/70 text-gray-500 border-b border-gray-100 dark:border-slate-800">
              <th className="text-left px-4 py-3 font-semibold">User</th>
              <th className="text-left px-4 py-3 font-semibold">User ID</th>
              <th className="text-left px-4 py-3 font-semibold">Email</th>
              <th className="text-left px-4 py-3 font-semibold">Password</th>
              <th className="text-left px-4 py-3 font-semibold">Class / Department</th>
              <th className="text-left px-4 py-3 font-semibold">Role</th>
              <th className="text-left px-4 py-3 font-semibold">Status</th>
              <th className="text-right px-4 py-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-6 text-gray-400 text-xs">
                  No accounts in this section.
                </td>
              </tr>
            ) : (
              rows.map((u, idx) => {
                const uid = u.id || u._id || u.email || String(idx);
                const isConfirming = confirmDeleteId === uid;
                const isRevealed = !!revealedPasswords[uid];
                const rawPass = u.visiblePassword || u.password || '';

                return (
                  <tr key={uid} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                          {u.avatar || u.name?.slice(0, 2).toUpperCase()}
                        </div>
                        <span className="font-bold text-gray-800 dark:text-slate-100">{u.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs font-bold px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400">
                        {u.userId || u.id}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-slate-300 font-mono text-xs">
                      {u.email}
                    </td>
                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1">
                        <span className="font-mono text-xs text-gray-700 dark:text-slate-200 min-w-[74px]">
                          {rawPass ? (isRevealed ? rawPass : '••••••••') : 'N/A'}
                        </span>
                        {rawPass && (
                          <button
                            type="button"
                            onClick={() => toggleRowPassword(uid)}
                            className="p-0.5 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
                            title={isRevealed ? 'Hide Password' : 'Show Password'}
                          >
                            {isRevealed ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-500 dark:text-slate-400 text-xs">
                      {u.department || '-'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${roleBadgeColor(u.role)}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          u.status === 'Active'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {u.status || 'Active'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isConfirming ? (
                        <div className="inline-flex items-center gap-1 bg-red-50 dark:bg-red-950/50 px-2 py-1 rounded-xl border border-red-200 dark:border-red-900">
                          <span className="text-[10px] font-bold text-red-600">Delete?</span>
                          <button
                            onClick={() => handleDeleteUser(u)}
                            className="p-1 bg-red-600 text-white rounded-lg"
                          >
                            <Check size={12} />
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="p-1 bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-slate-200 rounded-lg"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => handleToggleStatus(u)}
                            className="p-1.5 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-950/50 text-amber-600"
                            title={u.status === 'Active' ? 'Suspend User' : 'Activate User'}
                          >
                            {u.status === 'Active' ? <Lock size={14} /> : <Unlock size={14} />}
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(uid)}
                            className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/50 text-red-500"
                            title="Delete User"
                          >
                            <Trash2 size={14} />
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

  return (
    <div className="space-y-6">
      {actionError && (
        <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-bold flex items-center justify-between">
          <span>{actionError}</span>
          <button onClick={() => setActionError(null)} className="text-red-500 hover:text-red-700"><X size={14} /></button>
        </div>
      )}
      {/* Unlinked Students Notice Banner */}
      {unlinkedStudents.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-amber-500 text-white shrink-0">
              <KeyRound size={18} />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-200">
                {unlinkedStudents.length} Student{unlinkedStudents.length > 1 ? 's' : ''} without Login ID &amp; Password
              </h4>
              <p className="text-[11px] text-amber-700 dark:text-amber-300/80 mt-0.5">
                Click &ldquo;Create User&rdquo; and choose Student to assign login credentials from the Class &rarr; Section &rarr; Student selector.
              </p>
            </div>
          </div>
          <button
            onClick={handleOpenCreateModal}
            className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold whitespace-nowrap shadow-sm transition"
          >
            Create Student ID
          </button>
        </div>
      )}

      {/* Header & Section Switcher */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl p-1 text-xs font-bold gap-1">
            {(
              [
                { key: 'all', label: `All Sections (${studentUsers.length + teacherUsers.length + staffUsers.length})` },
                { key: 'Student', label: `Students (${studentUsers.length})` },
                { key: 'Teacher', label: `Teachers (${teacherUsers.length})` },
                { key: 'Staff', label: `Staff (${staffUsers.length})` },
              ] as const
            ).map(tabItem => (
              <button
                key={tabItem.key}
                onClick={() => setSectionFilter(tabItem.key)}
                className={`px-3 py-1.5 rounded-lg transition ${
                  sectionFilter === tabItem.key
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-gray-500 hover:text-gray-800 dark:hover:text-slate-200'
                }`}
              >
                {tabItem.label}
              </button>
            ))}
          </div>

          <div className="relative flex-1 sm:flex-initial">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search name, user ID or email..."
              className="pl-9 pr-4 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl text-xs sm:text-sm w-full sm:w-60 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <button
          onClick={handleOpenCreateModal}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow transition"
        >
          <UserPlus size={16} />
          <span>Create User</span>
        </button>
      </div>

      {/* Separated User Sections */}
      <div className="space-y-6">
        {(sectionFilter === 'all' || sectionFilter === 'Student') &&
          renderSectionCard(
            'Students Section',
            'Enrolled student portal accounts',
            <GraduationCap size={20} className="text-indigo-600" />,
            'bg-indigo-50/70 dark:bg-indigo-950/30',
            studentUsers
          )}

        {(sectionFilter === 'all' || sectionFilter === 'Teacher') &&
          renderSectionCard(
            'Teachers Section',
            'Academic faculty & class teacher portal accounts',
            <Users size={20} className="text-blue-600" />,
            'bg-blue-50/70 dark:bg-blue-950/30',
            teacherUsers
          )}

        {(sectionFilter === 'all' || sectionFilter === 'Staff') &&
          renderSectionCard(
            'Staff & Administration Section',
            'Administrative officers, accountants, librarians & support staff',
            <Briefcase size={20} className="text-teal-600" />,
            'bg-teal-50/70 dark:bg-teal-950/30',
            staffUsers
          )}
      </div>

      {/* Create User Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4 border-b border-gray-100 dark:border-slate-800 pb-3">
              <h2 className="text-base sm:text-lg font-bold text-gray-800 dark:text-slate-100">
                Create New System User
              </h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg text-gray-400"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4 text-xs sm:text-sm">
              <div>
                <label className="text-xs text-gray-500 block mb-1">User Category / Role *</label>
                <select
                  value={newUser.role}
                  onChange={e => {
                    const role = e.target.value as any;
                    setSelectedStudentId('');
                    setNewUser({
                      ...newUser,
                      role,
                      userId: generateUserId(role),
                      studentId: '',
                    });
                  }}
                  className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                >
                  <option value="Student">Student</option>
                  <option value="Teacher">Teacher</option>
                  <option value="Staff">Staff (Office / Support)</option>
                  <option value="Accountant">Staff (Accountant)</option>
                  <option value="Admin">Staff (Administrator)</option>
                </select>
              </div>

              {/* Cascading Unlinked Student Selection Box (when Role is Student) */}
              {newUser.role === 'Student' && (
                <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-800 dark:text-indigo-300 flex items-center gap-1.5">
                      <GraduationCap size={15} />
                      <span>Select Unregistered Student ({unlinkedStudents.length} without ID/Password)</span>
                    </span>
                  </div>

                  {/* Quick chips of students needing accounts */}
                  {unlinkedStudents.length > 0 ? (
                    <>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[11px] font-semibold text-gray-600 dark:text-slate-300 block mb-1">
                            1. Select Class
                          </label>
                          <select
                            value={selectedClass}
                            onChange={e => {
                              const clsId = e.target.value;
                              setSelectedClass(clsId);
                              setSelectedSection('all');
                              setSelectedStudentId('');
                            }}
                            className="w-full border border-indigo-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-2.5 py-2 text-xs outline-none"
                          >
                            <option value="">All Classes ({unlinkedStudents.length})</option>
                            {classes.map((c: any) => {
                              const cnt = unlinkedStudents.filter(
                                s => String(s.class) === String(c.classId)
                              ).length;
                              return (
                                <option key={c.classId} value={String(c.classId)}>
                                  Class {c.classId} ({cnt} pending)
                                </option>
                              );
                            })}
                          </select>
                        </div>

                        <div>
                          <label className="text-[11px] font-semibold text-gray-600 dark:text-slate-300 block mb-1">
                            2. Select Section
                          </label>
                          <select
                            value={selectedSection}
                            onChange={e => {
                              setSelectedSection(e.target.value);
                              setSelectedStudentId('');
                            }}
                            className="w-full border border-indigo-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-2.5 py-2 text-xs outline-none"
                          >
                            <option value="all">All Sections</option>
                            {classSections.map((sec: string) => (
                              <option key={sec} value={sec}>
                                Section {sec}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-gray-600 dark:text-slate-300 block mb-1">
                          3. Choose Student (Students without ID &amp; Password)
                        </label>
                        <select
                          value={selectedStudentId}
                          onChange={e => handleSelectUnlinkedStudent(e.target.value)}
                          className="w-full border border-indigo-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-2.5 py-2 text-xs font-semibold outline-none"
                        >
                          <option value="">
                            -- Choose Student ({filteredUnlinkedStudents.length} available) --
                          </option>
                          {filteredUnlinkedStudents.map(s => (
                            <option key={s.id} value={s.id}>
                              {s.name} — Class {s.class}-{s.section} (Roll {s.roll || 'N/A'} • {s.id})
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Visible quick list of all pending students */}
                      <div className="pt-1">
                        <span className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400 block mb-1">
                          Quick Pick (Pending Students):
                        </span>
                        <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                          {unlinkedStudents.map(s => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => handleSelectUnlinkedStudent(s.id)}
                              className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition ${
                                selectedStudentId === s.id
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : 'bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 border-indigo-200 dark:border-slate-700 hover:border-indigo-400'
                              }`}
                            >
                              {s.name} (Cl {s.class}-{s.section})
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                      All enrolled students already have User ID &amp; Password accounts.
                    </p>
                  )}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-gray-500">User ID *</label>
                  <button
                    type="button"
                    onClick={() =>
                      setNewUser({
                        ...newUser,
                        userId: generateUserId(newUser.role),
                      })
                    }
                    className="text-[11px] font-bold text-indigo-600 hover:underline inline-flex items-center gap-1"
                  >
                    <Sparkles size={11} />
                    Auto Generate ID
                  </button>
                </div>
                <input
                  required
                  value={newUser.userId}
                  onChange={e => setNewUser({ ...newUser, userId: e.target.value })}
                  placeholder="e.g. STD-2026-002"
                  className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 font-mono outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-gray-500 block mb-1">Full Name *</label>
                <input
                  required
                  value={newUser.name}
                  onChange={e => setNewUser({ ...newUser, name: e.target.value })}
                  placeholder="Enter full name"
                  className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-gray-500 block mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={newUser.email}
                  onChange={e => setNewUser({ ...newUser, email: e.target.value })}
                  placeholder="user@bornomala.edu.bd"
                  className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-gray-500 block mb-1">Class / Department</label>
                <input
                  value={newUser.department}
                  onChange={e => setNewUser({ ...newUser, department: e.target.value })}
                  placeholder="e.g. Class 10 - A or Mathematics Dept"
                  className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-gray-500 block mb-1">Initial Password *</label>
                <div className="relative">
                  <input
                    type={showModalPassword ? 'text' : 'password'}
                    required
                    value={newUser.password}
                    onChange={e => setNewUser({ ...newUser, password: e.target.value })}
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl pl-3 pr-10 py-2 font-mono outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowModalPassword(prev => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-indigo-600 transition"
                    title={showModalPassword ? 'Hide Password' : 'Show Password'}
                  >
                    {showModalPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl font-bold shadow transition"
              >
                Create {newUser.role} Account
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
