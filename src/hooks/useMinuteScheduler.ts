import { useEffect, useState } from 'react';
import {
  findHolidayForDate,
  formatDateKey,
  getActiveWindowsForDay,
  isMinuteInWindows,
} from '../lib/scheduleEngine';
import type { VacationRange } from '../types/schedule';

/**
 * Battery-optimized clock aligned strictly to the :00 second boundary.
 * Sleeps when tab is hidden, on holidays/weekends, and outside Mon–Fri active windows.
 */
export function useMinuteScheduler(
  includeRmgThursday: boolean,
  vacations: VacationRange[],
  paused: boolean,
): Date {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    if (paused) return;

    let timerId: number | null = null;

    const clearTimer = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    };

    const scheduleNext = () => {
      clearTimer();
      if (document.visibilityState === 'hidden') return;

      const current = new Date();
      setNow(current);

      const day = current.getDay();
      const minutes = current.getHours() * 60 + current.getMinutes();
      const isHoliday = Boolean(findHolidayForDate(formatDateKey(current), vacations));
      const windows = isHoliday ? [] : getActiveWindowsForDay(day, includeRmgThursday);

      let delayMs = (60 - current.getSeconds()) * 1000 - current.getMilliseconds() + 50;
      if (delayMs < 500) delayMs += 60_000;

      if (!isMinuteInWindows(minutes, windows)) {
        const upcomingToday = windows.find((w) => w.startMin > minutes);
        if (upcomingToday) {
          const msToNextWindow =
            (upcomingToday.startMin - minutes) * 60_000 -
            current.getSeconds() * 1000 -
            current.getMilliseconds() +
            100;
          delayMs = Math.max(delayMs, Math.min(msToNextWindow, 15 * 60_000));
        } else {
          delayMs = Math.max(delayMs, 15 * 60_000);
        }
      }

      timerId = window.setTimeout(scheduleNext, delayMs);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        scheduleNext();
      } else {
        clearTimer();
      }
    };

    scheduleNext();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearTimer();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [includeRmgThursday, vacations, paused]);

  return now;
}
