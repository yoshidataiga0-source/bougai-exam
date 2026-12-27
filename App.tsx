import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnsweredRecord,
  CheaterEntity,
  ClockEntity,
  DifficultyId,
  EraserCrumb,
  EraserEntity,
  ExtraDistractionItem,
  ExtraDistractionKind,
  FlyingPenEntity,
  GameState,
  GraphiteStroke,
  HighScoreMap,
  LooseHandoutEntity,
  PatrolShadowEntity,
  PencilEntity,
  Question,
  SubjectId,
  TeacherChatBubble,
  TextDisruptionMode,
} from './types/game';
import {
  buildExamQuestions,
  CLASSROOM_EVENTS_DATA,
  DIFFICULTY_CONFIGS,
  ENTRANCE_SUBJECT_HEADERS,
  EXTRA_DISTRACTION_DATA,
  FUNNY_LINES,
  getJapaneseGradeRank,
  pickRandom,
  SUBJECT_OPTIONS,
  toAlienLanguage,
} from './data/questions';
import {
  CLASSROOM_EVENTS_DATA_EN,
  EXTRA_DISTRACTION_DATA_EN,
  FUNNY_LINES_EN,
  getEnglishGradeRank,
} from './data/questionsEn';
import {
  CHAOS_STAGE_EN,
  ENTRANCE_SUBJECT_HEADERS_EN,
  Language,
  loadSavedLanguage,
  NOTICE_MAP_EN,
  saveLanguage,
  SUBJECT_LABELS_EN,
  UI_TEXT,
} from './i18n/translations';
import { soundEngine } from './utils/sound';
import { DeskClock } from './components/DeskClock';
import { DeskPencil } from './components/DeskPencil';
import { DeskEraser } from './components/DeskEraser';
import { ExamSheet } from './components/ExamSheet';
import { ClassroomDistractions } from './components/ClassroomDistractions';
import { ExtraDistractions } from './components/ExtraDistractions';
import { TitleScreen } from './components/TitleScreen';
import { ResultSheet } from './components/ResultSheet';
import { Pause, Play, Volume2, VolumeX, LogOut, Wind, Globe } from 'lucide-react';

const HIGHSCORE_STORAGE_KEY = 'distracted_exam_highscores_v1';
const MAX_CONCURRENT_BY_DIFFICULTY: Record<DifficultyId, number> = {
  normal: 5,
  hard: 8,
  survival: 13,
  entrance: 5,
};
const EXTRA_KINDS: ExtraDistractionKind[] = [
  'alien_abduct_lang',
  'choice_multiply',
  'choice_monologue',
  'text_upside_down',
  'paper_accordion',
  'fly_buzz',
  'spilled_ink',
  'paper_plane',
  'chalk_cloud',
  'sticky_note',
  'magnifier_giant',
  'coffee_ring',
  'sleepy_eyelids',
  'cat_paw',
  'spider_drop',
  'sun_glare',
  'school_pa',
  'foggy_glasses',
  'giant_thumb',
  'clip_rain',
  'fake_timer_panic',
  'confetti_premature',
  'ruler_slap',
  'idol_concert',
];
const TEXT_MODES: TextDisruptionMode[] = [
  'drift',
  'tilt',
  'jitter',
  'dodge',
  'swap',
  'blur_blink',
  'dance',
];

function getChaosStageLabel(level: number): string {
  if (level < 0.22) return '静か';
  if (level < 0.44) return 'そわそわ';
  if (level < 0.68) return '不穏';
  if (level < 0.86) return '大騒ぎ';
  return 'カオス';
}

