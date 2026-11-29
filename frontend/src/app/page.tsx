'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { 
  Clock, Phone, Mail, Award, BookOpen, Users, Calendar, 
  MapPin, CheckCircle2, ChevronRight, ChevronLeft, ArrowRight,
  Shield, DollarSign, UserCheck, Bell, Sparkles, Building, Laptop, Microscope,
  Menu, X, Download, ExternalLink, GraduationCap, FileText, CreditCard,
  AlertCircle, Image as ImageIcon, Play, ShieldAlert, LogOut, RotateCcw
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
      badge: 'স্বাগতম • বর্ণমালা আইডিয়াল স্কুল',
      enBadge: 'ESTD 2000 • EIIN: 134215 • DHANMONDI, DHAKA',
      titleBn: 'জ্ঞানের আলোয় আলোকিত হোক প্রতিটি ভবিষ্যৎ',
      titleEn: 'Excellence in Education, Leadership & Character',
      descBn: 'আধুনিক বিজ্ঞান, আইসিটি ও নৈতিক মূল্যবোধের সমন্বয়ে গড়ে তোলা এক সমৃদ্ধ বিদ্যাপীঠ। বিগত ২৬ বছর ধরে গুণগত মানসম্পন্ন শিক্ষার আলোকবর্তিকা।',
      descEn: 'Empowering future leaders through world-class national curriculum, STEM robotics, and character building since 2000.',
      primaryBtn: 'ভর্তির জন্য আবেদন করুন',
      secondaryBtn: 'ইআরপি পোর্টাল লগইন'
    },
    {
      id: 2,
      image: '/banner/banner2.jpg',
      badge: 'স্মার্ট ক্যাম্পাস ও আধুনিক শিক্ষা',
      enBadge: 'INNOVATION • ROBOTICS • HOLISTIC LEARNING',
      titleBn: 'ডিজিটাল ও স্মার্ট শিক্ষায় এগিয়ে চলার অঙ্গীকার',
      titleEn: 'Nurturing 21st-Century Innovators with National Pride',
      descBn: 'মাল্টিমিডিয়া স্মার্ট ক্লাসরুম, আধুনিক সায়েন্স ল্যাব, রোবোটিক্স ল্যাব ও সমৃদ্ধ লাইব্রেরির মাধ্যমে শিক্ষার্থীদের সার্বিক মেধা বিকাশ।',
      descEn: 'Equipped with smart digital classrooms, advanced science & robotics laboratories, and extensive co-curricular programs.',
      primaryBtn: 'একাডেমিক কার্যক্রম দেখুন',
      secondaryBtn: 'নোটিশ বোর্ড দেখুন'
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
    { id: '#about', label: 'পরিচিতি' },
    { id: '#messages', label: 'বাণী' },
    { id: '#academics', label: 'শিক্ষা কার্যক্রম' },
    { id: '#calendar', label: 'ক্যালেন্ডার' },
    { id: '#facilities', label: 'সুযোগ-সুবিধা' },
    { id: '#notices', label: 'বিজ্ঞপ্তি ফলক' },
    { id: '#gallery', label: 'গ্যালারি' },
    { id: '#contact', label: 'যোগাযোগ' },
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
          setActiveSession({ role: parsed.role || 'User', email: parsed.email || '' });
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
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [isLoginDropdownOpen, setIsLoginDropdownOpen] = useState<boolean>(false);
  const [admSubmittedId, setAdmSubmittedId] = useState<string | null>(null);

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
    <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-blue-600 selection:text-white">
      
      {/* 1. TOP BAR (KCPSC Institutional Top Ribbon) */}
      <div className="bg-[#0b1c34] text-slate-200 text-xs py-2 px-4 border-b border-white/10 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-3">
          {/* Left: Dhaka Realtime Clock (BST) & Date */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-blue-950/80 border border-blue-500/40 px-3 py-1 rounded-full font-mono font-bold text-blue-300 shadow-inner">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] pulse-dot"></span>
              <span>{dhakaTime}</span>
              <span className="text-[10px] text-blue-400 font-sans">BST</span>
            </div>
            <span className="font-bengali text-slate-300 hidden sm:inline">{dhakaDateBn}</span>
            <span className="text-slate-400 hidden md:inline">• {dhakaDateEn}</span>
          </div>

          {/* Right: Quick Contacts & EIIN & ERP Quick Access */}
          <div className="flex items-center gap-3 sm:gap-4 text-slate-300">
            <span className="hidden lg:inline-flex items-center gap-1.5 hover:text-white transition">
              <Phone className="w-3.5 h-3.5 text-amber-400" />
              <span>+৮৮০ ২-৯৮৭৬৫৪৩</span>
            </span>
            <span className="hidden lg:inline-flex items-center gap-1.5 hover:text-white transition">
              <Mail className="w-3.5 h-3.5 text-amber-400" />
              <span>info@bornomalaschool.edu.bd</span>
            </span>
            <span className="bg-blue-900/60 border border-blue-500/30 px-2.5 py-0.5 rounded text-[11px] font-semibold text-blue-200">
              EIIN: 134215
            </span>
            <span className="hidden sm:inline-block bg-slate-800/80 border border-slate-700 px-2 py-0.5 rounded text-[11px]">
              কোড: ১৪২১
            </span>
            <Link 
              href="/login"
              className="bg-amber-600 hover:bg-amber-500 text-white font-bold px-3 py-1 rounded-full transition shadow flex items-center gap-1.5 text-xs"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>ইআরপি লগইন</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. INSTITUTION BRANDING HEADER (KCPSC Logo & Title Layout) */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 py-3 sm:py-4 px-4 transition-colors">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          
          {/* Logo & School Name */}
          <Link href="/" className="flex items-center gap-3 sm:gap-4 group text-center md:text-left">
            <div className="relative">
              <img 
                src="/logo.png" 
                alt="Bornomala Ideal School Logo" 
                className="w-16 h-16 sm:w-20 sm:h-20 object-contain drop-shadow-md group-hover:scale-105 transition transform duration-300"
              />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#0f2e5a] dark:text-blue-400 font-bengali tracking-tight leading-tight">
                বর্ণমালা আইডিয়াল স্কুল
              </h1>
              <h2 className="text-xs sm:text-sm md:text-base font-bold text-slate-700 dark:text-slate-300 font-outfit uppercase tracking-wider">
                Bornomala Ideal School &bull; Dhaka
              </h2>
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                <span className="text-blue-700 dark:text-blue-400 font-semibold font-bengali">স্থাপিত: ২০০০ খ্রিষ্টাব্দ</span>
                <span>•</span>
                <span>EIIN: 134215</span>
                <span>•</span>
                <span>মাধ্যমিক ও উচ্চ মাধ্যমিক শিক্ষা বোর্ড, ঢাকা</span>
              </div>
            </div>
          </Link>

          {/* Quick Header Badges / CTAs */}
          <div className="hidden lg:flex items-center gap-4">
            <div className="flex items-center gap-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 p-2.5 rounded-2xl shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-400">ভর্তি কার্যক্রম ২০২৬</div>
                <button 
                  onClick={() => setIsAdmissionOpen(true)}
                  className="text-xs font-extrabold text-slate-800 dark:text-slate-100 hover:text-amber-600 transition flex items-center gap-1"
                >
                  অনলাইনে আবেদন করুন &rarr;
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 p-2.5 rounded-2xl shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-[#0f2e5a] text-white flex items-center justify-center shadow">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold text-blue-800 dark:text-blue-400">জরুরি হেল্পলাইন</div>
                <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100 font-mono">
                  +৮৮০ ১৭১১-২৩৪৫৬৭
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* 3. MAIN NAVIGATION BAR (Deep Navy Blue KCPSC Aesthetic) */}
      <header className="bg-[#0f2e5a] text-white sticky top-9 z-40 shadow-lg border-y border-blue-900/60">
        <div className="max-w-7xl mx-auto px-4 flex justify-between items-center h-13">
          
          {/* Desktop Navigation Links with dynamic yellow underline indicator */}
          <nav className="hidden lg:flex items-center gap-1 font-semibold text-sm">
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
                    }
                  }}
                  className={`px-3.5 py-3 transition-all duration-200 border-b-2 flex items-center gap-1.5 cursor-pointer ${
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

          {/* Quick Buttons on Nav Right */}
          <div className="hidden sm:flex items-center gap-2">
            <button 
              onClick={() => setIsAdmissionOpen(true)}
              className="bg-amber-500 hover:bg-amber-400 text-[#0f2e5a] text-xs font-extrabold px-3.5 py-1.5 rounded-lg transition shadow flex items-center gap-1.5"
            >
              <span>অনলাইন ভর্তি</span>
            </button>
            <Link 
              href="/login"
              className="bg-blue-700/80 hover:bg-blue-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition flex items-center gap-1 border border-blue-400/30"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>পোর্টাল</span>
            </Link>
          </div>

          {/* Mobile Menu Toggle Button */}
          <div className="lg:hidden flex items-center justify-between w-full py-2.5">
            <span className="text-xs font-bold text-amber-300 uppercase tracking-wider font-bengali">
              মেন্যু নির্বাচন করুন
            </span>
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-1.5 rounded-lg bg-blue-800/80 border border-blue-600 text-white hover:bg-blue-700"
              aria-label="Toggle Navigation Menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>

        {/* Mobile Dropdown Menu with Smooth Slide */}
        {isMobileMenuOpen && (
          <div className="lg:hidden bg-[#0c2447] border-t border-blue-800 px-4 py-4 space-y-2 animate-in fade-in slide-in-from-top-3 duration-200">
            <nav className="flex flex-col space-y-1 text-sm font-semibold text-slate-100">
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
                      }
                    }}
                    className={`px-3 py-2 rounded-lg flex items-center justify-between transition cursor-pointer ${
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

            <div className="pt-3 border-t border-blue-800 grid grid-cols-2 gap-2">
              <button 
                onClick={() => { setIsAdmissionOpen(true); setIsMobileMenuOpen(false); }}
                className="bg-amber-500 hover:bg-amber-400 text-[#0f2e5a] text-xs font-bold py-2.5 rounded-lg text-center shadow"
              >
                অনলাইনে ভর্তি আবেদন
              </button>
              <Link 
                href="/login"
                onClick={() => setIsMobileMenuOpen(false)}
                className="bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold py-2.5 rounded-lg text-center flex items-center justify-center gap-1.5 shadow"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>ইআরপি লগইন</span>
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* 4. BREAKING / SCROLLING NOTICE TICKER (KCPSC Style Marquee) */}
      <div className="bg-gradient-to-r from-red-700 via-rose-700 to-red-800 text-white py-1.5 px-4 shadow-sm border-b border-red-900 overflow-hidden">
        <div className="max-w-7xl mx-auto flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-black/30 backdrop-blur-sm px-3 py-1 rounded-md text-xs font-extrabold shrink-0 border border-white/20 tracking-wide font-bengali">
            <span className="w-2 h-2 rounded-full bg-yellow-300 pulse-dot"></span>
            <span>জরুরি নোটিশ:</span>
          </div>
          <div className="overflow-hidden relative flex-1 text-xs sm:text-sm font-medium">
            <div className="animate-marquee hover:pause cursor-pointer whitespace-nowrap">
              ★ শিক্ষাবর্ষ ২০২৬-২০২৭-এর ১ম থেকে ১০ম শ্রেণিতে অনলাইন ভর্তি কার্যক্রম পুরোদমে চলমান রয়েছে।&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
              ★ অর্ধ-বার্ষিক পরীক্ষা ২০২৬ এর সংশোধিত সময়সূচি ও প্রবেশপত্র ডাউনলোডের বিজ্ঞপ্তি প্রকাশ।&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
              ★ শিক্ষার্থীদের মেধা বিকাশ ও রোবোটিক্স ক্লাবের নতুন সেশনের রেজিস্ট্রেশন শুরু আগামী রবিবার থেকে।&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
              ★ শিক্ষার্থীদের বকেয়া বেতন ও সেশন ফি অনলাইনে বা হিসাব বিভাগে পরিশোধের আহ্বান জানানো হলো।
            </div>
          </div>
          <a 
            href="#notices" 
            className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold bg-white/20 hover:bg-white/30 px-2.5 py-1 rounded transition shrink-0"
          >
            <span>সকল নোটিশ</span>
            <ChevronRight className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* 5. HERO BANNER SLIDER WITH SMOOTH TRANSITION (User Request) */}
      <section 
        className="relative w-full overflow-hidden bg-slate-900 text-white select-none group"
        onMouseEnter={() => setIsSliderPaused(true)}
        onMouseLeave={() => setIsSliderPaused(false)}
      >
        {/* Slider Container (16:9 Aspect Ratio on Mobile, 560px on Desktop) */}
        <div className="relative w-full h-[360px] sm:h-[480px] md:h-[560px] lg:h-[620px]">
          
          {bannerSlides.map((slide, idx) => {
            const isActive = idx === currentSlide;
            return (
              <div 
                key={slide.id}
                className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                  isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                }`}
              >
                {/* Background Image with Ken Burns Zoom Effect */}
                <div 
                  className={`w-full h-full bg-cover bg-center transition-transform duration-7000 ease-out transform ${
                    isActive ? 'scale-105' : 'scale-100'
                  }`}
                  style={{ backgroundImage: `url('${slide.image}')` }}
                />

                {/* Dark Vignette Overlay for Readability */}
                <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/35" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-black/40" />

                {/* Slide Text Content */}
                <div className="absolute inset-0 flex items-center">
                  <div className="max-w-7xl mx-auto px-4 sm:px-8 w-full">
                    <div className="max-w-2xl sm:max-w-3xl space-y-3 sm:space-y-4">
                      
                      {/* Top Badges */}
                      <div className="inline-flex items-center gap-2 bg-amber-500/90 text-slate-950 font-extrabold px-3.5 py-1 rounded-full text-xs shadow-lg backdrop-blur-sm">
                        <Sparkles className="w-3.5 h-3.5 text-slate-950" />
                        <span>{slide.badge}</span>
                      </div>
                      <div className="text-[11px] sm:text-xs text-blue-300 font-mono tracking-widest font-bold block">
                        {slide.enBadge}
                      </div>

                      {/* Main Titles */}
                      <h2 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-black font-bengali text-white leading-tight drop-shadow-md">
                        {slide.titleBn}
                      </h2>
                      <p className="text-sm sm:text-lg md:text-xl font-bold text-amber-300 font-outfit drop-shadow">
                        {slide.titleEn}
                      </p>

                      {/* Descriptions */}
                      <p className="text-xs sm:text-sm md:text-base text-slate-200 font-bengali leading-relaxed max-w-2xl drop-shadow line-clamp-3 sm:line-clamp-none">
                        {slide.descBn}
                      </p>

                      {/* Call to Actions */}
                      <div className="pt-2 sm:pt-4 flex flex-wrap gap-3">
                        <button 
                          onClick={() => setIsAdmissionOpen(true)}
                          className="bg-amber-600 hover:bg-amber-500 text-white font-bold px-5 py-2.5 sm:px-6 sm:py-3.5 rounded-xl text-xs sm:text-sm shadow-xl shadow-amber-600/30 transition transform hover:-translate-y-0.5 flex items-center gap-2"
                        >
                          <GraduationCap className="w-4 h-4" />
                          <span>{slide.primaryBtn}</span>
                        </button>
                        <Link 
                          href="/login"
                          className="bg-white/20 hover:bg-white/30 backdrop-blur-md text-white font-bold px-5 py-2.5 sm:px-6 sm:py-3.5 rounded-xl text-xs sm:text-sm border border-white/40 transition transform hover:-translate-y-0.5 flex items-center gap-2"
                        >
                          <Shield className="w-4 h-4 text-blue-300" />
                          <span>{slide.secondaryBtn}</span>
                        </Link>
                      </div>

                    </div>
                  </div>
                </div>

              </div>
            );
          })}

          {/* Slider Prev / Next Navigation Arrows */}
          <button 
            onClick={prevSlide}
            aria-label="Previous Slide"
            className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/40 hover:bg-amber-600 border border-white/30 text-white flex items-center justify-center transition backdrop-blur-sm shadow-lg opacity-80 hover:opacity-100"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button 
            onClick={nextSlide}
            aria-label="Next Slide"
            className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/40 hover:bg-amber-600 border border-white/30 text-white flex items-center justify-center transition backdrop-blur-sm shadow-lg opacity-80 hover:opacity-100"
          >
            <ChevronRight className="w-6 h-6" />
          </button>

          {/* Slide Indicator Dots & Progress Bars */}
          <div className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 bg-black/50 backdrop-blur-md px-4 py-2 rounded-full border border-white/20">
            {bannerSlides.map((slide, idx) => (
              <button
                key={slide.id}
                onClick={() => setCurrentSlide(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`transition-all duration-300 rounded-full ${
                  currentSlide === idx 
                    ? 'w-8 h-2.5 bg-amber-400' 
                    : 'w-2.5 h-2.5 bg-white/50 hover:bg-white'
                }`}
              />
            ))}
          </div>

        </div>
      </section>

      {/* 6. QUICK SERVICES / IMPORTANT FEATURES RIBBON (KCPSC 6-Card Grid) */}
      <section className="max-w-7xl mx-auto px-4 -mt-8 sm:-mt-12 relative z-30">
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

          {/* 6. Notices */}
          <a 
            href="#notices"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-xl hover:shadow-2xl transition transform hover:-translate-y-1.5 cursor-pointer text-center group border-t-4 border-t-rose-500"
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950 text-rose-600 mx-auto flex items-center justify-center mb-2.5 group-hover:scale-110 transition">
              <Bell className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-xs sm:text-sm text-slate-800 dark:text-slate-100 font-bengali">নোটিশ বোর্ড</h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">সকল সার্কুলার</p>
          </a>

        </div>
      </section>

      {/* 7. INSTITUTIONAL MESSAGES (Chairman & Principal's Desk - KCPSC Style) */}
      <section id="messages" className="max-w-7xl mx-auto px-4 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-100 dark:bg-blue-950 px-3 py-1 rounded-full font-bengali">
            নেতৃত্ব ও দিকনির্দেশনা
          </span>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0f2e5a] dark:text-blue-400 mt-2 font-bengali">
            চেয়ারম্যান ও অধ্যক্ষ মহোদয়ের বাণী
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            প্রতিষ্ঠানের লক্ষ্য, শিক্ষাদর্শ ও ভবিষ্যৎ পরিকল্পনা সম্পর্কিত দিকনির্দেশনা
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Chairman Desk */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-bl-full pointer-events-none" />
            <div>
              <div className="flex items-center gap-4 mb-4">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-[#0f2e5a] to-blue-600 text-white flex items-center justify-center font-bold text-2xl shadow-md border-2 border-amber-400 shrink-0">
                  CH
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-0.5 rounded-full">
                    চেয়ারম্যানের বাণী
                  </span>
                  <h4 className="text-lg font-bold text-slate-800 dark:text-slate-100 mt-1 font-bengali">
                    ব্রিগেডিয়ার জেনারেল (অব.) ড. আসাদুল হক
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">সভাপতি, পরিচালনা পর্ষদ &bull; বর্ণমালা আইডিয়াল স্কুল</p>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-bengali italic border-l-4 border-amber-500 pl-4 py-1">
                "শিক্ষাই একটি জাতির আত্মমর্যাদা ও সমৃদ্ধির প্রধান চালিকাশক্তি। বর্ণমালা আইডিয়াল স্কুল কেবল প্রাতিষ্ঠানিক সনদ প্রদানের লক্ষ্যে পরিচালিত হয় না; বরং শিক্ষার্থীদের মেধা, সৃজনশীলতা, দেশপ্রেম ও নৈতিক মূল্যবোধের সমন্বয়ে একবিংশ শতাব্দীর আলোকিত মানুষ হিসেবে গড়ে তুলতে আমরা প্রতিজ্ঞাবদ্ধ। আমি বিশ্বাস করি, সুশৃঙ্খল পরিবেশ ও আধুনিক প্রযুক্তির সর্বোচ্চ ব্যবহারে আমাদের শিক্ষার্থীরা বিশ্বমঞ্চে সাফল্য অর্জন করবে।"
              </p>
            </div>
            <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs">
              <span className="text-slate-400 font-semibold font-outfit">Governing Body &bull; Dhanmondi, Dhaka</span>
              <span className="text-amber-600 font-bold hover:underline cursor-pointer">সম্পূর্ণ বাণী পড়ুন &rarr;</span>
            </div>
          </div>

          {/* Principal Desk */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-bl-full pointer-events-none" />
            <div>
              <div className="flex items-center gap-4 mb-4">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-blue-700 to-indigo-800 text-white flex items-center justify-center font-bold text-2xl shadow-md border-2 border-blue-400 shrink-0">
                  PR
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 rounded-full">
                    অধ্যক্ষের বাণী
                  </span>
                  <h4 className="text-lg font-bold text-slate-800 dark:text-slate-100 mt-1 font-bengali">
                    অধ্যক্ষ মোঃ মিজানুর রহমান
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">প্রতিষ্ঠান প্রধান &bull; এম.এড (ঢাকা বিশ্ববিদ্যালয়)</p>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-bengali italic border-l-4 border-blue-600 pl-4 py-1">
                "সম্মানিত অভিভাবক ও প্রিয় শিক্ষার্থীবৃন্দ, বর্ণমালা আইডিয়াল স্কুলে আপনাদের সকলকে আন্তরিক শুভেচ্ছা। ২০০০ সালে প্রতিষ্ঠিত এ বিদ্যাপীঠ আজ ঢাকা মহানগরীর অন্যতম শ্রেষ্ঠ শিক্ষাপ্রতিষ্ঠান হিসেবে স্বীকৃত। আমরা প্রতিটি শিক্ষার্থীর অন্তর্নিহিত সুপ্ত প্রতিভাকে বিকশিত করতে নিরলস কাজ করে যাচ্ছি। আধুনিক আইসিটি ল্যাব, বিজ্ঞান গবেষণাগার ও দক্ষ শিক্ষক মণ্ডলীর আন্তরিক পাঠদান নিশ্চিত করে প্রতিটি শিক্ষার্থীকে আগামীর জন্য প্রস্তুত করছি।"
              </p>
            </div>
            <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs">
              <span className="text-slate-400 font-semibold font-outfit">Principal's Secretariat &bull; Bornomala School</span>
              <span className="text-blue-600 font-bold hover:underline cursor-pointer">সম্পূর্ণ বাণী পড়ুন &rarr;</span>
            </div>
          </div>

        </div>
      </section>

      {/* 8. AT A GLANCE / SCHOOL STATISTICS BANNER (KCPSC Counter Ribbon) */}
      <section className="bg-gradient-to-r from-[#0b1c34] via-[#0f2e5a] to-[#16365f] text-white py-12 px-4 shadow-xl my-6">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div className="p-4 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-sm">
            <div className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-amber-400 font-outfit">১,৫০০+</div>
            <div className="text-xs sm:text-sm text-slate-200 mt-1 font-medium font-bengali">অধ্যয়নরত শিক্ষার্থী (১ম - ১০ম)</div>
          </div>
          <div className="p-4 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-sm">
            <div className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-amber-400 font-outfit">৮৫+</div>
            <div className="text-xs sm:text-sm text-slate-200 mt-1 font-medium font-bengali">অভিজ্ঞ ও প্রশিক্ষণপ্রাপ্ত শিক্ষক</div>
          </div>
          <div className="p-4 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-sm">
            <div className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-amber-400 font-outfit">১০০%</div>
            <div className="text-xs sm:text-sm text-slate-200 mt-1 font-medium font-bengali">বোর্ড পরীক্ষায় পাসের হার (জিপিএ ৫)</div>
          </div>
          <div className="p-4 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-sm">
            <div className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-amber-400 font-outfit">২৬+</div>
            <div className="text-xs sm:text-sm text-slate-200 mt-1 font-medium font-bengali">বছরের গৌরবময় ঐতিহ্য (স্থাপিত ২০০০)</div>
          </div>
        </div>
      </section>

      {/* 9. NOTICE BOARD & ACADEMIC CALENDAR (Split Columns Layout) */}
      <section id="notices" className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Official Notice Board (7 Cols) */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap justify-between items-center gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-red-100 dark:bg-red-950 text-red-600 flex items-center justify-center">
                    <Bell className="w-4 h-4" />
                  </div>
                  <h4 className="text-xl font-extrabold text-[#0f2e5a] dark:text-blue-400 font-bengali">
                    অফিসিয়াল নোটিশ বোর্ড
                  </h4>
                </div>

                {/* Tabs */}
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
                  {(['All', 'Academic', 'Exam', 'Admission'] as const).map(tab => (
                    <button
                      key={tab}
                      onClick={() => setNoticeTab(tab)}
                      className={`px-2.5 py-1 rounded-lg transition ${
                        noticeTab === tab
                          ? 'bg-blue-600 text-white shadow'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                      }`}
                    >
                      {tab === 'All' ? 'সকল' : tab === 'Academic' ? 'একাডেমিক' : tab === 'Exam' ? 'পরীক্ষা' : 'ভর্তি'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Notice List */}
              <div className="space-y-3.5">
                {filteredNotices.slice(0, 5).map(n => (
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
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            n.priority === 'High' 
                              ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300' 
                              : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                          }`}>
                            {n.category}
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono">• {n.date}</span>
                        </div>
                        <h5 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 group-hover:text-blue-600 transition truncate">
                          {n.title}
                        </h5>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                          {n.content}
                        </p>
                      </div>
                    </div>

                    {/* Download Button */}
                    <button 
                      onClick={() => alert(`ডাউনলোড হচ্ছে: ${n.title} (PDF Document)`)}
                      className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-600 dark:text-slate-300 transition shrink-0"
                      title="Download PDF"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs">
              <span className="text-slate-400">সর্বমোট {filteredNotices.length} টি বিজ্ঞপ্তি প্রদর্শিত হচ্ছে</span>
              <a href="#notices" className="text-blue-600 dark:text-blue-400 font-bold hover:underline flex items-center gap-1">
                <span>নোটিশ আর্কাইভ দেখুন</span>
                <ChevronRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Right Column: Academic Calendar & Events (5 Cols) */}
          <div id="calendar" className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-600 flex items-center justify-center">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xl font-extrabold text-[#0f2e5a] dark:text-blue-400 font-bengali">
                      একাডেমিক ক্যালেন্ডার
                    </h4>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      লাইভ রিয়েলটাইম
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button 
                    onClick={handlePrevCalMonth} 
                    className="p-1.5 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition text-slate-700 dark:text-slate-300"
                    title="পূর্ববর্তী মাস"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-bold px-2 text-[#0f2e5a] dark:text-blue-300 font-bengali min-w-[110px] text-center">
                    {bnMonths[calMonth]} {toBnDigits(calYear)}
                  </span>
                  <button 
                    onClick={handleNextCalMonth} 
                    className="p-1.5 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition text-slate-700 dark:text-slate-300"
                    title="পরবর্তী মাস"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleJumpToToday}
                    className="ml-1 text-[11px] font-bold bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 text-blue-700 dark:text-blue-300 px-2 py-1 rounded-lg border border-blue-200 dark:border-blue-800 transition font-bengali"
                    title="আজকের দিনে ফিরে যান"
                  >
                    আজ
                  </button>
                </div>
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-1.5 text-center mb-4">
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
              <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 rounded-2xl p-4 mt-4">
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

      {/* 10. ACADEMIC PROGRAMS & CURRICULUM (KCPSC Academic Overview) */}
      <section id="academics" className="bg-slate-100/70 dark:bg-slate-900/40 py-16 px-4 border-y border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-100 dark:bg-blue-950 px-3 py-1 rounded-full font-bengali">
              পাঠ্যক্রম ও শ্রেণি বিন্যাস
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0f2e5a] dark:text-blue-400 mt-2 font-bengali">
              একাডেমিক কার্যক্রম ও বিভাগ সমূহ
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ড (NCTB) নির্দেশিত আধুনিক শিক্ষা ব্যবস্থা
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Primary Section */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-md hover:shadow-xl transition transform hover:-translate-y-1">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950 text-amber-600 flex items-center justify-center text-2xl mb-4 font-bold">
                🌱
              </div>
              <h4 className="text-lg font-bold text-slate-800 dark:text-slate-100 font-bengali mb-1">প্রাথমিক শাখা (১ম - ৫ম)</h4>
              <p className="text-xs font-semibold text-amber-600 mb-3">Primary Education Section</p>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-bengali">
                শিশুর কোমল মনের সার্বিক বিকাশ, আনন্দঘন পাঠদান, প্রাথমিক ভাষা দক্ষতা, সাধারণ গণিত ও চারুকলার বাস্তবভিত্তিক অনুশীলন।
              </p>
              <ul className="mt-4 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> শিশুবান্ধব মাল্টিমিডিয়া ক্লাসরুম</li>
                <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> স্পোকেন ইংলিশ ও হাতের লেখা উন্নয়ন</li>
                <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> সার্বক্ষণিক বিশেষ যত্ন ও কাউন্সিলিং</li>
              </ul>
            </div>

            {/* Junior Secondary */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-md hover:shadow-xl transition transform hover:-translate-y-1">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-600 flex items-center justify-center text-2xl mb-4 font-bold">
                📘
              </div>
              <h4 className="text-lg font-bold text-slate-800 dark:text-slate-100 font-bengali mb-1">নিম্ন মাধ্যমিক (৬ষ্ঠ - ৮ম)</h4>
              <p className="text-xs font-semibold text-blue-600 mb-3">Junior Secondary Section</p>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-bengali">
                অভিজ্ঞতা ভিত্তিক নতুন শিক্ষাক্রম অনুসারে দলগত কাজ, বিজ্ঞান প্রজেক্ট, তথ্য ও যোগাযোগ প্রযুক্তি এবং আইসিটি সাক্ষরতা।
              </p>
              <ul className="mt-4 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> বেসিক প্রোগ্রামিং ও রোবোটিক্স ল্যাব</li>
                <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> সাধারণ বিজ্ঞান ল্যাব প্র্যাকটিক্যাল</li>
                <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> স্কাউট, গার্লস গাইড ও স্পোর্টস ক্লাব</li>
              </ul>
            </div>

            {/* Secondary Section */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-md hover:shadow-xl transition transform hover:-translate-y-1">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center text-2xl mb-4 font-bold">
                🔬
              </div>
              <h4 className="text-lg font-bold text-slate-800 dark:text-slate-100 font-bengali mb-1">মাধ্যমিক শাখা (৯ম - ১০ম)</h4>
              <p className="text-xs font-semibold text-emerald-600 mb-3">Secondary Section (SSC Preparatory)</p>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-bengali">
                বিজ্ঞান ও ব্যবসায় শিক্ষা বিভাগে দক্ষ শিক্ষকমণ্ডলী দ্বারা পরিচালিত পূর্ণাঙ্গ এসএসসি বোর্ড পরীক্ষা প্রস্তুতি ও ধারাবাহিক মূল্যায়ন।
              </p>
              <ul className="mt-4 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> ফিজিক্স, কেমিস্ট্রি ও বায়োলজি ল্যাব</li>
                <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> নিয়মিত মডেল টেস্ট ও ওএমআর স্ক্যানিং</li>
                <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> ১০০% জিপিএ ৫ অর্জনের সমন্বিত লক্ষ্যমাত্রা</li>
              </ul>
            </div>

          </div>
        </div>
      </section>

      {/* 11. CAMPUS FACILITIES (KCPSC Standard Facilities Grid) */}
      <section id="facilities" className="max-w-7xl mx-auto px-4 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-100 dark:bg-blue-950 px-3 py-1 rounded-full font-bengali">
            অবকাঠামো ও সুবিধা
          </span>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0f2e5a] dark:text-blue-400 mt-2 font-bengali">
            বিশ্বমানের ক্যাম্পাস সুবিধা সমূহ
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            নিরাপদ, আধুনিক ও শিক্ষার্থীবান্ধব পরিবেশ নিশ্চিত করতে আমরা প্রতিশ্রুতিবদ্ধ
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-2xl mb-4">💻</div>
            <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-1 font-bengali">আধুনিক আইসিটি ও রোবোটিক্স ল্যাব</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-bengali">
              ৬০+ অত্যাধুনিক কম্পিউটার, ব্রডব্যান্ড ইন্টারনেট এবং পাইথন ও রোবোটিক্সের প্রয়োজনীয় আধুনিক সরঞ্জাম।
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-2xl mb-4">🔬</div>
            <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-1 font-bengali">সমন্বিত বিজ্ঞান গবেষণাগার</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-bengali">
              পদার্থবিজ্ঞান, রসায়ন ও জীববিজ্ঞান পরীক্ষার জন্য আন্তর্জাতিক মানসম্মত ব্যবহারিক যন্ত্রপাতি ও রাসায়নিক উপকরণ।
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-2xl mb-4">📚</div>
            <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-1 font-bengali">সমৃদ্ধ ডিজিটাল লাইব্রেরি</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-bengali">
              ১৫,০০০+ এর অধিক পাঠ্য ও রেফারেন্স বই, ই-বুক রিডিং কর্নার ও নিরিবিলি পড়াশোনার সুপরিসর ব্যবস্থা।
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition">
            <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center text-2xl mb-4">🖥️</div>
            <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-1 font-bengali">স্মার্ট মাল্টিমিডিয়া ক্লাসরুম</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-bengali">
              ইন্টারেক্টিভ ডিজিটাল ডিসপ্লে ও প্রজেক্টরের মাধ্যমে প্রতিটি শ্রেণিকক্ষে চিত্র ও অ্যানিমেশন নির্ভর পাঠদান।
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition">
            <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center text-2xl mb-4">⚽</div>
            <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-1 font-bengali">সুবিশাল খেলার মাঠ ও ইনডোর স্পোর্টস</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-bengali">
              ক্রিকেট, ফুটবল ও ভলিবলের পাশাপাশি ইনডোর টেবিল টেনিস, দাবা ও বার্ষিক ক্রীড়া প্রতিযোগিতার সুব্যবস্থা।
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition">
            <div className="w-12 h-12 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center text-2xl mb-4">🚌</div>
            <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-1 font-bengali">নিরাপদ স্কুল বাস ও সার্বক্ষণিক সিসিটিভি</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-bengali">
              জিপিএস ট্র্যাকিংযুক্ত নিজস্ব পরিবহন নেটওয়ার্ক এবং পুরো ক্যাম্পাসজুড়ে ১০০+ সিসিটিভি ক্যামেরার নজরদারি।
            </p>
          </div>

        </div>
      </section>

      {/* 12. PHOTO GALLERY SECTION */}
      <section id="gallery" className="bg-slate-100/70 dark:bg-slate-900/40 py-16 px-4 border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto">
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
            <div className="flex items-center gap-1.5 bg-white dark:bg-slate-800 p-1.5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 text-xs font-bold font-bengali">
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
      <section id="contact" className="max-w-7xl mx-auto px-4 py-16">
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
                  বর্ণমালা আইডিয়াল স্কুল, হাউস ১৪, রোড ৫, ধানমন্ডি, ঢাকা - ১২০৫, বাংলাদেশ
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

      {/* 14. COMPREHENSIVE INSTITUTIONAL FOOTER (KCPSC Aesthetic) */}
      <footer className="bg-[#0b1c34] text-slate-400 py-12 px-4 text-xs sm:text-sm mt-auto border-t-4 border-amber-500">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          
          {/* Col 1: About School */}
          <div>
            <div className="flex items-center gap-3 mb-3">
              <img src="/logo.png" alt="Logo" className="w-10 h-10 object-contain drop-shadow" />
              <div>
                <h5 className="text-white font-extrabold text-base font-bengali leading-tight">বর্ণমালা আইডিয়াল স্কুল</h5>
                <span className="text-[10px] text-blue-300 font-mono">ESTD 2000 &bull; DHANMONDI</span>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-slate-400 font-bengali">
              শিক্ষা, শৃঙ্খলা ও নৈতিক চরিত্রের এক অনন্য সমন্বয়। জাতীয় শিক্ষাক্রম অনুসারে মানসম্মত ও আধুনিক ডিজিটাল শিক্ষায় রাজধানী ঢাকার অন্যতম শীর্ষ বিদ্যাপীঠ।
            </p>
            <div className="mt-3 text-[11px] text-slate-400 space-y-0.5">
              <p>EIIN: 134215 &bull; স্কুল কোড: ১৪২১</p>
              <p>মাধ্যমিক ও উচ্চ মাধ্যমিক শিক্ষা বোর্ড, ঢাকা</p>
            </div>
          </div>

          {/* Col 2: Quick Links */}
          <div>
            <h5 className="text-white font-bold mb-3.5 pb-1 border-b border-white/10 font-bengali text-sm">
              গুরুত্বপূর্ণ লিঙ্ক সমূহ
            </h5>
            <ul className="space-y-2 text-xs font-bengali">
              <li><a href="#about" className="hover:text-amber-400 transition flex items-center gap-1.5"><ChevronRight className="w-3 h-3 text-amber-500" /> স্কুল পরিচিতি ও ইতিহাস</a></li>
              <li><a href="#academics" className="hover:text-amber-400 transition flex items-center gap-1.5"><ChevronRight className="w-3 h-3 text-amber-500" /> শিক্ষা কার্যক্রম ও পাঠ্যক্রম</a></li>
              <li><a href="#calendar" className="hover:text-amber-400 transition flex items-center gap-1.5"><ChevronRight className="w-3 h-3 text-amber-500" /> বার্ষিক একাডেমিক ক্যালেন্ডার</a></li>
              <li><a href="#facilities" className="hover:text-amber-400 transition flex items-center gap-1.5"><ChevronRight className="w-3 h-3 text-amber-500" /> ক্যাম্পাস সুবিধা সমূহ</a></li>
              <li><a href="#notices" className="hover:text-amber-400 transition flex items-center gap-1.5"><ChevronRight className="w-3 h-3 text-amber-500" /> অফিসিয়াল নোটিশ বোর্ড</a></li>
            </ul>
          </div>

          {/* Col 3: Portal Links */}
          <div>
            <h5 className="text-white font-bold mb-3.5 pb-1 border-b border-white/10 font-bengali text-sm">
              ইআরপি ম্যানেজমেন্ট পোর্টাল
            </h5>
            <ul className="space-y-2 text-xs font-bengali">
              <li><Link href="/admin" className="hover:text-amber-400 transition flex items-center gap-1.5"><Shield className="w-3 h-3 text-blue-400" /> সুপার অ্যাডমিন প্যানেল</Link></li>
              <li><Link href="/teacher" className="hover:text-amber-400 transition flex items-center gap-1.5"><UserCheck className="w-3 h-3 text-emerald-400" /> শিক্ষক পোর্টাল (হাজিরা ও নম্বর)</Link></li>
              <li><Link href="/accountant" className="hover:text-amber-400 transition flex items-center gap-1.5"><CreditCard className="w-3 h-3 text-amber-400" /> হিসাব বিভাগ (ফি ও পেমেন্ট)</Link></li>
              <li><Link href="/student" className="hover:text-amber-400 transition flex items-center gap-1.5"><GraduationCap className="w-3 h-3 text-purple-400" /> শিক্ষার্থী পোর্টাল (রুটিন ও রেজাল্ট)</Link></li>
            </ul>
          </div>

          {/* Col 4: Emergency Contacts & Admission */}
          <div>
            <h5 className="text-white font-bold mb-3.5 pb-1 border-b border-white/10 font-bengali text-sm">
              যোগাযোগ ও জরুরি হেল্পলাইন
            </h5>
            <p className="text-xs text-slate-300 mb-2 font-mono">+৮৮০ ২-৯৮৭৬৫৪৩ (অফিস)</p>
            <p className="text-xs text-slate-300 mb-4 font-mono">+৮৮০ ১৭১১-২৩৪৫৬৭ (ভর্তি)</p>
            <button 
              onClick={() => setIsAdmissionOpen(true)}
              className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold py-2.5 rounded-xl text-xs transition shadow-md font-bengali"
            >
              অনলাইনে ভর্তি আবেদন ২০২৬-২৭
            </button>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="max-w-7xl mx-auto pt-6 border-t border-slate-800 flex flex-wrap justify-between items-center text-xs text-slate-500 font-bengali gap-2">
          <div>
            &copy; ২০২৬ বর্ণমালা আইডিয়াল স্কুল (Bornomala Ideal School). সর্বস্বত্ব সংরক্ষিত।
          </div>
          <div className="flex items-center gap-3">
            <span>ঢাকা, বাংলাদেশ</span>
            <span>•</span>
            <span className="font-sans text-[11px]">Next.js 14 & Express MongoDB Production Architecture</span>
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
                <p className="text-[11px] text-slate-500">বর্ণমালা আইডিয়াল স্কুল &bull; ধানমন্ডি, ঢাকা</p>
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

      {/* 2-Minute Auto-Logout Floating Security Badge */}
      {autoLogoutSeconds !== null && activeSession && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0f2e5a]/95 text-white border-2 border-amber-400/80 shadow-2xl rounded-2xl p-4 backdrop-blur-md max-w-sm animate-in fade-in slide-in-from-bottom-4 duration-300">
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
              <div className="flex items-center gap-2 mt-2.5">
                <button
                  onClick={handleImmediateLogout}
                  className="text-[11px] font-bold bg-rose-600 hover:bg-rose-500 text-white px-2.5 py-1 rounded-lg transition font-bengali flex items-center gap-1 shadow"
                >
                  <LogOut className="w-3 h-3" />
                  <span>এখনই লগআউট</span>
                </button>
                <Link
                  href={`/${activeSession.role.toLowerCase()}`}
                  className="text-[11px] font-bold bg-blue-600 hover:bg-blue-500 text-white px-2.5 py-1 rounded-lg transition font-bengali shadow"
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
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white border-2 border-red-500 shadow-2xl rounded-2xl p-4 max-w-sm animate-in fade-in slide-in-from-bottom-3 duration-200">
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
                  className="text-[10px] font-bold text-slate-400 hover:text-white px-2 py-0.5 rounded transition font-bengali"
                >
                  ঠিক আছে
                </button>
                <Link
                  href="/login"
                  className="text-[10px] font-bold bg-amber-500 hover:bg-amber-400 text-slate-900 px-2.5 py-1 rounded-lg transition font-bengali"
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
