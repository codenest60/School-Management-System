'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Clock, Phone, Mail, Calendar, MapPin, ChevronRight, ChevronLeft,
  Bell, Menu, X, Download, ExternalLink, GraduationCap, FileText, CreditCard,
  Shield, User, Images
} from 'lucide-react';
import { api, INITIAL_NOTICES, INITIAL_URGENT_NOTICES, INITIAL_CLASSES, INITIAL_SCHOOL_SETTINGS, MediaItem, PublicTeacher } from '@/lib/api';
import { ALL_GALLERY_IMAGES, HOMEPAGE_GALLERY_IMAGES, GalleryPhoto } from '@/lib/galleryData';
import StudentForm, { StudentFormData } from '@/components/shared/StudentForm';
import AutoLogoutBanner from '@/components/shared/AutoLogoutBanner';
import FolkSideBorders from '@/components/shared/FolkSideBorders';
import GalleryLightbox from '@/components/shared/GalleryLightbox';

export default function PublicHomePage() {
  // 1. Live Dhaka Clock & Date State
  const [dhakaTime, setDhakaTime] = useState<string>('--:--:-- --');
  const [dhakaDateBn, setDhakaDateBn] = useState<string>('');
  const [dhakaDateEn, setDhakaDateEn] = useState<string>('');

  // 2. Banner Slider State with Smooth Transition (fallback local images + live Cloudinary override)
  const defaultBannerSlides = [
    {
      id: 'default-banner-1',
      image: '/banner/banner1.jpg',
      alt: 'Bornomala Ideal School Campus Banner 1'
    },
    {
      id: 'default-banner-2',
      image: '/banner/banner2.jpg',
      alt: 'Bornomala Ideal School Campus Banner 2'
    }
  ];

  const [liveMedia, setLiveMedia] = useState<MediaItem[]>([]);
  const [publicTeachers, setPublicTeachers] = useState<PublicTeacher[]>([]);
  const [currentSlide, setCurrentSlide] = useState<number>(0);
  const [isSliderPaused, setIsSliderPaused] = useState<boolean>(false);

  // 3. Live Notices, Urgent Ticker & School Settings
  const [liveNotices, setLiveNotices] = useState<any[]>(INITIAL_NOTICES);
  const [urgentTickerItems, setUrgentTickerItems] = useState<any[]>(INITIAL_URGENT_NOTICES);
  const [schoolSettings, setSchoolSettings] = useState<any>(INITIAL_SCHOOL_SETTINGS);

  useEffect(() => {
    try {
      const cachedNotices = localStorage.getItem('bornomala_notices');
      if (cachedNotices) setLiveNotices(JSON.parse(cachedNotices));
      const cachedUrgent = localStorage.getItem('bornomala_urgent_notices');
      if (cachedUrgent) setUrgentTickerItems(JSON.parse(cachedUrgent));
      const cachedMedia = localStorage.getItem('bornomala_media');
      if (cachedMedia) {
        const parsed = JSON.parse(cachedMedia);
        if (Array.isArray(parsed)) setLiveMedia(parsed);
      }
      const cachedTeachers = localStorage.getItem('bornomala_public_teachers');
      if (cachedTeachers) {
        const parsed = JSON.parse(cachedTeachers);
        if (Array.isArray(parsed)) setPublicTeachers(parsed);
      }
      const cachedSettings = localStorage.getItem('bornomala_settings');
      if (cachedSettings) {
        setSchoolSettings((prev: any) => ({ ...prev, ...JSON.parse(cachedSettings) }));
      }
    } catch {
      // Ignore invalid cached storage
    }

    api.getNoticesSecure().then(res => {
      if (res.ok && Array.isArray(res.data)) {
        setLiveNotices(res.data);
        localStorage.setItem('bornomala_notices', JSON.stringify(res.data));
      }
    });

    api.getUrgentNoticesSecure().then(res => {
      if (res.ok && Array.isArray(res.data)) {
        setUrgentTickerItems(res.data);
        localStorage.setItem('bornomala_urgent_notices', JSON.stringify(res.data));
      }
    });

    api.getMediaSecure().then(res => {
      if (res.ok && Array.isArray(res.data)) {
        setLiveMedia(res.data);
        try {
          localStorage.setItem('bornomala_media', JSON.stringify(res.data));
        } catch {
          // Ignore storage write error
        }
      }
    });

    api.getPublicTeachersSecure().then(res => {
      if (res.ok && Array.isArray(res.data)) {
        setPublicTeachers(res.data);
        try {
          localStorage.setItem('bornomala_public_teachers', JSON.stringify(res.data));
        } catch {
          // Ignore storage write error
        }
      }
    });

    api.getSettingsSecure().then(res => {
      if (res.ok && res.data && typeof res.data === 'object') {
        setSchoolSettings((prev: any) => {
          const merged = { ...prev, ...res.data };
          try {
            localStorage.setItem('bornomala_settings', JSON.stringify(merged));
          } catch {
            // Ignore storage write error
          }
          return merged;
        });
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
    { id: '#teachers', label: 'শিক্ষকমণ্ডলী' },
    { id: '#notices', label: 'বিজ্ঞপ্তি ফলক', isNoticeModal: true },
    { id: '#gallery', label: 'গ্যালারি' },
    { id: '#contact', label: 'যোগাযোগ' },
  ];

  // Managing Committee Members — Bornomala Bohumukhi Shomobay Shomity
  // Default local fallback members; overridden automatically when uploaded via Admin → Media → Shomiti.
  const DEFAULT_COMMITTEE_MEMBERS = [
    { id: 1, name: 'Mohammad Saifullah', role: 'President', photo: '/assets/President.jpeg' },
    { id: 2, name: 'Khorshed Alam', role: 'Senior Vice-President', photo: '/assets/khorshed-alam.jpeg' },
    { id: 3, name: 'Rabi Deb', role: 'Vice-President', photo: '/assets/rabi-deb.jpeg' },
    { id: 4, name: 'Swagatom Dewan', role: 'General Secretary', photo: '/assets/Headmaster.jpeg' },
    { id: 5, name: 'Ratan Kumar Roy', role: 'Member', photo: '/assets/ratan-kumar-roy.png' },
    { id: 6, name: 'Bhabatosh Saha', role: 'Member', photo: '/assets/bhabatosh-saha.jpeg' },
    { id: 7, name: 'Abul Kalam', role: 'Member', photo: '/assets/abul-kalam.jpeg' },
    { id: 8, name: 'Rowshan Ara', role: 'Member', photo: '' },
    { id: 9, name: 'Saifuddin Abu Ansari', role: 'Member', photo: '/assets/saifuddin-abu-ansari.jpeg' },
    { id: 10, name: 'Raihan Akter', role: 'Member', photo: '/assets/raihan-akter.jpeg' },
    { id: 11, name: 'Liton Kumar Baidya', role: 'Member', photo: '/assets/liton-kumar-baidya.jpeg' },
    { id: 12, name: 'Akra Marma', role: 'Member', photo: '' },
  ];

  // Derived live Cloudinary media lists with local fallback
  const sortMedia = (list: MediaItem[]) =>
    [...list].sort((a, b) => {
      const diff = (Number(a.order) || 0) - (Number(b.order) || 0);
      if (diff !== 0) return diff;
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });

  const liveBannerItems = sortMedia(liveMedia.filter(m => m.category === 'banner'));
  const bannerSlides =
    liveBannerItems.length > 0
      ? liveBannerItems.map((m, idx) => ({
          id: m.id,
          image: m.url,
          alt: m.title || `Bornomala Ideal School Banner ${idx + 1}`,
        }))
      : defaultBannerSlides;

  const liveGalleryItems = sortMedia(liveMedia.filter(m => m.category === 'gallery'));
  const allGalleryImages: GalleryPhoto[] =
    liveGalleryItems.length > 0
      ? liveGalleryItems.map((m, idx) => ({
          id: m.id,
          src: m.url,
          alt: m.title || `Bornomala Ideal School Photo ${idx + 1}`,
        }))
      : ALL_GALLERY_IMAGES;
  const homepageGalleryImages: GalleryPhoto[] =
    liveGalleryItems.length > 0 ? allGalleryImages.slice(0, 4) : HOMEPAGE_GALLERY_IMAGES;

  const liveLogoItems = liveMedia.filter(m => m.category === 'logo');
  const schoolLogoUrl =
    liveLogoItems.find(m => String(m.subtitle || '').toLowerCase() === 'school')?.url || '/school_logo.jpeg';
  const shomityLogoUrl =
    liveLogoItems.find(m => String(m.subtitle || '').toLowerCase() === 'shomity')?.url || '/committee_logo.jpeg';
  const schoolNameEn = schoolSettings.schoolName || INITIAL_SCHOOL_SETTINGS.schoolName;
  const schoolNameBn = schoolSettings.bengaliName || INITIAL_SCHOOL_SETTINGS.bengaliName;
  const shomityNameEn = schoolSettings.shomityName || INITIAL_SCHOOL_SETTINGS.shomityName;
  const shomityNameBn = schoolSettings.shomityNameBn || INITIAL_SCHOOL_SETTINGS.shomityNameBn;

  const liveCommitteeItems = sortMedia(liveMedia.filter(m => m.category === 'committee'));
  const COMMITTEE_MEMBERS =
    liveCommitteeItems.length > 0
      ? liveCommitteeItems.map((m, idx) => ({
          id: idx + 1,
          name: m.title || `Member ${idx + 1}`,
          role: m.subtitle || 'Member',
          photo: m.url,
        }))
      : DEFAULT_COMMITTEE_MEMBERS;

  const presidentPhoto =
    COMMITTEE_MEMBERS.find(m => m.role === 'President' && m.photo)?.photo || '/assets/President.jpeg';
  const headmasterPhoto =
    COMMITTEE_MEMBERS.find(m => m.role === 'General Secretary' && m.photo)?.photo || '/assets/Headmaster.jpeg';

  // Teachers Showcase — combines public teacher profiles with live Cloudinary teacher photos
  const liveTeacherMedia = sortMedia(liveMedia.filter(m => m.category === 'teacher'));
  const teacherMediaById = new Map<string, MediaItem>();
  for (const m of liveTeacherMedia) {
    if (m.teacherId) teacherMediaById.set(m.teacherId, m);
  }
  const TEACHER_CARDS: Array<{ id: string; name: string; designation: string; photo: string; avatarBg: string }> = [
    ...publicTeachers.map(t => {
      const media = teacherMediaById.get(t.id);
      return {
        id: t.id,
        name: t.name,
        designation: t.designation,
        photo: media?.url || t.photoUrl || '',
        avatarBg: t.avatarBg || '#0f2e5a',
      };
    }),
    ...liveTeacherMedia
      .filter(m => !m.teacherId || !publicTeachers.some(t => t.id === m.teacherId))
      .map(m => ({
        id: m.id,
        name: m.title || 'Teacher',
        designation: m.subtitle || 'Assistant Teacher',
        photo: m.url || '',
        avatarBg: '#0f2e5a',
      })),
  ];

  // 5. Gallery Lightbox State
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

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
  const [contactName, setContactName] = useState<string>('');
  const [contactPhone, setContactPhone] = useState<string>('');
  const [contactSubject, setContactSubject] = useState<string>('');
  const [contactBody, setContactBody] = useState<string>('');
  const [contactSubmitting, setContactSubmitting] = useState<boolean>(false);
  const [contactError, setContactError] = useState<string | null>(null);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    const senderName = contactName.trim();
    const phone = contactPhone.trim();
    const subject = contactSubject.trim() || 'General Inquiry';
    const message = contactBody.trim();

    if (!senderName || !phone || !message) {
      setContactError('অনুগ্রহ করে নাম, মোবাইল নম্বর এবং আপনার বার্তা লিখুন।');
      return;
    }

    setContactSubmitting(true);
    const res = await api.createMessage({ senderName, phone, subject, message });
    setContactSubmitting(false);

    if (!res.ok && !res.networkError) {
      setContactError(res.message || 'বার্তা পাঠাতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
      return;
    }

    const savedRecord = res.data || {
      messageId: `MSG-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`,
      senderName,
      phone,
      subject,
      message,
      submittedAt: new Date().toLocaleString('en-US', {
        timeZone: 'Asia/Dhaka',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }),
      status: 'Unread',
    };

    if (typeof window !== 'undefined') {
      try {
        const existing = JSON.parse(localStorage.getItem('bornomala_messages') || '[]');
        const nextList = [savedRecord, ...(Array.isArray(existing) ? existing : [])];
        localStorage.setItem('bornomala_messages', JSON.stringify(nextList));
      } catch {
        // Ignore storage errors
      }
    }

    setContactName('');
    setContactPhone('');
    setContactSubject('');
    setContactBody('');
    setContactSubmitted(true);
  };

  // Auto-advance banner slider with smooth transition every 5.5s
  useEffect(() => {
    if (currentSlide >= bannerSlides.length) {
      setCurrentSlide(0);
    }
  }, [bannerSlides.length, currentSlide]);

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

  // Exclude internal Teachers-only notices from public homepage notice board
  const filteredNotices = liveNotices.filter(n => n.targetAudience !== 'Teachers');

  return (
    <div className="relative flex flex-col min-h-dvh bg-slate-50 md:bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-blue-600 selection:text-white">
      <FolkSideBorders variant="home" />

      {/* 1. TOP BAR (Compact Institutional Top Ribbon) */}
      <div className="relative z-20 bg-[#0b1c34] md:bg-transparent text-slate-200 text-xs md:pt-1.5">
        <div className="w-full md:w-[86%] md:max-w-[1220px] mx-auto bg-[#0b1c34] py-1.5 px-4 border-b border-white/10 md:border md:rounded-xl shadow-sm flex flex-wrap justify-between items-center gap-2">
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
            {schoolSettings.phone && (
              <span className="hidden lg:inline-flex items-center gap-1.5 hover:text-white transition">
                <Phone className="w-3.5 h-3.5 text-amber-400" />
                <span>{toBnDigits(schoolSettings.phone)}</span>
              </span>
            )}
            <span className="hidden lg:inline-flex items-center gap-1.5 hover:text-white transition">
              <Mail className="w-3.5 h-3.5 text-amber-400" />
              <span>{schoolSettings.email || 'info@bornomalaschool.edu.bd'}</span>
            </span>
            <span className="bg-blue-900/60 border border-blue-500/30 px-2 py-0.5 rounded text-[11px] font-semibold text-blue-200">
              EIIN: {schoolSettings.eiin ?? '0'}
            </span>
            <span className="bg-slate-800/80 border border-slate-700 px-2 py-0.5 rounded text-[11px] font-semibold text-slate-200">
              কোড: {schoolSettings.schoolCode ?? '0'}
            </span>

          </div>
        </div>
      </div>

      {/* 2. INSTITUTION BRANDING HEADER (Compact Logo & Title Layout) */}
      <div className="relative z-10 bg-white md:bg-transparent dark:bg-slate-900 dark:md:bg-transparent md:pt-2 transition-colors">
        <div className="w-full md:w-[86%] md:max-w-[1220px] mx-auto bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 md:border md:rounded-xl py-2 sm:py-2.5 px-4 md:px-5 shadow-sm flex flex-col md:flex-row justify-between items-center gap-2 sm:gap-3">
          
          {/* Logo & School Name */}
          <Link href="/" className="flex items-center gap-3 group text-left">
            <div className="relative">
              <img 
                src={schoolLogoUrl} 
                alt={`${schoolNameEn} Logo`} 
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-contain bg-white p-0.5 border border-slate-200 dark:border-slate-700 shadow-sm group-hover:scale-105 transition transform duration-300"
              />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl md:text-2xl font-extrabold text-[#0f2e5a] dark:text-blue-400 font-bengali tracking-tight leading-tight">
                {schoolNameBn}
              </h1>
              <h2 className="text-[11px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 font-outfit uppercase tracking-wider">
                {schoolNameEn} &bull; Khagrachari
              </h2>
              <div className="flex flex-wrap items-center justify-start gap-1.5 mt-0.5 text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                <span className="text-blue-700 dark:text-blue-400 font-semibold font-bengali">স্থাপিত: ২০১৬ খ্রিষ্টাব্দ</span>
                <span>•</span>
                <span className="font-bengali">মেহেদীবাগ, গঞ্জপাড়া রোড, খাগড়াছড়ি সদর, খাগড়াছড়ি - ৪৪০০</span>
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
                  {toBnDigits(schoolSettings.emergencyPhone || schoolSettings.phone || '+880 1711-234567')}
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* 3. MAIN NAVIGATION BAR (Compact Deep Navy Blue Aesthetic) */}
      <header className="sticky top-0 z-40 w-full bg-[#0f2e5a] md:bg-transparent md:pt-2 pointer-events-none">
        <div className="pointer-events-auto w-full md:w-[86%] md:max-w-[1220px] mx-auto bg-[#0f2e5a] text-white px-4 flex justify-between items-center min-h-[2.75rem] gap-3 shadow-lg border-y border-blue-900/60 md:border md:rounded-t-xl">
          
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
          <div id="mobile-site-menu" className="pointer-events-auto lg:hidden md:w-[86%] md:max-w-[1220px] md:mx-auto bg-[#0c2447] text-white border-t border-blue-800 px-4 py-4 space-y-2 animate-in fade-in slide-in-from-top-3 duration-200 max-h-[calc(100dvh-4rem)] overflow-y-auto">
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
      <div className="relative z-10 w-full md:w-[86%] md:max-w-[1220px] mx-auto bg-gradient-to-r from-red-700 via-rose-700 to-red-800 text-white py-1 px-4 shadow-sm border-b border-red-900 overflow-hidden">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-black/30 backdrop-blur-sm px-2.5 py-0.5 rounded-md text-xs font-extrabold shrink-0 border border-white/20 tracking-wide font-bengali">
            <span className="w-2 h-2 rounded-full bg-yellow-300 pulse-dot"></span>
            <span>জরুরি নোটিশ:</span>
          </div>
          <div
            onClick={() => setIsNoticeOpen(true)}
            className="overflow-hidden relative flex-1 text-xs sm:text-sm font-medium"
          >
            <div
              className="animate-marquee hover:pause cursor-pointer whitespace-nowrap font-bengali"
              style={{
                animationDuration: `${Math.max(10, Math.min(120, Number(schoolSettings.tickerSpeed) || 45))}s`,
              }}
            >
              {urgentTickerItems.length > 0 ? (
                urgentTickerItems.map((u, idx) => (
                  <span key={u.id || u._id || idx} className="inline-block mr-10">
                    ★ {u.text}
                  </span>
                ))
              ) : (
                <span>★ বর্ণমালা আইডিয়াল স্কুল, মেহেদীবাগ — স্বাগতম!</span>
              )}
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
        className="relative z-10 w-full md:w-[86%] md:max-w-[1220px] mx-auto overflow-hidden bg-slate-900 text-white select-none group md:shadow-xl"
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
      <section className="w-full md:w-[86%] md:max-w-[1220px] mx-auto px-4 md:px-6 -mt-6 sm:-mt-10 relative z-20">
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
            href="/fee-payment"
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
      <section className="relative z-10 w-full md:w-[86%] md:max-w-[1220px] mx-auto px-4 md:px-0 py-12 sm:py-14">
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
                      src={presidentPhoto}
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
                      সভাপতি, পরিচালনা পর্ষদ &bull; {schoolNameBn}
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
                      src={headmasterPhoto}
                      alt="Swagatom Dewan"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 rounded-full">
                      প্রধান শিক্ষকের বাণী
                    </span>
                    <h4 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 mt-1 truncate">
                      Swagatom Dewan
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
                <span className="text-slate-400 font-semibold font-outfit">Headmaster&apos;s Secretariat &bull; {schoolNameEn}</span>
              </div>
            </div>
          </div>

          {/* 2. Bornomala Bohumukhi Shomobay Shomity (Middle on Mobile/Tablet, Full-Height Left Column on Desktop) */}
          <div id="committee" className="scroll-mt-16 lg:col-start-1 lg:col-span-7 lg:row-start-1 lg:row-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-7 shadow-xl flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden bg-white border border-slate-200 shadow-sm p-0.5 shrink-0 flex items-center justify-center">
                  <img
                    src={shomityLogoUrl}
                    alt={`${shomityNameEn} Logo`}
                    className="w-full h-full object-contain rounded-full"
                  />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 rounded-full font-bengali">
                    পরিচালনা পর্ষদ
                  </span>
                  <h3 className="text-lg sm:text-xl font-extrabold text-[#0f2e5a] dark:text-blue-300 mt-1 font-outfit leading-tight">
                    {shomityNameEn}
                  </h3>
                </div>
              </div>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full font-bengali">
                {toBnDigits(COMMITTEE_MEMBERS.length)} জন সদস্য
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

      {/* 8. TEACHERS & FACULTY SECTION */}
      <section id="teachers" className="relative z-10 scroll-mt-16 w-full md:w-[86%] md:max-w-[1220px] mx-auto px-4 md:px-0 pb-12 sm:pb-14">
        <div className="bg-white dark:bg-slate-900 py-10 sm:py-12 px-5 sm:px-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-800/60 text-[#0f2e5a] dark:text-blue-300 flex items-center justify-center shrink-0">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 bg-blue-100 dark:bg-blue-950 px-3 py-0.5 rounded-full font-bengali">
                  শিক্ষকমণ্ডলী
                </span>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0f2e5a] dark:text-blue-400 mt-1.5 font-bengali">
                  আমাদের সম্মানিত শিক্ষকবৃন্দ
                </h3>
              </div>
            </div>

            {TEACHER_CARDS.length > 0 && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0f2e5a] dark:text-blue-300 bg-blue-50 dark:bg-slate-800 px-3.5 py-1.5 rounded-full border border-blue-100 dark:border-slate-700 font-bengali">
                <GraduationCap className="w-4 h-4" />
                <span>মোট {toBnDigits(TEACHER_CARDS.length)} জন শিক্ষক</span>
              </span>
            )}
          </div>

          {TEACHER_CARDS.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/30 py-12 px-6 text-center">
              <div className="w-14 h-14 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 mx-auto flex items-center justify-center mb-3 shadow-sm">
                <GraduationCap className="w-7 h-7" />
              </div>
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200 font-bengali">
                শিক্ষকমণ্ডলীর তথ্য শীঘ্রই যুক্ত করা হবে
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-bengali">
                Admin Panel &rarr; Teachers ও Media Manager (Cloudinary) থেকে শিক্ষকের ছবি, নাম ও পদবি যোগ করলে এখানে দেখাবে।
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
              {TEACHER_CARDS.map((teacher, idx) => (
                <div
                  key={teacher.id}
                  className="relative rounded-2xl border border-slate-200/80 dark:border-slate-700/70 bg-slate-50/80 dark:bg-slate-800/40 p-4 sm:p-5 flex flex-col items-center text-center transition hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700"
                >
                  <span className="absolute top-2.5 left-2.5 text-[10px] font-mono font-bold text-slate-400 dark:text-slate-500">
                    {String(idx + 1).padStart(2, '0')}
                  </span>

                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-2 border-blue-200 dark:border-slate-700 bg-white dark:bg-slate-900 mb-3.5 flex items-center justify-center shrink-0 shadow-sm">
                    {teacher.photo ? (
                      <img
                        src={teacher.photo}
                        alt={teacher.name}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-slate-400 dark:text-slate-500">
                        <User className="w-9 h-9 sm:w-10 sm:h-10" />
                        <span className="text-[9px] uppercase tracking-wider font-semibold mt-0.5">Photo</span>
                      </div>
                    )}
                  </div>

                  <h4 className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100 leading-snug">
                    {teacher.name}
                  </h4>
                  <span className="mt-2 inline-block text-[11px] font-semibold px-3 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[#0f2e5a] dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/60 leading-snug">
                    {teacher.designation}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 9. PHOTO GALLERY SECTION */}
      <section id="gallery" className="relative z-10 scroll-mt-16 w-full md:w-[86%] md:max-w-[1220px] mx-auto px-4 md:px-0">
        <div className="bg-white dark:bg-slate-900 py-10 sm:py-12 px-5 sm:px-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-100 dark:bg-blue-950 px-3 py-1 rounded-full font-bengali">
                চিত্রশালা
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0f2e5a] dark:text-blue-400 mt-2 font-bengali">
                ক্যাম্পাস ফটো গ্যালারি
              </h3>
            </div>

            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0f2e5a] dark:text-blue-300 bg-blue-50 dark:bg-slate-800 px-3.5 py-1.5 rounded-full border border-blue-100 dark:border-slate-700 font-bengali">
              <Images className="w-4 h-4" />
              <span>মোট {allGalleryImages.length}টি ছবি</span>
            </span>
          </div>

          {/* 4 Serial Gallery Images (1, 2, 3, 4) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {homepageGalleryImages.map((photo, idx) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                aria-label={`Open photo ${idx + 1}`}
                className="group relative rounded-2xl overflow-hidden shadow-md aspect-[4/3] bg-slate-800 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0f2e5a]"
              >
                <img
                  src={photo.src}
                  alt={photo.alt}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
              </button>
            ))}
          </div>

          {/* See More Button */}
          <div className="mt-8 flex justify-center">
            <Link
              href="/gallery"
              className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-[#0f2e5a] hover:bg-blue-900 text-white text-sm font-bold shadow-md transition font-bengali"
            >
              <span>See More (আরও ছবি দেখুন)</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      <GalleryLightbox
        images={allGalleryImages}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />

      {/* 13. CONTACT & CAMPUS LOCATION */}
      <section id="contact" className="relative z-10 scroll-mt-16 w-full md:w-[86%] md:max-w-[1220px] mx-auto px-4 md:px-0 py-14">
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
                  {schoolSettings.campusAddressBn || INITIAL_SCHOOL_SETTINGS.campusAddressBn}
                </div>
              </div>

              <div className="flex items-start gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <Phone className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm">
                  <strong className="text-slate-800 dark:text-slate-100 font-bengali">টেলিফোন ও মোবাইল হেল্পলাইন:</strong><br />
                  {[schoolSettings.phone, schoolSettings.emergencyPhone].filter(Boolean).map(toBnDigits).join(', ')}
                  {schoolSettings.accountsPhone ? ` (হিসাব বিভাগ: ${toBnDigits(schoolSettings.accountsPhone)})` : ''}
                </div>
              </div>

              <div className="flex items-start gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm font-bengali">
                  <strong className="text-slate-800 dark:text-slate-100">অফিস পরিদর্শনের সময়সূচি:</strong><br />
                  {schoolSettings.officeHoursBn || INITIAL_SCHOOL_SETTINGS.officeHoursBn}
                </div>
              </div>
            </div>
          </div>

          {/* Quick Inquiry Form */}
          <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl">
            <h4 id="online-message-heading" className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1 font-bengali">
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
                onSubmit={handleContactSubmit}
                aria-labelledby="online-message-heading"
                className="space-y-3.5 text-xs sm:text-sm"
              >
                {contactError && (
                  <div
                    role="alert"
                    className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold font-bengali"
                  >
                    {contactError}
                  </div>
                )}
                <div>
                  <label htmlFor="contact-name" className="block font-semibold mb-1 text-slate-700 dark:text-slate-300 font-bengali">আপনার পূর্ণ নাম *</label>
                  <input 
                    id="contact-name"
                    name="senderName"
                    type="text" 
                    autoComplete="name"
                    required 
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="যেমন: ড. আসিফ মাহমুদ" 
                    className="w-full px-3.5 py-2.5 min-h-[44px] border rounded-xl dark:bg-slate-800 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none" 
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="contact-phone" className="block font-semibold mb-1 text-slate-700 dark:text-slate-300 font-bengali">মোবাইল নম্বর *</label>
                    <input 
                      id="contact-phone"
                      name="phone"
                      type="tel" 
                      autoComplete="tel"
                      required 
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="+880 1711-000000" 
                      className="w-full px-3.5 py-2.5 min-h-[44px] border rounded-xl dark:bg-slate-800 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none" 
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-subject" className="block font-semibold mb-1 text-slate-700 dark:text-slate-300 font-bengali">বিষয় (ঐচ্ছিক)</label>
                    <input 
                      id="contact-subject"
                      name="subject"
                      type="text"
                      value={contactSubject}
                      onChange={(e) => setContactSubject(e.target.value)}
                      placeholder="যেমন: ভর্তি / বেতন তথ্য" 
                      className="w-full px-3.5 py-2.5 min-h-[44px] border rounded-xl dark:bg-slate-800 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none" 
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="contact-message" className="block font-semibold mb-1 text-slate-700 dark:text-slate-300 font-bengali">আপনার জিজ্ঞাসা / বার্তা *</label>
                  <textarea 
                    id="contact-message"
                    name="message"
                    rows={3} 
                    required 
                    value={contactBody}
                    onChange={(e) => setContactBody(e.target.value)}
                    placeholder="ভর্তি তথ্য, বেতন বা ক্যাম্পাস পরিদর্শন সংক্রান্ত তথ্য জানতে লিখুন..." 
                    className="w-full px-3.5 py-2.5 border rounded-xl dark:bg-slate-800 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none"
                  ></textarea>
                </div>
                <button 
                  type="submit" 
                  disabled={contactSubmitting}
                  className="w-full min-h-[48px] bg-[#0f2e5a] hover:bg-blue-800 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition shadow-md font-bengali"
                >
                  {contactSubmitting ? 'পাঠানো হচ্ছে...' : 'বার্তা পাঠান →'}
                </button>
              </form>
            )}
          </div>

        </div>
      </section>

      {/* 14. SIMPLE INSTITUTIONAL FOOTER */}
      <footer className="relative z-20 bg-[#0b1c34] md:bg-transparent text-slate-300 mt-auto">
        <div className="w-full md:w-[86%] md:max-w-[1220px] mx-auto bg-[#0b1c34] border-t-4 border-amber-500 md:rounded-t-2xl overflow-hidden shadow-sm">
        <div className="px-4 md:px-6 py-8 sm:py-10">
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
                src={schoolLogoUrl} 
                alt={`${schoolNameEn} Logo`} 
                className="w-20 h-20 rounded-full object-contain bg-white p-1 drop-shadow-md mb-2.5"
              />
              <h5 className="text-lg sm:text-xl font-extrabold text-white font-bengali leading-tight">
                {schoolNameBn}
              </h5>
              <p className="text-xs sm:text-sm font-bold tracking-wider uppercase text-blue-300 mt-0.5">
                {schoolNameEn}
              </p>
              <p className="text-[11px] sm:text-xs font-medium text-amber-300 font-bengali mt-1">
                পরিচালনায়: {shomityNameBn}
              </p>
            </div>

            {/* Col 3: Our Address */}
            <div className="text-center md:text-left md:justify-self-end">
              <h5 className="text-base sm:text-lg font-bold text-white mb-3 font-outfit">Our Address</h5>
              <div className="text-xs sm:text-sm space-y-1 text-slate-300">
                <p className="font-semibold text-white">{schoolSettings.schoolName || 'Bornomala Ideal School'}</p>
                <p>{schoolSettings.address || 'Mehedibag, Gonjopara Road, Khagrachari Sadar, Khagrachari - 4400'}.</p>
                <p className="font-mono">{[schoolSettings.phone, schoolSettings.emergencyPhone].filter(Boolean).join(', ')}</p>
                <p>Email: {schoolSettings.email || 'info@bornomalaschool.edu.bd'}</p>
              </div>
            </div>

          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="bg-[#071326] border-t border-slate-800">
          <div className="px-4 md:px-6 py-2.5 flex flex-col sm:flex-row items-center justify-between gap-1.5 text-center sm:text-left text-xs text-slate-400">
            <span className="font-bengali">
              &copy; ২০২৬ {schoolNameBn} ({schoolNameEn}). সর্বস্বত্ব সংরক্ষিত।
            </span>
            <span className="text-[11px] text-slate-400/90">
              Developed by <span className="font-semibold text-slate-200">Sourav Roy</span> &bull;{' '}
              <a
                href="mailto:souravroy201104@gmail.com"
                className="text-blue-300 hover:text-amber-300 underline-offset-2 hover:underline transition"
              >
                souravroy201104@gmail.com
              </a>
            </span>
          </div>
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

            {/* Total Notice Summary Bar (No Category Filter / No Download Button) */}
            <div className="px-5 sm:px-7 py-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0 bg-slate-50/70 dark:bg-slate-800/40">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300 font-bengali">
                সাম্প্রতিক সরকারি ও প্রাতিষ্ঠানিক বিজ্ঞপ্তি
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-bengali font-semibold">
                সর্বমোট {filteredNotices.length} টি বিজ্ঞপ্তি
              </span>
            </div>

            {/* Scrollable Notice List */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-3 flex-1">
              {filteredNotices.length === 0 ? (
                <div className="text-center py-10 text-sm text-slate-500 font-bengali">
                  কোনো নোটিশ পাওয়া যায়নি।
                </div>
              ) : (
                filteredNotices.map(n => (
                  <div
                    key={n.id}
                    className="p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition flex items-start gap-3 group"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      {/* Date Badge */}
                      <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center flex flex-col justify-center shrink-0">
                        <span className="text-xs font-black text-blue-700 dark:text-blue-400 leading-tight">
                          {n.date?.split(' ')[1]?.replace(',', '') || '15'}
                        </span>
                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter">
                          {n.date?.split(' ')[0] || 'OCT'}
                        </span>
                      </div>

                      {/* Content */}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          {n.priority === 'High' && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300">
                              Urgent
                            </span>
                          )}
                          <span className="text-[11px] text-slate-400 font-mono">{n.date}</span>
                        </div>
                        <h5 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 group-hover:text-blue-600 transition">
                          {n.title}
                        </h5>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {n.content}
                        </p>
                        {n.pdfUrl && (
                          <div className="mt-2.5 flex flex-wrap items-center gap-2">
                            <a
                              href={api.resolveNoticePdfUrl(n.pdfViewUrl || n.pdfUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold transition"
                            >
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                              <span className="font-bengali">পিডিএফ দেখুন</span>
                            </a>
                            <a
                              href={api.resolveNoticePdfUrl(n.pdfUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              download={n.pdfFileName || 'notice.pdf'}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-sm transition"
                            >
                              <Download className="w-3.5 h-3.5" aria-hidden="true" />
                              <span className="font-bengali">
                                ডাউনলোড PDF{n.pdfFileName ? ` (${n.pdfFileName})` : ''}
                              </span>
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2-Minute Auto-Logout Security Banner */}
      <AutoLogoutBanner variant="floating" />

    </div>
  );
}
