"use client";

import React, { useId } from "react";

interface TimescapeLogoProps {
  size?: number;
  className?: string;
}

/**
 * Timescape brand mark — Golden Hour Meadow sunrise clock.
 */
export function TimescapeLogo({
  size = 40,
  className = "",
}: TimescapeLogoProps) {
  const rawId = useId().replace(/:/g, "");
  const id = (name: string) => `ts-${rawId}-${name}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="Timescape logo"
    >
      <defs>
        <linearGradient id={id("sky")} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0284c7" />
          <stop offset="52%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#fde68a" />
        </linearGradient>
        <linearGradient id={id("sun")} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="55%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id={id("hill1")} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#86efac" />
          <stop offset="100%" stopColor="#16a34a" />
        </linearGradient>
        <linearGradient id={id("hill2")} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#22c55e" />
          <stop offset="100%" stopColor="#15803d" />
        </linearGradient>
        <clipPath id={id("clip")}>
          <rect x="0" y="0" width="64" height="64" rx="15" />
        </clipPath>
        <clipPath id={id("above")}>
          <rect x="0" y="0" width="64" height="40" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${id("clip")})`}>
        {/* Golden-hour cerulean-to-gold dawn sky */}
        <rect x="0" y="0" width="64" height="64" fill={`url(#${id("sky")})`} />

        {/* Soft sky clouds */}
        <g fill="#ffffff" opacity="0.62">
          <ellipse cx="14" cy="14" rx="8" ry="3.2" />
          <ellipse cx="19" cy="12.5" rx="4.5" ry="2.8" />
          <ellipse cx="51" cy="16" rx="7" ry="2.8" />
        </g>

        {/* Rising golden clock-sun */}
        <g clipPath={`url(#${id("above")})`}>
          <circle cx="32" cy="39" r="17.5" fill={`url(#${id("sun")})`} />
          <g stroke="#92400e" strokeWidth="1.5" strokeLinecap="round" opacity="0.65">
            <line x1="32" y1="24" x2="32" y2="26.3" />
            <line x1="20.5" y1="29.5" x2="22.3" y2="31" />
            <line x1="43.5" y1="29.5" x2="41.7" y2="31" />
          </g>
          <g stroke="#1e293b" strokeWidth="2.35" strokeLinecap="round">
            <line x1="32" y1="39" x2="32" y2="28.5" />
            <line x1="32" y1="39" x2="40" y2="34.5" />
          </g>
          <circle cx="32" cy="39" r="2.1" fill="#1e293b" />
        </g>

        {/* Rolling green hills */}
        <path
          d="M0 40 Q20 33 38 39 T64 37 L64 64 L0 64 Z"
          fill={`url(#${id("hill1")})`}
        />
        <path
          d="M0 45 Q30 38 64 46 L64 64 L0 64 Z"
          fill={`url(#${id("hill2")})`}
        />

        {/* Sunlit golden rim highlight */}
        <path
          d="M0 40 Q20 33 38 39 T64 37"
          fill="none"
          stroke="#fef3c7"
          strokeWidth="1.2"
          opacity="0.7"
        />
      </g>
    </svg>
  );
}
