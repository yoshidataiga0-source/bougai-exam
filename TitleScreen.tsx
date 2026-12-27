import React, { useState } from 'react';
import { DifficultyId, HighScoreMap, SubjectId } from '../types/game';
import { DIFFICULTY_CONFIGS, SUBJECT_OPTIONS } from './questions';
import { Play, Volume2, VolumeX, Info, X, Globe } from 'lucide-react';
import {
  DIFFICULTY_LABELS_EN,
  Language,
  SUBJECT_LABELS_EN,
  UI_TEXT,
} from './translations';
import examPaperTexture from './exam_paper_texture_1798114162149.jpg';
interface TitleScreenProps {
  lang: Language;
  selectedSubject: SubjectId;
  selectedDifficulty: DifficultyId;
  highScores: HighScoreMap;
  muted: boolean;
  onToggleLang: () => void;
  onSelectSubject: (s: SubjectId) => void;
  onSelectDifficulty: (d: DifficultyId) => void;
  onToggleMute: () => void;
  onStart: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  lang,
  selectedSubject,
  selectedDifficulty,
  highScores,
  muted,
  onToggleLang,
  onSelectSubject,
  onSelectDifficulty,
  onToggleMute,
  onStart,
}) => {
  const t = UI_TEXT[lang];
  const [showAbout, setShowAbout] = useState(false);
  const diff = DIFFICULTY_CONFIGS[selectedDifficulty];
  const displayQuestionCount =
    diff.useEntranceBank && selectedSubject !== 'mixed'
      ? lang === 'en'
        ? 10
        : 15
      : diff.questionCount;
  const highScoreKey = `${selectedDifficulty}_${selectedSubject}` as const;
  const best = highScores[highScoreKey];

  return (
    <div className="relative z-20 flex flex-col items-center justify-center w-full h-full px-4 py-6">
      {/* Printed exam cover sheet resting directly on the wooden classroom desk */}
      <div className="relative w-[min(94vw,660px)] paper-elevation rounded-[2px] overflow-hidden -rotate-[0.6deg]">
        <img
          src="./exam_paper_texture_1798114162149.jpg"
          alt="受験案内用紙"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-110 select-none"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(249,246,238,0.16) 0%, rgba(235,230,218,0.1) 100%)',
          }}
        />

        <div className="relative z-10 px-6 sm:px-10 py-7 sm:py-8 exam-ink">
          {/* Header row */}
          <div className="flex items-start justify-between gap-4 border-b-[1.5px] border-[#26231f] pb-4">
            <div>
              <p className="text-xs tracking-[0.18em] text-[#5c5347] font-medium">
                {t.eraHeader}
              </p>
              <h1 className="font-exam-serif text-[clamp(1.85rem,4.3vw,2.7rem)] font-bold tracking-[0.05em] leading-tight text-[#1a1815] mt-1">
                {t.appTitle}
              </h1>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={onToggleLang}
                aria-label={lang === 'ja' ? 'Switch to English' : '日本語に切り替え'}
                className="inline-flex items-center gap-1 px-2.5 h-10 rounded-[2px] border border-[#3a342c]/60 bg-[#f2ede2]/75 text-xs font-bold text-[#221f1b] hover:bg-[#e5decb] whitespace-nowrap transition-colors cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{lang === 'ja' ? 'EN' : '日本語'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAbout((v) => !v)}
                aria-expanded={showAbout}
                className={`inline-flex items-center gap-1.5 px-3 h-10 rounded-[2px] border text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  showAbout
                    ? 'border-[#1d1b18] bg-[#1f1c18] text-[#f7f4ec]'
                    : 'border-[#3a342c]/60 bg-[#f2ede2]/75 text-[#221f1b] hover:bg-[#e5decb]'
                }`}
              >
                {showAbout ? <X className="w-3.5 h-3.5" /> : <Info className="w-3.5 h-3.5" />}
                <span>{t.aboutBtn}</span>
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? (lang === 'en' ? 'Unmute' : '音をオンにする') : (lang === 'en' ? 'Mute' : '音をオフにする')}
                className="shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-[2px] border border-[#3a342c]/60 bg-[#f2ede2]/75 text-[#221f1b] hover:bg-[#e5decb] transition-colors cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Collapsible game description */}
          {showAbout && (
            <div className="mt-4 px-4 py-3 border border-[#3a342c]/45 bg-[#fbf9f3]/80 rounded-[2px]">
              <p className="text-sm sm:text-[15px] leading-[1.7] text-[#332e27]">
                {t.aboutBody}
              </p>
              <p className="mt-1.5 text-xs sm:text-[13px] text-[#5a5146]">
                {t.aboutControls}
              </p>
            </div>
          )}

          {/* Subject Selection */}
          <div className="mt-6">
            <div className="text-xs font-medium tracking-[0.08em] text-[#544b40] mb-2">
              {t.subjectLabel}
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
              {SUBJECT_OPTIONS.map((subj) => {
                const active = selectedSubject === subj.id;
                const label = lang === 'en' ? SUBJECT_LABELS_EN[subj.id].label : subj.label;
                return (
                  <button
                    key={subj.id}
                    type="button"
                    onClick={() => onSelectSubject(subj.id)}
                    className={`px-2 py-2.5 text-xs sm:text-[13px] font-medium rounded-[2px] border whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'border-[#1d1b18] bg-[#1f1c18] text-[#f7f4ec]'
                        : 'border-[#332e28]/45 bg-white/55 text-[#25221d] hover:bg-[#e9e3d5]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Difficulty Selection */}
          <div className="mt-5">
            <div className="text-xs font-medium tracking-[0.08em] text-[#544b40] mb-2">
              {t.difficultyLabel}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(Object.keys(DIFFICULTY_CONFIGS) as DifficultyId[]).map((id) => {
                const cfg = DIFFICULTY_CONFIGS[id];
                const label = lang === 'en' ? DIFFICULTY_LABELS_EN[id].label : cfg.label;
                const shortDesc = lang === 'en' ? DIFFICULTY_LABELS_EN[id].shortDesc : cfg.shortDesc;
                const active = selectedDifficulty === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectDifficulty(id)}
                    className={`px-3 py-2.5 text-left rounded-[2px] border transition-colors cursor-pointer ${
                      active
                        ? 'border-[#b91c1c] bg-[#fef2f2]/85 text-[#7f1d1d]'
                        : 'border-[#332e28]/40 bg-white/50 text-[#26221d] hover:bg-[#ece6d9]'
                    }`}
                  >
                    <div className="font-exam-serif text-[15px] font-bold flex items-center justify-between gap-2">
                      <span>{label}</span>
                      {active && <span className="text-[11px] font-sans font-bold">{t.selectedTag}</span>}
                    </div>
                    <div className="text-[11px] mt-0.5 text-[#5b5247] leading-snug">
                      {shortDesc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer CTA & High Score */}
          <div className="mt-6 pt-4 border-t border-[#2d2924]/30 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-[#544b40] flex items-center gap-2 font-mono-tabular">
              <span>
                {displayQuestionCount}
                {t.qUnit} / {diff.totalTimeSec}
                {t.secUnit}
              </span>
              {best && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#26221d] font-medium">
                    {t.bestLabel} {best.score}
                    {t.ptsUnit} ({best.rank})
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={onStart}
              className="inline-flex items-center gap-2 rounded-[2px] bg-[#b91c1c] hover:bg-[#991b1b] active:scale-[0.99] px-7 py-3 text-sm font-bold tracking-[0.06em] text-[#fefaf6] shadow-sm transition-all cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{t.startBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
