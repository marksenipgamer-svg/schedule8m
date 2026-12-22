package ru.schedule8m.app

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import java.util.Calendar

/**
 * Battery-safe scheduler:
 * - Active windows on school days: ticks ONCE per minute aligned to :01.
 * - Rest gaps, nights, weekends, and vacations/holidays: ZERO minute ticks; jumps straight to next 08:00 or 17:30.
 */
object UpdateScheduler {
    const val ACTION_TICK = "ru.schedule8m.app.ACTION_TICK"
    private const val REQ_CODE = 8042

    fun triggerNowAndScheduleNext(context: Context) {
        val snapshot = ScheduleData.snapshotNow(context)
        ScheduleWidgetProvider.updateAll(context, snapshot)
        NotificationHelper.showOrUpdate(context, snapshot)
        scheduleNextAlarm(context)
    }

    fun scheduleNextAlarm(context: Context) {
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val intent = Intent(context, UpdateReceiver::class.java).apply { action = ACTION_TICK }
        val pi = PendingIntent.getBroadcast(
            context,
            REQ_CODE,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val triggerAtMillis = computeNextTriggerMillis(context)
        try {
            val canExact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarmManager.canScheduleExactAlarms()
            if (canExact) {
                alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
            } else {
                alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
            }
        } catch (_: SecurityException) {
            alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
        }
    }

    private fun computeNextTriggerMillis(context: Context): Long {
        val includeRmg = SchedulePrefs.getIncludeRmg(context)
        val vacations = SchedulePrefs.getVacations(context)
        val now = Calendar.getInstance()
        val dateKey = ScheduleData.formatDateKey(now)
        val day = now.get(Calendar.DAY_OF_WEEK)
        val nowMin = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE)
        val isHoliday = ScheduleData.findHoliday(dateKey, vacations) != null
        val windows = if (isHoliday) emptyList() else ScheduleData.activeWindowsForDay(day, includeRmg)

        val next = Calendar.getInstance().apply {
            set(Calendar.SECOND, 1)
            set(Calendar.MILLISECOND, 0)
        }

        val insideWindow = windows.any { nowMin >= it.startMin && nowMin < it.endMin }
        if (insideWindow) {
            next.add(Calendar.MINUTE, 1)
            return next.timeInMillis
        }

        val upcomingToday = windows.firstOrNull { it.startMin > nowMin }
        if (upcomingToday != null) {
            next.set(Calendar.HOUR_OF_DAY, upcomingToday.startMin / 60)
            next.set(Calendar.MINUTE, upcomingToday.startMin % 60)
            return next.timeInMillis
        }

        // Jump straight to 08:00 on next non-holiday weekday
        next.set(Calendar.HOUR_OF_DAY, 8)
        next.set(Calendar.MINUTE, 0)
        for (i in 1..60) {
            next.add(Calendar.DAY_OF_YEAR, 1)
            val d = next.get(Calendar.DAY_OF_WEEK)
            if (ScheduleData.isWeekday(d) && ScheduleData.findHoliday(ScheduleData.formatDateKey(next), vacations) == null) {
                break
            }
        }
        return next.timeInMillis
    }
}
