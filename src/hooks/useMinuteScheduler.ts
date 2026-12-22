import { useEffect, useState } from 'react';
import { ACTIVE_START_MIN, getActiveEndMinute } from '../lib/scheduleEngine';

/**
 * Battery-optimized clock aligned strictly to the :00 second boundary.
 * Sleeps when tab is hidden or outside active Mon–Fri lesson window.
 */
export function useMinuteScheduler(includeRmgThursday: boolean, paused: boolean): Date {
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
      const isWeekday = day >= 1 && day <= 5;
      const activeEnd = getActiveEndMinute(day, includeRmgThursday);

      // Compute exact ms until next minute boundary (:00.05)
      let delayMs = (60 - current.getSeconds()) * 1000 - current.getMilliseconds() + 50;
      if (delayMs < 500) delayMs += 60_000;

      // During off-hours / weekends, avoid waking every minute — sleep up to 15 min chunks
      const isResting = !isWeekday || minutes < ACTIVE_START_MIN || minutes >= activeEnd;
      if (isResting) {
        delayMs = Math.max(delayMs, 5 * 60_000);
        // Wake right at 08:00 if we are on a weekday morning
        if (isWeekday && minutes < ACTIVE_START_MIN) {
          const msToEight =
            (ACTIVE_START_MIN - minutes) * 60_000 -
            current.getSeconds() * 1000 -
            current.getMilliseconds() +
            100;
          if (msToEight > 500) {
            delayMs = Math.min(msToEight, 15 * 60_000);
          }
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
  }, [includeRmgThursday, paused]);

  return now;
}
