import { DifficultyId, SubjectId } from '../types/game';

export type Language = 'ja' | 'en';

export const LANG_STORAGE_KEY = 'distracted_exam_lang_v1';

export function loadSavedLanguage(): Language {
  try {
    const raw = localStorage.getItem(LANG_STORAGE_KEY);
    return raw === 'en' ? 'en' : 'ja';
  } catch {
    return 'ja';
  }
}

export function saveLanguage(lang: Language) {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore storage quota errors
  }
}

export const SUBJECT_LABELS_EN: Record<SubjectId, { label: string; headerLabel: string }> = {
  mixed: { label: 'All', headerLabel: 'Mixed (Core General Knowledge)' },
  math: { label: 'Math', headerLabel: 'Math (Algebra & Geometry)' },
  japanese: { label: 'Reading', headerLabel: 'Reading (Vocabulary & Idioms)' },
  science_social: { label: 'Sci & Soc', headerLabel: 'Science & Social Studies' },
  english: { label: 'Grammar', headerLabel: 'Grammar & Usage' },
};

export const ENTRANCE_SUBJECT_HEADERS_EN: Record<SubjectId, string> = {
  mixed: 'Mixed (Selective University Entrance)',
  math: 'Math (Selective University Entrance)',
  japanese: 'Reading (Selective University Entrance)',
  science_social: 'Science & Social Studies (Entrance)',
  english: 'Grammar (Selective University Entrance)',
};

export const DIFFICULTY_LABELS_EN: Record<DifficultyId, { label: string; shortDesc: string }> = {
  normal: {
    label: 'Regular Exam',
    shortDesc: '12 Qs · 75s · Calm opening, mildly restless end',
  },
  hard: {
    label: 'Final Exam',
    shortDesc: '14 Qs · 68s · It probably won’t stay calm late',
  },
  survival: {
    label: '3rd Retake',
    shortDesc: '18 Qs · 62s · No silence remains in this room',
  },
  entrance: {
    label: 'Entrance Exam',
    shortDesc: '15 Qs · 85s · Hard questions, zero time to hesitate',
  },
};

export const CHAOS_STAGE_EN = (level: number): string => {
  if (level < 0.22) return 'Calm';
  if (level < 0.44) return 'Restless';
  if (level < 0.68) return 'Rowdy';
  if (level < 0.86) return 'Wild';
  return 'Chaos';
};

export const NOTICE_MAP_EN: Record<string, string> = {
  '窓から突風が吹き込んだ': 'A gust of wind blew through the window',
  '時計が暴走して鳴り出した': 'The alarm clock went wild and started ringing',
  '時計が問題文の上へ這い寄る': 'The clock is creeping over the question',
  '鉛筆が問題用紙に落書きを始めた': 'A pencil started scribbling on the sheet',
  '友達が顔を突っ込んでカンニングしている': 'A classmate is peeking right over your sheet',
  '隣の席からペンが飛んできた': 'A neighbor’s spinning pen flew onto your desk',
  '先生たちが近くで談笑し始めた': 'Teachers started chatting right beside you',
  '見回りの先生の影が近づいている': 'A patrolling teacher’s shadow is approaching',
  '「保健だより」が飛んできた': 'A Health Bulletin fluttered onto your sheet',
  '「学年通信」が飛んできた': 'A Grade Notice fluttered onto your sheet',
  '「落とし物のお知らせ」が飛んできた': 'A Lost & Found flyer fluttered over',
  '「図書室だより」が飛んできた': 'A Library Bulletin fluttered over',
};

