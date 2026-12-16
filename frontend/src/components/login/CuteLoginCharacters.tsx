'use client';

import React, { useEffect, useRef, useState } from 'react';

export type LoginFocusField = 'none' | 'email' | 'password';

interface CuteLoginCharactersProps {
  focusField: LoginFocusField;
  showPassword: boolean;
  hasError: boolean;
  isSuccess: boolean;
  isTypingEmail: boolean;
  className?: string;
}

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

export default function CuteLoginCharacters({
  focusField,
  showPassword,
  hasError,
  isSuccess,
  isTypingEmail,
  className = '',
}: CuteLoginCharactersProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [pointerOffset, setPointerOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hasPointerMoved, setHasPointerMoved] = useState(false);
  const [isBlinking, setIsBlinking] = useState(false);

  // Smooth global pointer tracking using rAF without replacing the default mouse cursor
  useEffect(() => {
    let rafId: number | null = null;
    let latestX = 0;
    let latestY = 0;

    const updateFromCoords = (clientX: number, clientY: number) => {
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const normX = clamp((clientX - centerX) / Math.max(rect.width * 0.9, 220), -1, 1);
      const normY = clamp((clientY - centerY) / Math.max(rect.height * 0.9, 180), -1, 1);
      setPointerOffset({ x: normX, y: normY });
      setHasPointerMoved(true);
    };

    const onPointerMove = (e: PointerEvent) => {
      latestX = e.clientX;
      latestY = e.clientY;
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        updateFromCoords(latestX, latestY);
      });
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Natural periodic eye blinking
  useEffect(() => {
    let blinkTimeout: ReturnType<typeof setTimeout> | null = null;
    const interval = setInterval(() => {
      setIsBlinking(true);
      blinkTimeout = setTimeout(() => setIsBlinking(false), 140);
    }, 3800);

    return () => {
      clearInterval(interval);
      if (blinkTimeout) clearTimeout(blinkTimeout);
    };
  }, []);

  // Determine effective gaze target (x: -1..1, y: -1..1)
  let lookX = hasPointerMoved ? pointerOffset.x : 0.25;
  let lookY = hasPointerMoved ? pointerOffset.y : 0.05;

  if (showPassword) {
    // Look away to the left out of privacy/shyness when password is visible
    lookX = -0.95;
    lookY = -0.1;
  } else if (hasError) {
    lookX = 0.2;
    lookY = 0.35;
  } else if (isSuccess) {
    lookX = 0.35;
    lookY = -0.35;
  } else if (focusField === 'email' && (isTypingEmail || !hasPointerMoved)) {
    lookX = 0.78;
    lookY = -0.08;
  } else if (focusField === 'password' && !hasPointerMoved) {
    lookX = 0.75;
    lookY = 0.15;
  }

  // Body lean & tilt values derived smoothly from gaze
  const bodyLean = showPassword ? -6 : clamp(lookX * 6, -6, 6);
  const bodyShiftX = showPassword ? -5 : clamp(lookX * 5, -5, 5);
  const bodyTiltSmall = showPassword ? -4 : clamp(lookX * 4, -4, 4);

  // Eye pupil offsets
  const purpleEyeX = lookX * 5.2;
  const purpleEyeY = lookY * 4.2;
  const pinkEyeX = lookX * 4.5;
  const pinkEyeY = lookY * 3.8;
  const orangeFaceX = lookX * 6.5;
  const orangeFaceY = lookY * 4.2;
  const yellowFaceX = lookX * 5.8;
  const yellowFaceY = lookY * 3.8;

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className={`relative select-none flex items-end justify-center overflow-hidden ${className}`}
    >
      <style>{`
        @keyframes cuteDropPurple {
          0% { opacity: 0; transform: translateY(-90px) scale(0.92); }
          70% { opacity: 1; transform: translateY(8px) scale(1.02); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes cuteDropPink {
          0% { opacity: 0; transform: translate(35px, -110px) rotate(12deg) scale(0.9); }
          70% { opacity: 1; transform: translate(0, 7px) rotate(-2deg) scale(1.02); }
          100% { opacity: 1; transform: translate(0, 0) rotate(0deg) scale(1); }
        }
        @keyframes cuteRiseOrange {
          0% { opacity: 0; transform: translateY(65px) scale(0.92); }
          70% { opacity: 1; transform: translateY(-6px) scale(1.02); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes cuteRiseYellow {
          0% { opacity: 0; transform: translateY(80px) scale(0.92); }
          70% { opacity: 1; transform: translateY(-7px) scale(1.02); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes cuteErrorShake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px); }
          40% { transform: translateX(8px); }
          60% { transform: translateX(-5px); }
          80% { transform: translateX(5px); }
        }
        @keyframes cuteSuccessHop {
          0%, 100% { transform: translateY(0); }
          40% { transform: translateY(-14px); }
          70% { transform: translateY(3px); }
        }
        .cute-intro-purple {
          animation: cuteDropPurple 620ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
        }
        .cute-intro-pink {
          animation: cuteDropPink 680ms cubic-bezier(0.34, 1.56, 0.64, 1) 90ms both;
        }
        .cute-intro-orange {
          animation: cuteRiseOrange 580ms cubic-bezier(0.34, 1.56, 0.64, 1) 140ms both;
        }
        .cute-intro-yellow {
          animation: cuteRiseYellow 620ms cubic-bezier(0.34, 1.56, 0.64, 1) 200ms both;
        }
        .cute-stage-error {
          animation: cuteErrorShake 420ms ease-in-out;
        }
        .cute-stage-success {
          animation: cuteSuccessHop 550ms cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        @media (prefers-reduced-motion: reduce) {
          .cute-intro-purple,
          .cute-intro-pink,
          .cute-intro-orange,
          .cute-intro-yellow,
          .cute-stage-error,
          .cute-stage-success {
            animation: none !important;
          }
        }
      `}</style>

      <div
        className={`w-full max-w-[380px] lg:max-w-[420px] ${
          hasError ? 'cute-stage-error' : isSuccess ? 'cute-stage-success' : ''
        }`}
      >
        <svg
          viewBox="0 0 420 310"
          className="w-full h-auto block overflow-visible"
          role="img"
          aria-label="Animated school portal mascots"
        >
          <defs>
            <linearGradient id="mascotPurpleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#7c5dfa" />
              <stop offset="100%" stopColor="#5b3ce6" />
            </linearGradient>
            <linearGradient id="mascotPinkGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f43f8e" />
              <stop offset="100%" stopColor="#db2777" />
            </linearGradient>
            <linearGradient id="mascotOrangeGrad" x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#fb923c" />
              <stop offset="100%" stopColor="#f97316" />
            </linearGradient>
            <linearGradient id="mascotYellowGrad" x1="20%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#facc15" />
            </linearGradient>
            <radialGradient id="stageShadow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#0f172a" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Soft Ground Shadow */}
          <ellipse cx="212" cy="296" rx="168" ry="12" fill="url(#stageShadow)" />

          {/* 1. PURPLE TALL CHARACTER (Back Left) */}
          <g className="cute-intro-purple">
            <g
              style={{
                transformOrigin: '165px 294px',
                transform: `translateX(${bodyShiftX * 0.7}px) skewX(${-bodyLean * 0.65}deg) rotate(${bodyLean * 0.45}deg)`,
                transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <rect
                x="110"
                y="42"
                width="108"
                height="252"
                rx="16"
                fill="url(#mascotPurpleGrad)"
              />
              {/* Subtle top highlight */}
              <rect
                x="114"
                y="46"
                width="100"
                height="16"
                rx="10"
                fill="#ffffff"
                opacity="0.14"
              />

              {/* Purple Face */}
              <g
                style={{
                  transform: `translate(${purpleEyeX * 0.55}px, ${purpleEyeY * 0.55}px)`,
                  transition: 'transform 160ms ease-out',
                }}
              >
                {/* Left Eye */}
                <g transform="translate(148, 86)">
                  <circle cx="0" cy="0" r="9.5" fill="#ffffff" />
                  {isBlinking ? (
                    <line x1="-6" y1="0" x2="6" y2="0" stroke="#1e1b4b" strokeWidth="2.6" strokeLinecap="round" />
                  ) : (
                    <circle
                      cx={purpleEyeX * 0.65}
                      cy={purpleEyeY * 0.65}
                      r="4.2"
                      fill="#1e1b4b"
                      style={{ transition: 'cx 120ms ease-out, cy 120ms ease-out' }}
                    />
                  )}
                </g>

                {/* Right Eye */}
                <g transform="translate(182, 86)">
                  <circle cx="0" cy="0" r="9.5" fill="#ffffff" />
                  {isBlinking ? (
                    <line x1="-6" y1="0" x2="6" y2="0" stroke="#1e1b4b" strokeWidth="2.6" strokeLinecap="round" />
                  ) : (
                    <circle
                      cx={purpleEyeX * 0.65}
                      cy={purpleEyeY * 0.65}
                      r="4.2"
                      fill="#1e1b4b"
                      style={{ transition: 'cx 120ms ease-out, cy 120ms ease-out' }}
                    />
                  )}
                </g>

                {/* Mouth Expression */}
                {showPassword || hasError ? (
                  /* Worried / shy frown */
                  <path
                    d="M 157 110 Q 165 103 173 110"
                    fill="none"
                    stroke="#1e1b4b"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                ) : isSuccess ? (
                  /* Excited open smile */
                  <path
                    d="M 156 104 Q 165 117 174 104 Z"
                    fill="#1e1b4b"
                  />
                ) : (
                  /* Friendly smile */
                  <path
                    d="M 157 106 Q 165 114 173 106"
                    fill="none"
                    stroke="#1e1b4b"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                )}
              </g>
            </g>
          </g>

          {/* 2. PINK / MAGENTA CHARACTER (Mid Right) */}
          <g className="cute-intro-pink">
            <g
              style={{
                transformOrigin: '240px 294px',
                transform: `translateX(${bodyShiftX * 0.85}px) skewX(${-bodyLean * 0.75}deg) rotate(${bodyLean * 0.55}deg)`,
                transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <rect
                x="204"
                y="112"
                width="74"
                height="182"
                rx="16"
                fill="url(#mascotPinkGrad)"
              />
              <rect
                x="208"
                y="116"
                width="66"
                height="12"
                rx="8"
                fill="#ffffff"
                opacity="0.16"
              />

              {/* Pink Eyes */}
              <g
                style={{
                  transform: `translate(${pinkEyeX * 0.6}px, ${pinkEyeY * 0.6}px)`,
                  transition: 'transform 160ms ease-out',
                }}
              >
                <g transform="translate(228, 146)">
                  <circle cx="0" cy="0" r="8" fill="#ffffff" />
                  {isBlinking ? (
                    <line x1="-5" y1="0" x2="5" y2="0" stroke="#4a044e" strokeWidth="2.4" strokeLinecap="round" />
                  ) : (
                    <circle cx={pinkEyeX * 0.6} cy={pinkEyeY * 0.6} r="3.6" fill="#4a044e" />
                  )}
                </g>

                <g transform="translate(254, 146)">
                  <circle cx="0" cy="0" r="8" fill="#ffffff" />
                  {isBlinking ? (
                    <line x1="-5" y1="0" x2="5" y2="0" stroke="#4a044e" strokeWidth="2.4" strokeLinecap="round" />
                  ) : (
                    <circle cx={pinkEyeX * 0.6} cy={pinkEyeY * 0.6} r="3.6" fill="#4a044e" />
                  )}
                </g>

                {showPassword ? (
                  <ellipse cx="241" cy="164" rx="4" ry="2.5" fill="#4a044e" opacity="0.85" />
                ) : hasError ? (
                  <path
                    d="M 234 167 Q 241 161 248 167"
                    fill="none"
                    stroke="#4a044e"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                ) : (
                  <path
                    d="M 235 163 Q 241 169 247 163"
                    fill="none"
                    stroke="#4a044e"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                )}
              </g>
            </g>
          </g>

          {/* 3. ORANGE DOME CHARACTER (Front Left) */}
          <g className="cute-intro-orange">
            <g
              style={{
                transformOrigin: '132px 294px',
                transform: `translateX(${bodyShiftX * 0.55}px) scaleY(${isSuccess ? 1.04 : 1}) rotate(${bodyTiltSmall * 0.45}deg)`,
                transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <path
                d="M 48 294 A 84 82 0 0 1 216 294 Z"
                fill="url(#mascotOrangeGrad)"
              />
              {/* Warm dome highlight */}
              <path
                d="M 74 260 A 62 56 0 0 1 160 226"
                fill="none"
                stroke="#ffffff"
                strokeWidth="6"
                strokeLinecap="round"
                opacity="0.18"
              />

              {/* Orange Face */}
              <g
                style={{
                  transform: `translate(${orangeFaceX}px, ${orangeFaceY}px)`,
                  transition: 'transform 160ms ease-out',
                }}
              >
                {isBlinking ? (
                  <>
                    <line x1="108" y1="248" x2="118" y2="248" stroke="#431407" strokeWidth="2.8" strokeLinecap="round" />
                    <line x1="146" y1="248" x2="156" y2="248" stroke="#431407" strokeWidth="2.8" strokeLinecap="round" />
                  </>
                ) : (
                  <>
                    <circle cx="113" cy="248" r="4.5" fill="#431407" />
                    <circle cx="151" cy="248" r="4.5" fill="#431407" />
                    {/* Tiny eye shine */}
                    <circle cx="111.6" cy="246.5" r="1.3" fill="#ffffff" opacity="0.8" />
                    <circle cx="149.6" cy="246.5" r="1.3" fill="#ffffff" opacity="0.8" />
                  </>
                )}

                {showPassword ? (
                  <circle cx="132" cy="262" r="3.5" fill="#431407" />
                ) : hasError ? (
                  <path
                    d="M 124 265 Q 132 258 140 265"
                    fill="none"
                    stroke="#431407"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                ) : (
                  <path
                    d="M 124 259 Q 132 268 140 259"
                    fill="none"
                    stroke="#431407"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                )}
              </g>
            </g>
          </g>

          {/* 4. YELLOW PILL CHARACTER (Front Right) */}
          <g className="cute-intro-yellow">
            <g
              style={{
                transformOrigin: '292px 294px',
                transform: `translateX(${bodyShiftX * 0.9}px) skewX(${-bodyTiltSmall * 0.7}deg) rotate(${bodyTiltSmall * 0.55}deg)`,
                transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <path
                d="M 252 294 L 252 212 A 40 40 0 0 1 332 212 L 332 294 Z"
                fill="url(#mascotYellowGrad)"
              />
              {/* Soft highlight */}
              <path
                d="M 264 214 A 28 28 0 0 1 296 184"
                fill="none"
                stroke="#ffffff"
                strokeWidth="5"
                strokeLinecap="round"
                opacity="0.28"
              />

              {/* Yellow Face */}
              <g
                style={{
                  transform: `translate(${yellowFaceX}px, ${yellowFaceY}px)`,
                  transition: 'transform 160ms ease-out',
                }}
              >
                {isBlinking ? (
                  <>
                    <line x1="276" y1="210" x2="284" y2="210" stroke="#422006" strokeWidth="2.6" strokeLinecap="round" />
                    <line x1="300" y1="210" x2="308" y2="210" stroke="#422006" strokeWidth="2.6" strokeLinecap="round" />
                  </>
                ) : (
                  <>
                    <circle cx="280" cy="210" r="4.2" fill="#422006" />
                    <circle cx="304" cy="210" r="4.2" fill="#422006" />
                    <circle cx="278.8" cy="208.6" r="1.2" fill="#ffffff" opacity="0.8" />
                    <circle cx="302.8" cy="208.6" r="1.2" fill="#ffffff" opacity="0.8" />
                  </>
                )}

                {showPassword ? (
                  /* Looking left straight mouth */
                  <line
                    x1="274"
                    y1="226"
                    x2="296"
                    y2="226"
                    stroke="#422006"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                ) : hasError ? (
                  <path
                    d="M 284 230 Q 292 223 300 230"
                    fill="none"
                    stroke="#422006"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                ) : isSuccess ? (
                  <path
                    d="M 283 224 Q 292 233 301 224"
                    fill="none"
                    stroke="#422006"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                ) : (
                  <line
                    x1="284"
                    y1="226"
                    x2="306"
                    y2="226"
                    stroke="#422006"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                )}
              </g>
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}
