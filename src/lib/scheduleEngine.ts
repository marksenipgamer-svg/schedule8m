import { DAY_NAMES } from '../data/defaultSchedule';
import type {
  BellTime,
  DayNumber,
  EngineSnapshot,
  LessonSlot,
  Preferences,
  ResolvedLesson,
  SubgroupMode,
} from '../types/schedule';

export const ACTIVE_START_MIN = 8 * 60; // 08:00
export const ACTIVE_END_DEFAULT_MIN = 15 * 60 + 30; // 15:30
export const ACTIVE_END_THURSDAY_MIN = 16 * 60 + 20; // 16:20 (РМГ)

const SHORT_DAYS_JS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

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

export function getActiveEndMinute(dayOfWeek: number, includeRmgThursday: boolean): number {
  if (dayOfWeek === 4 && includeRmgThursday) {
    return ACTIVE_END_THURSDAY_MIN;
  }
  return ACTIVE_END_DEFAULT_MIN;
}

export function resolveLessonForSubgroup(
  slot: LessonSlot,
  bells: BellTime[],
  subgroup: SubgroupMode,
): ResolvedLesson {
  const bell = bells.find((b) => b.index === slot.index) ?? {
    index: slot.index,
    start: '08:30',
    end: '09:15',
  };

  if (slot.subgroups && (subgroup === '1' || subgroup === '2')) {
    const picked = slot.subgroups[subgroup];
    return {
      index: slot.index,
      start: bell.start,
      end: bell.end,
      startMin: parseHHMM(bell.start),
      endMin: parseHHMM(bell.end),
      subject: picked.subject,
      teacher: picked.teacher,
      room: picked.room,
      isSubgroupSplit: false,
      subgroupLabel: `${subgroup} подгр.`,
    };
  }

  return {
    index: slot.index,
    start: bell.start,
    end: bell.end,
    startMin: parseHHMM(bell.start),
    endMin: parseHHMM(bell.end),
    subject: slot.subject,
    teacher: slot.teacher,
    room: slot.room,
    isSubgroupSplit: Boolean(slot.subgroups),
  };
}

function getNextWakeDescription(dayOfWeek: number, nowMin: number, includeRmgThursday: boolean): string {
  const activeEnd = getActiveEndMinute(dayOfWeek, includeRmgThursday);
  const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;

  if (isWeekday && nowMin < ACTIVE_START_MIN) {
    return 'Сегодня в 08:00';
  }
  if (isWeekday && nowMin >= activeEnd) {
    if (dayOfWeek === 5) return 'Пн в 08:00';
    const nextDay = (dayOfWeek + 1) as DayNumber;
    return `${DAY_NAMES[nextDay].short} в 08:00`;
  }
  return 'Пн в 08:00';
}

