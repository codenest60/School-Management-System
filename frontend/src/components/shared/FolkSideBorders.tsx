'use client';

import React from 'react';

interface FolkSideBordersProps {
  /**
   * 'home' matches Homepage `lg:w-[86%] lg:max-w-[1220px] mx-auto`
   * 'subpage' matches Public pages `max-w-6xl mx-auto` (1152px)
   */
  variant?: 'home' | 'subpage';
}

export default function FolkSideBorders({ variant = 'subpage' }: FolkSideBordersProps) {
  const gutterWidth =
    variant === 'home'
      ? 'max(0px, max(7vw, calc((100vw - 1220px) / 2)))'
      : 'max(0px, calc((100vw - 1152px) / 2))';

  const patternStyle: React.CSSProperties = {
    width: gutterWidth,
    backgroundImage: "url('/patterns/nakshi-border.svg')",
    backgroundRepeat: 'repeat',
    backgroundSize: '180px auto',
  };

  return (
    <>
      <div
        aria-hidden="true"
        style={patternStyle}
        className="pointer-events-none select-none fixed inset-y-0 left-0 z-[5] hidden lg:block print:hidden bg-white/75 dark:bg-slate-950/75 border-r border-slate-200/70 dark:border-slate-800/70 opacity-65 dark:opacity-25 bg-right-top"
      />
      <div
        aria-hidden="true"
        style={patternStyle}
        className="pointer-events-none select-none fixed inset-y-0 right-0 z-[5] hidden lg:block print:hidden bg-white/75 dark:bg-slate-950/75 border-l border-slate-200/70 dark:border-slate-800/70 opacity-65 dark:opacity-25 bg-left-top"
      />
    </>
  );
}
