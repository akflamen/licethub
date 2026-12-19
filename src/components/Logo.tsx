export default function Logo({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="lh-logo-bg" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6366f1" />
          <stop offset="0.55" stopColor="#3b82f6" />
          <stop offset="1" stopColor="#06b6d4" />
        </linearGradient>
        <linearGradient id="lh-logo-l" x1="9" y1="8" x2="22" y2="23" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor="#dbeafe" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#lh-logo-bg)" />
      <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="8.25" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="1.5" />
      <path
        d="M11.2 8.6c0-1.1.9-2 2-2s2 .9 2 2v10.2h5.4c1.1 0 2 .9 2 2s-.9 2-2 2h-7.4c-1.1 0-2-.9-2-2V8.6z"
        fill="url(#lh-logo-l)"
      />
      <circle cx="23.4" cy="9.8" r="2.1" fill="#a5f3fc" />
      <circle cx="23.4" cy="9.8" r="4" fill="#a5f3fc" fillOpacity="0.28" />
    </svg>
  );
}