function randRange(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function loadHighScores(): HighScoreMap {
  try {
    const raw = localStorage.getItem(HIGHSCORE_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as HighScoreMap) : {};
  } catch {
    return {};
  }
}

function saveHighScores(map: HighScoreMap) {
  try {
    localStorage.setItem(HIGHSCORE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore quota errors
  }
}

type DragTarget =
  | { kind: 'clock' }
  | { kind: 'pencil'; id: string }
  | { kind: 'eraser' }
  | { kind: 'handout' };

export default function App() {
  const [lang, setLang] = useState<Language>(() => loadSavedLanguage());
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>('mixed');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyId>('hard');
  const [highScores, setHighScores] = useState<HighScoreMap>(() => loadHighScores());
  const [muted, setMuted] = useState(false);

  // Active exam session state
  const [questions, setQuestions] = useState<Question[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [remainingSec, setRemainingSec] = useState(120);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [distractionsCleared, setDistractionsCleared] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [isFeedbackCorrect, setIsFeedbackCorrect] = useState<boolean | null>(null);
  const [endReason, setEndReason] = useState<'completed' | 'time_up'>('completed');
  const [isNewBest, setIsNewBest] = useState(false);
  const [timeBonusToast, setTimeBonusToast] = useState<string | null>(null);

  // Interactive realistic desk props state (rendered smoothly via RAF tick)
  const [clock, setClock] = useState<ClockEntity>({
    x: 360,
    y: -210,
    vx: 0,
    vy: 0,
    angle: -6,
    vAngle: 0,
    isActive: false,
    isRinging: false,
    ringElapsed: 0,
    hushTimer: 0,
    isDragging: false,
    targetX: 360,
    targetY: -210,
  });
  const [clockHop, setClockHop] = useState(0);

  const [pencils, setPencils] = useState<PencilEntity[]>([
    {
      id: 'p1',
      variant: 'hb_green',
      x: -365,
      y: 45,
      vx: 0,
      vy: 0,
      angle: 78,
      vAngle: 0,
      isActive: false,
      isScribbling: false,
      scribbleTimer: 0,
      restTimer: 6,
      isDragging: false,
      targetX: -365,
      targetY: 45,
      lastTipX: 0,
      lastTipY: 0,
    },
    {
      id: 'p2',
      variant: '2b_navy',
      x: 370,
      y: 115,
      vx: 0,
      vy: 0,
      angle: -112,
      vAngle: 0,
      isActive: false,
      isScribbling: false,
      scribbleTimer: 0,
      restTimer: 10,
      isDragging: false,
      targetX: 370,
      targetY: 115,
      lastTipX: 0,
      lastTipY: 0,
    },
  ]);

  const [eraser, setEraser] = useState<EraserEntity>({
    x: 350,
    y: 235,
    vx: 0,
    vy: 0,
    angle: 14,
    vAngle: 0,
    isActive: false,
    restTimer: 12,
    crumbTimer: 0,
    isDragging: false,
    targetX: 350,
    targetY: 235,
  });

  // Paper & text disruption states
  const [sheetPose, setSheetPose] = useState({ x: 0, y: 0, angle: -0.4, curl: 0 });
  const [isPinned, setIsPinned] = useState(false);
  const [pinRemainingSec, setPinRemainingSec] = useState(0);
  const [disruptionMode, setDisruptionMode] = useState<TextDisruptionMode>('none');
  const [disruptionPhase, setDisruptionPhase] = useState(0);
  const [disruptionStrength, setDisruptionStrength] = useState(0);
  const [choiceOrder, setChoiceOrder] = useState<number[]>([0, 1, 2, 3]);
  const [choiceDodgeOffsets, setChoiceDodgeOffsets] = useState<Array<{ x: number; y: number }>>([
    { x: 0, y: 0 },
    { x: 0, y: 0 },
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ]);
  const [promptDodgeOffset, setPromptDodgeOffset] = useState({ x: 0, y: 0 });
  const [crumbs, setCrumbs] = useState<EraserCrumb[]>([]);
  const [strokes, setStrokes] = useState<GraphiteStroke[]>([]);
  const [gustActive, setGustActive] = useState(false);
  const [eventBanner, setEventBanner] = useState<string | null>(null);
  const [clockSpeech, setClockSpeech] = useState<string | null>(null);
  const [pencilSpeeches, setPencilSpeeches] = useState<Record<string, string | null>>({});
  const [eraserSpeech, setEraserSpeech] = useState<string | null>(null);
  const [paperSpeech, setPaperSpeech] = useState<string | null>(null);
  const [chaosLevel, setChaosLevel] = useState(0.08);
  const [cheater, setCheater] = useState<CheaterEntity | null>(null);
  const [flyingPen, setFlyingPen] = useState<FlyingPenEntity | null>(null);
  const [teacherBubbles, setTeacherBubbles] = useState<TeacherChatBubble[]>([]);
  const [handout, setHandout] = useState<LooseHandoutEntity | null>(null);
  const [patrol, setPatrol] = useState<PatrolShadowEntity>({
    active: false,
    xPct: -25,
    pauseTimer: 0,
    note: null,
    hurrying: false,
  });
  const [extraEvents, setExtraEvents] = useState<ExtraDistractionItem[]>([]);
  const extraEventsRef = useRef<ExtraDistractionItem[]>([]);
  const recentExtraKindsRef = useRef<string[]>([]);

  // Refs for zero-lag RAF physics
  const arenaRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<Language>(lang);
  const gameStateRef = useRef<GameState>(gameState);
  const diffRef = useRef(DIFFICULTY_CONFIGS[selectedDifficulty]);
  const clockRef = useRef(clock);
  const pencilsRef = useRef(pencils);
  const eraserRef = useRef(eraser);
  const isPinnedRef = useRef(isPinned);
  const pinTimerRef = useRef(0);
  const remainingRef = useRef(remainingSec);
  const sheetVelRef = useRef({ x: 0, y: 0, angle: 0 });
  const sheetPosRef = useRef({ x: 0, y: 0, angle: -0.4, curl: 0 });
  const cursorRef = useRef({ x: 0, y: 0 }); // px relative to arena center
  const dragRef = useRef<{
    target: DragTarget;
    startPointerX: number;
    startPointerY: number;
    lastPointerX: number;
    lastPointerY: number;
    offsetX: number;
    offsetY: number;
    velX: number;
    velY: number;
    movedDist: number;
  } | null>(null);
  const questionStartRef = useRef<number>(Date.now());
  const nextStrokeIdRef = useRef(1);
  const nextCrumbIdRef = useRef(1);
  const activeStrokeIdRef = useRef<Record<string, number | null>>({});
  const nextAdvanceTimeoutRef = useRef<number | null>(null);
  const eventTimerRef = useRef({
    clockNext: 6,
    alarmSound: 0,
    tickAcc: 0,
    windNext: 14,
    windRemaining: 0,
    swapNext: 3.6,
    mutateNext: 4.5,
    scratchSound: 0,
    bannerRemaining: 0,
    toastRemaining: 0,
    clockHopPhase: 0,
    clockHopping: false,
    phase: 0,
    pencilModes: {} as Record<string, 'roll' | 'scribble' | 'nudge'>,
  });
  const disruptionModeRef = useRef<TextDisruptionMode>('none');
  const chaosRef = useRef(0.08);
  const qIndexRef = useRef(0);
  const qCountRef = useRef(12);
  const speechTimersRef = useRef<{
    clock: number;
    eraser: number;
    paper: number;
    pencils: Record<string, number>;
    randomChatter: number;
  }>({ clock: 0, eraser: 0, paper: 0, pencils: {}, randomChatter: 5.5 });
  const finishExamRef = useRef<(reason: 'completed' | 'time_up', finalRecords?: AnsweredRecord[], finalScore?: number, finalRem?: number) => void>(() => {});
  const sweepLastSoundRef = useRef(0);
  const cheaterRef = useRef<CheaterEntity | null>(null);
  const flyingPenRef = useRef<FlyingPenEntity | null>(null);
  const teacherBubblesRef = useRef<TeacherChatBubble[]>([]);
  const handoutRef = useRef<LooseHandoutEntity | null>(null);
  const patrolRef = useRef<PatrolShadowEntity>({
    active: false,
    xPct: -25,
    pauseTimer: 0,
    note: null,
    hurrying: false,
  });
  const nextClassroomEventRef = useRef(11.5);
  const nextClassroomIdRef = useRef(1);
  const lastClassroomKindRef = useRef<string>('');
  const teacherChatCleanupTimerRef = useRef(0);
  const patrolStepAccRef = useRef(0);
  const selectedChoiceRef = useRef<number | null>(null);
  const prevGameStateRef = useRef<GameState>(gameState);
  const pauseStartedAtRef = useRef<number | null>(null);
  const playerBehaviorRef = useRef({
    hoveredChoiceRow: null as number | null,
    hoveredChoiceSince: 0,
    choiceSwitchCount: 0,
    thinkStage: 0,
    lastActionLineAt: 0,
    lastSweepLineAt: 0,
    lastEraseLineAt: 0,
    lastGrabLineAt: 0,
    lastHoverTeaseAt: 0,
    lastDeskClickAt: 0,
  });

  // Sync refs
  useEffect(() => {
    langRef.current = lang;
    document.title = UI_TEXT[lang].appTitle;
  }, [lang]);
  useEffect(() => {
    selectedChoiceRef.current = selectedChoice;
  }, [selectedChoice]);
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);
  useEffect(() => {
    diffRef.current = DIFFICULTY_CONFIGS[selectedDifficulty];
  }, [selectedDifficulty]);
  useEffect(() => {
    isPinnedRef.current = isPinned;
  }, [isPinned]);
  useEffect(() => {
    disruptionModeRef.current = disruptionMode;
  }, [disruptionMode]);
  useEffect(() => {
    qIndexRef.current = qIndex;
    qCountRef.current = Math.max(1, questions.length || DIFFICULTY_CONFIGS[selectedDifficulty].questionCount);
    const progress = qCountRef.current > 1 ? qIndex / (qCountRef.current - 1) : 1;
    // Gentle calm start -> sharp funny chaos escalation in mid/late exam!
    const eased = Math.pow(progress, 1.35);
    const diffBoost = selectedDifficulty === 'survival' ? 0.16 : selectedDifficulty === 'hard' ? 0.06 : 0;
    const lvl = Math.min(1, Math.max(0.05, eased * 0.96 + 0.05 + diffBoost));
    chaosRef.current = lvl;
    setChaosLevel(lvl);
  }, [qIndex, questions.length, selectedDifficulty]);

  const getFunnyLines = useCallback(
    () => (langRef.current === 'en' ? FUNNY_LINES_EN : FUNNY_LINES),
    []
  );
  const getClassroomData = useCallback(
    () => (langRef.current === 'en' ? CLASSROOM_EVENTS_DATA_EN : CLASSROOM_EVENTS_DATA),
    []
  );
  const getExtraData = useCallback(
    () => (langRef.current === 'en' ? EXTRA_DISTRACTION_DATA_EN : EXTRA_DISTRACTION_DATA),
    []
  );

  const toggleLang = useCallback(() => {
    setLang((prev) => {
      const next: Language = prev === 'ja' ? 'en' : 'ja';
      langRef.current = next;
      saveLanguage(next);
      return next;
    });
  }, []);

  const showNotice = useCallback((text: string, duration = 2.0) => {
    const localized = langRef.current === 'en' ? NOTICE_MAP_EN[text] ?? text : text;
    setEventBanner(localized);
    eventTimerRef.current.bannerRemaining = duration;
  }, []);

  const showToast = useCallback((text: string) => {
    setTimeBonusToast(text);
    eventTimerRef.current.toastRemaining = 1.4;
  }, []);

  const sayClock = useCallback((text: string, dur = 2.3, pitch = 610) => {
    setClockSpeech(text);
    speechTimersRef.current.clock = dur;
    soundEngine.playChatter(pitch, 3);
  }, []);

  const sayPencil = useCallback((id: string, text: string, dur = 2.3, pitch = 720) => {
    setPencilSpeeches((prev) => ({ ...prev, [id]: text }));
    speechTimersRef.current.pencils[id] = dur;
    soundEngine.playChatter(pitch, 3);
  }, []);

  const sayEraser = useCallback((text: string, dur = 2.2, pitch = 430) => {
    setEraserSpeech(text);
    speechTimersRef.current.eraser = dur;
    soundEngine.playChatter(pitch, 2);
  }, []);

  const sayPaper = useCallback((text: string, dur = 2.4, pitch = 520) => {
    setPaperSpeech(text);
    speechTimersRef.current.paper = dur;
    soundEngine.playChatter(pitch, 4);
  }, []);

  // Push spontaneous chatter back when a reactive/teasing line fires so bubbles don't talk over each other
  const speakReactive = useCallback(
    (speaker: 'clock' | 'pencil' | 'eraser' | 'paper', text: string, dur = 2.3, pitch?: number, pencilId?: string) => {
      const now = performance.now();
      playerBehaviorRef.current.lastActionLineAt = now;
      speechTimersRef.current.randomChatter = Math.max(speechTimersRef.current.randomChatter, 4.2);
      if (speaker === 'clock') {
        sayClock(text, dur, pitch ?? 610);
      } else if (speaker === 'pencil') {
        const pid = pencilId ?? pencilsRef.current[0]?.id;
        if (pid) sayPencil(pid, text, dur, pitch ?? 730);
        else sayClock(text, dur, 610);
      } else if (speaker === 'eraser') {
        sayEraser(text, dur, pitch ?? 435);
      } else {
        sayPaper(text, dur, pitch ?? 520);
      }
    },
    [sayClock, sayEraser, sayPaper, sayPencil]
  );

  // Pause-safe timer shift & cheeky resume line
  useEffect(() => {
    const prev = prevGameStateRef.current;
    prevGameStateRef.current = gameState;
    if (gameState === 'PAUSED' && prev === 'PLAYING') {
      pauseStartedAtRef.current = Date.now();
    } else if (gameState === 'PLAYING' && prev === 'PAUSED') {
      if (pauseStartedAtRef.current !== null) {
        const pausedMs = Math.max(0, Date.now() - pauseStartedAtRef.current);
        questionStartRef.current += pausedMs;
        pauseStartedAtRef.current = null;
      }
      speakReactive('clock', pickRandom(getFunnyLines().resumePause), 2.5, 620);
    } else if (gameState !== 'PAUSED') {
      pauseStartedAtRef.current = null;
    }
  }, [gameState, getFunnyLines, speakReactive]);

  const getArenaHalfBounds = useCallback(() => {
    const el = arenaRef.current;
    if (!el) return { hw: 520, hh: 340 };
    return { hw: Math.max(220, el.clientWidth / 2), hh: Math.max(220, el.clientHeight / 2) };
  }, []);

  const resetPropsToDeskEdges = useCallback((pencilCount: number) => {
    const { hw, hh } = getArenaHalfBounds();
    const cx = Math.min(hw - 78, Math.max(280, hw * 0.72));
    const cy = -Math.min(hh - 90, Math.max(155, hh * 0.52));

    const c: ClockEntity = {
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      angle: -8,
      vAngle: 0,
      isActive: false,
      isRinging: false,
      ringElapsed: 0,
      hushTimer: 0,
      isDragging: false,
      targetX: cx,
      targetY: cy,
    };
    clockRef.current = c;
    setClock(c);

    const pList: PencilEntity[] = [
      {
        id: 'p1',
        variant: 'hb_green',
        x: -Math.min(hw - 70, Math.max(300, hw * 0.74)),
        y: 35,
        vx: 0,
        vy: 0,
        angle: 82,
        vAngle: 0,
        isActive: false,
        isScribbling: false,
        scribbleTimer: 0,
        restTimer: randRange(3.5, 6),
        isDragging: false,
        targetX: -360,
        targetY: 35,
        lastTipX: 0,
        lastTipY: 0,
      },
    ];
    if (pencilCount >= 2) {
      pList.push({
        id: 'p2',
        variant: '2b_navy',
        x: Math.min(hw - 70, Math.max(300, hw * 0.74)),
        y: 100,
        vx: 0,
        vy: 0,
        angle: -102,
        vAngle: 0,
        isActive: false,
        isScribbling: false,
        scribbleTimer: 0,
        restTimer: randRange(6, 9.5),
        isDragging: false,
        targetX: 360,
        targetY: 100,
        lastTipX: 0,
        lastTipY: 0,
      });
    }
    pencilsRef.current = pList;
    setPencils(pList);

    const e: EraserEntity = {
      x: Math.min(hw - 72, Math.max(260, hw * 0.68)),
      y: Math.min(hh - 70, Math.max(185, hh * 0.56)),
      vx: 0,
      vy: 0,
      angle: 14,
      vAngle: 0,
      isActive: false,
      restTimer: randRange(7, 11),
      crumbTimer: 0,
      isDragging: false,
      targetX: 340,
      targetY: 220,
    };
    eraserRef.current = e;
    setEraser(e);
    activeStrokeIdRef.current = {};
  }, [getArenaHalfBounds]);

  const rollDisruptionForQuestion = useCallback((diffId: DifficultyId, idx: number) => {
    const cfg = DIFFICULTY_CONFIGS[diffId];
    const progress = cfg.questionCount > 1 ? idx / (cfg.questionCount - 1) : 1;
    const diffBoost = diffId === 'survival' ? 0.16 : diffId === 'hard' ? 0.06 : 0;
    const lvl = Math.min(1, Math.max(0.05, Math.pow(progress, 1.35) * 0.96 + 0.05 + diffBoost));

    // Calm start -> escalating silliness & dancing chaos!
    if (lvl < 0.2) {
      // Very mild or completely normal so player relaxes at first
      if (idx === 0) {
        setDisruptionMode('none');
        setDisruptionStrength(0);
        sayPaper(pickRandom(getFunnyLines().paperMild), 2.1, 490);
      } else {
        setDisruptionMode(Math.random() < 0.55 ? 'tilt' : 'none');
        setDisruptionStrength(0.28);
      }
    } else if (lvl < 0.45) {
      const earlyModes: TextDisruptionMode[] = ['tilt', 'drift', 'jitter'];
      setDisruptionMode(pickRandom(earlyModes));
      setDisruptionStrength(0.42 + lvl * 0.4);
    } else if (lvl < 0.72) {
      const midModes: TextDisruptionMode[] = ['drift', 'dodge', 'swap', 'jitter', 'dance', 'tilt'];
      const chosen = pickRandom(midModes);
      setDisruptionMode(chosen);
      setDisruptionStrength(0.75 + (lvl - 0.45) * 0.5);
      if (chosen === 'dance') {
        sayPaper(
          langRef.current === 'en' ? 'Oops, I feel like dancing!' : 'あっ、踊りたくなってきた！',
          2.4,
          560
        );
      } else if (Math.random() < 0.55) {
        sayPaper(pickRandom(getFunnyLines().paperChaos), 2.3, 520);
      }
    } else {
      // Late-game hilarious chaos: heavy preference for dancing letters, dodging & swapping!
      const chaosPool: TextDisruptionMode[] = ['dance', 'dance', 'dance', 'dodge', 'swap', 'drift', 'blur_blink'];
      const chosen = pickRandom(chaosPool);
      setDisruptionMode(chosen);
      setDisruptionStrength(1.0);
      sayPaper(pickRandom(getFunnyLines().paperChaos), 2.5, 580);
    }

    setChoiceOrder([0, 1, 2, 3]);
    setChoiceDodgeOffsets([
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
    ]);
    setPromptDodgeOffset({ x: 0, y: 0 });
    eventTimerRef.current.swapNext = randRange(2.1, 3.4);
    eventTimerRef.current.mutateNext = randRange(3.2, 5.2);
  }, [getFunnyLines, sayPaper]);

  const finishExam = useCallback(
    (
      reason: 'completed' | 'time_up',
      overrideRecords?: AnsweredRecord[],
      overrideScore?: number,
      overrideRem?: number
    ) => {
      if (nextAdvanceTimeoutRef.current) {
        window.clearTimeout(nextAdvanceTimeoutRef.current);
        nextAdvanceTimeoutRef.current = null;
      }
      const cfg = diffRef.current;
      const recs = overrideRecords ?? records;
      const rem = overrideRem ?? remainingRef.current;
      const baseScore = overrideScore ?? score;
      const timeBonus = reason === 'completed' ? Math.round(rem * 0.4) : 0;
      const total = Math.max(0, baseScore + timeBonus);

      setEndReason(reason);
      setScore(total);
      setRemainingSec(Math.max(0, rem));
      setGameState('GAME_OVER');
      soundEngine.playSchoolChime(false);

      const accuracy = Math.round(
        (recs.filter((r) => r.isCorrect).length / Math.max(1, qCountRef.current)) * 100
      );
      const rank =
        langRef.current === 'en'
          ? getEnglishGradeRank(accuracy).label
          : getJapaneseGradeRank(accuracy).label;
      const key = `${cfg.id}_${selectedSubject}` as const;

      setHighScores((prev) => {
        const existing = prev[key];
        if (!existing || total > existing.score) {
          setIsNewBest(true);
          const updated: HighScoreMap = {
            ...prev,
            [key]: {
              score: total,
              accuracy,
              rank,
              date: new Date().toLocaleDateString(langRef.current === 'en' ? 'en-US' : 'ja-JP'),
            },
          };
          saveHighScores(updated);
          return updated;
        }
        setIsNewBest(false);
        return prev;
      });
    },
    [records, score, selectedSubject]
  );

  useEffect(() => {
    finishExamRef.current = finishExam;
  }, [finishExam]);

  const startExam = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playSchoolChime(true);

    const cfg = DIFFICULTY_CONFIGS[selectedDifficulty];
    const targetCount =
      cfg.useEntranceBank && selectedSubject !== 'mixed'
        ? lang === 'en'
          ? 10
          : 15
        : cfg.questionCount;
    const generated = buildExamQuestions(
      selectedSubject,
      targetCount,
      Boolean(cfg.useEntranceBank),
      lang
    );

    if (nextAdvanceTimeoutRef.current) {
      window.clearTimeout(nextAdvanceTimeoutRef.current);
      nextAdvanceTimeoutRef.current = null;
    }

    setQuestions(generated);
    setQIndex(0);
    setRecords([]);
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setDistractionsCleared(0);
    setSelectedChoice(null);
    setIsFeedbackCorrect(null);
    setIsNewBest(false);
    setCrumbs([]);
    setStrokes([]);
    setIsPinned(false);
    pinTimerRef.current = 0;
    setPinRemainingSec(0);
    setGustActive(false);
    setEventBanner(null);
    setTimeBonusToast(null);
    setClockSpeech(null);
    setPencilSpeeches({});
    setEraserSpeech(null);
    setPaperSpeech(null);
    setCheater(null);
    cheaterRef.current = null;
    setFlyingPen(null);
    flyingPenRef.current = null;
    setTeacherBubbles([]);
    teacherBubblesRef.current = [];
    setHandout(null);
    handoutRef.current = null;
    setExtraEvents([]);
    extraEventsRef.current = [];
    recentExtraKindsRef.current = [];
    const initPatrol: PatrolShadowEntity = {
      active: false,
      xPct: -25,
      pauseTimer: 0,
      note: null,
      hurrying: false,
    };
    setPatrol(initPatrol);
    patrolRef.current = initPatrol;
    nextClassroomEventRef.current =
      selectedDifficulty === 'survival' ? randRange(7.5, 10.5) : randRange(11, 15.5);
    lastClassroomKindRef.current = '';
    teacherChatCleanupTimerRef.current = 0;
    patrolStepAccRef.current = 0;
    speechTimersRef.current = { clock: 0, eraser: 0, paper: 0, pencils: {}, randomChatter: 5.5 };
    remainingRef.current = cfg.totalTimeSec;
    setRemainingSec(cfg.totalTimeSec);
    sheetPosRef.current = { x: 0, y: 0, angle: -0.2, curl: 0 };
    sheetVelRef.current = { x: 0, y: 0, angle: 0 };
    setSheetPose({ x: 0, y: 0, angle: -0.2, curl: 0 });

    eventTimerRef.current = {
      clockNext: randRange(9.5, 13.5), // Calm opening before clock acts up!
      alarmSound: 0,
      tickAcc: 0,
      windNext: randRange(16, 22),
      windRemaining: 0,
      swapNext: randRange(2.4, 3.8),
      mutateNext: randRange(4.8, 7.0),
      scratchSound: 0,
      bannerRemaining: 0,
      toastRemaining: 0,
      clockHopPhase: 0,
      clockHopping: false,
      phase: 0,
      pencilModes: {},
    };

    resetPropsToDeskEdges(cfg.pencilCount);
    // Longer peaceful opening rest on the pencils/eraser at Question 1
    pencilsRef.current = pencilsRef.current.map((p, i) => ({ ...p, restTimer: i === 0 ? randRange(7, 10) : randRange(12, 16) }));
    setPencils([...pencilsRef.current]);
    eraserRef.current = { ...eraserRef.current, restTimer: randRange(13, 18) };
    setEraser({ ...eraserRef.current });
    chaosRef.current = 0.05;
    setChaosLevel(0.05);

    rollDisruptionForQuestion(selectedDifficulty, 0);
    questionStartRef.current = Date.now();
    playerBehaviorRef.current = {
      hoveredChoiceRow: null,
      hoveredChoiceSince: 0,
      choiceSwitchCount: 0,
      thinkStage: 0,
      lastActionLineAt: 0,
      lastSweepLineAt: 0,
      lastEraseLineAt: 0,
      lastGrabLineAt: 0,
      lastHoverTeaseAt: 0,
      lastDeskClickAt: 0,
    };
    setGameState('PLAYING');
  }, [lang, resetPropsToDeskEdges, rollDisruptionForQuestion, selectedDifficulty, selectedSubject]);

  const handlePinPaper = useCallback(() => {
    if (gameStateRef.current !== 'PLAYING') return;
    soundEngine.playPaperRustle(false);
    soundEngine.playShush();
    isPinnedRef.current = true;
    pinTimerRef.current = 4.6;
    setIsPinned(true);
    setPinRemainingSec(4.6);
    sheetVelRef.current = { x: 0, y: 0, angle: 0 };
    sheetPosRef.current = { x: 0, y: 0, angle: 0, curl: 0 };
    setSheetPose({ x: 0, y: 0, angle: 0, curl: 0 });
    setChoiceDodgeOffsets([
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
    ]);
    setPromptDodgeOffset({ x: 0, y: 0 });
    setClockSpeech(null);
    setPencilSpeeches({});
    setEraserSpeech(null);
    setPaperSpeech(pickRandom(getFunnyLines().paperPinned));
    speechTimersRef.current.paper = 2.0;
    // Pinning flattens upside-down print, accordion warp & ends the idol concert immediately
    const calmedExtras = extraEventsRef.current.filter(
      (it) =>
        it.kind !== 'text_upside_down' &&
        it.kind !== 'paper_accordion' &&
        it.kind !== 'idol_concert'
    );
    if (calmedExtras.length !== extraEventsRef.current.length) {
      extraEventsRef.current = calmedExtras;
      setExtraEvents(calmedExtras);
    }
    setDistractionsCleared((n) => n + 1);
  }, [getFunnyLines]);

  const handleSelectChoice = useCallback(
    (origIdx: number) => {
      if (gameStateRef.current !== 'PLAYING' || selectedChoice !== null) return;
      const currentQ = questions[qIndex];
      if (!currentQ) return;

      const cfg = diffRef.current;
      const timeTaken = Math.max(0.3, (Date.now() - questionStartRef.current) / 1000);
      const isCorrect = origIdx === currentQ.correctIndex;

      soundEngine.playPencilScratch(0.11, 0.12);
      setSelectedChoice(origIdx);
      setIsFeedbackCorrect(isCorrect);

      const nextCombo = isCorrect ? combo + 1 : 0;
      const pts = isCorrect ? 100 + Math.min(60, combo * 15) + Math.max(0, Math.round(25 - timeTaken * 2)) : 0;
      const nextScore = score + pts;

      if (isCorrect) {
        setTimeout(() => soundEngine.playCorrect(), 70);
        setScore(nextScore);
        setCombo(nextCombo);
        setMaxCombo((m) => Math.max(m, nextCombo));
        if (cfg.streakTimeBonusSec > 0 && nextCombo >= 2) {
          remainingRef.current = Math.min(cfg.totalTimeSec + 30, remainingRef.current + cfg.streakTimeBonusSec);
          setRemainingSec(remainingRef.current);
          showToast(
            langRef.current === 'en'
              ? `Streak +${cfg.streakTimeBonusSec}s`
              : `連続正解 +${cfg.streakTimeBonusSec}秒`
          );
        }
        if (nextCombo >= 3 && Math.random() < 0.65) {
          speakReactive('clock', pickRandom(getFunnyLines().answerStreak), 2.1, 610);
        } else if (timeTaken < 2.6 && Math.random() < 0.6) {
          speakReactive('paper', pickRandom(getFunnyLines().answerFastCorrect), 2.0, 540);
        } else if (timeTaken > 9.5) {
          speakReactive('clock', pickRandom(getFunnyLines().answerSlowCorrect), 2.2, 590);
        }
      } else {
        setTimeout(() => soundEngine.playWrong(), 70);
        setCombo(0);
        if (cfg.wrongTimePenaltySec > 0) {
          remainingRef.current = Math.max(0, remainingRef.current - cfg.wrongTimePenaltySec);
          setRemainingSec(remainingRef.current);
          showToast(
            langRef.current === 'en'
              ? `Wrong −${cfg.wrongTimePenaltySec}s`
              : `誤答 −${cfg.wrongTimePenaltySec}秒`
          );
        }
        speakReactive(
          Math.random() < 0.55 ? 'eraser' : 'clock',
          pickRandom(getFunnyLines().answerWrong),
          2.2,
          Math.random() < 0.55 ? 430 : 580
        );
      }

      const nextRecords: AnsweredRecord[] = [
        ...records,
        {
          question: currentQ,
          selectedIndex: origIdx,
          isCorrect,
          timeTakenSec: timeTaken,
        },
      ];
      setRecords(nextRecords);

      nextAdvanceTimeoutRef.current = window.setTimeout(() => {
        if (gameStateRef.current !== 'PLAYING') return;
        const nextIdx = qIndex + 1;
        if (nextIdx >= questions.length || remainingRef.current <= 0) {
          finishExam(
            remainingRef.current <= 0 && nextIdx < questions.length ? 'time_up' : 'completed',
            nextRecords,
            nextScore,
            remainingRef.current
          );
          return;
        }
        // Flip cleanly to the next question sheet (fresh clean paper!)
        soundEngine.playPaperRustle(true);
        setQIndex(nextIdx);
        setSelectedChoice(null);
        setIsFeedbackCorrect(null);
        setStrokes([]);
        setCrumbs((prev) => prev.slice(-4)); // most crumbs shake off when flipping the page
        activeStrokeIdRef.current = {};
        const keepExtras = extraEventsRef.current.filter(
          (it) =>
            it.kind !== 'choice_multiply' &&
            it.kind !== 'choice_monologue' &&
            it.kind !== 'text_upside_down' &&
            it.kind !== 'idol_concert'
        );
        if (keepExtras.length !== extraEventsRef.current.length) {
          extraEventsRef.current = keepExtras;
          setExtraEvents(keepExtras);
        }
        rollDisruptionForQuestion(cfg.id, nextIdx);
        questionStartRef.current = Date.now();
        playerBehaviorRef.current.hoveredChoiceRow = null;
        playerBehaviorRef.current.hoveredChoiceSince = 0;
        playerBehaviorRef.current.choiceSwitchCount = 0;
        playerBehaviorRef.current.thinkStage = 0;
      }, 680);
    },
    [combo, finishExam, getFunnyLines, qIndex, questions, records, rollDisruptionForQuestion, score, selectedChoice, showToast, speakReactive]
  );

  // Subtle evasion + indecisive-hover teasing when moving between choices
  const handleHoverChoice = useCallback(
    (visualRow: number, relX: number, relY: number) => {
      if (gameStateRef.current === 'PLAYING' && selectedChoiceRef.current === null) {
        const pb = playerBehaviorRef.current;
        const now = performance.now();
        if (pb.hoveredChoiceRow !== visualRow) {
          pb.hoveredChoiceRow = visualRow;
          pb.hoveredChoiceSince = now;
          pb.choiceSwitchCount += 1;
          if (
            pb.choiceSwitchCount >= 4 &&
            now - pb.lastHoverTeaseAt > 5200 &&
            now - pb.lastActionLineAt > 1800
          ) {
            pb.lastHoverTeaseAt = now;
            pb.choiceSwitchCount = 0;
            const speaker = Math.random() < 0.55 ? 'paper' : 'clock';
            speakReactive(speaker, pickRandom(getFunnyLines().hoverIndecisive), 2.3);
          }
        }
      }

      if (isPinnedRef.current || disruptionModeRef.current !== 'dodge') return;
      const strength = diffRef.current.choiceDodgeStrength;
      if (Math.random() < 0.72) {
        setChoiceDodgeOffsets((prev) =>
          prev.map((item, idx) =>
            idx === visualRow
              ? {
                  x: Math.max(-42, Math.min(42, -Math.sign(relX || (Math.random() - 0.5)) * randRange(strength * 0.65, strength))),
                  y: Math.max(-10, Math.min(10, -Math.sign(relY || (Math.random() - 0.5)) * randRange(2, 8))),
                }
              : { x: item.x * 0.6, y: item.y * 0.6 }
          )
        );
      }
    },
    [getFunnyLines, speakReactive]
  );

  const handleLeaveChoice = useCallback(() => {
    playerBehaviorRef.current.hoveredChoiceRow = null;
  }, []);

  const handleHoverPrompt = useCallback((relX: number, relY: number) => {
    if (isPinnedRef.current || disruptionModeRef.current !== 'dodge') return;
    const strength = diffRef.current.choiceDodgeStrength * 0.9;
    setPromptDodgeOffset({
      x: Math.max(-36, Math.min(36, -relX * strength)),
      y: Math.max(-14, Math.min(14, -relY * 10)),
    });
  }, []);

  // Brush eraser shavings off the exam sheet by sweeping pointer across them
  const handleSweepPoint = useCallback((normX: number, normY: number) => {
    setCrumbs((prev) => {
      if (prev.length === 0) return prev;
      let removed = 0;
      const next = prev.filter((c) => {
        const dx = c.x - normX;
        const dy = c.y - normY;
        if (dx * dx + dy * dy < 38) {
          removed++;
          return false;
        }
        return true;
      });
      if (removed > 0) {
        const now = performance.now();
        if (now - sweepLastSoundRef.current > 110) {
          sweepLastSoundRef.current = now;
          soundEngine.playSweep();
        }
        const pb = playerBehaviorRef.current;
        if (now - pb.lastSweepLineAt > 6500 && now - pb.lastActionLineAt > 1600) {
          pb.lastSweepLineAt = now;
          speakReactive(
            Math.random() < 0.7 ? 'eraser' : 'clock',
            pickRandom(getFunnyLines().crumbSweep),
            2.2
          );
        }
      }
      return removed > 0 ? next : prev;
    });
  }, [getFunnyLines, speakReactive]);

  // Pointer drag / fling mechanics for Clock, Pencils, and Eraser
  const beginDrag = useCallback(
    (target: DragTarget, e: React.PointerEvent<HTMLDivElement>) => {
      if (gameStateRef.current !== 'PLAYING') return;
      e.stopPropagation();
      soundEngine.unlock();
      const arenaRect = arenaRef.current?.getBoundingClientRect();
      if (!arenaRect) return;
      const px = e.clientX - (arenaRect.left + arenaRect.width / 2);
      const py = e.clientY - (arenaRect.top + arenaRect.height / 2);

      let objX = 0;
      let objY = 0;
      const now = performance.now();
      const canComplain = now - playerBehaviorRef.current.lastGrabLineAt > 3400;
      if (target.kind === 'clock') {
        objX = clockRef.current.x;
        objY = clockRef.current.y;
        clockRef.current = { ...clockRef.current, isDragging: true, isActive: false };
        setClock(clockRef.current);
        if (canComplain) {
          playerBehaviorRef.current.lastGrabLineAt = now;
          speakReactive('clock', pickRandom(getFunnyLines().clockGrabbed), 1.9, 600);
        }
      } else if (target.kind === 'pencil') {
        const found = pencilsRef.current.find((p) => p.id === target.id);
        if (!found) return;
        objX = found.x;
        objY = found.y;
        pencilsRef.current = pencilsRef.current.map((p) =>
          p.id === target.id ? { ...p, isDragging: true, isScribbling: false, isActive: false } : p
        );
        activeStrokeIdRef.current[target.id] = null;
        setPencils([...pencilsRef.current]);
        if (canComplain) {
          playerBehaviorRef.current.lastGrabLineAt = now;
          speakReactive('pencil', pickRandom(getFunnyLines().pencilGrabbed), 1.9, 730, target.id);
        }
      } else if (target.kind === 'eraser') {
        objX = eraserRef.current.x;
        objY = eraserRef.current.y;
        eraserRef.current = { ...eraserRef.current, isDragging: true, isActive: false };
        setEraser(eraserRef.current);
        if (canComplain) {
          playerBehaviorRef.current.lastGrabLineAt = now;
          speakReactive('eraser', pickRandom(getFunnyLines().eraserGrabbed), 1.9, 430);
        }
      } else if (target.kind === 'handout') {
        const h = handoutRef.current;
        if (!h) return;
        objX = h.x;
        objY = h.y;
        const nextH = { ...h, isDragging: true, vx: 0, vy: 0, vAngle: 0 };
        handoutRef.current = nextH;
        setHandout(nextH);
        soundEngine.playPaperRustle(true);
      }

      dragRef.current = {
        target,
        startPointerX: px,
        startPointerY: py,
        lastPointerX: px,
        lastPointerY: py,
        offsetX: objX - px,
        offsetY: objY - py,
        velX: 0,
        velY: 0,
        movedDist: 0,
      };
    },
    [getFunnyLines, speakReactive]
  );

  // Quick-smack/shove clock on click or double-click
  const smackClockAway = useCallback(() => {
    if (gameStateRef.current !== 'PLAYING') return;
    const { hw } = getArenaHalfBounds();
    const side = clockRef.current.x >= 0 ? 1 : -1;
    soundEngine.playClockSmack();
    const wasThreat = clockRef.current.isRinging || Math.abs(clockRef.current.x) < 260;
    clockRef.current = {
      ...clockRef.current,
      isRinging: false,
      isActive: false,
      hushTimer: randRange(4.5, 7),
      vx: side * Math.max(460, hw * 0.9),
      vy: randRange(-260, -90),
      vAngle: side * 260,
    };
    setClock(clockRef.current);
    eventTimerRef.current.clockHopping = false;
    eventTimerRef.current.clockNext = randRange(diffRef.current.alarmIntervalSec[0], diffRef.current.alarmIntervalSec[1]);
    sayClock(pickRandom(getFunnyLines().clockSlapped), 1.8, 540);
    if (wasThreat) setDistractionsCleared((n) => n + 1);
  }, [getArenaHalfBounds, getFunnyLines, sayClock]);

  const flickPencilAway = useCallback(
    (id: string) => {
      if (gameStateRef.current !== 'PLAYING') return;
      soundEngine.playWoodClack(0.9);
      let cleared = false;
      pencilsRef.current = pencilsRef.current.map((p) => {
        if (p.id !== id) return p;
        cleared = p.isActive || p.isScribbling || Math.abs(p.x) < 260;
        const side = p.x >= 0 ? 1 : -1;
        activeStrokeIdRef.current[id] = null;
        return {
          ...p,
          isActive: false,
          isScribbling: false,
          scribbleTimer: 0,
          restTimer: randRange(diffRef.current.pencilIntervalSec[0], diffRef.current.pencilIntervalSec[1]),
          vx: side * randRange(520, 740),
          vy: randRange(-220, 220),
          vAngle: side * randRange(220, 420),
        };
      });
      setPencils([...pencilsRef.current]);
      sayPencil(id, pickRandom(getFunnyLines().pencilFlicked), 1.8, 820);
      if (cleared) setDistractionsCleared((n) => n + 1);
    },
    [getFunnyLines, sayPencil]
  );

  const flickEraserAway = useCallback(() => {
    if (gameStateRef.current !== 'PLAYING') return;
    soundEngine.playWoodClack(0.55);
    const e = eraserRef.current;
    const cleared = e.isActive || Math.abs(e.x) < 260;
    const side = e.x >= 0 ? 1 : -1;
    eraserRef.current = {
      ...e,
      isActive: false,
      restTimer: randRange(diffRef.current.eraserIntervalSec[0], diffRef.current.eraserIntervalSec[1]),
      vx: side * randRange(440, 620),
      vy: randRange(120, 280),
      vAngle: side * 240,
    };
    setEraser(eraserRef.current);
    sayEraser(pickRandom(getFunnyLines().eraserFlicked), 1.7, 460);
    if (cleared) setDistractionsCleared((n) => n + 1);
  }, [getFunnyLines, sayEraser]);

  // Global pointer move & up listeners for fluid dragging/flinging & erasing scribbles
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const arenaRect = arenaRef.current?.getBoundingClientRect();
      if (!arenaRect) return;
      const px = e.clientX - (arenaRect.left + arenaRect.width / 2);
      const py = e.clientY - (arenaRect.top + arenaRect.height / 2);
      cursorRef.current = { x: px, y: py };

      const d = dragRef.current;
      if (!d) return;

      const dx = px - d.lastPointerX;
      const dy = py - d.lastPointerY;
      d.velX = dx * 38;
      d.velY = dy * 38;
      d.movedDist += Math.hypot(dx, dy);
      d.lastPointerX = px;
      d.lastPointerY = py;

      const nx = px + d.offsetX;
      const ny = py + d.offsetY;

      if (d.target.kind === 'clock') {
        clockRef.current = { ...clockRef.current, x: nx, y: ny, vx: 0, vy: 0 };
        setClock(clockRef.current);
      } else if (d.target.kind === 'pencil') {
        const tid = d.target.id;
        pencilsRef.current = pencilsRef.current.map((p) =>
          p.id === tid ? { ...p, x: nx, y: ny, vx: 0, vy: 0 } : p
        );
        setPencils([...pencilsRef.current]);
      } else if (d.target.kind === 'eraser') {
        eraserRef.current = { ...eraserRef.current, x: nx, y: ny, vx: 0, vy: 0 };
        setEraser(eraserRef.current);

        // Realistic bonus: rubbing the dragged eraser over graphite scribbles actually wipes them away!
        const sheetEl = arenaRef.current?.querySelector('[data-exam-sheet="true"]') as HTMLElement | null;
        const sheetRect = sheetEl ? sheetEl.getBoundingClientRect() : null;
        const relPaperX = sheetRect ? ((e.clientX - sheetRect.left) / sheetRect.width) * 100 : -99;
        const relPaperY = sheetRect ? ((e.clientY - sheetRect.top) / sheetRect.height) * 100 : -99;
        if (sheetRect && relPaperX >= -5 && relPaperX <= 105 && relPaperY >= -5 && relPaperY <= 105) {
          setStrokes((prev) => {
            if (prev.length === 0) return prev;
            const remaining = prev
              .map((s) => {
                const hit = s.points.some(
                  (pt) => Math.hypot(pt.x - relPaperX, pt.y - relPaperY) < 11
                );
                if (!hit) return s;
                return { ...s, opacity: s.opacity - 0.14 };
              })
              .filter((s) => s.opacity > 0.08);
            if (remaining.length !== prev.length || Math.hypot(dx, dy) > 2) {
              const now = performance.now();
              if (now - sweepLastSoundRef.current > 130) {
                sweepLastSoundRef.current = now;
                soundEngine.playSweep();
              }
              const pb = playerBehaviorRef.current;
              if (now - pb.lastEraseLineAt > 6000) {
                pb.lastEraseLineAt = now;
                if (Math.random() < 0.55) {
                  speakReactive('pencil', pickRandom(getFunnyLines().scribbleErasePencil), 2.1, 760);
                } else {
                  speakReactive('eraser', pickRandom(getFunnyLines().scribbleEraseEraser), 2.1, 420);
                }
              }
            }
            return remaining;
          });
        }
      } else if (d.target.kind === 'handout' && handoutRef.current) {
        const nextH = { ...handoutRef.current, x: nx, y: ny, vx: 0, vy: 0 };
        handoutRef.current = nextH;
        setHandout(nextH);
      }
    };

    const onUp = () => {
      const d = dragRef.current;
      if (!d) return;
      dragRef.current = null;

      const isQuickTap = d.movedDist < 10;
      const clampedVx = Math.max(-920, Math.min(920, d.velX));
      const clampedVy = Math.max(-920, Math.min(920, d.velY));

      if (d.target.kind === 'clock') {
        if (isQuickTap) {
          clockRef.current = { ...clockRef.current, isDragging: false };
          smackClockAway();
        } else {
          const flungHard = Math.hypot(clampedVx, clampedVy) > 200;
          clockRef.current = {
            ...clockRef.current,
            isDragging: false,
            vx: clampedVx,
            vy: clampedVy,
            vAngle: clampedVx * 0.28,
            isRinging: flungHard ? false : clockRef.current.isRinging,
            hushTimer: flungHard ? randRange(4.5, 7) : clockRef.current.hushTimer,
          };
          setClock(clockRef.current);
          if (flungHard) {
            soundEngine.playClockSmack();
            setDistractionsCleared((n) => n + 1);
            speakReactive('clock', pickRandom(getFunnyLines().clockFlung), 2.0, 560);
          } else {
            speakReactive('clock', pickRandom(getFunnyLines().clockPlacedGently), 1.9, 600);
          }
        }
      } else if (d.target.kind === 'pencil') {
        const tid = d.target.id;
        if (isQuickTap) {
          pencilsRef.current = pencilsRef.current.map((p) =>
            p.id === tid ? { ...p, isDragging: false } : p
          );
          flickPencilAway(tid);
        } else {
          soundEngine.playWoodClack(0.65);
          pencilsRef.current = pencilsRef.current.map((p) =>
            p.id === tid
              ? {
                  ...p,
                  isDragging: false,
                  vx: clampedVx,
                  vy: clampedVy,
                  vAngle: clampedVx * 0.35 + randRange(-90, 90),
                  restTimer: randRange(
                    diffRef.current.pencilIntervalSec[0],
                    diffRef.current.pencilIntervalSec[1]
                  ),
                }
              : p
          );
          setPencils([...pencilsRef.current]);
          if (Math.hypot(clampedVx, clampedVy) > 220) {
            setDistractionsCleared((n) => n + 1);
            speakReactive('pencil', pickRandom(getFunnyLines().pencilFlicked), 1.9, 800, tid);
          } else {
            speakReactive('pencil', pickRandom(getFunnyLines().pencilPlacedGently), 1.8, 700, tid);
          }
        }
      } else if (d.target.kind === 'eraser') {
        if (isQuickTap) {
          eraserRef.current = { ...eraserRef.current, isDragging: false };
          flickEraserAway();
        } else {
          soundEngine.playWoodClack(0.45);
          eraserRef.current = {
            ...eraserRef.current,
            isDragging: false,
            vx: clampedVx,
            vy: clampedVy,
            vAngle: clampedVx * 0.3,
            restTimer: randRange(
              diffRef.current.eraserIntervalSec[0],
              diffRef.current.eraserIntervalSec[1]
            ),
          };
          setEraser(eraserRef.current);
          if (Math.hypot(clampedVx, clampedVy) > 220) {
            speakReactive('eraser', pickRandom(getFunnyLines().eraserFlicked), 1.9, 450);
          } else {
            speakReactive('eraser', pickRandom(getFunnyLines().eraserPlacedGently), 1.8, 430);
          }
        }
      } else if (d.target.kind === 'handout' && handoutRef.current) {
        soundEngine.playPaperRustle(false);
        const side = handoutRef.current.x >= 0 ? 1 : -1;
        const nextH: LooseHandoutEntity = {
          ...handoutRef.current,
          isDragging: false,
          vx: isQuickTap ? side * randRange(660, 880) : clampedVx,
          vy: isQuickTap ? randRange(-260, -80) : clampedVy,
          vAngle: isQuickTap ? side * 260 : clampedVx * 0.25,
          lifeSec: isQuickTap || Math.hypot(clampedVx, clampedVy) > 240 ? 0.5 : handoutRef.current.lifeSec,
        };
        handoutRef.current = nextH;
        setHandout(nextH);
        if (isQuickTap || Math.hypot(clampedVx, clampedVy) > 240) {
          setDistractionsCleared((n) => n + 1);
        }
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [flickEraserAway, flickPencilAway, getFunnyLines, smackClockAway, speakReactive]);

  // Interactive handlers for classroom distractions
  const handleBonkCheater = useCallback(() => {
    const ch = cheaterRef.current;
    if (!ch || ch.phase === 'retreating') return;
    const cd = getClassroomData();
    soundEngine.playBonk();
    if (ch.hitsLeft <= 1) {
      const next: CheaterEntity = {
        ...ch,
        hitsLeft: 0,
        phase: 'retreating',
        speech: pickRandom(cd.cheaterRetreat),
        remainingSec: 0.45,
        shakeTimer: 0.22,
      };
      cheaterRef.current = next;
      setCheater(next);
      setDistractionsCleared((n) => n + 1);
      speakReactive(
        'clock',
        langRef.current === 'en' ? 'Totally got caught peeking!' : '今の完全にバレてたな',
        1.9,
        600
      );
    } else {
      const next: CheaterEntity = {
        ...ch,
        hitsLeft: ch.hitsLeft - 1,
        speech: pickRandom(cd.cheaterBonk),
        shakeTimer: 0.22,
      };
      cheaterRef.current = next;
      setCheater(next);
    }
  }, [getClassroomData, speakReactive]);

  const handleFlickFlyingPen = useCallback(() => {
    const fp = flyingPenRef.current;
    if (!fp || fp.phase === 'flicked') return;
    soundEngine.playWoodClack(0.9);
    soundEngine.playPenWhoosh();
    const dir = fp.speechSide === 'left' ? -1 : 1;
    const next: FlyingPenEntity = {
      ...fp,
      phase: 'flicked',
      vx: dir * 780,
      vy: randRange(-180, -40),
      vAngle: dir * 920,
      speech: pickRandom(getClassroomData().flyingPenFlick),
      lifeSec: 0.72,
    };
    flyingPenRef.current = next;
    setFlyingPen(next);
    setDistractionsCleared((n) => n + 1);
  }, [getClassroomData]);

  const handleDismissTeacherBubble = useCallback(
    (id: number) => {
      soundEngine.playShush();
      const cd = getClassroomData();
      const next = teacherBubblesRef.current.map((b) =>
        b.id === id
          ? { ...b, dismissed: true, dismissText: pickRandom(cd.teacherDismiss) }
          : b
      );
      teacherBubblesRef.current = next;
      setTeacherBubbles(next);
      if (next.every((b) => b.dismissed)) {
        teacherChatCleanupTimerRef.current = Math.min(teacherChatCleanupTimerRef.current, 1.3);
        setDistractionsCleared((n) => n + 1);
      }
    },
    [getClassroomData]
  );

  const handleNudgePatrol = useCallback(() => {
    const p = patrolRef.current;
    if (!p.active || p.hurrying) return;
    soundEngine.playFootstep();
    const next: PatrolShadowEntity = {
      ...p,
      hurrying: true,
      pauseTimer: 0,
      note:
        langRef.current === 'en'
          ? '(...Alright, next aisle)'
          : '（……よし、次の列に行くか）',
    };
    patrolRef.current = next;
    setPatrol(next);
  }, []);

  const handleDismissExtra = useCallback(
    (id: number) => {
      const target = extraEventsRef.current.find((it) => it.id === id);
      if (!target) return;
      if (target.kind === 'alien_abduct_lang') {
        soundEngine.playShush();
        showNotice(pickRandom(getExtraData().alienDismissLines), 1.8);
      } else if (target.kind === 'fly_buzz' || target.kind === 'spider_drop') {
        soundEngine.playBonk();
      } else if (target.kind === 'cat_paw') {
        soundEngine.playChatter(820, 2);
      } else if (target.kind === 'idol_concert') {
        soundEngine.playShush();
      } else {
        soundEngine.playPaperRustle(true);
      }
      const next = extraEventsRef.current.filter((it) => it.id !== id);
      extraEventsRef.current = next;
      setExtraEvents(next);
      setDistractionsCleared((n) => n + 1);
    },
    [getExtraData, showNotice]
  );

  const handleFlipPromptBack = useCallback(() => {
    const next = extraEventsRef.current.filter((it) => it.kind !== 'text_upside_down');
    if (next.length !== extraEventsRef.current.length) {
      soundEngine.playPaperRustle(true);
      extraEventsRef.current = next;
      setExtraEvents(next);
      setDistractionsCleared((n) => n + 1);
    }
  }, []);

  // Keyboard shortcuts (1-4 answer, Space pin paper, P/Esc pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gameStateRef.current === 'PLAYING') {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          setGameState('PAUSED');
          return;
        }
        if (e.key === ' ') {
          e.preventDefault();
          handlePinPaper();
          return;
        }
        if (['1', '2', '3', '4'].includes(e.key) && selectedChoice === null) {
          const row = Number(e.key) - 1;
          const origIdx = choiceOrder[row];
          if (typeof origIdx === 'number') handleSelectChoice(origIdx);
        }
      } else if (gameStateRef.current === 'PAUSED') {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          setGameState('PLAYING');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [choiceOrder, handlePinPaper, handleSelectChoice, selectedChoice]);

  // Main real-time physics & unpredictable distraction simulation loop
  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const cfg = diffRef.current;
      const ev = eventTimerRef.current;
      const chaos = chaosRef.current;
      const st = speechTimersRef.current;
      const { hw, hh } = getArenaHalfBounds();
      ev.phase += dt;
      setDisruptionPhase(ev.phase);

      // Decay funny speech bubbles cleanly
      if (st.clock > 0) {
        st.clock -= dt;
        if (st.clock <= 0) setClockSpeech(null);
      }
      if (st.eraser > 0) {
        st.eraser -= dt;
        if (st.eraser <= 0) setEraserSpeech(null);
      }
      if (st.paper > 0) {
        st.paper -= dt;
        if (st.paper <= 0) setPaperSpeech(null);
      }
      Object.keys(st.pencils).forEach((pid) => {
        if (st.pencils[pid] > 0) {
          st.pencils[pid] -= dt;
          if (st.pencils[pid] <= 0) {
            setPencilSpeeches((prev) => ({ ...prev, [pid]: null }));
          }
        }
      });

      // Thinking-time teasing & choice-dwelling commentary (works gently even early on!)
      const pb = playerBehaviorRef.current;
      const nowPerf = performance.now();
      if (selectedChoiceRef.current === null) {
        const elapsedQ = (Date.now() - questionStartRef.current) / 1000;
        if (
          pb.hoveredChoiceRow !== null &&
          nowPerf - pb.hoveredChoiceSince >= 2700 &&
          nowPerf - pb.lastHoverTeaseAt > 6800 &&
          nowPerf - pb.lastActionLineAt > 2000
        ) {
          pb.lastHoverTeaseAt = nowPerf;
          const isEn = langRef.current === 'en';
          const label = (isEn ? ['A', 'B', 'C', 'D'] : ['ア', 'イ', 'ウ', 'エ'])[pb.hoveredChoiceRow] ?? (isEn ? 'A' : 'ア');
          const dwellLines = isEn
            ? [
                `Sure about "${label}"? Really?`,
                `You’ve been staring at "${label}" forever`,
                `Frozen right over "${label}" again`,
                `"${label}" looks suspicious now, huh?`,
              ]
            : [
                `「${label}」でいいのか？ほんとに？`,
                `さっきから「${label}」じっと見てるな`,
                `「${label}」に置いたまま止まったぞ`,
                `その「${label}」、怪しく見えてきたでしょ`,
              ];
          speakReactive(Math.random() < 0.55 ? 'paper' : 'clock', pickRandom(dwellLines), 2.3);
        } else if (pb.thinkStage === 0 && elapsedQ >= 5.2 && nowPerf - pb.lastActionLineAt > 1800) {
          pb.thinkStage = 1;
          const speaker = Math.random() < 0.45 ? 'clock' : Math.random() < 0.75 ? 'pencil' : 'paper';
          speakReactive(speaker, pickRandom(getFunnyLines().thinkMild), 2.3);
        } else if (pb.thinkStage === 1 && elapsedQ >= 10.2 && nowPerf - pb.lastActionLineAt > 1800) {
          pb.thinkStage = 2;
          const speaker = Math.random() < 0.55 ? 'clock' : 'paper';
          speakReactive(speaker, pickRandom(getFunnyLines().thinkMedium), 2.5);
        } else if (pb.thinkStage === 2 && elapsedQ >= 16.0 && nowPerf - pb.lastActionLineAt > 1800) {
          pb.thinkStage = 3;
          const speaker = Math.random() < 0.5 ? 'clock' : Math.random() < 0.8 ? 'eraser' : 'pencil';
          speakReactive(speaker, pickRandom(getFunnyLines().thinkDeep), 2.6);
        }
      }

      // Spontaneous banter kept lighter so action complaints & thinking taunts shine
      st.randomChatter -= dt * (0.28 + chaos * 0.95);
      if (st.randomChatter <= 0 && !isPinnedRef.current && nowPerf - pb.lastActionLineAt > 2600) {
        st.randomChatter = randRange(4.2, 7.0);
        const speakerRoll = Math.random();
        const fl = getFunnyLines();
        if (chaos < 0.28) {
          if (speakerRoll < 0.5) sayClock(pickRandom(fl.clockMild), 2.1, 590);
          else if (pencilsRef.current[0]) sayPencil(pencilsRef.current[0].id, pickRandom(fl.pencilMild), 2.0, 720);
        } else {
          if (speakerRoll < 0.3) sayClock(pickRandom(fl.clockChaos), 2.3, 620);
          else if (speakerRoll < 0.55) sayPaper(pickRandom(fl.paperChaos), 2.3, 520);
          else if (speakerRoll < 0.8 && pencilsRef.current.length > 0) {
            const rp = pickRandom(pencilsRef.current);
            sayPencil(rp.id, pickRandom(fl.pencilChaos), 2.2, 740);
          } else {
            sayEraser(pickRandom(fl.eraserChaos), 2.2, 430);
          }
        }
      }

      // Toasts / banner decay
      if (ev.bannerRemaining > 0) {
        ev.bannerRemaining -= dt;
        if (ev.bannerRemaining <= 0) setEventBanner(null);
      }
      if (ev.toastRemaining > 0) {
        ev.toastRemaining -= dt;
        if (ev.toastRemaining <= 0) setTimeBonusToast(null);
      }

      // Pin countdown
      if (isPinnedRef.current) {
        pinTimerRef.current -= dt;
        if (pinTimerRef.current <= 0) {
          isPinnedRef.current = false;
          setIsPinned(false);
          setPinRemainingSec(0);
        } else {
          setPinRemainingSec(pinTimerRef.current);
        }
      }

      // 1. Timer countdown (rings cause 1.35x panic drain!)
      const c = clockRef.current;
      const drainRate = c.isRinging ? 1.35 : 1.0;
      remainingRef.current = Math.max(0, remainingRef.current - dt * drainRate);
      setRemainingSec(remainingRef.current);

      ev.tickAcc += dt;
      const tickInterval = remainingRef.current <= 15 ? 0.5 : 1.0;
      if (ev.tickAcc >= tickInterval) {
        ev.tickAcc = 0;
        soundEngine.playTick(remainingRef.current <= 20);
      }

      if (remainingRef.current <= 0) {
        finishExamRef.current('time_up');
        return;
      }

      // Global helper guaranteeing strictly <= maxConcurrent distractions for current difficulty
      const maxConcurrent = MAX_CONCURRENT_BY_DIFFICULTY[cfg.id];
      const countActiveAll = () =>
        (clockRef.current.isActive || clockRef.current.isRinging ? 1 : 0) +
        (pencilsRef.current.some((pp) => pp.isActive || pp.isScribbling) ? 1 : 0) +
        (eraserRef.current.isActive ? 1 : 0) +
        (ev.windRemaining > 0 ? 1 : 0) +
        (cheaterRef.current ? 1 : 0) +
        (flyingPenRef.current ? 1 : 0) +
        (teacherBubblesRef.current.some((b) => !b.dismissed) ? 1 : 0) +
        (handoutRef.current ? 1 : 0) +
        (patrolRef.current.active ? 1 : 0) +
        extraEventsRef.current.length;

      // 2. Unpredictable Window Wind Gust event (scales faster with chaos)
      ev.windNext -= dt * (0.45 + chaos * 1.15);
      if (ev.windNext <= 0) {
        if (countActiveAll() >= maxConcurrent) {
          ev.windNext = 2.5;
        } else {
        ev.windNext = randRange(
          cfg.id === 'survival' ? 10 : 14,
          cfg.id === 'survival' ? 16 : 24
        );
        ev.windRemaining = 1.9;
        setGustActive(true);
        soundEngine.playPaperRustle(false);
        showNotice('窓から突風が吹き込んだ', 2.0);
        if (chaos > 0.35) sayPaper(pickRandom(getFunnyLines().wind), 2.2, 500);
        if (!isPinnedRef.current) {
          sheetVelRef.current.x += randRange(-140, 140);
          sheetVelRef.current.y += randRange(-55, 55);
          sheetVelRef.current.angle += randRange(-7.5, 7.5);
        }
        // Scatter crumbs in the wind!
        setCrumbs((prev) =>
          prev
            .map((cr) => ({
              ...cr,
              x: cr.x + randRange(-12, 22),
              y: cr.y + randRange(-8, 12),
            }))
            .filter((cr) => cr.x > 0 && cr.x < 100 && cr.y > 0 && cr.y < 100)
        );
        }
      }
      if (ev.windRemaining > 0) {
        ev.windRemaining -= dt;
        if (ev.windRemaining <= 0) setGustActive(false);
      }

      // 3. Exam Sheet spring physics (settles gently after wind/bumps)
      const sp = sheetPosRef.current;
      const sv = sheetVelRef.current;
      if (isPinnedRef.current) {
        sp.x *= 0.7;
        sp.y *= 0.7;
        sp.angle *= 0.7;
        sp.curl = 0;
      } else {
        const gustPull = ev.windRemaining > 0 ? 1 : 0;
        const targetAngle = gustPull
          ? Math.sin(ev.phase * 5.2) * 3.1
          : disruptionModeRef.current === 'tilt'
          ? Math.sin(ev.phase * 1.1) * 1.9
          : -0.4;
        sv.x += (-sp.x * 16) * dt;
        sv.y += (-sp.y * 16) * dt;
        sv.angle += ((targetAngle - sp.angle) * 12) * dt;
        sv.x *= Math.pow(0.08, dt);
        sv.y *= Math.pow(0.08, dt);
        sv.angle *= Math.pow(0.1, dt);
        sp.x = Math.max(-44, Math.min(44, sp.x + sv.x * dt));
        sp.y = Math.max(-24, Math.min(24, sp.y + sv.y * dt));
        sp.angle = Math.max(-6, Math.min(6, sp.angle + sv.angle * dt));
        const targetCurl = gustPull ? 0.92 : disruptionModeRef.current === 'drift' ? 0.25 : 0;
        sp.curl += (targetCurl - sp.curl) * Math.min(1, dt * 4.5);
      }
      setSheetPose({ x: sp.x, y: sp.y, angle: sp.angle, curl: sp.curl });

      // 4. Unpredictable choice swapping & mid-question text disruption mutation
      if (!isPinnedRef.current && disruptionModeRef.current === 'swap') {
        ev.swapNext -= dt;
        if (ev.swapNext <= 0) {
          ev.swapNext = randRange(cfg.id === 'survival' ? 2.1 : 3.0, 4.4);
          setChoiceOrder((prev) => {
            const next = [...prev];
            const a = Math.floor(Math.random() * 4);
            const b = (a + 1 + Math.floor(Math.random() * 3)) % 4;
            [next[a], next[b]] = [next[b], next[a]];
            return next;
          });
          soundEngine.playPaperRustle(true);
        }
      }
      if (!isPinnedRef.current && cfg.id !== 'normal') {
        ev.mutateNext -= dt;
        if (ev.mutateNext <= 0) {
          ev.mutateNext = randRange(4.8, 7.2);
          const m = TEXT_MODES[Math.floor(Math.random() * TEXT_MODES.length)];
          setDisruptionMode(m);
        }
      }

      // 5. Clock physics & unpredictable stalking/hopping/ringing
      const nextClock = { ...clockRef.current };
      if (!nextClock.isDragging) {
        if (nextClock.hushTimer > 0) nextClock.hushTimer -= dt;

        // Trigger clock attack (gentle & rare early, hyperactive late!)
        if (!nextClock.isActive && !nextClock.isRinging && nextClock.hushTimer <= 0) {
          ev.clockNext -= dt * (0.35 + chaos * 1.45);
          if (ev.clockNext <= 0 && countActiveAll() < maxConcurrent) {
            const willRing = chaos > 0.22 && Math.random() < (0.35 + chaos * 0.6);
            nextClock.isActive = true;
            nextClock.isRinging = willRing;
            nextClock.ringElapsed = 0;
            // Stalk either toward the center exam question or player's cursor!
            const stalkCursor = Math.random() < 0.52;
            nextClock.targetX = stalkCursor
              ? Math.max(-220, Math.min(220, cursorRef.current.x + randRange(-30, 30)))
              : randRange(-175, 175);
            nextClock.targetY = stalkCursor
              ? Math.max(-135, Math.min(135, cursorRef.current.y + randRange(-25, 25)))
              : randRange(-110, 110);
            ev.clockHopping = chaos > 0.25 && Math.random() < 0.72;
            ev.clockNext = randRange(cfg.alarmIntervalSec[0], cfg.alarmIntervalSec[1]);
            if (willRing) sayClock(pickRandom(getFunnyLines().clockChaos), 2.4, 650);
            showNotice(willRing ? '時計が暴走して鳴り出した' : '時計が問題文の上へ這い寄る', 2.0);
          }
        }

        if (nextClock.isRinging) {
          nextClock.ringElapsed += dt;
          ev.alarmSound -= dt;
          if (ev.alarmSound <= 0) {
            ev.alarmSound = 0.34;
            soundEngine.playAlarmBurst();
          }
          // Periodic erratic hop jerk
          if (Math.random() < dt * 1.4) {
            nextClock.vx += randRange(-190, 190);
            nextClock.vy += randRange(-140, 140);
            ev.clockHopping = true;
          }
        }

        if (nextClock.isActive) {
          const dx = nextClock.targetX - nextClock.x;
          const dy = nextClock.targetY - nextClock.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 14) {
            const steer = cfg.clockSpeed;
            nextClock.vx += ((dx / dist) * steer - nextClock.vx) * Math.min(1, dt * 3.5);
            nextClock.vy += ((dy / dist) * steer - nextClock.vy) * Math.min(1, dt * 3.5);
            nextClock.vAngle = Math.sin(ev.phase * 7) * 28;
          } else {
            // Reached blocking spot — occasionally pick a new sneaky spot
            if (Math.random() < dt * 0.55) {
              nextClock.targetX = randRange(-210, 210);
              nextClock.targetY = randRange(-120, 120);
            }
            nextClock.vx *= Math.pow(0.05, dt);
            nextClock.vy *= Math.pow(0.05, dt);
          }
        } else {
          // Friction slide across wooden desk
          nextClock.vx *= Math.pow(0.06, dt);
          nextClock.vy *= Math.pow(0.06, dt);
          nextClock.vAngle *= Math.pow(0.08, dt);
        }

        nextClock.x += nextClock.vx * dt;
        nextClock.y += nextClock.vy * dt;
        nextClock.angle += nextClock.vAngle * dt;

        // Bounce cleanly off desk edges
        const bx = hw - 58;
        const by = hh - 64;
        if (nextClock.x < -bx) {
          nextClock.x = -bx;
          nextClock.vx = Math.abs(nextClock.vx) * 0.55;
          soundEngine.playWoodClack(0.5);
        } else if (nextClock.x > bx) {
          nextClock.x = bx;
          nextClock.vx = -Math.abs(nextClock.vx) * 0.55;
          soundEngine.playWoodClack(0.5);
        }
        if (nextClock.y < -by + 48) {
          nextClock.y = -by + 48;
          nextClock.vy = Math.abs(nextClock.vy) * 0.55;
        } else if (nextClock.y > by) {
          nextClock.y = by;
          nextClock.vy = -Math.abs(nextClock.vy) * 0.55;
        }

        // Hop shadow height
        if (ev.clockHopping && (nextClock.isActive || nextClock.isRinging)) {
          ev.clockHopPhase += dt * 7.5;
          setClockHop(Math.abs(Math.sin(ev.clockHopPhase)));
        } else {
          setClockHop((h) => (h > 0.02 ? h * 0.78 : 0));
        }
      }
      clockRef.current = nextClock;
      setClock(nextClock);

      // 6. Pencils physics, rolling, scribbling & desk nudges
      const arenaRect = arenaRef.current?.getBoundingClientRect();
      const sheetEl = arenaRef.current?.querySelector('[data-exam-sheet="true"]') as HTMLElement | null;
      const sheetRect = sheetEl ? sheetEl.getBoundingClientRect() : null;
      const paperW = sheetRect ? sheetRect.width : arenaRect ? Math.min(arenaRect.width * 0.92, 740) : 740;
      const paperH = sheetRect ? sheetRect.height : arenaRect ? Math.min(arenaRect.height * 0.72, 470) : 460;
      const arenaCenterX = arenaRect ? arenaRect.left + arenaRect.width / 2 : paperW / 2;
      const arenaCenterY = arenaRect ? arenaRect.top + arenaRect.height / 2 : paperH / 2;

      let strokesDirty = false;
      const addedPoints: Array<{ strokeId: number; x: number; y: number }> = [];

      const nextPencils = pencilsRef.current.map((orig) => {
        const p = { ...orig };
        if (p.isDragging) return p;

        if (!p.isActive && !p.isScribbling) {
          p.restTimer -= dt * (0.35 + chaos * 1.5);
          if (p.restTimer <= 0 && countActiveAll() < maxConcurrent) {
            const roll = Math.random();
            const mode: 'roll' | 'scribble' | 'nudge' =
              chaos < 0.25 ? 'roll' : roll < 0.5 ? 'scribble' : roll < 0.8 ? 'roll' : 'nudge';
            ev.pencilModes[p.id] = mode;
            p.isActive = true;
            p.targetX = randRange(-210, 210);
            p.targetY = randRange(-120, 130);
            if (mode === 'scribble') {
              p.isScribbling = true;
              p.scribbleTimer = randRange(2.2, 3.6);
              const sid = nextStrokeIdRef.current++;
              activeStrokeIdRef.current[p.id] = sid;
              setStrokes((prev) => [
                ...prev.slice(-9),
                { id: sid, points: [], opacity: 0.72, width: p.variant === '2b_navy' ? 1.15 : 0.75 },
              ]);
              sayPencil(p.id, pickRandom(getFunnyLines().pencilChaos), 2.3, 740);
              showNotice('鉛筆が問題用紙に落書きを始めた', 1.8);
            } else if (mode === 'nudge') {
              soundEngine.playWoodClack(0.45);
            }
          }
        }

        const pMode = ev.pencilModes[p.id] || 'roll';

        if (p.isScribbling) {
          p.scribbleTimer -= dt;
          // Erratic scribble curve across paper
          p.targetX += Math.sin(ev.phase * 5.2 + (p.id === 'p2' ? 2 : 0)) * 220 * dt;
          p.targetY += Math.cos(ev.phase * 6.8 + (p.id === 'p2' ? 1 : 0)) * 165 * dt;
          p.targetX = Math.max(-240, Math.min(240, p.targetX));
          p.targetY = Math.max(-145, Math.min(145, p.targetY));

          const dx = p.targetX - p.x;
          const dy = p.targetY - p.y;
          p.vx = dx * 4.5;
          p.vy = dy * 4.5;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.angle += (Math.sin(ev.phase * 8.5) * 45) * dt;

          // Compute sharpened tip coordinate in % of actual exam sheet
          const rad = (p.angle * Math.PI) / 180;
          const tipScreenX = arenaCenterX + p.x + Math.cos(rad) * 116;
          const tipScreenY = arenaCenterY + p.y + Math.sin(rad) * 116;
          const sx = sheetRect
            ? ((tipScreenX - sheetRect.left) / sheetRect.width) * 100
            : ((p.x + Math.cos(rad) * 116 + paperW / 2) / paperW) * 100;
          const sy = sheetRect
            ? ((tipScreenY - sheetRect.top) / sheetRect.height) * 100
            : ((p.y + Math.sin(rad) * 116 + paperH / 2) / paperH) * 100;
          const sid = activeStrokeIdRef.current[p.id];
          if (sid && sx >= 2 && sx <= 98 && sy >= 4 && sy <= 96) {
            addedPoints.push({ strokeId: sid, x: sx, y: sy });
            strokesDirty = true;
            ev.scratchSound -= dt;
            if (ev.scratchSound <= 0) {
              ev.scratchSound = 0.14;
              soundEngine.playPencilScratch(0.11, 0.06);
            }
          }

          if (p.scribbleTimer <= 0) {
            p.isScribbling = false;
            p.isActive = false;
            activeStrokeIdRef.current[p.id] = null;
            p.restTimer = randRange(cfg.pencilIntervalSec[0], cfg.pencilIntervalSec[1]);
          }
        } else if (p.isActive) {
          const dx = p.targetX - p.x;
          const dy = p.targetY - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 18) {
            const spd = pMode === 'nudge' ? 280 : 155;
            p.vx += ((dx / dist) * spd - p.vx) * Math.min(1, dt * 4);
            p.vy += ((dy / dist) * spd - p.vy) * Math.min(1, dt * 4);
            // Roll wobble on hexagonal sides
            p.vAngle = pMode === 'roll' ? 24 + Math.sin(ev.phase * 14) * 32 : 95;
          } else {
            if (pMode === 'nudge' && !isPinnedRef.current) {
              sheetVelRef.current.x += randRange(-110, 110);
              sheetVelRef.current.angle += randRange(-5, 5);
              soundEngine.playWoodClack(0.7);
            }
            p.isActive = false;
            p.restTimer = randRange(cfg.pencilIntervalSec[0], cfg.pencilIntervalSec[1]);
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.angle += p.vAngle * dt;
        } else {
          // Wooden desk friction
          p.vx *= Math.pow(0.08, dt);
          p.vy *= Math.pow(0.08, dt);
          p.vAngle *= Math.pow(0.09, dt);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.angle += p.vAngle * dt;
        }

        // Desk edge bounce
        const pxLimit = hw - 48;
        const pyLimit = hh - 42;
        if (p.x < -pxLimit) {
          p.x = -pxLimit;
          p.vx = Math.abs(p.vx) * 0.5;
        } else if (p.x > pxLimit) {
          p.x = pxLimit;
          p.vx = -Math.abs(p.vx) * 0.5;
        }
        if (p.y < -pyLimit + 48) {
          p.y = -pyLimit + 48;
          p.vy = Math.abs(p.vy) * 0.5;
        } else if (p.y > pyLimit) {
          p.y = pyLimit;
          p.vy = -Math.abs(p.vy) * 0.5;
        }

        // Object-to-object bump between flying pencil and clock!
        const cDist = Math.hypot(p.x - clockRef.current.x, p.y - clockRef.current.y);
        if (cDist < 72 && Math.hypot(p.vx, p.vy) > 190 && !clockRef.current.isDragging) {
          const nx = (clockRef.current.x - p.x) / Math.max(1, cDist);
          const ny = (clockRef.current.y - p.y) / Math.max(1, cDist);
          clockRef.current.vx += nx * 240;
          clockRef.current.vy += ny * 240;
          clockRef.current.isRinging = false;
          soundEngine.playWoodClack(0.8);
        }

        return p;
      });

      if (strokesDirty && addedPoints.length > 0) {
        setStrokes((prev) =>
          prev.map((s) => {
            const matches = addedPoints.filter((pt) => pt.strokeId === s.id);
            if (matches.length === 0) return s;
            return {
              ...s,
              points: [...s.points, ...matches.map((m) => ({ x: m.x, y: m.y }))].slice(-90),
            };
          })
        );
      }

      pencilsRef.current = nextPencils;
      setPencils(nextPencils);

      // 7. Eraser creeping & dropping realistic eraser shavings
      const er = { ...eraserRef.current };
      if (!er.isDragging) {
        if (!er.isActive) {
          er.restTimer -= dt * (0.3 + chaos * 1.4);
          if (er.restTimer <= 0 && countActiveAll() < maxConcurrent) {
            er.isActive = true;
            er.targetX = randRange(-210, 210);
            er.targetY = randRange(-75, 130);
            er.crumbTimer = 0.2;
            if (chaos > 0.3) sayEraser(pickRandom(getFunnyLines().eraserChaos), 2.1, 430);
          }
        }
        if (er.isActive) {
          const dx = er.targetX - er.x;
          const dy = er.targetY - er.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 14) {
            er.vx += ((dx / dist) * 110 - er.vx) * Math.min(1, dt * 3.8);
            er.vy += ((dy / dist) * 110 - er.vy) * Math.min(1, dt * 3.8);
            er.vAngle = Math.sin(ev.phase * 10) * 55;
            er.crumbTimer -= dt;
            if (er.crumbTimer <= 0) {
              er.crumbTimer = randRange(0.28, 0.5);
              const cxPct = ((er.x + paperW / 2) / paperW) * 100;
              const cyPct = ((er.y + paperH / 2) / paperH) * 100;
              if (cxPct > 6 && cxPct < 94 && cyPct > 12 && cyPct < 92) {
                setCrumbs((prev) => [
                  ...prev.slice(-26),
                  {
                    id: nextCrumbIdRef.current++,
                    x: cxPct + randRange(-4, 4),
                    y: cyPct + randRange(-4, 4),
                    size: randRange(4.2, 6.8),
                    angle: randRange(0, 180),
                    stretch: randRange(1.4, 2.7),
                    opacity: randRange(0.75, 0.94),
                  },
                ]);
              }
            }
          } else {
            er.isActive = false;
            er.restTimer = randRange(cfg.eraserIntervalSec[0], cfg.eraserIntervalSec[1]);
          }
        } else {
          er.vx *= Math.pow(0.06, dt);
          er.vy *= Math.pow(0.06, dt);
          er.vAngle *= Math.pow(0.08, dt);
        }
        er.x = Math.max(-hw + 44, Math.min(hw - 44, er.x + er.vx * dt));
        er.y = Math.max(-hh + 58, Math.min(hh - 36, er.y + er.vy * dt));
        er.angle += er.vAngle * dt;
      }
      eraserRef.current = er;
      setEraser(er);

      // 8. Huge classroom & surreal distraction pool (39 total; capped per difficulty)
      nextClassroomEventRef.current -= dt * (0.85 + chaos * 1.25);
      if (nextClassroomEventRef.current <= 0 && countActiveAll() < maxConcurrent) {
        const corePool = ['cheater', 'flying_pen', 'teacher_chat', 'handout', 'patrol'];
        const fullPool = [...corePool, ...EXTRA_KINDS];
        const candidates = fullPool.filter(
          (k) =>
            k !== lastClassroomKindRef.current &&
            !recentExtraKindsRef.current.includes(k) &&
            !extraEventsRef.current.some((ex) => ex.kind === k)
        );
        const picked = pickRandom(candidates.length > 0 ? candidates : fullPool);
        lastClassroomKindRef.current = picked;
        recentExtraKindsRef.current = [...recentExtraKindsRef.current.slice(-6), picked];
        nextClassroomEventRef.current =
          cfg.id === 'survival'
            ? randRange(2.0, 3.6)
            : cfg.id === 'hard'
              ? randRange(3.6, 6.0)
              : randRange(6.5, 10.5);

        const cd = getClassroomData();
        const ed = getExtraData();
        if (picked === 'cheater' && !cheaterRef.current) {
          const side: 'left' | 'right' = Math.random() < 0.5 ? 'left' : 'right';
          const ch: CheaterEntity = {
            id: nextClassroomIdRef.current++,
            side,
            yPct: randRange(42, 62),
            hitsLeft: 2,
            maxHits: 2,
            phase: 'peeking',
            speech: pickRandom(cd.cheaterPeek),
            remainingSec: 8.5,
            shakeTimer: 0,
            hasGlasses: Math.random() < 0.45,
          };
          cheaterRef.current = ch;
          setCheater(ch);
          soundEngine.playChatter(460, 3);
          showNotice('友達が顔を突っ込んでカンニングしている', 2.4);
        } else if (picked === 'flying_pen' && !flyingPenRef.current) {
          const fromLeft = Math.random() < 0.5;
          const startX = fromLeft ? -hw - 120 : hw + 120;
          const startY = randRange(-140, 80);
          const fp: FlyingPenEntity = {
            id: nextClassroomIdRef.current++,
            x: startX,
            y: startY,
            vx: 0,
            vy: 0,
            angle: randRange(0, 360),
            vAngle: fromLeft ? 1050 : -1050,
            targetX: randRange(-130, 130),
            targetY: randRange(-75, 95),
            phase: 'flying',
            speech: pickRandom(cd.flyingPenLaunch),
            speechSide: fromLeft ? 'left' : 'right',
            lifeSec: 9.0,
            color: pickRandom(['blue', 'red', 'silver']),
          };
          flyingPenRef.current = fp;
          setFlyingPen(fp);
          soundEngine.playPenWhoosh();
          showNotice('隣の席からペンが飛んできた', 2.3);
        } else if (picked === 'teacher_chat' && teacherBubblesRef.current.length === 0) {
          const pair = pickRandom(cd.teacherChatPairs);
          const baseId = nextClassroomIdRef.current++;
          nextClassroomIdRef.current += 2;
          const bubbles: TeacherChatBubble[] = [
            {
              id: baseId,
              speakerLabel: pair.a.speaker,
              text: pair.a.text,
              xPct: randRange(36, 46),
              yPct: randRange(36, 44),
              side: 'left',
              dismissed: false,
            },
            {
              id: baseId + 1,
              speakerLabel: pair.b.speaker,
              text: pair.b.text,
              xPct: randRange(54, 65),
              yPct: randRange(56, 65),
              side: 'right',
              dismissed: false,
            },
          ];
          teacherBubblesRef.current = bubbles;
          setTeacherBubbles(bubbles);
          teacherChatCleanupTimerRef.current = 8.5;
          soundEngine.playMurmur(true);
          setTimeout(() => soundEngine.playMurmur(false), 320);
          showNotice('先生たちが近くで談笑し始めた', 2.4);
        } else if (picked === 'handout' && !handoutRef.current) {
          const f = pickRandom(cd.handouts);
          const h: LooseHandoutEntity = {
            id: nextClassroomIdRef.current++,
            title: f.title,
            subtitle: f.subtitle,
            body: f.body,
            x: randRange(-115, 115),
            y: randRange(-75, 55),
            angle: randRange(-11, 11),
            vx: 0,
            vy: 0,
            vAngle: 0,
            isDragging: false,
            lifeSec: 11.0,
          };
          handoutRef.current = h;
          setHandout(h);
          soundEngine.playPaperRustle(false);
          showNotice(
            langRef.current === 'en'
              ? `"${f.title}" fluttered onto your desk`
              : `「${f.title}」が飛んできた`,
            2.2
          );
        } else if (picked === 'patrol' && !patrolRef.current.active) {
          const nextPatrol: PatrolShadowEntity = {
            active: true,
            xPct: -18,
            pauseTimer: 0,
            note: null,
            hurrying: false,
          };
          patrolRef.current = nextPatrol;
          setPatrol(nextPatrol);
          soundEngine.playFootstep();
          showNotice('見回りの先生の影が近づいている', 2.0);
        } else if (EXTRA_KINDS.includes(picked as ExtraDistractionKind)) {
          const ek = picked as ExtraDistractionKind;
          const id = nextClassroomIdRef.current++;
          let text = '';
          let secondaryText: string | undefined;
          let targetChoiceIdx: number | undefined;
          let cloneCount: number | undefined;
          let remaining = randRange(7.5, 11.0);

          if (ek === 'alien_abduct_lang') {
            text = pickRandom(ed.alienLines);
            soundEngine.playChatter(980, 5);
            remaining = 11.5;
          } else if (ek === 'choice_multiply') {
            targetChoiceIdx = Math.floor(Math.random() * 4);
            cloneCount = Math.random() < 0.5 ? 2 : 3;
            text = pickRandom(ed.choiceMultiplyBrags);
            soundEngine.playShush();
            remaining = 10.5;
          } else if (ek === 'choice_monologue') {
            targetChoiceIdx = Math.floor(Math.random() * 4);
            text = pickRandom(ed.choiceMonologues);
            soundEngine.playChatter(460, 4);
            remaining = 9.5;
          } else if (ek === 'sticky_note') {
            const sn = pickRandom(ed.stickyNotes);
            text = sn.body;
            secondaryText = sn.title;
            soundEngine.playPaperRustle(true);
          } else if (ek === 'school_pa') {
            text = pickRandom(ed.schoolPaAnnouncements);
            soundEngine.playSchoolChime(true);
            remaining = 9.0;
          } else if (ek === 'paper_plane') {
            text = pickRandom(ed.paperPlaneNotes);
            soundEngine.playPenWhoosh();
          } else if (ek === 'fake_timer_panic') {
            text = pickRandom(ed.fakeTimerLines);
            soundEngine.playAlarmBurst();
            remaining = 5.8;
          } else if (ek === 'sleepy_eyelids' || ek === 'foggy_glasses') {
            soundEngine.playPaperRustle(false);
            remaining = 6.5;
          } else if (ek === 'cat_paw') {
            soundEngine.playChatter(860, 2);
          } else if (ek === 'confetti_premature' || ek === 'ruler_slap') {
            soundEngine.playWoodClack(0.8);
          } else if (ek === 'idol_concert') {
            text = pickRandom(ed.idolLines);
            secondaryText = pickRandom(ed.idolChants);
            targetChoiceIdx = Math.floor(Math.random() * 100);
            soundEngine.playIdolFanfare();
            remaining = 11.5;
          } else {
            soundEngine.playPaperRustle(true);
          }

          const newItem: ExtraDistractionItem = {
            id,
            kind: ek,
            xPct: randRange(30, 70),
            yPct: randRange(30, 68),
            angle: randRange(-14, 14),
            remainingSec: remaining,
            text,
            secondaryText,
            targetChoiceIdx,
            cloneCount,
          };
          const nextExtras = [...extraEventsRef.current, newItem];
          extraEventsRef.current = nextExtras;
          setExtraEvents(nextExtras);
          showNotice(
            ed.allNotices[ek] ||
              (langRef.current === 'en' ? 'Something jumped onto your desk' : '何かが邪魔しに来た'),
            2.2
          );
        }
      }

      // Tick active Cheater
      if (cheaterRef.current) {
        const ch = { ...cheaterRef.current };
        ch.remainingSec -= dt;
        if (ch.shakeTimer > 0) ch.shakeTimer = Math.max(0, ch.shakeTimer - dt);
        if (ch.remainingSec <= 0) {
          if (ch.phase === 'peeking') {
            ch.phase = 'retreating';
            ch.remainingSec = 0.45;
            ch.speech =
              langRef.current === 'en' ? 'Whatever, I’ll just guess...' : 'もういいや、勘で書こ…';
            cheaterRef.current = ch;
            setCheater(ch);
          } else {
            cheaterRef.current = null;
            setCheater(null);
          }
        } else {
          cheaterRef.current = ch;
          setCheater(ch);
        }
      }

      // Tick active FlyingSpinPen
      if (flyingPenRef.current) {
        const fp = { ...flyingPenRef.current };
        fp.lifeSec -= dt;
        if (fp.phase === 'flying') {
          const dx = fp.targetX - fp.x;
          const dy = fp.targetY - fp.y;
          fp.x += dx * Math.min(1, dt * 6.5);
          fp.y += dy * Math.min(1, dt * 6.5);
          fp.angle += fp.vAngle * dt;
          if (Math.hypot(dx, dy) < 12) {
            fp.phase = 'resting';
            fp.vAngle *= 0.25;
            soundEngine.playWoodClack(0.85);
            if (!isPinnedRef.current) {
              sheetVelRef.current.angle += randRange(-3, 3);
            }
          }
        } else if (fp.phase === 'resting') {
          fp.angle += fp.vAngle * dt;
          fp.vAngle *= Math.pow(0.06, dt);
        } else {
          fp.x += fp.vx * dt;
          fp.y += fp.vy * dt;
          fp.angle += fp.vAngle * dt;
        }
        if (fp.lifeSec <= 0) {
          flyingPenRef.current = null;
          setFlyingPen(null);
        } else {
          flyingPenRef.current = fp;
          setFlyingPen(fp);
        }
      }

      // Tick Teacher chat bubbles
      if (teacherBubblesRef.current.length > 0) {
        teacherChatCleanupTimerRef.current -= dt;
        if (teacherChatCleanupTimerRef.current <= 0) {
          teacherBubblesRef.current = [];
          setTeacherBubbles([]);
        }
      }

      // Tick LooseHandout physics
      if (handoutRef.current) {
        const h = { ...handoutRef.current };
        if (!h.isDragging) {
          h.lifeSec -= dt;
          h.x += h.vx * dt;
          h.y += h.vy * dt;
          h.angle += h.vAngle * dt;
          h.vx *= Math.pow(0.08, dt);
          h.vy *= Math.pow(0.08, dt);
          h.vAngle *= Math.pow(0.1, dt);
        }
        if (h.lifeSec <= 0) {
          handoutRef.current = null;
          setHandout(null);
        } else {
          handoutRef.current = h;
          setHandout(h);
        }
      }

      // Tick Patrolling Teacher shadow
      if (patrolRef.current.active) {
        const p = { ...patrolRef.current };
        if (p.pauseTimer > 0 && !p.hurrying) {
          p.pauseTimer -= dt;
          if (p.pauseTimer <= 0) {
            p.note = null;
          }
        } else {
          const speed = p.hurrying ? 38 : 13.5;
          p.xPct += speed * dt;
          patrolStepAccRef.current += dt;
          if (patrolStepAccRef.current >= (p.hurrying ? 0.36 : 0.72)) {
            patrolStepAccRef.current = 0;
            soundEngine.playFootstep();
          }
          if (!p.hurrying && p.note === null && Math.abs(p.xPct - 50) < 3) {
            p.pauseTimer = 3.0;
            p.note = pickRandom(getClassroomData().patrolNotes);
          }
        }
        if (p.xPct > 125) {
          const resetP: PatrolShadowEntity = {
            active: false,
            xPct: -25,
            pauseTimer: 0,
            note: null,
            hurrying: false,
          };
          patrolRef.current = resetP;
          setPatrol(resetP);
        } else {
          patrolRef.current = p;
          setPatrol(p);
        }
      }

      // Tick ExtraDistractions timers
      if (extraEventsRef.current.length > 0) {
        let dirty = false;
        const nextExtras = extraEventsRef.current
          .map((it) => {
            const rem = it.remainingSec - dt;
            if (rem <= 0) dirty = true;
            return { ...it, remainingSec: rem };
          })
          .filter((it) => it.remainingSec > 0);
        if (dirty) {
          extraEventsRef.current = nextExtras;
          setExtraEvents(nextExtras);
        } else {
          extraEventsRef.current = nextExtras;
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [gameState, getArenaHalfBounds, getClassroomData, getExtraData, getFunnyLines, sayClock, sayEraser, sayPaper, sayPencil, showNotice, speakReactive]);

  // Cleanup pending timeouts on unmount
  useEffect(() => {
    return () => {
      if (nextAdvanceTimeoutRef.current) {
        window.clearTimeout(nextAdvanceTimeoutRef.current);
      }
    };
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const t = UI_TEXT[lang];
  const currentDifficulty = DIFFICULTY_CONFIGS[selectedDifficulty];
  const currentSubjectMeta =
    SUBJECT_OPTIONS.find((s) => s.id === selectedSubject) ?? SUBJECT_OPTIONS[0];
  const currentSubjectHeader =
    selectedDifficulty === 'entrance'
      ? lang === 'en'
        ? ENTRANCE_SUBJECT_HEADERS_EN[selectedSubject]
        : ENTRANCE_SUBJECT_HEADERS[selectedSubject]
      : lang === 'en'
        ? SUBJECT_LABELS_EN[selectedSubject].headerLabel
        : currentSubjectMeta.headerLabel;
  const currentQuestion = questions[qIndex];

  const formattedClockHud = `${String(Math.floor(remainingSec / 60)).padStart(2, '0')}:${String(
    Math.floor(remainingSec % 60)
  ).padStart(2, '0')}`;

  return (
    <div
      ref={arenaRef}
      className={`relative w-screen h-screen overflow-hidden select-none bg-[#2b2117] ${
        clock.isRinging && gameState === 'PLAYING' ? 'animate-desk-shake' : ''
      }`}
    >
      {/* Photorealistic top-down Japanese school classroom wooden desk */}
      <img
        src="/src/assets/images/desk_wood_surface_1798114161986.jpg"
        alt={lang === 'en' ? 'Wooden school desk' : '学校の木の机'}
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover select-none"
      />
      {/* Natural directional window light & soft room shadow vignette */}
      <div className="pointer-events-none absolute inset-0 classroom-sunlight" />

      {/* Subtle sweeping curtain breeze shadow during window gust events */}
      {gustActive && (
        <div
          className="pointer-events-none absolute inset-0 z-45 transition-opacity duration-500"
          style={{
            background:
              'linear-gradient(115deg, rgba(255,250,235,0.28) 0%, rgba(255,250,235,0.06) 35%, rgba(25,18,12,0.16) 65%, rgba(255,250,235,0) 100%)',
          }}
        />
      )}

      {/* Minimal Top HUD (single row, uncluttered, crisp contrast over wood) */}
      {gameState === 'PLAYING' || gameState === 'PAUSED' ? (
        <header className="relative z-50 flex items-center justify-between gap-4 px-4 sm:px-6 h-12 bg-[#1c1611]/86 backdrop-blur-sm border-b border-[#f5efe2]/15 text-[#f4efe4]">
          <span className="font-exam-serif text-sm sm:text-base font-bold tracking-[0.06em] whitespace-nowrap shrink-0">
            {t.appTitle}
          </span>

          <div className="flex items-center gap-2.5 sm:gap-4 text-xs sm:text-[13px] font-mono-tabular whitespace-nowrap overflow-hidden">
            <span>{t.hudQuestion(qIndex + 1, questions.length)}</span>
            <span aria-hidden="true" className="text-[#a89f8d]">·</span>
            <span
              className={`font-bold ${
                remainingSec <= 15 || clock.isRinging ? 'text-[#fca5a5]' : 'text-[#fef9ec]'
              }`}
            >
              {t.hudTime(formattedClockHud)}
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-[#a89f8d]">·</span>
            <span className="hidden sm:inline">{t.hudScore(score)}</span>
            <span aria-hidden="true" className="hidden sm:inline text-[#a89f8d]">·</span>
            <span
              className={`hidden sm:inline font-medium ${
                chaosLevel >= 0.72
                  ? 'text-[#fca5a5]'
                  : chaosLevel >= 0.44
                  ? 'text-[#fde68a]'
                  : 'text-[#d6cfc2]'
              }`}
            >
              {t.hudChaos(lang === 'en' ? CHAOS_STAGE_EN(chaosLevel) : getChaosStageLabel(chaosLevel))}
            </span>
            <span aria-hidden="true" className="hidden lg:inline text-[#a89f8d]">·</span>
            <span className="hidden lg:inline text-[#d6cfc2]">
              {t.hudActive(
                (clock.isActive || clock.isRinging ? 1 : 0) +
                  (pencils.some((pp) => pp.isActive || pp.isScribbling) ? 1 : 0) +
                  (eraser.isActive ? 1 : 0) +
                  (gustActive ? 1 : 0) +
                  (cheater ? 1 : 0) +
                  (flyingPen ? 1 : 0) +
                  (teacherBubbles.some((b) => !b.dismissed) ? 1 : 0) +
                  (handout ? 1 : 0) +
                  (patrol.active ? 1 : 0) +
                  extraEvents.length,
                MAX_CONCURRENT_BY_DIFFICULTY[selectedDifficulty]
              )}
            </span>
            {combo >= 2 && (
              <>
                <span aria-hidden="true" className="hidden md:inline text-[#a89f8d]">·</span>
                <span className="hidden md:inline text-[#fcd34d] font-bold">{t.hudStreak(combo)}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              aria-label={lang === 'ja' ? 'Switch to English' : '日本語に切り替え'}
              className="inline-flex items-center gap-1 px-2 h-8 rounded-[2px] text-[11px] font-bold tracking-wide hover:bg-white/15 transition-colors cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'ja' ? 'EN' : '日本語'}</span>
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={
                lang === 'en'
                  ? muted
                    ? 'Unmute audio'
                    : 'Mute audio'
                  : muted
                  ? '音をオンにする'
                  : '音をオフにする'
              }
              className="inline-flex items-center justify-center w-8 h-8 rounded-[2px] hover:bg-white/15 transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setGameState(gameState === 'PAUSED' ? 'PLAYING' : 'PAUSED')}
              aria-label={
                lang === 'en'
                  ? gameState === 'PAUSED'
                    ? 'Resume exam'
                    : 'Pause exam'
                  : gameState === 'PAUSED'
                  ? '再開する'
                  : '一時停止'
              }
              className="inline-flex items-center justify-center w-8 h-8 rounded-[2px] hover:bg-white/15 transition-colors cursor-pointer"
            >
              {gameState === 'PAUSED' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                if (nextAdvanceTimeoutRef.current) {
                  window.clearTimeout(nextAdvanceTimeoutRef.current);
                  nextAdvanceTimeoutRef.current = null;
                }
                setGameState('TITLE_MENU');
              }}
              aria-label={t.backToTitleBtn}
              className="inline-flex items-center justify-center w-8 h-8 rounded-[2px] hover:bg-white/15 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>
      ) : null}

      {/* TITLE SCREEN */}
      {gameState === 'TITLE_MENU' && (
        <TitleScreen
          lang={lang}
          selectedSubject={selectedSubject}
          selectedDifficulty={selectedDifficulty}
          highScores={highScores}
          muted={muted}
          onToggleLang={toggleLang}
          onSelectSubject={setSelectedSubject}
          onSelectDifficulty={setSelectedDifficulty}
          onToggleMute={toggleMute}
          onStart={startExam}
        />
      )}

      {/* ACTIVE EXAM DESK */}
      {(gameState === 'PLAYING' || gameState === 'PAUSED') && currentQuestion && (
        <main
          onClick={(e) => {
            if (gameStateRef.current !== 'PLAYING') return;
            if (e.target !== e.currentTarget) return;
            const now = performance.now();
            if (now - playerBehaviorRef.current.lastDeskClickAt > 5500) {
              playerBehaviorRef.current.lastDeskClickAt = now;
              speakReactive('clock', pickRandom(getFunnyLines().deskClick), 2.0, 595);
            }
          }}
          className="relative flex items-center justify-center w-full h-[calc(100vh-3rem)] px-3"
        >
          {/* Brief unobtrusive floating notice for unpredictable events */}
          {(eventBanner || timeBonusToast) && (
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-1.5">
              {eventBanner && (
                <div className="inline-flex items-center gap-1.5 rounded-[2px] bg-[#1e1712]/88 border border-[#f5efe2]/20 px-3 py-1 text-xs font-medium text-[#f9f3e6] shadow-md whitespace-nowrap">
                  {gustActive && <Wind className="w-3.5 h-3.5 text-[#fde68a]" />}
                  <span>{eventBanner}</span>
                </div>
              )}
              {timeBonusToast && (
                <div className="rounded-[2px] bg-[#7f1d1d]/92 px-3 py-1 text-xs font-bold text-[#fef2f2] shadow whitespace-nowrap font-mono-tabular">
                  {timeBonusToast}
                </div>
              )}
            </div>
          )}

          {/* Central Exam Sheet */}
          <ExamSheet
            lang={lang}
            question={currentQuestion}
            questionIndex={qIndex}
            totalQuestions={questions.length}
            subjectHeader={currentSubjectHeader}
            selectedChoice={selectedChoice}
            isFeedbackCorrect={isFeedbackCorrect}
            sheetOffsetX={sheetPose.x}
            sheetOffsetY={sheetPose.y}
            sheetAngle={sheetPose.angle}
            cornerCurl={sheetPose.curl}
            isPinned={isPinned}
            pinRemainingSec={pinRemainingSec}
            disruptionMode={disruptionMode}
            disruptionPhase={disruptionPhase}
            disruptionStrength={disruptionStrength}
            choiceOrder={choiceOrder}
            choiceDodgeOffsets={choiceDodgeOffsets}
            promptDodgeOffset={promptDodgeOffset}
            crumbs={crumbs}
            strokes={strokes}
            isDefocused={clock.isRinging && clock.ringElapsed > 2.2}
            chaosLevel={chaosLevel}
            paperSpeech={paperSpeech}
            alienPrompt={
              extraEvents.some((ex) => ex.kind === 'alien_abduct_lang')
                ? toAlienLanguage(currentQuestion.prompt)
                : null
            }
            upsideDownPrompt={extraEvents.some((ex) => ex.kind === 'text_upside_down')}
            paperAccordion={extraEvents.some((ex) => ex.kind === 'paper_accordion')}
            choiceMultiply={(() => {
              const cm = extraEvents.find((ex) => ex.kind === 'choice_multiply');
              if (!cm || typeof cm.targetChoiceIdx !== 'number') return null;
              return {
                id: cm.id,
                origIdx: cm.targetChoiceIdx,
                cloneCount: cm.cloneCount ?? 2,
                line: cm.text,
              };
            })()}
            choiceMonologue={(() => {
              const cm = extraEvents.find((ex) => ex.kind === 'choice_monologue');
              if (!cm || typeof cm.targetChoiceIdx !== 'number') return null;
              return {
                id: cm.id,
                origIdx: cm.targetChoiceIdx,
                line: cm.text,
              };
            })()}
            idolConcert={(() => {
              const ic = extraEvents.find((ex) => ex.kind === 'idol_concert');
              if (!ic) return null;
              return {
                id: ic.id,
                line: ic.text,
                chant: ic.secondaryText ?? (lang === 'en' ? '\\WOO!/' : '＼フゥー！／'),
                wordSeed: ic.targetChoiceIdx ?? ic.id,
              };
            })()}
            onSelectChoice={handleSelectChoice}
            onPinPaper={handlePinPaper}
            onHoverChoice={handleHoverChoice}
            onLeaveChoice={handleLeaveChoice}
            onHoverPrompt={handleHoverPrompt}
            onSweepPoint={handleSweepPoint}
            onDismissExtra={handleDismissExtra}
            onFlipPromptBack={handleFlipPromptBack}
          />

          {/* Interactive Physical Desk Props */}
          <DeskClock
            clock={clock}
            remainingSec={remainingSec}
            totalSec={currentDifficulty.totalTimeSec}
            hopHeight={clockHop}
            speech={clockSpeech}
            onPointerDown={(e) => beginDrag({ kind: 'clock' }, e)}
            onDoubleClick={(e) => {
              e.stopPropagation();
              smackClockAway();
            }}
          />

          {pencils.map((p) => (
            <DeskPencil
              key={p.id}
              pencil={p}
              speech={pencilSpeeches[p.id]}
              onPointerDown={(e) => beginDrag({ kind: 'pencil', id: p.id }, e)}
              onClick={(e) => e.stopPropagation()}
            />
          ))}

          <DeskEraser
            eraser={eraser}
            speech={eraserSpeech}
            onPointerDown={(e) => beginDrag({ kind: 'eraser' }, e)}
            onClick={(e) => e.stopPropagation()}
          />

          {/* Interactive Classroom Distractions (Cheating friend, flying pen, teacher chat, handout, patrol shadow) */}
          <ClassroomDistractions
            lang={lang}
            cheater={cheater}
            flyingPen={flyingPen}
            teacherBubbles={teacherBubbles}
            handout={handout}
            patrol={patrol}
            onBonkCheater={handleBonkCheater}
            onFlickFlyingPen={handleFlickFlyingPen}
            onDismissTeacherBubble={handleDismissTeacherBubble}
            onHandoutPointerDown={(e) => beginDrag({ kind: 'handout' }, e)}
            onNudgePatrol={handleNudgePatrol}
          />

          {/* 23 Extra Surreal Distractions (Alien language, fly, ink, plane, chalk, sticky note, cat paw, etc.) */}
          <ExtraDistractions
            lang={lang}
            items={extraEvents}
            phase={disruptionPhase}
            onDismiss={handleDismissExtra}
          />

          {/* Pause Overlay */}
          {gameState === 'PAUSED' && (
            <div className="absolute inset-0 z-60 flex items-center justify-center bg-[#18120c]/58 backdrop-blur-[2px]">
              <div className="paper-elevation rounded-[2px] bg-[#f6f2e9] border border-[#2c2620] px-8 py-7 text-center max-w-xs w-[90%]">
                <h3 className="font-exam-serif text-xl font-bold text-[#1c1a17]">{t.pauseTitle}</h3>
                <p className="text-xs text-[#574f44] mt-2">{t.pauseDesc}</p>
                <div className="mt-5 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setGameState('PLAYING')}
                    className="w-full py-2.5 rounded-[2px] bg-[#b91c1c] hover:bg-[#991b1b] text-sm font-bold text-white cursor-pointer"
                  >
                    {t.resumeBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setGameState('TITLE_MENU')}
                    className="w-full py-2.5 rounded-[2px] border border-[#2d2924]/50 bg-white/75 hover:bg-[#e8e1d2] text-sm font-medium text-[#1c1a17] cursor-pointer"
                  >
                    {t.backToTitleBtn}
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      )}

      {/* RESULT SHEET */}
      {gameState === 'GAME_OVER' && (
        <ResultSheet
          lang={lang}
          records={records}
          difficulty={currentDifficulty}
          totalQuestions={questions.length || currentDifficulty.questionCount}
          subjectHeader={currentSubjectHeader}
          remainingSec={remainingSec}
          distractionsCleared={distractionsCleared}
          maxCombo={maxCombo}
          finalScore={score}
          isNewBest={isNewBest}
          previousBest={highScores[`${selectedDifficulty}_${selectedSubject}`]}
          endReason={endReason}
          onRetry={startExam}
          onChangeMode={() => setGameState('TITLE_MENU')}
        />
      )}
    </div>
  );
}
