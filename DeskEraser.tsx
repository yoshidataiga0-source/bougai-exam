import React from 'react';
import { EraserEntity } from '../types/game';

interface DeskEraserProps {
  eraser: EraserEntity;
  speech?: string | null;
  onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  onClick: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export const DeskEraser: React.FC<DeskEraserProps> = ({ eraser, speech, onPointerDown, onClick }) => {
  const scale = eraser.isDragging ? 1.09 : 1;
  const liftY = eraser.isDragging ? -8 : 0;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="消しゴム（ドラッグで鉛筆の落書きを消したり退かせたりできる）"
      onPointerDown={onPointerDown}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick(e as unknown as React.MouseEvent<HTMLDivElement>);
        }
      }}
      style={{
        transform: `translate3d(${eraser.x}px, ${eraser.y + liftY}px, 0) translate(-50%, -50%) rotate(${eraser.angle}deg) scale(${scale})`,
        touchAction: 'none',
        zIndex: eraser.isDragging ? 57 : eraser.isActive ? 38 : 26,
      }}
      className={`absolute left-1/2 top-1/2 select-none cursor-grab active:cursor-grabbing will-change-transform ${
        eraser.isDragging
          ? 'stationery-shadow-held'
          : eraser.isActive
          ? 'stationery-shadow-lg'
          : 'stationery-shadow-sm'
      }`}
    >
      <svg
        width="74"
        height="40"
        viewBox="0 0 74 40"
        className="overflow-visible pointer-events-none"
      >
        <defs>
          <linearGradient id="eraserRubber" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fafaf6" />
            <stop offset="78%" stopColor="#e8e5dc" />
            <stop offset="100%" stopColor="#cbc7be" />
          </linearGradient>
          <linearGradient id="sleeveBlue" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1e4b85" />
            <stop offset="50%" stopColor="#193e6e" />
            <stop offset="100%" stopColor="#112b4e" />
          </linearGradient>
        </defs>

        {/* Bottom 3D thickness edge */}
        <rect x="3" y="10" width="68" height="27" rx="4" fill="#c7c3b9" />

        {/* Main soft white plastic eraser block */}
        <rect x="2" y="4" width="69" height="29" rx="3.5" fill="url(#eraserRubber)" stroke="#b8b4aa" strokeWidth="0.6" />

        {/* Subtle graphite smudge marks on worn front edge */}
        <ellipse cx="64" cy="14" rx="4.5" ry="7" fill="rgba(68, 70, 74, 0.24)" />
        <ellipse cx="66" cy="24" rx="3.5" ry="4.5" fill="rgba(55, 57, 60, 0.16)" />

        {/* Classic Japanese tri-stripe paper sleeve */}
        <rect x="2" y="3.5" width="48" height="30" rx="1" fill="#f7f7f5" stroke="#c5c5c0" strokeWidth="0.5" />
        <rect x="2" y="3.5" width="48" height="9.5" fill="url(#sleeveBlue)" />
        <rect x="2" y="24" width="48" height="9.5" fill="#18181b" />

        {/* Sleeve center lettering */}
        <text
          x="26"
          y="20.8"
          textAnchor="middle"
          fontSize="7.8"
          fontWeight="700"
          letterSpacing="1.2"
          fill="#1b1f26"
        >
          字消
        </text>

        {/* Sleeve cut notch shadow */}
        <line x1="50" y1="3.5" x2="50" y2="33.5" stroke="rgba(0,0,0,0.22)" strokeWidth="1" />
        {/* Bevel line */}
        <line x1="5" y1="5.5" x2="68" y2="5.5" stroke="rgba(255,255,255,0.55)" strokeWidth="0.8" />
      </svg>

      {speech && (
        <div
          style={{ transform: `rotate(${-eraser.angle}deg)` }}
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
