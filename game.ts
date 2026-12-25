export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type SubjectId = 'mixed' | 'math' | 'japanese' | 'science_social' | 'english';

export type DifficultyId = 'normal' | 'hard' | 'survival' | 'entrance';

export type TextDisruptionMode =
  | 'none'
  | 'drift'
  | 'tilt'
  | 'jitter'
  | 'dodge'
  | 'swap'
  | 'blur_blink'
  | 'dance';

export interface SpeechLine {
  text: string;
  id: number;
}

export interface Question {
  id: string;
  subject: Exclude<SubjectId, 'mixed'>;
  subjectLabel: string;
  prompt: string;
  subText?: string;
  choices: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  sourceNote?: string;
}

export interface AnsweredRecord {
  question: Question;
  selectedIndex: number;
  isCorrect: boolean;
  timeTakenSec: number;
}

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  shortDesc: string;
  questionCount: number;
  totalTimeSec: number;
  pencilCount: number;
  clockSpeed: number;
  alarmIntervalSec: [number, number];
  pencilIntervalSec: [number, number];
  eraserIntervalSec: [number, number];
  textDisruptionChance: number;
  choiceDodgeStrength: number;
  wrongTimePenaltySec: number;
  streakTimeBonusSec: number;
  useEntranceBank?: boolean;
}

export interface DeskVec {
  x: number; // normalized percentage 0..100 of arena width
  y: number; // normalized percentage 0..100 of arena height
}

export interface ClockEntity {
  x: number; // px relative to arena center
  y: number;
  vx: number;
  vy: number;
  angle: number; // deg
  vAngle: number;
  isActive: boolean; // wandering onto sheet
  isRinging: boolean;
  ringElapsed: number;
  hushTimer: number; // cooldown after player hits/moves it
  isDragging: boolean;
  targetX: number;
  targetY: number;
}

export interface PencilEntity {
  id: string;
  variant: 'hb_green' | '2b_navy';
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  isActive: boolean; // rolling / scribbling across paper
  isScribbling: boolean;
  scribbleTimer: number;
  restTimer: number;
  isDragging: boolean;
  targetX: number;
  targetY: number;
  lastTipX: number;
  lastTipY: number;
}

export interface EraserEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  isActive: boolean;
  restTimer: number;
  crumbTimer: number;
  isDragging: boolean;
  targetX: number;
  targetY: number;
}

export interface EraserCrumb {
  id: number;
  x: number; // % of paper width (0..100)
  y: number; // % of paper height (0..100)
  size: number;
  angle: number;
  stretch: number;
  opacity: number;
}

export interface GraphiteStroke {
  id: number;
  points: Array<{ x: number; y: number }>; // normalized 0..100 of arena or paper
  opacity: number;
  width: number;
}

export interface SavedHighScore {
  score: number;
  accuracy: number;
  rank: string;
  date: string;
}

export type HighScoreMap = Partial<Record<`${DifficultyId}_${SubjectId}`, SavedHighScore>>;

export interface CheaterEntity {
  id: number;
  side: 'left' | 'right';
  yPct: number; // % from top of arena
  hitsLeft: number;
  maxHits: number;
  phase: 'peeking' | 'retreating';
  speech: string;
  remainingSec: number;
  shakeTimer: number;
  hasGlasses: boolean;
}

export interface FlyingPenEntity {
  id: number;
  x: number; // px relative to arena center
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  targetX: number;
  targetY: number;
  phase: 'flying' | 'resting' | 'flicked';
  speech: string | null;
  speechSide: 'left' | 'right';
  lifeSec: number;
  color: 'blue' | 'red' | 'silver';
}

export interface TeacherChatBubble {
  id: number;
  speakerLabel: string;
  text: string;
  xPct: number; // % relative to exam arena
  yPct: number;
  side: 'left' | 'right';
  dismissed: boolean;
  dismissText?: string;
}

export interface LooseHandoutEntity {
  id: number;
  title: string;
  subtitle: string;
  body: string;
  x: number; // px relative to arena center
  y: number;
  angle: number;
  vx: number;
  vy: number;
  vAngle: number;
  isDragging: boolean;
  lifeSec: number;
}

export interface PatrolShadowEntity {
  active: boolean;
  xPct: number; // -20 .. 120
  pauseTimer: number;
  note: string | null;
  hurrying: boolean;
}

export type ExtraDistractionKind =
  | 'alien_abduct_lang'
  | 'choice_multiply'
  | 'choice_monologue'
  | 'text_upside_down'
  | 'paper_accordion'
  | 'fly_buzz'
  | 'spilled_ink'
  | 'paper_plane'
  | 'chalk_cloud'
  | 'sticky_note'
  | 'magnifier_giant'
  | 'coffee_ring'
  | 'sleepy_eyelids'
  | 'cat_paw'
  | 'spider_drop'
  | 'sun_glare'
  | 'school_pa'
  | 'foggy_glasses'
  | 'giant_thumb'
  | 'clip_rain'
  | 'fake_timer_panic'
  | 'confetti_premature'
  | 'ruler_slap'
  | 'idol_concert';

export interface ExtraDistractionItem {
  id: number;
  kind: ExtraDistractionKind;
  xPct: number; // 15..85
  yPct: number; // 18..82
  angle: number;
  remainingSec: number;
  text: string;
  secondaryText?: string;
  targetChoiceIdx?: number; // for choice_multiply / choice_monologue
  cloneCount?: number; // for choice_multiply
  hitsLeft?: number;
}


