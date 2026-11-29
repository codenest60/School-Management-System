'use client';
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Users, UserPlus, Trash2, Edit3, Search, Filter, Download, BarChart3,
  Calendar, Bell, DollarSign, BookOpen, Shield, CheckCircle, AlertCircle,
  X, ChevronRight, ArrowLeft, GraduationCap, School, TrendingUp, TrendingDown,
  Eye, Plus, FileText, Printer, Clock, Phone, Mail, Award, Activity,
  PieChart, LayoutDashboard, Settings, LogOut, Menu, ChevronDown, Home,
  Clipboard, UserCheck, UserX, AlertTriangle, Save, Hash, User, Layers,
  Briefcase, Lock, CreditCard, PanelLeft, Banknote, ChevronLeft, ArrowUpCircle
} from 'lucide-react';
import {
  api, INITIAL_STUDENTS, INITIAL_TEACHERS, INITIAL_STAFF, INITIAL_INVOICES,
  INITIAL_NOTICES, INITIAL_ADMISSIONS, INITIAL_CLASSES, INITIAL_PAYMENTS,
  INITIAL_FEE_STRUCTURES, INITIAL_EXAMS, INITIAL_ROUTINE, INITIAL_EXPENSES,
  INITIAL_SCHOOL_SETTINGS, RoutinePeriod
} from '@/lib/api';
import TeachersStaffTab from '@/components/admin/TeachersStaffTab';
import ClassesTab from '@/components/admin/ClassesTab';
import ExamsTab from '@/components/admin/ExamsTab';
import UsersTab from '@/components/admin/UsersTab';
import RoutineTab from '@/components/admin/RoutineTab';
import AdmissionsTab from '@/components/admin/AdmissionsTab';
import StudentForm, { StudentFormData } from '@/components/shared/StudentForm';

type Tab = 'dashboard'|'students'|'admissions'|'teachers'|'classes'|'routine'|'attendance'|'exams'|'fees'|'income'|'notices'|'analytics'|'users'|'settings';

const SIDEBAR_ITEMS: {key:Tab;label:string;icon:any}[] = [
  {key:'dashboard',label:'Dashboard',icon:LayoutDashboard},
  {key:'students',label:'Students',icon:GraduationCap},
  {key:'admissions',label:'Admissions',icon:Clipboard},
  {key:'teachers',label:'Teachers & Staff',icon:Users},
  {key:'classes',label:'Classes & Sections',icon:School},
  {key:'routine',label:'Class Routine',icon:Calendar},
  {key:'attendance',label:'Attendance',icon:UserCheck},
  {key:'exams',label:'Exams & Results',icon:Award},
  {key:'fees',label:'Fees Management',icon:DollarSign},
  {key:'income',label:'Income & Expense',icon:Banknote},
  {key:'notices',label:'Notices',icon:Bell},
  {key:'analytics',label:'Reports & Analytics',icon:BarChart3},
  {key:'users',label:'User Management',icon:Shield},
  {key:'settings',label:'Settings',icon:Settings},
];

const INITIAL_USERS_LIST = [
  { id: "U-01", userId: "ADM-001", name: "Principal Md. Mizanur Rahman", email: "admin@bornomala.edu.bd", password: "admin123", role: "Admin", status: "Active", avatar: "PR", department: "Administration" },
  { id: "U-02", userId: "ACC-001", name: "Mr. Akram Khan", email: "accounts@bornomala.edu.bd", password: "accounts123", role: "Accountant", status: "Active", avatar: "AK", department: "Finance & Accounts" },
  { id: "U-03", userId: "STF-001", name: "Md. Rafiqul Islam", email: "office@bornomala.edu.bd", password: "staff123", role: "Staff", status: "Active", avatar: "RI", department: "Office Admin" },
  { id: "U-04", userId: "STF-002", name: "Ms. Taslima Khatun", email: "library@bornomala.edu.bd", password: "staff123", role: "Staff", status: "Active", avatar: "TK", department: "Central Library" },
  { id: "U-05", userId: "TCH-001", name: "Mr. Farhan Hossain", email: "farhan.hossain@bornomala.edu.bd", password: "teacher123", role: "Teacher", status: "Active", avatar: "FH", department: "Mathematics & Physics" },
  { id: "U-06", userId: "TCH-002", name: "Ms. Nazneen Akter", email: "nazneen.akter@bornomala.edu.bd", password: "teacher123", role: "Teacher", status: "Active", avatar: "NA", department: "English" }
];

