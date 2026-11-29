'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  GraduationCap, Users, Calendar, Award, BookOpen, Clock,
  CheckCircle, AlertCircle, Save, Plus, Search, Filter,
  FileText, ArrowLeft, Menu, X, Bell, ChevronRight, UserCheck,
  CheckCircle2, AlertTriangle, Layers, BarChart3, Shield, Eye, LogOut,
  Printer, Edit3, Lock
} from 'lucide-react';
import {
  api, INITIAL_STUDENTS, INITIAL_CLASSES, INITIAL_NOTICES,
  INITIAL_HOMEWORK, INITIAL_ROUTINE
} from '@/lib/api';

type Tab = 'dashboard' | 'classes' | 'students' | 'attendance' | 'marks' | 'homework' | 'routine' | 'notices' | 'progress';

const SIDEBAR_ITEMS: { key: Tab; label: string; icon: any }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: Layers },
  { key: 'classes', label: 'My Classes', icon: GraduationCap },
  { key: 'students', label: 'My Students', icon: Users },
  { key: 'attendance', label: 'Mark Attendance', icon: UserCheck },
  { key: 'marks', label: 'Marks & Results', icon: Award },
  { key: 'homework', label: 'Homework & Tasks', icon: BookOpen },
  { key: 'routine', label: 'Class Routine', icon: Clock },
  { key: 'notices', label: 'Notices & Circulars', icon: Bell },
  { key: 'progress', label: 'Student Progress', icon: BarChart3 },
];

