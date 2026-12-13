import React from 'react';

export function Logo({ size = 40 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="16" fill="#0F2A4A" />
      <rect x="10" y="42" width="12" height="10" rx="3" fill="#14B8A6" />
      <rect x="26" y="34" width="12" height="18" rx="3" fill="#2DD4BF" />
      <rect x="42" y="25" width="12" height="27" rx="3" fill="#FFFFFF" />
      <path
        d="M48 11L50.1 15.8L55.3 16.4L51.4 19.9L52.4 25L48 22.3L43.6 25L44.6 19.9L40.7 16.4L45.9 15.8L48 11Z"
        fill="#FBBF24"
      />
      <path
        d="M14 34C22 24 31 19 41 16"
        stroke="#99F6E4"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray="4 4"
      />
    </svg>
  );
}
