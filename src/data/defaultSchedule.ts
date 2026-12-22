import type { BellTime, DayNumber, LessonSlot, Preferences } from '../types/schedule';

export const DAY_NAMES: Record<DayNumber, { short: string; full: string }> = {
  1: { short: 'Пн', full: 'Понедельник' },
  2: { short: 'Вт', full: 'Вторник' },
  3: { short: 'Ср', full: 'Среда' },
  4: { short: 'Чт', full: 'Четверг' },
  5: { short: 'Пт', full: 'Пятница' },
};

// Times parsed from class 8м schedule photo; 45-min duration applied to cropped end times.
export const DEFAULT_BELLS: BellTime[] = [
  { index: 1, start: '08:30', end: '09:15' },
  { index: 2, start: '09:25', end: '10:10' },
  { index: 3, start: '10:30', end: '11:15' },
  { index: 4, start: '11:35', end: '12:20' },
  { index: 5, start: '12:30', end: '13:15' },
  { index: 6, start: '13:35', end: '14:20' },
  { index: 7, start: '14:40', end: '15:25' },
  { index: 8, start: '15:35', end: '16:20' },
];

export const DEFAULT_SCHEDULE: Record<DayNumber, LessonSlot[]> = {
  1: [
    { index: 1, subject: 'Разговоры о важном', teacher: 'Алфимова А.С.', room: '310' },
    { index: 2, subject: 'Геометрия', teacher: 'Алфимова А.С.', room: '310' },
    { index: 3, subject: 'Физ-ра', teacher: 'Казаченкова С.В.', room: '310' },
    { index: 4, subject: 'Биология', teacher: 'Комиссарова Н.Н.', room: '310' },
    { index: 5, subject: 'Алгебра', teacher: 'Алфимова А.С.', room: '310' },
    { index: 6, subject: 'Физика', teacher: 'Михайлова Ю.С.', room: '310' },
    { index: 7, subject: 'Рус. яз.', teacher: 'Хоминская М.Г.', room: '310' },
    {
      index: 9,
      subject: 'Доп. матем',
      teacher: '',
      room: '',
      start: '17:45',
      end: '19:05',
    },
  ],
  2: [
    { index: 1, subject: 'Рус. яз.', teacher: 'Хоминская М.Г.', room: '310' },
    { index: 2, subject: 'История', teacher: 'Воробьев А.В.', room: '310' },
    { index: 3, subject: 'СПЕЦМАТ', teacher: 'Алфимова А.С.', room: '310' },
    {
      index: 4,
      subject: 'Англ. яз.',
      teacher: 'Рябова Е.В. / Пешкова Е.В.',
      room: '310',
      subgroups: {
        1: { subject: 'Англ. яз.', teacher: 'Рябова Е.В.', room: '310' },
        2: { subject: 'Англ. яз.', teacher: 'Пешкова Е.В.', room: '310' },
      },
    },
    { index: 5, subject: 'Химия', teacher: 'Кузнецова А.О.', room: '310' },
    { index: 6, subject: 'География', teacher: 'Крысанова О.А.', room: '310' },
    { index: 7, subject: 'Лит-ра', teacher: 'Хоминская М.Г.', room: '310' },
  ],
  3: [
    { index: 1, subject: 'Рус. яз.', teacher: 'Хоминская М.Г.', room: '310' },
    { index: 2, subject: 'Алгебра', teacher: 'Алфимова А.С.', room: '310' },
    { index: 3, subject: 'ОБЗР', teacher: 'Хоботов А.Н.', room: '310' },
    { index: 4, subject: 'Геометрия', teacher: 'Алфимова А.С.', room: '310' },
    {
      index: 5,
      subject: 'Англ. яз. / Инф.',
      teacher: 'Рябова Е.В. / Алфимова А.С.',
      room: '416 / 310',
      subgroups: {
        1: { subject: 'Англ. яз.', teacher: 'Рябова Е.В.', room: '416' },
        2: { subject: 'Информатика', teacher: 'Алфимова А.С.', room: '310' },
      },
    },
    {
      index: 6,
      subject: 'Инф. / Англ. яз.',
      teacher: 'Алфимова А.С. / Пешкова Е.В.',
      room: '310 / 416',
      subgroups: {
        1: { subject: 'Информатика', teacher: 'Алфимова А.С.', room: '310' },
        2: { subject: 'Англ. яз.', teacher: 'Пешкова Е.В.', room: '416' },
      },
    },
    { index: 7, subject: 'Физ ВД', teacher: 'Михайлова Ю.С.', room: '310' },
    {
      index: 9,
      subject: 'Доп. матем',
      teacher: '',
      room: '',
      start: '17:45',
      end: '18:30',
    },
  ],
  4: [
    {
      index: 1,
      subject: 'Англ. яз.',
      teacher: 'Рябова Е.В. / Пешкова Е.В.',
      room: '310',
      subgroups: {
        1: { subject: 'Англ. яз.', teacher: 'Рябова Е.В.', room: '310' },
        2: { subject: 'Англ. яз.', teacher: 'Пешкова Е.В.', room: '310' },
      },
    },
    { index: 2, subject: 'История', teacher: 'Воробьев А.В.', room: '310' },
    { index: 3, subject: 'Химия', teacher: 'Кузнецова А.О.', room: '310' },
    { index: 4, subject: 'Физ-ра', teacher: 'Казаченкова С.В.', room: '310' },
    { index: 5, subject: 'Алгебра', teacher: 'Алфимова А.С.', room: '310' },
    { index: 6, subject: 'СПЕЦМАТ', teacher: 'Алфимова А.С.', room: '310' },
    { index: 7, subject: 'Биология', teacher: 'Комиссарова Н.Н.', room: '310' },
    { index: 8, subject: 'РМГ', teacher: 'Алфимова А.С.', room: '310' },
  ],
  5: [
    { index: 1, subject: 'Геометрия', teacher: 'Алфимова А.С.', room: '310' },
    { index: 2, subject: 'География', teacher: 'Крысанова О.А.', room: '310' },
    { index: 3, subject: 'Физика', teacher: 'Михайлова Ю.С.', room: '310' },
    { index: 4, subject: 'История', teacher: 'Воробьев А.В.', room: '310' },
    { index: 5, subject: 'ВС', teacher: 'Алфимова А.С.', room: '310' },
    { index: 6, subject: 'Алгебра', teacher: 'Алфимова А.С.', room: '310' },
    { index: 7, subject: 'Лит-ра', teacher: 'Хоминская М.Г.', room: '310' },
  ],
};

export const DEFAULT_PREFERENCES: Preferences = {
  subgroup: 'both',
  widgetSize: '4x2',
  glassOpacity: 0.065,
  ecoMode: false,
  includeRmgThursday: true,
  notificationsEnabled: false,
};
