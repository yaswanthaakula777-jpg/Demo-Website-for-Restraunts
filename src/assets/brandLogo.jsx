import React from 'react';

export function BrandEmblem({ className = 'w-9 h-9' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="aurumGrad" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5D67B" />
          <stop offset="50%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#D4AF37" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#aurumGrad)" fillOpacity="0.16" stroke="url(#aurumGrad)" strokeWidth="2" />
      <path
        d="M18 40C18 30.0589 24.268 22 32 22C39.732 22 46 30.0589 46 40H18Z"
        stroke="url(#aurumGrad)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="18" r="3" fill="#F5D67B" />
      <path d="M14 44H50" stroke="url(#aurumGrad)" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M24 33C25.5 29.5 28.5 27.5 32 27.5" stroke="#F7F1E5" strokeOpacity="0.7" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
