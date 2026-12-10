import React from 'react';
import { Place } from '../data/places';

/**
 * Custom architectural vector illustrations matching the exact Figma artwork:
 * - Sagrada Familia (four beige spires + central dark arch)
 * - Casa Batlló (mint wavy roof, colorful dots, 2x3 dark oval windows)
 * - Palau Güell (beige facade with twin parabolic arches and 4 upper windows)
 * - Catedral de Barcelona (beige gothic gateway with central pinnacle)
 * - Plus matching illustrations for the remaining 5 Barcelona landmarks
 */
export function PlaceIllustration({
  type,
  size = 'sm',
}: {
  type: Place['illustrationType'];
  size?: 'sm' | 'lg';
}) {
  const isLarge = size === 'lg';

  if (type === 'casa-batllo') {
    if (isLarge) {
      // Exact hero illustration from Screen 2.5 (120-2)
      return (
        <div className="w-full h-[148px] rounded-[18px] bg-[#2D6E52] border border-[#49876B]/50 overflow-hidden relative flex items-end justify-center pt-5">
          <div className="w-[72%] h-[112px] bg-[#EFE5DC] relative flex flex-col items-center justify-end pb-0 shadow-sm">
            {/* Wavy mint roof */}
            <svg
              viewBox="0 0 260 44"
              className="w-[108%] -mt-6 h-[38px] shrink-0 z-10"
              preserveAspectRatio="none"
            >
              <path
                d="M0,18 Q50,2 110,14 T220,8 Q245,6 260,14 L260,36 Q210,40 155,30 T55,38 Q20,40 0,38 Z"
                fill="#5BE39B"
              />
            </svg>
            {/* 4 ceramic trencadís dots */}
            <div className="w-full px-6 flex items-center justify-between mt-1 mb-2">
              <span className="w-3.5 h-3.5 rounded-full bg-[#D7B399]" />
              <span className="w-3.5 h-3.5 rounded-full bg-[#DE9B9E] translate-y-1" />
              <span className="w-3.5 h-3.5 rounded-full bg-[#E3CE98]" />
              <span className="w-3.5 h-3.5 rounded-full bg-[#5BE39B] -translate-y-0.5" />
            </div>
            {/* Oval windows 2 rows x 3 cols */}
            <div className="grid grid-cols-3 gap-x-2.5 gap-y-2.5 px-6 pb-1 w-full place-items-center">
              <span className="w-11 h-7 rounded-full bg-[#132A21]" />
              <span className="w-11 h-7 rounded-full bg-[#132A21]" />
              <span className="w-11 h-7 rounded-full bg-[#132A21]" />
              <span className="w-11 h-6 rounded-t-full bg-[#1D3E32]" />
              <span className="w-11 h-6 rounded-t-full bg-[#1D3E32]" />
              <span className="w-11 h-6 rounded-t-full bg-[#1D3E32]" />
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="w-12 h-12 rounded-[12px] bg-[#25493B] border border-[#3F6B59] overflow-hidden relative flex items-end justify-center shrink-0">
        <div className="w-9 h-9 bg-[#EFE5DC] rounded-t-sm relative flex flex-col items-center justify-between pt-2 pb-1 px-1">
          <svg
            viewBox="0 0 100 24"
            className="w-10 -mt-2.5 h-3 shrink-0"
            preserveAspectRatio="none"
          >
            <path
              d="M0,12 Q25,0 50,10 T100,6 L100,22 Q75,24 50,16 T0,22 Z"
              fill="#5BE39B"
            />
          </svg>
          <div className="flex justify-around w-full px-0.5">
            <span className="w-1 h-1 rounded-full bg-[#D7B399]" />
            <span className="w-1 h-1 rounded-full bg-[#DE9B9E]" />
            <span className="w-1 h-1 rounded-full bg-[#E3CE98]" />
            <span className="w-1 h-1 rounded-full bg-[#5BE39B]" />
          </div>
          <div className="grid grid-cols-3 gap-0.5 w-full px-0.5">
            <span className="h-1.5 rounded-full bg-[#132A21]" />
            <span className="h-1.5 rounded-full bg-[#132A21]" />
            <span className="h-1.5 rounded-full bg-[#132A21]" />
            <span className="h-1.5 rounded-full bg-[#1D3E32]" />
            <span className="h-1.5 rounded-full bg-[#1D3E32]" />
            <span className="h-1.5 rounded-full bg-[#1D3E32]" />
          </div>
        </div>
      </div>
    );
  }

  if (type === 'sagrada-familia') {
    const containerClass = isLarge
      ? 'w-full h-[148px] rounded-[18px] bg-[#2D6E52] border border-[#49876B]/50 overflow-hidden relative flex items-end justify-center pt-5'
      : 'w-12 h-12 rounded-[12px] bg-[#25493B] border border-[#3F6B59] overflow-hidden relative flex items-end justify-center shrink-0';

    return (
      <div className={containerClass}>
        <svg
          viewBox="0 0 120 110"
          className={isLarge ? 'w-44 h-32' : 'w-10 h-10'}
        >
          {/* 4 Iconic Towers */}
          <path d="M18,110 L18,42 L26,20 L34,42 L34,110 Z" fill="#E5CBB8" />
          <path d="M38,110 L38,32 L47,12 L56,32 L56,110 Z" fill="#F2DEC9" />
          <path d="M64,110 L64,32 L73,12 L82,32 L82,110 Z" fill="#F2DEC9" />
          <path d="M86,110 L86,42 L94,20 L102,42 L102,110 Z" fill="#E5CBB8" />
          {/* Base body */}
          <rect x="14" y="66" width="92" height="44" rx="4" fill="#E5CBB8" />
          {/* Windows */}
          <rect x="24" y="45" width="4" height="12" rx="2" fill="#8C6D58" />
          <rect x="45" y="36" width="4" height="14" rx="2" fill="#8C6D58" />
          <rect x="71" y="36" width="4" height="14" rx="2" fill="#8C6D58" />
          <rect x="92" y="45" width="4" height="12" rx="2" fill="#8C6D58" />
          {/* Central Portal Arch */}
          <path d="M44,110 L44,86 A16,16 0 0,1 76,86 L76,110 Z" fill="#173026" />
        </svg>
      </div>
    );
  }

  if (type === 'palau-guell') {
    const containerClass = isLarge
      ? 'w-full h-[148px] rounded-[18px] bg-[#2D6E52] border border-[#49876B]/50 overflow-hidden relative flex items-end justify-center pt-5'
      : 'w-12 h-12 rounded-[12px] bg-[#25493B] border border-[#3F6B59] overflow-hidden relative flex items-end justify-center shrink-0';

    return (
      <div className={containerClass}>
        <svg
          viewBox="0 0 120 100"
          className={isLarge ? 'w-44 h-32' : 'w-10 h-10'}
        >
          <rect x="18" y="20" width="84" height="80" rx="3" fill="#E5CBB8" />
          <rect x="14" y="16" width="92" height="6" rx="2" fill="#C9AA96" />
          {/* Upper row windows */}
          <circle cx="33" cy="34" r="4" fill="#173026" />
          <circle cx="51" cy="34" r="4" fill="#173026" />
          <circle cx="69" cy="34" r="4" fill="#173026" />
          <circle cx="87" cy="34" r="4" fill="#173026" />
          {/* Twin Parabolic Arches */}
          <path d="M28,100 L28,64 A13,18 0 0,1 54,64 L54,100 Z" fill="#173026" />
          <path d="M66,100 L66,64 A13,18 0 0,1 92,64 L92,100 Z" fill="#173026" />
        </svg>
      </div>
    );
  }

  // Default / Catedral / other historic monuments
  const containerClass = isLarge
    ? 'w-full h-[148px] rounded-[18px] bg-[#2D6E52] border border-[#49876B]/50 overflow-hidden relative flex items-end justify-center pt-5'
    : 'w-12 h-12 rounded-[12px] bg-[#25493B] border border-[#3F6B59] overflow-hidden relative flex items-end justify-center shrink-0';

  return (
    <div className={containerClass}>
      <svg
        viewBox="0 0 120 105"
        className={isLarge ? 'w-44 h-32' : 'w-10 h-10'}
      >
        {/* Central spire */}
        <path d="M57,45 L60,12 L63,45 Z" fill="#E5CBB8" />
        <circle cx="60" cy="38" r="5" fill="#F2DEC9" />
        {/* Side finials */}
        <path d="M24,52 L27,34 L30,52 Z" fill="#E5CBB8" />
        <path d="M90,52 L93,34 L96,52 Z" fill="#E5CBB8" />
        {/* Main facade */}
        <rect x="22" y="48" width="76" height="57" rx="2" fill="#E5CBB8" />
        {/* Gothic portal arch */}
        <path d="M44,105 L44,72 A16,16 0 0,1 76,72 L76,105 Z" fill="#173026" />
      </svg>
    </div>
  );
}

/**
 * The rotated map card with golden compass inside glowing mint circle from Screen 0.1 (106-2)
 */
export function PilisHeroCompass() {
  return (
    <div className="relative w-[134px] h-[134px] rounded-full border-[2.5px] border-[#5BE39B] bg-[#12261E] shadow-[0_0_28px_rgba(91,227,155,0.22)] flex items-center justify-center overflow-hidden mx-auto">
      {/* Rotated slate-green map card */}
      <div className="w-[82px] h-[116px] rounded-[12px] bg-[#2A5345] -rotate-[30deg] flex items-center justify-center shadow-inner">
        {/* Golden 3D-style compass */}
        <div className="rotate-[30deg] w-11 h-11 relative flex items-center justify-center">
          <svg viewBox="0 0 64 64" className="w-11 h-11 drop-shadow">
            {/* Top ring loop */}
            <circle
              cx="49"
              cy="14"
              r="5.5"
              fill="none"
              stroke="#F3B844"
              strokeWidth="3.5"
            />
            {/* Outer gold bezel */}
            <circle
              cx="31"
              cy="33"
              r="22"
              fill="#E5D5DC"
              stroke="#F1AC38"
              strokeWidth="5"
            />
            {/* Star points */}
            <polygon points="31,16 34,33 31,50 28,33" fill="#9A8F97" />
            <polygon points="14,33 31,30 48,33 31,36" fill="#9A8F97" />
            {/* North red needle & South dark needle */}
            <polygon points="20,21 35,30 28,37" fill="#E83C67" />
            <polygon points="42,45 35,30 28,37" fill="#5D595E" />
            {/* Center cap */}
            <circle cx="31" cy="33" r="5.5" fill="#9E969C" />
          </svg>
        </div>
      </div>
    </div>
  );
}

/**
 * Folded World Map Icon used in 0.1 feature list, 0.5 location permission, 1.0 Mis rutas, and 4.0 Profile
 */
export function FoldedMapIcon({ size = 'sm' }: { size?: 'sm' | 'lg' }) {
  const isLg = size === 'lg';
  return (
    <svg
      viewBox="0 0 48 48"
      className={isLg ? 'w-10 h-10' : 'w-5 h-5'}
      fill="none"
    >
      <path
        d="M6 11L18 7L30 11L42 7V37L30 41L18 37L6 41V11Z"
        fill="#3995EC"
        stroke="#C5D9F1"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M18 7V37M30 11V41" stroke="#2874C1" strokeWidth="1.5" />
      {/* Green continents */}
      <path
        d="M10 17C12 15 15 16 16 19C17 22 14 27 11 26C9 25 8 19 10 17Z"
        fill="#5BE39B"
      />
      <path
        d="M21 15C24 14 28 16 28 20C28 24 25 31 22 30C19 29 19 16 21 15Z"
        fill="#5BE39B"
      />
      <path
        d="M33 18C35 16 39 17 39 22C39 27 36 32 34 30C32 28 31 20 33 18Z"
        fill="#5BE39B"
      />
    </svg>
  );
}
