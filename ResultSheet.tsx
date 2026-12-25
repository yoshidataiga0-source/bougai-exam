import React, { useMemo, useState } from 'react';
import { AnsweredRecord, DifficultyConfig, SavedHighScore } from '../types/game';
import { getJapaneseGradeRank } from '../data/questions';
import { getEnglishGradeRank } from '../data/questionsEn';
import { DIFFICULTY_LABELS_EN, Language, UI_TEXT } from '../i18n/translations';
import { RotateCcw, BookOpen, Copy, Check } from 'lucide-react';

interface ResultSheetProps {
  lang: Language;
  records: AnsweredRecord[];
  difficulty: DifficultyConfig;
  totalQuestions: number;
  subjectHeader: string;
  remainingSec: number;
  distractionsCleared: number;
  maxCombo: number;
  finalScore: number;
  isNewBest: boolean;
  previousBest?: SavedHighScore;
  endReason: 'completed' | 'time_up';
  onRetry: () => void;
  onChangeMode: () => void;
}

export const ResultSheet: React.FC<ResultSheetProps> = ({
  lang,
  records,
  difficulty,
  totalQuestions,
  subjectHeader,
  remainingSec,
  distractionsCleared,
  maxCombo,
  finalScore,
  isNewBest,
  endReason,
  onRetry,
  onChangeMode,
}) => {
  const t = UI_TEXT[lang];
  const [copied, setCopied] = useState(false);
  const correctCount = records.filter((r) => r.isCorrect).length;
  const accuracy =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const avgSec =
    records.length > 0
      ? (records.reduce((sum, r) => sum + r.timeTakenSec, 0) / records.length).toFixed(1)
      : '—';
  const grade = lang === 'en' ? getEnglishGradeRank(accuracy) : getJapaneseGradeRank(accuracy);
  const diffLabel = lang === 'en' ? DIFFICULTY_LABELS_EN[difficulty.id].label : difficulty.label;

  const { shareText, xShareUrl } = useMemo(() => {
    const statusLine =
      endReason === 'time_up'
        ? lang === 'en'
          ? ' (Time Up)'
          : '・時間切れ'
        : '';
    const bestLine = isNewBest
      ? lang === 'en'
        ? 'New personal best!\n'
        : '自己ベスト更新！\n'
      : '';
    const text =
      lang === 'en'
        ? `[Distracted Final Exam] ${diffLabel} · ${subjectHeader}${statusLine}\nScore: ${finalScore} pts (Grade: ${grade.stampText})\nAccuracy: ${correctCount}/${totalQuestions} (${accuracy}%) | Cleared: ${distractionsCleared} | Streak: ${maxCombo}\n${bestLine}#DistractedFinalExam`
        : `【妨害期末試験】${diffLabel}（${subjectHeader}${statusLine}）\n得点：${finalScore}点（評価：${grade.stampText}）\n正答：${correctCount}/${totalQuestions}（${accuracy}%）｜妨害排除：${distractionsCleared}｜連続：${maxCombo}\n${bestLine}#妨害期末試験`;
    const isPublicUrl =
      typeof window !== 'undefined' &&
      !window.location.hostname.includes('localhost') &&
      window.location.hostname !== '127.0.0.1';
    const params = new URLSearchParams({ text });
    if (isPublicUrl) {
      params.set('url', `${window.location.origin}${window.location.pathname}`);
    }
    return {
      shareText: isPublicUrl
        ? `${text}\n${window.location.origin}${window.location.pathname}`
        : text,
      xShareUrl: `https://x.com/intent/post?${params.toString()}`,
    };
  }, [
    accuracy,
    correctCount,
    diffLabel,
    distractionsCleared,
    endReason,
    finalScore,
    grade.stampText,
    isNewBest,
    lang,
    maxCombo,
    subjectHeader,
    totalQuestions,
  ]);

  const handleCopyResult = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  return (
    <div className="relative z-30 flex items-center justify-center w-full h-full px-4 py-4">
      <div className="relative w-[min(95vw,760px)] max-h-[90vh] flex flex-col paper-elevation rounded-[2px] overflow-hidden">
        <img
          src="/src/assets/images/exam_paper_texture_1798114162149.jpg"
          alt={t.resultPaperAlt}
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-110 select-none"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(249,246,238,0.22) 0%, rgba(235,230,218,0.12) 100%)',
          }}
        />

        {/* Header with big red teacher stamp */}
        <div className="relative z-10 px-6 sm:px-9 pt-6 pb-4 border-b-[1.5px] border-[#26231f] flex flex-wrap items-center justify-between gap-4">
          <div className="exam-ink min-w-0">
            <div className="text-xs tracking-[0.14em] text-[#574f44] flex items-center gap-2">
              <span>{endReason === 'time_up' ? t.resultTimeUp : t.resultComplete}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{subjectHeader}</span>
              <span aria-hidden="true">·</span>
              <span>{diffLabel}</span>
            </div>
            <h2 className="font-exam-serif text-2xl sm:text-[26px] font-bold tracking-[0.04em] mt-0.5">
              {t.resultTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#4a4238] mt-1">{grade.comment}</p>
          </div>

          <div className="flex items-center gap-5 shrink-0">
            {/* Teacher red-ink score circle */}
            <div className="text-right">
              <div className="text-[11px] text-[#5c5347] tracking-wider">{t.resultTotalScore}</div>
              <div className="font-mono-tabular text-3xl sm:text-4xl font-bold text-[#b91c1c] leading-none mt-0.5">
                {finalScore}
              </div>
              {isNewBest && (
                <div className="text-[11px] font-bold text-[#991b1b] mt-0.5">{t.resultNewBest}</div>
              )}
            </div>

            {/* Hanko-style rectangular red grade stamp */}
            <div className="animate-stamp-pop border-[3px] border-[#b91c1c] px-3 py-1.5 -rotate-6 bg-[#fef2f2]/70 shadow-sm">
              <div className="font-exam-serif text-2xl font-bold tracking-[0.18em] text-[#b91c1c] leading-none pl-1">
                {grade.stampText}
              </div>
            </div>
          </div>
        </div>

        {/* Unboxed numeric summary strip */}
        <div className="relative z-10 px-6 sm:px-9 py-3 border-b border-[#2d2924]/25 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-[13px] text-[#2f2a24] font-mono-tabular">
          <span>
            {t.resultAccuracy} <strong className="text-[#1a1815]">{correctCount}/{totalQuestions}</strong> ({accuracy}%)
          </span>
          <span aria-hidden="true" className="text-[#8a8072]">·</span>
          <span>
            {t.resultRemaining} <strong className="text-[#1a1815]">{Math.floor(remainingSec)}{t.secUnit}</strong>
          </span>
          <span aria-hidden="true" className="text-[#8a8072]">·</span>
          <span>
            {t.resultAvg} <strong className="text-[#1a1815]">{avgSec}s</strong>
          </span>
          <span aria-hidden="true" className="text-[#8a8072]">·</span>
          <span>
            {t.resultCleared} <strong className="text-[#1a1815]">{distractionsCleared}</strong>
          </span>
          <span aria-hidden="true" className="text-[#8a8072]">·</span>
          <span>
            {t.resultStreak} <strong className="text-[#1a1815]">{maxCombo}</strong>
          </span>
        </div>

        {/* Scrollable question review */}
        <div className="relative z-10 flex-1 overflow-y-auto px-6 sm:px-9 py-3">
          {records.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#574f44]">
              {t.resultEmpty}
            </div>
          ) : (
            <ul className="divide-y divide-[#2d2924]/18">
              {records.map((rec, idx) => (
                <li key={`${rec.question.id}_${idx}`} className="py-2.5 flex items-start gap-3">
                  <span
                    className={`font-exam-serif text-lg font-bold leading-none mt-0.5 shrink-0 w-6 text-center ${
                      rec.isCorrect ? 'text-[#b91c1c]' : 'text-[#57534e]'
                    }`}
                  >
                    {rec.isCorrect ? '○' : '✕'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] sm:text-sm font-exam-serif font-semibold text-[#1c1a17] leading-snug">
                      {t.qBadge(idx + 1)}. {rec.question.prompt}
                      {rec.question.subText && (
                        <span className="ml-1.5 text-[#332e27]">{rec.question.subText}</span>
                      )}
                    </div>
                    <div className="mt-1 text-xs text-[#4f473e] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>
                        {t.resultCorrect}<strong>{rec.question.choices[rec.question.correctIndex]}</strong>
                      </span>
                      {!rec.isCorrect && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#7f1d1d]">
                            {t.resultYours}{rec.question.choices[rec.selectedIndex]}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="text-[#665c50]">{rec.question.explanation}</span>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono-tabular text-[#665c50] shrink-0 mt-0.5">
                    {rec.timeTakenSec.toFixed(1)}s
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer actions */}
        <div className="relative z-10 px-6 sm:px-9 py-4 border-t border-[#2d2924]/30 flex flex-wrap items-center justify-between gap-2.5 bg-[#f2ede2]/55">
          <div className="flex items-center gap-2">
            <a
              href={xShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[2px] bg-[#141414] hover:bg-[#2a2a2a] text-xs sm:text-sm font-bold text-[#fafaf9] transition-colors cursor-pointer whitespace-nowrap shadow-sm"
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="w-3.5 h-3.5 fill-current shrink-0"
              >
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              <span>{t.resultShareX}</span>
            </a>
            <button
              type="button"
              onClick={handleCopyResult}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-[2px] border border-[#2d2924]/50 bg-white/70 hover:bg-[#e7e0d2] text-xs sm:text-sm font-medium text-[#1c1a17] transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#15803d]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copied ? t.resultCopied : t.resultCopy}</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onChangeMode}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[2px] border border-[#2d2924]/60 bg-white/70 hover:bg-[#e7e0d2] text-xs sm:text-sm font-medium text-[#1c1a17] transition-colors cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4" />
              <span>{t.resultChangeMode}</span>
            </button>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-[2px] bg-[#b91c1c] hover:bg-[#991b1b] text-xs sm:text-sm font-bold text-[#fefaf6] transition-colors cursor-pointer whitespace-nowrap shadow-sm"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t.resultRetry}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
