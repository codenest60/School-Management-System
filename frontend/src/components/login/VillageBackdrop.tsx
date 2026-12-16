'use client';

import React from 'react';

export default function VillageBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden pointer-events-none select-none"
    >
      <style>{`
        @keyframes cloudDriftSlow {
          0%, 100% { transform: translateX(0px); }
          50% { transform: translateX(18px); }
        }
        @keyframes cloudDriftReverse {
          0%, 100% { transform: translateX(0px); }
          50% { transform: translateX(-16px); }
        }
        @keyframes palmSway {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(2.2deg); }
        }
        .village-cloud-1 {
          animation: cloudDriftSlow 11s ease-in-out infinite;
        }
        .village-cloud-2 {
          animation: cloudDriftReverse 14s ease-in-out infinite;
        }
        .village-cloud-3 {
          animation: cloudDriftSlow 16s ease-in-out infinite;
        }
        .village-palm {
          transform-origin: 455px 385px;
          animation: palmSway 6s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .village-cloud-1,
          .village-cloud-2,
          .village-cloud-3,
          .village-palm {
            animation: none !important;
          }
        }
      `}</style>

      <svg
        viewBox="0 0 520 560"
        preserveAspectRatio="xMidYMax slice"
        className="w-full h-full block"
      >
        <defs>
          <linearGradient id="skyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#bae6fd" />
            <stop offset="55%" stopColor="#e0f2fe" />
            <stop offset="100%" stopColor="#ecfdf5" />
          </linearGradient>
          <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fde047" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#fef08a" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#fef9c3" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="farHillGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#99d5c9" />
            <stop offset="100%" stopColor="#6ee7b7" />
          </linearGradient>
          <linearGradient id="midHillGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#6ee7b7" />
            <stop offset="100%" stopColor="#34d399" />
          </linearGradient>
          <linearGradient id="meadowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#4ade80" />
            <stop offset="50%" stopColor="#22c55e" />
            <stop offset="100%" stopColor="#16a34a" />
          </linearGradient>
        </defs>

        {/* Sky */}
        <rect width="520" height="560" fill="url(#skyGrad)" />

        {/* Warm Morning Sun */}
        <circle cx="418" cy="112" r="64" fill="url(#sunGlow)" />
        <circle cx="418" cy="112" r="24" fill="#fde047" opacity="0.92" />

        {/* Drifting Fluffy Clouds (Megh) */}
        <g className="village-cloud-1" opacity="0.92">
          <g fill="#ffffff">
            <ellipse cx="105" cy="108" rx="36" ry="16" />
            <circle cx="88" cy="100" r="16" />
            <circle cx="110" cy="95" r="20" />
            <circle cx="129" cy="104" r="14" />
          </g>
        </g>

        <g className="village-cloud-2" opacity="0.88">
          <g fill="#ffffff">
            <ellipse cx="295" cy="84" rx="44" ry="17" />
            <circle cx="274" cy="76" r="17" />
            <circle cx="298" cy="70" r="22" />
            <circle cx="322" cy="78" r="16" />
          </g>
        </g>

        <g className="village-cloud-3" opacity="0.78">
          <g fill="#ffffff">
            <ellipse cx="448" cy="152" rx="30" ry="12" />
            <circle cx="436" cy="146" r="13" />
            <circle cx="454" cy="143" r="15" />
          </g>
        </g>

        {/* Distant Birds */}
        <g fill="none" stroke="#475569" strokeWidth="1.7" strokeLinecap="round" opacity="0.55">
          <path d="M 185 135 Q 191 129 197 135 Q 203 129 209 135" />
          <path d="M 218 122 Q 223 117 228 122 Q 233 117 238 122" />
          <path d="M 160 152 Q 164 148 168 152 Q 172 148 176 152" />
        </g>

        {/* Distant Hills (Khagrachari Horizon) */}
        <path
          d="M 0 365 Q 90 295 195 345 T 395 332 T 520 355 L 520 460 L 0 460 Z"
          fill="url(#farHillGrad)"
          opacity="0.7"
        />

        {/* Mid Rolling Green Hills */}
        <path
          d="M 0 388 Q 130 338 265 378 T 520 366 L 520 480 L 0 480 Z"
          fill="url(#midHillGrad)"
          opacity="0.85"
        />

        {/* Left Trees Behind Cottage (Gach Pala) */}
        <g>
          {/* Tall Back Tree */}
          <rect x="34" y="328" width="10" height="58" rx="4" fill="#78350f" />
          <circle cx="39" cy="316" r="24" fill="#15803d" />
          <circle cx="24" cy="326" r="17" fill="#16a34a" />
          <circle cx="53" cy="325" r="18" fill="#22c55e" />

          {/* Round Bushy Tree Next to Cottage */}
          <rect x="132" y="346" width="8" height="44" rx="3" fill="#78350f" />
          <circle cx="136" cy="336" r="20" fill="#16a34a" />
          <circle cx="123" cy="342" r="14" fill="#22c55e" />
          <circle cx="148" cy="343" r="13" fill="#4ade80" />
        </g>

        {/* Left Village Cottage (Gramer Ghor 1) */}
        <g transform="translate(46, 336)">
          {/* Plinth / Base */}
          <rect x="2" y="54" width="84" height="8" rx="3" fill="#cbd5e1" />
          {/* Mud/Cream Cottage Wall */}
          <rect x="8" y="24" width="72" height="32" rx="2" fill="#fef3c7" stroke="#e2d2a2" strokeWidth="1.2" />
          {/* Side Shadow Wall */}
          <rect x="60" y="24" width="20" height="32" fill="#fde68a" opacity="0.6" />
          {/* Door & Window */}
          <rect x="20" y="34" width="13" height="22" rx="2" fill="#92400e" />
          <circle cx="30" cy="45" r="1.3" fill="#fde68a" />
          <rect x="42" y="33" width="13" height="11" rx="1.5" fill="#7dd3fc" stroke="#92400e" strokeWidth="1.5" />
          <line x1="48.5" y1="33" x2="48.5" y2="44" stroke="#92400e" strokeWidth="1" />
          {/* Chala Pitched Roof (Tin/Thatched Red-Brown) */}
          <path d="M -2 27 L 44 0 L 90 27 Z" fill="#dc2626" />
          <path d="M 44 0 L 90 27 L 78 27 L 44 6 Z" fill="#b91c1c" opacity="0.5" />
          <path d="M -2 27 L 44 0 L 90 27" fill="none" stroke="#991b1b" strokeWidth="2" strokeLinejoin="round" />
        </g>

        {/* Right Village Cottage (Gramer Ghor 2 - Smaller Distant Hut) */}
        <g transform="translate(358, 344)">
          <rect x="2" y="46" width="66" height="6" rx="2" fill="#cbd5e1" />
          <rect x="6" y="20" width="58" height="26" rx="2" fill="#fffbeb" stroke="#e2d2a2" strokeWidth="1" />
          <rect x="16" y="28" width="11" height="18" rx="1.5" fill="#78350f" />
          <rect x="35" y="28" width="11" height="9" rx="1.2" fill="#93c5fd" stroke="#78350f" strokeWidth="1.3" />
          {/* Warm Ochre/Terracotta Roof */}
          <path d="M -2 22 L 35 0 L 72 22 Z" fill="#ea580c" />
          <path d="M -2 22 L 35 0 L 72 22" fill="none" stroke="#9a3412" strokeWidth="1.8" strokeLinejoin="round" />
        </g>

        {/* Right Coconut/Palm Tree & Mango Tree (Gach Pala) */}
        <g>
          {/* Mango Tree */}
          <rect x="470" y="330" width="10" height="58" rx="4" fill="#78350f" />
          <circle cx="475" cy="316" r="24" fill="#15803d" />
          <circle cx="460" cy="324" r="16" fill="#16a34a" />
          <circle cx="490" cy="325" r="17" fill="#22c55e" />

          {/* Graceful Coconut Palm Tree */}
          <g className="village-palm">
            <path
              d="M 452 392 Q 445 340 436 286"
              fill="none"
              stroke="#78350f"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <g transform="translate(436, 286)" fill="#15803d">
              <path d="M 0 0 Q -26 -14 -42 4 Q -20 -2 0 3 Z" />
              <path d="M 0 0 Q -20 -26 -36 -18 Q -16 -14 0 0 Z" />
              <path d="M 0 0 Q 22 -24 40 -12 Q 18 -12 0 1 Z" />
              <path d="M 0 0 Q 28 -10 42 10 Q 20 0 0 3 Z" />
              <path d="M 0 0 Q 6 -28 22 -30 Q 10 -16 0 0 Z" />
            </g>
          </g>
        </g>

        {/* Foreground Green Village Meadow / Courtyard */}
        <path
          d="M 0 402 Q 140 384 265 398 T 520 392 L 520 560 L 0 560 Z"
          fill="url(#meadowGrad)"
        />
        {/* Soft Sunlit Grass Path Curve */}
        <path
          d="M 90 560 Q 220 468 265 442 Q 305 468 425 560 Z"
          fill="#86efac"
          opacity="0.32"
        />

        {/* Foreground Bushes & Little Wildflowers */}
        <g>
          <circle cx="22" cy="408" r="18" fill="#16a34a" />
          <circle cx="44" cy="412" r="14" fill="#22c55e" />
          <circle cx="492" cy="404" r="18" fill="#16a34a" />
          <circle cx="470" cy="410" r="13" fill="#22c55e" />
          {/* Tiny meadow flowers */}
          <circle cx="66" cy="472" r="2.8" fill="#fef08a" />
          <circle cx="78" cy="482" r="2.3" fill="#ffffff" />
          <circle cx="444" cy="466" r="2.8" fill="#fef08a" />
          <circle cx="458" cy="478" r="2.4" fill="#fbcfe8" />
        </g>
      </svg>

      {/* Dark mode atmospheric tint overlay so dark mode stays comfortable */}
      <div className="hidden dark:block absolute inset-0 bg-slate-950/55" />
    </div>
  );
}
