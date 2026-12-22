export type SubgroupMode = 'both' | '1' | '2';

export type WidgetSize = '2x1' | '4x1' | '4x2';

export type DayNumber = 1 | 2 | 3 | 4 | 5;

export interface SubgroupLesson {
  subject: string;
  teacher: string;
  room: string;
}

export interface LessonSlot {
  index: number; // 1..9
  subject: string;
  teacher: string;
  room: string;
  start?: string; // Optional override (used for Доп. матем)
  end?: string;
  subgroups?: {
    1: SubgroupLesson;
    2: SubgroupLesson;
  };
}

export interface BellTime {
  index: number; // 1..8
  start: string; // HH:MM
  end: string; // HH:MM
}

export interface VacationRange {
  id: string;
  label: string; // e.g. "Каникулы", "Праздник"
  start: string; // YYYY-MM-DD
  end: string; // YYYY-MM-DD
}

export interface DateOverride {
  id: string;
  date: string; // YYYY-MM-DD
  lessonIndex: number; // 1..9
  subject: string;
  room: string;
  teacher: string;
  cancelled?: boolean;
}

export interface ResolvedLesson {
  index: number;
  start: string;
  end: string;
  startMin: number;
  endMin: number;
  subject: string;
  teacher: string;
  room: string;
  isSubgroupSplit: boolean;
  subgroupLabel?: string;
  isExtra?: boolean;
  isOverride?: boolean;
}

export type ScheduleMode = 'lesson' | 'break' | 'before' | 'rest' | 'weekend' | 'holiday';

export interface EngineSnapshot {
  mode: ScheduleMode;
  dayOfWeek: number; // 0 = Sun, 1 = Mon .. 6 = Sat
  dateKey: string; // YYYY-MM-DD
  timeText: string; // HH:MM
  dayShort: string;
  activeWindowText: string;
  statusText: string;
  pauseLabel: string; // "отдых" | "выходные" | "каникулы" | custom holiday label
  currentLesson: ResolvedLesson | null;
  nextLesson: ResolvedLesson | null;
  minutesRemaining: number | null;
  dayLeftText: string; // e.g. "ещё 2 ур. · до 15:25"
  progress: number; // 0..1
  nextWakeText: string;
  todayLessons: ResolvedLesson[];
  hasNotification: boolean;
  notificationTitle: string;
  notificationBody: string;
}

export interface Preferences {
  subgroup: SubgroupMode;
  widgetSize: WidgetSize;
  glassOpacity: number; // 0.04 .. 0.14
  ecoMode: boolean;
  includeRmgThursday: boolean;
  notificationsEnabled: boolean;
}
