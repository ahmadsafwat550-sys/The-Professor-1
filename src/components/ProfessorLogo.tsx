import React from 'react';

interface ProfessorLogoProps {
  size?: number;
  className?: string;
}

export function ProfessorLogo({ size = 40, className = '' }: ProfessorLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="The Professor Emblem"
    >
      {/* Subtle circular crest backing */}
      <circle cx="32" cy="32" r="30" fill="#101827" stroke="#D4AF37" strokeWidth="2" />

      {/* Golden Graduation Cap (Mortarboard) */}
      <path
        d="M32 11L53 20.5L32 30L11 20.5L32 11Z"
        fill="#D4AF37"
        stroke="#F5E199"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Cap Crown Base */}
      <path
        d="M21 25.5V31.2C21 33.4 25.9 35.5 32 35.5C38.1 35.5 43 33.4 43 31.2V25.5"
        fill="#101827"
        stroke="#D4AF37"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Tassel */}
      <path d="M49 22.3V31.5" stroke="#D4AF37" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="49" cy="33" r="1.8" fill="#D4AF37" />

      {/* Open Book */}
      <path
        d="M14 38.5C19.5 36.5 26 37 32 40.5C38 37 44.5 36.5 50 38.5V50.5C44.5 48.5 38 49 32 52.5C26 49 19.5 48.5 14 50.5V38.5Z"
        fill="#192338"
        stroke="#D4AF37"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Center Spine */}
      <path d="M32 40.5V52.5" stroke="#D4AF37" strokeWidth="1.6" strokeLinecap="round" />

      {/* Subtle Integrated "P" Monogram across the book center */}
      <path
        d="M28.5 49V39.8H33C35.2 39.8 36.6 41 36.6 42.8C36.6 44.6 35.2 45.8 33 45.8H28.5"
        stroke="#F7E6A6"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
