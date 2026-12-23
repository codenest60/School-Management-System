'use client';

import React, { useEffect, useState, useRef, useMemo } from 'react';
import {
  Image as ImageIcon,
  Images,
  Users,
  GraduationCap,
  Upload,
  Trash2,
  Edit3,
  Check,
  X,
  ArrowUp,
  ArrowDown,
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Cloud,
  Shield,
} from 'lucide-react';
import { api, MediaItem } from '@/lib/api';

type MediaSection = 'banner' | 'gallery' | 'committee' | 'teacher' | 'logo';
type LogoSlot = 'school' | 'shomity';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const COMMITTEE_ROLES = [
  'President',
  'Senior Vice-President',
  'Vice-President',
  'General Secretary',
  'Treasurer',
  'Member',
];

interface AdminMediaTabProps {
  teachers: any[];
  setTeachers: React.Dispatch<React.SetStateAction<any[]>>;
  onToast?: (msg: string) => void;
  onError?: (msg: string) => void;
}

function formatBytes(bytes?: number) {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminMediaTab({
  teachers,
  setTeachers,
  onToast,
  onError,
}: AdminMediaTabProps) {
  const [section, setSection] = useState<MediaSection>('banner');
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<{
    checked: boolean;
    configured: boolean;
    cloudName: string;
  }>({ checked: false, configured: false, cloudName: '' });

  const [uploading, setUploading] = useState(false);
  const [uploadingTeacherId, setUploadingTeacherId] = useState<string | null>(null);
  const [uploadingLogoSlot, setUploadingLogoSlot] = useState<LogoSlot | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localSuccess, setLocalSuccess] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<MediaItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSubtitle, setEditSubtitle] = useState('');
  const [editOrder, setEditOrder] = useState('0');
  const [savingEdit, setSavingEdit] = useState(false);

  // Add form state for banner / gallery / committee
  const [bannerTitle, setBannerTitle] = useState('');
  const [galleryCaption, setGalleryCaption] = useState('');
  const [committeeName, setCommitteeName] = useState('');
  const [committeeRole, setCommitteeRole] = useState('Member');
  const [committeeOrder, setCommitteeOrder] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const [replacingId, setReplacingId] = useState<string | null>(null);

  const notifySuccess = (msg: string) => {
    setLocalError(null);
    setLocalSuccess(msg);
    onToast?.(msg);
    setTimeout(() => setLocalSuccess(prev => (prev === msg ? null : prev)), 4000);
  };

  const notifyError = (msg: string) => {
    setLocalSuccess(null);
    setLocalError(msg);
    onError?.(msg);
  };

  const loadAll = async () => {
    setLoading(true);
    const [statusRes, mediaRes] = await Promise.all([
      api.getMediaStatusSecure(),
      api.getMediaSecure(),
    ]);

    if (statusRes.ok && statusRes.data) {
      setStatus({
        checked: true,
        configured: Boolean(statusRes.data.configured),
        cloudName: statusRes.data.cloudName || '',
      });
    } else {
      setStatus({ checked: true, configured: false, cloudName: '' });
    }

    if (mediaRes.ok && Array.isArray(mediaRes.data)) {
      setItems(mediaRes.data);
      syncMediaCache(mediaRes.data);
    } else if (!mediaRes.ok) {
      notifyError(mediaRes.message || 'মিডিয়া তালিকা লোড করা যায়নি।');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const sortByOrder = (list: MediaItem[]) =>
    [...list].sort((a, b) => {
      const diff = (Number(a.order) || 0) - (Number(b.order) || 0);
      if (diff !== 0) return diff;
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });

  const bannerItems = useMemo(() => sortByOrder(items.filter(i => i.category === 'banner')), [items]);
  const galleryItems = useMemo(() => sortByOrder(items.filter(i => i.category === 'gallery')), [items]);
  const committeeItems = useMemo(() => sortByOrder(items.filter(i => i.category === 'committee')), [items]);
  const teacherItems = useMemo(() => items.filter(i => i.category === 'teacher'), [items]);
  const logoItems = useMemo(() => items.filter(i => i.category === 'logo'), [items]);

  const schoolLogoItem = useMemo(
    () => logoItems.find(i => String(i.subtitle || '').toLowerCase() === 'school') || null,
    [logoItems]
  );
  const shomityLogoItem = useMemo(
    () => logoItems.find(i => String(i.subtitle || '').toLowerCase() === 'shomity') || null,
    [logoItems]
  );

  const syncMediaCache = (nextItems: MediaItem[]) => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('bornomala_media', JSON.stringify(nextItems));
      } catch {
        // ignore storage error
      }
    }
  };

  const teacherMediaMap = useMemo(() => {
    const map = new Map<string, MediaItem>();
    for (const item of teacherItems) {
      if (item.teacherId) map.set(item.teacherId, item);
    }
    return map;
  }, [teacherItems]);

  const validateImageFile = (file: File): string | null => {
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return `"${file.name}" সাপোর্টেড ইমেজ ফরম্যাট নয় (JPG, PNG, WEBP, GIF দিন)।`;
    }
    if (file.size > MAX_FILE_BYTES) {
      return `"${file.name}" ফাইলটি ১০ MB-এর বেশি (${formatBytes(file.size)})।`;
    }
    return null;
  };

  const uploadSingleToCloudinary = async (file: File, category: MediaSection) => {
    const sigRes = await api.getMediaSignatureSecure(category);
    if (!sigRes.ok || !sigRes.data) {
      throw new Error(
        sigRes.message || 'Cloudinary signature পাওয়া যায়নি। Render/.env সেটআপ চেক করুন।'
      );
    }

    const { apiKey, timestamp, folder, signature, uploadUrl } = sigRes.data;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', apiKey);
    formData.append('timestamp', String(timestamp));
    formData.append('signature', signature);
    formData.append('folder', folder);

    const cloudRes = await fetch(uploadUrl, {
      method: 'POST',
      body: formData,
    });
    const cloudJson = await cloudRes.json().catch(() => ({}));
    if (!cloudRes.ok || !cloudJson.secure_url || !cloudJson.public_id) {
      throw new Error(cloudJson?.error?.message || `Cloudinary upload failed (HTTP ${cloudRes.status})`);
    }

    return {
      url: String(cloudJson.secure_url),
      publicId: String(cloudJson.public_id),
      width: Number(cloudJson.width) || 0,
      height: Number(cloudJson.height) || 0,
      bytes: Number(cloudJson.bytes) || 0,
      format: String(cloudJson.format || ''),
    };
  };

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setLocalError(null);

    const files = Array.from(fileList);
    for (const file of files) {
      const err = validateImageFile(file);
      if (err) {
        notifyError(err);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
    }

    if (section === 'committee' && !committeeName.trim()) {
      notifyError('সমিতির সদস্যের নাম লিখুন, তারপর ছবি সিলেক্ট করুন।');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setUploading(true);
    try {
      const currentList =
        section === 'banner'
          ? bannerItems
          : section === 'gallery'
          ? galleryItems
          : committeeItems;
      const maxOrder = currentList.reduce((max, item) => Math.max(max, Number(item.order) || 0), 0);

      let uploadedCount = 0;
      const newItems: MediaItem[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const uploaded = await uploadSingleToCloudinary(file, section);

        const defaultOrder =
          section === 'committee' && committeeOrder.trim() !== ''
            ? Number(committeeOrder) || maxOrder + 1 + i
            : maxOrder + 1 + i;

        const title =
          section === 'banner'
            ? bannerTitle.trim() || `Bornomala Banner ${maxOrder + 1 + i}`
            : section === 'gallery'
            ? galleryCaption.trim() || file.name.replace(/\.[^.]+$/, '')
            : committeeName.trim();

        const subtitle = section === 'committee' ? committeeRole.trim() || 'Member' : '';

        const saveRes = await api.createMediaSecure({
          category: section,
          ...uploaded,
          title,
          subtitle,
          order: defaultOrder,
        });

        if (!saveRes.ok || !saveRes.data) {
          throw new Error(saveRes.message || 'ডাটাবেজে ছবির তথ্য সেভ করা যায়নি।');
        }
        newItems.push(saveRes.data);
        uploadedCount++;
      }

      setItems(prev => {
        const next = [...prev, ...newItems];
        syncMediaCache(next);
        return next;
      });
      if (section === 'banner') setBannerTitle('');
      if (section === 'gallery') setGalleryCaption('');
      if (section === 'committee') {
        setCommitteeName('');
        setCommitteeRole('Member');
        setCommitteeOrder('');
      }
      notifySuccess(`${uploadedCount}টি ছবি সফলভাবে Cloudinary-তে আপলোড হয়েছে।`);
    } catch (err: any) {
      notifyError(err?.message || 'ছবি আপলোড করতে সমস্যা হয়েছে।');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleTeacherPhotoUpload = async (teacher: any, file: File | null) => {
    if (!file) return;
    const err = validateImageFile(file);
    if (err) {
      notifyError(err);
      return;
    }

    setUploadingTeacherId(teacher.id);
    setLocalError(null);
    try {
      const uploaded = await uploadSingleToCloudinary(file, 'teacher');
      const saveRes = await api.createMediaSecure({
        category: 'teacher',
        ...uploaded,
        title: teacher.name || '',
        subtitle: teacher.designation || '',
        teacherId: teacher.id,
        order: 0,
      });

      if (!saveRes.ok || !saveRes.data) {
        throw new Error(saveRes.message || 'শিক্ষকের ছবি সেভ করা যায়নি।');
      }

      setItems(prev => [
        ...prev.filter(i => !(i.category === 'teacher' && i.teacherId === teacher.id)),
        saveRes.data!,
      ]);
      setTeachers(prev => {
        const updated = prev.map(t =>
          t.id === teacher.id
            ? { ...t, photoUrl: saveRes.data!.url, photoPublicId: saveRes.data!.publicId }
            : t
        );
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('bornomala_teachers', JSON.stringify(updated));
          } catch {
            // ignore storage error
          }
        }
        return updated;
      });
      notifySuccess(`${teacher.name}-এর ছবি আপডেট হয়েছে।`);
    } catch (e: any) {
      notifyError(e?.message || 'শিক্ষকের ছবি আপলোড ব্যর্থ হয়েছে।');
    } finally {
      setUploadingTeacherId(null);
    }
  };

  const handleLogoUpload = async (slot: LogoSlot, file: File | null) => {
    if (!file) return;
    const err = validateImageFile(file);
    if (err) {
      notifyError(err);
      return;
    }

    setUploadingLogoSlot(slot);
    setLocalError(null);
    try {
      const uploaded = await uploadSingleToCloudinary(file, 'logo');
      const saveRes = await api.createMediaSecure({
        category: 'logo',
        ...uploaded,
        title: slot === 'school' ? 'School Logo' : 'Shomity Logo',
        subtitle: slot,
        order: slot === 'school' ? 1 : 2,
      });

      if (!saveRes.ok || !saveRes.data) {
        throw new Error(saveRes.message || 'লোগো সেভ করা যায়নি।');
      }

      setItems(prev => {
        const next = [
          ...prev.filter(i => !(i.category === 'logo' && String(i.subtitle || '').toLowerCase() === slot)),
          saveRes.data!,
        ];
        syncMediaCache(next);
        return next;
      });
      notifySuccess(
        slot === 'school'
          ? 'স্কুলের লোগো সফলভাবে আপডেট হয়েছে।'
          : 'সমিতির লোগো সফলভাবে আপডেট হয়েছে।'
      );
    } catch (e: any) {
      notifyError(e?.message || 'লোগো আপলোড ব্যর্থ হয়েছে।');
    } finally {
      setUploadingLogoSlot(null);
    }
  };

  const handleReplacePhoto = async (item: MediaItem, file: File | null) => {
    if (!file) return;
    const err = validateImageFile(file);
    if (err) {
      notifyError(err);
      return;
    }
    setReplacingId(item.id);
    setLocalError(null);
    try {
      const uploaded = await uploadSingleToCloudinary(file, item.category);
      const res = await api.updateMediaSecure(item.id, uploaded);
      if (!res.ok || !res.data) {
        throw new Error(res.message || 'ছবি পরিবর্তন করা যায়নি।');
      }
      setItems(prev => {
        const next = prev.map(i => (i.id === item.id ? res.data! : i));
        syncMediaCache(next);
        return next;
      });
      notifySuccess('ছবি সফলভাবে পরিবর্তন করা হয়েছে।');
    } catch (e: any) {
      notifyError(e?.message || 'ছবি পরিবর্তন ব্যর্থ হয়েছে।');
    } finally {
      setReplacingId(null);
      if (replaceInputRef.current) replaceInputRef.current.value = '';
    }
  };

  const handleDelete = async (item: MediaItem) => {
    setLocalError(null);
    const res = await api.deleteMediaSecure(item.id);
    if (!res.ok) {
      notifyError(res.message || 'ছবি ডিলিট করা যায়নি।');
      return;
    }
    setItems(prev => {
      const next = prev.filter(i => i.id !== item.id);
      syncMediaCache(next);
      return next;
    });
    if (item.category === 'teacher' && item.teacherId) {
      setTeachers(prev => {
        const updated = prev.map(t =>
          t.id === item.teacherId ? { ...t, photoUrl: '', photoPublicId: '' } : t
        );
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('bornomala_teachers', JSON.stringify(updated));
          } catch {
            // ignore
          }
        }
        return updated;
      });
    }
    setConfirmDeleteId(null);
    notifySuccess('ছবি ডিলিট করা হয়েছে।');
  };

  const handleMove = async (list: MediaItem[], index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const reordered = [...list];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);

    const updates = reordered.map((item, idx) => ({ id: item.id, order: idx + 1 }));
    setItems(prev =>
      prev.map(item => {
        const found = updates.find(u => u.id === item.id);
        return found ? { ...item, order: found.order } : item;
      })
    );

    const res = await api.reorderMediaSecure(updates);
    if (!res.ok) {
      notifyError(res.message || 'সিরিয়াল আপডেট করা যায়নি।');
      loadAll();
    } else {
      notifySuccess('ছবির সিরিয়াল আপডেট হয়েছে।');
    }
  };

  const openEditModal = (item: MediaItem) => {
    setEditingItem(item);
    setEditTitle(item.title || '');
    setEditSubtitle(item.subtitle || '');
    setEditOrder(String(item.order ?? 0));
  };

  const handleSaveEdit = async () => {
    if (!editingItem) return;
    setSavingEdit(true);
    const res = await api.updateMediaSecure(editingItem.id, {
      title: editTitle.trim(),
      subtitle: editSubtitle.trim(),
      order: Number(editOrder) || 0,
    });
    setSavingEdit(false);
    if (!res.ok || !res.data) {
      notifyError(res.message || 'তথ্য আপডেট করা যায়নি।');
      return;
    }
    setItems(prev => {
      const next = prev.map(i => (i.id === editingItem.id ? res.data! : i));
      syncMediaCache(next);
      return next;
    });
    setEditingItem(null);
    notifySuccess('তথ্য আপডেট করা হয়েছে।');
  };

  const [pendingReplaceItem, setPendingReplaceItem] = useState<MediaItem | null>(null);

  const sectionTabs: { key: MediaSection; label: string; count: number; icon: any }[] = [
    { key: 'logo', label: 'Logos', count: logoItems.length, icon: Shield },
    { key: 'banner', label: 'Banner', count: bannerItems.length, icon: ImageIcon },
    { key: 'gallery', label: 'Gallery', count: galleryItems.length, icon: Images },
    { key: 'committee', label: 'Shomiti', count: committeeItems.length, icon: Users },
    { key: 'teacher', label: 'Teachers', count: teacherItems.length, icon: GraduationCap },
  ];

  const activeList =
    section === 'banner' ? bannerItems : section === 'gallery' ? galleryItems : committeeItems;

  return (
    <div className="space-y-5">
      {/* Top Hidden Input for Replacing Existing Photo */}
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={e => {
          const file = e.target.files?.[0] || null;
          if (pendingReplaceItem && file) {
            handleReplacePhoto(pendingReplaceItem, file);
          }
          setPendingReplaceItem(null);
        }}
      />

      {/* Header & Cloudinary Status */}
      <div className="bg-[#f2f7fb] dark:bg-slate-900 rounded-3xl p-5 border border-[#bfd6e8] dark:border-slate-800 shadow-[0_2px_6px_rgba(12,74,110,0.06)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#d4e8f7] dark:bg-sky-950/60 border border-[#b2d2e9] dark:border-sky-900/60 text-[#0369a1] dark:text-sky-400 flex items-center justify-center shrink-0">
            <Cloud size={22} />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
              <span>Media Manager (Cloudinary)</span>
              {status.checked && !status.configured && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                  <AlertCircle size={12} /> Setup Pending
                </span>
              )}
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={loadAll}
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition shrink-0"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Setup Notice Banner when Cloudinary env vars missing */}
      {status.checked && !status.configured && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-2xl p-4 text-xs text-amber-900 dark:text-amber-200 space-y-1.5">
          <p className="font-bold flex items-center gap-1.5">
            <AlertCircle size={15} /> Cloudinary এখনো backend-এ configure করা হয়নি
          </p>
          <p className="font-bengali leading-relaxed">
            আপলোড চালু করতে Render Dashboard (এবং লোকাল <code className="px-1 py-0.5 bg-amber-100 dark:bg-amber-900/60 rounded">backend/.env</code>)-এ নিচের ৩টি Environment Variable যোগ করুন:
          </p>
          <div className="flex flex-wrap gap-2 font-mono text-[11px] pt-1">
            <span className="px-2 py-1 rounded-lg bg-white/80 dark:bg-slate-900 border border-amber-200 dark:border-amber-800">
              CLOUDINARY_CLOUD_NAME
            </span>
            <span className="px-2 py-1 rounded-lg bg-white/80 dark:bg-slate-900 border border-amber-200 dark:border-amber-800">
              CLOUDINARY_API_KEY
            </span>
            <span className="px-2 py-1 rounded-lg bg-white/80 dark:bg-slate-900 border border-amber-200 dark:border-amber-800">
              CLOUDINARY_API_SECRET
            </span>
          </div>
        </div>
      )}

      {/* Feedback Alerts */}
      {localError && (
        <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-bold flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" /> {localError}
          </span>
          <button type="button" onClick={() => setLocalError(null)} className="p-1 hover:bg-red-100 rounded-lg">
            <X size={14} />
          </button>
        </div>
      )}
      {localSuccess && (
        <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={15} className="shrink-0" /> {localSuccess}
          </span>
          <button type="button" onClick={() => setLocalSuccess(null)} className="p-1 hover:bg-emerald-100 rounded-lg">
            <X size={14} />
          </button>
        </div>
      )}

      {/* 5 Sub-Section Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 bg-[#e8f2fa] dark:bg-slate-900 p-2 rounded-2xl border border-[#b9d3e7] dark:border-slate-800 shadow-sm">
        {sectionTabs.map(t => {
          const Icon = t.icon;
          const active = section === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setSection(t.key);
                setConfirmDeleteId(null);
              }}
              className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
                active
                  ? 'bg-[#0284c7] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon size={16} />
              <span>{t.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                  active ? 'bg-white/25 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* School & Shomity Logos Section */}
      {section === 'logo' && (
        <div className="bg-[#f2f7fb] dark:bg-slate-900 rounded-3xl p-5 border border-[#bfd6e8] dark:border-slate-800 shadow-[0_2px_6px_rgba(12,74,110,0.06)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-white">
                স্কুল ও সমিতির লোগো (School &amp; Shomity Logos)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bengali mt-0.5">
                এখান থেকে স্কুল ও পরিচালনা পর্ষদ (সমিতি)-এর লোগো Cloudinary-তে আপলোড বা পরিবর্তন করলে হোমপেজসহ সব জায়গায় স্বয়ংক্রিয়ভাবে আপডেট হবে।
              </p>
            </div>
            <span className="text-[10px] font-mono px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500">
              bornomala/logos
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {([
              {
                slot: 'school' as LogoSlot,
                title: 'স্কুলের লোগো (School Logo)',
                desc: 'হোমপেজ হেডার, ফুটার, লগইন, ফলাফল ও রুটিন পেজে দেখাবে।',
                fallbackUrl: '/school_logo.jpeg',
                media: schoolLogoItem,
              },
              {
                slot: 'shomity' as LogoSlot,
                title: 'সমিতির লোগো (Shomity Logo)',
                desc: 'হোমপেজের পরিচালনা পর্ষদ (Shomity) সেকশনে দেখাবে।',
                fallbackUrl: '/committee_logo.jpeg',
                media: shomityLogoItem,
              },
            ]).map(({ slot, title, desc, fallbackUrl, media }) => {
              const displayUrl = media?.url || fallbackUrl;
              const isBusy = uploadingLogoSlot === slot;
              const isConfirming = media && confirmDeleteId === media.id;

              return (
                <div
                  key={slot}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 p-5 flex flex-col gap-4 shadow-sm"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-24 h-24 rounded-full overflow-hidden bg-white border-2 border-[#bfd6e8] dark:border-slate-700 p-1.5 shadow-sm shrink-0 flex items-center justify-center relative">
                      <img
                        src={displayUrl}
                        alt={title}
                        className="w-full h-full object-contain rounded-full"
                      />
                      {isBusy && (
                        <div className="absolute inset-0 bg-black/45 rounded-full flex items-center justify-center text-white">
                          <Loader2 size={22} className="animate-spin" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-extrabold text-slate-900 dark:text-white font-bengali">
                          {title}
                        </h4>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            media
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {media ? 'Cloudinary Live' : 'Default Local'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bengali leading-relaxed">
                        {desc}
                      </p>
                      {media && (
                        <p className="text-[10px] text-slate-400 font-mono">
                          {media.width && media.height ? `${media.width}×${media.height}` : ''}{' '}
                          {media.bytes ? `• ${formatBytes(media.bytes)}` : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  {isConfirming && media ? (
                    <div className="flex items-center justify-between gap-2 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-3 py-2 rounded-xl">
                      <span className="text-[11px] font-bold text-red-700 dark:text-red-300 font-bengali">
                        কাস্টম লোগো মুছে ডিফল্টে ফিরবেন?
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDelete(media)}
                          className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[11px] font-bold hover:bg-red-700"
                        >
                          হ্যাঁ
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold"
                        >
                          না
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 pt-3 border-t border-slate-200/70 dark:border-slate-700/70">
                      <label
                        className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                          !status.configured || isBusy
                            ? 'bg-slate-200 dark:bg-slate-700 text-slate-400 cursor-not-allowed'
                            : 'bg-[#0369a1] hover:bg-[#075985] text-white cursor-pointer shadow-sm'
                        }`}
                      >
                        {isBusy ? (
                          <>
                            <Loader2 size={15} className="animate-spin" />
                            <span>Uploading...</span>
                          </>
                        ) : (
                          <>
                            <Upload size={15} />
                            <span>{media ? 'লোগো পরিবর্তন করুন' : 'নতুন লোগো আপলোড করুন'}</span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          disabled={!status.configured || isBusy}
                          className="hidden"
                          onChange={e => {
                            const file = e.target.files?.[0] || null;
                            handleLogoUpload(slot, file);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {media && (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(media.id)}
                          title="Revert to default logo"
                          className="p-2.5 rounded-xl border border-red-200 dark:border-red-900 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 transition"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-[#0c4a6e] dark:text-sky-300 bg-[#d8e8f4]/70 dark:bg-sky-950/30 border border-[#b2d2e9] dark:border-sky-900/60 px-3 py-2 rounded-xl font-bengali">
            পরামর্শ: গোলাকার ফ্রেমে সুন্দর দেখাতে স্কয়ার (১:১ অনুপাত, যেমন 512×512 px) PNG বা JPG লোগো আপলোড করুন।
          </p>
        </div>
      )}

      {/* Upload Box for Banner / Gallery / Shomiti */}
      {section !== 'teacher' && section !== 'logo' && (
        <div className="bg-[#f2f7fb] dark:bg-slate-900 rounded-3xl p-5 border border-[#bfd6e8] dark:border-slate-800 shadow-[0_2px_6px_rgba(12,74,110,0.06)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-white">
                {section === 'banner' && 'নতুন ব্যানার ছবি যোগ করুন'}
                {section === 'gallery' && 'গ্যালারিতে ছবি আপলোড করুন (এক বা একাধিক)'}
                {section === 'committee' && 'পরিচালনা পর্ষদের সদস্যের ছবি যোগ করুন'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bengali mt-0.5">
                {section === 'banner' && 'প্রস্তাবিত সাইজ: ১৬:৭ বা ল্যান্ডস্কেপ (যেমন 1600×700 px)। সর্বোচ্চ ১০ MB।'}
                {section === 'gallery' && 'প্রথম ৪টি ছবি হোমপেজে দেখাবে, সব ছবি /gallery পেজে দেখাবে। সর্বোচ্চ ১০ MB/ছবি।'}
                {section === 'committee' && 'Cloudinary-তে নতুন সদস্য যোগ করলে হোমপেজের পরিচালনা পর্ষদে সেগুলো দেখাবে।'}
              </p>
            </div>
            <span className="text-[10px] font-mono px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500">
              bornomala/{section}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            {section === 'banner' && (
              <div className="md:col-span-8">
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Banner Caption / Alt Text (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={bannerTitle}
                  onChange={e => setBannerTitle(e.target.value)}
                  placeholder="যেমন: Bornomala Ideal School Campus 2026"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
            )}

            {section === 'gallery' && (
              <div className="md:col-span-8">
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Gallery Caption (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={galleryCaption}
                  onChange={e => setGalleryCaption(e.target.value)}
                  placeholder="যেমন: বার্ষিক ক্রীড়া প্রতিযোগিতা ২০২৬"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
            )}

            {section === 'committee' && (
              <>
                <div className="md:col-span-4">
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Member Name *
                  </label>
                  <input
                    type="text"
                    value={committeeName}
                    onChange={e => setCommitteeName(e.target.value)}
                    placeholder="যেমন: Mohammad Saifullah"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Role / পদবি
                  </label>
                  <select
                    value={committeeRole}
                    onChange={e => setCommitteeRole(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
                  >
                    {COMMITTEE_ROLES.map(r => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-1">
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Serial
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={committeeOrder}
                    onChange={e => setCommitteeOrder(e.target.value)}
                    placeholder="Auto"
                    className="w-full px-2.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                </div>
              </>
            )}

            <div className="md:col-span-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple={section === 'gallery'}
                className="hidden"
                onChange={e => handleUploadFiles(e.target.files)}
              />
              <button
                type="button"
                disabled={uploading || !status.configured}
                onClick={() => fileInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0369a1] hover:bg-[#075985] disabled:bg-slate-300 disabled:dark:bg-slate-700 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold shadow transition"
              >
                {uploading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <Upload size={16} />
                    <span>{section === 'gallery' ? 'ছবি সিলেক্ট করে আপলোড করুন' : 'ছবি আপলোড করুন'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Content Grid for Banner / Gallery / Shomiti */}
      {section !== 'teacher' && section !== 'logo' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-2">
              <Loader2 size={24} className="animate-spin" />
              <span className="text-xs font-semibold">মিডিয়া লোড হচ্ছে...</span>
            </div>
          ) : activeList.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center">
                <Images size={22} />
              </div>
              <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                এখনো Cloudinary-তে কোনো {section} ছবি আপলোড করা হয়নি।
              </p>
              <p className="text-xs text-slate-400 font-bengali">
                আপাতত ওয়েবসাইটে বর্তমান ডিফল্ট/লোকাল ছবিগুলো fallback হিসেবে দেখাবে।
              </p>
            </div>
          ) : (
            <div
              className={
                section === 'banner'
                  ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
                  : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'
              }
            >
              {activeList.map((item, idx) => {
                const isConfirming = confirmDeleteId === item.id;
                const isReplacing = replacingId === item.id;
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50/70 dark:bg-slate-800/40 flex flex-col"
                  >
                    <div
                      className={`relative bg-slate-200 dark:bg-slate-900 overflow-hidden ${
                        section === 'banner' ? 'aspect-[16/7]' : section === 'committee' ? 'aspect-square' : 'aspect-[4/3]'
                      }`}
                    >
                      <img
                        src={item.url}
                        alt={item.title || section}
                        className={`w-full h-full object-cover ${section === 'committee' ? 'object-top' : ''}`}
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-black/65 text-white">
                        #{idx + 1}
                      </span>
                      {section === 'gallery' && idx < 4 && (
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
                          Homepage
                        </span>
                      )}
                      {isReplacing && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white">
                          <Loader2 size={22} className="animate-spin" />
                        </div>
                      )}
                    </div>

                    <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                          {item.title || 'Untitled'}
                        </p>
                        {item.subtitle && (
                          <p className="text-[11px] text-sky-600 dark:text-sky-400 font-semibold truncate">
                            {item.subtitle}
                          </p>
                        )}
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                          {item.width && item.height ? `${item.width}×${item.height}` : ''}{' '}
                          {item.bytes ? `• ${formatBytes(item.bytes)}` : ''}
                        </p>
                      </div>

                      {isConfirming ? (
                        <div className="flex items-center justify-between gap-1 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-2.5 py-1.5 rounded-xl">
                          <span className="text-[10px] font-bold text-red-700 dark:text-red-300">ডিলিট?</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDelete(item)}
                              className="px-2 py-1 rounded-lg bg-red-600 text-white text-[10px] font-bold hover:bg-red-700"
                            >
                              হ্যাঁ
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold"
                            >
                              না
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-1 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              title="Move Up"
                              disabled={idx === 0}
                              onClick={() => handleMove(activeList, idx, -1)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                            >
                              <ArrowUp size={12} />
                            </button>
                            <button
                              type="button"
                              title="Move Down"
                              disabled={idx === activeList.length - 1}
                              onClick={() => handleMove(activeList, idx, 1)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                            >
                              <ArrowDown size={12} />
                            </button>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              title="Replace Image"
                              disabled={!status.configured || isReplacing}
                              onClick={() => {
                                setPendingReplaceItem(item);
                                replaceInputRef.current?.click();
                              }}
                              className="p-1.5 rounded-lg border border-sky-200 dark:border-sky-800 text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/60 disabled:opacity-40"
                            >
                              <Upload size={12} />
                            </button>
                            <button
                              type="button"
                              title="Edit Details"
                              onClick={() => openEditModal(item)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <Edit3 size={12} />
                            </button>
                            <button
                              type="button"
                              title="Delete"
                              onClick={() => setConfirmDeleteId(item.id)}
                              className="p-1.5 rounded-lg border border-red-200 dark:border-red-900 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Teacher Photos Section */}
      {section === 'teacher' && (
        <div className="bg-[#f2f7fb] dark:bg-slate-900 rounded-3xl p-5 border border-[#bfd6e8] dark:border-slate-800 shadow-[0_2px_6px_rgba(12,74,110,0.06)] space-y-4">
          <div>
            <h3 className="text-sm font-extrabold text-slate-800 dark:text-white">
              শিক্ষকদের প্রোফাইল ছবি ({teachers.length} জন)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bengali mt-0.5">
              যেকোনো শিক্ষকের পাশে থাকা বাটনে ক্লিক করে সরাসরি Cloudinary-তে ছবি আপলোড বা পরিবর্তন করুন।
            </p>
          </div>

          {teachers.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              এখনো কোনো শিক্ষক যুক্ত করা হয়নি। Teachers &amp; Staff ট্যাব থেকে শিক্ষক যোগ করুন।
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {teachers.map(teacher => {
                const media = teacherMediaMap.get(teacher.id);
                const photoUrl = media?.url || teacher.photoUrl || '';
                const isBusy = uploadingTeacherId === teacher.id;
                const isConfirming = media && confirmDeleteId === media.id;
                const initials = String(teacher.name || 'T')
                  .replace(/^(Mr\.|Ms\.|Md\.)\s*/i, '')
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <div
                    key={teacher.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-16 h-16 rounded-2xl overflow-hidden flex items-center justify-center text-white font-bold text-lg shrink-0 border-2 border-white dark:border-slate-700 shadow"
                        style={!photoUrl ? { background: teacher.avatarBg || '#4f46e5' } : undefined}
                      >
                        {photoUrl ? (
                          <img
                            src={photoUrl}
                            alt={teacher.name}
                            className="w-full h-full object-cover object-top"
                          />
                        ) : (
                          initials
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                          {teacher.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {teacher.designation}
                        </p>
                        <span className="inline-block mt-1 text-[10px] font-mono text-slate-400">
                          {teacher.id}
                        </span>
                      </div>
                    </div>

                    {isConfirming && media ? (
                      <div className="flex items-center justify-between gap-2 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-3 py-2 rounded-xl">
                        <span className="text-[11px] font-bold text-red-700 dark:text-red-300">ছবি মুছবেন?</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDelete(media)}
                            className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[11px] font-bold"
                          >
                            হ্যাঁ
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold"
                          >
                            না
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                        <label
                          className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
                            !status.configured || isBusy
                              ? 'bg-slate-200 dark:bg-slate-700 text-slate-400 cursor-not-allowed'
                              : 'bg-[#0369a1] hover:bg-[#075985] text-white cursor-pointer'
                          }`}
                        >
                          {isBusy ? (
                            <>
                              <Loader2 size={14} className="animate-spin" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <Upload size={14} />
                              <span>{photoUrl ? 'ছবি পরিবর্তন' : 'ছবি আপলোড'}</span>
                            </>
                          )}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            disabled={!status.configured || isBusy}
                            className="hidden"
                            onChange={e => {
                              const file = e.target.files?.[0] || null;
                              handleTeacherPhotoUpload(teacher, file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {media && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(media.id)}
                            title="Remove photo"
                            className="p-2 rounded-xl border border-red-200 dark:border-red-900 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 transition"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Edit Metadata Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-sky-600 text-white flex items-center justify-between">
              <h4 className="font-bold text-sm">Edit Media Details</h4>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1 rounded-lg hover:bg-white/20"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 max-h-44 flex items-center justify-center">
                <img src={editingItem.url} alt={editingItem.title} className="max-h-44 w-full object-contain" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {editingItem.category === 'committee' ? 'Member Name' : 'Caption / Title'}
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={e => setEditTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
              {editingItem.category === 'committee' && (
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Role / পদবি
                  </label>
                  <select
                    value={editSubtitle}
                    onChange={e => setEditSubtitle(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
                  >
                    {COMMITTEE_ROLES.map(r => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Display Order
                </label>
                <input
                  type="number"
                  value={editOrder}
                  onChange={e => setEditOrder(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingEdit}
                  onClick={handleSaveEdit}
                  className="px-4 py-2 rounded-xl bg-[#0369a1] hover:bg-[#075985] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  {savingEdit ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  <span>Save Changes</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
