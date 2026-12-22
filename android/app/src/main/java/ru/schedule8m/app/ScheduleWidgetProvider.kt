package ru.schedule8m.app

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.view.View
import android.widget.RemoteViews

class ScheduleWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        val snapshot = ScheduleData.snapshotNow(context)
        appWidgetIds.forEach { id ->
            appWidgetManager.updateAppWidget(id, buildViews(context, snapshot))
        }
        UpdateScheduler.scheduleNextAlarm(context)
    }

    override fun onEnabled(context: Context) {
        super.onEnabled(context)
        UpdateScheduler.triggerNowAndScheduleNext(context)
    }

    companion object {
        fun updateAll(context: Context, snapshot: ScheduleSnapshot) {
            val manager = AppWidgetManager.getInstance(context)
            val ids = manager.getAppWidgetIds(
                ComponentName(context, ScheduleWidgetProvider::class.java)
            )
            if (ids.isEmpty()) return
            val views = buildViews(context, snapshot)
            ids.forEach { id -> manager.updateAppWidget(id, views) }
        }

        private fun buildViews(context: Context, snapshot: ScheduleSnapshot): RemoteViews {
            val views = RemoteViews(context.packageName, R.layout.widget_schedule)
            views.setTextViewText(R.id.widget_status, snapshot.statusText)
            views.setTextViewText(R.id.widget_time, snapshot.timeText)
            views.setTextViewText(R.id.widget_subject, snapshot.headline)
            views.setTextViewText(R.id.widget_next, snapshot.nextLine)

            if (snapshot.isPaused || snapshot.room.isEmpty()) {
                views.setViewVisibility(R.id.widget_room_block, View.GONE)
            } else {
                views.setViewVisibility(R.id.widget_room_block, View.VISIBLE)
                views.setTextViewText(R.id.widget_room, snapshot.room)
            }

            val openIntent = PendingIntent.getActivity(
                context,
                1,
                Intent(context, MainActivity::class.java),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_root, openIntent)
            return views
        }
    }
}