export default function AdminPortalPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [students, setStudents] = useState<any[]>(INITIAL_STUDENTS);
  const [teachers, setTeachers] = useState<any[]>(INITIAL_TEACHERS);
  const [staff, setStaff] = useState<any[]>(INITIAL_STAFF);
  const [classes, setClasses] = useState<any[]>(INITIAL_CLASSES);
  const [exams, setExams] = useState<any[]>(INITIAL_EXAMS);
  const [users, setUsers] = useState<any[]>(INITIAL_USERS_LIST);
  const [routines, setRoutines] = useState<Record<string, RoutinePeriod[]>>(INITIAL_ROUTINE);
  const [feeStructures, setFeeStructures] = useState<any[]>(INITIAL_FEE_STRUCTURES);
  const [editingFee, setEditingFee] = useState<{ index: number; data: any } | null>(null);
  const [invoices, setInvoices] = useState<any[]>(INITIAL_INVOICES);
  const [notices, setNotices] = useState<any[]>(INITIAL_NOTICES);
  const [admissions, setAdmissions] = useState<any[]>(INITIAL_ADMISSIONS);
  const [payments, setPayments] = useState<any[]>(INITIAL_PAYMENTS);
  const [expenses, setExpenses] = useState<any[]>(INITIAL_EXPENSES);
  const [schoolSettings, setSchoolSettings] = useState<any>(INITIAL_SCHOOL_SETTINGS);
  const [liveTodayStats, setLiveTodayStats] = useState<{ todayPresent: number; todayAbsent: number }>({ todayPresent: 0, todayAbsent: 0 });
  const [authWarning, setAuthWarning] = useState<string | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modal, setModal] = useState<string|null>(null);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [drawerTab, setDrawerTab] = useState<'overview'|'attendance'|'marks'>('overview');
  const [newNotice, setNewNotice] = useState({title:'',category:'Academic',priority:'Medium',content:''});

  // Class Upgrade / Promotion State
  const [promoSourceClass, setPromoSourceClass] = useState('9');
  const [promoSourceSection, setPromoSourceSection] = useState('all');
  const [promoSelectedIds, setPromoSelectedIds] = useState<string[]>([]);
  const [promoTargetClass, setPromoTargetClass] = useState('10');
  const [promoTargetSection, setPromoTargetSection] = useState('A');
  const [promoYear, setPromoYear] = useState('2027');
  const [promoResetFees, setPromoResetFees] = useState(false);
  const [promoNewRoll, setPromoNewRoll] = useState('');
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoToast, setPromoToast] = useState<string | null>(null);

  const showAdminToast = (msg: string) => {
    setPromoToast(msg);
    setTimeout(() => setPromoToast(null), 4000);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileSidebarOpen(false);
        setModal(null);
        setEditingFee(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const session = localStorage.getItem('bornomala_auth_session');
      if (!session) {
        router.push('/login');
        return;
      }
      if (!localStorage.getItem('bornomala_token')) {
        setAuthWarning('You are currently in offline session without a MongoDB JWT token. Please log in again to save/delete records in MongoDB.');
      }
      try {
        const savedStudents = localStorage.getItem('bornomala_students');
        if (savedStudents) setStudents(JSON.parse(savedStudents));
        const savedAdmissions = localStorage.getItem('bornomala_admissions');
        if (savedAdmissions) setAdmissions(JSON.parse(savedAdmissions));
        const savedTeachers = localStorage.getItem('bornomala_teachers');
        if (savedTeachers) setTeachers(JSON.parse(savedTeachers));
        const savedStaff = localStorage.getItem('bornomala_staff');
        if (savedStaff) setStaff(JSON.parse(savedStaff));
        const savedClasses = localStorage.getItem('bornomala_classes');
        if (savedClasses) setClasses(JSON.parse(savedClasses));
        const savedExams = localStorage.getItem('bornomala_exams');
        if (savedExams) setExams(JSON.parse(savedExams));
        const savedUsers = localStorage.getItem('bornomala_users');
        if (savedUsers) setUsers(JSON.parse(savedUsers));
        const savedRoutines = localStorage.getItem('bornomala_routines');
        if (savedRoutines) setRoutines(JSON.parse(savedRoutines));
        const savedFees = localStorage.getItem('bornomala_fee_structures');
        if (savedFees) setFeeStructures(JSON.parse(savedFees));
        const savedInvoices = localStorage.getItem('bornomala_invoices');
        if (savedInvoices) setInvoices(JSON.parse(savedInvoices));
        const savedPayments = localStorage.getItem('bornomala_payments');
        if (savedPayments) setPayments(JSON.parse(savedPayments));
        const savedExpenses = localStorage.getItem('bornomala_expenses');
        if (savedExpenses) setExpenses(JSON.parse(savedExpenses));
        const savedNotices = localStorage.getItem('bornomala_notices');
        if (savedNotices) setNotices(JSON.parse(savedNotices));
        const savedSettings = localStorage.getItem('bornomala_settings');
        if (savedSettings) setSchoolSettings(JSON.parse(savedSettings));
      } catch (e) {
        console.error(e);
      }
    }

    const syncFromMongoDB = async () => {
      const [
        stuRes, admRes, tchRes, stfRes, clsRes, exmRes,
        rtnRes, invRes, payRes, expRes, ntcRes, usrRes,
        feeRes, setRes, statRes
      ] = await Promise.all([
        api.getStudentsSecure(),
        api.getAdmissionsSecure(),
        api.getTeachersSecure(),
        api.getStaffSecure(),
        api.getClassesSecure(),
        api.getExamsSecure(),
        api.getRoutinesSecure(),
        api.getInvoicesSecure(),
        api.getPaymentsSecure(),
        api.getExpensesSecure(),
        api.getNoticesSecure(),
        api.getUsersSecure(),
        api.getFeeStructuresSecure(),
        api.getSettingsSecure(),
        api.getDashboardStatsSecure()
      ]);

      const any401 = [stuRes, admRes, tchRes, stfRes, clsRes, invRes, usrRes].some(r => r.status === 401);
      if (any401) {
        setAuthWarning('Authentication session expired or missing JWT. Please sign in again to sync with MongoDB.');
      } else {
        setAuthWarning(null);
      }

      if (stuRes.ok && Array.isArray(stuRes.data)) {
        setStudents(stuRes.data);
        localStorage.setItem('bornomala_students', JSON.stringify(stuRes.data));
      }
      if (admRes.ok && Array.isArray(admRes.data)) {
        setAdmissions(admRes.data);
        localStorage.setItem('bornomala_admissions', JSON.stringify(admRes.data));
      }
      if (tchRes.ok && Array.isArray(tchRes.data)) {
        setTeachers(tchRes.data);
        localStorage.setItem('bornomala_teachers', JSON.stringify(tchRes.data));
      }
      if (stfRes.ok && Array.isArray(stfRes.data)) {
        setStaff(stfRes.data);
        localStorage.setItem('bornomala_staff', JSON.stringify(stfRes.data));
      }
      if (clsRes.ok && Array.isArray(clsRes.data) && clsRes.data.length > 0) {
        setClasses(clsRes.data);
        localStorage.setItem('bornomala_classes', JSON.stringify(clsRes.data));
      }
      if (exmRes.ok && Array.isArray(exmRes.data)) {
        setExams(exmRes.data);
        localStorage.setItem('bornomala_exams', JSON.stringify(exmRes.data));
      }
      if (rtnRes.ok && rtnRes.data && typeof rtnRes.data === 'object') {
        const merged = { ...INITIAL_ROUTINE, ...rtnRes.data };
        setRoutines(merged);
        localStorage.setItem('bornomala_routines', JSON.stringify(merged));
      }
      if (invRes.ok && Array.isArray(invRes.data)) {
        setInvoices(invRes.data);
        localStorage.setItem('bornomala_invoices', JSON.stringify(invRes.data));
      }
      if (payRes.ok && Array.isArray(payRes.data)) {
        setPayments(payRes.data);
        localStorage.setItem('bornomala_payments', JSON.stringify(payRes.data));
      }
      if (expRes.ok && Array.isArray(expRes.data)) {
        setExpenses(expRes.data);
        localStorage.setItem('bornomala_expenses', JSON.stringify(expRes.data));
      }
      if (ntcRes.ok && Array.isArray(ntcRes.data)) {
        setNotices(ntcRes.data);
        localStorage.setItem('bornomala_notices', JSON.stringify(ntcRes.data));
      }
      if (usrRes.ok && Array.isArray(usrRes.data)) {
        setUsers(usrRes.data);
        localStorage.setItem('bornomala_users', JSON.stringify(usrRes.data));
      }
      if (feeRes.ok && Array.isArray(feeRes.data) && feeRes.data.length > 0) {
        setFeeStructures(feeRes.data);
        localStorage.setItem('bornomala_fee_structures', JSON.stringify(feeRes.data));
      }
      if (setRes.ok && setRes.data) {
        setSchoolSettings(setRes.data);
        localStorage.setItem('bornomala_settings', JSON.stringify(setRes.data));
      }
      if (statRes.ok && statRes.data) {
        setLiveTodayStats({
          todayPresent: Number(statRes.data.todayPresent) || 0,
          todayAbsent: Number(statRes.data.todayAbsent) || 0
        });
      }
    };

    syncFromMongoDB();
  }, [router]);

  const openPromoteModal = (singleStudent?: any) => {
    setPromoError(null);
    if (singleStudent) {
      const curCls = String(singleStudent.class);
      const curNum = parseInt(curCls, 10);
      const nextCls = !isNaN(curNum) && curNum < 10 ? String(curNum + 1) : 'Graduated';
      setPromoSourceClass(curCls);
      setPromoSourceSection(singleStudent.section || 'A');
      setPromoSelectedIds([singleStudent.id]);
      setPromoTargetClass(nextCls);
      setPromoTargetSection(singleStudent.section || 'A');
      setPromoNewRoll('');
    } else {
      const startCls = classFilter !== 'all' ? classFilter : '9';
      const curNum = parseInt(startCls, 10);
      const nextCls = !isNaN(curNum) && curNum < 10 ? String(curNum + 1) : 'Graduated';
      const matching = students.filter(s => String(s.class) === startCls);
      setPromoSourceClass(startCls);
      setPromoSourceSection('all');
      setPromoSelectedIds(matching.map(s => s.id));
      setPromoTargetClass(nextCls);
      setPromoTargetSection('A');
      setPromoNewRoll('');
    }
    setModal('promoteStudent');
  };

  const handleConfirmPromote = async (e: React.FormEvent) => {
    e.preventDefault();
    setPromoError(null);
    if (promoSelectedIds.length === 0) {
      setPromoError('Please select at least one student to upgrade.');
      return;
    }

    const newClassTeacher =
      classes.find(c => String(c.classId) === String(promoTargetClass))?.sectionTeachers?.[promoTargetSection] ||
      classes.find(c => String(c.classId) === String(promoTargetClass))?.classTeacher ||
      undefined;

    const res = await api.promoteStudents({
      studentIds: promoSelectedIds,
      targetClass: promoTargetClass,
      targetSection: promoTargetSection,
      academicYear: promoYear,
      resetFeeStatus: promoResetFees,
      newClassTeacher,
      ...(promoSelectedIds.length === 1 && promoNewRoll.trim() ? { newRoll: promoNewRoll.trim() } : {})
    });

    if (!res.ok && !res.networkError) {
      setPromoError(res.message || 'Promotion request rejected by server.');
      return;
    }

    const promotedDate = new Date().toISOString().split('T')[0];
    const existingTargetCount = students.filter(
      s => String(s.class) === String(promoTargetClass) && s.section === promoTargetSection && !promoSelectedIds.includes(s.id)
    ).length;
    let rollCounter = existingTargetCount + 1;

    const updatedStudents = students.map(s => {
      if (!promoSelectedIds.includes(s.id)) return s;
      const assignedRoll =
        promoSelectedIds.length === 1 && promoNewRoll.trim()
          ? promoNewRoll.trim().padStart(2, '0')
          : String(rollCounter++).padStart(2, '0');
      const historyEntry = {
        fromClass: String(s.class),
        fromSection: s.section || 'A',
        toClass: promoTargetClass,
        toSection: promoTargetSection,
        academicYear: promoYear,
        promotedAt: promotedDate,
        promotedBy: 'Principal Rahman'
      };
      return {
        ...s,
        class: promoTargetClass,
        section: promoTargetSection,
        roll: assignedRoll,
        academicYear: promoYear,
        ...(newClassTeacher ? { classTeacher: newClassTeacher } : {}),
        ...(promoResetFees ? { feeStatus: 'pending' } : {}),
        promotionHistory: [...(s.promotionHistory || []), historyEntry]
      };
    });

    setStudents(updatedStudents);
    if (selectedStudent && promoSelectedIds.includes(selectedStudent.id)) {
      const updatedSel = updatedStudents.find(u => u.id === selectedStudent.id);
      if (updatedSel) setSelectedStudent(updatedSel);
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_students', JSON.stringify(updatedStudents));
    }

    setPromoToast(`Successfully upgraded ${promoSelectedIds.length} student(s) to Class ${promoTargetClass}-${promoTargetSection}!`);
    setTimeout(() => setPromoToast(null), 4500);
    setModal(null);
  };

  const filtered = useMemo(() => students.filter(s => {
    const ms = !search || s.name?.toLowerCase().includes(search.toLowerCase()) || s.id?.toLowerCase().includes(search.toLowerCase()) || s.roll?.includes(search);
    const mc = classFilter === 'all' || s.class === classFilter;
    const mst = statusFilter === 'all' || s.feeStatus === statusFilter;
    return ms && mc && mst;
  }), [students, search, classFilter, statusFilter]);

  const stats = useMemo(() => {
    const monthlyRevenue = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const monthlyExpenses = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const outstanding = invoices.reduce((sum, i) => sum + (Number(i.dueAmount) || 0), 0);
    return {
      totalStudents: students.length,
      totalTeachers: teachers.length,
      totalStaff: staff.length,
      todayPresent: liveTodayStats.todayPresent,
      todayAbsent: liveTodayStats.todayAbsent,
      monthlyRevenue,
      monthlyExpenses,
      outstanding
    };
  }, [students.length, teachers.length, staff.length, payments, expenses, invoices, liveTodayStats]);

  const pendingAdmissionsCount = useMemo(
    () => admissions.filter(a => a.status !== 'Approved' && a.status !== 'Rejected').length,
    [admissions]
  );

  const handleAddStudentData = async (data: StudentFormData) => {
    setAdminError(null);
    const classTeacher =
      classes.find(c => String(c.classId) === String(data.class))?.sectionTeachers?.[data.section] ||
      classes.find(c => String(c.classId) === String(data.class))?.classTeacher ||
      'Mr. Farhan Hossain';
    const classStudentsCount = students.filter(
      st => String(st.class) === String(data.class) && st.section === data.section
    ).length;
    const payload = {
      ...data,
      roll: data.roll?.trim() || String(classStudentsCount + 1).padStart(2, '0'),
      email:
        data.email?.trim() ||
        `${data.name.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@student.bornomala.edu.bd`,
      avatarColor: '#4f46e5',
      avatarInitial: data.name.slice(0, 2).toUpperCase(),
      attendance: 95,
      classTeacher,
      guardian: {
        name: data.fatherName || data.motherName || 'Parent',
        phone: data.phone || data.fatherPhone,
        relation: 'Father',
        email: data.email || '',
      },
    };
    const res = await api.createStudentSecure(payload);
    if (!res.ok && !res.networkError) {
      setAdminError(res.message || 'Failed to add student to MongoDB.');
      return;
    }
    const created = res.ok && res.data
      ? res.data
      : { ...payload, id: `BIS-2026-${String(students.length + 1).padStart(3, '0')}` };
    const updated = [...students, created];
    setStudents(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_students', JSON.stringify(updated));
    }
    setModal(null);
    showAdminToast(`Student ${created.name} (${created.id}) saved to MongoDB!`);
  };

  const handleAddNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    const payload = {
      ...newNotice,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      author: 'Principal Rahman'
    };
    const res = await api.createNoticeSecure(payload);
    if (!res.ok && !res.networkError) {
      setAdminError(res.message || 'Failed to publish notice to MongoDB.');
      return;
    }
    const created = res.ok && res.data ? res.data : { ...payload, id: Date.now() };
    const updated = [created, ...notices];
    setNotices(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_notices', JSON.stringify(updated));
    }
    setModal(null);
    setNewNotice({ title: '', category: 'Academic', priority: 'Medium', content: '' });
    showAdminToast('Notice published to MongoDB!');
  };

  const deleteStudent = async (id: string) => {
    setAdminError(null);
    const res = await api.deleteStudentSecure(id);
    if (!res.ok && !res.networkError) {
      setAdminError(res.message || 'Failed to delete student from MongoDB.');
      return;
    }
    const updated = students.filter(s => s.id !== id);
    setStudents(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_students', JSON.stringify(updated));
    }
    showAdminToast(`Student ${id} deleted from MongoDB.`);
  };

  const deleteNotice = async (id: number) => {
    setAdminError(null);
    const res = await api.deleteNoticeSecure(id);
    if (!res.ok && !res.networkError) {
      setAdminError(res.message || 'Failed to delete notice from MongoDB.');
      return;
    }
    const updated = notices.filter(n => n.id !== id);
    setNotices(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_notices', JSON.stringify(updated));
    }
    showAdminToast('Notice deleted from MongoDB.');
  };

  const deleteInvoice = async (invoiceId: string) => {
    setAdminError(null);
    const res = await api.deleteInvoiceSecure(invoiceId);
    if (!res.ok && !res.networkError) {
      setAdminError(res.message || 'Failed to delete invoice from MongoDB.');
      return;
    }
    const updated = invoices.filter(i => i.invoiceId !== invoiceId);
    setInvoices(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_invoices', JSON.stringify(updated));
    }
    showAdminToast(`Invoice ${invoiceId} deleted from MongoDB.`);
  };

  const deleteExpense = async (voucherNo: string) => {
    setAdminError(null);
    const res = await api.deleteExpenseSecure(voucherNo);
    if (!res.ok && !res.networkError) {
      setAdminError(res.message || 'Failed to delete expense from MongoDB.');
      return;
    }
    const updated = expenses.filter(e => e.voucherNo !== voucherNo);
    setExpenses(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_expenses', JSON.stringify(updated));
    }
    showAdminToast(`Expense ${voucherNo} deleted from MongoDB.`);
  };

  const Badge = ({text,color}:{text:string;color:string}) => (
    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${color}`}>{text}</span>
  );
  const feeColor = (s:string) => s==='paid'?'bg-emerald-100 text-emerald-700':s==='pending'?'bg-amber-100 text-amber-700':'bg-red-100 text-red-700';
  const priorityColor = (p:string) => p==='High'?'bg-red-100 text-red-700':p==='Medium'?'bg-amber-100 text-amber-700':'bg-blue-100 text-blue-700';

  /* ─── SIDEBAR COMPONENT (DESKTOP & MOBILE) ─── */
  const renderNavItems = (isMobile = false) => (
    <>
      <div className="p-4 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center font-bold text-lg shrink-0">🏫</div>
          {(isMobile || sidebarOpen) && (
            <div className="min-w-0">
              <p className="font-bold text-sm truncate">বর্ণমালা আইডিয়াল স্কুল</p>
              <p className="text-[10px] text-indigo-300 font-mono">Admin ERP Console</p>
            </div>
          )}
        </div>
        {isMobile && (
          <button 
            onClick={() => setMobileSidebarOpen(false)} 
            className="p-1.5 text-white/70 hover:text-white rounded-lg hover:bg-white/10"
          >
            <X size={20} />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-3 space-y-1 px-2.5">
        {SIDEBAR_ITEMS.map(it => {
          const Icon = it.icon;
          const active = tab === it.key;
          return (
            <button 
              key={it.key} 
              onClick={() => {
                setTab(it.key);
                if (isMobile) setMobileSidebarOpen(false);
              }} 
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all ${
                active 
                  ? 'bg-white/20 text-white font-bold shadow-md shadow-indigo-950/40' 
                  : 'text-indigo-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon size={18} className="shrink-0" />
              {(isMobile || sidebarOpen) && (
                <span className="truncate flex-1 text-left">{it.label}</span>
              )}
              {(isMobile || sidebarOpen) && it.key === 'admissions' && pendingAdmissionsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400 text-slate-950 shrink-0">
                  {pendingAdmissionsCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-1">
        <Link 
          href="/" 
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-indigo-300 hover:bg-white/10 hover:text-white text-xs font-semibold"
        >
          <Home size={16} className="shrink-0" />
          {(isMobile || sidebarOpen) && <span className="truncate">Public Website</span>}
        </Link>
        <Link 
          href="/login" 
          onClick={() => {
            if (typeof window !== 'undefined') {
              localStorage.removeItem('bornomala_auth_session');
              localStorage.removeItem('bornomala_token');
            }
          }}
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-rose-300 hover:bg-white/10 hover:text-rose-200 text-xs font-semibold"
        >
          <LogOut size={16} className="shrink-0" />
          {(isMobile || sidebarOpen) && <span className="truncate">Logout</span>}
        </Link>
      </div>
    </>
  );

  /* ─── HEADER ─── */
  const Header = () => (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-gray-200 dark:border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button 
          onClick={() => {
            if (typeof window !== 'undefined' && window.innerWidth < 768) {
              setMobileSidebarOpen(true);
            } else {
              setSidebarOpen(!sidebarOpen);
            }
          }} 
          className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-200 shrink-0"
          aria-label="Toggle Navigation"
        >
          <Menu className="w-5 h-5 md:hidden" />
          <PanelLeft className="w-5 h-5 hidden md:block" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-gray-800 dark:text-slate-100 capitalize truncate">
            {tab === 'dashboard' ? 'Admin Control Dashboard' : SIDEBAR_ITEMS.find(i=>i.key===tab)?.label}
          </h1>
          <p className="text-[11px] text-gray-500 dark:text-slate-400 hidden sm:block truncate">
            Bornomala Ideal School &bull; Academic Year 2026
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-600 dark:text-gray-300">
          <Bell size={18} />
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">3</span>
        </button>
        <div className="flex items-center gap-2 pl-2 sm:pl-3 border-l border-gray-200 dark:border-slate-800">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold shadow">
            PR
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-xs font-bold text-gray-800 dark:text-slate-100 truncate">Principal Rahman</p>
            <p className="text-[10px] text-gray-500 dark:text-slate-400">Super Admin</p>
          </div>
        </div>
      </div>
    </header>
  );

  /* ─── KPI CARD ─── */
  const KPI = ({label,value,icon:Icon,color,sub}:{label:string;value:string|number;icon:any;color:string;sub?:string}) => (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-gray-100 dark:border-slate-800 shadow-sm hover:shadow-md transition">
      <div className="flex items-center justify-between mb-2 sm:mb-3">
        <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">{label}</span>
        <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shadow-sm ${color}`}>
          <Icon size={18} className="text-white" />
        </div>
      </div>
      <p className="text-xl sm:text-2xl font-black text-gray-900 dark:text-slate-100 truncate">
        {typeof value === 'number' ? value.toLocaleString('en-BD') : value}
      </p>
      {sub && <p className="text-[11px] text-emerald-600 mt-1 font-semibold truncate">{sub}</p>}
    </div>
  );

  /* ─── DASHBOARD TAB ─── */
  const DashboardTab = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KPI label="Total Students" value={stats.totalStudents} icon={GraduationCap} color="bg-indigo-500" sub="Synced with MongoDB" />
        <KPI label="Total Teachers" value={stats.totalTeachers} icon={Users} color="bg-purple-500" sub={`${stats.totalStaff} Support Staff`} />
        <KPI label="Today's Present" value={stats.todayPresent} icon={UserCheck} color="bg-emerald-500" sub={stats.totalStudents > 0 ? `${((stats.todayPresent / stats.totalStudents) * 100).toFixed(1)}% attendance` : '0% today'} />
        <KPI label="Today's Absent" value={stats.todayAbsent} icon={UserX} color="bg-rose-500" sub="Recorded today" />
        <KPI label="Total Revenue" value={`৳ ${stats.monthlyRevenue.toLocaleString('en-BD')}`} icon={TrendingUp} color="bg-teal-500" sub={`${payments.length} payment receipts`} />
        <KPI label="Total Expenses" value={`৳ ${stats.monthlyExpenses.toLocaleString('en-BD')}`} icon={TrendingDown} color="bg-orange-500" sub={`${expenses.length} expense vouchers`} />
        <KPI label="Outstanding Dues" value={`৳ ${stats.outstanding.toLocaleString('en-BD')}`} icon={AlertCircle} color="bg-amber-500" sub={`${invoices.filter(i => (i.dueAmount || 0) > 0).length} pending invoices`} />
        <KPI label="Net Balance" value={`৳ ${(stats.monthlyRevenue - stats.monthlyExpenses).toLocaleString('en-BD')}`} icon={DollarSign} color={stats.monthlyRevenue >= stats.monthlyExpenses ? 'bg-green-600' : 'bg-rose-600'} sub="MongoDB live ledger" />
      </div>

      {/* Revenue Chart & Payments Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">Monthly Revenue vs Expenses</h3>
          <div className="space-y-3">
            {[{m:'Jul',r:1310000,e:800000},{m:'Aug',r:1240000,e:810000},{m:'Sep',r:1390000,e:830000},{m:'Oct',r:1280500,e:820000}].map(d => (
              <div key={d.m} className="flex items-center gap-2 sm:gap-3 text-xs">
                <span className="w-8 text-gray-500 font-semibold">{d.m}</span>
                <div className="flex-1 flex gap-1">
                  <div className="h-5 bg-indigo-500 rounded" style={{width:`${(d.r/1500000)*100}%`}} />
                  <div className="h-5 bg-orange-400 rounded" style={{width:`${(d.e/1500000)*100}%`}} />
                </div>
                <span className="text-gray-500 w-16 sm:w-20 text-right font-mono font-bold">৳{(d.r/100000).toFixed(1)}L</span>
              </div>
            ))}
          </div>
          <div className="flex gap-4 pt-2 text-xs text-gray-500">
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-indigo-500 rounded" />Revenue</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-orange-400 rounded" />Expenses</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm space-y-3">
          <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">Recent Payments Log</h3>
          <div className="space-y-2">
            {payments.slice(0,5).map((p:any,i:number) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-slate-800/60 last:border-0 text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center font-bold shrink-0">
                    {p.studentName?.slice(0,2)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-800 dark:text-slate-100 truncate">{p.studentName}</p>
                    <p className="text-[11px] text-gray-400">{p.method} &bull; {p.trxId}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-bold text-emerald-600">৳{p.amount?.toLocaleString()}</p>
                  <p className="text-[10px] text-gray-400">{p.date?.split(' ').slice(0,1)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Admissions */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">Recent Admission Applications</h3>
          <button
            onClick={() => setTab('admissions')}
            className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
          >
            <span>Manage All ({pendingAdmissionsCount} pending)</span>
            <ChevronRight size={14} />
          </button>
        </div>
        <div tabIndex={0} role="region" aria-label="Recent Admission Applications" className="responsive-table-wrap">
          <table className="responsive-stack-table w-full text-xs sm:text-sm min-w-[550px]">
            <thead>
              <tr className="text-left text-gray-400 border-b border-gray-100 dark:border-slate-800">
                <th className="pb-2 font-semibold">Applicant</th>
                <th className="pb-2 font-semibold">Class</th>
                <th className="pb-2 font-semibold">Parent / Contact</th>
                <th className="pb-2 font-semibold">Date</th>
                <th className="pb-2 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
              {admissions.slice(0, 6).map((a:any,i:number) => (
                <tr key={a.appId || i} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40 cursor-pointer" onClick={() => setTab('admissions')}>
                  <td data-label="Applicant" className="py-2.5 font-bold text-gray-800 dark:text-slate-100">{a.studentName || a.name}</td>
                  <td data-label="Class" className="py-2.5 text-gray-600 dark:text-slate-300">{a.applyingClass || `Class ${a.class}`}</td>
                  <td data-label="Parent" className="py-2.5 text-gray-600 dark:text-slate-300">{a.fatherName || a.guardianName || '-'}</td>
                  <td data-label="Date" className="py-2.5 text-gray-400 font-mono text-[11px]">{a.date}</td>
                  <td data-label="Status" className="py-2.5">
                    <Badge text={a.status} color={a.status==='Approved'?'bg-emerald-100 text-emerald-700':a.status==='Rejected'?'bg-red-100 text-red-700':a.status==='Under Review'?'bg-blue-100 text-blue-700':'bg-amber-100 text-amber-700'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  /* ─── STUDENTS TAB ─── */
  const StudentsTab = () => (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 sm:flex-initial">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              value={search} 
              onChange={e=>setSearch(e.target.value)} 
              placeholder="Search student..." 
              className="pl-9 pr-4 py-2 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-xs sm:text-sm w-full sm:w-60 focus:ring-2 focus:ring-indigo-500 outline-none" 
            />
          </div>
          <select 
            value={classFilter} 
            onChange={e=>setClassFilter(e.target.value)} 
            className="border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm outline-none"
          >
            <option value="all">All Classes</option>
            {classes.map((c: any) => <option key={c.classId} value={String(c.classId)}>{c.name}</option>)}
            <option value="Graduated">Graduated</option>
          </select>
          <select 
            value={statusFilter} 
            onChange={e=>setStatusFilter(e.target.value)} 
            className="border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm outline-none"
          >
            <option value="all">All Status</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="overdue">Overdue</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => openPromoteModal()}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow transition"
          >
            <ArrowUpCircle size={16} />
            <span>Upgrade Class</span>
          </button>
          <button 
            onClick={()=>setModal('addStudent')} 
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
          <button onClick={() => setPromoToast(null)} className="text-emerald-500 hover:text-emerald-700">
            <X size={14} />
          </button>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden">
        <div tabIndex={0} role="region" aria-label="Student Directory" className="responsive-table-wrap">
          <table className="responsive-stack-table w-full text-xs sm:text-sm min-w-[650px]">
            <thead>
              <tr className="bg-gray-50 dark:bg-slate-800/80 text-gray-500 border-b border-gray-100 dark:border-slate-800">
                <th className="text-left px-4 py-3 font-semibold">Student (Click Name for Details)</th>
                <th className="text-left px-4 py-3 font-semibold">ID</th>
                <th className="text-left px-4 py-3 font-semibold">Class</th>
                <th className="text-left px-4 py-3 font-semibold">Roll</th>
                <th className="text-left px-4 py-3 font-semibold">Attendance</th>
                <th className="text-left px-4 py-3 font-semibold">Fee Status</th>
                <th className="text-right px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
              {filtered.map((s:any) => (
                <tr key={s.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                  <td data-label="Student" className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStudent(s);
                        setDrawerTab('overview');
                        setModal('viewStudent');
                      }}
                      className="flex items-center gap-3 text-left group w-full justify-end sm:justify-start"
                      title="Click to view all student details"
                    >
                      {s.photo ? (
                        <img src={s.photo} alt={s.name} className="w-8 h-8 rounded-full object-cover shrink-0 border border-gray-200 dark:border-slate-700" />
                      ) : (
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0" style={{background:s.avatarColor||'#4f46e5'}}>
                          {s.avatarInitial||s.name?.slice(0,2)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-bold text-gray-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:underline truncate">
                          {s.name}
                        </p>
                        <p className="text-[11px] text-gray-400">{s.gender} &bull; {s.bloodGroup || 'B+'}</p>
                      </div>
                    </button>
                  </td>
                  <td data-label="Student ID" className="px-4 py-3 text-gray-600 dark:text-slate-300 font-mono text-xs">{s.id}</td>
                  <td data-label="Class" className="px-4 py-3 text-gray-600 dark:text-slate-300 font-semibold">{s.class}-{s.section}</td>
                  <td data-label="Roll" className="px-4 py-3 text-gray-600 dark:text-slate-300">{s.roll}</td>
                  <td data-label="Attendance" className="px-4 py-3">
                    <span className={`font-bold ${(s.attendance||0)>=90?'text-emerald-600':'text-amber-600'}`}>
                      {s.attendance||0}%
                    </span>
                  </td>
                  <td data-label="Fee Status" className="px-4 py-3">
                    <Badge text={s.feeStatus||'pending'} color={feeColor(s.feeStatus||'pending')} />
                  </td>
                  <td data-label="Actions" className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => openPromoteModal(s)}
                        className="p-2 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-emerald-600"
                        aria-label={`Promote ${s.name}`}
                        title="Upgrade / Promote to Next Class"
                      >
                        <ArrowUpCircle size={15} />
                      </button>
                      <button
                        onClick={()=>{setSelectedStudent(s);setDrawerTab('overview');setModal('viewStudent')}}
                        className="p-2 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-indigo-600"
                        aria-label={`View ${s.name}`}
                        title="View Full Profile"
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        onClick={()=>deleteStudent(s.id)}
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

  /* ─── FEES TAB ─── */
  const FeesTab = () => (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">Standard Fee Structure</h3>
          <span className="text-[11px] text-gray-400">Click Edit to update monthly fee structure</span>
        </div>
        <div tabIndex={0} role="region" aria-label="Standard Fee Structure" className="responsive-table-wrap">
          <table className="responsive-stack-table w-full text-xs sm:text-sm min-w-[650px]">
            <thead>
              <tr className="bg-gray-50 dark:bg-slate-800 text-gray-500 border-b border-gray-100 dark:border-slate-800">
                <th className="text-left px-4 py-3 font-semibold">Class Group</th>
                <th className="px-4 py-3 font-semibold text-right">Tuition</th>
                <th className="px-4 py-3 font-semibold text-right">Exam</th>
                <th className="px-4 py-3 font-semibold text-right">Transport</th>
                <th className="px-4 py-3 font-semibold text-right">Lab/Comp</th>
                <th className="px-4 py-3 font-semibold text-right">Other</th>
                <th className="px-4 py-3 font-semibold text-right">Total Base</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
              {feeStructures.map((f,i) => (
                <tr key={i} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                  <td data-label="Class Group" className="px-4 py-3 font-bold text-gray-800 dark:text-slate-100">{f.classGroup}</td>
                  <td data-label="Tuition" className="px-4 py-3 text-right">৳{Number(f.tuition||0).toLocaleString()}</td>
                  <td data-label="Exam" className="px-4 py-3 text-right">৳{Number(f.exam||0).toLocaleString()}</td>
                  <td data-label="Transport" className="px-4 py-3 text-right">৳{Number(f.transport||0).toLocaleString()}</td>
                  <td data-label="Lab/Comp" className="px-4 py-3 text-right">৳{((Number(f.computer)||0) + (Number(f.lab)||0)).toLocaleString()}</td>
                  <td data-label="Other" className="px-4 py-3 text-right">৳{Number(f.other||0).toLocaleString()}</td>
                  <td data-label="Total Base" className="px-4 py-3 text-right font-black text-indigo-600">৳{Number(f.total||0).toLocaleString()}</td>
                  <td data-label="Action" className="px-4 py-3 text-right">
                    <button
                      onClick={() => setEditingFee({ index: i, data: { ...f, computer: f.computer || 0, lab: f.lab || 0, other: f.other || 0 } })}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900 text-indigo-600 dark:text-indigo-300 text-xs font-bold transition"
                      title="Edit Fee Structure"
                    >
                      <Edit3 size={13} />
                      <span>Edit</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm space-y-4">
        <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">Student Invoices</h3>
        <div tabIndex={0} role="region" aria-label="Student Invoices" className="responsive-table-wrap">
          <table className="responsive-stack-table w-full text-xs sm:text-sm min-w-[650px]">
            <thead>
              <tr className="bg-gray-50 dark:bg-slate-800 text-gray-500 border-b border-gray-100 dark:border-slate-800">
                <th className="text-left px-4 py-3 font-semibold">Invoice #</th>
                <th className="text-left px-4 py-3 font-semibold">Student</th>
                <th className="text-left px-4 py-3 font-semibold">Class</th>
                <th className="px-4 py-3 font-semibold text-right">Total</th>
                <th className="px-4 py-3 font-semibold text-right">Paid</th>
                <th className="px-4 py-3 font-semibold text-right">Due</th>
                <th className="text-right px-4 py-3 font-semibold">Status</th>
                <th className="text-right px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
              {invoices.map((inv:any,i:number) => (
                <tr key={inv.invoiceId || i} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                  <td data-label="Invoice #" className="px-4 py-3 font-mono text-xs font-semibold text-indigo-600">{inv.invoiceId}</td>
                  <td data-label="Student" className="px-4 py-3 font-bold text-gray-800 dark:text-slate-100">{inv.studentName}</td>
                  <td data-label="Class" className="px-4 py-3 text-gray-600 dark:text-slate-300">{inv.class} {inv.section}</td>
                  <td data-label="Total" className="px-4 py-3 text-right font-bold">৳{inv.totalAmount?.toLocaleString()}</td>
                  <td data-label="Paid" className="px-4 py-3 text-right text-emerald-600 font-semibold">৳{inv.paidAmount?.toLocaleString()}</td>
                  <td data-label="Due" className="px-4 py-3 text-right text-rose-600 font-bold">৳{inv.dueAmount?.toLocaleString()}</td>
                  <td data-label="Status" className="px-4 py-3 text-right"><Badge text={inv.status} color={feeColor(inv.status)} /></td>
                  <td data-label="Action" className="px-4 py-3 text-right">
                    <button
                      onClick={() => deleteInvoice(inv.invoiceId)}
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
    </div>
  );

  /* ─── INCOME & EXPENSE TAB ─── */
  const handlePrintIncomeExpensePDF = (
    income: { cat: string; amt: number }[],
    expense: { cat: string; amt: number }[],
    totalInc: number,
    totalExp: number
  ) => {
    const netProfit = totalInc - totalExp;
    const printWin = window.open('', '_blank', 'width=900,height=700');
    if (!printWin) {
      window.print();
      return;
    }

    const todayStr = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Bornomala Ideal School - Income & Expense Statement</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; padding: 36px; color: #1e293b; max-width: 820px; margin: 0 auto; }
          .header { text-align: center; border-bottom: 3px solid #1e3a8a; padding-bottom: 16px; margin-bottom: 24px; }
          .header h1 { margin: 0; font-size: 24px; color: #0f2e5a; }
          .header p { margin: 4px 0 0; font-size: 13px; color: #475569; }
          .badge { display: inline-block; margin-top: 8px; padding: 4px 12px; background: #e0e7ff; color: #1e3a8a; border-radius: 99px; font-size: 12px; font-weight: 700; }
          .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 28px; }
          .card { border: 1px solid #cbd5e1; border-radius: 12px; padding: 14px; text-align: center; background: #f8fafc; }
          .card .label { font-size: 12px; color: #64748b; text-transform: uppercase; font-weight: 700; }
          .card .val { font-size: 20px; font-weight: 800; margin-top: 6px; }
          .inc { color: #059669; }
          .exp { color: #e11d48; }
          .net { color: #1d4ed8; }
          .tables { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
          table { width: 100%; border-collapse: collapse; font-size: 13px; }
          th, td { border: 1px solid #cbd5e1; padding: 10px 12px; text-align: left; }
          th { background: #f1f5f9; font-weight: 700; color: #334155; }
          td.num, th.num { text-align: right; font-family: monospace; font-weight: 700; }
          .total-row td { background: #f8fafc; font-weight: 800; border-top: 2px solid #94a3b8; }
          .footer { margin-top: 48px; display: flex; justify-content: space-between; font-size: 12px; color: #475569; }
          .sig { border-top: 1px solid #64748b; padding-top: 6px; width: 180px; text-align: center; }
          @media print { body { padding: 16px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Bornomala Ideal School (বর্ণমালা আইডিয়াল স্কুল)</h1>
          <p>Mahadibag, Gonjopara Road, Khagrachari Sadar, Khagrachari - 4400 &bull; EIIN: 134215 &bull; Generated on ${todayStr}</p>
          <span class="badge">INCOME &amp; EXPENSE FINANCIAL STATEMENT</span>
        </div>

        <div class="summary">
          <div class="card">
            <div class="label">Total Income</div>
            <div class="val inc">৳ ${totalInc.toLocaleString()}</div>
          </div>
          <div class="card">
            <div class="label">Total Expenses</div>
            <div class="val exp">৳ ${totalExp.toLocaleString()}</div>
          </div>
          <div class="card">
            <div class="label">Net Balance</div>
            <div class="val net">৳ ${netProfit.toLocaleString()}</div>
          </div>
        </div>

        <div class="tables">
          <div>
            <h3 style="margin:0 0 10px; color:#059669; font-size:15px;">Income Breakdown</h3>
            <table>
              <thead><tr><th>Category</th><th class="num">Amount (BDT)</th></tr></thead>
              <tbody>
                ${income.map(r => `<tr><td>${r.cat}</td><td class="num">৳ ${r.amt.toLocaleString()}</td></tr>`).join('')}
                <tr class="total-row"><td>Total Income</td><td class="num inc">৳ ${totalInc.toLocaleString()}</td></tr>
              </tbody>
            </table>
          </div>
          <div>
            <h3 style="margin:0 0 10px; color:#e11d48; font-size:15px;">Expense Breakdown</h3>
            <table>
              <thead><tr><th>Category</th><th class="num">Amount (BDT)</th></tr></thead>
              <tbody>
                ${expense.map(r => `<tr><td>${r.cat}</td><td class="num">৳ ${r.amt.toLocaleString()}</td></tr>`).join('')}
                <tr class="total-row"><td>Total Expense</td><td class="num exp">৳ ${totalExp.toLocaleString()}</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="footer">
          <div class="sig">Chief Accountant</div>
          <div class="sig">Principal / Administrator</div>
        </div>
        <script>
          window.onload = function() { window.focus(); window.print(); };
        </script>
      </body>
      </html>
    `);
    printWin.document.close();
  };

  const IncomeTab = () => {
    const incomeMap: Record<string, number> = {};
    payments.forEach(p => {
      const key = p.method ? `Payments (${p.method})` : 'Fee Collections';
      incomeMap[key] = (incomeMap[key] || 0) + (Number(p.amount) || 0);
    });
    const income = Object.entries(incomeMap).map(([cat, amt]) => ({ cat, amt }));
    const expenseGrouped = useMemo(() => {
      const map: Record<string, number> = {};
      expenses.forEach(ex => {
        const k = ex.category || 'Supplies & Other';
        map[k] = (map[k] || 0) + (Number(ex.amount) || 0);
      });
      return Object.entries(map).map(([cat, amt]) => ({ cat, amt }));
    }, [expenses]);
    const expense = expenseGrouped;
    const totalInc = income.reduce((a, b) => a + b.amt, 0);
    const totalExp = expense.reduce((a, b) => a + b.amt, 0);
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 px-5 py-4 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm">
          <div>
            <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">Monthly Income &amp; Expense Ledger</h3>
            <p className="text-xs text-gray-400">Export or print official financial statement as PDF</p>
          </div>
          <button
            onClick={() => handlePrintIncomeExpensePDF(income, expense, totalInc, totalExp)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow transition"
          >
            <Printer size={16} />
            <span>Print / Save PDF Report</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <KPI label="Total Income" value={`৳ ${totalInc.toLocaleString('en-BD')}`} icon={TrendingUp} color="bg-emerald-500" />
          <KPI label="Total Expenses" value={`৳ ${totalExp.toLocaleString('en-BD')}`} icon={TrendingDown} color="bg-rose-500" />
          <KPI label="Net Balance" value={`৳ ${(totalInc - totalExp).toLocaleString('en-BD')}`} icon={DollarSign} color={totalInc >= totalExp ? 'bg-green-600' : 'bg-red-600'} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="font-bold text-gray-800 dark:text-slate-100 flex items-center gap-2"><TrendingUp size={18} className="text-emerald-500" />Income Breakdown</h3>
            <div className="space-y-3">{income.length === 0 ? <p className="text-xs text-gray-400">No payments recorded yet.</p> : income.map(r => (
              <div key={r.cat} className="flex items-center justify-between text-xs sm:text-sm">
                <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                  <span className="text-gray-700 dark:text-slate-300 truncate w-24 sm:w-32 shrink-0">{r.cat}</span>
                  <div className="flex-1 h-2 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{width:`${totalInc > 0 ? (r.amt/totalInc)*100 : 0}%`}} />
                  </div>
                </div>
                <span className="font-bold text-gray-800 dark:text-slate-100 ml-3 shrink-0">৳{r.amt.toLocaleString()}</span>
              </div>
            ))}</div>
            <p className="pt-3 border-t border-gray-100 dark:border-slate-800 text-right font-black text-emerald-600 text-sm">Total: ৳{totalInc.toLocaleString()}</p>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="font-bold text-gray-800 dark:text-slate-100 flex items-center gap-2"><TrendingDown size={18} className="text-rose-500" />Expense Breakdown</h3>
            <div className="space-y-3">{expense.length === 0 ? <p className="text-xs text-gray-400">No expenses recorded yet.</p> : expense.map(r => (
              <div key={r.cat} className="flex items-center justify-between text-xs sm:text-sm">
                <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                  <span className="text-gray-700 dark:text-slate-300 truncate w-24 sm:w-32 shrink-0">{r.cat}</span>
                  <div className="flex-1 h-2 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-rose-400 rounded-full" style={{width:`${totalExp > 0 ? (r.amt/totalExp)*100 : 0}%`}} />
                  </div>
                </div>
                <span className="font-bold text-gray-800 dark:text-slate-100 ml-3 shrink-0">৳{r.amt.toLocaleString()}</span>
              </div>
            ))}</div>
            <p className="pt-3 border-t border-gray-100 dark:border-slate-800 text-right font-black text-rose-600 text-sm">Total: ৳{totalExp.toLocaleString()}</p>
          </div>
        </div>

        {/* Recorded Expense Vouchers with MongoDB Delete */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">
            Recorded Expense Vouchers ({expenses.length})
          </h3>
          <div tabIndex={0} role="region" aria-label="Recorded Expense Vouchers" className="responsive-table-wrap">
            <table className="responsive-stack-table w-full text-xs sm:text-sm min-w-[600px]">
              <thead>
                <tr className="bg-gray-50 dark:bg-slate-800 text-gray-500 border-b border-gray-100 dark:border-slate-800">
                  <th className="text-left px-4 py-3 font-semibold">Voucher #</th>
                  <th className="text-left px-4 py-3 font-semibold">Title &amp; Category</th>
                  <th className="text-left px-4 py-3 font-semibold">Date &amp; Method</th>
                  <th className="text-right px-4 py-3 font-semibold">Amount</th>
                  <th className="text-right px-4 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-6 text-gray-400 text-xs">No expense vouchers in database.</td>
                  </tr>
                ) : (
                  expenses.map((ex: any, i: number) => (
                    <tr key={ex.voucherNo || i} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                      <td data-label="Voucher #" className="px-4 py-3 font-mono text-xs font-semibold text-indigo-600">{ex.voucherNo}</td>
                      <td data-label="Title" className="px-4 py-3">
                        <div className="font-bold text-gray-800 dark:text-slate-100">{ex.title}</div>
                        <div className="text-[11px] text-gray-400">{ex.category}</div>
                      </td>
                      <td data-label="Date & Method" className="px-4 py-3 text-xs text-gray-500">{ex.expenseDate} &bull; {ex.paymentMethod}</td>
                      <td data-label="Amount" className="px-4 py-3 text-right font-bold text-rose-600">৳{Number(ex.amount || 0).toLocaleString()}</td>
                      <td data-label="Action" className="px-4 py-3 text-right">
                        <button
                          onClick={() => deleteExpense(ex.voucherNo)}
                          className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/50 text-red-500"
                          aria-label={`Delete expense ${ex.voucherNo}`}
                          title="Delete Expense"
                        >
                          <Trash2 size={14} />
                        </button>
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
  };

  /* ─── NOTICES TAB ─── */
  const NoticesTab = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-gray-500 text-xs sm:text-sm font-semibold">{notices.length} Notices</h3>
        <button onClick={()=>setModal('addNotice')} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow">
          <Plus size={16} />Create Notice
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {notices.map((n:any) => (
          <div key={n.id} className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-gray-100 dark:border-slate-800 shadow-sm space-y-2">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <Badge text={n.priority} color={priorityColor(n.priority)} />
                <Badge text={n.category} color="bg-gray-100 text-gray-700" />
              </div>
              <button onClick={()=>deleteNotice(n.id)} className="p-1 hover:bg-red-50 text-red-400 rounded-lg">
                <Trash2 size={15} />
              </button>
            </div>
            <h4 className="font-bold text-gray-800 dark:text-slate-100 text-sm">{n.title}</h4>
            <p className="text-xs text-gray-600 dark:text-slate-300 leading-relaxed line-clamp-2">{n.content}</p>
            <p className="text-[11px] text-gray-400 pt-1">{n.author} &bull; {n.date}</p>
          </div>
        ))}
      </div>
    </div>
  );

  /* ─── ANALYTICS TAB ─── */
  const AnalyticsTab = () => {
    const cp = [{c:'Class 1',s:92},{c:'Class 2',s:90},{c:'Class 3',s:87},{c:'Class 4',s:84},{c:'Class 5',s:88},{c:'Class 6',s:83},{c:'Class 7',s:79},{c:'Class 8',s:83},{c:'Class 9',s:86},{c:'Class 10',s:89}];
    const att = [{c:'Class 1',r:96},{c:'Class 2',r:95},{c:'Class 3',r:95},{c:'Class 4',r:94},{c:'Class 5',r:95},{c:'Class 6',r:92},{c:'Class 7',r:92},{c:'Class 8',r:93},{c:'Class 9',r:91},{c:'Class 10',r:95}];
    return (
      <div className="space-y-6">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">📊 Class-wise Academic Performance</h3>
          <div className="space-y-2">{cp.map(d => (
            <div key={d.c} className="flex items-center gap-2 sm:gap-3 text-xs">
              <span className="w-16 text-gray-500 font-semibold shrink-0">{d.c}</span>
              <div className="flex-1 h-6 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className={`h-full rounded-full flex items-center justify-end px-2 text-[10px] text-white font-bold ${d.s>=90?'bg-emerald-500':d.s>=85?'bg-indigo-500':d.s>=80?'bg-blue-500':'bg-amber-500'}`} style={{width:`${d.s}%`}}>
                  {d.s}%
                </div>
              </div>
            </div>
          ))}</div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">📋 Class-wise Attendance Rate</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {att.map(d => (
              <div key={d.c} className="text-center p-3 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-700">
                <div className="relative w-14 h-14 mx-auto mb-1.5">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="3" stroke="#e5e7eb" />
                    <circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="3" stroke={d.r>=95?'#10b981':d.r>=90?'#f59e0b':'#ef4444'} strokeDasharray={`${d.r} ${100-d.r}`} strokeLinecap="round" />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-xs font-black">{d.r}%</span>
                </div>
                <p className="text-xs font-bold text-gray-700 dark:text-slate-200">{d.c}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  /* ─── ATTENDANCE TAB ─── */
  const AttendanceTab = () => {
    const [attDate, setAttDate] = useState(new Date().toISOString().split('T')[0]);
    const [attClass, setAttClass] = useState('10');
    const [attSec, setAttSec] = useState('A');
    const [attData, setAttData] = useState<Record<string,string>>({});
    const [savingAtt, setSavingAtt] = useState(false);
    const toggleAtt = (sid:string, val:string) => setAttData({...attData, [sid]: attData[sid]===val?'':val});
    const selStudents = students.filter(s=>String(s.class)===String(attClass) && s.section===attSec);

    const submitAdminAttendance = async () => {
      setAdminError(null);
      setSavingAtt(true);
      const statusMap: Record<string, string> = { P: 'Present', A: 'Absent', L: 'Late', E: 'Excused' };
      const records = selStudents.map(s => ({
        studentId: s.id,
        studentName: s.name,
        class: String(attClass),
        section: attSec,
        date: attDate,
        status: statusMap[attData[s.id] || 'P'] || 'Present'
      }));
      const res = await api.createAttendanceSecure({ date: attDate, class: attClass, section: attSec, records });
      setSavingAtt(false);
      if (!res.ok && !res.networkError) {
        setAdminError(res.message || 'Failed to save attendance to MongoDB.');
        return;
      }
      showAdminToast(`Attendance for Class ${attClass}-${attSec} (${attDate}) saved to MongoDB!`);
    };

    return (
      <div className="space-y-4">
        <div className="flex gap-2 sm:gap-3 items-center flex-wrap">
          <input type="date" value={attDate} onChange={e=>{setAttDate(e.target.value);setAttData({})}} className="border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm" />
          <select value={attClass} onChange={e=>{setAttClass(e.target.value);setAttData({})}} className="border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm">
            {Array.from({length:10},(_,i)=><option key={i+1} value={String(i+1)}>Class {i+1}</option>)}
          </select>
          <select value={attSec} onChange={e=>{setAttSec(e.target.value);setAttData({})}} className="border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm">
            <option value="A">Section A</option>
            <option value="B">Section B</option>
          </select>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm overflow-hidden">
          <div tabIndex={0} role="region" aria-label="Attendance Worksheet" className="responsive-table-wrap">
            <table className="responsive-stack-table w-full text-xs sm:text-sm min-w-[500px]">
              <thead>
                <tr className="bg-gray-50 dark:bg-slate-800 text-gray-500 border-b border-gray-100 dark:border-slate-800">
                  <th className="text-left px-4 py-3 font-semibold">Roll</th>
                  <th className="text-left px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold text-center">Present</th>
                  <th className="px-4 py-3 font-semibold text-center">Absent</th>
                  <th className="px-4 py-3 font-semibold text-center">Late</th>
                  <th className="px-4 py-3 font-semibold text-center">Excused</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
                {selStudents.map(s => {
                  const v = attData[s.id] || '';
                  return (
                    <tr key={s.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                      <td data-label="Roll" className="px-4 py-2 font-mono font-bold text-indigo-600">{s.roll}</td>
                      <td data-label="Student" className="px-4 py-2 font-bold text-gray-800 dark:text-slate-100">{s.name}</td>
                      {['P','A','L','E'].map(x => (
                        <td key={x} data-label={x === 'P' ? 'Present' : x === 'A' ? 'Absent' : x === 'L' ? 'Late' : 'Excused'} className="px-4 py-2 text-center">
                          <button 
                            onClick={()=>toggleAtt(s.id,x)} 
                            className={`w-9 h-9 sm:w-8 sm:h-8 rounded-full text-xs font-bold transition ${
                              v===x 
                                ? (x==='P'?'bg-emerald-500 text-white':x==='A'?'bg-rose-500 text-white':x==='L'?'bg-amber-500 text-white':'bg-blue-500 text-white')
                                : 'bg-gray-100 dark:bg-slate-800 text-gray-400 hover:bg-gray-200'
                            }`}
                          >
                            {x}
                          </button>
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {selStudents.length>0 && (
            <div className="px-4 py-3 border-t border-gray-100 dark:border-slate-800">
              <button disabled={savingAtt} onClick={submitAdminAttendance} className="w-full sm:w-auto min-h-[44px] bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white px-5 py-2 rounded-xl text-xs sm:text-sm font-bold shadow">
                {savingAtt ? 'Saving to MongoDB...' : 'Submit Attendance'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  /* ─── SETTINGS TAB ─── */
  const SettingsTab = () => {
    const [form, setForm] = useState(schoolSettings);
    const [savingSettings, setSavingSettings] = useState(false);

    useEffect(() => {
      setForm(schoolSettings);
    }, [schoolSettings]);

    const handleSaveSettings = async () => {
      setAdminError(null);
      setSavingSettings(true);
      const res = await api.updateSettingsSecure(form);
      setSavingSettings(false);
      if (!res.ok && !res.networkError) {
        setAdminError(res.message || 'Failed to save institutional settings to MongoDB.');
        return;
      }
      const saved = res.ok && res.data ? res.data : form;
      setSchoolSettings(saved);
      if (typeof window !== 'undefined') {
        localStorage.setItem('bornomala_settings', JSON.stringify(saved));
      }
      showAdminToast('School settings saved to MongoDB!');
    };

    return (
      <div className="max-w-2xl space-y-6">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-gray-100 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="font-bold text-gray-800 dark:text-slate-100 text-sm sm:text-base">School Institutional Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-xs sm:text-sm">
            <div><label className="text-gray-500 text-xs block mb-1">School Name</label><input value={form.schoolName || ''} onChange={e => setForm({ ...form, schoolName: e.target.value })} className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none" /></div>
            <div><label className="text-gray-500 text-xs block mb-1">Bengali Name</label><input value={form.bengaliName || ''} onChange={e => setForm({ ...form, bengaliName: e.target.value })} className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none" /></div>
            <div><label className="text-gray-500 text-xs block mb-1">EIIN</label><input value={form.eiin || ''} onChange={e => setForm({ ...form, eiin: e.target.value })} className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none" /></div>
            <div><label className="text-gray-500 text-xs block mb-1">Academic Year</label><input value={form.academicYear || ''} onChange={e => setForm({ ...form, academicYear: e.target.value })} className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none" /></div>
            <div className="sm:col-span-2"><label className="text-gray-500 text-xs block mb-1">Address</label><input value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value })} className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none" /></div>
          </div>
          <button disabled={savingSettings} onClick={handleSaveSettings} className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow">
            {savingSettings ? 'Saving to MongoDB...' : 'Save Settings'}
          </button>
        </div>
      </div>
    );
  };

  /* ─── MODAL OVERLAY ─── */
  const ModalOverlay = ({children,onClose}:{children:React.ReactNode;onClose:()=>void}) => (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4" onClick={onClose}>
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl max-w-xl sm:max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-gray-100 dark:border-slate-800" onClick={e=>e.stopPropagation()}>
        {children}
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-gray-50/70 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col font-sans">
      
      {/* ─── MOBILE SIDEBAR BACKDROP ─── */}
      {mobileSidebarOpen && (
        <div 
          onClick={() => setMobileSidebarOpen(false)} 
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 md:hidden"
        />
      )}

      {/* ─── MOBILE SIDEBAR DRAWER ─── */}
      <aside className={`fixed top-0 bottom-0 left-0 z-50 w-64 max-w-[80dvw] h-[100svh] bg-gradient-to-b from-indigo-950 via-indigo-900 to-purple-900 text-white flex flex-col transition-transform duration-300 md:hidden safe-pb ${mobileSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`}>
        {renderNavItems(true)}
      </aside>

      {/* ─── DESKTOP SIDEBAR ─── */}
      <aside className={`hidden md:flex fixed left-0 top-0 h-dvh bg-gradient-to-b from-indigo-950 via-indigo-900 to-purple-900 text-white z-40 transition-all duration-300 flex-col ${sidebarOpen ? 'w-64' : 'w-20'}`}>
        {renderNavItems(false)}
      </aside>

      {/* ─── MAIN CONTENT ─── */}
      <div className={`transition-all duration-300 ml-0 ${sidebarOpen ? 'md:ml-64' : 'md:ml-20'} min-w-0 flex flex-col flex-1`}>
        <Header />
        <main className="p-4 sm:p-6 md:p-8 flex-1 space-y-4">
          {authWarning && (
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold flex flex-wrap items-center justify-between gap-3">
              <span>{authWarning}</span>
              <Link href="/login" className="px-3 py-1.5 rounded-lg bg-amber-600 text-white hover:bg-amber-700 shrink-0">
                Sign In Again
              </Link>
            </div>
          )}
          {adminError && (
            <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-bold flex items-center justify-between gap-3">
              <span>{adminError}</span>
              <button onClick={() => setAdminError(null)} className="text-red-500 hover:text-red-700"><X size={14} /></button>
            </div>
          )}
          {promoToast && tab !== 'students' && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-between">
              <span className="flex items-center gap-2"><CheckCircle size={16} />{promoToast}</span>
              <button onClick={() => setPromoToast(null)} className="text-emerald-500 hover:text-emerald-700"><X size={14} /></button>
            </div>
          )}
          {tab === 'dashboard' && <DashboardTab />}
          {tab === 'students' && <StudentsTab />}
          {tab === 'admissions' && (
            <AdmissionsTab
              admissions={admissions}
              setAdmissions={setAdmissions}
              students={students}
              setStudents={setStudents}
              classes={classes}
            />
          )}
          {tab === 'teachers' && (
            <TeachersStaffTab
              teachers={teachers}
              setTeachers={setTeachers}
              staff={staff}
              setStaff={setStaff}
            />
          )}
          {tab === 'classes' && (
            <ClassesTab
              classes={classes}
              setClasses={setClasses}
              teachers={teachers}
            />
          )}
          {tab === 'routine' && (
            <RoutineTab
              routines={routines}
              setRoutines={setRoutines}
              classes={classes}
              teachers={teachers}
            />
          )}
          {tab === 'attendance' && <AttendanceTab />}
          {tab === 'exams' && (
            <ExamsTab
              exams={exams}
              setExams={setExams}
              classes={classes}
              teachers={teachers}
            />
          )}
          {tab === 'fees' && <FeesTab />}
          {tab === 'income' && <IncomeTab />}
          {tab === 'notices' && <NoticesTab />}
          {tab === 'analytics' && <AnalyticsTab />}
          {tab === 'users' && (
            <UsersTab
              users={users}
              setUsers={setUsers}
            />
          )}
          {tab === 'settings' && <SettingsTab />}
        </main>
      </div>

      {/* ─── MODAL: ADD STUDENT ─── */}
      {modal === 'addStudent' && (
        <ModalOverlay onClose={()=>setModal(null)}>
          <div className="p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4 border-b border-gray-100 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-gray-800 dark:text-slate-100">Add New Student</h2>
                <p className="text-[11px] text-gray-400">Complete admission &amp; profile details</p>
              </div>
              <button onClick={()=>setModal(null)} className="p-1 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg text-gray-400">
                <X size={20} />
              </button>
            </div>
            <StudentForm
              mode="admin"
              classes={classes}
              onSubmit={handleAddStudentData}
              onCancel={() => setModal(null)}
            />
          </div>
        </ModalOverlay>
      )}

      {/* ─── MODAL: VIEW STUDENT DRAWER ─── */}
      {modal === 'viewStudent' && selectedStudent && (
        <ModalOverlay onClose={()=>setModal(null)}>
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
              <h2 className="text-base sm:text-lg font-bold text-gray-800 dark:text-slate-100">Student Profile</h2>
              <button onClick={()=>setModal(null)} className="p-1 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg text-gray-400">
                <X size={20} />
              </button>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/40 dark:to-purple-950/40 rounded-2xl">
              <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                {selectedStudent.photo ? (
                  <img src={selectedStudent.photo} alt={selectedStudent.name} className="w-16 h-20 rounded-2xl object-cover shrink-0 shadow border border-white" />
                ) : (
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white text-lg font-bold shrink-0 shadow" style={{background:selectedStudent.avatarColor||'#4f46e5'}}>
                    {selectedStudent.avatarInitial||selectedStudent.name?.slice(0,2)}
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-slate-100 truncate">{selectedStudent.name}</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400 truncate">
                    ID: {selectedStudent.id} &bull; Class {selectedStudent.class}-{selectedStudent.section} &bull; Roll {selectedStudent.roll}
                  </p>
                  {selectedStudent.academicYear && (
                    <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold">
                      Academic Session: {selectedStudent.academicYear}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => openPromoteModal(selectedStudent)}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow shrink-0 transition"
              >
                <ArrowUpCircle size={15} />
                <span>Upgrade Class</span>
              </button>
            </div>

            <div className="flex gap-2">
              {(['overview','attendance','marks'] as const).map(t => (
                <button 
                  key={t} 
                  onClick={()=>setDrawerTab(t)} 
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    drawerTab===t ? 'bg-indigo-600 text-white shadow' : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300'
                  }`}
                >
                  {t.charAt(0).toUpperCase()+t.slice(1)}
                </button>
              ))}
            </div>

            {drawerTab === 'overview' && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl"><span className="text-gray-400 text-[10px] block">Gender</span><p className="font-semibold">{selectedStudent.gender}</p></div>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl"><span className="text-gray-400 text-[10px] block">Date of Birth</span><p className="font-semibold">{selectedStudent.dob || 'N/A'}</p></div>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl"><span className="text-gray-400 text-[10px] block">Blood Group</span><p className="font-bold text-rose-600">{selectedStudent.bloodGroup || 'N/A'}</p></div>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl"><span className="text-gray-400 text-[10px] block">Religion &amp; Nationality</span><p className="font-semibold">{selectedStudent.religion || 'Islam'} &bull; {selectedStudent.nationality || 'Bangladeshi'}</p></div>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl"><span className="text-gray-400 text-[10px] block">Birth Registration No.</span><p className="font-mono font-semibold">{selectedStudent.birthRegNo || 'N/A'}</p></div>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl"><span className="text-gray-400 text-[10px] block">Previous School</span><p className="font-semibold">{selectedStudent.prevSchool || 'N/A'}</p></div>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl"><span className="text-gray-400 text-[10px] block">Student Email</span><p className="font-semibold truncate">{selectedStudent.email || 'N/A'}</p></div>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl"><span className="text-gray-400 text-[10px] block">Attendance &amp; Fee Status</span><p className="font-bold text-emerald-600">{selectedStudent.attendance || 0}% <span className="uppercase text-indigo-600 ml-1">({selectedStudent.feeStatus || 'pending'})</span></p></div>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl"><span className="text-gray-400 text-[10px] block">Phone 1 (Primary)</span><p className="font-mono font-semibold">{selectedStudent.phone || selectedStudent.fatherPhone || selectedStudent.guardian?.phone || 'N/A'}</p></div>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl"><span className="text-gray-400 text-[10px] block">Phone 2 (Secondary)</span><p className="font-mono font-semibold">{selectedStudent.secondaryPhone || selectedStudent.motherPhone || 'N/A'}</p></div>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl">
                    <span className="text-gray-400 text-[10px] block">Father&apos;s Name &amp; Occupation</span>
                    <p className="font-semibold">{selectedStudent.fatherName || selectedStudent.guardian?.name || 'N/A'}</p>
                    {(selectedStudent.fatherOccupation || selectedStudent.guardian?.occupation) && (
                      <p className="text-[11px] text-gray-500">{selectedStudent.fatherOccupation || selectedStudent.guardian?.occupation}</p>
                    )}
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl">
                    <span className="text-gray-400 text-[10px] block">Mother&apos;s Name &amp; Occupation</span>
                    <p className="font-semibold">{selectedStudent.motherName || 'N/A'}</p>
                    {selectedStudent.motherOccupation && (
                      <p className="text-[11px] text-gray-500">{selectedStudent.motherOccupation}</p>
                    )}
                  </div>
                  <div className="sm:col-span-2 p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl"><span className="text-gray-400 text-[10px] block">Assigned Class Teacher</span><p className="font-semibold">{selectedStudent.classTeacher || 'N/A'}</p></div>
                  <div className="sm:col-span-2 p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl">
                    <span className="text-gray-400 text-[10px] block">Present &amp; Permanent Address</span>
                    <p className="font-medium">{selectedStudent.address || 'N/A'}</p>
                    {selectedStudent.permanentAddress && selectedStudent.permanentAddress !== selectedStudent.address && (
                      <p className="text-gray-500 mt-0.5">Permanent: {selectedStudent.permanentAddress}</p>
                    )}
                  </div>
                </div>

                {(selectedStudent.promotionHistory || []).length > 0 && (
                  <div className="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300 block">
                      Class Upgrade / Promotion History
                    </span>
                    {selectedStudent.promotionHistory.map((h: any, i: number) => (
                      <div key={i} className="text-[11px] flex items-center justify-between text-gray-700 dark:text-slate-200">
                        <span>
                          Class {h.fromClass}-{h.fromSection} &rarr; <strong>Class {h.toClass}-{h.toSection}</strong> ({h.academicYear})
                        </span>
                        <span className="font-mono text-gray-400">{h.promotedAt}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {drawerTab === 'attendance' && (
              <div tabIndex={0} role="region" aria-label="Student Attendance History" className="responsive-table-wrap">
                <table className="responsive-stack-table w-full text-xs min-w-[350px]">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-slate-800 text-gray-500">
                      <th className="text-left px-3 py-2 font-semibold">Month</th>
                      <th className="px-3 py-2 font-semibold text-center">Present</th>
                      <th className="px-3 py-2 font-semibold text-center">Absent</th>
                      <th className="px-3 py-2 font-semibold text-center">Late</th>
                      <th className="px-3 py-2 font-semibold text-right">Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
                    {(selectedStudent.attendanceMonthly || []).map((m:any,i:number) => (
                      <tr key={i}>
                        <td data-label="Month" className="px-3 py-2 font-semibold">{m.month}</td>
                        <td data-label="Present" className="px-3 py-2 text-center text-emerald-600 font-bold">{m.present}</td>
                        <td data-label="Absent" className="px-3 py-2 text-center text-rose-500 font-bold">{m.absent}</td>
                        <td data-label="Late" className="px-3 py-2 text-center text-amber-500">{m.late}</td>
                        <td data-label="Rate" className="px-3 py-2 text-right font-black">{m.rate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {drawerTab === 'marks' && (
              <div tabIndex={0} role="region" aria-label="Student Marks History" className="responsive-table-wrap">
                <table className="responsive-stack-table w-full text-xs min-w-[350px]">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-slate-800 text-gray-500">
                      <th className="text-left px-3 py-2 font-semibold">Subject</th>
                      <th className="px-3 py-2 font-semibold text-center">Marks</th>
                      <th className="px-3 py-2 font-semibold text-center">Total</th>
                      <th className="px-3 py-2 font-semibold text-right">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
                    {(selectedStudent.marks || []).map((m:any,i:number) => (
                      <tr key={i}>
                        <td data-label="Subject" className="px-3 py-2 font-bold">{m.subject}</td>
                        <td data-label="Marks" className="px-3 py-2 text-center font-bold">{m.marks}</td>
                        <td data-label="Total" className="px-3 py-2 text-center text-gray-400">{m.total}</td>
                        <td data-label="Grade" className="px-3 py-2 text-right"><Badge text={m.grade} color="bg-indigo-100 text-indigo-700" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </ModalOverlay>
      )}

      {/* ─── MODAL: ADD NOTICE ─── */}
      {modal === 'addNotice' && (
        <ModalOverlay onClose={()=>setModal(null)}>
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
              <h2 className="text-base sm:text-lg font-bold text-gray-800 dark:text-slate-100">Create Official Notice</h2>
              <button onClick={()=>setModal(null)} className="p-1 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg text-gray-400">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAddNotice} className="space-y-4 text-xs sm:text-sm">
              <div>
                <label className="text-xs text-gray-500 block mb-1">Notice Title *</label>
                <input required value={newNotice.title} onChange={e=>setNewNotice({...newNotice,title:e.target.value})} className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Category</label>
                  <select value={newNotice.category} onChange={e=>setNewNotice({...newNotice,category:e.target.value})} className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none">
                    <option>Academic</option><option>Examination</option><option>General</option><option>Sports</option><option>Notice</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Priority</label>
                  <select value={newNotice.priority} onChange={e=>setNewNotice({...newNotice,priority:e.target.value})} className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none">
                    <option>High</option><option>Medium</option><option>Low</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs text-gray-500 block mb-1">Detailed Content *</label>
                <textarea required rows={4} value={newNotice.content} onChange={e=>setNewNotice({...newNotice,content:e.target.value})} className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none" />
              </div>
              <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl font-bold shadow">
                Publish Notice
              </button>
            </form>
          </div>
        </ModalOverlay>
      )}

      {/* ─── MODAL: EDIT STANDARD FEE STRUCTURE ─── */}
      {editingFee && (
        <ModalOverlay onClose={() => setEditingFee(null)}>
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
              <h2 className="text-base sm:text-lg font-bold text-gray-800 dark:text-slate-100">
                Edit Standard Fee Structure
              </h2>
              <button
                onClick={() => setEditingFee(null)}
                className="p-1 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg text-gray-400"
              >
                <X size={20} />
              </button>
            </div>
            <form
              onSubmit={async e => {
                e.preventDefault();
                setAdminError(null);
                const d = editingFee.data;
                const updatedRow = {
                  ...d,
                  tuition: Number(d.tuition) || 0,
                  exam: Number(d.exam) || 0,
                  transport: Number(d.transport) || 0,
                  computer: Number(d.computer) || 0,
                  lab: Number(d.lab) || 0,
                  other: Number(d.other) || 0,
                  total:
                    (Number(d.tuition) || 0) +
                    (Number(d.exam) || 0) +
                    (Number(d.transport) || 0) +
                    (Number(d.computer) || 0) +
                    (Number(d.lab) || 0) +
                    (Number(d.other) || 0)
                };
                const updatedList = feeStructures.map((item, idx) =>
                  idx === editingFee.index ? updatedRow : item
                );
                const res = await api.updateFeeStructuresSecure(updatedList);
                if (!res.ok && !res.networkError) {
                  setAdminError(res.message || 'Failed to save fee structure to MongoDB.');
                  return;
                }
                const savedList = res.ok && Array.isArray(res.data) ? res.data : updatedList;
                setFeeStructures(savedList);
                if (typeof window !== 'undefined') {
                  localStorage.setItem('bornomala_fee_structures', JSON.stringify(savedList));
                }
                setEditingFee(null);
                showAdminToast('Fee structure saved to MongoDB!');
              }}
              className="space-y-4 text-xs sm:text-sm"
            >
              <div>
                <label className="text-xs text-gray-500 block mb-1">Class Group *</label>
                <input
                  required
                  value={editingFee.data.classGroup}
                  onChange={e =>
                    setEditingFee({
                      ...editingFee,
                      data: { ...editingFee.data, classGroup: e.target.value }
                    })
                  }
                  className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Tuition Fee (৳)</label>
                  <input
                    type="number"
                    required
                    value={editingFee.data.tuition}
                    onChange={e =>
                      setEditingFee({
                        ...editingFee,
                        data: { ...editingFee.data, tuition: Number(e.target.value) }
                      })
                    }
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Exam Fee (৳)</label>
                  <input
                    type="number"
                    required
                    value={editingFee.data.exam}
                    onChange={e =>
                      setEditingFee({
                        ...editingFee,
                        data: { ...editingFee.data, exam: Number(e.target.value) }
                      })
                    }
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Transport Fee (৳)</label>
                  <input
                    type="number"
                    required
                    value={editingFee.data.transport}
                    onChange={e =>
                      setEditingFee({
                        ...editingFee,
                        data: { ...editingFee.data, transport: Number(e.target.value) }
                      })
                    }
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Computer Fee (৳)</label>
                  <input
                    type="number"
                    value={editingFee.data.computer || 0}
                    onChange={e =>
                      setEditingFee({
                        ...editingFee,
                        data: { ...editingFee.data, computer: Number(e.target.value) }
                      })
                    }
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Lab Fee (৳)</label>
                  <input
                    type="number"
                    value={editingFee.data.lab || 0}
                    onChange={e =>
                      setEditingFee({
                        ...editingFee,
                        data: { ...editingFee.data, lab: Number(e.target.value) }
                      })
                    }
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Other Fee (৳)</label>
                  <input
                    type="number"
                    value={editingFee.data.other || 0}
                    onChange={e =>
                      setEditingFee({
                        ...editingFee,
                        data: { ...editingFee.data, other: Number(e.target.value) }
                      })
                    }
                    className="w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 outline-none"
                  />
                </div>
              </div>

              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl flex items-center justify-between font-bold text-indigo-700 dark:text-indigo-300">
                <span>Calculated Total Base:</span>
                <span className="text-base">
                  ৳
                  {(
                    (Number(editingFee.data.tuition) || 0) +
                    (Number(editingFee.data.exam) || 0) +
                    (Number(editingFee.data.transport) || 0) +
                    (Number(editingFee.data.computer) || 0) +
                    (Number(editingFee.data.lab) || 0) +
                    (Number(editingFee.data.other) || 0)
                  ).toLocaleString()}
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingFee(null)}
                  className="px-4 py-2 rounded-xl text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-xl font-bold shadow flex items-center gap-1.5"
                >
                  <Save size={14} />
                  <span>Save Fee Structure</span>
                </button>
              </div>
            </form>
          </div>
        </ModalOverlay>
      )}

      {/* ─── MODAL: PROMOTE / UPGRADE STUDENT CLASS ─── */}
      {modal === 'promoteStudent' && (
        <ModalOverlay onClose={() => setModal(null)}>
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-gray-800 dark:text-slate-100 flex items-center gap-2">
                  <ArrowUpCircle className="text-emerald-600" size={20} />
                  <span>Upgrade / Promote Student Class</span>
                </h2>
                <p className="text-[11px] text-gray-400">Move selected student(s) to the next academic class &amp; assign new roll</p>
              </div>
              <button onClick={() => setModal(null)} className="p-1 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg text-gray-400">
                <X size={20} />
              </button>
            </div>

            {promoError && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-semibold flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{promoError}</span>
              </div>
            )}

            <form onSubmit={handleConfirmPromote} className="space-y-4 text-xs sm:text-sm">
              {/* Source Class & Section Filter */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-gray-500 block mb-1">Current Class</label>
                    <select
                      value={promoSourceClass}
                      onChange={e => {
                        const cls = e.target.value;
                        const curNum = parseInt(cls, 10);
                        const nextCls = !isNaN(curNum) && curNum < 10 ? String(curNum + 1) : 'Graduated';
                        setPromoSourceClass(cls);
                        setPromoSourceSection('all');
                        setPromoTargetClass(nextCls);
                        const matching = students.filter(s => String(s.class) === cls);
                        setPromoSelectedIds(matching.map(s => s.id));
                      }}
                      className="w-full border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 text-xs font-semibold outline-none"
                    >
                      {classes.map((c: any) => (
                        <option key={c.classId} value={String(c.classId)}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-gray-500 block mb-1">Current Section</label>
                    <select
                      value={promoSourceSection}
                      onChange={e => {
                        const sec = e.target.value;
                        setPromoSourceSection(sec);
                        const matching = students.filter(
                          s => String(s.class) === promoSourceClass && (sec === 'all' || s.section === sec)
                        );
                        setPromoSelectedIds(matching.map(s => s.id));
                      }}
                      className="w-full border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 text-xs font-semibold outline-none"
                    >
                      <option value="all">All Sections</option>
                      {(classes.find(c => String(c.classId) === promoSourceClass)?.sections || ['A', 'B']).map((sec: string) => (
                        <option key={sec} value={sec}>Section {sec}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Selectable Students List */}
                {(() => {
                  const pool = students.filter(
                    s =>
                      String(s.class) === String(promoSourceClass) &&
                      (promoSourceSection === 'all' || s.section === promoSourceSection)
                  );
                  return (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-gray-600 dark:text-slate-300">
                          Choose Students ({promoSelectedIds.length} of {pool.length} selected)
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setPromoSelectedIds(pool.map(s => s.id))}
                            className="text-indigo-600 font-bold hover:underline"
                          >
                            Select All
                          </button>
                          <button
                            type="button"
                            onClick={() => setPromoSelectedIds([])}
                            className="text-gray-500 font-bold hover:underline"
                          >
                            Clear
                          </button>
                        </div>
                      </div>
                      <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                        {pool.length === 0 ? (
                          <p className="text-xs text-gray-400 py-3 text-center">No students in this class/section.</p>
                        ) : (
                          pool.map(st => {
                            const checked = promoSelectedIds.includes(st.id);
                            return (
                              <label
                                key={st.id}
                                className={`flex items-center justify-between p-2 rounded-xl border cursor-pointer text-xs transition ${
                                  checked
                                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                                    : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700'
                                }`}
                              >
                                <div className="flex items-center gap-2.5">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={e => {
                                      if (e.target.checked) {
                                        setPromoSelectedIds(prev => [...prev, st.id]);
                                      } else {
                                        setPromoSelectedIds(prev => prev.filter(id => id !== st.id));
                                      }
                                    }}
                                    className="rounded text-emerald-600"
                                  />
                                  <span className="font-bold text-gray-800 dark:text-slate-100">{st.name}</span>
                                </div>
                                <span className="text-[11px] font-mono text-gray-500">
                                  {st.id} &bull; {st.class}-{st.section} (Roll {st.roll})
                                </span>
                              </label>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Target Class Configuration */}
              <div className="p-3.5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 space-y-3">
                <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  Target Next Class Details
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-gray-600 dark:text-slate-300 block mb-1">
                      Upgrade to Class *
                    </label>
                    <select
                      value={promoTargetClass}
                      onChange={e => setPromoTargetClass(e.target.value)}
                      className="w-full border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 text-xs font-bold outline-none"
                    >
                      {classes.map((c: any) => (
                        <option key={c.classId} value={String(c.classId)}>
                          {c.name}
                        </option>
                      ))}
                      <option value="Graduated">Graduated (Alumni)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-gray-600 dark:text-slate-300 block mb-1">
                      Target Section *
                    </label>
                    <select
                      value={promoTargetSection}
                      onChange={e => setPromoTargetSection(e.target.value)}
                      className="w-full border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 text-xs font-semibold outline-none"
                    >
                      {(classes.find(c => String(c.classId) === String(promoTargetClass))?.sections || ['A', 'B']).map((sec: string) => (
                        <option key={sec} value={sec}>Section {sec}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-gray-600 dark:text-slate-300 block mb-1">
                      New Session Year
                    </label>
                    <input
                      value={promoYear}
                      onChange={e => setPromoYear(e.target.value)}
                      placeholder="2027"
                      className="w-full border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 text-xs font-mono outline-none"
                    />
                  </div>
                </div>

                {promoSelectedIds.length === 1 && (
                  <div>
                    <label className="text-[11px] font-semibold text-gray-600 dark:text-slate-300 block mb-1">
                      New Roll Number (leave blank for auto-assign)
                    </label>
                    <input
                      value={promoNewRoll}
                      onChange={e => setPromoNewRoll(e.target.value)}
                      placeholder="Auto next roll"
                      className="w-full border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2 text-xs outline-none"
                    />
                  </div>
                )}

                <label className="flex items-center gap-2 text-xs text-gray-700 dark:text-slate-300 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={promoResetFees}
                    onChange={e => setPromoResetFees(e.target.checked)}
                    className="rounded text-emerald-600"
                  />
                  <span>Reset fee status to Pending for the new academic session</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="px-4 py-2 rounded-xl text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-bold shadow flex items-center gap-2 text-xs"
                >
                  <ArrowUpCircle size={15} />
                  <span>Confirm Upgrade ({promoSelectedIds.length} Student{promoSelectedIds.length === 1 ? '' : 's'})</span>
                </button>
              </div>
            </form>
          </div>
        </ModalOverlay>
      )}

    </div>
  );
}
