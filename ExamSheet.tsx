import React, { useRef, useState } from 'react';
import {
  EraserCrumb,
  GraphiteStroke,
  Question,
  TextDisruptionMode,
} from '../types/game';
import { Pin } from 'lucide-react';
import { Language, UI_TEXT } from '../i18n/translations';

interface ExamSheetProps {
  lang?: Language;
  question: Question;
  questionIndex: number;
  totalQuestions: number;
  subjectHeader: string;
  selectedChoice: number | null;
  isFeedbackCorrect: boolean | null;
  sheetOffsetX: number;
  sheetOffsetY: number;
  sheetAngle: number;
  cornerCurl: number; // 0..1 breeze corner curl
  isPinned: boolean;
  pinRemainingSec: number;
  disruptionMode: TextDisruptionMode;
  disruptionPhase: number; // continuous time in sec
  disruptionStrength: number; // 0..1
  choiceOrder: number[]; // indices mapping visual row -> original choice index
  choiceDodgeOffsets: Array<{ x: number; y: number }>;
  promptDodgeOffset: { x: number; y: number };
  crumbs: EraserCrumb[];
  strokes: GraphiteStroke[];
  isDefocused: boolean;
  chaosLevel: number; // 0..1 calm -> hilarious chaos
  paperSpeech?: string | null;
  alienPrompt?: string | null;
  upsideDownPrompt?: boolean;
  paperAccordion?: boolean;
  choiceMultiply?: { origIdx: number; cloneCount: number; line: string; id: number } | null;
  choiceMonologue?: { origIdx: number; line: string; id: number } | null;
  idolConcert?: { id: number; line: string; chant: string; wordSeed: number } | null;
  onSelectChoice: (originalIndex: number) => void;
  onPinPaper: () => void;
  onHoverChoice: (visualRow: number, cursorX: number, cursorY: number) => void;
  onLeaveChoice?: () => void;
  onHoverPrompt: (cursorX: number, cursorY: number) => void;
  onSweepPoint: (normX: number, normY: number) => void;
  onDismissExtra?: (id: number) => void;
  onFlipPromptBack?: () => void;
}

