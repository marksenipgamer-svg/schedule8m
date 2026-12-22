export type SubgroupMode = 'both' | '1' | '2';

export type WidgetSize = '2x1' | '4x1' | '4x2';

export type DayNumber = 1 | 2 | 3 | 4 | 5;

export interface SubgroupLesson {
  subject: string;
  teacher: string;
  room: string;
}

export interface LessonSlot {
  index: number; // 1..8
  subject: string;
  teacher: string;
  room: string;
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
}

export type ScheduleMode = 'lesson' | 'break' | 'before' | 'rest';

export interface EngineSnapshot {
  mode: ScheduleMode;
  dayOfWeek: number; // 0 = Sun, 1 = Mon .. 6 = Sat
  timeText: string; // HH:MM
  dayShort: string;
  activeWindowText: string;
  statusText: string;
  currentLesson: ResolvedLesson | null;
  nextLesson: ResolvedLesson | null;
  minutesRemaining: number | null;
  progress: number; // 0..1
  roomChanged: boolean;
  previousRoom: string | null;
  nextWakeText: string;
  todayLessons: ResolvedLesson[];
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
