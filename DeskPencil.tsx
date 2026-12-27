import React from 'react';
import { PencilEntity } from '../types/game';

interface DeskPencilProps {
  pencil: PencilEntity;
  speech?: string | null;
  onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  onClick: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export const DeskPencil: React.FC<DeskPencilProps> = ({ pencil, speech, onPointerDown, onClick }) => {
  const isGreen = pencil.variant === 'hb_green';
  const topFacet = isGreen ? '#3d634d' : '#304361';
  const midFacet = isGreen ? '#254232' : '#1f2d44';
  const lowFacet = isGreen ? '#192d22' : '#131d2e';
  const gradeText = isGreen ? 'HB' : '2B';
  const brandCode = isGreen ? '文具工業 8900' : '製図用 9800';

  const scale = pencil.isDragging ? 1.05 : pencil.isScribbling ? 1.02 : 1;
  const liftY = pencil.isDragging ? -9 : pencil.isScribbling ? -3 : 0;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${gradeText}鉛筆（クリックまたはドラッグで弾き飛ばす）`}
      onPointerDown={onPointerDown}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick(e as unknown as React.MouseEvent<HTMLDivElement>);
        }
      }}
      style={{
        transform: `translate3d(${pencil.x}px, ${pencil.y + liftY}px, 0) translate(-50%, -50%) rotate(${pencil.angle}deg) scale(${scale})`,
        touchAction: 'none',
        zIndex: pencil.isDragging ? 56 : pencil.isScribbling ? 44 : pencil.isActive ? 39 : 25,
      }}
      className={`absolute left-1/2 top-1/2 select-none cursor-grab active:cursor-grabbing will-change-transform ${
        pencil.isDragging
          ? 'stationery-shadow-held'
          : pencil.isActive || pencil.isScribbling
          ? 'stationery-shadow-lg'
          : 'stationery-shadow-sm'
      }`}
    >
      <svg
        width="250"
        height="26"
        viewBox="0 0 250 26"
        className="overflow-visible pointer-events-none"
      >
        <defs>
          <linearGradient id={`ferrule_${pencil.id}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#d9c27c" />
            <stop offset="35%" stopColor="#f3e1a4" />
            <stop offset="65%" stopColor="#9f823d" />
            <stop offset="100%" stopColor="#705926" />
          </linearGradient>
          <linearGradient id={`woodCone_${pencil.id}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ebd3b0" />
            <stop offset="48%" stopColor="#d5b385" />
            <stop offset="100%" stopColor="#a9845a" />
          </linearGradient>
        </defs>

        {/* Left end: subtle bare cap or worn eraser ferrule */}
        <rect x="4" y="6.8" width="9" height="12.4" rx="2.2" fill="#e6bfc0" stroke="#a68182" strokeWidth="0.6" />
        <rect x="11" y="6" width="16" height="14" rx="1" fill={`url(#ferrule_${pencil.id})`} stroke="#634f21" strokeWidth="0.5" />
        {/* Ferrule crimps */}
        <line x1="15" y1="6.4" x2="15" y2="19.6" stroke="#6d5824" strokeWidth="0.8" />
        <line x1="18" y1="6.4" x2="18" y2="19.6" stroke="#f5e7b8" strokeWidth="0.5" />
        <line x1="23" y1="6.4" x2="23" y2="19.6" stroke="#6d5824" strokeWidth="0.8" />

        {/* Hexagonal lacquered wooden barrel (3 visible shaded facets) */}
        <rect x="27" y="6" width="184" height="4.4" fill={topFacet} />
        <rect x="27" y="10.4" width="184" height="5.2" fill={midFacet} />
        <rect x="27" y="15.6" width="184" height="4.4" fill={lowFacet} />

        {/* Faint crisp gold/silver edge highlights between hex facets */}
        <line x1="27" y1="10.4" x2="211" y2="10.4" stroke="rgba(255,255,255,0.16)" strokeWidth="0.5" />
        <line x1="27" y1="15.6" x2="211" y2="15.6" stroke="rgba(0,0,0,0.34)" strokeWidth="0.6" />

        {/* Authentic gold-foil Japanese pencil lettering */}
        <text
          x="74"
          y="14.6"
          fontSize="5.6"
          fill="rgba(244, 224, 152, 0.88)"
          letterSpacing="0.8"
          fontFamily="serif"
        >
          {brandCode}
        </text>
        <text
          x="166"
          y="14.9"
          fontSize="6.6"
          fontWeight="700"
          fill="rgba(249, 232, 168, 0.96)"
          letterSpacing="1"
        >
          {gradeText}
        </text>

        {/* Gold collar ring near tip */}
        <rect x="208" y="6" width="3" height="14" fill={`url(#ferrule_${pencil.id})`} />

        {/* Sharpened cedar wood cone with scalloped lacquer edge */}
        <polygon points="211,6 244,13 211,20" fill={`url(#woodCone_${pencil.id})`} />
        <path
          d="M 211 6 Q 214 8 211 10.4 Q 214.5 13 211 15.6 Q 214 18 211 20"
          fill={midFacet}
        />

        {/* Sharpened graphite lead tip */}
        <polygon points="233,10.7 246,13 233,15.3" fill="#2a2b2d" />
        <polygon points="233,10.7 246,13 234,12.5" fill="#4f5256" />
      </svg>

      {speech && (
        <div
          style={{ transform: `rotate(${-pencil.angle}deg)` }}
          className="pointer-events-none absolute -top-9 left-1/2 origin-center"
        >
          <div className="animate-speech-pop relative whitespace-nowrap rounded-[4px] border-[1.5px] border-[#26231f] bg-[#fffdf8] px-2.5 py-1 text-[12px] font-bold text-[#1c1a17] shadow-md">
            {speech}
            <span
              aria-hidden="true"
              className="absolute left-1/2 -bottom-[6px] h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-r-[1.5px] border-b-[1.5px] border-[#26231f] bg-[#fffdf8]"
            />
          </div>
        </div>
      )}
    </div>
  );
};
