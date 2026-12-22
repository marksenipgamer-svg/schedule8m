import { DAY_NAMES } from '../data/defaultSchedule';
import type {
  BellTime,
  DateOverride,
  DayNumber,
  EngineSnapshot,
  LessonSlot,
  Preferences,
  ResolvedLesson,
  SubgroupMode,
  VacationRange,
} from '../types/schedule';

export const ACTIVE_START_MIN = 8 * 60; // 08:00
export const ACTIVE_END_DEFAULT_MIN = 15 * 60 + 30; // 15:30
export const ACTIVE_END_THURSDAY_MIN = 16 * 60 + 20; // 16:20 (РМГ)
export const EXTRA_NOTIFY_START_MIN = 17 * 60 + 30; // 17:30
export const EXTRA_MON_END_MIN = 19 * 60 + 5; // 19:05
export const EXTRA_WED_END_MIN = 18 * 60 + 30; // 18:30

const SHORT_DAYS_JS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

export interface ActiveWindow {
  startMin: number;
  endMin: number;
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseHHMM(value: string): number {
  const [h, m] = value.split(':').map((part) => Number(part));
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function formatMinutes(totalMin: number): string {
  const normalized = ((totalMin % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatRemaining(mins: number): string {
  if (mins <= 0) return 'меньше минуты';
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hours === 0) return `${rem} мин`;
  if (rem === 0) return `${hours} ч`;
  return `${hours} ч ${rem} мин`;
}

export function formatShortDate(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}.${parts[1]}`;
}

export function findHolidayForDate(
  dateKey: string,
  vacations: VacationRange[],
): VacationRange | null {
  return (
    vacations.find((v) => {
      const start = v.start <= v.end ? v.start : v.end;
      const end = v.start <= v.end ? v.end : v.start;
      return dateKey >= start && dateKey <= end;
    }) ?? null
  );
}

export function getActiveWindowsForDay(
  dayOfWeek: number,
  includeRmgThursday: boolean,
): ActiveWindow[] {
  if (dayOfWeek === 1) {
    return [
      { startMin: ACTIVE_START_MIN, endMin: ACTIVE_END_DEFAULT_MIN },
      { startMin: EXTRA_NOTIFY_START_MIN, endMin: EXTRA_MON_END_MIN },
    ];
  }
  if (dayOfWeek === 3) {
    return [
      { startMin: ACTIVE_START_MIN, endMin: ACTIVE_END_DEFAULT_MIN },
      { startMin: EXTRA_NOTIFY_START_MIN, endMin: EXTRA_WED_END_MIN },
    ];
  }
  if (dayOfWeek === 4) {
    return [
      {
        startMin: ACTIVE_START_MIN,
        endMin: includeRmgThursday ? ACTIVE_END_THURSDAY_MIN : ACTIVE_END_DEFAULT_MIN,
      },
    ];
  }
  if (dayOfWeek === 2 || dayOfWeek === 5) {
    return [{ startMin: ACTIVE_START_MIN, endMin: ACTIVE_END_DEFAULT_MIN }];
  }
  return [];
}

export function formatActiveWindowsText(windows: ActiveWindow[]): string {
  if (windows.length === 0) return 'выходные';
  return windows.map((w) => `${formatMinutes(w.startMin)}–${formatMinutes(w.endMin)}`).join(', ');
}

export function isMinuteInWindows(nowMin: number, windows: ActiveWindow[]): boolean {
  return windows.some((w) => nowMin >= w.startMin && nowMin < w.endMin);
}

export function resolveLessonForSubgroup(
  slot: LessonSlot,
  bells: BellTime[],
  subgroup: SubgroupMode,
): ResolvedLesson {
  const bell = bells.find((b) => b.index === slot.index);
  const start = slot.start ?? bell?.start ?? '08:30';
  const end = slot.end ?? bell?.end ?? '09:15';
  const isExtra = Boolean(slot.start && slot.end);

  if (slot.subgroups && (subgroup === '1' || subgroup === '2')) {
    const picked = slot.subgroups[subgroup];
    return {
      index: slot.index,
      start,
      end,
      startMin: parseHHMM(start),
      endMin: parseHHMM(end),
      subject: picked.subject,
      teacher: picked.teacher,
      room: picked.room,
      isSubgroupSplit: false,
      subgroupLabel: `${subgroup} подгр.`,
      isExtra,
    };
  }

  return {
    index: slot.index,
    start,
    end,
    startMin: parseHHMM(start),
    endMin: parseHHMM(end),
    subject: slot.subject,
    teacher: slot.teacher,
    room: slot.room,
    isSubgroupSplit: Boolean(slot.subgroups),
    isExtra,
  };
}

function applyDateOverrides(
  lessons: ResolvedLesson[],
  dateKey: string,
  overrides: DateOverride[],
): ResolvedLesson[] {
  const todayOverrides = overrides.filter((o) => o.date === dateKey);
  if (todayOverrides.length === 0) return lessons;

  const result: ResolvedLesson[] = [];
  for (const lesson of lessons) {
    const match = todayOverrides.find((o) => o.lessonIndex === lesson.index);
    if (!match) {
      result.push(lesson);
      continue;
    }
    if (match.cancelled) {
      continue;
    }
    result.push({
      ...lesson,
      subject: match.subject || lesson.subject,
      room: match.room,
      teacher: match.teacher,
      isSubgroupSplit: false,
      subgroupLabel: undefined,
      isOverride: true,
    });
  }
  return result;
}

function findNextSchoolDayText(
  fromDate: Date,
  vacations: VacationRange[],
): string {
  const cursor = new Date(fromDate);
  cursor.setHours(12, 0, 0, 0);
  for (let step = 1; step <= 60; step += 1) {
    cursor.setDate(cursor.getDate() + 1);
    const dow = cursor.getDay();
    if (dow === 0 || dow === 6) continue;
    const key = formatDateKey(cursor);
    if (findHolidayForDate(key, vacations)) continue;
    if (step === 1) return `${DAY_NAMES[dow as DayNumber].short} в 08:00`;
    return `${formatShortDate(key)} в 08:00`;
  }
  return 'в 08:00';
}

function getNextWakeDescription(
  date: Date,
  dayOfWeek: number,
  nowMin: number,
  includeRmgThursday: boolean,
  vacations: VacationRange[],
): string {
  const windows = getActiveWindowsForDay(dayOfWeek, includeRmgThursday);
  const upcomingToday = windows.find((w) => w.startMin > nowMin);
  if (upcomingToday) {
    return `Сегодня в ${formatMinutes(upcomingToday.startMin)}`;
  }
  return findNextSchoolDayText(date, vacations);
}

function computeDayLeftText(windowLessons: ResolvedLesson[], nowMin: number): string {
  const remaining = windowLessons.filter((l) => l.endMin > nowMin);
  if (remaining.length === 0) return '';
  const last = remaining[remaining.length - 1];
  const afterCurrent = remaining.filter((l) => l.startMin > nowMin).length;
  const activeNow = remaining.some((l) => nowMin >= l.startMin && nowMin < l.endMin);

  if (activeNow) {
    if (afterCurrent === 0) return `последний · до ${last.end}`;
    return `ещё ${afterCurrent} ${pluralLesson(afterCurrent)} · до ${last.end}`;
  }
  return `всего ${remaining.length} ${pluralLesson(remaining.length)} · до ${last.end}`;
}

function pluralLesson(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return 'урок';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'урока';
  return 'уроков';
}

function roomSuffix(room: string): string {
  return room ? ` · каб. ${room}` : '';
}

export function computeEngineSnapshot(
  date: Date,
  schedule: Record<DayNumber, LessonSlot[]>,
  bells: BellTime[],
  prefs: Preferences,
  vacations: VacationRange[] = [],
  overrides: DateOverride[] = [],
): EngineSnapshot {
  const dayOfWeek = date.getDay(); // 0=Sun..6=Sat
  const dateKey = formatDateKey(date);
  const nowMin = date.getHours() * 60 + date.getMinutes();
  const timeText = formatMinutes(nowMin);
  const dayShort = SHORT_DAYS_JS[dayOfWeek] ?? '';

  // 1. Holidays & Vacations have top priority
  const holiday = findHolidayForDate(dateKey, vacations);
  if (holiday) {
    const label = (holiday.label.trim() || 'каникулы').toLowerCase();
    const wake = findNextSchoolDayText(date, vacations);
    return {
      mode: 'holiday',
      dayOfWeek,
      dateKey,
      timeText,
      dayShort,
      activeWindowText: `${formatShortDate(holiday.start)}–${formatShortDate(holiday.end)}`,
      statusText: label,
      pauseLabel: label,
      currentLesson: null,
      nextLesson: null,
      minutesRemaining: null,
      dayLeftText: '',
      progress: 0,
      nextWakeText: wake,
      todayLessons: [],
      hasNotification: false,
      notificationTitle: '',
      notificationBody: '',
    };
  }

  const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
  const windows = getActiveWindowsForDay(dayOfWeek, prefs.includeRmgThursday);
  const activeWindowText = formatActiveWindowsText(windows);

  // 2. Weekends
  if (!isWeekday) {
    const wake = findNextSchoolDayText(date, vacations);
    return {
      mode: 'weekend',
      dayOfWeek,
      dateKey,
      timeText,
      dayShort,
      activeWindowText: 'выходные',
      statusText: 'выходные',
      pauseLabel: 'выходные',
      currentLesson: null,
      nextLesson: null,
      minutesRemaining: null,
      dayLeftText: '',
      progress: 0,
      nextWakeText: wake,
      todayLessons: [],
      hasNotification: false,
      notificationTitle: '',
      notificationBody: '',
    };
  }

  const todayRaw = schedule[dayOfWeek as DayNumber] ?? [];
  const filteredRaw =
    dayOfWeek === 4 && !prefs.includeRmgThursday
      ? todayRaw.filter((item) => item.index !== 8)
      : todayRaw;
  const baseLessons = filteredRaw
    .slice()
    .map((slot) => resolveLessonForSubgroup(slot, bells, prefs.subgroup))
    .sort((a, b) => a.startMin - b.startMin);
  const todayLessons = applyDateOverrides(baseLessons, dateKey, overrides);

  const currentWindow = windows.find((w) => nowMin >= w.startMin && nowMin < w.endMin);

  // 3. Rest gap / off-hours
  if (!currentWindow) {
    const nextWakeText = getNextWakeDescription(
      date,
      dayOfWeek,
      nowMin,
      prefs.includeRmgThursday,
      vacations,
    );
    return {
      mode: 'rest',
      dayOfWeek,
      dateKey,
      timeText,
      dayShort,
      activeWindowText,
      statusText: 'отдых',
      pauseLabel: 'отдых',
      currentLesson: null,
      nextLesson: null,
      minutesRemaining: null,
      dayLeftText: '',
      progress: 0,
      nextWakeText,
      todayLessons,
      hasNotification: false,
      notificationTitle: '',
      notificationBody: '',
    };
  }

  const windowLessons = todayLessons.filter(
    (lesson) => lesson.startMin >= currentWindow.startMin && lesson.startMin < currentWindow.endMin,
  );
  const dayLeftText = computeDayLeftText(windowLessons, nowMin);

  // 4. Inside a lesson
  const currentIdx = windowLessons.findIndex(
    (lesson) => nowMin >= lesson.startMin && nowMin < lesson.endMin,
  );

  if (currentIdx >= 0) {
    const current = windowLessons[currentIdx];
    const next = windowLessons[currentIdx + 1] ?? null;
    const duration = Math.max(1, current.endMin - current.startMin);
    const elapsed = Math.max(0, Math.min(duration, nowMin - current.startMin));
    const remaining = Math.max(1, current.endMin - nowMin);

    const notificationTitle = `${current.subject}${roomSuffix(current.room)}`;
    const notificationBody = next
      ? `До конца ${remaining} мин · Далее: ${next.subject} (${next.start}${next.room ? `, ${next.room}` : ''})`
      : `${dayLeftText || `До конца ${remaining} мин`}`;

    return {
      mode: 'lesson',
      dayOfWeek,
      dateKey,
      timeText,
      dayShort,
      activeWindowText,
      statusText: current.isExtra ? 'Идёт доп. занятие' : `Идёт ${current.index}-й урок`,
      pauseLabel: '',
      currentLesson: current,
      nextLesson: next,
      minutesRemaining: remaining,
      dayLeftText,
      progress: elapsed / duration,
      nextWakeText: '',
      todayLessons,
      hasNotification: true,
      notificationTitle,
      notificationBody,
    };
  }

  // 5. Before first lesson of window or break
  const nextIdx = windowLessons.findIndex((lesson) => lesson.startMin > nowMin);
  if (nextIdx >= 0) {
    const next = windowLessons[nextIdx];
    const prev = nextIdx > 0 ? windowLessons[nextIdx - 1] : null;
    const minutesToNext = Math.max(1, next.startMin - nowMin);
    const isBefore = nextIdx === 0;

    let progress = 0;
    if (prev) {
      const breakLen = Math.max(1, next.startMin - prev.endMin);
      progress = Math.max(0, Math.min(1, (nowMin - prev.endMin) / breakLen));
    } else {
      const waitLen = Math.max(1, next.startMin - currentWindow.startMin);
      progress = Math.max(0, Math.min(1, (nowMin - currentWindow.startMin) / waitLen));
    }

    const notificationTitle = `Далее: ${next.subject}${roomSuffix(next.room)}`;
    const notificationBody = `${isBefore ? 'Через' : 'Перемена'} ${minutesToNext} мин · в ${next.start}${
      dayLeftText ? ` · ${dayLeftText}` : ''
    }`;

    return {
      mode: isBefore ? 'before' : 'break',
      dayOfWeek,
      dateKey,
      timeText,
      dayShort,
      activeWindowText,
      statusText: isBefore
        ? next.isExtra
          ? 'Скоро доп. матем'
          : 'До первого урока'
        : 'Перемена',
      pauseLabel: '',
      currentLesson: null,
      nextLesson: next,
      minutesRemaining: minutesToNext,
      dayLeftText,
      progress,
      nextWakeText: '',
      todayLessons,
      hasNotification: true,
      notificationTitle,
      notificationBody,
    };
  }

  const nextWakeText = getNextWakeDescription(
    date,
    dayOfWeek,
    currentWindow.endMin,
    prefs.includeRmgThursday,
    vacations,
  );
  return {
    mode: 'rest',
    dayOfWeek,
    dateKey,
    timeText,
    dayShort,
    activeWindowText,
    statusText: 'отдых',
    pauseLabel: 'отдых',
    currentLesson: null,
    nextLesson: null,
    minutesRemaining: null,
    dayLeftText: '',
    progress: 1,
    nextWakeText,
    todayLessons,
    hasNotification: false,
    notificationTitle: '',
    notificationBody: '',
  };
}

export function createScenarioDate(dayOfWeek: number, hhmm: string): Date {
  const now = new Date();
  const currentDay = now.getDay();
  const diff = dayOfWeek - currentDay;
  const target = new Date(now);
  target.setDate(now.getDate() + diff);
  const [h, m] = hhmm.split(':').map(Number);
  target.setHours(h || 0, m || 0, 0, 0);
  return target;
}
