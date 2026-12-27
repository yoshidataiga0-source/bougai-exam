import React from 'react';
import { ExtraDistractionItem } from '../types/game';
import { Language } from '../i18n/translations';

interface ExtraDistractionsProps {
  lang?: Language;
  items: ExtraDistractionItem[];
  phase: number;
  onDismiss: (id: number) => void;
}

export const ExtraDistractions: React.FC<ExtraDistractionsProps> = ({
  lang = 'ja',
  items,
  phase,
  onDismiss,
}) => {
  const en = lang === 'en';
  if (items.length === 0) return null;

  return (
    <>
      {items.map((item) => {
        switch (item.kind) {
          case 'alien_abduct_lang':
            return (
              <div
                key={item.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(item.id);
                }}
                style={{ left: '50%', top: '14%' }}
                className="absolute -translate-x-1/2 z-49 cursor-pointer select-none flex flex-col items-center group"
                title="クリックして宇宙人を追い返す"
              >
                {/* Translucent saucer abduction beam washing down onto prompt */}
                <div
                  className="pointer-events-none absolute top-[62px] left-1/2 -translate-x-1/2 w-[380px] h-[250px] opacity-35"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(134, 239, 172, 0.72) 0%, rgba(167, 243, 208, 0.25) 65%, rgba(167, 243, 208, 0) 100%)',
                    clipPath: 'polygon(36% 0%, 64% 0%, 100% 100%, 0% 100%)',
                  }}
                />
                {/* Speech bubble */}
                <div className="mb-1 whitespace-nowrap rounded-[4px] border-[1.5px] border-[#14532d] bg-[#f0fdf4] px-3 py-1 text-[12px] font-bold text-[#14532d] shadow-md">
                  {item.text}
                </div>
                {/* Retro saucer + little green alien peeking out */}
                <svg
                  width="150"
                  height="74"
                  viewBox="0 0 150 74"
                  className="stationery-shadow-lg transition-transform group-hover:scale-105"
                  style={{ transform: `translateY(${Math.sin(phase * 4.5) * 4}px)` }}
                >
                  {/* Glass dome */}
                  <path d="M46 38 C46 14, 104 14, 104 38 Z" fill="rgba(187,247,208,0.68)" stroke="#14532d" strokeWidth="1.8" />
                  {/* Little alien head */}
                  <ellipse cx="75" cy="27" rx="12" ry="13" fill="#4ade80" stroke="#166534" strokeWidth="1.5" />
                  <ellipse cx="70" cy="27" rx="3.4" ry="4.8" transform="rotate(-14 70 27)" fill="#052e16" />
                  <ellipse cx="80" cy="27" rx="3.4" ry="4.8" transform="rotate(14 80 27)" fill="#052e16" />
                  <circle cx="69" cy="25.5" r="1.1" fill="#ecfdf5" />
                  <circle cx="79" cy="25.5" r="1.1" fill="#ecfdf5" />
                  {/* Metal saucer body */}
                  <ellipse cx="75" cy="43" rx="64" ry="16" fill="url(#ufoMetal)" stroke="#334155" strokeWidth="1.6" />
                  <ellipse cx="75" cy="46" rx="32" ry="7" fill="#475569" opacity="0.55" />
                  {/* Colored lights */}
                  <circle cx="34" cy="43" r="4" fill="#fde047" />
                  <circle cx="58" cy="47" r="4" fill="#86efac" />
                  <circle cx="92" cy="47" r="4" fill="#86efac" />
                  <circle cx="116" cy="43" r="4" fill="#fde047" />
                  <defs>
                    <linearGradient id="ufoMetal" x1="0" y1="27" x2="0" y2="59" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#e2e8f0" />
                      <stop offset="0.5" stopColor="#94a3b8" />
                      <stop offset="1" stopColor="#475569" />
                    </linearGradient>
                  </defs>
                </svg>
                <span className="mt-0.5 text-[10px] font-bold text-[#ecfdf5] bg-[#14532d]/85 px-2 py-0.5 rounded-[2px]">
                  {en ? 'Click to restore text' : 'クリックで日本語に戻す'}
                </span>
              </div>
            );

          case 'fly_buzz': {
            const fx = item.xPct + Math.sin(phase * 4.8 + item.id) * 16;
            const fy = item.yPct + Math.cos(phase * 6.4 + item.id) * 11;
            const fRot = Math.cos(phase * 4.8 + item.id) * 28;
            return (
              <button
                key={item.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(item.id);
                }}
                style={{ left: `${fx}%`, top: `${fy}%`, transform: `translate(-50%,-50%) rotate(${fRot}deg)` }}
                className="absolute z-48 p-3 cursor-crosshair select-none"
                title="クリックしてハエを叩く"
              >
                <svg width="34" height="30" viewBox="0 0 34 30" className="drop-shadow-[2px_4px_2px_rgba(0,0,0,0.45)]">
                  {/* Rapidly fluttering translucent wings */}
                  <ellipse
                    cx="11"
                    cy="11"
                    rx="9"
                    ry="4.5"
                    transform={`rotate(${-26 + Math.sin(phase * 45) * 18} 11 11)`}
                    fill="rgba(226,232,240,0.78)"
                    stroke="#64748b"
                    strokeWidth="0.9"
                  />
                  <ellipse
                    cx="23"
                    cy="11"
                    rx="9"
                    ry="4.5"
                    transform={`rotate(${26 - Math.sin(phase * 45) * 18} 23 11)`}
                    fill="rgba(226,232,240,0.78)"
                    stroke="#64748b"
                    strokeWidth="0.9"
                  />
                  {/* Body */}
                  <ellipse cx="17" cy="17" rx="5.5" ry="7.5" fill="#18181b" />
                  <circle cx="17" cy="9" r="3.6" fill="#27272a" />
                  <circle cx="15.3" cy="8.2" r="1.4" fill="#b91c1c" />
                  <circle cx="18.7" cy="8.2" r="1.4" fill="#b91c1c" />
                </svg>
              </button>
            );
          }

          case 'spilled_ink':
            return (
              <div
                key={item.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(item.id);
                }}
                style={{ left: `${item.xPct}%`, top: `${item.yPct}%`, transform: 'translate(-50%,-50%)' }}
                className="absolute z-42 cursor-pointer select-none group"
                title="クリックしてインクを拭き取る"
              >
                <svg width="240" height="190" viewBox="0 0 240 190" className="opacity-92">
                  <path
                    d="M52 88 C30 52, 76 18, 120 34 C162 12, 218 46, 200 94 C224 132, 178 176, 128 164 C78 182, 22 146, 46 108 Z"
                    fill="#141824"
                  />
                  <circle cx="38" cy="150" r="10" fill="#141824" />
                  <circle cx="204" cy="36" r="12" fill="#141824" />
                  <circle cx="218" cy="158" r="7" fill="#141824" />
                  <ellipse cx="98" cy="70" rx="22" ry="9" fill="rgba(255,255,255,0.12)" transform="rotate(-18 98 70)" />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-[#e2e8f0]/80 group-hover:text-white">
                  {en ? 'Click to wipe' : 'クリックで拭く'}
                </span>
              </div>
            );

          case 'paper_plane':
            return (
              <div
                key={item.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(item.id);
                }}
                style={{
                  left: `${item.xPct}%`,
                  top: `${item.yPct}%`,
                  transform: `translate(-50%,-50%) rotate(${item.angle}deg)`,
                }}
                className="absolute z-44 cursor-pointer select-none animate-handout-flutter stationery-shadow-lg"
                title="クリックで紙飛行機を飛ばし返す"
              >
                <svg width="210" height="120" viewBox="0 0 210 120">
                  <polygon points="10,70 198,16 122,102" fill="#f8f6f0" stroke="#475569" strokeWidth="1.4" />
                  <polygon points="198,16 106,68 122,102" fill="#e2ddd1" stroke="#475569" strokeWidth="1.2" />
                  <polygon points="106,68 198,16 82,58" fill="#efeae0" stroke="#64748b" strokeWidth="1" />
                </svg>
                <span className="absolute left-12 top-11 -rotate-12 text-[11px] font-bold text-[#334155]">
                  {item.text}
                </span>
              </div>
            );

          case 'chalk_cloud':
            return (
              <div
                key={item.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(item.id);
                }}
                style={{ left: `${item.xPct}%`, top: `${item.yPct}%`, transform: 'translate(-50%,-50%)' }}
                className="absolute z-47 w-[440px] h-[250px] cursor-pointer flex items-center justify-center"
                title="クリックしてチョークの粉を払う"
              >
                <div
                  className="absolute inset-0 rounded-full blur-2xl"
                  style={{
                    background:
                      'radial-gradient(ellipse at center, rgba(250,250,247,0.95) 0%, rgba(241,245,249,0.78) 52%, rgba(241,245,249,0) 80%)',
                  }}
                />
                <span className="relative z-10 text-xs font-bold text-[#475569] bg-white/75 px-3 py-1 rounded-[2px] border border-[#94a3b8]/50">
                  {en ? 'Chalk dust (click to clear)' : 'チョーク粉（クリックで払う）'}
                </span>
              </div>
            );

          case 'sticky_note':
            return (
              <div
                key={item.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(item.id);
                }}
                style={{
                  left: `${item.xPct}%`,
                  top: `${item.yPct}%`,
                  transform: `translate(-50%,-50%) rotate(${item.angle}deg)`,
                }}
                className="absolute z-45 w-[185px] bg-[#fef08a] border border-[#ca8a04]/60 px-4 py-3.5 text-[#3f3112] cursor-pointer select-none shadow-[3px_8px_16px_rgba(30,20,5,0.28)]"
                title="クリックして付箋をはがす"
              >
                <div className="text-[10px] font-bold tracking-wider text-[#854d0e] mb-1">
                  {item.secondaryText || (en ? 'Note' : 'メモ')} ({en ? 'peel off' : 'はがす'})
                </div>
                <p className="text-[14px] font-bold leading-snug">{item.text}</p>
              </div>
            );

          case 'magnifier_giant':
            return (
              <div
                key={item.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(item.id);
                }}
                style={{
                  left: `${item.xPct + Math.sin(phase * 1.4) * 6}%`,
                  top: `${item.yPct}%`,
                  transform: `translate(-50%,-50%) rotate(${item.angle}deg)`,
                }}
                className="absolute z-46 cursor-pointer select-none stationery-shadow-lg"
                title="クリックして虫眼鏡をどかす"
              >
                <svg width="210" height="230" viewBox="0 0 210 230">
                  <rect x="132" y="138" width="22" height="82" rx="8" transform="rotate(-42 132 138)" fill="#5c3d2e" stroke="#2c1d15" strokeWidth="2" />
                  <circle cx="88" cy="88" r="68" fill="rgba(219,234,254,0.28)" stroke="#334155" strokeWidth="11" />
                  <circle cx="88" cy="88" r="61" fill="none" stroke="#cbd5e1" strokeWidth="2.5" />
                  <path d="M52 60 Q72 38 112 48" stroke="rgba(255,255,255,0.72)" strokeWidth="8" strokeLinecap="round" fill="none" />
                  <text x="88" y="96" textAnchor="middle" fill="#1e293b" fontSize="22" fontWeight="bold" opacity="0.45">
                    {en ? 'ZOOM' : '拡大中'}
                  </text>
                </svg>
              </div>
            );

          case 'coffee_ring':
            return (
              <div
                key={item.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(item.id);
                }}
                style={{ left: `${item.xPct}%`, top: `${item.yPct}%`, transform: 'translate(-50%,-50%)' }}
                className="absolute z-43 cursor-pointer select-none stationery-shadow-lg"
                title="クリックして紙コップをどかす"
              >
                <svg width="160" height="160" viewBox="0 0 160 160">
                  {/* Damp coffee ring */}
                  <circle cx="72" cy="82" r="56" fill="none" stroke="#78350f" strokeWidth="6" opacity="0.34" />
                  <circle cx="76" cy="78" r="58" fill="none" stroke="#92400e" strokeWidth="2" opacity="0.4" />
                  {/* Top-down paper cup */}
                  <circle cx="84" cy="74" r="44" fill="#f8fafc" stroke="#94a3b8" strokeWidth="3" />
                  <circle cx="84" cy="74" r="37" fill="#451a03" opacity="0.92" />
                  <ellipse cx="74" cy="60" rx="18" ry="8" fill="rgba(255,255,255,0.18)" transform="rotate(-24 74 60)" />
                </svg>
              </div>
            );

          case 'sleepy_eyelids':
            return (
              <div
                key={item.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(item.id);
                }}
                className="absolute inset-0 z-49 cursor-pointer flex flex-col justify-between"
                title="クリックして目を覚ます"
              >
                <div
                  className="w-full bg-gradient-to-b from-[#0f0c0a] via-[#120e0b]/96 to-transparent transition-all duration-300"
                  style={{ height: `${34 + Math.sin(phase * 1.8) * 7}%` }}
                />
                <div className="mx-auto text-sm font-bold text-[#fef3c7] bg-[#1c1611]/85 px-4 py-1.5 rounded-[2px] border border-[#fde68a]/40 shadow">
                  {en ? 'So sleepy... click to wake up' : '眠い……クリックで目を覚ます'}
                </div>
                <div
                  className="w-full bg-gradient-to-t from-[#0f0c0a] via-[#120e0b]/96 to-transparent transition-all duration-300"
                  style={{ height: `${34 + Math.sin(phase * 1.8) * 7}%` }}
                />
              </div>
            );

          case 'cat_paw':
            return (
              <div
                key={item.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(item.id);
                }}
                style={{
                  bottom: 0,
                  left: `${item.xPct}%`,
                  transform: `translateX(-50%) translateY(${Math.sin(phase * 2.5) * 6}px)`,
                }}
                className="absolute z-46 cursor-pointer select-none stationery-shadow-lg flex flex-col items-center"
                title="クリックして猫の手をなでる"
              >
                <div className="mb-1 rounded-[4px] border border-[#7c2d12] bg-[#fff7ed] px-2.5 py-0.5 text-[11px] font-bold text-[#7c2d12]">
                  {en ? 'meow (click to boop)' : 'にゃ（クリックでどかす）'}
                </div>
                <svg width="136" height="175" viewBox="0 0 136 175">
                  <rect x="28" y="42" width="80" height="140" rx="40" fill="#fef3c7" stroke="#92400e" strokeWidth="2" />
                  <path d="M28 70 Q68 58 108 70 L108 100 Q68 88 28 100 Z" fill="#d97706" opacity="0.7" />
                  <path d="M28 120 Q68 110 108 120 L108 148 Q68 136 28 148 Z" fill="#b45309" opacity="0.55" />
                  {/* Toe beans */}
                  <ellipse cx="68" cy="64" rx="18" ry="14" fill="#f9a8d4" />
                  <circle cx="46" cy="40" r="9" fill="#f9a8d4" />
                  <circle cx="68" cy="34" r="9.5" fill="#f9a8d4" />
                  <circle cx="90" cy="40" r="9" fill="#f9a8d4" />
                </svg>
              </div>
            );

          case 'spider_drop':
            return (
              <div
                key={item.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(item.id);
                }}
                style={{ left: `${item.xPct}%`, top: 0, transform: 'translateX(-50%)' }}
                className="absolute z-47 cursor-pointer flex flex-col items-center"
                title="クリックして糸を切る"
              >
                <div
                  className="w-[1.5px] bg-white/75"
                  style={{ height: `${130 + Math.sin(phase * 2.2) * 32}px` }}
                />
                <svg width="56" height="52" viewBox="0 0 56 52" className="drop-shadow-md">
                  <g stroke="#1c1917" strokeWidth="2.4" fill="none" strokeLinecap="round">
                    <path d="M22 22 L8 12 L2 18" />
                    <path d="M20 26 L6 26 L2 32" />
                    <path d="M22 30 L9 38 L5 46" />
                    <path d="M34 22 L48 12 L54 18" />
                    <path d="M36 26 L50 26 L54 32" />
                    <path d="M34 30 L47 38 L51 46" />
                  </g>
                  <circle cx="28" cy="27" r="10" fill="#18181b" />
                  <circle cx="24.5" cy="24" r="2.2" fill="#fafafa" />
                  <circle cx="31.5" cy="24" r="2.2" fill="#fafafa" />
                  <circle cx="24.5" cy="24" r="1" fill="#18181b" />
                  <circle cx="31.5" cy="24" r="1" fill="#18181b" />
                </svg>
              </div>
            );

          case 'sun_glare':
            return (
              <div
                key={item.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(item.id);
                }}
                style={{
                  transform: `translateX(${Math.sin(phase * 1.1) * 40}px) rotate(-18deg)`,
                }}
                className="absolute inset-y-[-10%] left-[28%] w-[260px] z-44 cursor-pointer flex items-center justify-center"
                title="クリックしてカーテンを閉める"
              >
                <div
                  className="absolute inset-0 opacity-85"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(255,253,235,0) 0%, rgba(255,252,220,0.92) 45%, rgba(255,255,255,0.98) 52%, rgba(255,252,220,0.85) 60%, rgba(255,253,235,0) 100%)',
                  }}
                />
                <span className="relative text-[11px] font-bold text-[#78350f] bg-white/85 px-2.5 py-1 rounded-[2px] border border-[#f59e0b]/50 rotate-[18deg]">
                  {en ? 'Glare (click to shade)' : 'まぶしい（クリックで遮光）'}
                </span>
              </div>
            );

          case 'school_pa':
            return (
              <div
                key={item.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(item.id);
                }}
                className="absolute top-14 left-1/2 -translate-x-1/2 z-49 w-[min(90vw,540px)] cursor-pointer rounded-[3px] border-2 border-[#1f2937] bg-[#1e293b]/95 px-4 py-2.5 text-[#f8fafc] shadow-xl"
                title="クリックして聞き流す"
              >
                <div className="flex items-center justify-between text-[10px] text-[#fde68a] font-bold tracking-wider mb-0.5">
                  <span>{en ? 'School PA' : '校内放送'}</span>
                  <span>{en ? 'Click to tune out' : 'クリックで聞き流す'}</span>
                </div>
                <p className="text-[13px] font-medium leading-snug">{item.text}</p>
              </div>
            );

          case 'foggy_glasses':
            return (
              <div
                key={item.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(item.id);
                }}
                className="absolute inset-0 z-47 cursor-pointer flex items-center justify-center backdrop-blur-[5px] bg-white/42"
                title="クリックしてメガネを拭く"
              >
                <div className="rounded-[2px] border border-[#64748b] bg-white/88 px-4 py-2 text-xs font-bold text-[#1e293b] shadow">
                  {en ? 'Glasses fogged up (click to wipe)' : 'メガネが曇った（クリックで拭く）'}
                </div>
              </div>
            );

          case 'giant_thumb':
            return (
              <div
                key={item.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(item.id);
                }}
                style={{ right: 0, top: `${item.yPct}%`, transform: 'translateY(-50%)' }}
                className="absolute z-47 cursor-pointer select-none stationery-shadow-lg flex items-center"
                title="クリックして指をどかす"
              >
                <div className="mr-2 rounded-[4px] border border-[#7c2d12] bg-[#fff7ed] px-2.5 py-1 text-[12px] font-bold text-[#7c2d12] whitespace-nowrap">
                  {en ? 'This one?' : 'ここじゃね？'}
                </div>
                <svg width="210" height="86" viewBox="0 0 210 86">
                  <path
                    d="M210 18 L52 18 C22 18 10 30 10 43 C10 56 22 68 52 68 L210 68 Z"
                    fill="#f1c5a4"
                    stroke="#b9835e"
                    strokeWidth="2"
                  />
                  {/* Nail */}
                  <rect x="18" y="25" width="38" height="36" rx="14" fill="#fde8da" stroke="#d49e7c" strokeWidth="1.5" />
                  {/* Knuckle crease */}
                  <path d="M98 28 Q104 43 98 58" stroke="#c8926e" strokeWidth="2.5" fill="none" />
                </svg>
              </div>
            );

          case 'clip_rain':
            return (
              <div
                key={item.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(item.id);
                }}
                className="absolute inset-0 z-45 cursor-pointer flex items-center justify-center"
                title="クリックして全部払いのける"
              >
                {[
                  { x: 24, y: 32, r: 22, c: '#ef4444' },
                  { x: 38, y: 58, r: -40, c: '#3b82f6' },
                  { x: 54, y: 28, r: 65, c: '#10b981' },
                  { x: 66, y: 54, r: -18, c: '#f59e0b' },
                  { x: 46, y: 44, r: 105, c: '#6366f1' },
                  { x: 74, y: 36, r: -75, c: '#ec4899' },
                  { x: 31, y: 46, r: 14, c: '#14b8a6' },
                ].map((cl, i) => (
                  <svg
                    key={i}
                    width="48"
                    height="24"
                    viewBox="0 0 48 24"
                    style={{
                      left: `${cl.x}%`,
                      top: `${cl.y}%`,
                      transform: `translate(-50%,-50%) rotate(${cl.r}deg)`,
                    }}
                    className="absolute drop-shadow-md"
                  >
                    <path
                      d="M10 16 H36 C41 16 44 12 44 8 C44 4 41 2 36 2 H14 C8 2 4 6 4 12 C4 18 8 22 14 22 H34"
                      fill="none"
                      stroke={cl.c}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  </svg>
                ))}
                <span className="relative bg-[#1e1a16]/85 text-[#f7f2e8] text-[11px] font-bold px-3 py-1 rounded-[2px]">
                  {en ? 'Clips spilled (click to clear)' : 'クリップ散乱（クリックで掃除）'}
                </span>
              </div>
            );

          case 'fake_timer_panic':
            return (
              <div
                key={item.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(item.id);
                }}
                style={{
                  left: `${item.xPct}%`,
                  top: `${item.yPct}%`,
                  transform: `translate(-50%,-50%) rotate(${item.angle}deg)`,
                }}
                className="absolute z-49 cursor-pointer select-none animate-stamp-pop"
                title="クリックしてはがす"
              >
                <div className="border-[4px] border-[#b91c1c] bg-[#fef2f2]/94 px-5 py-2.5 text-[#991b1b] font-exam-serif text-xl sm:text-2xl font-black tracking-wide shadow-xl">
                  {item.text}
                </div>
              </div>
            );

          case 'confetti_premature':
            return (
              <div
                key={item.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(item.id);
                }}
                className="absolute inset-0 z-45 cursor-pointer flex items-center justify-center"
                title="クリックして紙吹雪を払う"
              >
                {Array.from({ length: 18 }).map((_, i) => {
                  const left = 12 + ((i * 37) % 76);
                  const top = 14 + (((i * 23) + phase * 18) % 74);
                  const colors = ['#f43f5e', '#f59e0b', '#3b82f6', '#10b981', '#a855f7'];
                  return (
                    <span
                      key={i}
                      style={{
                        left: `${left}%`,
                        top: `${top}%`,
                        backgroundColor: colors[i % colors.length],
                        transform: `rotate(${phase * 90 + i * 40}deg)`,
                      }}
                      className="absolute w-3 h-2 rounded-[1px] shadow-sm opacity-90"
                    />
                  );
                })}
                <span className="relative bg-[#fef3c7] border border-[#b45309] text-[#78350f] text-xs font-bold px-3.5 py-1.5 rounded-[2px] shadow">
                  {en ? 'Congrats! (Still mid-exam · click to sweep)' : 'お疲れさまでした〜（※まだ試験中・クリックで払う）'}
                </span>
              </div>
            );

          case 'ruler_slap':
            return (
              <div
                key={item.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(item.id);
                }}
                style={{
                  left: '50%',
                  top: `${item.yPct}%`,
                  transform: `translate(-50%,-50%) rotate(${item.angle}deg)`,
                }}
                className="absolute z-45 cursor-pointer select-none stationery-shadow-lg"
                title="クリックして定規をどかす"
              >
                <div className="w-[min(86vw,540px)] h-[52px] rounded-[2px] border border-[#475569]/70 bg-gradient-to-b from-[#e0f2fe]/78 to-[#bae6fd]/62 backdrop-blur-[1px] flex items-start justify-between px-3 pt-1">
                  {Array.from({ length: 24 }).map((_, i) => (
                    <span
                      key={i}
                      className={`block w-[1.5px] bg-[#1e293b]/75 ${i % 5 === 0 ? 'h-4' : 'h-2'}`}
                    />
                  ))}
                </div>
                <span className="absolute right-3 bottom-1 text-[10px] font-bold text-[#0f172a]">
                  {en ? '15cm (click to slide off)' : '15cm（クリックで退かす）'}
                </span>
              </div>
            );

          default:
            return null;
        }
      })}
    </>
  );
};
