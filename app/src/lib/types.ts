// ---------- content model ----------
export type Depth = 'eli10' | 'student' | 'engineer' | 'professor';

export interface ConceptDepths {
  eli10: string;
  student: string;
  engineer: string;
  professor: string;
}

export type Block =
  | { t: 'p'; md: string }
  | { t: 'h'; text: string }
  | { t: 'concept'; id: string; title: string; depths: ConceptDepths }
  | { t: 'math'; tex: string }
  | { t: 'derivation'; id: string; title: string; intro?: string; steps: { tex: string; why: string }[]; assumptions?: string[] }
  | { t: 'example'; id: string; title: string; statement: string; steps: { text: string; tex?: string }[]; answer: string; source?: string }
  | { t: 'sim'; id: string; caption?: string }
  | { t: 'anim'; id: string; caption?: string }
  | { t: 'callout'; kind: 'why' | 'warning' | 'insight' | 'whatif'; title: string; md: string }
  | { t: 'table'; head: string[]; rows: string[][] }
  | { t: 'list'; items: string[]; ordered?: boolean };

export interface Section {
  id: string;
  title: string;
  blocks: Block[];
}

export interface QuizQuestion {
  id: string;
  prompt: string; // md with $tex$
  options: string[];
  correct: number;
  explanation: string;
  conceptTag: string;
}

export interface Chapter {
  id: string; // 'lec1'..'lec7'
  num: number;
  title: string;
  subtitle: string;
  minutes: number;
  color: string;
  icon: string;
  objectives: string[];
  sections: Section[];
  quiz: QuizQuestion[];
  formulaIds: string[];
  summary: string[];
  examTips: string[];
  commonMistakes: { mistake: string; fix: string }[];
  topics: TopicId[]; // practice topics covered
}

// ---------- formulas ----------
export interface FormulaVar {
  sym: string; // tex
  name: string;
  unit: string;
}
export interface Formula {
  id: string;
  chapter: string;
  name: string;
  tex: string;
  meaning: string;
  vars: FormulaVar[];
  assumptions: string[];
  interpretation: string;
  limitations: string[];
  mistakes: string[];
  related: string[]; // formula ids
  derivationOf?: string; // derivation block id
  calc?: FormulaCalc;
}
export interface FormulaCalc {
  inputs: { key: string; label: string; unit: string; def: number; min?: number; max?: number }[];
  compute: (v: Record<string, number>) => { steps: { label: string; tex?: string; value: string }[]; result: string };
}

// ---------- practice / questions ----------
export type TopicId =
  | 'mosfet-dc' | 'bjt-dc' | 'small-signal'
  | 'current-mirrors' | 'gain-cell' | 'cascode'
  | 'diff-pair' | 'multistage'
  | 'db-stc' | 'freq-response'
  | 'opamp-basic' | 'opamp-apps'
  | 'filters' | 'oscillators' | 'timer-555';

export interface TopicMeta {
  id: TopicId;
  name: string;
  chapter: string;
  short: string;
}

export interface QStep {
  prompt: string; // md
  answer: number;
  unit: string;
  tolerance: number; // relative, e.g. 0.03
  hint: string;
  explanation: string; // shown after answer, md
  misconceptions?: { value: number; tol: number; msg: string }[];
}

export interface GenQuestion {
  qid: string;
  topic: TopicId;
  difficulty: 1 | 2 | 3;
  title: string;
  prompt: string; // md with tex
  given?: string[]; // list of given values (md)
  steps: QStep[];
  takeaway: string;
  marks: number;
  choice?: { options: string[]; correct: number; explanation: string }; // conceptual MCQ questions
}

// ---------- persistence ----------
export interface MistakeRecord {
  id: string;
  ts: number;
  topic: TopicId;
  qTitle: string;
  stepPrompt: string;
  yourAnswer: string;
  correctAnswer: string;
  note: string; // classification message
  resolved: boolean;
}

export interface SrsCard {
  id: string;
  reps: number;
  ef: number;
  intervalDays: number;
  due: number; // ts
  lapses: number;
}

export interface TopicMastery {
  attempts: number;
  correct: number;
  ewma: number; // 0..1
  streak: number;
  lastTs: number;
}

export interface ExamRecord {
  id: string;
  ts: number;
  mode: 'standard' | 'professor' | 'challenge';
  totalMarks: number;
  score: number;
  durationSec: number;
  perTopic: Partial<Record<TopicId, { got: number; of: number }>>;
}

export interface DayStat {
  date: string; // YYYY-MM-DD
  seconds: number;
  questions: number;
  correct: number;
}

export interface AppState {
  settings: { theme: 'dark' | 'light'; depth: Depth; name: string };
  readSections: Record<string, boolean>; // `${chapterId}/${sectionId}`
  quizBest: Record<string, number>; // chapterId -> pct
  mastery: Partial<Record<TopicId, TopicMastery>>;
  mistakes: MistakeRecord[];
  srs: Record<string, SrsCard>;
  exams: ExamRecord[];
  days: Record<string, DayStat>;
  totalQuestions: number;
  totalCorrect: number;
}