export default function TeacherPortalPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Teacher Profile Data
  const teacher = {
    id: 'T-01',
    name: 'Mr. Farhan Hossain',
    designation: 'Senior Teacher (Mathematics & Physics)',
    classTeacherOf: 'Class 10 - Section A',
    email: 'farhan.hossain@bornomala.edu.bd',
    phone: '+880 1711-001122',
    avatar: 'FH',
    department: 'Science & Mathematics'
  };

  // State
  const [students, setStudents] = useState<any[]>(INITIAL_STUDENTS);
  const [classes, setClasses] = useState<any[]>(INITIAL_CLASSES);
  const [homeworkList, setHomeworkList] = useState<any[]>(INITIAL_HOMEWORK);
  const [notices, setNotices] = useState<any[]>(INITIAL_NOTICES);

  // Filters (All classes & sections available so teachers teaching multiple classes can switch freely)
  const [selectedClass, setSelectedClass] = useState('10');
  const [selectedSection, setSelectedSection] = useState('A');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudentForModal, setSelectedStudentForModal] = useState<any | null>(null);

  const activeClassObj = classes.find(c => c.classId === selectedClass);
  const availableSections: string[] = activeClassObj?.sections?.length ? activeClassObj.sections : ['A', 'B'];

  // Attendance Worksheet State (Keyed by date_class_section)
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [savedAttendanceSheets, setSavedAttendanceSheets] = useState<Record<string, Record<string, 'P' | 'A' | 'L' | 'E'>>>({});
  const [attendanceMap, setAttendanceMap] = useState<Record<string, 'P' | 'A' | 'L' | 'E'>>({
    'BIS-2026-001': 'P',
    'BIS-2026-002': 'P',
    'BIS-2026-003': 'A',
    'BIS-2026-004': 'P',
    'BIS-2026-005': 'P',
    'BIS-2026-006': 'L',
    'BIS-2026-007': 'P',
    'BIS-2026-009': 'P',
    'BIS-2026-024': 'P'
  });

  // Marks Entry Worksheet State (Class Test, Half-Yearly, Annual with Save & Edit)
  type ExamType = 'Class Test' | 'Half-Yearly' | 'Annual';
  type SavedMarksEntry = { maxMarks: number; scores: Record<string, number>; savedAt: string };

  const [marksExamType, setMarksExamType] = useState<ExamType>('Half-Yearly');
  const [marksSubject, setMarksSubject] = useState('Mathematics');
  const [maxMarksInput, setMaxMarksInput] = useState<number>(100);
  const [savedMarksStore, setSavedMarksStore] = useState<Record<string, SavedMarksEntry>>({
    '10-A__Mathematics__Half-Yearly': {
      maxMarks: 100,
      scores: { 'BIS-2026-001': 96, 'BIS-2026-002': 98 },
      savedAt: 'Initial Record'
    },
    '10-A__Mathematics__Class Test': {
      maxMarks: 20,
      scores: { 'BIS-2026-001': 19, 'BIS-2026-002': 20 },
      savedAt: 'Initial Record'
    }
  });
  const [draftMarksMap, setDraftMarksMap] = useState<Record<string, number>>({});
  const [isEditingMarks, setIsEditingMarks] = useState<boolean>(false);

  // New Homework Form State
  const [hwModalOpen, setHwModalOpen] = useState(false);
  const [newHwTitle, setNewHwTitle] = useState('');
  const [newHwSubject, setNewHwSubject] = useState('Mathematics');
  const [newHwClass, setNewHwClass] = useState('10');
  const [newHwSection, setNewHwSection] = useState('A');
  const [newHwDueDate, setNewHwDueDate] = useState('');
  const [newHwDesc, setNewHwDesc] = useState('');
  const [routines, setRoutines] = useState<Record<string, any[]>>(INITIAL_ROUTINE);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const session = localStorage.getItem('bornomala_auth_session');
      if (!session) {
        router.push('/login');
        return;
      }
      try {
        const savedRoutines = localStorage.getItem('bornomala_routines');
        if (savedRoutines) setRoutines(JSON.parse(savedRoutines));
        const savedClasses = localStorage.getItem('bornomala_classes');
        if (savedClasses) setClasses(JSON.parse(savedClasses));
        const savedMarks = localStorage.getItem('bornomala_teacher_marks');
        if (savedMarks) setSavedMarksStore(JSON.parse(savedMarks));
        const savedAtt = localStorage.getItem('bornomala_attendance_sheets');
        if (savedAtt) setSavedAttendanceSheets(JSON.parse(savedAtt));
      } catch (e) {
        console.error(e);
      }
    }
    const syncTeacherData = async () => {
      const [stuRes, clsRes, hwRes, ntcRes, rtnRes] = await Promise.all([
        api.getStudentsSecure(),
        api.getClassesSecure(),
        api.getHomeworkSecure(),
        api.getNoticesSecure(),
        api.getRoutinesSecure()
      ]);
      if (stuRes.ok && Array.isArray(stuRes.data)) {
        setStudents(stuRes.data);
      }
      if (clsRes.ok && Array.isArray(clsRes.data) && clsRes.data.length > 0) {
        setClasses(clsRes.data);
      }
      if (hwRes.ok && Array.isArray(hwRes.data)) {
        setHomeworkList(hwRes.data);
      }
      if (ntcRes.ok && Array.isArray(ntcRes.data)) {
        setNotices(ntcRes.data);
      }
      if (rtnRes.ok && rtnRes.data && typeof rtnRes.data === 'object') {
        setRoutines({ ...INITIAL_ROUTINE, ...rtnRes.data });
      }
    };
    syncTeacherData();
  }, [router]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSidebarOpen(false);
        setHwModalOpen(false);
        setSelectedStudentForModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Filter students for active class
  const classStudents = useMemo(() => {
    return students.filter(s => {
      const matchClass = s.class === selectedClass;
      const matchSection = !selectedSection || selectedSection === 'all' || s.section === selectedSection;
      const matchSearch = !searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase()) || s.roll.includes(searchQuery);
      return matchClass && matchSection && matchSearch;
    });
  }, [students, selectedClass, selectedSection, searchQuery]);

  // Attendance toggles (Per date + class + section)
  const attSheetKey = `${attendanceDate}__${selectedClass}__${selectedSection}`;

  const getStudentAttStatus = (sId: string): 'P' | 'A' | 'L' | 'E' => {
    return savedAttendanceSheets[attSheetKey]?.[sId] || attendanceMap[sId] || 'P';
  };

  const setStudentStatus = (sId: string, status: 'P' | 'A' | 'L' | 'E') => {
    setAttendanceMap(prev => ({ ...prev, [sId]: status }));
    setSavedAttendanceSheets(prev => ({
      ...prev,
      [attSheetKey]: { ...(prev[attSheetKey] || {}), [sId]: status }
    }));
  };

  const markAllStatus = (status: 'P' | 'A' | 'L' | 'E') => {
    const updatedSheet: Record<string, 'P' | 'A' | 'L' | 'E'> = { ...(savedAttendanceSheets[attSheetKey] || {}) };
    classStudents.forEach(st => {
      updatedSheet[st.id] = status;
    });
    setAttendanceMap(prev => ({ ...prev, ...updatedSheet }));
    setSavedAttendanceSheets(prev => ({ ...prev, [attSheetKey]: updatedSheet }));
    showToast(`Marked all students as '${status === 'P' ? 'Present' : status === 'A' ? 'Absent' : status}'`);
  };

  const handleSaveAttendance = async () => {
    const sheetData: Record<string, 'P' | 'A' | 'L' | 'E'> = { ...(savedAttendanceSheets[attSheetKey] || {}) };
    classStudents.forEach(st => {
      if (!sheetData[st.id]) sheetData[st.id] = getStudentAttStatus(st.id);
    });
    const nextSheets = { ...savedAttendanceSheets, [attSheetKey]: sheetData };
    setSavedAttendanceSheets(nextSheets);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_attendance_sheets', JSON.stringify(nextSheets));
    }
    const statusMap: Record<string, string> = { P: 'Present', A: 'Absent', L: 'Late', E: 'Excused' };
    const res = await api.createAttendanceSecure({
      date: attendanceDate,
      class: selectedClass,
      section: selectedSection,
      records: classStudents.map(st => ({
        studentId: st.id,
        studentName: st.name,
        class: selectedClass,
        section: selectedSection,
        date: attendanceDate,
        status: statusMap[sheetData[st.id]] || 'Present'
      }))
    });
    if (!res.ok && !res.networkError) {
      alert(res.message || 'Failed to save attendance to MongoDB.');
      return;
    }
    showToast(`Attendance for Class ${selectedClass}-${selectedSection} saved to MongoDB for ${attendanceDate}!`);
  };

  // Marks Grade Calculation (Percentage-aware so Class Test out of 20/25/50 works cleanly)
  const getGrade = (marks: number, maxMarks = 100) => {
    const pct = maxMarks > 0 ? (marks / maxMarks) * 100 : 0;
    if (pct >= 80) return { grade: 'A+', point: '5.0', color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40' };
    if (pct >= 70) return { grade: 'A', point: '4.0', color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/40' };
    if (pct >= 60) return { grade: 'A-', point: '3.5', color: 'text-teal-600 bg-teal-50 dark:bg-teal-950/40' };
    if (pct >= 50) return { grade: 'B', point: '3.0', color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/40' };
    if (pct >= 40) return { grade: 'C', point: '2.0', color: 'text-orange-600 bg-orange-50 dark:bg-orange-950/40' };
    if (pct >= 33) return { grade: 'D', point: '1.0', color: 'text-purple-600 bg-purple-50 dark:bg-purple-950/40' };
    return { grade: 'F', point: '0.0', color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/40' };
  };

  const marksKey = `${selectedClass}-${selectedSection}__${marksSubject}__${marksExamType}`;
  const currentSavedRecord = savedMarksStore[marksKey];
  const canEditMarks = !currentSavedRecord || isEditingMarks;
  const effectiveMaxMarks = currentSavedRecord && !isEditingMarks ? currentSavedRecord.maxMarks : maxMarksInput;

  const getStudentMarkValue = (sId: string): number => {
    if (isEditingMarks && draftMarksMap[sId] !== undefined) return draftMarksMap[sId];
    if (currentSavedRecord?.scores[sId] !== undefined) return currentSavedRecord.scores[sId];
    if (draftMarksMap[sId] !== undefined) return draftMarksMap[sId];
    return marksExamType === 'Class Test' ? 16 : 80;
  };

  const handleExamTypeChange = (nextExam: ExamType) => {
    setMarksExamType(nextExam);
    setIsEditingMarks(false);
    setDraftMarksMap({});
    const nextKey = `${selectedClass}-${selectedSection}__${marksSubject}__${nextExam}`;
    if (savedMarksStore[nextKey]) {
      setMaxMarksInput(savedMarksStore[nextKey].maxMarks);
    } else {
      setMaxMarksInput(nextExam === 'Class Test' ? 20 : 100);
    }
  };

  const handleStartEditMarks = () => {
    if (currentSavedRecord) {
      setDraftMarksMap({ ...currentSavedRecord.scores });
      setMaxMarksInput(currentSavedRecord.maxMarks);
    }
    setIsEditingMarks(true);
  };

  const handleSaveMarks = async () => {
    const scoresToSave: Record<string, number> = {};
    classStudents.forEach(st => {
      const val = getStudentMarkValue(st.id);
      scoresToSave[st.id] = Math.min(Math.max(0, Number(val) || 0), effectiveMaxMarks);
    });
    const entry: SavedMarksEntry = {
      maxMarks: Number(effectiveMaxMarks) || 100,
      scores: scoresToSave,
      savedAt: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    };
    const nextStore = { ...savedMarksStore, [marksKey]: entry };
    setSavedMarksStore(nextStore);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bornomala_teacher_marks', JSON.stringify(nextStore));
    }
    const res = await api.createResultSecure({
      class: selectedClass,
      section: selectedSection,
      subject: marksSubject,
      examType: marksExamType,
      maxMarks: entry.maxMarks,
      scores: scoresToSave
    });
    if (!res.ok && !res.networkError) {
      alert(res.message || 'Failed to save marks to MongoDB.');
      return;
    }
    setIsEditingMarks(false);
    setDraftMarksMap({});
    showToast(`${marksSubject} (${marksExamType}) marks for Class ${selectedClass}-${selectedSection} saved to MongoDB!`);
  };

  const handlePrintMarks = (mode: 'single' | 'combined') => {
    const printWin = window.open('', '_blank', 'width=960,height=720');
    if (!printWin) {
      window.print();
      return;
    }

    const todayStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const secLabel = selectedSection === 'all' ? 'All Sections' : `Section ${selectedSection}`;

    let tableHeader = '';
    let tableRows = '';

    if (mode === 'single') {
      tableHeader = `
        <tr>
          <th>Roll</th>
          <th>Student Name</th>
          <th>Student ID</th>
          <th class="num">Marks (Out of ${effectiveMaxMarks})</th>
          <th class="num">Percentage</th>
          <th class="center">Grade</th>
          <th class="center">GPA</th>
          <th>Remarks</th>
        </tr>
      `;
      tableRows = classStudents.map(st => {
        const m = getStudentMarkValue(st.id);
        const pct = effectiveMaxMarks > 0 ? ((m / effectiveMaxMarks) * 100).toFixed(1) : '0.0';
        const g = getGrade(m, effectiveMaxMarks);
        const remark = Number(pct) >= 80 ? 'Outstanding' : Number(pct) >= 70 ? 'Very Good' : Number(pct) >= 60 ? 'Satisfactory' : Number(pct) >= 33 ? 'Passed' : 'Needs Improvement';
        return `
          <tr>
            <td class="mono">${st.roll}</td>
            <td><strong>${st.name}</strong></td>
            <td class="mono">${st.id}</td>
            <td class="num"><strong>${m}</strong> / ${effectiveMaxMarks}</td>
            <td class="num">${pct}%</td>
            <td class="center"><strong>${g.grade}</strong></td>
            <td class="center mono">${g.point}</td>
            <td>${remark}</td>
          </tr>
        `;
      }).join('');
    } else {
      const ctKey = `${selectedClass}-${selectedSection}__${marksSubject}__Class Test`;
      const hyKey = `${selectedClass}-${selectedSection}__${marksSubject}__Half-Yearly`;
      const anKey = `${selectedClass}-${selectedSection}__${marksSubject}__Annual`;

      const ctRec = savedMarksStore[ctKey];
      const hyRec = savedMarksStore[hyKey];
      const anRec = savedMarksStore[anKey];

      const ctMax = ctRec?.maxMarks || 20;
      const hyMax = hyRec?.maxMarks || 100;
      const anMax = anRec?.maxMarks || 100;

      tableHeader = `
        <tr>
          <th>Roll</th>
          <th>Student Name</th>
          <th>ID</th>
          <th class="num">Class Test (/${ctMax})</th>
          <th class="num">Half-Yearly (/${hyMax})</th>
          <th class="num">Annual Exam (/${anMax})</th>
          <th class="num">Combined Total</th>
          <th class="num">Avg %</th>
          <th class="center">Overall Grade</th>
        </tr>
      `;

      tableRows = classStudents.map(st => {
        const ctVal = ctRec?.scores[st.id] ?? (marksExamType === 'Class Test' ? getStudentMarkValue(st.id) : null);
        const hyVal = hyRec?.scores[st.id] ?? (marksExamType === 'Half-Yearly' ? getStudentMarkValue(st.id) : null);
        const anVal = anRec?.scores[st.id] ?? (marksExamType === 'Annual' ? getStudentMarkValue(st.id) : null);

        let sumObtained = 0;
        let sumMax = 0;
        if (ctVal !== null) { sumObtained += ctVal; sumMax += ctMax; }
        if (hyVal !== null) { sumObtained += hyVal; sumMax += hyMax; }
        if (anVal !== null) { sumObtained += anVal; sumMax += anMax; }

        const avgPct = sumMax > 0 ? (sumObtained / sumMax) * 100 : 0;
        const g = getGrade(sumObtained, sumMax || 100);

        return `
          <tr>
            <td class="mono">${st.roll}</td>
            <td><strong>${st.name}</strong></td>
            <td class="mono">${st.id}</td>
            <td class="num">${ctVal !== null ? ctVal : '-'}</td>
            <td class="num">${hyVal !== null ? hyVal : '-'}</td>
            <td class="num">${anVal !== null ? anVal : '-'}</td>
            <td class="num"><strong>${sumMax > 0 ? `${sumObtained} / ${sumMax}` : '-'}</strong></td>
            <td class="num">${sumMax > 0 ? `${avgPct.toFixed(1)}%` : '-'}</td>
            <td class="center"><strong>${sumMax > 0 ? `${g.grade} (${g.point})` : '-'}</strong></td>
          </tr>
        `;
      }).join('');
    }

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Bornomala Ideal School - Marks &amp; Results Sheet</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; padding: 32px; color: #1e293b; max-width: 920px; margin: 0 auto; }
          .header { text-align: center; border-bottom: 3px solid #1e3a8a; padding-bottom: 14px; margin-bottom: 20px; }
          .header h1 { margin: 0; font-size: 22px; color: #0f2e5a; }
          .header p { margin: 4px 0 0; font-size: 12px; color: #475569; }
          .meta { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px 16px; font-size: 12px; margin-bottom: 18px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
          th { background: #eef2ff; color: #1e3a8a; font-weight: 700; }
          .num { text-align: right; font-family: monospace; }
          .center { text-align: center; }
          .mono { font-family: monospace; }
          .footer { margin-top: 48px; display: flex; justify-content: space-between; font-size: 12px; color: #475569; }
          .sig { border-top: 1px solid #64748b; padding-top: 6px; width: 190px; text-align: center; }
          @media print { body { padding: 12px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Bornomala Ideal School (বর্ণমালা আইডিয়াল স্কুল)</h1>
          <p>Mahadibag, Gonjopara Road, Khagrachari Sadar, Khagrachari - 4400 &bull; EIIN: 134215 &bull; Official Academic Evaluation Report</p>
        </div>
        <div class="meta">
          <div><strong>Class:</strong> Class ${selectedClass} (${secLabel})</div>
          <div><strong>Subject:</strong> ${marksSubject}</div>
          <div><strong>Report Type:</strong> ${mode === 'single' ? `${marksExamType} Examination` : 'Combined (Class Test + Half-Yearly + Annual)'}</div>
          <div><strong>Faculty:</strong> ${teacher.name}</div>
          <div><strong>Date:</strong> ${todayStr}</div>
        </div>
        <table>
          <thead>${tableHeader}</thead>
          <tbody>${tableRows || '<tr><td colspan="9" class="center">No students found in selected class/section.</td></tr>'}</tbody>
        </table>
        <div class="footer">
          <div class="sig">Subject Teacher (${teacher.name})</div>
          <div class="sig">Exam Controller / Principal</div>
        </div>
        <script>window.onload = function() { window.focus(); window.print(); };</script>
      </body>
      </html>
    `);
    printWin.document.close();
  };

  const handleCreateHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHwTitle || !newHwDueDate) {
      alert('Please fill required fields.');
      return;
    }
    const newHw = {
      id: `HW-${Date.now().toString().slice(-5)}`,
      title: newHwTitle,
      subject: newHwSubject,
      class: newHwClass,
      section: newHwSection,
      teacherId: teacher.id,
      teacherName: teacher.name,
      dueDate: newHwDueDate,
      description: newHwDesc || newHwTitle,
      status: 'Active',
      submissions: []
    };
    const res = await api.createHomeworkSecure(newHw);
    if (!res.ok && !res.networkError) {
      alert(res.message || 'Failed to save homework to MongoDB.');
      return;
    }
    const created = res.ok && res.data ? res.data : newHw;
    setHomeworkList([created, ...homeworkList]);
    setHwModalOpen(false);
    setNewHwTitle('');
    setNewHwDesc('');
    showToast('New homework saved to MongoDB!');
  };

  return (
    <div className="flex min-h-dvh bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans">
      
      {/* ─── TOAST NOTIFICATION ─────────────────────────────────────── */}
      {toastMessage && (
        <div className="fixed top-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-50 bg-indigo-600 text-white px-4 sm:px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-fade-in">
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
      <aside id="teacher-sidebar" className={`fixed inset-y-0 left-0 z-40 w-64 max-w-[80dvw] md:max-w-none h-[100svh] bg-slate-900 text-white flex flex-col transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 border-r border-slate-800`}>
        {/* Brand */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-500 flex items-center justify-center font-black text-white text-lg shadow-lg">
              👨‍🏫
            </div>
            <div>
              <div className="font-bold text-sm tracking-wide">Bornomala Faculty</div>
              <div className="text-[11px] text-indigo-400 font-mono">Academic Portal</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Teacher Profile Card */}
        <div className="p-4 mx-3 my-3 bg-slate-800/80 rounded-2xl border border-slate-700/60 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center font-bold text-white text-sm shadow">
            {teacher.avatar}
          </div>
          <div className="overflow-hidden">
            <div className="text-xs font-bold truncate">{teacher.name}</div>
            <div className="text-[10px] text-indigo-300 truncate">Class Teacher: 10-A</div>
            <div className="text-[9px] text-slate-400 truncate">{teacher.department}</div>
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
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/30'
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
            onClick={() => {
              if (typeof window !== 'undefined') {
                localStorage.removeItem('bornomala_auth_session');
                localStorage.removeItem('bornomala_token');
              }
              router.push('/login');
            }}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 rounded-xl text-xs text-rose-300 hover:text-rose-200 font-bold transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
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
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 sm:px-4 md:px-8 py-3 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={sidebarOpen}
              aria-controls="teacher-sidebar"
              className="md:hidden shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 min-w-0">
                <span className="truncate">Teacher Academic Desk</span>
                <span className="hidden sm:inline-flex shrink-0 text-xs font-normal text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 px-2.5 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-800">
                  Senior Faculty
                </span>
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block truncate">
                Mathematics &amp; Physics Department &bull; Class 10 Wing
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => { setTab('attendance'); }}
              className="flex items-center gap-1.5 sm:gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3 sm:px-3.5 min-h-[40px] rounded-xl transition shadow-sm"
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">Attendance</span>
              <span className="hidden sm:inline">Mark Today&apos;s Attendance</span>
            </button>
            <button
              type="button"
              onClick={() => { setHwModalOpen(true); }}
              aria-label="Give Homework"
              className="flex items-center gap-1.5 sm:gap-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold px-2.5 sm:px-3 min-h-[40px] rounded-xl transition"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Give Homework</span>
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
              
              {/* Today's Schedule Banner */}
              <div className="bg-gradient-to-r from-indigo-900 to-slate-900 text-white p-6 md:p-8 rounded-3xl shadow-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">Good Morning, Teacher</span>
                    <h2 className="text-2xl font-bold mt-1">Welcome back, {teacher.name}!</h2>
                    <p className="text-xs text-slate-300 mt-1">
                      You have 4 teaching periods scheduled for today. First period begins at 8:00 AM in Room 302.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 bg-indigo-800/60 border border-indigo-700/60 px-4 py-2 rounded-2xl text-xs font-mono">
                    <Clock className="w-4 h-4 text-indigo-300" />
                    <span>BST Dhaka Time: Today</span>
                  </div>
                </div>

                {/* Today's Timeline Pills */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2">
                  <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-2xl border border-white/10">
                    <span className="text-[10px] uppercase font-bold text-emerald-400">Period 1 &bull; 8:00 - 8:45 AM</span>
                    <div className="font-bold text-sm mt-0.5">Higher Mathematics</div>
                    <div className="text-xs text-slate-300">Class 10-A &bull; Room 302</div>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-2xl border border-white/10">
                    <span className="text-[10px] uppercase font-bold text-emerald-400">Period 3 &bull; 9:30 - 10:15 AM</span>
                    <div className="font-bold text-sm mt-0.5">General Mathematics</div>
                    <div className="text-xs text-slate-300">Class 10-B &bull; Room 303</div>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-2xl border border-white/10">
                    <span className="text-[10px] uppercase font-bold text-amber-400">Period 4 &bull; 10:30 - 11:15 AM</span>
                    <div className="font-bold text-sm mt-0.5">Physics Theory</div>
                    <div className="text-xs text-slate-300">Class 9-A &bull; Room 205</div>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-2xl border border-white/10">
                    <span className="text-[10px] uppercase font-bold text-indigo-300">Period 7 &bull; 12:45 - 1:30 PM</span>
                    <div className="font-bold text-sm mt-0.5">Lab Practical (Physics)</div>
                    <div className="text-xs text-slate-300">Class 10-A &bull; Lab 2</div>
                  </div>
                </div>
              </div>

              {/* Quick Stat Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Class 10-A Strength</span>
                    <Users className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-slate-100">42 Students</div>
                  <div className="text-[11px] text-slate-500 mt-1">Class Teacher Assignment</div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Today Attendance</span>
                    <UserCheck className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-2xl font-black text-emerald-600">95.2%</div>
                  <div className="text-[11px] text-slate-500 mt-1">40 Present &bull; 2 Absent</div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Active Homework</span>
                    <BookOpen className="w-4 h-4 text-amber-600" />
                  </div>
                  <div className="text-2xl font-black text-amber-600">3 Tasks</div>
                  <div className="text-[11px] text-slate-500 mt-1">Due this week</div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Half-Yearly Avg</span>
                    <Award className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="text-2xl font-black text-blue-600">89.4%</div>
                  <div className="text-[11px] text-slate-500 mt-1">Math &amp; Physics Department</div>
                </div>
              </div>

              {/* 2-Column: Recent Homework & Notices */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Left 7 cols: Active Homework Assignments */}
                <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-slate-800 dark:text-slate-100">Assigned Homework &amp; Tasks</h3>
                      <p className="text-xs text-slate-400">Recent assignments given to your classes</p>
                    </div>
                    <button
                      onClick={() => setHwModalOpen(true)}
                      className="text-xs font-bold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 hover:bg-indigo-100 px-3 py-1.5 rounded-xl transition flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>New Task</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {homeworkList.map((hw, idx) => (
                      <div key={idx} className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 space-y-2">
                        <div className="flex items-start justify-between">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-md">
                              {hw.subject} &bull; Class {hw.class} ({hw.section || 'All'})
                            </span>
                            <h4 className="font-bold text-xs text-slate-800 dark:text-slate-100 mt-1">{hw.title}</h4>
                          </div>
                          <span className="text-[10px] font-bold text-amber-600 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded-full">
                            Due: {hw.dueDate}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{hw.description}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right 5 cols: Staff Circulars & Notices */}
                <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-slate-800 dark:text-slate-100">Faculty Notices</h3>
                      <p className="text-xs text-slate-400">Official administration circulars</p>
                    </div>
                    <button
                      onClick={() => setTab('notices')}
                      className="text-xs font-bold text-indigo-600 hover:underline"
                    >
                      All ({notices.length})
                    </button>
                  </div>

                  <div className="space-y-3">
                    {notices.slice(0, 3).map((n, idx) => (
                      <div key={idx} className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-indigo-600">{n.category}</span>
                          <span className="text-slate-400">{n.date}</span>
                        </div>
                        <div className="font-bold text-xs text-slate-800 dark:text-slate-100">{n.title}</div>
                        <p className="text-[11px] text-slate-500 line-clamp-2">{n.content}</p>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 2: MY CLASSES
              ══════════════════════════════════════════════════════════ */}
          {tab === 'classes' && (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div>
                <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">My Assigned Teaching Classes</h3>
                <p className="text-xs text-slate-400">Class teacher in-charge and specialized subject assignments</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Class 10-A Card (In-charge) */}
                <div className="p-6 bg-gradient-to-br from-indigo-50 to-indigo-100/50 dark:from-indigo-950/40 dark:to-slate-900 rounded-3xl border border-indigo-200 dark:border-indigo-800 space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-white bg-indigo-600 px-2.5 py-0.5 rounded-full">
                        Class Teacher Role
                      </span>
                      <h4 className="text-lg font-black text-slate-800 dark:text-slate-100 mt-2">Class 10 - Section A</h4>
                      <p className="text-xs text-slate-500">Science Stream &bull; Room 302</p>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Total Enrolled:</span>
                      <span className="font-bold">42 Students</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Subjects Taught:</span>
                      <span className="font-bold">Mathematics, Physics</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Weekly Classes:</span>
                      <span className="font-bold">12 Periods</span>
                    </div>
                  </div>

                  <div className="pt-2 flex gap-2">
                    <button
                      onClick={() => { setSelectedClass('10'); setSelectedSection('A'); setTab('attendance'); }}
                      className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition"
                    >
                      Attendance
                    </button>
                    <button
                      onClick={() => { setSelectedClass('10'); setSelectedSection('A'); setTab('students'); }}
                      className="py-2 px-3 border border-indigo-300 dark:border-indigo-700 hover:bg-white rounded-xl text-xs font-bold transition"
                    >
                      Students
                    </button>
                  </div>
                </div>

                {/* Class 10-B Card */}
                <div className="p-6 bg-slate-50 dark:bg-slate-800/60 rounded-3xl border border-slate-200 dark:border-slate-700 space-y-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 bg-slate-200 dark:bg-slate-700 px-2.5 py-0.5 rounded-full">
                      Subject Faculty
                    </span>
                    <h4 className="text-lg font-black text-slate-800 dark:text-slate-100 mt-2">Class 10 - Section B</h4>
                    <p className="text-xs text-slate-500">General Stream &bull; Room 303</p>
                  </div>

                  <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Total Enrolled:</span>
                      <span className="font-bold">40 Students</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Subjects Taught:</span>
                      <span className="font-bold">Higher Mathematics</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Weekly Classes:</span>
                      <span className="font-bold">6 Periods</span>
                    </div>
                  </div>

                  <div className="pt-2 flex gap-2">
                    <button
                      onClick={() => { setSelectedClass('10'); setSelectedSection('B'); setTab('marks'); }}
                      className="flex-1 py-2 bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition"
                    >
                      Enter Marks
                    </button>
                  </div>
                </div>

                {/* Class 9-A Card */}
                <div className="p-6 bg-slate-50 dark:bg-slate-800/60 rounded-3xl border border-slate-200 dark:border-slate-700 space-y-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 bg-slate-200 dark:bg-slate-700 px-2.5 py-0.5 rounded-full">
                      Subject Faculty
                    </span>
                    <h4 className="text-lg font-black text-slate-800 dark:text-slate-100 mt-2">Class 9 - Section A</h4>
                    <p className="text-xs text-slate-500">Science Stream &bull; Room 205</p>
                  </div>

                  <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Total Enrolled:</span>
                      <span className="font-bold">38 Students</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Subjects Taught:</span>
                      <span className="font-bold">General Science</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Weekly Classes:</span>
                      <span className="font-bold">5 Periods</span>
                    </div>
                  </div>

                  <div className="pt-2 flex gap-2">
                    <button
                      onClick={() => { setSelectedClass('9'); setSelectedSection('A'); setTab('attendance'); }}
                      className="flex-1 py-2 bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition"
                    >
                      Class Records
                    </button>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 3: MY STUDENTS DIRECTORY
              ══════════════════════════════════════════════════════════ */}
          {tab === 'students' && (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Students in My Assigned Classes</h3>
                  <p className="text-xs text-slate-400">View student contacts, guardian information, and attendance</p>
                </div>

                <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                  <div className="relative w-full sm:w-56">
                    <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search student..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <select
                    value={selectedClass}
                    onChange={e => { setSelectedClass(e.target.value); setIsEditingMarks(false); }}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold outline-none"
                  >
                    {classes.map(c => (
                      <option key={c.classId} value={c.classId}>{c.name}</option>
                    ))}
                  </select>

                  <select
                    value={selectedSection}
                    onChange={e => { setSelectedSection(e.target.value); setIsEditingMarks(false); }}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold outline-none"
                  >
                    <option value="all">All Sections</option>
                    {availableSections.map(sec => (
                      <option key={sec} value={sec}>Section {sec}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Table */}
              <div className="responsive-table-wrap overflow-x-auto -mx-2 sm:mx-0" tabIndex={0} role="region" aria-label="My students list">
                <table className="responsive-stack-table w-full text-left text-xs min-w-[550px]">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold">
                      <th className="py-3">Roll #</th>
                      <th className="py-3">Student Name</th>
                      <th className="py-3">Student ID</th>
                      <th className="py-3">Class &amp; Section</th>
                      <th className="py-3">Guardian Name &amp; Contact</th>
                      <th className="py-3">Attendance</th>
                      <th className="py-3 text-right">Profile</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {classStudents.map(st => (
                      <tr key={st.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                        <td data-label="Roll #" className="py-3.5 font-bold font-mono text-indigo-600">{st.roll}</td>
                        <td data-label="Student Name" className="py-3.5 font-bold text-slate-800 dark:text-slate-100 flex items-center justify-end sm:justify-start gap-2">
                          <div className="w-7 h-7 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0" style={{ backgroundColor: st.avatarColor || '#4f46e5' }}>
                            {st.avatarInitial || st.name.slice(0, 2).toUpperCase()}
                          </div>
                          <span>{st.name}</span>
                        </td>
                        <td data-label="Student ID" className="py-3.5 font-mono text-slate-500">{st.id}</td>
                        <td data-label="Class" className="py-3.5 text-slate-600 dark:text-slate-300">Class {st.class}-{st.section}</td>
                        <td data-label="Guardian" className="py-3.5">
                          <div className="font-semibold text-slate-800 dark:text-slate-200">{st.guardian?.name || 'N/A'}</div>
                          <div className="text-[11px] text-slate-400">{st.guardian?.phone || st.phone}</div>
                        </td>
                        <td data-label="Attendance" className="py-3.5 font-bold text-emerald-600">{st.attendance || 95}%</td>
                        <td data-label="Profile" className="py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedStudentForModal(st)}
                            className="px-3 py-1.5 min-h-[36px] bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-lg font-bold text-xs transition inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 4: ATTENDANCE WORKSHEET
              ══════════════════════════════════════════════════════════ */}
          {tab === 'attendance' && (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              
              {/* Controls Header */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <UserCheck className="w-5 h-5 text-indigo-600" />
                    <span>Daily Attendance Worksheet</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Mark Present (P), Absent (A), Late (L), or Excused Leave (E)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div>
                    <input
                      type="date"
                      value={attendanceDate}
                      onChange={e => setAttendanceDate(e.target.value)}
                      className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold outline-none"
                    />
                  </div>

                  <select
                    value={selectedClass}
                    onChange={e => setSelectedClass(e.target.value)}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold outline-none"
                  >
                    {classes.map(c => (
                      <option key={c.classId} value={c.classId}>{c.name}</option>
                    ))}
                  </select>

                  <select
                    value={selectedSection}
                    onChange={e => setSelectedSection(e.target.value)}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold outline-none"
                  >
                    <option value="all">All Sections</option>
                    {availableSections.map(sec => (
                      <option key={sec} value={sec}>Section {sec}</option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => markAllStatus('P')}
                      className="px-3 py-2 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-xl transition"
                    >
                      ✓ All Present
                    </button>
                    <button
                      onClick={handleSaveAttendance}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Sheet</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Attendance Table */}
              <div className="responsive-table-wrap overflow-x-auto -mx-2 sm:mx-0" tabIndex={0} role="region" aria-label="Attendance worksheet">
                <table className="responsive-stack-table w-full text-left text-xs min-w-[550px]">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold">
                      <th className="py-3">Roll</th>
                      <th className="py-3">Student Name</th>
                      <th className="py-3">ID</th>
                      <th className="py-3 text-center">Status Selection (P / A / L / E)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {classStudents.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="stack-cell py-8 text-center text-slate-400">
                          No students found in Class {selectedClass} ({selectedSection === 'all' ? 'All Sections' : `Section ${selectedSection}`}). Try selecting All Sections or another class.
                        </td>
                      </tr>
                    ) : (
                    classStudents.map(st => {
                      const currentStatus = getStudentAttStatus(st.id);
                      return (
                        <tr key={st.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition">
                          <td data-label="Roll" className="py-3 font-mono font-bold text-indigo-600">{st.roll}</td>
                          <td data-label="Student Name" className="py-3 font-bold text-slate-800 dark:text-slate-100">{st.name}</td>
                          <td data-label="Student ID" className="py-3 font-mono text-slate-400">{st.id}</td>
                          <td data-label="Status (P/A/L/E)" className="py-3">
                            <div className="flex items-center justify-end sm:justify-center gap-2">
                              {(['P', 'A', 'L', 'E'] as const).map(sCode => {
                                const active = currentStatus === sCode;
                                return (
                                  <button
                                    type="button"
                                    key={sCode}
                                    onClick={() => setStudentStatus(st.id, sCode)}
                                    className={`w-10 h-10 sm:w-9 sm:h-8 rounded-xl font-bold text-xs transition flex items-center justify-center ${
                                      active
                                        ? sCode === 'P' ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/30' :
                                          sCode === 'A' ? 'bg-rose-600 text-white shadow-md shadow-rose-900/30' :
                                          sCode === 'L' ? 'bg-amber-600 text-white shadow-md shadow-amber-900/30' :
                                          'bg-blue-600 text-white shadow-md shadow-blue-900/30'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                                    }`}
                                  >
                                    {sCode}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      );
                    }))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 5: MARKS & RESULTS WORKSHEET
              ══════════════════════════════════════════════════════════ */}
          {tab === 'marks' && (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-base text-slate-800 dark:text-slate-100 flex items-center gap-2">
                      <Award className="w-5 h-5 text-indigo-600" />
                      <span>Examination Marks &amp; GPA Evaluation</span>
                    </h3>
                    {currentSavedRecord && !isEditingMarks ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <Lock className="w-3 h-3" /> Saved ({currentSavedRecord.savedAt})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                        <Edit3 className="w-3 h-3" /> {currentSavedRecord ? 'Editing Saved Marks' : 'Ready for Entry'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Select any Class, Section, Exam (Class Test, Half-Yearly, Annual) &amp; Subject. Save, re-edit, or print individual/combined sheets.
                  </p>
                </div>

                {/* Controls: Class, Section, Exam Type, Subject, Max Marks */}
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedClass}
                    onChange={e => { setSelectedClass(e.target.value); setIsEditingMarks(false); setDraftMarksMap({}); }}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold outline-none"
                  >
                    {classes.map(c => (
                      <option key={c.classId} value={c.classId}>{c.name}</option>
                    ))}
                  </select>

                  <select
                    value={selectedSection}
                    onChange={e => { setSelectedSection(e.target.value); setIsEditingMarks(false); setDraftMarksMap({}); }}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold outline-none"
                  >
                    <option value="all">All Sections</option>
                    {availableSections.map(sec => (
                      <option key={sec} value={sec}>Section {sec}</option>
                    ))}
                  </select>

                  <select
                    value={marksExamType}
                    onChange={e => handleExamTypeChange(e.target.value as ExamType)}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold outline-none"
                  >
                    <option value="Class Test">Class Test (CT)</option>
                    <option value="Half-Yearly">Half-Yearly Exam 2026</option>
                    <option value="Annual">Annual Final Exam 2026</option>
                  </select>

                  <select
                    value={marksSubject}
                    onChange={e => { setMarksSubject(e.target.value); setIsEditingMarks(false); setDraftMarksMap({}); }}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold outline-none"
                  >
                    <option value="Mathematics">Mathematics</option>
                    <option value="Higher Mathematics">Higher Mathematics</option>
                    <option value="Physics">Physics</option>
                    <option value="Chemistry">Chemistry</option>
                    <option value="Biology">Biology</option>
                    <option value="General Science">General Science</option>
                    <option value="Bangla">Bangla</option>
                    <option value="English">English</option>
                    <option value="ICT">ICT</option>
                  </select>

                  <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs">
                    <span className="text-slate-400 font-semibold">Max:</span>
                    <input
                      type="number"
                      min={5}
                      max={200}
                      disabled={!canEditMarks}
                      value={effectiveMaxMarks}
                      onChange={e => setMaxMarksInput(Number(e.target.value) || 100)}
                      className="w-12 bg-transparent font-bold text-center outline-none disabled:opacity-60"
                    />
                  </div>
                </div>
              </div>

              {/* Action Bar: Save / Edit Saved Marks & Print Options */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700/60">
                <div className="flex flex-wrap items-center gap-2">
                  {canEditMarks ? (
                    <>
                      <button
                        onClick={handleSaveMarks}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-1.5"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{currentSavedRecord ? 'Update & Save Marks' : 'Save Marks'}</span>
                      </button>
                      {currentSavedRecord && (
                        <button
                          onClick={() => { setIsEditingMarks(false); setDraftMarksMap({}); }}
                          className="px-3 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition"
                        >
                          Cancel
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      onClick={handleStartEditMarks}
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-1.5"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Saved Marks</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => handlePrintMarks('single')}
                    className="px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl shadow-sm transition flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Print {marksExamType} Only</span>
                  </button>
                  <button
                    onClick={() => handlePrintMarks('combined')}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Combined (CT + Half-Yearly + Annual)</span>
                  </button>
                </div>
              </div>

              {/* Marks Worksheet Table */}
              <div className="responsive-table-wrap overflow-x-auto -mx-2 sm:mx-0" tabIndex={0} role="region" aria-label="Marks entry worksheet">
                <table className="responsive-stack-table w-full text-left text-xs min-w-[650px]">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold">
                      <th className="py-3">Roll</th>
                      <th className="py-3">Student Name</th>
                      <th className="py-3">Student ID</th>
                      <th className="py-3">Mark (Max {effectiveMaxMarks})</th>
                      <th className="py-3">Letter Grade</th>
                      <th className="py-3">Grade Point</th>
                      <th className="py-3 text-right">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {classStudents.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="stack-cell py-8 text-center text-slate-400">
                          No students found in Class {selectedClass} ({selectedSection === 'all' ? 'All Sections' : `Section ${selectedSection}`}). Try selecting All Sections or another class.
                        </td>
                      </tr>
                    ) : (
                    classStudents.map(st => {
                      const curMark = getStudentMarkValue(st.id);
                      const evalResult = getGrade(curMark, effectiveMaxMarks);
                      const pct = effectiveMaxMarks > 0 ? (curMark / effectiveMaxMarks) * 100 : 0;
                      return (
                        <tr key={st.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition">
                          <td data-label="Roll" className="py-3 font-mono font-bold text-indigo-600">{st.roll}</td>
                          <td data-label="Student Name" className="py-3 font-bold text-slate-800 dark:text-slate-100">{st.name}</td>
                          <td data-label="Student ID" className="py-3 font-mono text-slate-400">{st.id}</td>
                          <td data-label={`Mark (/${effectiveMaxMarks})`} className="py-3">
                            {canEditMarks ? (
                              <input
                                type="number"
                                min="0"
                                max={effectiveMaxMarks}
                                value={curMark}
                                onChange={e => setDraftMarksMap({ ...draftMarksMap, [st.id]: Number(e.target.value) })}
                                className="w-20 p-2 min-h-[40px] rounded-xl border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-800 font-bold text-center outline-none focus:ring-2 focus:ring-indigo-500"
                              />
                            ) : (
                              <span className="inline-block w-20 p-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold text-center text-slate-800 dark:text-slate-100">
                                {curMark}
                              </span>
                            )}
                          </td>
                          <td data-label="Grade" className="py-3">
                            <span className={`px-2.5 py-1 rounded-lg font-bold text-xs ${evalResult.color}`}>
                              {evalResult.grade}
                            </span>
                          </td>
                          <td data-label="GPA" className="py-3 font-mono font-bold text-slate-700 dark:text-slate-300">
                            {evalResult.point}
                          </td>
                          <td data-label="Remarks" className="py-3 text-right text-slate-500">
                            {pct >= 80 ? 'Outstanding' : pct >= 70 ? 'Very Good' : pct >= 60 ? 'Satisfactory' : pct >= 33 ? 'Passed' : 'Needs Practice'}
                          </td>
                        </tr>
                      );
                    }))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 6: HOMEWORK & ASSIGNMENTS
              ══════════════════════════════════════════════════════════ */}
          {tab === 'homework' && (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Homework &amp; Assignment Portal</h3>
                  <p className="text-xs text-slate-400">Assign coursework and track submissions for student review</p>
                </div>
                <button
                  onClick={() => setHwModalOpen(true)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 shadow"
                >
                  <Plus className="w-4 h-4" />
                  <span>Assign New Homework</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {homeworkList.map((hw, idx) => (
                  <div key={idx} className="p-6 bg-slate-50 dark:bg-slate-800/60 rounded-3xl border border-slate-200 dark:border-slate-700 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-0.5 rounded-full">
                          {hw.subject} &bull; Class {hw.class} ({hw.section || 'All'})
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

                    <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs text-slate-400">
                      <span>Status: <strong className="text-emerald-600">Active</strong></span>
                      <button
                        onClick={() => showToast(`Submission drawer opened for ${hw.title}`)}
                        className="text-indigo-600 hover:underline font-bold"
                      >
                        Check Submissions &rarr;
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 7: CLASS ROUTINE
              ══════════════════════════════════════════════════════════ */}
          {tab === 'routine' && (() => {
            const activePeriods = routines['10-A'] || INITIAL_ROUTINE['10-A'];
            const renderSlot = (slot: any) => {
              const subject = typeof slot === 'string' ? slot : slot?.subject || '-';
              const slotTeacher = typeof slot === 'string' ? '' : slot?.teacher || '';
              return (
                <div className="space-y-1">
                  <div className="font-bold text-slate-800 dark:text-slate-100">{subject}</div>
                  {slotTeacher && (
                    <div className="text-[10px] font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 px-1.5 py-0.5 rounded inline-block">
                      {slotTeacher}
                    </div>
                  )}
                </div>
              );
            };
            return (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Weekly Master Teaching Schedule</h3>
                <p className="text-xs text-slate-400">Class routine for Mr. Farhan Hossain (Senior Faculty)</p>
              </div>

              <div className="responsive-table-wrap overflow-x-auto -mx-2 sm:mx-0 rounded-2xl border border-slate-200 dark:border-slate-800" tabIndex={0} role="region" aria-label="Weekly teaching routine">
                <table className="responsive-stack-table w-full text-left text-xs min-w-[750px]">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 font-semibold">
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
                        <td data-label="Period" className="p-3 font-mono font-bold text-indigo-600 align-top">P-{r.period}</td>
                        <td data-label="Time" className="p-3 text-slate-500 font-mono text-[11px] align-top">{r.time}</td>
                        <td data-label="Sat" className="stack-cell p-3 align-top">{renderSlot(r.sat)}</td>
                        <td data-label="Sun" className="stack-cell p-3 align-top">{renderSlot(r.sun)}</td>
                        <td data-label="Mon" className="stack-cell p-3 align-top">{renderSlot(r.mon)}</td>
                        <td data-label="Tue" className="stack-cell p-3 align-top">{renderSlot(r.tue)}</td>
                        <td data-label="Wed" className="stack-cell p-3 align-top">{renderSlot(r.wed)}</td>
                        <td data-label="Thu" className="stack-cell p-3 align-top">{renderSlot(r.thu)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            );
          })()}

          {/* ══════════════════════════════════════════════════════════
              TAB 8: NOTICES & CIRCULARS
              ══════════════════════════════════════════════════════════ */}
          {tab === 'notices' && (
            <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">School Notices &amp; Departmental Circulars</h3>
                <p className="text-xs text-slate-400">Academic decisions, examination calendars, and campus updates</p>
              </div>

              <div className="space-y-4">
                {notices.map((n, idx) => (
                  <div key={idx} className="p-5 bg-slate-50 dark:bg-slate-800/60 rounded-3xl border border-slate-200 dark:border-slate-700 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-0.5 rounded-full">
                          {n.category}
                        </span>
                        <span className="text-xs text-slate-400">{n.date}</span>
                      </div>
                      <span className="text-[10px] font-bold text-slate-500">Issued by: {n.author}</span>
                    </div>
                    <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100">{n.title}</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{n.content}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 9: STUDENT PROGRESS & ANALYTICS
              ══════════════════════════════════════════════════════════ */}
          {tab === 'progress' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
                <div>
                  <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Class Academic Analytics &amp; Merit List</h3>
                  <p className="text-xs text-slate-400">Class 10-A performance ranking and student retention metrics</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-5 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200 dark:border-emerald-800">
                    <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">Top Performing Subject</div>
                    <div className="text-xl font-black text-emerald-800 dark:text-emerald-200 mt-1">Mathematics (92.4%)</div>
                    <div className="text-[11px] text-emerald-600 mt-0.5">38 of 42 scored A+ or A</div>
                  </div>
                  <div className="p-5 bg-blue-50 dark:bg-blue-950/40 rounded-2xl border border-blue-200 dark:border-blue-800">
                    <div className="text-xs font-bold text-blue-700 dark:text-blue-300">Overall Attendance Health</div>
                    <div className="text-xl font-black text-blue-800 dark:text-blue-200 mt-1">96.5% Consistent</div>
                    <div className="text-[11px] text-blue-600 mt-0.5">Highest in Senior Secondary</div>
                  </div>
                  <div className="p-5 bg-amber-50 dark:bg-amber-950/40 rounded-2xl border border-amber-200 dark:border-amber-800">
                    <div className="text-xs font-bold text-amber-700 dark:text-amber-300">Remedial Focus Needed</div>
                    <div className="text-xl font-black text-amber-800 dark:text-amber-200 mt-1">2 Students</div>
                    <div className="text-[11px] text-amber-600 mt-0.5">Scoring below 70% threshold</div>
                  </div>
                </div>

                {/* Merit List */}
                <div className="space-y-3">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400">Class 10-A Merit Standings</h4>
                  <div className="responsive-table-wrap overflow-x-auto -mx-2 sm:mx-0 border border-slate-200 dark:border-slate-800 rounded-2xl" tabIndex={0} role="region" aria-label="Class 10-A merit standings">
                    <table className="responsive-stack-table w-full text-left text-xs min-w-[500px]">
                      <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-semibold">
                        <tr>
                          <th className="p-3">Rank</th>
                          <th className="p-3">Student Name</th>
                          <th className="p-3">Roll</th>
                          <th className="p-3">Math Score</th>
                          <th className="p-3">Attendance</th>
                          <th className="p-3">Standing</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        <tr>
                          <td data-label="Rank" className="p-3 font-bold font-mono text-emerald-600">#01</td>
                          <td data-label="Student Name" className="p-3 font-bold">Fatima Zahra</td>
                          <td data-label="Roll" className="p-3">02</td>
                          <td data-label="Math Score" className="p-3 font-bold">98 / 100</td>
                          <td data-label="Attendance" className="p-3 text-emerald-600 font-bold">98.2%</td>
                          <td data-label="Standing" className="p-3"><span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full font-bold text-[10px]">A+ (GPA 5.0)</span></td>
                        </tr>
                        <tr>
                          <td data-label="Rank" className="p-3 font-bold font-mono text-emerald-600">#02</td>
                          <td data-label="Student Name" className="p-3 font-bold">Rahim Ahmed</td>
                          <td data-label="Roll" className="p-3">01</td>
                          <td data-label="Math Score" className="p-3 font-bold">96 / 100</td>
                          <td data-label="Attendance" className="p-3 text-emerald-600 font-bold">96.5%</td>
                          <td data-label="Standing" className="p-3"><span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full font-bold text-[10px]">A+ (GPA 5.0)</span></td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* ─── MODAL: CREATE HOMEWORK ───────────────────────────────── */}
      {hwModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg max-h-[90dvh] overflow-y-auto my-auto rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 md:p-8 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Assign New Homework</h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setHwModalOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateHomework} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Homework Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chapter 8: Quadratic Equations Exercises"
                  value={newHwTitle}
                  onChange={e => setNewHwTitle(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Subject</label>
                  <select
                    value={newHwSubject}
                    onChange={e => setNewHwSubject(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold outline-none"
                  >
                    <option value="Mathematics">Mathematics</option>
                    <option value="Higher Mathematics">Higher Mathematics</option>
                    <option value="Physics">Physics</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Due Date *</label>
                  <input
                    type="date"
                    required
                    value={newHwDueDate}
                    onChange={e => setNewHwDueDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Detailed Instructions / Problems</label>
                <textarea
                  rows={3}
                  placeholder="Mention exercise numbers, submission guidelines, or format..."
                  value={newHwDesc}
                  onChange={e => setNewHwDesc(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="pt-2 flex flex-col-reverse sm:flex-row justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setHwModalOpen(false)}
                  className="w-full sm:w-auto px-4 min-h-[44px] border rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-5 min-h-[44px] bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow"
                >
                  Assign to Students
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: VIEW STUDENT DETAIL ──────────────────────────── */}
      {selectedStudentForModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md max-h-[90dvh] overflow-y-auto my-auto rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-base text-slate-800 dark:text-slate-100">Student Academic Profile</h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setSelectedStudentForModal(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center font-bold text-white text-lg shadow shrink-0" style={{ backgroundColor: selectedStudentForModal.avatarColor || '#4f46e5' }}>
                {selectedStudentForModal.avatarInitial || selectedStudentForModal.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-base text-slate-900 dark:text-slate-100">{selectedStudentForModal.name}</h4>
                <div className="text-xs text-slate-400">Class {selectedStudentForModal.class}-{selectedStudentForModal.section} &bull; Roll: {selectedStudentForModal.roll}</div>
                <div className="text-xs font-mono font-bold text-indigo-600">{selectedStudentForModal.id}</div>
              </div>
            </div>

            <div className="text-xs space-y-2.5 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-slate-400">Guardian Name:</span>
                <span className="font-semibold text-right">{selectedStudentForModal.guardian?.name || 'N/A'}</span>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-slate-400">Guardian Contact:</span>
                <span className="font-semibold text-right">{selectedStudentForModal.guardian?.phone || selectedStudentForModal.phone}</span>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-slate-400">Address:</span>
                <span className="font-semibold text-right">{selectedStudentForModal.address || 'Khagrachari, Bangladesh'}</span>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-slate-400">Blood Group:</span>
                <span className="font-bold text-rose-600">{selectedStudentForModal.bloodGroup || 'B+'}</span>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-slate-400">Attendance Rate:</span>
                <span className="font-bold text-emerald-600">{selectedStudentForModal.attendance || 95}%</span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedStudentForModal(null)}
                className="w-full sm:w-auto px-4 min-h-[44px] bg-indigo-600 text-white rounded-xl text-xs font-bold"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
