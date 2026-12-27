import React from 'react';
import { ClockEntity } from '../types/game';

interface DeskClockProps {
  clock: ClockEntity;
  remainingSec: number;
  totalSec: number;
  hopHeight: number; // 0..1 when bouncing across desk
  speech?: string | null;
  onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  onDoubleClick: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export const DeskClock: React.FC<DeskClockProps> = ({
  clock,
  remainingSec,
  totalSec,
  hopHeight,
  speech,
  onPointerDown,
  onDoubleClick,
}) => {
  // Real analog hands linked to remaining exam time + continuous sweep second hand
  const elapsed = Math.max(0, totalSec - remainingSec);
  const secondsAngle = (remainingSec % 60) * 6;
  const minutesAngle = ((remainingSec / 60) % 60) * 6;
  const hourAngle = 295 + (elapsed / Math.max(1, totalSec)) * 30; // ~9:50 -> 10:20 exam vibe
  const isLowTime = remainingSec <= 20;

  const formattedRemaining = `${String(Math.floor(remainingSec / 60)).padStart(2, '0')}:${String(
    Math.floor(remainingSec % 60)
  ).padStart(2, '0')}`;

  const scale = clock.isDragging ? 1.09 : 1 + hopHeight * 0.11;
  const liftY = -hopHeight * 14 - (clock.isDragging ? 8 : 0);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="目覚まし時計（クリックまたはドラッグで退かす）"
      onPointerDown={onPointerDown}
      onDoubleClick={onDoubleClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onDoubleClick(e as unknown as React.MouseEvent<HTMLDivElement>);
        }
      }}
      style={{
        transform: `translate3d(${clock.x}px, ${clock.y + liftY}px, 0) translate(-50%, -50%) rotate(${clock.angle}deg) scale(${scale})`,
        touchAction: 'none',
        zIndex: clock.isDragging ? 55 : clock.isActive || clock.isRinging ? 40 : 28,
      }}
      className={`absolute left-1/2 top-1/2 select-none cursor-grab active:cursor-grabbing will-change-transform transition-[filter] duration-150 ${
        clock.isDragging
          ? 'stationery-shadow-held'
          : hopHeight > 0.15
          ? 'stationery-shadow-lg'
          : 'stationery-shadow-sm'
      }`}
    >
      {/* Subtle acoustic vibration rings when alarm rings */}
      {clock.isRinging && (
        <div className="pointer-events-none absolute -inset-5 flex items-center justify-center">
          <div className="w-full h-full rounded-full border-2 border-red-600/45 animate-ping" />
        </div>
      )}

      <div className={clock.isRinging ? 'animate-bell-rattle' : ''}>
        <svg
          width="116"
          height="126"
          viewBox="0 0 116 126"
          className="overflow-visible pointer-events-none"
        >
          <defs>
            <linearGradient id="metalRim" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#d8d4cb" />
              <stop offset="28%" stopColor="#8f8b82" />
              <stop offset="55%" stopColor="#eae6dd" />
              <stop offset="85%" stopColor="#6c6860" />
              <stop offset="100%" stopColor="#a8a39a" />
            </linearGradient>
            <radialGradient id="bellLeft" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#f3ede1" />
              <stop offset="45%" stopColor="#b9b2a4" />
              <stop offset="100%" stopColor="#6b655c" />
            </radialGradient>
            <radialGradient id="clockDial" cx="38%" cy="32%" r="70%">
              <stop offset="0%" stopColor="#fefdf8" />
              <stop offset="72%" stopColor="#f2ede1" />
              <stop offset="100%" stopColor="#dfd8c7" />
            </radialGradient>
            <linearGradient id="glassGlare" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.52)" />
              <stop offset="42%" stopColor="rgba(255,255,255,0.08)" />
              <stop offset="52%" stopColor="rgba(255,255,255,0)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.14)" />
            </linearGradient>
          </defs>

          {/* Top brass/steel handle hoop */}
          <path
            d="M 41 26 A 19 19 0 0 1 75 26"
            fill="none"
            stroke="url(#metalRim)"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Twin bells */}
          <g transform="rotate(-24 27 25)">
            <rect x="24" y="23" width="6" height="12" rx="1.5" fill="#777268" />
            <path d="M 10 26 C 10 9, 44 9, 44 26 Z" fill="url(#bellLeft)" stroke="#5b554c" strokeWidth="1" />
            <ellipse cx="27" cy="26" rx="17" ry="3.2" fill="#8b8479" />
          </g>
          <g transform="rotate(24 89 25)">
            <rect x="86" y="23" width="6" height="12" rx="1.5" fill="#777268" />
            <path d="M 72 26 C 72 9, 106 9, 106 26 Z" fill="url(#bellLeft)" stroke="#5b554c" strokeWidth="1" />
            <ellipse cx="89" cy="26" rx="17" ry="3.2" fill="#8b8479" />
          </g>

          {/* Center hammer & top hush button */}
          <rect x="55" y="13" width="6" height="15" rx="2" fill="#7f796f" />
          <circle
            cx="58"
            cy="12"
            r="5.5"
            fill={clock.isRinging ? '#b91c1c' : '#c8c2b6'}
            stroke="#4e4942"
            strokeWidth="1"
          />

          {/* Bottom small metal feet */}
          <path d="M 27 109 L 19 122" stroke="#6c675e" strokeWidth="6" strokeLinecap="round" />
          <path d="M 89 109 L 97 122" stroke="#6c675e" strokeWidth="6" strokeLinecap="round" />

          {/* Outer vintage brushed case */}
          <circle cx="58" cy="68" r="46" fill="url(#metalRim)" stroke="#4c4841" strokeWidth="1.4" />
          {/* Inner cream bezel step */}
          <circle cx="58" cy="68" r="41" fill="#2c332d" />
          {/* Dial face */}
          <circle cx="58" cy="68" r="38.5" fill="url(#clockDial)" stroke="#b8b09e" strokeWidth="0.7" />

          {/* Subtle danger arc when low time */}
          {isLowTime && (
            <circle
              cx="58"
              cy="68"
              r="34"
              fill="none"
              stroke="rgba(185, 28, 28, 0.25)"
              strokeWidth="4"
            />
          )}

          {/* Tick marks (60 minutes) */}
          {Array.from({ length: 60 }).map((_, idx) => {
            const isHour = idx % 5 === 0;
            const a = (idx * 6 - 90) * (Math.PI / 180);
            const rOuter = 36.2;
            const rInner = isHour ? 31.2 : 34.2;
            return (
              <line
                key={idx}
                x1={58 + Math.cos(a) * rInner}
                y1={68 + Math.sin(a) * rInner}
                x2={58 + Math.cos(a) * rOuter}
                y2={68 + Math.sin(a) * rOuter}
                stroke={isHour ? '#1f1d19' : '#7b7466'}
                strokeWidth={isHour ? 1.8 : 0.7}
                strokeLinecap="round"
              />
            );
          })}

          {/* Crisp classic numerals 12, 3, 6, 9 */}
          <text x="58" y="47" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1e1c18" className="font-exam-serif">
            12
          </text>
          <text x="82.5" y="71.2" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1e1c18" className="font-exam-serif">
            3
          </text>
          <text x="58" y="96.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1e1c18" className="font-exam-serif">
            6
          </text>
          <text x="33.5" y="71.2" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1e1c18" className="font-exam-serif">
            9
          </text>

          {/* Small recessed LCD readout for crisp exact remaining exam time */}
          <rect
            x="40"
            y="77"
            width="36"
            height="12"
            rx="1.8"
            fill={isLowTime || clock.isRinging ? '#3b1515' : '#cdd4c2'}
            stroke="#8a8e7f"
            strokeWidth="0.7"
          />
          <text
            x="58"
            y="85.8"
            textAnchor="middle"
            fontSize="8.2"
            fontWeight="700"
            fill={isLowTime || clock.isRinging ? '#ff9f9f' : '#1b2419'}
            className="font-mono-tabular"
          >
            {formattedRemaining}
          </text>

          {/* Hour hand */}
          <g transform={`rotate(${hourAngle} 58 68)`}>
            <line x1="58" y1="73" x2="58" y2="50" stroke="#1b1a17" strokeWidth="3.2" strokeLinecap="round" />
          </g>
          {/* Minute hand */}
          <g transform={`rotate(${minutesAngle} 58 68)`}>
            <line x1="58" y1="74" x2="58" y2="41" stroke="#22201c" strokeWidth="2.1" strokeLinecap="round" />
          </g>
          {/* Red sweep second hand */}
          <g transform={`rotate(${secondsAngle} 58 68)`}>
            <line x1="58" y1="77" x2="58" y2="36" stroke="#b91c1c" strokeWidth="1.2" strokeLinecap="round" />
            <circle cx="58" cy="73" r="1.8" fill="#b91c1c" />
          </g>

          {/* Brass center cap */}
          <circle cx="58" cy="68" r="3.4" fill="#b89858" stroke="#534222" strokeWidth="0.8" />

          {/* Curved crystal glass glare */}
          <circle cx="58" cy="68" r="38" fill="url(#glassGlare)" />
        </svg>

        {/* Quiet tactile action hint only when ringing */}
        {clock.isRinging && (
          <div className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-[#7f1d1d]/95 px-2 py-0.5 text-[11px] font-medium text-[#fef2f2] shadow">
            叩いて止める
          </div>
        )}
      </div>

      {/* Funny talking speech bubble (counter-rotated so text is always upright) */}
      {speech && (
        <div
          style={{ transform: `rotate(${-clock.angle}deg)` }}
          className="pointer-events-none absolute -top-11 left-1/2 origin-center"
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
