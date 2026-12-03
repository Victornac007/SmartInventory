import React, { useState } from 'react';

export interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'w-8 h-8 rounded-lg',
  md: 'w-10 h-10 rounded-xl',
  lg: 'w-14 h-14 rounded-2xl',
  xl: 'w-24 h-24 rounded-2xl',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', className = '' }) => {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-[#0B132B] ring-1 ring-[#F4B400]/50 shadow-md shadow-[#F4B400]/10 shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      {!imgError ? (
        <img
          src="/logo.png?v=2"
          alt="SI360 Logo"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
          onError={() => setImgError(true)}
        />
      ) : (
        <svg
          viewBox="0 0 64 64"
          className="w-full h-full"
          aria-label="SI360"
          role="img"
        >
          <defs>
            <linearGradient id="si360Gold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFE066" />
              <stop offset="50%" stopColor="#F4B400" />
              <stop offset="100%" stopColor="#B87A00" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="#0B132B" />
          <path
            d="M32 7 L51 14 V30 C51 43 42.5 52.5 32 57 C21.5 52.5 13 43 13 30 V14 Z"
            fill="none"
            stroke="url(#si360Gold)"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <text
            x="32"
            y="34"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="16"
            fontWeight="800"
            fontFamily="system-ui, -apple-system, sans-serif"
            letterSpacing="0.5"
          >
            SI
          </text>
          <text
            x="32"
            y="45"
            textAnchor="middle"
            fill="url(#si360Gold)"
            fontSize="9"
            fontWeight="700"
            fontFamily="system-ui, -apple-system, sans-serif"
            letterSpacing="1"
          >
            360
          </text>
        </svg>
      )}
    </div>
  );
};
