import { useId } from 'react';

const ICON_SIZES = {
  sm: 'h-7 w-7',
  md: 'h-8 w-8',
  lg: 'h-11 w-11',
};

const TEXT_SIZES = {
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-lg',
};

export default function BrandLogo({
  size = 'md',
  theme = 'light',
  iconOnly = false,
  className = '',
}) {
  const gradientId = useId();
  const isDark = theme === 'dark';

  return (
    <span className={`inline-flex shrink-0 items-center gap-2.5 select-none ${className}`}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`shrink-0 ${ICON_SIZES[size] || ICON_SIZES.md}`}
      >
        <defs>
          <linearGradient
            id={gradientId}
            x1="4"
            y1="2"
            x2="36"
            y2="38"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="55%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>
        </defs>

        {/* Rounded Emblem Base */}
        <rect width="40" height="40" rx="10" fill={`url(#${gradientId})`} />
        <rect
          x="0.75"
          y="0.75"
          width="38.5"
          height="38.5"
          rx="9.25"
          stroke="white"
          strokeOpacity="0.18"
          strokeWidth="1.5"
        />

        {/* Code Brackets + Rising Slash Mark */}
        <path
          d="M14.5 13.5L8.75 20L14.5 26.5"
          stroke="white"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M25.5 13.5L31.25 20L25.5 26.5"
          stroke="white"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M22.25 11.75L17.75 28.25"
          stroke="#93c5fd"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </svg>

      {!iconOnly && (
        <span
          className={`font-bold tracking-tight leading-none ${TEXT_SIZES[size] || TEXT_SIZES.md} ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}
        >
          Edu
          <span className={isDark ? 'text-blue-400' : 'text-brand-600'}>Learn</span>
        </span>
      )}
    </span>
  );
}