const CHOICE_LABELS = ['ア', 'イ', 'ウ', 'エ'];
const CYALUME_COLORS = ['#ff4fa3', '#22d3ee', '#facc15', '#4ade80', '#c084fc', '#fb923c'];
const PUNCT_RE = /^[\s　、。！？?,.!;:()（）「」『』・—–\-'"“”’]+$/;
const STOP_WORDS = new Set([
  'の', 'は', 'が', 'を', 'に', 'で', 'と', 'も', 'や', 'か', 'へ', 'より', 'から',
  'the', 'a', 'an', 'of', 'in', 'on', 'at', 'to', 'is', 'are', 'was', 'were', 'be',
  'for', 'and', 'or', 'that', 'this', 'which', 'what', 'who', 'it', 'as', 'by', 'with',
]);

function splitPromptIntoWords(text: string, lang: Language): string[] {
  if (lang === 'en') {
    return text.split(/(\s+)/).filter((part) => part.length > 0);
  }
  try {
    const Seg = (Intl as unknown as {
      Segmenter?: new (
        locale: string,
        opts: { granularity: 'word' }
      ) => { segment: (input: string) => Iterable<{ segment: string }> };
    }).Segmenter;
    if (Seg) {
      const segmenter = new Seg('ja', { granularity: 'word' });
      const parts = Array.from(segmenter.segment(text), (s) => s.segment);
      if (parts.length >= 2) return parts;
    }
  } catch {
    // Fallback below if Intl.Segmenter is unavailable
  }
  const fallback = text.match(/[一-龥々]+|[ァ-ヴー]+|[ぁ-ん]+|[A-Za-z0-9]+|[^\s]/g);
  return fallback && fallback.length > 0 ? fallback : [text];
}

function pickIdolWordIndex(tokens: string[], seed: number): number {
  const strong: number[] = [];
  const fallback: number[] = [];
  tokens.forEach((tok, idx) => {
    const trimmed = tok.trim();
    if (!trimmed || PUNCT_RE.test(trimmed)) return;
    fallback.push(idx);
    if (trimmed.length >= 2 && !STOP_WORDS.has(trimmed.toLowerCase())) {
      strong.push(idx);
    }
  });
  const pool = strong.length > 0 ? strong : fallback;
  if (pool.length === 0) return 0;
  return pool[Math.abs(seed) % pool.length];
}

export const ExamSheet: React.FC<ExamSheetProps> = ({
  lang = 'ja',
  question,
  questionIndex,
  totalQuestions,
  subjectHeader,
  selectedChoice,
  isFeedbackCorrect,
  sheetOffsetX,
  sheetOffsetY,
  sheetAngle,
  cornerCurl,
  isPinned,
  pinRemainingSec,
  disruptionMode,
  disruptionPhase,
  disruptionStrength,
  choiceOrder,
  choiceDodgeOffsets,
  promptDodgeOffset,
  crumbs,
  strokes,
  isDefocused,
  chaosLevel,
  paperSpeech,
  alienPrompt,
  upsideDownPrompt,
  paperAccordion,
  choiceMultiply,
  choiceMonologue,
  idolConcert,
  onSelectChoice,
  onPinPaper,
  onHoverChoice,
  onLeaveChoice,
  onHoverPrompt,
  onSweepPoint,
  onDismissExtra,
  onFlipPromptBack,
}) => {
  const t = UI_TEXT[lang];
  const sheetRef = useRef<HTMLDivElement>(null);
  const [hoveredVisual, setHoveredVisual] = useState<number | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = sheetRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 100;
    const ny = ((e.clientY - rect.top) / rect.height) * 100;
    onSweepPoint(nx, ny);
  };

  // Compute unpredictable text deformation based on disruption mode & phase
  const eff = isPinned ? 0 : disruptionStrength;
  const promptX =
    eff > 0 && disruptionMode === 'drift'
      ? Math.sin(disruptionPhase * 2.1) * 28 * eff
      : eff > 0 && disruptionMode === 'jitter'
      ? Math.sin(disruptionPhase * 19) * 3.5 * eff
      : eff > 0 && disruptionMode === 'dodge'
      ? promptDodgeOffset.x
      : 0;
  const promptY =
    eff > 0 && disruptionMode === 'drift'
      ? Math.cos(disruptionPhase * 1.4) * 8 * eff
      : eff > 0 && disruptionMode === 'jitter'
      ? Math.cos(disruptionPhase * 23) * 2.8 * eff
      : eff > 0 && disruptionMode === 'dodge'
      ? promptDodgeOffset.y
      : 0;
  const promptRot =
    eff > 0 && disruptionMode === 'tilt'
      ? Math.sin(disruptionPhase * 1.55) * 4.8 * eff
      : eff > 0 && disruptionMode === 'drift'
      ? Math.sin(disruptionPhase * 1.2) * 1.4 * eff
      : 0;

  const blurPx = isPinned
    ? 0
    : isDefocused
    ? 2.2
    : eff > 0 && disruptionMode === 'blur_blink'
    ? Math.max(0, Math.sin(disruptionPhase * 2.8) * 2.4 * eff)
    : 0;

  const activeModeLabel = isPinned
    ? t.pinActive(Math.ceil(pinRemainingSec))
    : disruptionMode !== 'none'
    ? t.modeLabels[disruptionMode] ?? null
    : null;

  const isDancingPrompt = !isPinned && eff > 0 && (disruptionMode === 'dance' || chaosLevel >= 0.82);

  const renderAnimatedText = (text: string, speedMult = 1, ampScale = 1) => {
    if (!isDancingPrompt) return text;
    return Array.from(text).map((ch, i) => {
      if (ch === ' ' || ch === '　') return <span key={i}>{ch}</span>;
      const t = disruptionPhase * (6.2 * speedMult) + i * 0.65;
      const y = Math.sin(t) * (6.5 + chaosLevel * 5.5) * eff * ampScale;
      const x = Math.cos(t * 0.72) * (1.8 + chaosLevel * 2.4) * eff * ampScale;
      const rot = Math.sin(t * 0.88 + i) * (8 + chaosLevel * 12) * eff * ampScale;
      const sc = 1 + Math.max(0, Math.sin(t * 1.1)) * (0.09 + chaosLevel * 0.08) * eff;
      return (
        <span
          key={i}
          className="inline-block will-change-transform"
          style={{
            transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scale(${sc.toFixed(2)})`,
          }}
        >
          {ch}
        </span>
      );
    });
  };

  return (
    <div
      ref={sheetRef}
      data-exam-sheet="true"
      onPointerMove={handlePointerMove}
      style={{
        transform: `translate3d(${sheetOffsetX}px, ${sheetOffsetY}px, 0) rotate(${sheetAngle}deg)${
          paperAccordion && !isPinned ? ' skewX(-3.2deg) scaleY(0.94)' : ''
        }`,
        transformOrigin: 'center center',
      }}
      className="relative w-[min(92vw,740px)] paper-elevation overflow-hidden rounded-[2px] will-change-transform transition-transform duration-150 ease-out"
    >
      {/* Real generated Japanese matte recycled exam paper texture */}
      <img
        src="/src/assets/images/exam_paper_texture_1798114162149.jpg"
        alt="試験問題用紙"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-110 select-none"
      />
      {/* Fallback subtle warm paper tone & faint horizontal crease */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(248,245,238,0.18) 0%, rgba(235,230,218,0.08) 49.6%, rgba(160,152,138,0.14) 50%, rgba(255,254,250,0.22) 50.6%, rgba(244,240,231,0.14) 100%)',
        }}
      />

      {/* Subtle corner wind curl shadow */}
      {cornerCurl > 0.04 && !isPinned && (
        <div
          className="pointer-events-none absolute right-0 top-0 z-30 origin-top-right transition-transform duration-200"
          style={{
            width: `${28 + cornerCurl * 58}px`,
            height: `${28 + cornerCurl * 58}px`,
            background:
              'linear-gradient(225deg, rgba(226,220,206,0.98) 0%, rgba(244,240,232,0.96) 46%, rgba(120,108,88,0.28) 50%, transparent 56%)',
            boxShadow: '-3px 5px 10px rgba(32,20,10,0.18)',
          }}
        />
      )}

      {/* Metallic paperweight binder clip visual when player pins the sheet */}
      {isPinned && (
        <div className="pointer-events-none absolute left-1/2 -top-2 z-40 -translate-x-1/2 flex flex-col items-center">
          <div className="w-14 h-5 rounded-b-sm bg-gradient-to-b from-[#3d4043] to-[#1e2022] shadow-md border border-[#121315] flex items-center justify-center">
            <div className="w-8 h-[2px] rounded-full bg-white/30" />
          </div>
          <div className="w-9 h-3 -mt-0.5 border-x-2 border-b-2 border-[#a8adb2] rounded-b-full opacity-90" />
        </div>
      )}

      {/* Paper Content Layer */}
      <div
        key={question.id}
        className="relative z-10 px-6 sm:px-9 pt-5 pb-6 animate-sheet-flip exam-ink"
        style={{
          filter: blurPx > 0.2 ? `blur(${blurPx.toFixed(2)}px)` : undefined,
          transition: 'filter 180ms ease-out',
        }}
      >
        {/* Authentic Japanese Exam Header Box */}
        <div className="flex flex-wrap items-stretch justify-between gap-3 border-b-[1.5px] border-[#26231f] pb-3 mb-4">
          <div className="flex flex-col justify-center min-w-0">
            <div className="flex items-center gap-2 text-[11px] tracking-[0.14em] text-[#554e45] font-medium">
              <span>{t.sheetHeaderKicker}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{subjectHeader}</span>
            </div>
            <h2 className="font-exam-serif text-[19px] sm:text-[22px] font-bold tracking-[0.04em] text-[#1c1a17] leading-tight mt-0.5">
              {t.sheetTitle}
            </h2>
          </div>

          {/* Right classic exam metadata grid + Pin Control */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:grid grid-cols-[auto_auto] border border-[#2d2924] text-[11px] bg-white/35">
              <div className="px-2 py-0.5 border-r border-b border-[#2d2924] text-[#4c463e]">{t.sheetMetaQ}</div>
              <div className="px-2.5 py-0.5 border-b border-[#2d2924] font-mono-tabular font-bold">
                {questionIndex + 1} / {totalQuestions}
              </div>
              <div className="px-2 py-0.5 border-r border-[#2d2924] text-[#4c463e]">{t.sheetMetaSubj}</div>
              <div className="px-2.5 py-0.5 font-medium">{question.subjectLabel}</div>
            </div>

            <button
              type="button"
              onClick={onPinPaper}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-[2px] border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                isPinned
                  ? 'border-[#1d4ed8] bg-[#1e3a8a]/90 text-white'
                  : 'border-[#2d2924] bg-[#ebe6da]/85 text-[#1c1a17] hover:bg-[#ded7c7]'
              }`}
              title={t.pinPaper}
            >
              <Pin className="w-3.5 h-3.5" />
              <span>{isPinned ? t.pinActive(Math.ceil(pinRemainingSec)) : t.pinPaper}</span>
            </button>
          </div>
        </div>

        {/* Question Prompt Zone (moves, tilts, dodges, jitters!) */}
        <div
          onMouseEnter={() => onHoverPrompt(0, 0)}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
            const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
            onHoverPrompt(relX, relY);
          }}
          style={{
            transform: `translate3d(${promptX}px, ${promptY}px, 0) rotate(${promptRot}deg)`,
          }}
          className="relative mb-5 will-change-transform transition-transform duration-150 ease-out"
        >
          <div className="flex items-start gap-3">
            <span className="font-exam-serif shrink-0 inline-flex items-center justify-center border border-[#2b2722] px-2 py-0.5 text-sm font-bold leading-none mt-1 bg-white/40">
              {t.qBadge(questionIndex + 1)}
            </span>
            <div className="min-w-0 flex-1 relative">
              {paperSpeech && (
                <div className="pointer-events-none absolute -top-9 right-2 z-30">
                  <div className="animate-speech-pop relative whitespace-nowrap rounded-[4px] border-[1.5px] border-[#b91c1c] bg-[#fffaf5] px-2.5 py-1 text-[12px] font-bold text-[#7f1d1d] shadow-md">
                    {paperSpeech}
                    <span
                      aria-hidden="true"
                      className="absolute left-5 -bottom-[6px] h-2.5 w-2.5 rotate-45 border-r-[1.5px] border-b-[1.5px] border-[#b91c1c] bg-[#fffaf5]"
                    />
                  </div>
                </div>
              )}
              {idolConcert && !isPinned && !alienPrompt ? (
                (() => {
                  const tokens = splitPromptIntoWords(question.prompt, lang);
                  const idolIdx = pickIdolWordIndex(tokens, idolConcert.wordSeed);
                  const fanIndices = tokens
                    .map((tok, i) => (i !== idolIdx && !PUNCT_RE.test(tok) ? i : -1))
                    .filter((i) => i >= 0);
                  const chantSet = new Set([
                    fanIndices[0],
                    fanIndices[Math.max(0, fanIndices.length - 1)],
                    fanIndices[Math.floor(fanIndices.length / 2)],
                  ]);
                  return (
                    <div className="relative rounded-[3px] border border-[#f472b6]/80 bg-[#150b24]/92 px-3.5 sm:px-4 pt-9 pb-4 shadow-[0_0_26px_rgba(236,72,153,0.45)]">
                      {/* Clipped spotlight & stage floor neon edge */}
                      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2px]">
                        <div
                          className="absolute -top-2 left-1/2 h-[145%] w-48 animate-spotlight-sway"
                          style={{
                            background:
                              'conic-gradient(from 160deg at 50% 0%, transparent 0deg, rgba(253,224,71,0.34) 16deg, rgba(244,114,182,0.44) 24deg, transparent 42deg)',
                          }}
                        />
                        <div
                          className="absolute inset-x-0 bottom-0 h-[3px]"
                          style={{
                            background:
                              'linear-gradient(90deg, #22d3ee, #f472b6, #facc15, #4ade80, #c084fc)',
                          }}
                        />
                      </div>
                      {/* Stage top MC line & dismiss hint */}
                      <div className="pointer-events-none absolute top-1.5 inset-x-3 flex items-center justify-between gap-2 text-[10px]">
                        <span className="truncate font-bold text-[#fde047] drop-shadow">
                          ♪ {idolConcert.line}
                        </span>
                        <span className="shrink-0 font-bold tracking-wide text-[#f9a8d4]/90">
                          {t.idolEndHint}
                        </span>
                      </div>

                      <div className="relative z-10 flex flex-wrap items-end gap-x-1 gap-y-4 font-exam-serif text-[17px] sm:text-[19px] leading-[1.4]">
                        {tokens.map((tok, i) => {
                          if (/^\s+$/.test(tok)) {
                            return <span key={i} className="w-1.5" />;
                          }
                          if (PUNCT_RE.test(tok)) {
                            return (
                              <span key={i} className="text-[#e2e8f0]/80 pb-0.5">
                                {tok}
                              </span>
                            );
                          }
                          if (i === idolIdx) {
                            return (
                              <button
                                key={i}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDismissExtra?.(idolConcert.id);
                                }}
                                title={t.idolEndHint}
                                className="relative mx-2.5 my-1 inline-flex items-center gap-1 rounded-[4px] border-2 border-[#fde047] bg-gradient-to-r from-[#ec4899] via-[#f43f5e] to-[#f59e0b] px-2.5 py-1 text-[20px] sm:text-[23px] font-extrabold text-white shadow-[0_0_20px_rgba(250,204,21,0.85)] animate-idol-bounce cursor-pointer z-20"
                              >
                                {/* Crown SVG */}
                                <svg
                                  viewBox="0 0 24 24"
                                  aria-hidden="true"
                                  className="w-4 h-4 -mt-0.5 text-[#fde047] fill-current shrink-0"
                                >
                                  <path d="M3 18L5 7l4.5 4.5L12 5l2.5 6.5L19 7l2 11H3z" />
                                </svg>
                                <span>{tok}</span>
                                {/* Tiny mic SVG */}
                                <svg
                                  viewBox="0 0 24 24"
                                  aria-hidden="true"
                                  className="w-3.5 h-3.5 text-[#fef08a] shrink-0"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                >
                                  <rect x="9" y="3" width="6" height="10" rx="3" fill="currentColor" />
                                  <path d="M12 13v8M9 21h6" />
                                </svg>
                              </button>
                            );
                          }

                          const cLeft = CYALUME_COLORS[i % CYALUME_COLORS.length];
                          const cRight = CYALUME_COLORS[(i + 2) % CYALUME_COLORS.length];
                          const delayMs = (i * 75) % 360;
                          const showChant = chantSet.has(i);
                          return (
                            <span
                              key={i}
                              className="relative inline-flex items-end gap-[2px] px-1 pt-2 pb-0.5 text-[#f8fafc] font-semibold animate-fan-hop"
                              style={{ animationDelay: `${delayMs}ms` }}
                            >
                              {showChant && (
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-bold animate-chant-float"
                                  style={{ color: cLeft, animationDelay: `${(i * 190) % 1200}ms` }}
                                >
                                  {idolConcert.chant}
                                </span>
                              )}
                              {/* Left waving cyalume glowstick */}
                              <span
                                aria-hidden="true"
                                className="inline-block w-[4px] h-6 rounded-full animate-cyalume-left shrink-0"
                                style={{
                                  backgroundColor: cLeft,
                                  boxShadow: `0 0 9px ${cLeft}, 0 0 16px ${cLeft}`,
                                  animationDelay: `${delayMs}ms`,
                                }}
                              />
                              <span className="px-0.5">{tok}</span>
                              {/* Right waving cyalume glowstick */}
                              <span
                                aria-hidden="true"
                                className="inline-block w-[4px] h-6 rounded-full animate-cyalume-right shrink-0"
                                style={{
                                  backgroundColor: cRight,
                                  boxShadow: `0 0 9px ${cRight}, 0 0 16px ${cRight}`,
                                  animationDelay: `${(delayMs + 110) % 360}ms`,
                                }}
                              />
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()
              ) : (
                <p
                  onClick={upsideDownPrompt ? onFlipPromptBack : undefined}
                  title={upsideDownPrompt ? 'クリックで上下を戻す' : undefined}
                  style={upsideDownPrompt ? { transform: 'rotate(180deg)', display: 'block' } : undefined}
                  className={`font-exam-serif text-[18px] sm:text-[21px] font-semibold leading-[1.68] tracking-[0.02em] ${
                    alienPrompt ? 'text-[#14532d] tracking-[0.08em]' : 'text-[#171513]'
                  } ${upsideDownPrompt ? 'cursor-pointer transition-transform duration-200' : ''}`}
                >
                  {alienPrompt ? alienPrompt : renderAnimatedText(question.prompt, 1.0, 1.0)}
                </p>
              )}
              {question.subText && (
                <div className="mt-2.5 px-4 py-2 border border-[#3a352e]/45 bg-[#f9f7f2]/70 font-exam-serif text-[19px] sm:text-[22px] font-bold tracking-[0.06em] text-center text-[#161411]">
                  {alienPrompt ? alienPrompt.slice(0, 18) : renderAnimatedText(question.subText, 1.15, 0.85)}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mark-Sheet Choices (realistic Japanese อ/イ/ウ/エ bubble grid) */}
        <div className="grid grid-cols-1 gap-2.5 border-t border-[#2d2924]/30 pt-4">
          {choiceOrder.map((origIdx, visualRow) => {
            const label = t.choiceLabels[visualRow] ?? CHOICE_LABELS[visualRow];
            const choiceText = question.choices[origIdx];
            const isSelected = selectedChoice === origIdx;
            const showCorrectMark =
              selectedChoice !== null && origIdx === question.correctIndex;
            const showWrongMark =
              isSelected && isFeedbackCorrect === false;

            const dodge = isPinned
              ? { x: 0, y: 0 }
              : choiceDodgeOffsets[visualRow] || { x: 0, y: 0 };

            const waveX =
              eff > 0 && disruptionMode === 'drift'
                ? Math.sin(disruptionPhase * 2.3 + visualRow * 1.15) * 18 * eff
                : eff > 0 && disruptionMode === 'jitter'
                ? Math.cos(disruptionPhase * 22 + visualRow * 2) * 3 * eff
                : 0;

            const rowTilt =
              eff > 0 && disruptionMode === 'tilt'
                ? Math.cos(disruptionPhase * 1.6 + visualRow * 0.9) * 2.2 * eff
                : 0;

            return (
              <React.Fragment key={`${question.id}_${origIdx}`}>
              <button
                type="button"
                disabled={selectedChoice !== null}
                onMouseEnter={(e) => {
                  setHoveredVisual(visualRow);
                  const rect = e.currentTarget.getBoundingClientRect();
                  const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
                  const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
                  onHoverChoice(visualRow, relX, relY);
                }}
                onMouseLeave={() => {
                  setHoveredVisual(null);
                  onLeaveChoice?.();
                }}
                onClick={() => onSelectChoice(origIdx)}
                style={{
                  transform: `translate3d(${dodge.x + waveX}px, ${dodge.y}px, 0) rotate(${rowTilt}deg)`,
                }}
                className={`group relative flex items-center gap-3.5 w-full text-left px-3.5 py-2.5 sm:py-3 rounded-[2px] border transition-colors cursor-pointer will-change-transform min-h-[48px] ${
                  showCorrectMark
                    ? 'border-[#b91c1c] bg-[#fef2f2]/85'
                    : showWrongMark
                    ? 'border-[#57534e] bg-[#e7e5e4]/80'
                    : hoveredVisual === visualRow
                    ? 'border-[#1f1d1a] bg-[#ece6d9]/90'
                    : 'border-[#332e28]/45 bg-[#fbfaf6]/65 hover:bg-[#eee8dc]/85'
                } ${selectedChoice !== null ? 'cursor-default' : ''}`}
              >
                {/* Authentic Mark-sheet oval bubble */}
                <span
                  className={`relative flex items-center justify-center shrink-0 w-9 h-7 rounded-full border-[1.6px] font-exam-serif text-sm font-bold transition-all ${
                    isSelected
                      ? 'border-[#21201d] bg-[#2a2926] text-[#f7f5f0]'
                      : 'border-[#3a342c] text-[#282420] bg-white/55 group-hover:border-[#1c1a17]'
                  }`}
                >
                  {label}
                  {/* Hand-drawn graphite pencil fill shimmer when selected */}
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-[2px] rounded-full opacity-55"
                      style={{
                        background:
                          'repeating-linear-gradient(-35deg, #1b1b19, #1b1b19 2px, #3f3f3a 2px, #3f3f3a 4px)',
                      }}
                    />
                  )}
                </span>

                <span className="font-exam-serif text-[16px] sm:text-[18px] font-medium leading-snug text-[#1b1916] flex-1 min-w-0">
                  {chaosLevel >= 0.72 && isDancingPrompt
                    ? renderAnimatedText(choiceText, 0.9 + visualRow * 0.14, 0.52)
                    : choiceText}
                </span>

                {/* Teacher red-pen inline indicator after answering */}
                {showCorrectMark && (
                  <span className="red-ink-stamp font-exam-serif text-xs font-bold shrink-0">
                    {t.correctTag}
                  </span>
                )}
                {showWrongMark && (
                  <span className="text-[#57534e] font-exam-serif text-xs font-bold shrink-0">
                    {t.wrongTag}
                  </span>
                )}
              </button>

              {choiceMonologue && choiceMonologue.origIdx === origIdx && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDismissExtra?.(choiceMonologue.id);
                  }}
                  className="ml-6 text-left text-[11px] font-medium text-[#5c4835] bg-[#f8f1e4]/92 border border-[#9a7b58]/50 rounded-[2px] px-3 py-1 cursor-pointer hover:bg-[#efe4d0]"
                >
                  “{choiceMonologue.line}” {t.monologueHint}
                </button>
              )}

              {choiceMultiply &&
                choiceMultiply.origIdx === origIdx &&
                Array.from({ length: choiceMultiply.cloneCount }).map((_, ci) => (
                  <button
                    key={`${question.id}_clone_${origIdx}_${ci}`}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDismissExtra?.(choiceMultiply.id);
                    }}
                    className="ml-5 flex items-center gap-3 w-[calc(100%-1.25rem)] text-left px-3.5 py-2 rounded-[2px] border border-dashed border-[#b45309]/75 bg-[#fef9ec]/90 text-[#451a03] cursor-pointer hover:bg-[#fef3c7] min-h-[40px]"
                  >
                    <span className="inline-flex items-center justify-center shrink-0 w-9 h-6 rounded-full border border-[#b45309] font-exam-serif text-xs font-bold bg-white/70">
                      {label}
                    </span>
                    <span className="font-exam-serif text-[15px] font-medium truncate flex-1">
                      {choiceText}
                    </span>
                    <span className="text-[10px] font-bold text-[#9a3412] shrink-0 whitespace-nowrap">
                      {ci === 0 ? choiceMultiply.line : t.cloneHint}
                    </span>
                  </button>
                ))}
              </React.Fragment>
            );
          })}
        </div>

        {/* Footer quiet line on exam sheet */}
        <div className="mt-4 pt-2 border-t border-[#2d2924]/25 flex items-center justify-between gap-3 text-[11px] text-[#595146]">
          <span className="truncate">
            {activeModeLabel
              ? activeModeLabel
              : question.sourceNote
              ? question.sourceNote
              : t.footerDefault}
          </span>
          <span className="shrink-0 font-mono-tabular">
            {crumbs.length > 0
              ? t.footerCrumbs(crumbs.length)
              : question.sourceNote && activeModeLabel
              ? question.sourceNote
              : t.footerRightDefault}
          </span>
        </div>
      </div>

      {/* Rogue pencil graphite scribble layer on top of the paper */}
      {strokes.length > 0 && (
        <svg
          className="pointer-events-none absolute inset-0 z-20 w-full h-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {strokes.map((s) => {
            if (s.points.length < 2) return null;
            const d = s.points
              .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
              .join(' ');
            return (
              <path
                key={s.id}
                d={d}
                fill="none"
                stroke="#2f3134"
                strokeOpacity={s.opacity}
                strokeWidth={s.width}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}
        </svg>
      )}

      {/* Interactive Eraser Shavings (sweep with mouse/finger!) */}
      {crumbs.length > 0 && (
        <div className="pointer-events-none absolute inset-0 z-25 overflow-hidden">
          {crumbs.map((c) => (
            <span
              key={c.id}
              style={{
                left: `${c.x}%`,
                top: `${c.y}%`,
                width: `${c.size * c.stretch}px`,
                height: `${c.size}px`,
                transform: `translate(-50%, -50%) rotate(${c.angle}deg)`,
                opacity: c.opacity,
              }}
              className="absolute block rounded-full bg-[#6d6a66] shadow-[0_1px_1.5px_rgba(0,0,0,0.28)]"
            />
          ))}
        </div>
      )}

      {/* Big authentic teacher red-pen grading stamp overlay (○ / ✕) */}
      {selectedChoice !== null && isFeedbackCorrect !== null && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
          {isFeedbackCorrect ? (
            <svg
              width="210"
              height="210"
              viewBox="0 0 210 210"
              className="animate-stamp-pop red-ink-stamp"
            >
              <circle
                cx="105"
                cy="105"
                r="76"
                fill="none"
                stroke="#c21818"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray="468 18"
                opacity="0.88"
              />
              <circle
                cx="106"
                cy="104"
                r="62"
                fill="none"
                stroke="#c21818"
                strokeWidth="2.5"
                opacity="0.4"
              />
            </svg>
          ) : (
            <svg
              width="190"
              height="190"
              viewBox="0 0 190 190"
              className="animate-stamp-pop"
            >
              <path
                d="M 42 40 L 148 150"
                stroke="#b91c1c"
                strokeWidth="13"
                strokeLinecap="round"
                opacity="0.88"
              />
              <path
                d="M 149 42 L 40 148"
                stroke="#b91c1c"
                strokeWidth="13"
                strokeLinecap="round"
                opacity="0.86"
              />
            </svg>
          )}
        </div>
      )}
    </div>
  );
};
