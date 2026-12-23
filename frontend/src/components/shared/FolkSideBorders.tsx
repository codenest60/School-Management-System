'use client';

import React from 'react';

interface FolkSideBordersProps {
  /**
   * 'home' matches Homepage `md:w-[86%] md:max-w-[1220px] mx-auto` (tablet + desktop)
   * 'subpage' matches Public pages `max-w-6xl mx-auto` (1152px, desktop)
   */
  variant?: 'home' | 'subpage';
}

export default function FolkSideBorders({ variant = 'subpage' }: FolkSideBordersProps) {
  const gutterWidth =
    variant === 'home'
      ? 'max(0px, calc((100% - min(86%, 1220px)) / 2))'
      : 'max(0px, calc((100% - 1152px) / 2))';

  const visibilityClass = variant === 'home' ? 'hidden md:block' : 'hidden lg:block';

  const patternInnerStyle: React.CSSProperties = {
    backgroundImage: "url('/patterns/nakshi-border.svg')",
    backgroundRepeat: 'repeat',
    backgroundSize: '180px auto',
  };

  return (
    <>
      <div
        aria-hidden="true"
        style={{ width: gutterWidth }}
        className={`pointer-events-none select-none fixed inset-y-0 left-0 z-30 ${visibilityClass} print:hidden bg-[#f8fafc] dark:bg-slate-950 border-r border-slate-200/80 dark:border-slate-800/80 overflow-hidden`}
      >
        <div
          style={patternInnerStyle}
          className="w-full h-full opacity-75 dark:opacity-30 bg-right-top"
        />
      </div>
      <div
        aria-hidden="true"
        style={{ width: gutterWidth }}
        className={`pointer-events-none select-none fixed inset-y-0 right-0 z-30 ${visibilityClass} print:hidden bg-[#f8fafc] dark:bg-slate-950 border-l border-slate-200/80 dark:border-slate-800/80 overflow-hidden`}
      >
        <div
          style={patternInnerStyle}
          className="w-full h-full opacity-75 dark:opacity-30 bg-left-top"
        />
      </div>
    </>
  );
}