export const UI_TEXT = {
  ja: {
    appTitle: '妨害期末試験',
    eraHeader: '令和X年度 · 特別実力考査',
    aboutBtn: 'ゲームについて',
    aboutBody:
      '通常・学年末考査・再々追試は中学〜高校序盤レベルの常識問題、一般選抜は大学入試水準の問題です。最初は平和ですが、進むにつれて時計や鉛筆、消しゴムがしゃべり出し、文字が踊り出します。',
    aboutControls:
      '邪魔な文房具やプリントは掴んで退かす · 覗き込む友達は押して追い返す · 飛んできたペンは投げ返す · 先生の吹き出しはクリックで払う · 「紙を押さえる（Space）」で全員おとなしくなる',
    subjectLabel: '受験科目',
    difficultyLabel: '試験難易度',
    selectedTag: '選択中',
    startBtn: '試験開始',
    qUnit: '問',
    secUnit: '秒',
    bestLabel: '最高',
    ptsUnit: '点',
    hudQuestion: (i: number, n: number) => `第 ${i}/${n} 問`,
    hudTime: (t: string) => `残り ${t}`,
    hudScore: (s: number) => `得点 ${s}`,
    hudChaos: (c: string) => `騒動 ${c}`,
    hudActive: (a: number, max: number) => `妨害 ${a}/${max}`,
    hudStreak: (c: number) => `連続 ${c}`,
    sheetHeaderKicker: '定期考査',
    sheetTitle: '問題用紙兼解答用紙',
    sheetMetaQ: '問題',
    sheetMetaSubj: '科目',
    qBadge: (i: number) => `問${i}`,
    pinPaper: '紙を押さえる',
    pinActive: (s: number) => `固定中 ${s}秒`,
    footerDefault: '邪魔な時計や鉛筆は掴んで退かせます',
    footerCrumbs: (n: number) => `消しカス ${n}`,
    footerRightDefault: '解答は 1 つ選択',
    correctTag: '正解',
    wrongTag: '誤答',
    cloneHint: '分身（押して消す）',
    monologueHint: '（クリックで黙らせる）',
    idolEndHint: 'クリックでライブ終了',
    pauseTitle: '試験を一時停止中',
    pauseDesc: '問題用紙と時計はそのまま待機しています。',
    resumeBtn: '再開する',
    backToTitleBtn: 'タイトルに戻る',
    resultTimeUp: '終業チャイム（時間切れ）',
    resultComplete: '採点完了',
    resultTitle: '答案返却・採点結果',
    resultTotalScore: '総合得点',
    resultNewBest: '自己最高更新',
    resultAccuracy: '正答',
    resultRemaining: '残り時間',
    resultAvg: '平均',
    resultCleared: '妨害排除',
    resultStreak: '最大連続',
    resultEmpty: '解答された問題はありませんでした。',
    resultCorrect: '正解：',
    resultYours: 'あなたの解答：',
    resultChangeMode: '科目を選び直す',
    resultRetry: 'もう一度受験する',
    resultShareX: 'Xで共有',
    resultCopy: 'コピー',
    resultCopied: 'コピー済み',
    resultPaperAlt: '採点済み答案用紙',
    choiceLabels: ['ア', 'イ', 'ウ', 'エ'],
    modeLabels: {
      dance: '文字が踊り狂っている',
      drift: '問題文が滑っている',
      tilt: '印刷が傾いている',
      dodge: '文字が逃げている',
      swap: '選択肢が入れ替わる',
      jitter: '文字が震えている',
      blur_blink: 'ピントがぼやけている',
    } as Record<string, string>,
  },
  en: {
    appTitle: 'Distracted Final Exam',
    eraHeader: 'Year X · Special Assessment',
    aboutBtn: 'About',
    aboutBody:
      'Regular, Final, and 3rd Retake use junior-to-early-high-school common knowledge. Entrance Exam features tough university-level questions. It starts calm, then stationery talks back, letters dance, and classroom chaos breaks loose.',
    aboutControls:
      'Drag/flick stationery & flyers away · Tap peeking classmates to shove them back · Flick flying pens back · Click teacher bubbles to shush · Pin Paper (Space) calms the sheet',
    subjectLabel: 'Subject',
    difficultyLabel: 'Difficulty',
    selectedTag: 'Selected',
    startBtn: 'Start Exam',
    qUnit: ' Qs',
    secUnit: 's',
    bestLabel: 'Best',
    ptsUnit: ' pts',
    hudQuestion: (i: number, n: number) => `Q ${i}/${n}`,
    hudTime: (t: string) => `Time ${t}`,
    hudScore: (s: number) => `Score ${s}`,
    hudChaos: (c: string) => `Chaos ${c}`,
    hudActive: (a: number, max: number) => `Active ${a}/${max}`,
    hudStreak: (c: number) => `Streak ${c}`,
    sheetHeaderKicker: 'Term Exam',
    sheetTitle: 'Question & Answer Sheet',
    sheetMetaQ: 'Question',
    sheetMetaSubj: 'Subject',
    qBadge: (i: number) => `Q${i}`,
    pinPaper: 'Pin Paper',
    pinActive: (s: number) => `Pinned ${s}s`,
    footerDefault: 'Drag or click moving stationery away',
    footerCrumbs: (n: number) => `Crumbs ${n}`,
    footerRightDefault: 'Select 1 answer',
    correctTag: 'Correct',
    wrongTag: 'Wrong',
    cloneHint: 'Clone (click to dismiss)',
    monologueHint: '(click to hush)',
    idolEndHint: 'Click idol to end show',
    pauseTitle: 'Exam Paused',
    pauseDesc: 'Your sheet and clock are waiting.',
    resumeBtn: 'Resume',
    backToTitleBtn: 'Back to Title',
    resultTimeUp: 'Final Bell (Time Up)',
    resultComplete: 'Grading Complete',
    resultTitle: 'Graded Exam Sheet',
    resultTotalScore: 'Total Score',
    resultNewBest: 'New Best',
    resultAccuracy: 'Accuracy',
    resultRemaining: 'Time Left',
    resultAvg: 'Avg',
    resultCleared: 'Cleared',
    resultStreak: 'Best Streak',
    resultEmpty: 'No questions were answered.',
    resultCorrect: 'Answer: ',
    resultYours: 'Yours: ',
    resultChangeMode: 'Change Mode',
    resultRetry: 'Retake Exam',
    resultShareX: 'Share on X',
    resultCopy: 'Copy',
    resultCopied: 'Copied',
    resultPaperAlt: 'Graded exam paper',
    choiceLabels: ['A', 'B', 'C', 'D'],
    modeLabels: {
      dance: 'Letters are dancing wildly',
      drift: 'Prompt is sliding around',
      tilt: 'Print is tilting',
      dodge: 'Text is dodging cursor',
      swap: 'Choices are swapping',
      jitter: 'Letters are trembling',
      blur_blink: 'Vision going blurry',
    } as Record<string, string>,
  },
};