export function computeEngineSnapshot(
  date: Date,
  schedule: Record<DayNumber, LessonSlot[]>,
  bells: BellTime[],
  prefs: Preferences,
): EngineSnapshot {
  const dayOfWeek = date.getDay(); // 0=Sun..6=Sat
  const nowMin = date.getHours() * 60 + date.getMinutes();
  const timeText = formatMinutes(nowMin);
  const dayShort = SHORT_DAYS_JS[dayOfWeek] ?? '';

  const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
  const activeEnd = getActiveEndMinute(dayOfWeek, prefs.includeRmgThursday);
  const activeWindowText =
    dayOfWeek === 4 && prefs.includeRmgThursday ? '08:00–16:20' : '08:00–15:30';

  const todayRaw = isWeekday ? schedule[dayOfWeek as DayNumber] ?? [] : [];
  const filteredRaw =
    dayOfWeek === 4 && !prefs.includeRmgThursday
      ? todayRaw.filter((item) => item.index < 8)
      : todayRaw;
  const todayLessons = filteredRaw
    .slice()
    .sort((a, b) => a.index - b.index)
    .map((slot) => resolveLessonForSubgroup(slot, bells, prefs.subgroup));

  // Strictly pause outside Mon–Fri 08:00–15:30 (16:20 Thu with РМГ)
  if (!isWeekday || nowMin < ACTIVE_START_MIN || nowMin >= activeEnd) {
    const nextWakeText = getNextWakeDescription(dayOfWeek, nowMin, prefs.includeRmgThursday);
    return {
      mode: 'rest',
      dayOfWeek,
      timeText,
      dayShort,
      activeWindowText,
      statusText: 'отдых',
      currentLesson: null,
      nextLesson: null,
      minutesRemaining: null,
      progress: 0,
      roomChanged: false,
      previousRoom: null,
      nextWakeText,
      todayLessons,
      notificationTitle: 'отдых',
      notificationBody: `Обновления на паузе · старт: ${nextWakeText}`,
    };
  }

  // Find current lesson
  const currentIdx = todayLessons.findIndex(
    (lesson) => nowMin >= lesson.startMin && nowMin < lesson.endMin,
  );

  if (currentIdx >= 0) {
    const current = todayLessons[currentIdx];
    const next = todayLessons[currentIdx + 1] ?? null;
    const duration = Math.max(1, current.endMin - current.startMin);
    const elapsed = Math.max(0, Math.min(duration, nowMin - current.startMin));
    const remaining = Math.max(1, current.endMin - nowMin);
    const roomChanged = Boolean(next && next.room !== current.room);

    const notificationTitle = `Сейчас: ${current.subject} · каб. ${current.room}`;
    const notificationBody = next
      ? `До конца ${remaining} мин · Далее: ${next.subject} (${next.start}, каб. ${next.room})`
      : `Последний урок · до конца ${remaining} мин`;

    return {
      mode: 'lesson',
      dayOfWeek,
      timeText,
      dayShort,
      activeWindowText,
      statusText: `Идёт ${current.index}-й урок`,
      currentLesson: current,
      nextLesson: next,
      minutesRemaining: remaining,
      progress: elapsed / duration,
      roomChanged,
      previousRoom: roomChanged ? current.room : null,
      nextWakeText: '',
      todayLessons,
      notificationTitle,
      notificationBody,
    };
  }

  // Before first lesson or during a break
  const nextIdx = todayLessons.findIndex((lesson) => lesson.startMin > nowMin);
  if (nextIdx >= 0) {
    const next = todayLessons[nextIdx];
    const prev = nextIdx > 0 ? todayLessons[nextIdx - 1] : null;
    const minutesToNext = Math.max(1, next.startMin - nowMin);
    const isBeforeFirst = nextIdx === 0;
    const roomChanged = Boolean(prev && prev.room !== next.room);

    let progress = 0;
    if (prev) {
      const breakLen = Math.max(1, next.startMin - prev.endMin);
      progress = Math.max(0, Math.min(1, (nowMin - prev.endMin) / breakLen));
    } else {
      const waitLen = Math.max(1, next.startMin - ACTIVE_START_MIN);
      progress = Math.max(0, Math.min(1, (nowMin - ACTIVE_START_MIN) / waitLen));
    }

    const notificationTitle = `Далее: ${next.subject} · каб. ${next.room}`;
    const notificationBody = `${isBeforeFirst ? 'До 1-го урока' : 'Перемена'} ${minutesToNext} мин · в ${next.start}${
      roomChanged && prev ? ` · смена ${prev.room} → ${next.room}` : ''
    }`;

    return {
      mode: isBeforeFirst ? 'before' : 'break',
      dayOfWeek,
      timeText,
      dayShort,
      activeWindowText,
      statusText: isBeforeFirst ? 'До первого урока' : 'Перемена',
      currentLesson: null,
      nextLesson: next,
      minutesRemaining: minutesToNext,
      progress,
      roomChanged,
      previousRoom: prev ? prev.room : null,
      nextWakeText: '',
      todayLessons,
      notificationTitle,
      notificationBody,
    };
  }

  // All lessons finished but still before cutoff (e.g. 15:25..15:30)
  const nextWakeText = getNextWakeDescription(dayOfWeek, activeEnd, prefs.includeRmgThursday);
  return {
    mode: 'rest',
    dayOfWeek,
    timeText,
    dayShort,
    activeWindowText,
    statusText: 'отдых',
    currentLesson: null,
    nextLesson: null,
    minutesRemaining: null,
    progress: 1,
    roomChanged: false,
    previousRoom: null,
    nextWakeText,
    todayLessons,
    notificationTitle: 'отдых',
    notificationBody: `Уроки закончились · старт: ${nextWakeText}`,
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
