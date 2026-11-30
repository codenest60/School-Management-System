'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Clock, Phone, Mail, Calendar, MapPin, ChevronRight, ChevronLeft,
  Bell, Menu, X, Download, ExternalLink, GraduationCap, FileText, CreditCard,
  Shield, ShieldAlert, LogOut, User
} from 'lucide-react';
import { api, INITIAL_NOTICES, INITIAL_CLASSES } from '@/lib/api';
import StudentForm, { StudentFormData } from '@/components/shared/StudentForm';

export default function PublicHomePage() {
  // 1. Live Dhaka Clock & Date State
  const [dhakaTime, setDhakaTime] = useState<string>('--:--:-- --');
  const [dhakaDateBn, setDhakaDateBn] = useState<string>('');
  const [dhakaDateEn, setDhakaDateEn] = useState<string>('');

  // 2. Banner Slider State with Smooth Transition
  const bannerSlides = [
    {
      id: 1,
      image: '/banner/banner1.jpg',
      alt: 'Bornomala Ideal School Campus Banner 1'
    },
    {
      id: 2,
      image: '/banner/banner2.jpg',
      alt: 'Bornomala Ideal School Campus Banner 2'
    }
  ];

  const [currentSlide, setCurrentSlide] = useState<number>(0);
  const [isSliderPaused, setIsSliderPaused] = useState<boolean>(false);

  // 3. Notice Category Filter State & Live Notices
  const [noticeTab, setNoticeTab] = useState<'All' | 'Academic' | 'Exam' | 'Admission'>('All');
  const [liveNotices, setLiveNotices] = useState<any[]>(INITIAL_NOTICES);

  useEffect(() => {
    api.getNoticesSecure().then(res => {
      if (res.ok && Array.isArray(res.data)) {
        setLiveNotices(res.data);
      }
    });
  }, []);

  // Bengali Month & Number formatters
  const bnMonths = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
  const bnDays = ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"];
  const toBnDigits = (num: number | string) => String(num).replace(/[0-9]/g, digit => "০১২৩৪৫৬৭৮৯"[Number(digit)]);

  // 4. Interactive Academic Calendar State (Real-Time)
  const [calDate, setCalDate] = useState<Date>(new Date());
  const [selectedDay, setSelectedDay] = useState<number>(new Date().getDate());
  const [selectedEvent, setSelectedEvent] = useState<{ title: string; meta: string; type: string }>({
    title: "আজকের একাডেমিক কার্যক্রম",
    meta: `নিয়মিত ক্লাস ও সার্বিক পাঠদান কার্যক্রম • ${toBnDigits(new Date().getDate())} ${bnMonths[new Date().getMonth()]} ${toBnDigits(new Date().getFullYear())}`,
    type: "general"
  });

  // Calendar Helpers
  const calYear = calDate.getFullYear();
  const calMonth = calDate.getMonth();
  const firstDayIndex = new Date(calYear, calMonth, 1).getDay(); // 0 is Sunday
  const totalDaysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const today = new Date();
  const isCurrentMonth = today.getFullYear() === calYear && today.getMonth() === calMonth;
  const realTodayDate = today.getDate();

  const handlePrevCalMonth = () => {
    setCalDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextCalMonth = () => {
    setCalDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleJumpToToday = () => {
    const now = new Date();
    setCalDate(now);
    setSelectedDay(now.getDate());
    setSelectedEvent({
      title: "আজকের একাডেমিক কার্যক্রম",
      meta: `নিয়মিত ক্লাস ও সার্বিক পাঠদান কার্যক্রম • ${toBnDigits(now.getDate())} ${bnMonths[now.getMonth()]} ${toBnDigits(now.getFullYear())}`,
      type: "general"
    });
  };

  const handleSelectDay = (day: number) => {
    setSelectedDay(day);
    const dayOfWeek = new Date(calYear, calMonth, day).getDay();
    const isFriday = dayOfWeek === 5;
    const isSaturday = dayOfWeek === 6;

    if (isFriday) {
      setSelectedEvent({
        title: "সাপ্তাহিক সরকারি ছুটি (শুক্রবার)",
        meta: `শুক্রবার, ${toBnDigits(day)} ${bnMonths[calMonth]} ${toBnDigits(calYear)} • বিদ্যালয় ও প্রশাসনিক কার্যালয় বন্ধ`,
        type: "holiday"
      });
    } else if (isSaturday) {
      setSelectedEvent({
        title: "সাপ্তাহিক ক্লাব অ্যাক্টিভিটি ও কো-কারিকুলার সেশন",
        meta: `শনিবার, ${toBnDigits(day)} ${bnMonths[calMonth]} ${toBnDigits(calYear)} • সকাল ৯:৩০ - দুপুর ১২:৩০ • বিজ্ঞান ল্যাব ও অডিটোরিয়াম`,
        type: "meeting"
      });
    } else if (day === 15 || day === 22) {
      setSelectedEvent({
        title: "অর্ধ-বার্ষিক ও সাময়িক পরীক্ষা মূল্যায়ন",
        meta: `সকাল ১০:০০ - দুপুর ১:০০ • পরীক্ষা হল ১, ২ ও ৩ • ${toBnDigits(day)} ${bnMonths[calMonth]} ${toBnDigits(calYear)}`,
        type: "exam"
      });
    } else if (day === 28) {
      setSelectedEvent({
        title: "অভিভাবক-শিক্ষক মতবিনিময় সম্মেলন (PTA)",
        meta: `বিকাল ৩:০০ - ৫:০০ • প্রধান অডিটোরিয়াম • ${toBnDigits(day)} ${bnMonths[calMonth]} ${toBnDigits(calYear)}`,
        type: "meeting"
      });
    } else {
      setSelectedEvent({
        title: `নিয়মিত শ্রেণি পাঠদান (${toBnDigits(day)} ${bnMonths[calMonth]})`,
        meta: `সাধারণ উপস্থিতি গ্রহণ ও সিলেবাস অনুযায়ী পাঠদান • ${toBnDigits(day)} ${bnMonths[calMonth]} ${toBnDigits(calYear)}`,
        type: "general"
      });
    }
  };

  // Active Navbar Underline Tracker
  const [activeNav, setActiveNav] = useState<string>('#home');
  const NAV_ITEMS = [
    { id: '#home', label: 'প্রচ্ছদ', isHome: true },
    { id: '#committee', label: 'পরিচালনা পর্ষদ' },
    { id: '#messages', label: 'বাণী' },
    { id: '#calendar', label: 'ক্যালেন্ডার' },
    { id: '#notices', label: 'বিজ্ঞপ্তি ফলক', isNoticeModal: true },
    { id: '#gallery', label: 'গ্যালারি' },
    { id: '#contact', label: 'যোগাযোগ' },
  ];

  // Managing Committee Members — Bornomala Bohumukhi Shomobay Shomity
  // Add member portrait image paths in `photo` (e.g. '/committee/1.jpg') when ready.
  const COMMITTEE_MEMBERS = [
    { id: 1, name: 'Mohammad Saifullah', role: 'President', photo: '/committee/president.jpeg' },
    { id: 2, name: 'Khorshed Alam', role: 'Senior Vice-President', photo: '' },
    { id: 3, name: 'Rabi Deb', role: 'Vice-President', photo: '' },
    { id: 4, name: 'Swagatom Dewan', role: 'General Secretary', photo: '/committee/headmaster.jpeg' },
    { id: 5, name: 'Ratan Kumar Roy', role: 'Member', photo: '' },
    { id: 6, name: 'Bhabatosh Saha', role: 'Member', photo: '' },
    { id: 7, name: 'Abul Kalam', role: 'Member', photo: '' },
    { id: 8, name: 'Rowshan Ara', role: 'Member', photo: '' },
    { id: 9, name: 'Saifuddin Abu Ansari', role: 'Member', photo: '' },
    { id: 10, name: 'Raihan Akter', role: 'Member', photo: '' },
    { id: 11, name: 'Liton Kumar Baidya', role: 'Member', photo: '' },
    { id: 12, name: 'Akra Marma', role: 'Member', photo: '' },
  ];

  // 2-Minute Public Website Auto-Logout for Logged-In Users
  const [activeSession, setActiveSession] = useState<{ role: string; email: string } | null>(null);
  const [autoLogoutSeconds, setAutoLogoutSeconds] = useState<number | null>(null);
  const [logoutAlert, setLogoutAlert] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const stored = localStorage.getItem('bornomala_auth_session');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.isLoggedIn) {
          const allowedRoles = ['Admin', 'Accountant', 'Teacher'];
          if (!allowedRoles.includes(parsed.role)) {
            localStorage.removeItem('bornomala_auth_session');
            localStorage.removeItem('bornomala_token');
            return;
          }
          setActiveSession({ role: parsed.role, email: parsed.email || '' });
          setAutoLogoutSeconds(120); // 2 minutes (120 seconds)
        }
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    if (autoLogoutSeconds === null) return;
    if (autoLogoutSeconds <= 0) {
      // Auto logout now!
      localStorage.removeItem('bornomala_auth_session');
      localStorage.removeItem('bornomala_token');
      setActiveSession(null);
      setAutoLogoutSeconds(null);
      setLogoutAlert('নিরাপত্তা নোটিশ: আপনি পাবলিক হোমপেজে ২ মিনিট অবস্থান করায় আপনার অ্যাকাউন্ট স্বয়ংক্রিয়ভাবে লগআউট হয়েছে।');
      return;
    }

    const timer = setInterval(() => {
      setAutoLogoutSeconds(prev => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [autoLogoutSeconds]);

  const handleImmediateLogout = () => {
    localStorage.removeItem('bornomala_auth_session');
    localStorage.removeItem('bornomala_token');
    setActiveSession(null);
    setAutoLogoutSeconds(null);
    setLogoutAlert('আপনি সফলভাবে আপনার অ্যাকাউন্ট থেকে লগআউট হয়েছেন।');
  };

  // 5. Gallery Filter State
  const [galleryTab, setGalleryTab] = useState<string>('all');

  // 6. Navigation & Modals State
  const [isAdmissionOpen, setIsAdmissionOpen] = useState<boolean>(false);
  const [isNoticeOpen, setIsNoticeOpen] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [admSubmittedId, setAdmSubmittedId] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMobileMenuOpen(false);
        setIsAdmissionOpen(false);
        setIsNoticeOpen(false);
        setAdmSubmittedId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Contact Form State
  const [contactSubmitted, setContactSubmitted] = useState<boolean>(false);

  // Auto-advance banner slider with smooth transition every 5.5s
  useEffect(() => {
    if (isSliderPaused) return;
    const slideTimer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % bannerSlides.length);
    }, 5500);
    return () => clearInterval(slideTimer);
  }, [isSliderPaused, bannerSlides.length]);

  // Real-time Dhaka Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('en-US', {
        timeZone: 'Asia/Dhaka',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true
      });
      setDhakaTime(timeStr);

      const d = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Dhaka' }));
      const bnDays = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];
      const bnMonths = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
      const bnNum = (num: number) => String(num).replace(/[0-9]/g, digit => "০১২৩৪৫৬৭৮৯"[Number(digit)]);
      
      setDhakaDateBn(`${bnDays[d.getDay()]}, ${bnNum(d.getDate())} ${bnMonths[d.getMonth()]} ${bnNum(d.getFullYear())}`);

      const enDay = now.toLocaleDateString('en-US', { timeZone: 'Asia/Dhaka', weekday: 'long' });
      const enMonth = now.toLocaleDateString('en-US', { timeZone: 'Asia/Dhaka', month: 'short' });
      const enDate = now.toLocaleDateString('en-US', { timeZone: 'Asia/Dhaka', day: 'numeric', year: 'numeric' });
      setDhakaDateEn(`${enDay}, ${enMonth} ${enDate}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleAdmissionSubmit = async (data: StudentFormData) => {
    const trackingId = `ADM-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const applicationPayload = {
      ...data,
      appId: trackingId,
      studentName: data.name,
      applyingClass: `Class ${data.class}`,
      guardianName: data.fatherName || data.motherName || 'Parent',
      status: 'Pending Verification',
      date: new Date().toISOString().split('T')[0],
    };
    const res = await api.applyAdmissionSecure(applicationPayload);
    const savedApp = res.ok && res.data ? res.data : applicationPayload;
    if (typeof window !== 'undefined') {
      try {
        const existingRaw = localStorage.getItem('bornomala_admissions');
        const existing = existingRaw ? JSON.parse(existingRaw) : [];
        localStorage.setItem('bornomala_admissions', JSON.stringify([savedApp, ...existing]));
      } catch (e) {
        console.error(e);
      }
    }
    setAdmSubmittedId(res.ok && (res.data?.appId || trackingId) ? (res.data?.appId || trackingId) : trackingId);
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % bannerSlides.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + bannerSlides.length) % bannerSlides.length);
  };

  // Filter notices based on active tab
  const filteredNotices = liveNotices.filter(n => {
    if (noticeTab === 'All') return true;
    if (noticeTab === 'Academic') return n.category === 'Academic' || n.category === 'Curriculum';
    if (noticeTab === 'Exam') return n.category === 'Exam' || n.title.includes('Exam') || n.title.includes('পরীক্ষা');
    if (noticeTab === 'Admission') return n.category === 'Admission' || n.title.includes('Admission') || n.title.includes('ভর্তি');
    return true;
  });

  return (
    <div className="flex flex-col min-h-dvh bg-slate-50 lg:bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-blue-600 selection:text-white">
      
      {/* 1. TOP BAR (Compact Institutional Top Ribbon) */}
      <div className="bg-[#0b1c34] text-slate-200 text-xs py-1 px-4 lg:px-0 border-b border-white/10 shadow-sm">
        <div className="w-full lg:w-[86%] lg:max-w-[1220px] mx-auto flex flex-wrap justify-between items-center gap-2">
          {/* Left: Dhaka Realtime Clock (BST) & Date */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-blue-950/80 border border-blue-500/40 px-2.5 py-0.5 rounded-full font-mono font-bold text-blue-300 shadow-inner">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] pulse-dot"></span>
              <span>{dhakaTime}</span>
              <span className="text-[10px] text-blue-400 font-sans">BST</span>
            </div>
            <span className="font-bengali text-slate-300 hidden sm:inline">{dhakaDateBn}</span>
            <span className="text-slate-400 hidden md:inline">• {dhakaDateEn}</span>
          </div>

          {/* Right: Quick Contacts & EIIN */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-slate-300">
            <span className="hidden lg:inline-flex items-center gap-1.5 hover:text-white transition">
              <Phone className="w-3.5 h-3.5 text-amber-400" />
              <span>+৮৮০ ২-৯৮৭৬৫৪৩</span>
            </span>
            <span className="hidden lg:inline-flex items-center gap-1.5 hover:text-white transition">
              <Mail className="w-3.5 h-3.5 text-amber-400" />
              <span>info@bornomalaschool.edu.bd</span>
            </span>
            <span className="bg-blue-900/60 border border-blue-500/30 px-2 py-0.5 rounded text-[11px] font-semibold text-blue-200">
              EIIN: 134215
            </span>
            <span className="hidden sm:inline-block bg-slate-800/80 border border-slate-700 px-2 py-0.5 rounded text-[11px]">
              কোড: ১৪২১
            </span>

          </div>
        </div>
      </div>

      {/* 2. INSTITUTION BRANDING HEADER (Compact Logo & Title Layout) */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 py-1.5 sm:py-2 px-4 lg:px-0 transition-colors">
        <div className="w-full lg:w-[86%] lg:max-w-[1220px] mx-auto flex flex-col md:flex-row justify-between items-center gap-2 sm:gap-3">
          
          {/* Logo & School Name */}
          <Link href="/" className="flex items-center gap-3 group text-left">
            <div className="relative">
              <img 
                src="/school_logo.jpeg" 
                alt="Bornomala Ideal School Logo" 
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-contain bg-white p-0.5 border border-slate-200 dark:border-slate-700 shadow-sm group-hover:scale-105 transition transform duration-300"
              />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl md:text-2xl font-extrabold text-[#0f2e5a] dark:text-blue-400 font-bengali tracking-tight leading-tight">
                বর্ণমালা আইডিয়াল স্কুল
              </h1>
              <h2 className="text-[11px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 font-outfit uppercase tracking-wider">
                Bornomala Ideal School &bull; Khagrachari
              </h2>
              <div className="flex flex-wrap items-center justify-start gap-1.5 mt-0.5 text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                <span className="text-blue-700 dark:text-blue-400 font-semibold font-bengali">স্থাপিত: ২০১৬ খ্রিষ্টাব্দ</span>
                <span>•</span>
                <span className="font-bengali">মহাদিবাগ, গঞ্জপাড়া রোড, খাগড়াছড়ি সদর, খাগড়াছড়ি - ৪৪০০</span>
              </div>
            </div>
          </Link>

          {/* Emergency Helpline */}
          <div className="hidden lg:flex items-center">
            <div className="flex items-center gap-2.5 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 px-3 py-1.5 rounded-xl shadow-sm">
              <div className="w-8 h-8 rounded-lg bg-[#0f2e5a] text-white flex items-center justify-center shadow">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold text-blue-800 dark:text-blue-400 leading-tight">জরুরি হেল্পলাইন</div>
                <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100 font-mono leading-tight">
                  +৮৮০ ১৭১১-২৩৪৫৬৭
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* 3. MAIN NAVIGATION BAR (Compact Deep Navy Blue Aesthetic) */}
      <header className="sticky top-0 z-40 w-full bg-[#0f2e5a] lg:bg-slate-100/95 dark:lg:bg-slate-950/95 lg:backdrop-blur-sm lg:pt-2">
        <div className="w-full lg:w-[86%] lg:max-w-[1220px] mx-auto bg-[#0f2e5a] text-white px-4 flex justify-between items-center min-h-[2.75rem] gap-3 shadow-lg border-y border-blue-900/60 lg:border lg:rounded-t-xl">
          
          {/* Desktop Navigation Links with dynamic yellow underline indicator */}
          <nav className="hidden lg:flex items-center flex-wrap gap-1 font-semibold text-sm" aria-label="Primary">
            {NAV_ITEMS.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <a
                  key={item.id}
                  href={item.id}
                  onClick={(e) => {
                    setActiveNav(item.id);
                    if (item.isHome) {
                      e.preventDefault();
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    } else if (item.isNoticeModal) {
                      e.preventDefault();
                      setIsNoticeOpen(true);
                    }
                  }}
                  className={`px-3.5 py-2.5 transition-all duration-200 border-b-2 flex items-center gap-1.5 cursor-pointer ${
                    isActive
                      ? 'text-amber-300 font-bold border-amber-400 bg-blue-800/80'
                      : 'text-white/90 hover:text-amber-300 hover:bg-blue-800/60 border-transparent font-medium'
                  }`}
                >
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>

          {/* Desktop Quick Buttons */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <button 
              onClick={() => setIsAdmissionOpen(true)}
              className="bg-amber-500 hover:bg-amber-400 text-[#0f2e5a] text-xs font-extrabold px-3.5 py-1.5 rounded-lg transition shadow flex items-center gap-1.5"
            >
              <span>অনলাইন ভর্তি</span>
            </button>
            <Link 
              href="/login"
              className="bg-blue-700/80 hover:bg-blue-600 text-white text-xs font-bold px-3.5 py-1.5 rounded-lg transition flex items-center gap-1.5 border border-blue-400/30 shadow"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>পোর্টাল</span>
            </Link>
          </div>

          {/* Mobile & Tablet Bar */}
          <div className="lg:hidden flex items-center justify-between w-full py-1.5 gap-2">
            <span className="text-xs font-bold text-amber-300 uppercase tracking-wider font-bengali truncate">
              মেন্যু নির্বাচন করুন
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button 
                onClick={() => setIsAdmissionOpen(true)}
                className="hidden sm:inline-flex bg-amber-500 hover:bg-amber-400 text-[#0f2e5a] text-xs font-extrabold px-3 py-1.5 rounded-lg transition shadow items-center gap-1.5"
              >
                <span>অনলাইন ভর্তি</span>
              </button>
              <Link 
                href="/login"
                className="hidden sm:inline-flex bg-blue-700/80 hover:bg-blue-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition items-center gap-1 border border-blue-400/30"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>পোর্টাল</span>
              </Link>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="p-1.5 min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-blue-800/80 border border-blue-600 text-white hover:bg-blue-700"
                aria-label="Toggle Navigation Menu"
                aria-expanded={isMobileMenuOpen}
                aria-controls="mobile-site-menu"
              >
                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

        </div>

        {/* Mobile Dropdown Menu with Smooth Slide */}
        {isMobileMenuOpen && (
          <div id="mobile-site-menu" className="lg:hidden bg-[#0c2447] text-white border-t border-blue-800 px-4 py-4 space-y-2 animate-in fade-in slide-in-from-top-3 duration-200 max-h-[calc(100dvh-4rem)] overflow-y-auto">
            <nav className="flex flex-col space-y-1 text-sm font-semibold text-slate-100" aria-label="Mobile Primary">
              {NAV_ITEMS.map((item) => {
                const isActive = activeNav === item.id;
                return (
                  <a
                    key={item.id}
                    href={item.id}
                    onClick={(e) => {
                      setActiveNav(item.id);
                      setIsMobileMenuOpen(false);
                      if (item.isHome) {
                        e.preventDefault();
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      } else if (item.isNoticeModal) {
                        e.preventDefault();
                        setIsNoticeOpen(true);
                      }
                    }}
                    className={`px-3 py-2.5 min-h-[44px] rounded-lg flex items-center justify-between transition cursor-pointer ${
                      isActive
                        ? 'bg-blue-900/90 text-amber-300 font-bold border-l-4 border-amber-400'
                        : 'hover:bg-blue-800/50 text-slate-100'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isActive && <span className="w-2 h-2 rounded-full bg-amber-400"></span>}
                  </a>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-blue-800 grid grid-cols-1 gap-2 sm:hidden">
              <button 
                onClick={() => { setIsAdmissionOpen(true); setIsMobileMenuOpen(false); }}
                className="w-full bg-amber-500 hover:bg-amber-400 text-[#0f2e5a] text-xs font-bold py-2.5 min-h-[44px] rounded-lg text-center shadow"
              >
                অনলাইনে ভর্তি আবেদন
              </button>
              <Link 
                href="/login"
                onClick={() => setIsMobileMenuOpen(false)}
                className="w-full bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold py-2.5 min-h-[44px] rounded-lg text-center flex items-center justify-center gap-1.5 shadow"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>পোর্টাল</span>
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* 4. BREAKING / SCROLLING NOTICE TICKER */}
      <div className="w-full lg:w-[86%] lg:max-w-[1220px] mx-auto bg-gradient-to-r from-red-700 via-rose-700 to-red-800 text-white py-1 px-4 shadow-sm border-b border-red-900 overflow-hidden">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-black/30 backdrop-blur-sm px-2.5 py-0.5 rounded-md text-xs font-extrabold shrink-0 border border-white/20 tracking-wide font-bengali">
            <span className="w-2 h-2 rounded-full bg-yellow-300 pulse-dot"></span>
            <span>জরুরি নোটিশ:</span>
          </div>
          <div
            onClick={() => setIsNoticeOpen(true)}
            className="overflow-hidden relative flex-1 text-xs sm:text-sm font-medium"
          >
            <div className="animate-marquee hover:pause cursor-pointer whitespace-nowrap">
              ★ শিক্ষাবর্ষ ২০২৬-২০২৭-এর ১ম থেকে ১০ম শ্রেণিতে অনলাইন ভর্তি কার্যক্রম পুরোদমে চলমান রয়েছে।&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
              ★ অর্ধ-বার্ষিক পরীক্ষা ২০২৬ এর সংশোধিত সময়সূচি ও প্রবেশপত্র ডাউনলোডের বিজ্ঞপ্তি প্রকাশ।&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
              ★ শিক্ষার্থীদের মেধা বিকাশ ও রোবোটিক্স ক্লাবের নতুন সেশনের রেজিস্ট্রেশন শুরু আগামী রবিবার থেকে।&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
              ★ শিক্ষার্থীদের বকেয়া বেতন ও সেশন ফি অনলাইনে বা হিসাব বিভাগে পরিশোধের আহ্বান জানানো হলো।
            </div>
          </div>
          <button 
            type="button"
            onClick={() => setIsNoticeOpen(true)}
            className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold bg-white/20 hover:bg-white/30 px-2.5 py-0.5 rounded transition shrink-0"
          >
            <span>সকল নোটিশ</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* 5. HERO BANNER SLIDER WITH SMOOTH TRANSITION */}
      <section 
        className="relative w-full lg:w-[86%] lg:max-w-[1220px] mx-auto overflow-hidden bg-slate-900 text-white select-none group lg:shadow-xl"
        onMouseEnter={() => setIsSliderPaused(true)}
        onMouseLeave={() => setIsSliderPaused(false)}
      >
        {/* Slider Container */}
        <div className="relative w-full grid grid-cols-1 grid-rows-1 h-[240px] sm:h-[340px] md:h-[440px] lg:h-[500px]">
          
          {bannerSlides.map((slide, idx) => {
            const isActive = idx === currentSlide;
            return (
              <div 
                key={slide.id}
                role="img"
                aria-label={slide.alt}
                className={`col-start-1 row-start-1 relative transition-opacity duration-1000 ease-in-out ${
                  isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                }`}
              >
                {/* Background Image with Slow Ken Burns Zoom Effect */}
                <div 
                  className={`absolute inset-0 bg-cover bg-center transition-transform [transition-duration:7000ms] ease-out transform ${
                    isActive ? 'scale-105' : 'scale-100'
                  }`}
                  style={{ backgroundImage: `url('${slide.image}')` }}
                />
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />

              </div>
            );
          })}

          {/* Slider Prev / Next Navigation Arrows (Desktop/Tablet side arrows) */}
          <button 
            onClick={prevSlide}
            aria-label="Previous Slide"
            className="hidden sm:flex absolute left-4 lg:left-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 lg:w-12 lg:h-12 rounded-full bg-black/40 hover:bg-amber-600 border border-white/30 text-white items-center justify-center transition backdrop-blur-sm shadow-lg opacity-80 hover:opacity-100"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button 
            onClick={nextSlide}
            aria-label="Next Slide"
            className="hidden sm:flex absolute right-4 lg:right-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 lg:w-12 lg:h-12 rounded-full bg-black/40 hover:bg-amber-600 border border-white/30 text-white items-center justify-center transition backdrop-blur-sm shadow-lg opacity-80 hover:opacity-100"
          >
            <ChevronRight className="w-6 h-6" />
          </button>

          {/* Slide Indicator Dots & Mobile Arrows */}
          <div className="absolute bottom-10 sm:bottom-14 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-black/50 backdrop-blur-md px-3 sm:px-4 py-1.5 sm:py-2 rounded-full border border-white/20">
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Previous Slide"
              className="sm:hidden p-1 text-white/80 hover:text-amber-300"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {bannerSlides.map((slide, idx) => (
              <button
                key={slide.id}
                onClick={() => setCurrentSlide(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`transition-all duration-300 rounded-full ${
                  currentSlide === idx 
                    ? 'w-7 sm:w-8 h-2.5 bg-amber-400' 
                    : 'w-2.5 h-2.5 bg-white/50 hover:bg-white'
                }`}
              />
            ))}
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Next Slide"
              className="sm:hidden p-1 text-white/80 hover:text-amber-300"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

        </div>
      </section>

      {/* 6. QUICK SERVICES / IMPORTANT FEATURES RIBBON (KCPSC 6-Card Grid) */}
      <section className="w-full lg:w-[86%] lg:max-w-[1220px] mx-auto px-4 lg:px-6 -mt-6 sm:-mt-10 relative z-30">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          
          {/* 1. Exam Routine */}
          <Link 
            href="/exam-routine"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-xl hover:shadow-2xl transition transform hover:-translate-y-1.5 cursor-pointer text-center group border-t-4 border-t-amber-500"
          >
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950 text-amber-600 mx-auto flex items-center justify-center mb-2.5 group-hover:scale-110 transition">
              <GraduationCap className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 dark:text-slate-100 font-bengali">পরীক্ষার রুটিন</h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">সময়সূচি ও প্রিন্ট</p>
          </Link>

          {/* 2. Results */}
          <Link 
            href="/results"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-xl hover:shadow-2xl transition transform hover:-translate-y-1.5 cursor-pointer text-center group border-t-4 border-t-emerald-500"
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 mx-auto flex items-center justify-center mb-2.5 group-hover:scale-110 transition">
              <FileText className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 dark:text-slate-100 font-bengali">পরীক্ষার ফলাফল</h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">গ্রেড ও মার্কশিট</p>
          </Link>

          {/* 3. Online Fees Payment */}
          <Link 
            href="/login"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-xl hover:shadow-2xl transition transform hover:-translate-y-1.5 cursor-pointer text-center group border-t-4 border-t-blue-500"
          >
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-600 mx-auto flex items-center justify-center mb-2.5 group-hover:scale-110 transition">
              <CreditCard className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 dark:text-slate-100 font-bengali">বেতন ও ফি পরিশোধ</h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">বিকাশ / নগদ / কার্ড</p>
          </Link>

          {/* 4. Class Routine */}
          <Link 
            href="/class-routine"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-xl hover:shadow-2xl transition transform hover:-translate-y-1.5 cursor-pointer text-center group border-t-4 border-t-purple-500"
          >
            <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950 text-purple-600 mx-auto flex items-center justify-center mb-2.5 group-hover:scale-110 transition">
              <Clock className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 dark:text-slate-100 font-bengali">ক্লাস রুটিন</h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">দৈনিক সময়সূচি</p>
          </Link>

          {/* 5. Calendar */}
          <a 
            href="#calendar"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-xl hover:shadow-2xl transition transform hover:-translate-y-1.5 cursor-pointer text-center group border-t-4 border-t-cyan-500"
          >
            <div className="w-12 h-12 rounded-2xl bg-cyan-50 dark:bg-cyan-950 text-cyan-600 mx-auto flex items-center justify-center mb-2.5 group-hover:scale-110 transition">
              <Calendar className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 dark:text-slate-100 font-bengali">একাডেমিক ক্যালেন্ডার</h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">ছুটি ও পরীক্ষা</p>
          </a>

          {/* 6. Notices (Opens Notice Board Popup) */}
          <button 
            type="button"
            onClick={() => setIsNoticeOpen(true)}
            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-xl hover:shadow-2xl transition transform hover:-translate-y-1.5 cursor-pointer text-center group border-t-4 border-t-rose-500"
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950 text-rose-600 mx-auto flex items-center justify-center mb-2.5 group-hover:scale-110 transition">
              <Bell className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 dark:text-slate-100 font-bengali">নোটিশ বোর্ড</h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">সকল সার্কুলার</p>
          </button>

        </div>
      </section>

      {/* 7. LEADERSHIP MESSAGES (TOP ON MOBILE/TABLET, TOP-RIGHT ON DESKTOP) + MANAGING COMMITTEE (LEFT ON DESKTOP) + CALENDAR (BOTTOM) */}
      <section className="w-full lg:w-[86%] lg:max-w-[1220px] mx-auto px-4 lg:px-0 py-12 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_1fr] gap-6 lg:gap-7 items-stretch">

          {/* 1. Leadership Messages Stack (Top on Mobile/Tablet, Top-Right on Desktop) */}
          <div id="messages" className="scroll-mt-16 lg:col-start-8 lg:col-span-5 lg:row-start-1 flex flex-col gap-5">
            {/* President Desk */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col justify-between relative overflow-hidden">
              <div className="absolute top-0 right-0 w-28 h-28 bg-amber-500/10 rounded-bl-full pointer-events-none" />
              <div>
                <div className="flex items-center gap-3.5 mb-3.5">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden bg-white shadow-md border-2 border-amber-400 shrink-0">
                    <img
                      src="/committee/president.jpeg"
                      alt="Mohammad Shaifullah"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-0.5 rounded-full">
                      সভাপতির বাণী
                    </span>
                    <h4 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 mt-1 truncate">
                      Mohammad Shaifullah
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-bengali">
                      সভাপতি, পরিচালনা পর্ষদ &bull; বর্ণমালা আইডিয়াল স্কুল
                    </p>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-bengali italic border-l-4 border-amber-500 pl-3.5 py-0.5">
                  "শিক্ষাই একটি জাতির আত্মমর্যাদা ও সমৃদ্ধির প্রধান চালিকাশক্তি। বর্ণমালা আইডিয়াল স্কুল কেবল প্রাতিষ্ঠানিক সনদ প্রদানের লক্ষ্যে পরিচালিত হয় না; বরং শিক্ষার্থীদের মেধা, সৃজনশীলতা, দেশপ্রেম ও নৈতিক মূল্যবোধের সমন্বয়ে একবিংশ শতাব্দীর আলোকিত মানুষ হিসেবে গড়ে তুলতে আমরা প্রতিজ্ঞাবদ্ধ।"
                </p>
              </div>
              <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-[11px]">
                <span className="text-slate-400 font-semibold font-outfit">President &bull; Khagrachari Sadar, Khagrachari</span>
              </div>
            </div>

            {/* Headmaster Desk */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col justify-between relative overflow-hidden">
              <div className="absolute top-0 right-0 w-28 h-28 bg-blue-500/10 rounded-bl-full pointer-events-none" />
              <div>
                <div className="flex items-center gap-3.5 mb-3.5">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden bg-white shadow-md border-2 border-blue-400 shrink-0">
                    <img
                      src="/committee/headmaster.jpeg"
                      alt="Shagatom Dewan"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 rounded-full">
                      প্রধান শিক্ষকের বাণী
                    </span>
                    <h4 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 mt-1 truncate">
                      Shagatom Dewan
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-bengali">
                      প্রতিষ্ঠান প্রধান
                    </p>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-bengali italic border-l-4 border-blue-600 pl-3.5 py-0.5">
                  "সম্মানিত অভিভাবক ও প্রিয় শিক্ষার্থীবৃন্দ, বর্ণমালা আইডিয়াল স্কুলে আপনাদের সকলকে আন্তরিক শুভেচ্ছা। ২০১৬ সালে প্রতিষ্ঠিত এ বিদ্যাপীঠ খাগড়াছড়ির অন্যতম শ্রেষ্ঠ শিক্ষাপ্রতিষ্ঠান। আমরা প্রতিটি শিক্ষার্থীর অন্তর্নিহিত সুপ্ত প্রতিভা বিকশিত করতে নিরলস কাজ করে যাচ্ছি।"
                </p>
              </div>
              <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-[11px]">
                <span className="text-slate-400 font-semibold font-outfit">Headmaster&apos;s Secretariat &bull; Bornomala Ideal School</span>
              </div>
            </div>
          </div>

          {/* 2. Bornomala Bohumukhi Shomobay Shomity (Middle on Mobile/Tablet, Full-Height Left Column on Desktop) */}
          <div id="committee" className="scroll-mt-16 lg:col-start-1 lg:col-span-7 lg:row-start-1 lg:row-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-7 shadow-xl flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden bg-white border border-slate-200 shadow-sm p-0.5 shrink-0 flex items-center justify-center">
                  <img
                    src="/committee_logo.jpeg"
                    alt="Bornomala Bohumukhi Shomobay Shomity Logo"
                    className="w-full h-full object-contain rounded-full"
                  />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 rounded-full font-bengali">
                    পরিচালনা পর্ষদ
                  </span>
                  <h3 className="text-lg sm:text-xl font-extrabold text-[#0f2e5a] dark:text-blue-300 mt-1 font-outfit leading-tight">
                    Bornomala Bohumukhi Shomobay Shomity
                  </h3>
                </div>
              </div>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full font-bengali">
                ১২ জন সদস্য
              </span>
            </div>

            {/* 12 Committee Member Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 sm:gap-4 flex-1 auto-rows-fr">
              {COMMITTEE_MEMBERS.map((member) => {
                const isPresident = member.role === 'President';
                const isExecutive = member.role !== 'Member';
                return (
                  <div
                    key={member.id}
                    className={`relative rounded-2xl border p-3.5 sm:p-4 flex flex-col items-center justify-center text-center transition hover:shadow-md ${
                      isPresident
                        ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-300/80 dark:border-amber-700/60 hover:border-amber-400'
                        : isExecutive
                        ? 'bg-blue-50/60 dark:bg-blue-950/20 border-blue-200/80 dark:border-blue-800/60 hover:border-blue-400'
                        : 'bg-slate-50/80 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-700/70 hover:border-blue-300'
                    }`}
                  >
                    <span className="absolute top-2.5 left-2.5 text-[10px] font-mono font-bold text-slate-400 dark:text-slate-500">
                      {String(member.id).padStart(2, '0')}
                    </span>

                    {/* Member Photo Frame */}
                    <div
                      className={`w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 mb-3 flex flex-col items-center justify-center shrink-0 shadow-sm ${
                        isPresident
                          ? 'border-amber-400 bg-white dark:bg-slate-900'
                          : isExecutive
                          ? 'border-blue-400 bg-white dark:bg-slate-900'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                      }`}
                    >
                      {member.photo ? (
                        <img
                          src={member.photo}
                          alt={member.name}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-slate-400 dark:text-slate-500">
                          <User className="w-8 h-8 sm:w-9 sm:h-9" />
                          <span className="text-[9px] uppercase tracking-wider font-semibold mt-0.5">Photo</span>
                        </div>
                      )}
                    </div>

                    <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug">
                      {member.name}
                    </h4>
                    <span
                      className={`mt-1.5 inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        isPresident
                          ? 'bg-amber-500 text-slate-950'
                          : isExecutive
                          ? 'bg-[#0f2e5a] text-white dark:bg-blue-700'
                          : 'bg-slate-200/80 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {member.role}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Academic Calendar & Events (Bottom on Mobile/Tablet, Bottom-Right on Desktop) */}
          <div id="calendar" className="scroll-mt-16 lg:col-start-8 lg:col-span-5 lg:row-start-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap justify-between items-center gap-3 mb-5 pb-3.5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-600 flex items-center justify-center shrink-0">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-base sm:text-lg font-extrabold text-[#0f2e5a] dark:text-blue-400 font-bengali">
                      একাডেমিক ক্যালেন্ডার
                    </h4>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      লাইভ রিয়েলটাইম
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-wrap">
                  <button 
                    onClick={handlePrevCalMonth} 
                    className="p-2 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition text-slate-700 dark:text-slate-300"
                    title="পূর্ববর্তী মাস"
                    aria-label="Previous month"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-bold px-2 text-[#0f2e5a] dark:text-blue-300 font-bengali min-w-[96px] sm:min-w-[110px] text-center">
                    {bnMonths[calMonth]} {toBnDigits(calYear)}
                  </span>
                  <button 
                    onClick={handleNextCalMonth} 
                    className="p-2 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition text-slate-700 dark:text-slate-300"
                    title="পরবর্তী মাস"
                    aria-label="Next month"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleJumpToToday}
                    className="ml-1 text-[11px] font-bold bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 text-blue-700 dark:text-blue-300 px-2.5 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800 transition font-bengali"
                    title="আজকের দিনে ফিরে যান"
                  >
                    আজ
                  </button>
                </div>
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center mb-4">
                {bnDays.map((d, idx) => (
                  <div key={d} className={`text-[11px] font-bold py-1 font-bengali ${idx === 5 ? 'text-red-500' : 'text-slate-400'}`}>
                    {d}
                  </div>
                ))}
                
                {/* Empty padding slots before day 1 */}
                {Array.from({ length: firstDayIndex }).map((_, i) => (
                  <div key={`empty-${i}`} className="h-9"></div>
                ))}

                {/* Days of Current Month */}
                {Array.from({ length: totalDaysInMonth }, (_, i) => i + 1).map(day => {
                  const isToday = isCurrentMonth && day === realTodayDate;
                  const isSelected = day === selectedDay;
                  const dayOfWeek = new Date(calYear, calMonth, day).getDay();
                  const isFriday = dayOfWeek === 5;
                  const isExam = day === 15 || day === 22;
                  const isMeeting = day === 28;

                  return (
                    <button
                      key={day}
                      onClick={() => handleSelectDay(day)}
                      className={`h-9 rounded-xl text-xs font-bold flex flex-col items-center justify-center transition relative ${
                        isToday 
                          ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30 font-black ring-2 ring-blue-400' 
                          : isSelected
                          ? 'bg-amber-500 text-[#0f2e5a] shadow font-black ring-2 ring-amber-400'
                          : isExam
                          ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                          : isFriday
                          ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300'
                          : isMeeting
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span>{day}</span>
                      {isToday && (
                        <span className="w-1 h-1 rounded-full bg-white absolute bottom-1"></span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Event Details Card */}
              <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 rounded-2xl p-3.5 mt-3">
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                    selectedEvent.type === 'exam' ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300' :
                    selectedEvent.type === 'holiday' ? 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300' :
                    selectedEvent.type === 'meeting' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300' :
                    'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                  }`}>
                    {selectedEvent.type === 'exam' ? 'পরীক্ষা' : selectedEvent.type === 'holiday' ? 'ছুটি' : selectedEvent.type === 'meeting' ? 'সভা / ক্লাব' : 'একাডেমিক'}
                  </span>
                  <span className="text-[10px] text-slate-400 font-bengali">ইভেন্ট বিবরণী</span>
                </div>
                <h5 className="font-bold text-sm text-slate-800 dark:text-slate-100 font-bengali">
                  {selectedEvent.title}
                </h5>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-bengali">
                  {selectedEvent.meta}
                </p>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-center">
              <button 
                onClick={() => alert("বার্ষিক ক্যালেন্ডার ২০২৬ (PDF) ডাউনলোড হচ্ছে...")}
                className="w-full py-2 bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>সম্পূর্ণ একাডেমিক ক্যালেন্ডার (PDF) ডাউনলোড</span>
              </button>
            </div>
          </div>

        </div>
      </section>

      {/* 9. PHOTO GALLERY SECTION */}
      <section id="gallery" className="scroll-mt-16 w-full lg:w-[86%] lg:max-w-[1220px] mx-auto px-4 lg:px-0">
        <div className="bg-white dark:bg-slate-900 py-10 sm:py-12 px-5 sm:px-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-100 dark:bg-blue-950 px-3 py-1 rounded-full font-bengali">
                চিত্রশালা
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0f2e5a] dark:text-blue-400 mt-2 font-bengali">
                ক্যাম্পাস ফটো গ্যালারি
              </h3>
            </div>

            {/* Gallery Tabs */}
            <div className="flex flex-wrap justify-center items-center gap-1.5 bg-white dark:bg-slate-800 p-1.5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 text-xs font-bold font-bengali">
              <button 
                onClick={() => setGalleryTab('all')}
                className={`px-3 py-1 rounded-xl transition ${galleryTab === 'all' ? 'bg-[#0f2e5a] text-white shadow' : 'text-slate-600 dark:text-slate-300'}`}
              >
                সকল ছবি
              </button>
              <button 
                onClick={() => setGalleryTab('campus')}
                className={`px-3 py-1 rounded-xl transition ${galleryTab === 'campus' ? 'bg-[#0f2e5a] text-white shadow' : 'text-slate-600 dark:text-slate-300'}`}
              >
                ক্যাম্পাস
              </button>
              <button 
                onClick={() => setGalleryTab('events')}
                className={`px-3 py-1 rounded-xl transition ${galleryTab === 'events' ? 'bg-[#0f2e5a] text-white shadow' : 'text-slate-600 dark:text-slate-300'}`}
              >
                অনুষ্ঠান ও ক্রীড়া
              </button>
            </div>
          </div>

          {/* Gallery Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            <div className="group relative rounded-2xl overflow-hidden shadow-md aspect-[4/3] bg-slate-800 cursor-pointer">
              <img 
                src="/banner/banner1.jpg" 
                alt="Bornomala Campus" 
                className="w-full h-full object-cover group-hover:scale-110 transition duration-500" 
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                <span className="text-xs font-bold text-white font-bengali">বর্ণমালা আইডিয়াল স্কুল মূল ক্যাম্পাস ভবন</span>
              </div>
            </div>

            <div className="group relative rounded-2xl overflow-hidden shadow-md aspect-[4/3] bg-slate-800 cursor-pointer">
              <img 
                src="/banner/banner2.jpg" 
                alt="Annual Assembly & Sports" 
                className="w-full h-full object-cover group-hover:scale-110 transition duration-500" 
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                <span className="text-xs font-bold text-white font-bengali">বার্ষিক প্রাত্যহিক সমাবেশ ও শপথ বাক্য পাঠ</span>
              </div>
            </div>

            <div className="group relative rounded-2xl overflow-hidden shadow-md aspect-[4/3] bg-slate-800 cursor-pointer">
              <img 
                src="/banner/banner1.jpg" 
                alt="Computer Lab Activity" 
                className="w-full h-full object-cover group-hover:scale-110 transition duration-500" 
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                <span className="text-xs font-bold text-white font-bengali">ডিজিটাল আইসিটি ল্যাবে ব্যবহারিক ক্লাস</span>
              </div>
            </div>

            <div className="group relative rounded-2xl overflow-hidden shadow-md aspect-[4/3] bg-slate-800 cursor-pointer">
              <img 
                src="/banner/banner2.jpg" 
                alt="Science Fair & Exhibition" 
                className="w-full h-full object-cover group-hover:scale-110 transition duration-500" 
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                <span className="text-xs font-bold text-white font-bengali">বার্ষিক বিজ্ঞান মেলা ও উদ্ভাবনী রোবট প্রদর্শনী</span>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 13. CONTACT & CAMPUS LOCATION */}
      <section id="contact" className="scroll-mt-16 w-full lg:w-[86%] lg:max-w-[1220px] mx-auto px-4 lg:px-0 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          
          {/* Contact Details */}
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-100 dark:bg-blue-950 px-3 py-1 rounded-full font-bengali">
              যোগাযোগ
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0f2e5a] dark:text-blue-400 mt-2 font-bengali mb-4">
              ক্যাম্পাস অবস্থান ও সরাসরি যোগাযোগ
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mb-6 font-bengali">
              ভর্তি সংক্রান্ত যেকোনো তথ্য, প্রাতিষ্ঠানিক অনুসন্ধান ও সাক্ষাৎকারের জন্য অফিস চলাকালীন আমাদের ক্যাম্পাসে যোগাযোগ করতে পারেন।
            </p>

            <div className="space-y-3.5">
              <div className="flex items-start gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <MapPin className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm font-bengali">
                  <strong className="text-slate-800 dark:text-slate-100">ক্যাম্পাস ঠিকানা:</strong><br />
                  বর্ণমালা আইডিয়াল স্কুল, মহাদিবাগ, গঞ্জপাড়া রোড, খাগড়াছড়ি সদর, খাগড়াছড়ি - ৪৪০০, বাংলাদেশ
                </div>
              </div>

              <div className="flex items-start gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <Phone className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm">
                  <strong className="text-slate-800 dark:text-slate-100 font-bengali">টেলিফোন ও মোবাইল হেল্পলাইন:</strong><br />
                  +৮৮০ ২-৯৮৭৬৫৪৩, +৮৮০ ১৭১১-২৩৪৫৬৭ (হিসাব বিভাগ: +৮৮০ ১৮১৯-৮৭৬৫৪৩)
                </div>
              </div>

              <div className="flex items-start gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm font-bengali">
                  <strong className="text-slate-800 dark:text-slate-100">অফিস পরিদর্শনের সময়সূচি:</strong><br />
                  রবিবার থেকে বৃহস্পতিবার: সকাল ০৮:৩০ - বিকাল ০৩:৩০ (শুক্রবার ও সরকারি ছুটির দিন বন্ধ)
                </div>
              </div>
            </div>
          </div>

          {/* Quick Inquiry Form */}
          <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl">
            <h4 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1 font-bengali">
              অনলাইন বার্তা ও অনুসন্ধান পাঠান
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 font-bengali">
              ফর্মটি পূরণ করে পাঠালে আমাদের তথ্য কর্মকর্তা দ্রুত আপনার সাথে যোগাযোগ করবেন
            </p>

            {contactSubmitted ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3 text-xl">
                  ✓
                </div>
                <h5 className="font-bold text-emerald-600 font-bengali">আপনার বার্তা সফলভাবে গৃহীত হয়েছে!</h5>
                <p className="text-xs text-slate-500 mt-1">অতিসত্বর আমাদের তথ্য ডেস্ক থেকে যোগাযোগ করা হবে।</p>
                <button 
                  onClick={() => setContactSubmitted(false)}
                  className="mt-4 px-4 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold"
                >
                  আরেকটি বার্তা পাঠান
                </button>
              </div>
            ) : (
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  setContactSubmitted(true);
                }} 
                className="space-y-3.5 text-xs sm:text-sm"
              >
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300 font-bengali">আপনার পূর্ণ নাম *</label>
                  <input 
                    type="text" 
                    required 
                    placeholder="যেমন: ড. আসিফ মাহমুদ" 
                    className="w-full px-3.5 py-2.5 border rounded-xl dark:bg-slate-800 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none" 
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300 font-bengali">মোবাইল নম্বর *</label>
                  <input 
                    type="tel" 
                    required 
                    placeholder="+880 1711-000000" 
                    className="w-full px-3.5 py-2.5 border rounded-xl dark:bg-slate-800 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none" 
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300 font-bengali">আপনার জিজ্ঞাসা / বার্তা *</label>
                  <textarea 
                    rows={3} 
                    required 
                    placeholder="ভর্তি তথ্য, বেতন বা ক্যাম্পাস পরিদর্শন সংক্রান্ত তথ্য জানতে লিখুন..." 
                    className="w-full px-3.5 py-2.5 border rounded-xl dark:bg-slate-800 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none"
                  ></textarea>
                </div>
                <button 
                  type="submit" 
                  className="w-full bg-[#0f2e5a] hover:bg-blue-800 text-white font-bold py-3 rounded-xl transition shadow-md font-bengali"
                >
                  বার্তা পাঠান &rarr;
                </button>
              </form>
            )}
          </div>

        </div>
      </section>

      {/* 14. SIMPLE INSTITUTIONAL FOOTER */}
      <footer className="bg-[#0b1c34] text-slate-300 mt-auto border-t-4 border-amber-500">
        <div className="w-full lg:w-[86%] lg:max-w-[1220px] mx-auto px-4 lg:px-0 py-8 sm:py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
            
            {/* Col 1: Important Links */}
            <div className="text-center md:text-left">
              <h5 className="text-base sm:text-lg font-bold text-white mb-3 font-outfit">Important Links</h5>
              <ul className="space-y-2 text-xs sm:text-sm inline-block md:block text-left">
                <li>
                  <a
                    href="http://www.educationboard.gov.bd/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-amber-400 transition inline-flex items-center gap-2"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>Education Board</span>
                  </a>
                </li>
                <li>
                  <a
                    href="https://moedu.gov.bd/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-amber-400 transition inline-flex items-center gap-2"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>Ministry of Education</span>
                  </a>
                </li>
                <li>
                  <a
                    href="http://www.dshe.gov.bd/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-amber-400 transition inline-flex items-center gap-2"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>Directorate of Secondary &amp; Higher Education</span>
                  </a>
                </li>
              </ul>
            </div>

            {/* Col 2: School Logo & Name */}
            <div className="flex flex-col items-center text-center">
              <img 
                src="/school_logo.jpeg" 
                alt="Bornomala Ideal School Logo" 
                className="w-20 h-20 rounded-full object-contain bg-white p-1 drop-shadow-md mb-2.5"
              />
              <h5 className="text-lg sm:text-xl font-extrabold text-white font-bengali leading-tight">
                বর্ণমালা আইডিয়াল স্কুল
              </h5>
              <p className="text-xs sm:text-sm font-bold tracking-wider uppercase text-blue-300 mt-0.5">
                Bornomala Ideal School
              </p>
            </div>

            {/* Col 3: Our Address */}
            <div className="text-center md:text-left md:justify-self-end">
              <h5 className="text-base sm:text-lg font-bold text-white mb-3 font-outfit">Our Address</h5>
              <div className="text-xs sm:text-sm space-y-1 text-slate-300">
                <p className="font-semibold text-white">Bornomala Ideal School</p>
                <p>Mahadibag, Gonjopara Road, Khagrachari Sadar, Khagrachari - 4400.</p>
                <p className="font-mono">+880 2-9876543, +880 1711-234567</p>
                <p>Email: info@bornomalaschool.edu.bd</p>
              </div>
            </div>

          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="bg-[#071326] border-t border-slate-800">
          <div className="w-full lg:w-[86%] lg:max-w-[1220px] mx-auto px-4 lg:px-0 py-2.5 text-center text-xs text-slate-400 font-bengali">
            &copy; ২০২৬ বর্ণমালা আইডিয়াল স্কুল (Bornomala Ideal School). সর্বস্বত্ব সংরক্ষিত।
          </div>
        </div>
      </footer>

      {/* 15. ONLINE ADMISSION APPLICATION MODAL */}
      {isAdmissionOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 max-w-2xl w-full rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
            
            <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h4 className="text-lg font-bold text-slate-800 dark:text-slate-100 font-bengali">
                  অনলাইন ভর্তি আবেদন ফরম ২০২৬-২০২৭
                </h4>
                <p className="text-[11px] text-slate-500">বর্ণমালা আইডিয়াল স্কুল &bull; খাগড়াছড়ি সদর, খাগড়াছড়ি - ৪৪০০</p>
              </div>
              <button 
                onClick={() => { setIsAdmissionOpen(false); setAdmSubmittedId(null); }}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 flex items-center justify-center font-bold"
              >
                &times;
              </button>
            </div>

            {admSubmittedId ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 rounded-full flex items-center justify-center text-3xl mx-auto mb-4 font-bold shadow-md">
                  ✓
                </div>
                <h4 className="text-xl font-bold text-emerald-600 font-bengali">আবেদন সফলভাবে গৃহীত হয়েছে!</h4>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 font-bengali">
                  আপনার ট্র্যাকিং নম্বর (Application ID):
                </p>
                <div className="bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 py-2.5 px-4 rounded-xl mt-2 inline-block">
                  <strong className="text-blue-700 dark:text-blue-400 font-mono text-lg tracking-wider">
                    {admSubmittedId}
                  </strong>
                </div>
                <p className="text-xs text-slate-500 mt-3 font-bengali">
                  অ্যাডমিন অনুমোদনের পর শিক্ষার্থী তালিকাভুক্ত হবে এবং উল্লেখিত মোবাইল নম্বরে নির্দেশনাবলী জানানো হবে।
                </p>
                <button 
                  onClick={() => { setIsAdmissionOpen(false); setAdmSubmittedId(null); }}
                  className="mt-6 bg-[#0f2e5a] hover:bg-blue-800 text-white font-bold px-6 py-2.5 rounded-xl text-xs transition"
                >
                  সম্পন্ন করুন
                </button>
              </div>
            ) : (
              <StudentForm
                mode="admission"
                classes={INITIAL_CLASSES}
                onSubmit={handleAdmissionSubmit}
                onCancel={() => { setIsAdmissionOpen(false); setAdmSubmittedId(null); }}
              />
            )}

          </div>
        </div>
      )}

      {/* 16. OFFICIAL NOTICE BOARD POPUP MODAL */}
      {isNoticeOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsNoticeOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="notice-board-modal-title"
            className="bg-white dark:bg-slate-900 max-w-3xl w-full rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90dvh] flex flex-col overflow-hidden"
          >
            {/* Modal Header with Top Close Icon */}
            <div className="flex items-center justify-between gap-3 px-5 sm:px-7 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-red-100 dark:bg-red-950 text-red-600 flex items-center justify-center shrink-0">
                  <Bell className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h4 id="notice-board-modal-title" className="text-base sm:text-xl font-extrabold text-[#0f2e5a] dark:text-blue-400 font-bengali truncate">
                    অফিসিয়াল নোটিশ বোর্ড
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bengali">
                    বর্ণমালা আইডিয়াল স্কুল &bull; সকল সার্কুলার ও বিজ্ঞপ্তি
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsNoticeOpen(false)}
                aria-label="Close Notice Board"
                className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-950 dark:hover:text-rose-400 text-slate-600 dark:text-slate-300 flex items-center justify-center transition shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Category Tabs */}
            <div className="px-5 sm:px-7 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
                {(['All', 'Academic', 'Exam', 'Admission'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setNoticeTab(tab)}
                    className={`px-3 py-1.5 rounded-lg transition ${
                      noticeTab === tab
                        ? 'bg-blue-600 text-white shadow'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab === 'All' ? 'সকল' : tab === 'Academic' ? 'একাডেমিক' : tab === 'Exam' ? 'পরীক্ষা' : 'ভর্তি'}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-400 font-bengali">
                সর্বমোট {filteredNotices.length} টি বিজ্ঞপ্তি
              </span>
            </div>

            {/* Scrollable Notice List */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-3 flex-1">
              {filteredNotices.length === 0 ? (
                <div className="text-center py-10 text-sm text-slate-500 font-bengali">
                  এই বিভাগে কোনো নোটিশ পাওয়া যায়নি।
                </div>
              ) : (
                filteredNotices.map(n => (
                  <div
                    key={n.id}
                    className="p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition flex items-start justify-between gap-3 group"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      {/* Date Badge */}
                      <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center flex flex-col justify-center shrink-0">
                        <span className="text-xs font-black text-blue-700 dark:text-blue-400 leading-tight">
                          {n.date.split(' ')[1]?.replace(',', '') || '15'}
                        </span>
                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter">
                          {n.date.split(' ')[0] || 'OCT'}
                        </span>
                      </div>

                      {/* Content */}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            n.priority === 'High'
                              ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                              : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                          }`}>
                            {n.category}
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono">• {n.date}</span>
                        </div>
                        <h5 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 group-hover:text-blue-600 transition">
                          {n.title}
                        </h5>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {n.content}
                        </p>
                      </div>
                    </div>

                    {/* Download Button */}
                    <button
                      onClick={() => alert(`ডাউনলোড হচ্ছে: ${n.title} (PDF Document)`)}
                      className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-600 dark:text-slate-300 transition shrink-0"
                      title="Download PDF"
                      aria-label={`Download ${n.title}`}
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2-Minute Auto-Logout Floating Security Badge */}
      {autoLogoutSeconds !== null && activeSession && (
        <div className="fixed bottom-20 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-auto z-50 bg-[#0f2e5a]/95 text-white border-2 border-amber-400/80 shadow-2xl rounded-2xl p-4 backdrop-blur-md sm:max-w-sm animate-in fade-in slide-in-from-bottom-4 duration-300 safe-pb">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
              <ShieldAlert className="w-5 h-5 animate-pulse" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-amber-300 font-bengali">অটো-লগআউট নিরাপত্তা</span>
                <span className="text-xs font-mono font-black bg-amber-400 text-slate-900 px-2 py-0.5 rounded-full shadow-sm">
                  {Math.floor(autoLogoutSeconds / 60)}:{(autoLogoutSeconds % 60).toString().padStart(2, '0')}
                </span>
              </div>
              <p className="text-[11px] text-slate-200 mt-1 leading-snug font-bengali">
                আপনি {activeSession.role} হিসেবে লগইন আছেন। পাবলিক হোমপেজে অবস্থান করায় ২ মিনিটের মধ্যে আপনার সেশন স্বয়ংক্রিয়ভাবে লগআউট হবে।
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-2.5">
                <button
                  onClick={handleImmediateLogout}
                  className="text-[11px] font-bold bg-rose-600 hover:bg-rose-500 text-white px-3 py-1.5 rounded-lg transition font-bengali flex items-center gap-1.5 shadow cursor-pointer active:scale-95"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>এখনই লগআউট</span>
                </button>
                <Link
                  href={activeSession.role === 'Accountant' ? '/accountant' : activeSession.role === 'Teacher' ? '/teacher' : '/admin'}
                  className="text-[11px] font-bold bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-lg transition font-bengali shadow cursor-pointer active:scale-95"
                >
                  পোর্টালে ফিরে যান
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Auto-Logout Completed Notification Toast */}
      {logoutAlert && (
        <div className="fixed bottom-20 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-auto z-50 bg-slate-900 text-white border-2 border-red-500 shadow-2xl rounded-2xl p-4 sm:max-w-sm animate-in fade-in slide-in-from-bottom-3 duration-200 safe-pb">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div className="flex-1">
              <h6 className="text-xs font-bold text-red-400 font-bengali">সেশন সমাপ্ত</h6>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-snug font-bengali">
                {logoutAlert}
              </p>
              <div className="flex justify-end gap-2 mt-2.5">
                <button
                  onClick={() => setLogoutAlert(null)}
                  className="text-[10px] font-bold text-slate-400 hover:text-white px-2 py-0.5 rounded transition font-bengali cursor-pointer"
                >
                  ঠিক আছে
                </button>
                <Link
                  href="/login"
                  className="text-[10px] font-bold bg-amber-500 hover:bg-amber-400 text-slate-900 px-2.5 py-1 rounded-lg transition font-bengali cursor-pointer active:scale-95"
                >
                  পুনরায় লগইন করুন
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
