'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  GraduationCap, Calendar, Award, BookOpen, Clock, Printer,
  CheckCircle, AlertCircle, User, Users, DollarSign, Bell,
  ArrowLeft, Menu, X, Shield, Download, FileText, CheckCircle2,
  Phone, Mail, MapPin, Heart, ChevronRight, Layers, Eye
} from 'lucide-react';
import {
  api, INITIAL_STUDENTS, INITIAL_NOTICES, INITIAL_HOMEWORK,
  INITIAL_INVOICES, INITIAL_PAYMENTS, INITIAL_ROUTINE, INITIAL_TEACHERS
} from '@/lib/api';

type Tab = 'dashboard' | 'profile' | 'classmates' | 'teachers' | 'attendance' | 'results' | 'routine' | 'homework' | 'payments' | 'notices';

const SIDEBAR_ITEMS: { key: Tab; label: string; icon: any }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: Layers },
  { key: 'profile', label: 'My Profile', icon: User },
  { key: 'classmates', label: 'My Classmates', icon: Users },
  { key: 'teachers', label: 'My Teachers', icon: GraduationCap },
  { key: 'attendance', label: 'My Attendance', icon: Calendar },
  { key: 'results', label: 'My Results', icon: Award },
  { key: 'routine', label: 'Class Routine', icon: Clock },
  { key: 'homework', label: 'Homework & Tasks', icon: BookOpen },
  { key: 'payments', label: 'Fees & Invoices', icon: DollarSign },
  { key: 'notices', label: 'Notice Board', icon: Bell },
];

