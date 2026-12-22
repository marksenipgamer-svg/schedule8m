package ru.schedule8m.app

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import java.util.Calendar

/**
 * Strictly battery-safe scheduler:
 * - Mon–Wed, Fri 08:00–15:30 and Thu 08:00–16:20 (with РМГ): wakes ONCE per minute aligned to :00.
 * - Outside active window and on weekends: cancels minute ticks and sets ONE single alarm for next 08:00.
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
        val now = Calendar.getInstance()
        val day = now.get(Calendar.DAY_OF_WEEK)
        val nowMin = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE)
        val activeEnd = ScheduleData.activeEndForDay(day, includeRmg)

        val next = Calendar.getInstance().apply {
            set(Calendar.SECOND, 1)
            set(Calendar.MILLISECOND, 0)
        }

        if (ScheduleData.isWeekday(day) && nowMin >= ScheduleData.ACTIVE_START_MIN && nowMin < activeEnd) {
            // Active window: strictly next minute boundary
            next.add(Calendar.MINUTE, 1)
            return next.timeInMillis
        }

        // Rest window: jump directly to 08:00 on the next weekday (ZERO wakeups overnight or weekends)
        next.set(Calendar.HOUR_OF_DAY, 8)
        next.set(Calendar.MINUTE, 0)
        if (!ScheduleData.isWeekday(day) || nowMin >= activeEnd) {
            do {
                next.add(Calendar.DAY_OF_YEAR, 1)
            } while (!ScheduleData.isWeekday(next.get(Calendar.DAY_OF_WEEK)))
        }
        return next.timeInMillis
    }
}
