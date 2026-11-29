'use client';

import React, { useState } from 'react';
import {
  UserPlus, Users, Briefcase, Search,
  Trash2, Lock, Unlock, X, Check, Eye, EyeOff, Sparkles
} from 'lucide-react';
import { api } from '@/lib/api';

interface UsersTabProps {
  users: any[];
  setUsers: React.Dispatch<React.SetStateAction<any[]>>;
}

type UserCategoryFilter = 'all' | 'Teacher' | 'Staff';

export default function UsersTab({ users, setUsers }: UsersTabProps) {
  const [sectionFilter, setSectionFilter] = useState<UserCategoryFilter>('all');
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});
  const [showModalPassword, setShowModalPassword] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [newUser, setNewUser] = useState({
    userId: '',
    name: '',
    email: '',
    password: 'password123',
    role: 'Teacher' as 'Teacher' | 'Staff' | 'Accountant' | 'Admin',
    department: '',
    status: 'Active',
  });

  const q = search.toLowerCase();
  const matchesSearch = (u: any) =>
    !q ||
    u.name?.toLowerCase().includes(q) ||
    u.email?.toLowerCase().includes(q) ||
    u.userId?.toLowerCase().includes(q) ||
    u.id?.toLowerCase().includes(q) ||
    u.department?.toLowerCase().includes(q);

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

  const generateUserId = (role: string) => {
    const prefix =
      role === 'Admin'
        ? 'ADM'
        : role === 'Accountant'
        ? 'ACC'
        : role === 'Teacher'
        ? 'TCH'
        : 'STF';
    return `${prefix}-${Date.now().toString().slice(-4)}`;
  };

  const handleOpenCreateModal = () => {
    setShowModalPassword(false);
    setNewUser({
      userId: generateUserId('Teacher'),
      name: '',
      email: '',
      password: 'password123',
      role: 'Teacher',
      department: '',
      status: 'Active',
    });
    setShowCreateModal(true);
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
    setNewUser({
      userId: '',
      name: '',
      email: '',
      password: 'password123',
      role: 'Teacher',
      department: '',
      status: 'Active',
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
      <div className={`px-4 sm:px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 ${accentClass}`}>
        <div className="flex items-center gap-2.5 min-w-0">
          {icon}
          <div className="min-w-0">
            <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">
              {title}
            </h3>
            <p className="text-[11px] text-gray-500 dark:text-slate-400">{subtitle}</p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/80 dark:bg-slate-800 text-gray-700 dark:text-slate-200 shadow-sm shrink-0">
          {rows.length} {rows.length === 1 ? 'User' : 'Users'}
        </span>
      </div>

      <div tabIndex={0} role="region" aria-label={title} className="responsive-table-wrap">
        <table className="responsive-stack-table w-full text-xs sm:text-sm min-w-[780px]">
          <thead>
            <tr className="bg-gray-50 dark:bg-slate-800/70 text-gray-500 border-b border-gray-100 dark:border-slate-800">
              <th className="text-left px-4 py-3 font-semibold">User</th>
              <th className="text-left px-4 py-3 font-semibold">User ID</th>
              <th className="text-left px-4 py-3 font-semibold">Email</th>
              <th className="text-left px-4 py-3 font-semibold">Password</th>
              <th className="text-left px-4 py-3 font-semibold">Department</th>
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
                    <td data-label="User" className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                          {u.avatar || u.name?.slice(0, 2).toUpperCase()}
                        </div>
                        <span className="font-bold text-gray-800 dark:text-slate-100">{u.name}</span>
                      </div>
                    </td>
                    <td data-label="User ID" className="px-4 py-3">
                      <span className="font-mono text-xs font-bold px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400">
                        {u.userId || u.id}
                      </span>
                    </td>
                    <td data-label="Email" className="px-4 py-3 text-gray-600 dark:text-slate-300 font-mono text-xs break-all">
                      {u.email}
                    </td>
                    <td data-label="Password" className="px-4 py-3">
                      <div className="inline-flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1">
                        <span className="font-mono text-xs text-gray-700 dark:text-slate-200 min-w-[74px]">
                          {rawPass ? (isRevealed ? rawPass : '••••••••') : 'N/A'}
                        </span>
                        {rawPass && (
                          <button
                            type="button"
                            onClick={() => toggleRowPassword(uid)}
                            className="p-1 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
                            aria-label={isRevealed ? 'Hide Password' : 'Show Password'}
                            title={isRevealed ? 'Hide Password' : 'Show Password'}
                          >
                            {isRevealed ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                        )}
                      </div>
                    </td>
                    <td data-label="Department" className="px-4 py-3 text-gray-500 dark:text-slate-400 text-xs">
                      {u.department || '-'}
                    </td>
                    <td data-label="Role" className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${roleBadgeColor(u.role)}`}>
                        {u.role}
                      </span>
                    </td>
                    <td data-label="Status" className="px-4 py-3">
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
                    <td data-label="Actions" className="px-4 py-3 text-right">
                      {isConfirming ? (
                        <div className="inline-flex items-center gap-1 bg-red-50 dark:bg-red-950/50 px-2 py-1 rounded-xl border border-red-200 dark:border-red-900">
                          <span className="text-[10px] font-bold text-red-600">Delete?</span>
                          <button
                            onClick={() => handleDeleteUser(u)}
                            className="p-1.5 bg-red-600 text-white rounded-lg"
                            aria-label="Confirm delete user"
                          >
                            <Check size={12} />
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="p-1.5 bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-slate-200 rounded-lg"
                            aria-label="Cancel delete user"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => handleToggleStatus(u)}
                            className="p-2 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-950/50 text-amber-600"
                            aria-label={u.status === 'Active' ? 'Suspend User' : 'Activate User'}
                            title={u.status === 'Active' ? 'Suspend User' : 'Activate User'}
                          >
                            {u.status === 'Active' ? <Lock size={14} /> : <Unlock size={14} />}
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(uid)}
                            className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/50 text-red-500"
                            aria-label="Delete User"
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
        <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-bold flex items-center justify-between gap-2">
          <span>{actionError}</span>
          <button onClick={() => setActionError(null)} className="text-red-500 hover:text-red-700 p-1" aria-label="Dismiss error"><X size={14} /></button>
        </div>
      )}

      {/* Header & Section Switcher */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2">
          <div className="flex flex-wrap items-center bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl p-1 text-xs font-bold gap-1">
            {(
              [
                { key: 'all', label: `All Accounts (${teacherUsers.length + staffUsers.length})` },
                { key: 'Teacher', label: `Teachers (${teacherUsers.length})` },
                { key: 'Staff', label: `Staff (${staffUsers.length})` },
              ] as const
            ).map(tabItem => (
              <button
                key={tabItem.key}
                onClick={() => setSectionFilter(tabItem.key)}
                className={`px-3 py-2 rounded-lg transition ${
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
              className="pl-9 pr-4 py-2.5 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl text-xs sm:text-sm w-full sm:w-60 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <button
          onClick={handleOpenCreateModal}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow transition"
        >
          <UserPlus size={16} />
          <span>Create User</span>
        </button>
      </div>

      {/* Separated User Sections */}
      <div className="space-y-6">
        {(sectionFilter === 'all' || sectionFilter === 'Teacher') &&
          renderSectionCard(
            'Teachers Section',
            'Academic faculty & class teacher portal accounts',
            <Users size={20} className="text-blue-600 shrink-0" />,
            'bg-blue-50/70 dark:bg-blue-950/30',
            teacherUsers
          )}

        {(sectionFilter === 'all' || sectionFilter === 'Staff') &&
          renderSectionCard(
            'Staff & Administration Section',
            'Administrative officers, accountants, librarians & support staff',
            <Briefcase size={20} className="text-teal-600 shrink-0" />,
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
            className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg max-h-[90dvh] overflow-y-auto shadow-2xl border border-gray-100 dark:border-slate-800 p-5 sm:p-6"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4 border-b border-gray-100 dark:border-slate-800 pb-3">
              <h2 className="text-base sm:text-lg font-bold text-gray-800 dark:text-slate-100">
                Create New System User
              </h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg text-gray-400"
                aria-label="Close modal"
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
                    const role = e.target.value as 'Teacher' | 'Staff' | 'Accountant' | 'Admin';
                    setNewUser({
                      ...newUser,
                      role,
                      userId: generateUserId(role),
                    });
                  }}
                  className="w-full min-h-[44px] border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                >
                  <option value="Teacher">Teacher</option>
                  <option value="Staff">Staff (Office / Support)</option>
                  <option value="Accountant">Staff (Accountant)</option>
                  <option value="Admin">Staff (Administrator)</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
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
                  placeholder="e.g. TCH-2026-002"
                  className="w-full min-h-[44px] border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 font-mono outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-gray-500 block mb-1">Full Name *</label>
                <input
                  required
                  value={newUser.name}
                  onChange={e => setNewUser({ ...newUser, name: e.target.value })}
                  placeholder="Enter full name"
                  className="w-full min-h-[44px] border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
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
                  className="w-full min-h-[44px] border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-gray-500 block mb-1">Department / Subject</label>
                <input
                  value={newUser.department}
                  onChange={e => setNewUser({ ...newUser, department: e.target.value })}
                  placeholder="e.g. Mathematics Dept or Finance & Accounts"
                  className="w-full min-h-[44px] border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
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
                    className="w-full min-h-[44px] border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl pl-3 pr-10 py-2 font-mono outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowModalPassword(prev => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-indigo-600 transition"
                    aria-label={showModalPassword ? 'Hide Password' : 'Show Password'}
                    title={showModalPassword ? 'Hide Password' : 'Show Password'}
                  >
                    {showModalPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl font-bold shadow transition"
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
