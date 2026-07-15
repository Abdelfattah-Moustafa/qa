import { useSyncExternalStore } from 'react';
import type { AppState, Depth, ExamRecord, MistakeRecord, SrsCard, TopicId } from './types';
import { todayKey } from './format';

const KEY = 'eed311.state.v1';

function defaultState(): AppState {
  return {
    settings: { theme: (document.documentElement.dataset.theme as 'dark' | 'light') || 'dark', depth: 'student', name: '' },
    readSections: {},
    quizBest: {},
    mastery: {},
    mistakes: [],
    srs: {},
    exams: [],
    days: {},
    totalQuestions: 0,
    totalCorrect: 0,
  };
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return { ...defaultState(), ...parsed, settings: { ...defaultState().settings, ...parsed.settings } };
  } catch {
    return defaultState();
  }
}

let state: AppState = load();
const listeners = new Set<() => void>();
let saveTimer: ReturnType<typeof setTimeout> | null = null;

function persist() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full/unavailable */ }
  }, 250);
}

export function getState(): AppState {
  return state;
}

export function setState(updater: (s: AppState) => AppState) {
  state = updater(state);
  persist();
  listeners.forEach((l) => l());
}

export function useAppState(): AppState {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    () => state,
  );
}

// ---------- actions ----------
export function setTheme(theme: 'dark' | 'light') {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('eed311.theme', theme); } catch { /* ignore */ }
  setState((s) => ({ ...s, settings: { ...s.settings, theme } }));
}

export function setDepth(depth: Depth) {
  setState((s) => ({ ...s, settings: { ...s.settings, depth } }));
}

export function markSectionRead(chapterId: string, sectionId: string) {
  const k = `${chapterId}/${sectionId}`;
  if (state.readSections[k]) return;
  setState((s) => ({ ...s, readSections: { ...s.readSections, [k]: true } }));
}

export function recordQuizScore(chapterId: string, pctScore: number) {
  setState((s) => ({
    ...s,
    quizBest: { ...s.quizBest, [chapterId]: Math.max(s.quizBest[chapterId] ?? 0, pctScore) },
  }));
}

/** EWMA mastery update; difficulty-weighted */
export function recordAttempt(topic: TopicId, correct: boolean, difficulty: 1 | 2 | 3 = 1) {
  const day = todayKey();
  setState((s) => {
    const m = s.mastery[topic] ?? { attempts: 0, correct: 0, ewma: 0.25, streak: 0, lastTs: 0 };
    const alpha = 0.18 + 0.06 * difficulty;
    const target = correct ? Math.min(1, 0.7 + 0.15 * difficulty) : 0;
    const next = {
      attempts: m.attempts + 1,
      correct: m.correct + (correct ? 1 : 0),
      ewma: m.ewma + alpha * (target - m.ewma),
      streak: correct ? m.streak + 1 : 0,
      lastTs: Date.now(),
    };
    const d = s.days[day] ?? { date: day, seconds: 0, questions: 0, correct: 0 };
    return {
      ...s,
      mastery: { ...s.mastery, [topic]: next },
      totalQuestions: s.totalQuestions + 1,
      totalCorrect: s.totalCorrect + (correct ? 1 : 0),
      days: { ...s.days, [day]: { ...d, questions: d.questions + 1, correct: d.correct + (correct ? 1 : 0) } },
    };
  });
}

export function addMistake(rec: Omit<MistakeRecord, 'id' | 'ts' | 'resolved'>) {
  setState((s) => ({
    ...s,
    mistakes: [
      { ...rec, id: `mk${Date.now()}${Math.floor(Math.random() * 1e4)}`, ts: Date.now(), resolved: false },
      ...s.mistakes,
    ].slice(0, 500),
  }));
}

export function resolveMistake(id: string) {
  setState((s) => ({
    ...s,
    mistakes: s.mistakes.map((m) => (m.id === id ? { ...m, resolved: true } : m)),
  }));
}

export function clearMistakes() {
  setState((s) => ({ ...s, mistakes: [] }));
}

export function saveSrsCard(card: SrsCard) {
  setState((s) => ({ ...s, srs: { ...s.srs, [card.id]: card } }));
}

export function addExam(rec: ExamRecord) {
  setState((s) => ({ ...s, exams: [rec, ...s.exams].slice(0, 100) }));
}

export function addStudySeconds(seconds: number) {
  const day = todayKey();
  setState((s) => {
    const d = s.days[day] ?? { date: day, seconds: 0, questions: 0, correct: 0 };
    return { ...s, days: { ...s.days, [day]: { ...d, seconds: d.seconds + seconds } } };
  });
}

export function resetAll() {
  state = defaultState();
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  listeners.forEach((l) => l());
}

// ---------- derived helpers ----------
export function masteryOf(s: AppState, topic: TopicId): number {
  return s.mastery[topic]?.ewma ?? 0;
}

/** suggest a difficulty for the topic based on mastery */
export function suggestDifficulty(s: AppState, topic: TopicId): 1 | 2 | 3 {
  const m = masteryOf(s, topic);
  const streak = s.mastery[topic]?.streak ?? 0;
  if (m > 0.72 || streak >= 4) return 3;
  if (m > 0.4) return 2;
  return 1;
}

export function studyStreak(s: AppState): number {
  let streak = 0;
  const d = new Date();
  for (;;) {
    const k = todayKey(d);
    const day = s.days[k];
    if (day && (day.seconds > 60 || day.questions > 0)) {
      streak++;
      d.setDate(d.getDate() - 1);
    } else if (streak === 0 && k === todayKey()) {
      // today not yet studied — check yesterday to keep streak alive
      d.setDate(d.getDate() - 1);
      const y = s.days[todayKey(d)];
      if (!y || (y.seconds <= 60 && y.questions === 0)) break;
    } else break;
  }
  return streak;
}

export function examReadiness(s: AppState, allTopics: TopicId[]): number {
  if (allTopics.length === 0) return 0;
  let sum = 0;
  for (const t of allTopics) {
    const m = s.mastery[t];
    if (!m) continue;
    const conf = Math.min(1, m.attempts / 6); // need volume, not just luck
    sum += m.ewma * (0.5 + 0.5 * conf);
  }
  const quizAvg = Object.values(s.quizBest).reduce((a, b) => a + b, 0) / Math.max(1, Object.keys(s.quizBest).length);
  const base = sum / allTopics.length;
  return Math.min(1, base * 0.75 + (Object.keys(s.quizBest).length ? quizAvg / 100 : 0) * 0.25);
}
