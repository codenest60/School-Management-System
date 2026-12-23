'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Images, X } from 'lucide-react';
import { ALL_GALLERY_IMAGES, GalleryPhoto } from '@/lib/galleryData';
import { api, MediaItem } from '@/lib/api';
import { useInstitutionBranding } from '@/lib/useInstitutionBranding';
import FolkSideBorders from '@/components/shared/FolkSideBorders';
import GalleryLightbox from '@/components/shared/GalleryLightbox';

function toGalleryPhotos(items: MediaItem[]): GalleryPhoto[] {
  return [...items]
    .sort((a, b) => {
      const diff = (Number(a.order) || 0) - (Number(b.order) || 0);
      if (diff !== 0) return diff;
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    })
    .map((m, idx) => ({
      id: m.id,
      src: m.url,
      alt: m.title || `Bornomala Ideal School Photo ${idx + 1}`,
    }));
}

export default function GalleryPage() {
  const { schoolName, bengaliName, schoolLogoUrl } = useInstitutionBranding();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [galleryImages, setGalleryImages] = useState<GalleryPhoto[]>(ALL_GALLERY_IMAGES);

  useEffect(() => {
    try {
      const cached = localStorage.getItem('bornomala_gallery_media');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setGalleryImages(toGalleryPhotos(parsed));
        }
      }
    } catch {
      // ignore cache errors
    }

    api.getMediaSecure('gallery').then(res => {
      if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
        setGalleryImages(toGalleryPhotos(res.data));
        try {
          localStorage.setItem('bornomala_gallery_media', JSON.stringify(res.data));
        } catch {
          // ignore cache errors
        }
      } else if (res.ok && Array.isArray(res.data) && res.data.length === 0) {
        setGalleryImages(ALL_GALLERY_IMAGES);
        try {
          localStorage.removeItem('bornomala_gallery_media');
        } catch {
          // ignore
        }
      }
    });
  }, []);

  return (
    <div className="relative min-h-dvh bg-gradient-to-b from-slate-50 via-blue-50/30 to-slate-100 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 text-slate-800 dark:text-slate-100 flex flex-col">
      <FolkSideBorders variant="subpage" />

      {/* Top Sticky Header with Close (X) Button */}
      <header className="sticky top-0 z-20 bg-gradient-to-r from-[#0f2e5a] via-blue-900 to-indigo-900 text-white py-3.5 px-4 sm:px-6 shadow-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-3 min-w-0">
            <img
              src={schoolLogoUrl}
              alt={`${schoolName} Logo`}
              className="w-10 h-10 object-contain bg-white rounded-full p-0.5 shadow shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold font-bengali leading-tight truncate">
                {bengaliName} &bull; ফটো গ্যালারি
              </h1>
              <p className="text-[11px] text-blue-100 truncate">
                {schoolName} &bull; All Campus &amp; Event Photos ({galleryImages.length})
              </p>
            </div>
          </Link>

          <Link
            href="/#gallery"
            aria-label="Close Gallery"
            title="বন্ধ করুন (Close)"
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white flex items-center justify-center transition shrink-0"
          >
            <X className="w-5 h-5" />
          </Link>
        </div>
      </header>

      {/* Main Gallery Grid */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 px-5 py-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#0f2e5a] dark:text-blue-400 flex items-center justify-center">
              <Images className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-[#0f2e5a] dark:text-blue-300 font-bengali">
                সকল ফটো গ্যালারি ({galleryImages.length}টি ছবি)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bengali">
                যেকোনো ছবিতে ক্লিক করলে বড় পপআপে দেখতে এবং তীর চিহ্ন দিয়ে পরিবর্তন করতে পারবেন।
              </p>
            </div>
          </div>

          <Link
            href="/#gallery"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 transition font-bengali"
          >
            <X className="w-4 h-4" />
            <span>বন্ধ করুন</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {galleryImages.map((photo, idx) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setLightboxIndex(idx)}
              aria-label={`View ${photo.alt}`}
              className="group relative rounded-2xl overflow-hidden shadow-md aspect-[4/3] bg-slate-800 cursor-pointer border border-slate-200/70 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0f2e5a]"
            >
              <img
                src={photo.src}
                alt={photo.alt}
                loading={idx < 8 ? 'eager' : 'lazy'}
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
            </button>
          ))}
        </div>
      </main>

      <GalleryLightbox
        images={galleryImages}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}