export default function StudentPortalPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Active student & live MongoDB collections
  const [student, setStudent] = useState<any>(INITIAL_STUDENTS[0]);
  const [allStudents, setAllStudents] = useState<any[]>(INITIAL_STUDENTS);
  const [teachersList, setTeachersList] = useState<any[]>(INITIAL_TEACHERS);
  const [invoicesList, setInvoicesList] = useState<any[]>(INITIAL_INVOICES);
  const [paymentsList, setPaymentsList] = useState<any[]>(INITIAL_PAYMENTS);
  const [homeworkList, setHomeworkList] = useState<any[]>(INITIAL_HOMEWORK);
  const [notices, setNotices] = useState<any[]>(INITIAL_NOTICES);
  const [routines, setRoutines] = useState<Record<string, any[]>>(INITIAL_ROUTINE);

  // Modals
  const [showReportCard, setShowReportCard] = useState(false);
  const [showReceipt, setShowReceipt] = useState<any | null>(null);
  const [submitHwModal, setSubmitHwModal] = useState<any | null>(null);
  const [hwSubmissionText, setHwSubmissionText] = useState('');
  const [submittedHwIds, setSubmittedHwIds] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let targetStudentId = 'BIS-2026-001';
    if (typeof window !== 'undefined') {
      const session = localStorage.getItem('bornomala_auth_session');
      if (!session) {
        router.push('/login');
        return;
      }
      try {
        const parsed = JSON.parse(session);
        if (parsed?.studentId) targetStudentId = parsed.studentId;
        const savedRoutines = localStorage.getItem('bornomala_routines');
        if (savedRoutines) setRoutines(JSON.parse(savedRoutines));
      } catch (e) {
        console.error(e);
      }
    }

    const syncStudentData = async () => {
      const [stuRes, allStuRes, tchRes, invRes, payRes, hwRes, ntcRes, rtnRes] = await Promise.all([
        api.getStudentByIdSecure(targetStudentId),
        api.getStudentsSecure(),
        api.getTeachersSecure(),
        api.getInvoicesSecure(),
        api.getPaymentsSecure(),
        api.getHomeworkSecure(),
        api.getNoticesSecure(),
        api.getRoutinesSecure()
      ]);

      if (stuRes.ok && stuRes.data?.id) setStudent(stuRes.data);
      if (allStuRes.ok && Array.isArray(allStuRes.data)) setAllStudents(allStuRes.data);
      if (tchRes.ok && Array.isArray(tchRes.data)) setTeachersList(tchRes.data);
      if (invRes.ok && Array.isArray(invRes.data)) setInvoicesList(invRes.data);
      if (payRes.ok && Array.isArray(payRes.data)) setPaymentsList(payRes.data);
      if (hwRes.ok && Array.isArray(hwRes.data)) setHomeworkList(hwRes.data);
      if (ntcRes.ok && Array.isArray(ntcRes.data)) setNotices(ntcRes.data);
      if (rtnRes.ok && rtnRes.data && typeof rtnRes.data === 'object') {
        setRoutines({ ...INITIAL_ROUTINE, ...rtnRes.data });
      }
    };
    syncStudentData();
  }, [router]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSubmitHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitHwModal) return;
    const res = await api.submitHomeworkSecure(submitHwModal.id, {
      studentId: student.id,
      submissionText: hwSubmissionText
    });
    if (!res.ok && !res.networkError) {
      alert(res.message || 'Failed to submit homework.');
      return;
    }
    setSubmittedHwIds(prev => [...prev, submitHwModal.id]);
    showToast(`Homework "${submitHwModal.title}" submitted to MongoDB!`);
    setSubmitHwModal(null);
    setHwSubmissionText('');
  };

  // Classmates for active student's class & section
  const classmates = allStudents.filter(s => s.class === student.class && s.section === student.section);

  // Teachers teaching student's school
  const myTeachers = teachersList.slice(0, 5);

  // Invoices for this student
  const studentInvoice = invoicesList.find(i => i.studentId === student.id) || invoicesList[0];
  const studentPayments = paymentsList.filter(p => p.studentId === student.id);

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans">
      
      {/* ─── TOAST NOTIFICATION ─────────────────────────────────────── */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-violet-600 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-fade-in">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <span className="text-sm font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* ─── MOBILE BACKDROP OVERLAY ─── */}
      {sidebarOpen && (
        <div 
          onClick={() => setSidebarOpen(false)} 
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-30 md:hidden" 
        />
      )}

      {/* ─── LEFT SIDEBAR ────────────────────────────────────────── */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-white flex flex-col transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 border-r border-slate-800`}>
        {/* Brand */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-500 flex items-center justify-center font-black text-white text-lg shadow-lg">
              🎓
            </div>
            <div>
              <div className="font-bold text-sm tracking-wide">Bornomala Student</div>
              <div className="text-[11px] text-violet-400 font-mono">Academic Portal</div>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="md:hidden text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Student Mini Card */}
        <div className="p-4 mx-3 my-3 bg-slate-800/80 rounded-2xl border border-slate-700/60 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-violet-600 flex items-center justify-center font-black text-white text-sm shadow">
            {student.avatarInitial || 'RA'}
          </div>
          <div className="overflow-hidden">
            <div className="text-xs font-bold truncate">{student.name}</div>
            <div className="text-[10px] text-violet-300 truncate">Class 10-A &bull; Roll {student.roll}</div>
            <div className="text-[9px] text-slate-400 font-mono truncate">{student.id}</div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 space-y-1.5 overflow-y-auto pt-1">
          {SIDEBAR_ITEMS.map(item => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => { setTab(item.key); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? 'bg-violet-600 text-white shadow-md shadow-violet-900/30'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Footer shortcuts */}
        <div className="p-4 border-t border-slate-800 space-y-2">
          <button
            onClick={() => setShowReportCard(true)}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-violet-600 hover:bg-violet-700 rounded-xl text-xs text-white font-bold transition shadow-sm"
          >
            <Award className="w-3.5 h-3.5" />
            <span>Official Report Card</span>
          </button>
          <Link
            href="/"
            className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs text-slate-400 hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Exit to Public Portal</span>
          </Link>
        </div>
      </aside>

      {/* ─── MAIN CONTENT ─────────────────────────────────────────── */}
      <div className="flex-1 md:ml-64 flex flex-col min-w-0">
        
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 md:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <span>Student Academic Dashboard</span>
                <span className="text-xs font-normal text-violet-600 bg-violet-50 dark:bg-violet-950/40 px-2.5 py-0.5 rounded-full border border-violet-200 dark:border-violet-800">
                  Active Student
                </span>
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                Bornomala Ideal School &bull; Dhanmondi, Dhaka &bull; Session 2026
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowReportCard(true)}
              className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition shadow-sm"
            >
              <Award className="w-3.5 h-3.5" />
              <span>Transcript &amp; Result</span>
            </button>
          </div>
        </header>

        {/* Page Content Body */}
        <main className="p-4 md:p-8 space-y-6 flex-1">

          {/* ══════════════════════════════════════════════════════════
              TAB 1: DASHBOARD
              ══════════════════════════════════════════════════════════ */}
          {tab === 'dashboard' && (
            <div className="space-y-6">
              
              {/* Welcome Banner */}
              <div className="bg-gradient-to-r from-violet-900 via-indigo-900 to-slate-900 text-white p-6 md:p-8 rounded-3xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <div className="w-16 h-16 rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center font-black text-2xl text-violet-200 shadow-inner">
                    {student.avatarInitial || 'RA'}
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-violet-300">Welcome back,</span>
                    <h2 className="text-2xl font-bold mt-0.5">{student.name}</h2>
                    <p className="text-xs text-slate-300 mt-1">
                      Class {student.class} (Section {student.section}) &bull; Roll: {student.roll} &bull; ID: {student.id}
                    </p>
                    <p className="text-[11px] text-violet-300 mt-0.5">
                      Class Teacher: {student.classTeacher}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => setShowReportCard(true)}
                    className="px-4 py-2.5 bg-violet-500 hover:bg-violet-600 text-white text-xs font-bold rounded-2xl shadow transition flex items-center gap-2"
                  >
                    <Award className="w-4 h-4" />
                    <span>View Report Card</span>
                  </button>
                  <button
                    onClick={() => setTab('routine')}
                    className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-2xl border border-white/20 transition flex items-center gap-2"
                  >
                    <Clock className="w-4 h-4" />
                    <span>Class Routine</span>
                  </button>
                </div>
              </div>

              {/* KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-center">
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Attendance Rate</span>
                  <div className="text-2xl font-black text-emerald-600 mt-1">
                    {student.attendance}%
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">219 of 227 days present</div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Academic GPA</span>
                  <div className="text-2xl font-black text-violet-600 mt-1">
                    5.00 (A+)
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">Half-Yearly Examination</div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Pending Tasks</span>
                  <div className="text-2xl font-black text-amber-600 mt-1">
                    {homeworkList.length - submittedHwIds.length} Due
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">Homework assignments</div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Tuition Fees</span>
                  <div className="text-2xl font-black text-emerald-600 mt-1">
                    Cleared
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">Paid up to October 2026</div>
                </div>
              </div>

              {/* 2-Column Grid: Today's Schedule & Pending Tasks */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Left 7 cols: Today's Class Timetable */}
                <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-slate-800 dark:text-slate-100">Today's Class Schedule</h3>
                      <p className="text-xs text-slate-400">Class 10 (Section A) &bull; Room 302</p>
                    </div>
                    <button
                      onClick={() => setTab('routine')}
                      className="text-xs font-bold text-violet-600 hover:underline flex items-center gap-1"
                    >
                      <span>Full Routine</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    {[
                      { p: 'Period 1', time: '8:00 - 8:45 AM', sub: 'Bangla 1st Paper', teacher: 'Ms. Rumana Parvin', room: 'Room 302' },
                      { p: 'Period 2', time: '8:45 - 9:30 AM', sub: 'English 1st Paper', teacher: 'Ms. Nazneen Akter', room: 'Room 302' },
                      { p: 'Period 3', time: '9:30 - 10:15 AM', sub: 'Higher Mathematics', teacher: 'Mr. Farhan Hossain', room: 'Room 302' },
                      { p: 'Period 4', time: '10:30 - 11:15 AM', sub: 'Physics Theory', teacher: 'Mr. Shafiqul Alam', room: 'Science Wing 01' },
                      { p: 'Period 5', time: '11:15 - 12:00 PM', sub: 'Chemistry Lab', teacher: 'Mr. Shafiqul Alam', room: 'Lab 2' },
                    ].map((item, idx) => (
                      <div key={idx} className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between">
                        <div>
                          <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                            <span className="font-mono text-violet-600">{item.p}</span>
                            <span>&bull;</span>
                            <span>{item.sub}</span>
                          </div>
                          <div className="text-[11px] text-slate-400">{item.teacher} &bull; {item.room}</div>
                        </div>
                        <span className="text-[11px] font-mono font-semibold text-slate-500 bg-white dark:bg-slate-900 px-2 py-1 rounded-xl border border-slate-200 dark:border-slate-700">
                          {item.time}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right 5 cols: Pending Homework & Notices */}
                <div className="lg:col-span-5 space-y-6">
                  
                  {/* Homework Widget */}
                  <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-xs uppercase tracking-wider text-slate-400">Assigned Tasks</h3>
                      <button onClick={() => setTab('homework')} className="text-xs text-violet-600 font-bold hover:underline">
                        View All
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {homeworkList.slice(0, 2).map((hw, idx) => {
                        const isDone = submittedHwIds.includes(hw.id);
                        return (
                          <div key={idx} className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-bold text-violet-600">{hw.subject}</span>
                              <span className="text-amber-600 font-semibold">Due: {hw.dueDate}</span>
                            </div>
                            <div className="font-bold text-xs text-slate-800 dark:text-slate-100">{hw.title}</div>
                            <div className="flex justify-between items-center pt-1">
                              {isDone ? (
                                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full">
                                  ✓ Submitted
                                </span>
                              ) : (
                                <button
                                  onClick={() => setSubmitHwModal(hw)}
                                  className="text-[11px] font-bold text-violet-600 hover:text-violet-700 hover:underline"
                                >
                                  Submit Assignment &rarr;
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Notices Widget */}
                  <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-xs uppercase tracking-wider text-slate-400">Latest Circulars</h3>
                      <button onClick={() => setTab('notices')} className="text-xs text-violet-600 font-bold hover:underline">
                        Notices ({notices.length})
                      </button>
                    </div>

                    <div className="space-y-2">
                      {notices.slice(0, 2).map((n, idx) => (
                        <div key={idx} className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 space-y-1">
                          <span className="text-[10px] font-bold text-violet-600 bg-violet-50 dark:bg-violet-950/50 px-2 py-0.5 rounded-md">
                            {n.category}
                          </span>
                          <div className="font-bold text-xs text-slate-800 dark:text-slate-100">{n.title}</div>
                          <p className="text-[11px] text-slate-400 line-clamp-1">{n.content}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>

              </div>

            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 2: MY PROFILE
              ══════════════════════════════════════════════════════════ */}
          {tab === 'profile' && (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Student Profile &amp; Guardian Information</h3>
                <p className="text-xs text-slate-400">Official student registry data on school ERP database</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Personal & Academic */}
                <div className="p-6 bg-slate-50 dark:bg-slate-800/60 rounded-3xl border border-slate-200 dark:border-slate-700 space-y-4">
                  <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <User className="w-4 h-4 text-violet-600" />
                    <span>Personal &amp; Academic Identity</span>
                  </h4>

                  <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Full Name:</span>
                      <span className="font-bold text-slate-900 dark:text-slate-100">{student.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Student ID:</span>
                      <span className="font-mono font-bold text-violet-600">{student.id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Class &amp; Section:</span>
                      <span className="font-semibold">Class {student.class} (Section {student.section})</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Class Roll:</span>
                      <span className="font-bold">{student.roll}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Date of Birth:</span>
                      <span className="font-semibold">{student.dob}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Gender:</span>
                      <span className="font-semibold">{student.gender}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Blood Group:</span>
                      <span className="font-bold text-rose-600">{student.bloodGroup}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Class Teacher:</span>
                      <span className="font-bold text-indigo-600">{student.classTeacher}</span>
                    </div>
                  </div>
                </div>

                {/* Guardian & Contact */}
                <div className="p-6 bg-slate-50 dark:bg-slate-800/60 rounded-3xl border border-slate-200 dark:border-slate-700 space-y-4">
                  <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <Heart className="w-4 h-4 text-rose-500" />
                    <span>Guardian &amp; Residential Contact</span>
                  </h4>

                  <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Guardian Name:</span>
                      <span className="font-bold text-slate-900 dark:text-slate-100">{student.guardian?.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Relationship:</span>
                      <span className="font-semibold">{student.guardian?.relation}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Guardian Phone:</span>
                      <span className="font-mono font-semibold">{student.guardian?.phone}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Guardian Email:</span>
                      <span className="font-semibold">{student.guardian?.email}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Occupation:</span>
                      <span className="font-semibold">{student.guardian?.occupation || 'Service'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Residential Address:</span>
                      <span className="font-semibold text-right max-w-[200px]">{student.address}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Student Email:</span>
                      <span className="font-mono text-[11px] text-violet-600">{student.email}</span>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 3: MY CLASSMATES
              ══════════════════════════════════════════════════════════ */}
          {tab === 'classmates' && (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Class 10 (Section A) Classmates</h3>
                <p className="text-xs text-slate-400">Student peers directory (Privacy protected: contact numbers withheld)</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {classmates.map(c => (
                  <div key={c.id} className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl text-white font-bold text-sm flex items-center justify-center shadow" style={{ backgroundColor: c.avatarColor || '#6366f1' }}>
                      {c.avatarInitial || c.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-slate-800 dark:text-slate-100">{c.name}</div>
                      <div className="text-xs text-slate-400">Roll: {c.roll} &bull; Gender: {c.gender}</div>
                      <div className="text-[10px] font-mono text-violet-500 font-semibold">{c.id}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 4: MY TEACHERS
              ══════════════════════════════════════════════════════════ */}
          {tab === 'teachers' && (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Subject Faculty for Class 10</h3>
                <p className="text-xs text-slate-400">Our faculty members and class guides</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {myTeachers.map(t => (
                  <div key={t.id} className="p-5 bg-slate-50 dark:bg-slate-800/60 rounded-3xl border border-slate-200 dark:border-slate-700 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white font-black text-sm flex items-center justify-center shadow">
                        {t.name.split(' ').slice(-1)[0].slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-bold text-sm text-slate-800 dark:text-slate-100">{t.name}</div>
                        <div className="text-xs text-violet-600 font-semibold">{t.designation}</div>
                      </div>
                    </div>

                    <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1 pt-1 border-t border-slate-200 dark:border-slate-700">
                      <div>Subjects: <strong className="text-slate-700 dark:text-slate-200">{t.subjects?.join(', ')}</strong></div>
                      <div>Email: <strong className="text-slate-700 dark:text-slate-200">{t.email}</strong></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 5: MY ATTENDANCE
              ══════════════════════════════════════════════════════════ */}
          {tab === 'attendance' && (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Annual Attendance Record (2026)</h3>
                  <p className="text-xs text-slate-400">Total rate: {student.attendance}% &bull; Class 10 (Section A)</p>
                </div>
                <div className="px-3.5 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 rounded-xl font-bold text-xs border border-emerald-200 dark:border-emerald-800">
                  Excellent Attendance Status
                </div>
              </div>

              {/* Monthly Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {(student.attendanceMonthly || []).map((m: any, idx: number) => (
                  <div key={idx} className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 text-center space-y-1">
                    <div className="font-bold text-xs text-slate-700 dark:text-slate-200">{m.month}</div>
                    <div className="text-lg font-black text-emerald-600">{m.rate}%</div>
                    <div className="text-[10px] text-slate-400">
                      P: {m.present} &bull; A: {m.absent} &bull; L: {m.late}
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-violet-50 dark:bg-violet-950/30 p-4 rounded-2xl border border-violet-200 dark:border-violet-900/40 text-xs text-violet-800 dark:text-violet-300 flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-violet-600" />
                <span>
                  According to school guidelines, minimum 75% attendance is required to sit for the SSC Board Examination. Current standing: <strong>96.5% (Qualified)</strong>.
                </span>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 6: MY RESULTS & REPORT CARD
              ══════════════════════════════════════════════════════════ */}
          {tab === 'results' && (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Academic Examination Marks &amp; GPA</h3>
                  <p className="text-xs text-slate-400">Half-Yearly Examination 2026 &bull; Grade Point Average: 5.00 (A+)</p>
                </div>
                <button
                  onClick={() => setShowReportCard(true)}
                  className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Download Marksheet</span>
                </button>
              </div>

              {/* Marks Table */}
              <div className="overflow-x-auto -mx-2 sm:mx-0 border border-slate-200 dark:border-slate-800 rounded-2xl">
                <table className="w-full text-left text-xs min-w-[500px]">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-semibold">
                    <tr>
                      <th className="p-3">Subject</th>
                      <th className="p-3">Exam</th>
                      <th className="p-3">Full Marks</th>
                      <th className="p-3">Marks Obtained</th>
                      <th className="p-3">Letter Grade</th>
                      <th className="p-3 text-right">Grade Point</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(student.marks || []).map((m: any, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                        <td className="p-3 font-bold text-slate-800 dark:text-slate-100">{m.subject}</td>
                        <td className="p-3 text-slate-500">{m.examType}</td>
                        <td className="p-3 text-slate-500">{m.total}</td>
                        <td className="p-3 font-black text-slate-900 dark:text-slate-100">{m.marks}</td>
                        <td className="p-3">
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
                            {m.grade}
                          </span>
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-emerald-600">5.0</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-50 dark:bg-slate-800/80 font-bold border-t border-slate-200 dark:border-slate-800">
                    <tr>
                      <td colSpan={3} className="p-3 text-right">Cumulative GPA:</td>
                      <td colSpan={3} className="p-3 text-right text-emerald-600 font-black text-sm">
                        GPA 5.00 (Golden A+)
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 7: CLASS ROUTINE
              ══════════════════════════════════════════════════════════ */}
          {tab === 'routine' && (() => {
            const routineKey = `${student.class || '10'}-${student.section || 'A'}`;
            const activePeriods = routines[routineKey] || routines['10-A'] || INITIAL_ROUTINE['10-A'];
            const renderSlot = (slot: any) => {
              const subject = typeof slot === 'string' ? slot : slot?.subject || '-';
              const teacher = typeof slot === 'string' ? '' : slot?.teacher || '';
              return (
                <div className="space-y-1">
                  <div className="font-bold text-slate-800 dark:text-slate-100">{subject}</div>
                  {teacher && (
                    <div className="text-[10px] font-medium text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/50 px-1.5 py-0.5 rounded inline-block">
                      {teacher}
                    </div>
                  )}
                </div>
              );
            };
            return (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">
                    Class {student.class || '10'} (Section {student.section || 'A'}) Weekly Timetable
                  </h3>
                  <p className="text-xs text-slate-400">Class Routine 2026 &bull; Includes Assigned Subject Teachers</p>
                </div>
                <span className="text-[11px] font-bold bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 px-3 py-1 rounded-full self-start">
                  Synced with Admin Routine
                </span>
              </div>

              <div className="overflow-x-auto -mx-2 sm:mx-0 border border-slate-200 dark:border-slate-800 rounded-2xl">
                <table className="w-full text-left text-xs min-w-[750px]">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-semibold">
                    <tr>
                      <th className="p-3">Period</th>
                      <th className="p-3">Time</th>
                      <th className="p-3">Sat</th>
                      <th className="p-3">Sun</th>
                      <th className="p-3">Mon</th>
                      <th className="p-3">Tue</th>
                      <th className="p-3">Wed</th>
                      <th className="p-3">Thu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {activePeriods.map((r: any) => (
                      <tr key={r.period} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                        <td className="p-3 font-mono font-bold text-violet-600 align-top">P-{r.period}</td>
                        <td className="p-3 text-slate-500 font-mono text-[11px] align-top">{r.time}</td>
                        <td className="p-3 align-top">{renderSlot(r.sat)}</td>
                        <td className="p-3 align-top">{renderSlot(r.sun)}</td>
                        <td className="p-3 align-top">{renderSlot(r.mon)}</td>
                        <td className="p-3 align-top">{renderSlot(r.tue)}</td>
                        <td className="p-3 align-top">{renderSlot(r.wed)}</td>
                        <td className="p-3 align-top">{renderSlot(r.thu)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            );
          })()}

          {/* ══════════════════════════════════════════════════════════
              TAB 8: HOMEWORK & SUBMISSIONS
              ══════════════════════════════════════════════════════════ */}
          {tab === 'homework' && (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Assigned Homework &amp; Coursework</h3>
                <p className="text-xs text-slate-400">Complete tasks and submit solutions online before due date</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {homeworkList.map((hw, idx) => {
                  const isSubmitted = submittedHwIds.includes(hw.id);
                  return (
                    <div key={idx} className="p-6 bg-slate-50 dark:bg-slate-800/60 rounded-3xl border border-slate-200 dark:border-slate-700 space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-violet-600 bg-violet-50 dark:bg-violet-950/60 px-2.5 py-0.5 rounded-full">
                            {hw.subject}
                          </span>
                          <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100 mt-1.5">{hw.title}</h4>
                        </div>
                        <span className="text-xs font-bold text-amber-600 bg-amber-50 dark:bg-amber-950/50 px-2.5 py-1 rounded-full">
                          Due: {hw.dueDate}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {hw.description}
                      </p>

                      <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                        <span className="text-slate-400">Teacher: {hw.teacherName}</span>
                        {isSubmitted ? (
                          <span className="px-3 py-1 bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 rounded-xl font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Submitted</span>
                          </span>
                        ) : (
                          <button
                            onClick={() => setSubmitHwModal(hw)}
                            className="px-3.5 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-xl font-bold shadow-sm transition"
                          >
                            Submit Solution &rarr;
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 9: PAYMENTS & INVOICES
              ══════════════════════════════════════════════════════════ */}
          {tab === 'payments' && (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">School Tuition Invoices &amp; Receipts</h3>
                <p className="text-xs text-slate-400">Official billing history and verified payment receipts</p>
              </div>

              {/* Invoices List */}
              <div className="space-y-4">
                <div className="p-6 bg-slate-50 dark:bg-slate-800/60 rounded-3xl border border-slate-200 dark:border-slate-700 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-mono font-bold text-violet-600">{studentInvoice.invoiceId}</span>
                      <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100">{studentInvoice.month} Fees</h4>
                    </div>
                    <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full font-bold text-xs uppercase tracking-wider">
                      PAID &amp; CLEARED
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <div>
                      <span className="text-slate-400">Total Amount:</span>
                      <div className="font-bold">৳ {studentInvoice.totalAmount?.toLocaleString()}</div>
                    </div>
                    <div>
                      <span className="text-slate-400">Paid Amount:</span>
                      <div className="font-bold text-emerald-600">৳ {studentInvoice.paidAmount?.toLocaleString()}</div>
                    </div>
                    <div>
                      <span className="text-slate-400">Due Remaining:</span>
                      <div className="font-bold text-slate-500">৳ 0</div>
                    </div>
                    <div>
                      <span className="text-slate-400">Payment Date:</span>
                      <div className="font-semibold">{studentInvoice.lastPaymentDate || '2026-10-15'}</div>
                    </div>
                  </div>

                  {studentPayments.length > 0 && (
                    <div className="flex justify-end">
                      <button
                        onClick={() => setShowReceipt(studentPayments[0])}
                        className="px-4 py-2 bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print Official Money Receipt</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 10: NOTICES
              ══════════════════════════════════════════════════════════ */}
          {tab === 'notices' && (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">School Notice Board &amp; Announcements</h3>
                <p className="text-xs text-slate-400">Official circulars, holiday notices, and campus events</p>
              </div>

              <div className="space-y-4">
                {notices.map((n, idx) => (
                  <div key={idx} className="p-5 bg-slate-50 dark:bg-slate-800/60 rounded-3xl border border-slate-200 dark:border-slate-700 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-violet-600 bg-violet-50 dark:bg-violet-950/50 px-2.5 py-0.5 rounded-full">
                        {n.category}
                      </span>
                      <span className="text-slate-400">{n.date}</span>
                    </div>
                    <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100">{n.title}</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{n.content}</p>
                    <div className="text-[11px] text-slate-400 pt-1">Posted by: {n.author}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </main>
      </div>

      {/* ─── MODAL: PRINTABLE REPORT CARD ──────────────────────────── */}
      {showReportCard && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 md:p-8 space-y-6 relative my-8 text-slate-800 dark:text-slate-100">
            
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 print:hidden">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Official Academic Transcript</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Report Card</span>
                </button>
                <button onClick={() => setShowReportCard(false)} className="p-1.5 text-slate-400 hover:text-slate-600">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Report Card Sheet */}
            <div className="space-y-5">
              <div className="text-center space-y-1 border-b border-slate-200 dark:border-slate-800 pb-4">
                <h2 className="text-xl font-black text-violet-700 dark:text-violet-400 tracking-tight">
                  BORNOMALA IDEAL SCHOOL
                </h2>
                <div className="text-xs font-bangla font-semibold text-slate-600 dark:text-slate-300">
                  বর্ণমালা আইডিয়াল স্কুল &bull; ধানমন্ডি, ঢাকা
                </div>
                <div className="text-[11px] text-slate-400">
                  EIIN: 134215 &bull; Board of Intermediate &amp; Secondary Education, Dhaka
                </div>
                <div className="inline-block mt-1 px-3 py-0.5 bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 rounded-full font-bold text-xs uppercase tracking-wider border border-violet-200 dark:border-violet-800">
                  ACADEMIC TRANSCRIPT &bull; HALF-YEARLY EXAMINATION 2026
                </div>
              </div>

              {/* Student Meta */}
              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div>
                  <span className="text-slate-400">Student Name:</span>
                  <div className="font-bold text-slate-900 dark:text-slate-100">{student.name}</div>
                </div>
                <div>
                  <span className="text-slate-400">Student ID &amp; Roll:</span>
                  <div className="font-semibold">{student.id} (Roll: {student.roll})</div>
                </div>
                <div>
                  <span className="text-slate-400">Class &amp; Section:</span>
                  <div className="font-semibold">Class {student.class} - Section {student.section}</div>
                </div>
                <div>
                  <span className="text-slate-400">Class Teacher:</span>
                  <div className="font-semibold">{student.classTeacher}</div>
                </div>
              </div>

              {/* Marks Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[420px] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-semibold">
                  <tr>
                    <th className="p-2.5">Subject</th>
                    <th className="p-2.5">Total Marks</th>
                    <th className="p-2.5">Marks Obtained</th>
                    <th className="p-2.5">Grade</th>
                    <th className="p-2.5 text-right">Point</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(student.marks || []).map((m: any, idx: number) => (
                    <tr key={idx}>
                      <td className="p-2.5 font-semibold">{m.subject}</td>
                      <td className="p-2.5 text-slate-500">{m.total}</td>
                      <td className="p-2.5 font-bold">{m.marks}</td>
                      <td className="p-2.5 font-bold text-emerald-600">{m.grade}</td>
                      <td className="p-2.5 text-right font-mono font-bold">5.0</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50 dark:bg-slate-800/60 font-bold border-t border-slate-200 dark:border-slate-800">
                  <tr>
                    <td colSpan={3} className="p-2.5">Grade Point Average (GPA):</td>
                    <td colSpan={2} className="p-2.5 text-right font-black text-violet-600 text-sm">
                      GPA 5.00 (Golden A+)
                    </td>
                  </tr>
                </tfoot>
              </table>
              </div>

              {/* Signatures */}
              <div className="pt-8 grid grid-cols-2 gap-8 text-center text-xs">
                <div>
                  <div className="border-t border-dashed border-slate-400 pt-1 text-slate-500">
                    Class Teacher Signature
                  </div>
                </div>
                <div>
                  <div className="border-t border-dashed border-slate-400 pt-1 text-violet-600 font-bold">
                    Principal &amp; Head of Institution
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ─── MODAL: SUBMIT HOMEWORK ───────────────────────────────── */}
      {submitHwModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Submit Homework Task</h3>
                <p className="text-xs text-slate-400">{submitHwModal.subject} &bull; {submitHwModal.title}</p>
              </div>
              <button onClick={() => setSubmitHwModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitHomework} className="space-y-4">
              <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div className="font-bold text-slate-700 dark:text-slate-200 mb-1">Assignment Problem:</div>
                <p>{submitHwModal.description}</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Your Answer / Solution Notes *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Type your complete solution or paste external link/notes..."
                  value={hwSubmissionText}
                  onChange={e => setHwSubmissionText(e.target.value)}
                  className="w-full p-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSubmitHwModal(null)}
                  className="px-4 py-2 border rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold shadow"
                >
                  Confirm Submission
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: OFFICIAL MONEY RECEIPT ─────────────────────────── */}
      {showReceipt && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 space-y-5 shadow-2xl text-slate-800 dark:text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Fee Payment Receipt</span>
              <div className="flex items-center gap-2">
                <button onClick={() => window.print()} className="px-3 py-1 bg-violet-600 text-white rounded-lg text-xs font-bold flex items-center gap-1">
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>
                <button onClick={() => setShowReceipt(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div className="text-center space-y-1">
                <div className="text-lg font-black text-violet-700 dark:text-violet-400">BORNOMALA IDEAL SCHOOL</div>
                <div className="text-xs text-slate-400">House 14, Road 5, Dhanmondi, Dhaka &bull; EIIN: 134215</div>
                <div className="font-bold text-xs text-emerald-600">Money Receipt: {showReceipt.receiptNo}</div>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Student:</span>
                  <span className="font-bold">{showReceipt.studentName} ({showReceipt.class})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Paid Amount:</span>
                  <span className="font-black text-emerald-600">৳ {showReceipt.amount?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Method:</span>
                  <span className="font-bold">{showReceipt.method} ({showReceipt.trxId})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Date:</span>
                  <span>{showReceipt.date}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
