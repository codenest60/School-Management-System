'use client';

import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { GalleryPhoto } from '@/lib/galleryData';
import { useHistoryBackClose } from '@/lib/useUrlTab';

interface GalleryLightboxProps {
  images: GalleryPhoto[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export default function GalleryLightbox({
  images,
  activeIndex,
  onClose,
  onChangeIndex,
}: GalleryLightboxProps) {
  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < images.length;
  useHistoryBackClose(isOpen, onClose, 'gallery-lightbox');

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        onChangeIndex((activeIndex + 1) % images.length);
      } else if (e.key === 'ArrowLeft') {
        onChangeIndex((activeIndex - 1 + images.length) % images.length);
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, activeIndex, images.length, onClose, onChangeIndex]);

  if (!isOpen || activeIndex === null) return null;

  const current = images[activeIndex];
  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChangeIndex((activeIndex - 1 + images.length) % images.length);
  };
  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChangeIndex((activeIndex + 1) % images.length);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Gallery Image Preview"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
    >
      {/* Close (X) Button */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close photo preview"
        className="fixed top-4 right-4 sm:top-6 sm:right-6 z-20 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white flex items-center justify-center transition shadow-lg"
      >
        <X className="w-6 h-6" />
      </button>

      {/* Previous Arrow */}
      {images.length > 1 && (
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous photo"
          className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white flex items-center justify-center transition shadow-lg"
        >
          <ChevronLeft className="w-6 h-6 sm:w-7 sm:h-7" />
        </button>
      )}

      {/* Enlarged Image */}
      <div
        onClick={e => e.stopPropagation()}
        className="relative max-w-[90vw] max-h-[84vh] flex flex-col items-center justify-center"
      >
        <img
          src={current.src}
          alt={current.alt}
          className="max-w-full max-h-[78vh] w-auto h-auto object-contain rounded-2xl shadow-2xl select-none"
        />
        <div className="mt-3 px-3.5 py-1 rounded-full bg-white/15 border border-white/20 text-white text-xs font-mono font-bold">
          {activeIndex + 1} / {images.length}
        </div>
      </div>

      {/* Next Arrow */}
      {images.length > 1 && (
        <button
          type="button"
          onClick={handleNext}
          aria-label="Next photo"
          className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white flex items-center justify-center transition shadow-lg"
        >
          <ChevronRight className="w-6 h-6 sm:w-7 sm:h-7" />
        </button>
      )}
    </div>
  );
}
