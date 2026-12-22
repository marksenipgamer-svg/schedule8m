import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, Clock, Moon, Settings, Smartphone } from 'lucide-react';
import {
  DEFAULT_BELLS,
  DEFAULT_PREFERENCES,
  DEFAULT_SCHEDULE,
} from './data/defaultSchedule';
import { useMinuteScheduler } from './hooks/useMinuteScheduler';
import {
  computeEngineSnapshot,
  createScenarioDate,
  formatRemaining,
} from './lib/scheduleEngine';
import { LiquidGlassWidgets, TIME_SCENARIOS } from './components/LiquidGlassWidgets';
import { ScheduleWeekView } from './components/ScheduleWeekView';
import { SettingsView } from './components/SettingsView';
import type {
  BellTime,
  DateOverride,
  DayNumber,
  LessonSlot,
  Preferences,
  VacationRange,
} from './types/schedule';

type ActiveTab = 'now' | 'week' | 'widget' | 'settings';

const STORAGE_KEYS = {
  schedule: 'schedule-8m-data-v2',
  bells: 'schedule-8m-bells-v2',
  prefs: 'schedule-8m-prefs-v2',
  vacations: 'schedule-8m-vacations-v1',
  overrides: 'schedule-8m-overrides-v1',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [tab, setTab] = useState<ActiveTab>('now');
  const [scenarioId, setScenarioId] = useState<string>('live');
  const [schedule, setSchedule] = useState<Record<DayNumber, LessonSlot[]>>(() =>
    readJson(STORAGE_KEYS.schedule, DEFAULT_SCHEDULE),
  );
  const [bells, setBells] = useState<BellTime[]>(() =>
    readJson(STORAGE_KEYS.bells, DEFAULT_BELLS),
  );
  const [vacations, setVacations] = useState<VacationRange[]>(() =>
    readJson(STORAGE_KEYS.vacations, []),
  );
  const [overrides, setOverrides] = useState<DateOverride[]>(() =>
    readJson(STORAGE_KEYS.overrides, []),
  );
  const [preferences, setPreferences] = useState<Preferences>(() => ({
    ...DEFAULT_PREFERENCES,
    ...readJson<Partial<Preferences>>(STORAGE_KEYS.prefs, {}),
  }));
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? window.Notification.permission
      : 'unsupported',
  );

  const liveNow = useMinuteScheduler(
    preferences.includeRmgThursday,
    vacations,
    scenarioId !== 'live',
  );

  const activeDate = useMemo(() => {
    const scenario = TIME_SCENARIOS.find((s) => s.id === scenarioId);
    if (scenario && scenario.dayOfWeek !== undefined && scenario.time) {
      return createScenarioDate(scenario.dayOfWeek, scenario.time);
    }
    return liveNow;
  }, [scenarioId, liveNow]);

  const snapshot = useMemo(
    () => computeEngineSnapshot(activeDate, schedule, bells, preferences, vacations, overrides),
    [activeDate, schedule, bells, preferences, vacations, overrides],
  );

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--glass-bg-opacity', String(preferences.glassOpacity));
    root.classList.toggle('eco-mode', preferences.ecoMode);
  }, [preferences.glassOpacity, preferences.ecoMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.schedule, JSON.stringify(schedule));
    } catch {
      // Ignore quota errors
    }
  }, [schedule]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.bells, JSON.stringify(bells));
    } catch {
      // Ignore quota errors
    }
  }, [bells]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.vacations, JSON.stringify(vacations));
    } catch {
      // Ignore quota errors
    }
  }, [vacations]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.overrides, JSON.stringify(overrides));
    } catch {
      // Ignore quota errors
    }
  }, [overrides]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify(preferences));
    } catch {
      // Ignore quota errors
    }
  }, [preferences]);

  // Silent browser notification during active windows; closed during rest/weekend/holiday
  const lastPushSignature = useRef<string>('');
  useEffect(() => {
    if (
      !preferences.notificationsEnabled ||
      notificationPermission !== 'granted' ||
      typeof window === 'undefined' ||
      !('Notification' in window)
    ) {
      return;
    }

    const syncNotification = async () => {
      try {
        if (!snapshot.hasNotification) {
          lastPushSignature.current = 'OFF';
          if ('serviceWorker' in navigator) {
            const reg = await navigator.serviceWorker.getRegistration();
            if (reg) {
              const existing = await reg.getNotifications({ tag: 'schedule-8m-live' });
              existing.forEach((n) => n.close());
            }
          }
          return;
        }

        const signature = `${snapshot.notificationTitle}|${snapshot.notificationBody}`;
        if (signature === lastPushSignature.current) return;
        lastPushSignature.current = signature;

        const options: NotificationOptions = {
          body: snapshot.notificationBody,
          tag: 'schedule-8m-live',
          silent: true,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
        };
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg) {
            await reg.showNotification(snapshot.notificationTitle, options);
            return;
          }
        }
        new window.Notification(snapshot.notificationTitle, options);
      } catch {
        // Ignore restricted preview notification errors
      }
    };

    void syncNotification();
  }, [
    preferences.notificationsEnabled,
    notificationPermission,
    snapshot.hasNotification,
    snapshot.notificationTitle,
    snapshot.notificationBody,
  ]);

  const handleUpdatePrefs = (patch: Partial<Preferences>) => {
    setPreferences((prev) => ({ ...prev, ...patch }));
  };

  const handleRequestNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return;
    }
    const perm = await window.Notification.requestPermission();
    setNotificationPermission(perm);
    if (perm === 'granted') {
      lastPushSignature.current = '';
      handleUpdatePrefs({ notificationsEnabled: true });
    }
  };

  const handleUpdateSlot = (
    day: DayNumber,
    index: number,
    patch: Partial<Pick<LessonSlot, 'subject' | 'room' | 'teacher'>>,
  ) => {
    setSchedule((prev) => ({
      ...prev,
      [day]: (prev[day] ?? []).map((slot) =>
        slot.index === index ? { ...slot, ...patch, subgroups: undefined } : slot,
      ),
    }));
  };

  const handleAddVacation = (vacation: Omit<VacationRange, 'id'>) => {
    setVacations((prev) => [
      ...prev,
      { ...vacation, id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
    ]);
  };

  const handleDeleteVacation = (id: string) => {
    setVacations((prev) => prev.filter((v) => v.id !== id));
  };

  const handleAddOverride = (override: Omit<DateOverride, 'id'>) => {
    setOverrides((prev) => [
      ...prev.filter(
        (item) => !(item.date === override.date && item.lessonIndex === override.lessonIndex),
      ),
      { ...override, id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
    ]);
  };

  const handleDeleteOverride = (id: string) => {
    setOverrides((prev) => prev.filter((o) => o.id !== id));
  };

  const handleUpdateBell = (index: number, field: 'start' | 'end', value: string) => {
    setBells((prev) =>
      prev.map((bell) => (bell.index === index ? { ...bell, [field]: value } : bell)),
    );
  };

  const primaryLesson = snapshot.currentLesson ?? snapshot.nextLesson;
  const isPaused =
    snapshot.mode === 'rest' || snapshot.mode === 'weekend' || snapshot.mode === 'holiday';
  const pauseLabel = snapshot.pauseLabel || 'отдых';

  const navItems: { id: ActiveTab; label: string; icon: typeof Clock }[] = [
    { id: 'now', label: 'Сейчас', icon: Clock },
    { id: 'week', label: 'Неделя', icon: CalendarDays },
    { id: 'widget', label: 'Виджет', icon: Smartphone },
    { id: 'settings', label: 'Опции', icon: Settings },
  ];

  return (
    <div className="ambient-canvas min-h-screen text-[#EDF1F7]">
      {/* Header with prominent gear button */}
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#07090F]/75 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setTab('now')}
            className="text-base font-semibold tracking-tight text-[#EDF1F7] whitespace-nowrap shrink-0"
          >
            Расписание 8м
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm text-[#9AA5B8]">
            {navItems.slice(0, 3).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors ${
                  tab === item.id
                    ? 'text-white font-medium border-b border-[#7AA7FF]'
                    : 'hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Gear icon opening settings menu (rooms, day overrides, vacations & holidays) */}
          <button
            type="button"
            onClick={() => setTab((prev) => (prev === 'settings' ? 'now' : 'settings'))}
            aria-label="Открыть настройки"
            className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl transition-colors shrink-0 ${
              tab === 'settings'
                ? 'bg-[#7AA7FF] text-[#07090F]'
                : 'bg-white/[0.07] text-[#EDF1F7] hover:bg-white/[0.12]'
            }`}
          >
            <Settings className="h-[19px] w-[19px]" />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-5 pb-24 sm:px-6 md:pb-12">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <div className={tab === 'widget' ? 'lg:col-span-12' : 'lg:col-span-7'}>
            {tab === 'now' && (
              <div className="space-y-5">
                <section className="glass-surface rounded-[28px] p-5 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9AA5B8]">
                    <span>
                      {snapshot.dayShort} · {snapshot.timeText} · {snapshot.activeWindowText}
                    </span>
                    <span className="tabular-nums">
                      {isPaused ? 'уведомления нет' : snapshot.dayLeftText || 'обновление 1 мин'}
                    </span>
                  </div>

                  {isPaused ? (
                    <div className="mt-8 mb-3 flex items-end justify-between gap-4">
                      <div>
                        <h1 className="text-4xl font-semibold tracking-tight text-[#EDF1F7] sm:text-5xl">
                          {pauseLabel}
                        </h1>
                        <p className="mt-3 text-sm text-[#9AA5B8]">
                          Уведомление скрыто · следующий старт:{' '}
                          <span className="text-[#EDF1F7] font-medium">{snapshot.nextWakeText}</span>
                        </p>
                      </div>
                      <Moon className="h-11 w-11 text-[#7AA7FF]/75 shrink-0" />
                    </div>
                  ) : (
                    <>
                      <div className="mt-6 flex items-end justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[#7AA7FF]">
                            {snapshot.statusText}
                          </div>
                          <h1 className="mt-1.5 text-balance text-3xl font-semibold tracking-tight text-[#EDF1F7] sm:text-4xl">
                            {primaryLesson?.subject}
                          </h1>
                          <p className="mt-2 text-sm text-[#9AA5B8]">
                            {primaryLesson?.teacher ? `${primaryLesson.teacher}` : ''}
                            {primaryLesson?.subgroupLabel
                              ? `${primaryLesson.teacher ? ' · ' : ''}${primaryLesson.subgroupLabel}`
                              : ''}
                            {primaryLesson?.teacher || primaryLesson?.subgroupLabel ? ' · ' : ''}
                            <span className="font-mono tabular-nums">
                              {primaryLesson?.start}–{primaryLesson?.end}
                            </span>
                          </p>
                        </div>

                        {primaryLesson?.room && (
                          <div className="text-right shrink-0">
                            <div className="text-xs text-[#9AA5B8]">Кабинет</div>
                            <div className="mt-1 font-mono text-4xl font-semibold leading-none tabular-nums sm:text-5xl text-[#EDF1F7]">
                              {primaryLesson.room}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="mt-6 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                        <div
                          className="h-full rounded-full bg-[#7AA7FF] transition-transform duration-300 origin-left"
                          style={{ transform: `scaleX(${Math.max(0.03, snapshot.progress)})` }}
                        />
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                        <span className="text-[#C8D1E0] tabular-nums">
                          {snapshot.minutesRemaining !== null
                            ? snapshot.mode === 'lesson'
                              ? `До конца ${formatRemaining(snapshot.minutesRemaining)}`
                              : `До начала ${formatRemaining(snapshot.minutesRemaining)}`
                            : 'По расписанию'}
                        </span>

                        {snapshot.mode === 'lesson' && snapshot.nextLesson ? (
                          <span className="text-[#9AA5B8] tabular-nums">
                            Далее:{' '}
                            <span className="text-[#EDF1F7]">{snapshot.nextLesson.subject}</span> ·{' '}
                            {snapshot.nextLesson.start}
                            {snapshot.nextLesson.room ? ` · каб. ${snapshot.nextLesson.room}` : ''}
                          </span>
                        ) : snapshot.mode === 'lesson' ? (
                          <span className="text-[#7E8AA0]">
                            {primaryLesson?.isExtra ? 'Доп. занятие' : 'Последний урок сегодня'}
                          </span>
                        ) : null}
                      </div>
                    </>
                  )}
                </section>

                {/* Today's schedule list */}
                {snapshot.todayLessons.length > 0 && (
                  <section className="glass-surface overflow-hidden rounded-3xl">
                    <div className="flex items-center justify-between px-4 py-3.5 sm:px-5 border-b border-white/[0.07]">
                      <h2 className="text-sm font-semibold text-[#EDF1F7]">Уроки сегодня</h2>
                      <span className="font-mono text-xs text-[#7E8AA0] tabular-nums">
                        {snapshot.todayLessons.length}
                      </span>
                    </div>

                    {snapshot.todayLessons.map((lesson, idx) => {
                      const isCurrent = snapshot.currentLesson?.index === lesson.index;
                      const isNext =
                        !snapshot.currentLesson && snapshot.nextLesson?.index === lesson.index;
                      return (
                        <div
                          key={lesson.index}
                          className={`flex items-center justify-between gap-3 px-4 py-3 sm:px-5 ${
                            idx > 0 ? 'border-t border-white/[0.06]' : ''
                          } ${isCurrent ? 'bg-[#7AA7FF]/[0.09]' : ''}`}
                        >
                          <div className="flex min-w-0 items-center gap-3.5">
                            <span className="w-[46px] shrink-0 font-mono text-xs text-[#9AA5B8] tabular-nums">
                              {lesson.start}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-baseline gap-2">
                                <span
                                  className={`truncate text-sm ${
                                    isCurrent || isNext
                                      ? 'font-semibold text-white'
                                      : 'font-medium text-[#D6DCE8]'
                                  }`}
                                >
                                  {lesson.subject}
                                </span>
                                {isCurrent && (
                                  <span className="shrink-0 text-[11px] font-medium text-[#7AA7FF]">
                                    сейчас
                                  </span>
                                )}
                                {isNext && (
                                  <span className="shrink-0 text-[11px] font-medium text-[#9AA5B8]">
                                    далее
                                  </span>
                                )}
                                {lesson.isOverride && (
                                  <span className="shrink-0 text-[11px] text-[#9AA5B8]">
                                    замена
                                  </span>
                                )}
                              </div>
                              <div className="truncate text-xs text-[#7E8AA0]">
                                {lesson.isExtra
                                  ? `до ${lesson.end} · пуш в 17:30`
                                  : lesson.teacher}
                              </div>
                            </div>
                          </div>
                          {lesson.room && (
                            <span className="font-mono text-sm font-semibold tabular-nums shrink-0 text-[#B8C2D4]">
                              {lesson.room}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </section>
                )}

                <div className="lg:hidden">
                  <LiquidGlassWidgets
                    snapshot={snapshot}
                    widgetSize={preferences.widgetSize}
                    onWidgetSizeChange={(size) => handleUpdatePrefs({ widgetSize: size })}
                    scenarioId={scenarioId}
                    onScenarioChange={setScenarioId}
                  />
                </div>
              </div>
            )}

            {tab === 'week' && (
              <ScheduleWeekView
                schedule={schedule}
                bells={bells}
                subgroup={preferences.subgroup}
                includeRmgThursday={preferences.includeRmgThursday}
                todayDayOfWeek={snapshot.dayOfWeek}
                currentLessonIndex={snapshot.currentLesson?.index ?? null}
                onUpdateSlot={handleUpdateSlot}
                onResetSchedule={() => setSchedule(DEFAULT_SCHEDULE)}
              />
            )}

            {tab === 'widget' && (
              <div className="mx-auto max-w-2xl">
                <LiquidGlassWidgets
                  snapshot={snapshot}
                  widgetSize={preferences.widgetSize}
                  onWidgetSizeChange={(size) => handleUpdatePrefs({ widgetSize: size })}
                  scenarioId={scenarioId}
                  onScenarioChange={setScenarioId}
                />
              </div>
            )}

            {tab === 'settings' && (
              <SettingsView
                preferences={preferences}
                schedule={schedule}
                bells={bells}
                vacations={vacations}
                overrides={overrides}
                notificationPermission={notificationPermission}
                onUpdatePrefs={handleUpdatePrefs}
                onUpdateSlot={handleUpdateSlot}
                onResetSchedule={() => setSchedule(DEFAULT_SCHEDULE)}
                onAddVacation={handleAddVacation}
                onDeleteVacation={handleDeleteVacation}
                onAddOverride={handleAddOverride}
                onDeleteOverride={handleDeleteOverride}
                onRequestNotifications={handleRequestNotifications}
                onUpdateBell={handleUpdateBell}
                onResetBells={() => setBells(DEFAULT_BELLS)}
              />
            )}
          </div>

          {tab !== 'widget' && (
            <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-20">
              <LiquidGlassWidgets
                snapshot={snapshot}
                widgetSize={preferences.widgetSize}
                onWidgetSizeChange={(size) => handleUpdatePrefs({ widgetSize: size })}
                scenarioId={scenarioId}
                onScenarioChange={setScenarioId}
              />
            </aside>
          )}
        </div>
      </main>

      <nav
        aria-label="Навигация"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/[0.08] bg-[#07090F]/88 backdrop-blur-md pb-safe md:hidden"
      >
        <div className="grid h-16 grid-cols-4 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-[#7AA7FF]' : 'text-[#7E8AA0]'
                }`}
              >
                <Icon className="h-[20px] w-[20px]" strokeWidth={active ? 2.2 : 1.8} />
                <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
