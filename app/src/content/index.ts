import type { Chapter } from '../lib/types';
import { lec1 } from './lec1';
import { lec2 } from './lec2';
import { lec3 } from './lec3';
import { lec4 } from './lec4';
import { lec5 } from './lec5';
import { lec6 } from './lec6';
import { lec7 } from './lec7';

export const CHAPTERS: Chapter[] = [lec1, lec2, lec3, lec4, lec5, lec6, lec7];
export const CHAPTER_MAP: Record<string, Chapter> = Object.fromEntries(CHAPTERS.map((c) => [c.id, c]));
