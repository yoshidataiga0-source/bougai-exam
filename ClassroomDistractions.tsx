import React from 'react';
import {
  CheaterEntity,
  FlyingPenEntity,
  LooseHandoutEntity,
  PatrolShadowEntity,
  TeacherChatBubble,
} from '../types/game';

import { Language } from '../i18n/translations';

interface ClassroomDistractionsProps {
  lang?: Language;
  cheater: CheaterEntity | null;
  flyingPen: FlyingPenEntity | null;
  teacherBubbles: TeacherChatBubble[];
  handout: LooseHandoutEntity | null;
  patrol: PatrolShadowEntity;
  onBonkCheater: () => void;
  onFlickFlyingPen: () => void;
  onDismissTeacherBubble: (id: number) => void;
  onHandoutPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  onNudgePatrol: () => void;
}

export const ClassroomDistractions: React.FC<ClassroomDistractionsProps> = ({
  lang = 'ja',
  cheater,
  flyingPen,
  teacherBubbles,
  handout,
  patrol,
  onBonkCheater,
  onFlickFlyingPen,
  onDismissTeacherBubble,
  onHandoutPointerDown,
  onNudgePatrol,
}) => {
  return (
    <>
      {/* 1. Patrolling supervising teacher silhouette shadow */}
      {patrol.active && (
        <div
          onClick={onNudgePatrol}
          style={{
            left: `${patrol.xPct}%`,
            transform: 'translateX(-50%)',
          }}
          className="absolute inset-y-0 w-[260px] sm:w-[320px] z-35 pointer-events-auto cursor-pointer transition-[opacity] duration-300"
          title="クリックして見回りの圧をそらす"
        >
          <div
            className="w-full h-full pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse 68% 82% at 50% 42%, rgba(16, 11, 7, 0.56) 0%, rgba(18, 12, 8, 0.34) 48%, rgba(20, 14, 9, 0.0) 78%)',
              filter: 'blur(3px)',
            }}
          />
          {patrol.note && (
            <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[2px] bg-[#1c1713]/82 border border-[#f5efe2]/20 px-2.5 py-1 text-[11px] text-[#f3ece0] shadow-md">
              {patrol.note}
            </div>
          )}
        </div>
      )}

      {/* 2. Loose school newsletter handout fluttering across the exam sheet */}
      {handout && (
        <div
          onPointerDown={onHandoutPointerDown}
          style={{
            transform: `translate3d(${handout.x}px, ${handout.y}px, 0) rotate(${handout.angle}deg)`,
            touchAction: 'none',
          }}
          className={`absolute left-1/2 top-1/2 -ml-[135px] -mt-[86px] w-[270px] z-42 cursor-grab active:cursor-grabbing select-none ${
            handout.isDragging ? 'stationery-shadow-held scale-[1.03]' : 'stationery-shadow-lg animate-handout-flutter'
          }`}
          title="クリックかドラッグで払い除ける"
        >
          <div className="relative rounded-[2px] border border-[#6e6456] bg-[#f4eedf] px-4 py-3 text-[#2a251e] shadow-inner">
            {/* Soft horizontal fold crease */}
            <div className="pointer-events-none absolute inset-x-0 top-1/2 h-[1px] bg-[#8f8472]/35 shadow-[0_1px_0_rgba(255,255,255,0.6)]" />
            <div className="flex items-baseline justify-between border-b border-[#3a3329] pb-1 mb-2">
              <span className="font-exam-serif text-base font-bold tracking-[0.06em]">
                {handout.title}
              </span>
              <span className="text-[10px] text-[#635a4d]">{handout.subtitle}</span>
            </div>
            <p className="text-[12px] leading-[1.6] text-[#322d26] font-medium">
              {handout.body}
            </p>
            <div className="mt-2.5 flex items-center justify-between text-[10px] text-[#6b6254]">
              <span>{lang === 'en' ? 'Year X Handout' : '令和X年度 配布物'}</span>
              <span>{lang === 'en' ? 'Drag/click to toss' : '押す・掴むで退かす'}</span>
            </div>
          </div>
        </div>
      )}

      {/* 3. Neighbor's wildly spinning mechanical pen launched from the next desk */}
      {flyingPen && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            onFlickFlyingPen();
          }}
          style={{
            transform: `translate3d(${flyingPen.x}px, ${flyingPen.y}px, 0) rotate(${flyingPen.angle}deg)`,
          }}
          className={`absolute left-1/2 top-1/2 -ml-[128px] -mt-[20px] z-44 cursor-pointer select-none will-change-transform ${
            flyingPen.phase === 'flying' ? 'stationery-shadow-held' : 'stationery-shadow-lg'
          }`}
          title="クリックで隣の席へ投げ返す"
        >
          {/* Spin motion streak while flying */}
          {flyingPen.phase === 'flying' && (
            <div
              className="pointer-events-none absolute inset-0 -inset-x-6 rounded-full opacity-35"
              style={{
                background: 'radial-gradient(ellipse at center, rgba(255,255,255,0.75) 0%, transparent 72%)',
              }}
            />
          )}

          {/* Detailed layered SVG Japanese mechanical pen (Dr. Grip / Kurutoga feel) */}
          <svg width="256" height="40" viewBox="0 0 256 40" fill="none">
            {/* Clicker knock button */}
            <rect x="6" y="15" width="16" height="10" rx="2" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
            {/* Upper metallic clip */}
            <path d="M26 11 H86 C90 11 92 13 92 15 V17 H30 Z" fill="#e2e8f0" stroke="#475569" strokeWidth="0.9" />
            {/* Main barrel */}
            <rect
              x="22"
              y="12"
              width="148"
              height="16"
              rx="4"
              fill={
                flyingPen.color === 'blue'
                  ? 'url(#penBlue)'
                  : flyingPen.color === 'red'
                  ? 'url(#penRed)'
                  : 'url(#penSilver)'
              }
            />
            {/* Decorative ring */}
            <rect x="166" y="11" width="6" height="18" rx="1" fill="#e2e8f0" />
            {/* Translucent soft rubber grip */}
            <rect x="172" y="12.5" width="44" height="15" rx="3" fill="rgba(226,232,240,0.78)" stroke="#94a3b8" strokeWidth="0.8" />
            <line x1="184" y1="13" x2="184" y2="27" stroke="#94a3b8" strokeWidth="0.8" strokeOpacity="0.6" />
            <line x1="196" y1="13" x2="196" y2="27" stroke="#94a3b8" strokeWidth="0.8" strokeOpacity="0.6" />
            <line x1="208" y1="13" x2="208" y2="27" stroke="#94a3b8" strokeWidth="0.8" strokeOpacity="0.6" />
            {/* Metal cone tip */}
            <polygon points="216,13 246,19 246,21 216,27" fill="url(#penTip)" />
            {/* Thin lead needle */}
            <line x1="246" y1="20" x2="253" y2="20" stroke="#1e293b" strokeWidth="1.4" />
            <defs>
              <linearGradient id="penBlue" x1="0" y1="12" x2="0" y2="28" gradientUnits="userSpaceOnUse">
                <stop stopColor="#60a5fa" />
                <stop offset="0.35" stopColor="#2563eb" />
                <stop offset="0.85" stopColor="#1e3a8a" />
                <stop offset="1" stopColor="#172554" />
              </linearGradient>
              <linearGradient id="penRed" x1="0" y1="12" x2="0" y2="28" gradientUnits="userSpaceOnUse">
                <stop stopColor="#f87171" />
                <stop offset="0.35" stopColor="#dc2626" />
                <stop offset="0.85" stopColor="#991b1b" />
                <stop offset="1" stopColor="#450a0a" />
              </linearGradient>
              <linearGradient id="penSilver" x1="0" y1="12" x2="0" y2="28" gradientUnits="userSpaceOnUse">
                <stop stopColor="#f8fafc" />
                <stop offset="0.4" stopColor="#cbd5e1" />
                <stop offset="0.85" stopColor="#64748b" />
                <stop offset="1" stopColor="#334155" />
              </linearGradient>
              <linearGradient id="penTip" x1="0" y1="13" x2="0" y2="27" gradientUnits="userSpaceOnUse">
                <stop stopColor="#f1f5f9" />
                <stop offset="0.45" stopColor="#cbd5e1" />
                <stop offset="1" stopColor="#475569" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      )}

      {/* Neighbor's embarrassed apology bubble on the side */}
      {flyingPen?.speech && (
        <div
          className={`pointer-events-none absolute top-[58%] z-45 ${
            flyingPen.speechSide === 'left' ? 'left-5 sm:left-10' : 'right-5 sm:right-10'
          }`}
        >
          <div className="animate-speech-pop relative whitespace-nowrap rounded-[4px] border-[1.5px] border-[#1e3a8a] bg-[#f8fbff] px-3 py-1.5 text-[12px] font-bold text-[#1e293b] shadow-md">
            <span className="mr-1.5 text-[10px] font-normal text-[#475569]">
              {lang === 'en' ? 'Neighbor:' : '隣の席:'}
            </span>
            {flyingPen.speech}
          </div>
        </div>
      )}

      {/* 4. Classmate aggressively peeking in from the side to cheat off your paper! */}
      {cheater && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            onBonkCheater();
          }}
          style={{
            top: `${cheater.yPct}%`,
            transform: `translateY(-50%) translateX(${
              cheater.phase === 'retreating'
                ? cheater.side === 'left'
                  ? '-115%'
                  : '115%'
                : cheater.side === 'left'
                ? '0%'
                : '0%'
            })`,
          }}
          className={`absolute z-46 cursor-pointer select-none transition-transform duration-300 ease-out ${
            cheater.side === 'left' ? 'left-[max(2%,calc(50%-370px))]' : 'right-[max(2%,calc(50%-370px))]'
          }`}
          title="クリックして顔を押し返す！"
        >
          {/* Floating whisper speech bubble */}
          <div
            className={`pointer-events-none absolute -top-9 z-50 ${
              cheater.side === 'left' ? 'left-20' : 'right-20'
            }`}
          >
            <div className="animate-speech-pop relative whitespace-nowrap rounded-[4px] border-[1.5px] border-[#26231f] bg-[#fffdf8] px-3 py-1.5 text-[12px] font-bold text-[#1f1c18] shadow-lg">
              {cheater.speech}
              <span
                aria-hidden="true"
                className={`absolute -bottom-[6px] h-2.5 w-2.5 rotate-45 border-r-[1.5px] border-b-[1.5px] border-[#26231f] bg-[#fffdf8] ${
                  cheater.side === 'left' ? 'left-5' : 'right-5'
                }`}
              />
            </div>
          </div>

          {/* Large realistic illustrated top-down/oblique student head leaning right over the sheet */}
          <div
            className={`relative ${cheater.shakeTimer > 0 ? 'animate-head-bonk' : ''}`}
            style={{
              transform: cheater.side === 'right' ? 'scaleX(-1)' : undefined,
              filter: 'drop-shadow(10px 14px 18px rgba(15, 10, 5, 0.55))',
            }}
          >
            <svg width="265" height="210" viewBox="0 0 265 210" fill="none">
              {/* School blazer shoulder reaching in from edge */}
              <path
                d="M -20 40 C 30 34, 72 62, 86 105 C 72 152, 34 176, -20 176 Z"
                fill="#1e2433"
              />
              {/* Crisp white shirt collar peeking out */}
              <path d="M 52 72 L 88 94 L 74 118 L 42 98 Z" fill="#f3f1eb" />
              <path d="M 58 138 L 90 116 L 76 102 L 46 122 Z" fill="#e5e1d6" />
              {/* Neck */}
              <path d="M 62 78 C 88 80, 108 86, 114 105 C 108 124, 88 132, 62 132 Z" fill="#eac09e" />
              {/* Ear */}
              <ellipse cx="110" cy="70" rx="14" ry="18" transform="rotate(-18 110 70)" fill="#e7b994" stroke="#c8946e" strokeWidth="1.5" />
              <path d="M 106 62 C 112 65, 112 75, 107 79" stroke="#c8946e" strokeWidth="2" strokeLinecap="round" />

              {/* Head shape leaning eagerly forward toward the exam paper */}
              <ellipse cx="152" cy="106" rx="76" ry="66" fill="url(#skinGrad)" stroke="#b8845f" strokeWidth="1.2" />

              {/* Cheek blush / tension shadow */}
              <ellipse cx="195" cy="126" rx="14" ry="8" fill="#d98b73" opacity="0.3" />

              {/* Expressive peeking eyes staring intently sideways at the answers */}
              <g transform="translate(178, 86)">
                <ellipse cx="0" cy="0" rx="15" ry="11" fill="#ffffff" stroke="#2d2621" strokeWidth="2" />
                <circle cx="6" cy="2" r="5.5" fill="#1c1917" />
                <circle cx="4.5" cy="0.2" r="1.8" fill="#ffffff" />
                <path d="M -16 -14 Q 0 -19 16 -10" stroke="#1e1b18" strokeWidth="4.2" strokeLinecap="round" />
              </g>
              <g transform="translate(178, 128)">
                <ellipse cx="0" cy="0" rx="15" ry="11" fill="#ffffff" stroke="#2d2621" strokeWidth="2" />
                <circle cx="6" cy="1" r="5.5" fill="#1c1917" />
                <circle cx="4.5" cy="-0.8" r="1.8" fill="#ffffff" />
                <path d="M -15 -14 Q 1 -18 16 -11" stroke="#1e1b18" strokeWidth="4.2" strokeLinecap="round" />
              </g>

              {/* Optional student glasses */}
              {cheater.hasGlasses && (
                <g stroke="#292524" strokeWidth="2.8" fill="none">
                  <rect x="160" y="72" width="36" height="27" rx="5" />
                  <rect x="160" y="114" width="36" height="27" rx="5" />
                  <line x1="178" y1="99" x2="178" y2="114" />
                  <line x1="160" y1="84" x2="114" y2="70" />
                </g>
              )}

              {/* Subtle nose shadow & mischievous grin / squinted mouth */}
              <path d="M 205 102 C 214 106, 214 114, 205 117" stroke="#c38e68" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              <path d="M 204 139 Q 196 146 186 142" stroke="#7c4f38" strokeWidth="2.4" strokeLinecap="round" fill="none" />

              {/* Nervous sweat drop */}
              <path
                d="M 146 58 C 142 66, 140 72, 146 75 C 152 72, 150 66, 146 58 Z"
                fill="#dbeafe"
                stroke="#3b82f6"
                strokeWidth="1.2"
              />

              {/* Layered realistic dark Japanese school hair covering the back/top of head */}
              <path
                d="M 76 112 C 74 58, 124 28, 178 40 C 194 44, 204 54, 206 64 C 190 54, 170 54, 156 62 C 166 72, 162 84, 148 80 C 146 96, 146 120, 150 138 C 164 132, 168 144, 156 154 C 174 156, 192 156, 204 148 C 196 164, 176 176, 148 175 C 102 174, 77 148, 76 112 Z"
                fill="url(#hairGrad)"
              />
              {/* Soft hair highlight sheen */}
              <path
                d="M 102 68 C 122 50, 154 44, 178 52"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="7"
                strokeLinecap="round"
                fill="none"
              />
              <defs>
                <radialGradient id="skinGrad" cx="68%" cy="48%" r="60%">
                  <stop stopColor="#f6d5b8" />
                  <stop offset="0.7" stopColor="#ebc09c" />
                  <stop offset="1" stopColor="#d8a27c" />
                </radialGradient>
                <linearGradient id="hairGrad" x1="76" y1="36" x2="196" y2="164" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#2c2a29" />
                  <stop offset="0.45" stopColor="#1b1918" />
                  <stop offset="1" stopColor="#111010" />
                </linearGradient>
              </defs>
            </svg>
          </div>
        </div>
      )}

      {/* 5. Teachers chatting right beside your desk — HUGE overlapping speech bubbles blocking the text! */}
      {teacherBubbles.map((b) =>
        b.dismissed ? (
          b.dismissText ? (
            <div
              key={b.id}
              style={{ left: `${b.xPct}%`, top: `${b.yPct}%` }}
              className="pointer-events-none absolute z-48 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-[4px] bg-[#1e1a16]/78 px-2.5 py-1 text-[11px] text-[#f7f2e8] opacity-85"
            >
              {b.speakerLabel}: {b.dismissText}
            </div>
          ) : null
        ) : (
          <button
            key={b.id}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDismissTeacherBubble(b.id);
            }}
            style={{ left: `${b.xPct}%`, top: `${b.yPct}%` }}
            className="animate-bubble-slam absolute z-48 -translate-x-1/2 -translate-y-1/2 w-[min(78vw,340px)] cursor-pointer text-left rounded-[16px] border-[2.5px] border-[#1c1a17] bg-[#fffef9] px-5 py-4 shadow-[0_14px_30px_rgba(18,12,6,0.38)] hover:bg-[#f7f3e8] transition-colors"
            title="クリックして会話の吹き出しを払う"
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11px] font-bold tracking-[0.08em] text-[#7c2d12]">
                {lang === 'en' ? `${b.speakerLabel} Chat` : `${b.speakerLabel}の談笑`}
              </span>
              <span className="text-[10px] text-[#6b6254]">
                {lang === 'en' ? 'Click to shush' : 'クリックで静かにさせる'}
              </span>
            </div>
            <p className="font-exam-serif text-[17px] sm:text-[19px] font-bold leading-[1.45] text-[#171513]">
              {lang === 'en' ? `“${b.text}”` : `「${b.text}」`}
            </p>
            {/* Manga speech bubble tail */}
            <span
              aria-hidden="true"
              className={`absolute -bottom-[10px] h-4 w-4 rotate-45 border-r-[2.5px] border-b-[2.5px] border-[#1c1a17] bg-[#fffef9] ${
                b.side === 'left' ? 'left-10' : 'right-10'
              }`}
            />
          </button>
        )
      )}
    </>
  );
};
