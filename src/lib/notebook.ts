import AsyncStorage from '@react-native-async-storage/async-storage';

import { vine, type Vine } from './watercolor';

export const COLORS = [
  '#3fa34d', '#f2c230', '#e2483d', '#f28c28', '#ec6fa6', '#8e5bd0',
  '#3a7bd5', '#1fa79b', '#9acd32', '#9b6a43', '#5bc0eb', '#8a8a8a',
];
export const DEFAULT_COLORS = ['#3fa34d', '#f2c230', '#e2483d'];
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MAX_COLORS = 5;
export const MAX_NAME = 60;

export type Habit = { id: string; name: string; colors: string[]; marks: Record<string, string> };
export type Book = { v: 4; year: number; next: number; habits: Habit[] };

const KEY = 'habitbook.v2';

const pad = (n: number) => String(n).padStart(2, '0');
export const dayKey = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
export const daysIn = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
export function today() {
  const n = new Date();
  const t = { y: n.getFullYear(), m: n.getMonth(), d: n.getDate() };
  return { ...t, key: dayKey(t.y, t.m, t.d) };
}
export type Today = ReturnType<typeof today>;

const isColor = (c: unknown): c is string => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);

export const emptyBook = (): Book => ({ v: 4, year: today().y, next: 1, habits: [] });

/** Accepts only well-formed saved data, so a damaged save never crashes the app. */
export function validate(raw: unknown): Book | null {
  const s = raw as Partial<Book> | null;
  if (!s || !Array.isArray(s.habits)) return null;
  const habits = s.habits
    .filter((h) => h && h.id && typeof h.name === 'string')
    .map((h) => {
      const colors = (Array.isArray(h.colors) ? h.colors : []).filter(isColor).slice(0, MAX_COLORS);
      const marks: Record<string, string> = {};
      for (const k in h.marks ?? {}) if (/^\d{4}-\d\d-\d\d$/.test(k) && isColor(h.marks[k])) marks[k] = h.marks[k];
      return { id: String(h.id), name: h.name.slice(0, MAX_NAME), colors: colors.length ? colors : [...DEFAULT_COLORS], marks };
    });
  return {
    v: 4,
    year: Number.isInteger(s.year) ? (s.year as number) : today().y,
    next: Number.isInteger(s.next) ? (s.next as number) : habits.length + 1,
    habits,
  };
}

export async function loadBook(): Promise<Book> {
  try {
    const t = await AsyncStorage.getItem(KEY);
    return (t && validate(JSON.parse(t))) || emptyBook();
  } catch {
    return emptyBook();
  }
}

export function saveBook(b: Book) {
  AsyncStorage.setItem(KEY, JSON.stringify(b)).catch(() => {});
}

/** Every run of 3+ days of one color down a month column becomes a vine. */
export function streaks(h: Habit, year: number): Vine[] {
  const out: Vine[] = [];
  for (let m = 0; m < 12; m++) {
    const n = daysIn(year, m);
    let d = 1;
    while (d <= n) {
      const c = h.marks[dayKey(year, m, d)];
      if (!c) {
        d++;
        continue;
      }
      let e = d;
      while (e < n && h.marks[dayKey(year, m, e + 1)] === c) e++;
      if (e - d >= 2) out.push(vine(h.id + year + m + d, m, d, e, c));
      d = e + 1;
    }
  }
  return out;
}
