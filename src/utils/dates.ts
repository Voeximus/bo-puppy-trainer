const DAY_NAMES_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export function toLocalDateISO(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDateISO(dateISO: string): Date {
  const [y, m, d] = dateISO.split('-').map((n) => Number(n));
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDaysISO(dateISO: string, days: number): string {
  const date = parseLocalDateISO(dateISO);
  date.setDate(date.getDate() + days);
  return toLocalDateISO(date);
}

export function subtractDaysISO(dateISO: string, days: number): string {
  return addDaysISO(dateISO, -days);
}

/**
 * Returns Monday "YYYY-MM-DD" of the ISO week containing `dateISO`.
 */
export function getWeekStartISO(dateISO: string = toLocalDateISO()): string {
  const date = parseLocalDateISO(dateISO);
  const jsDay = date.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const offsetToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  date.setDate(date.getDate() + offsetToMonday);
  return toLocalDateISO(date);
}

export interface WeekDayInfo {
  dateISO: string;
  dayShort: string;
  dayNumber: number;
  isToday: boolean;
}

export function getWeekDays(
  weekStartISO: string,
  todayISO: string = toLocalDateISO()
): WeekDayInfo[] {
  return DAY_NAMES_SHORT.map((dayShort, idx) => {
    const dateISO = addDaysISO(weekStartISO, idx);
    const parsed = parseLocalDateISO(dateISO);
    return {
      dateISO,
      dayShort,
      dayNumber: parsed.getDate(),
      isToday: dateISO === todayISO,
    };
  });
}

export function formatWeekRangeLabel(weekStartISO: string): string {
  const start = parseLocalDateISO(weekStartISO);
  const end = parseLocalDateISO(addDaysISO(weekStartISO, 6));
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
  const startStr = start.toLocaleDateString('en-US', opts);
  const endStr = end.toLocaleDateString('en-US', opts);
  return `${startStr} – ${endStr}`;
}

export function calculateAgeInWeeks(
  birthDateISO: string,
  referenceDateISO: string = toLocalDateISO()
): { weeks: number; remainingDays: number } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDateISO)) {
    return { weeks: 13, remainingDays: 0 };
  }
  const birth = parseLocalDateISO(birthDateISO);
  const ref = parseLocalDateISO(referenceDateISO);
  const diffMs = Math.max(0, ref.getTime() - birth.getTime());
  const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return {
    weeks: Math.floor(totalDays / 7),
    remainingDays: totalDays % 7,
  };
}

export function formatClockMMSS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatTime12h(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(':');
  const h = Number(hRaw);
  const m = Number(mRaw);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}
