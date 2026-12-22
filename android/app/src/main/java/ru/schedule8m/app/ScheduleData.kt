package ru.schedule8m.app

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar
import java.util.Locale

data class LessonSlot(
    val index: Int,
    val startMin: Int,
    val endMin: Int,
    val subject: String,
    val teacher: String,
    val room: String,
    val isExtra: Boolean = false,
    val sub1: Triple<String, String, String>? = null,
    val sub2: Triple<String, String, String>? = null
)

data class ResolvedLesson(
    val index: Int,
    val startText: String,
    val endText: String,
    val startMin: Int,
    val endMin: Int,
    val subject: String,
    val teacher: String,
    val room: String,
    val isExtra: Boolean
)

data class ActiveWindow(
    val startMin: Int,
    val endMin: Int
)

data class VacationRange(
    val id: String,
    val label: String,
    val start: String, // YYYY-MM-DD
    val end: String    // YYYY-MM-DD
)

data class DateOverride(
    val id: String,
    val date: String, // YYYY-MM-DD
    val lessonIndex: Int, // 1..9
    val subject: String,
    val room: String,
    val teacher: String,
    val cancelled: Boolean
)

data class WeekdayEdit(
    val dayOfWeek: Int, // Calendar.MONDAY..FRIDAY
    val lessonIndex: Int,
    val subject: String,
    val room: String,
    val teacher: String
)

data class ScheduleSnapshot(
    val isPaused: Boolean,
    val hasNotification: Boolean,
    val statusText: String,
    val headline: String,
    val detail: String,
    val room: String,
    val nextLine: String,
    val dayLeftText: String,
    val timeText: String,
    val notifTitle: String,
    val notifBody: String,
    val progressPercent: Int
)

object SchedulePrefs {
    private const val FILE = "schedule_8m_prefs"
    private const val KEY_SUBGROUP = "subgroup"
    private const val KEY_RMG = "include_rmg_thu"
    private const val KEY_VACATIONS = "vacations_json"
    private const val KEY_OVERRIDES = "overrides_json"
    private const val KEY_WEEKDAY_EDITS = "weekday_edits_json"

    private fun prefs(context: Context) =
        context.getSharedPreferences(FILE, Context.MODE_PRIVATE)

    fun getSubgroup(context: Context): Int =
        prefs(context).getInt(KEY_SUBGROUP, 0)

    fun setSubgroup(context: Context, value: Int) {
        prefs(context).edit().putInt(KEY_SUBGROUP, value.coerceIn(0, 2)).apply()
    }

    fun getIncludeRmg(context: Context): Boolean =
        prefs(context).getBoolean(KEY_RMG, true)

    fun setIncludeRmg(context: Context, value: Boolean) {
        prefs(context).edit().putBoolean(KEY_RMG, value).apply()
    }

    fun getVacations(context: Context): List<VacationRange> {
        val raw = prefs(context).getString(KEY_VACATIONS, "[]") ?: "[]"
        return try {
            val arr = JSONArray(raw)
            List(arr.length()) { i ->
                val obj = arr.getJSONObject(i)
                VacationRange(
                    id = obj.optString("id", "$i"),
                    label = obj.optString("label", "Каникулы"),
                    start = obj.optString("start", ""),
                    end = obj.optString("end", "")
                )
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun saveVacations(context: Context, list: List<VacationRange>) {
        val arr = JSONArray()
        list.forEach { v ->
            arr.put(JSONObject().apply {
                put("id", v.id)
                put("label", v.label)
                put("start", v.start)
                put("end", v.end)
            })
        }
        prefs(context).edit().putString(KEY_VACATIONS, arr.toString()).apply()
    }

    fun getOverrides(context: Context): List<DateOverride> {
        val raw = prefs(context).getString(KEY_OVERRIDES, "[]") ?: "[]"
        return try {
            val arr = JSONArray(raw)
            List(arr.length()) { i ->
                val obj = arr.getJSONObject(i)
                DateOverride(
                    id = obj.optString("id", "$i"),
                    date = obj.optString("date", ""),
                    lessonIndex = obj.optInt("lessonIndex", 1),
                    subject = obj.optString("subject", ""),
                    room = obj.optString("room", ""),
                    teacher = obj.optString("teacher", ""),
                    cancelled = obj.optBoolean("cancelled", false)
                )
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun saveOverrides(context: Context, list: List<DateOverride>) {
        val arr = JSONArray()
        list.forEach { o ->
            arr.put(JSONObject().apply {
                put("id", o.id)
                put("date", o.date)
                put("lessonIndex", o.lessonIndex)
                put("subject", o.subject)
                put("room", o.room)
                put("teacher", o.teacher)
                put("cancelled", o.cancelled)
            })
        }
        prefs(context).edit().putString(KEY_OVERRIDES, arr.toString()).apply()
    }

    fun getWeekdayEdits(context: Context): List<WeekdayEdit> {
        val raw = prefs(context).getString(KEY_WEEKDAY_EDITS, "[]") ?: "[]"
        return try {
            val arr = JSONArray(raw)
            List(arr.length()) { i ->
                val obj = arr.getJSONObject(i)
                WeekdayEdit(
                    dayOfWeek = obj.optInt("dayOfWeek", Calendar.MONDAY),
                    lessonIndex = obj.optInt("lessonIndex", 1),
                    subject = obj.optString("subject", ""),
                    room = obj.optString("room", ""),
                    teacher = obj.optString("teacher", "")
                )
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun saveWeekdayEdit(context: Context, edit: WeekdayEdit) {
        val updated = getWeekdayEdits(context)
            .filterNot { it.dayOfWeek == edit.dayOfWeek && it.lessonIndex == edit.lessonIndex } + edit
        val arr = JSONArray()
        updated.forEach { e ->
            arr.put(JSONObject().apply {
                put("dayOfWeek", e.dayOfWeek)
                put("lessonIndex", e.lessonIndex)
                put("subject", e.subject)
                put("room", e.room)
                put("teacher", e.teacher)
            })
        }
        prefs(context).edit().putString(KEY_WEEKDAY_EDITS, arr.toString()).apply()
    }

    fun clearWeekdayEdits(context: Context) {
        prefs(context).edit().remove(KEY_WEEKDAY_EDITS).apply()
    }
}

object ScheduleData {
    const val ACTIVE_START_MIN = 8 * 60 // 08:00
    const val ACTIVE_END_DEFAULT_MIN = 15 * 60 + 30 // 15:30
    const val ACTIVE_END_THU_MIN = 16 * 60 + 20 // 16:20 (РМГ)
    const val EXTRA_NOTIFY_START_MIN = 17 * 60 + 30 // 17:30
    const val EXTRA_MON_END_MIN = 19 * 60 + 5 // 19:05
    const val EXTRA_WED_END_MIN = 18 * 60 + 30 // 18:30

    private val dayShorts = mapOf(
        Calendar.MONDAY to "Пн",
        Calendar.TUESDAY to "Вт",
        Calendar.WEDNESDAY to "Ср",
        Calendar.THURSDAY to "Чт",
        Calendar.FRIDAY to "Пт",
        Calendar.SATURDAY to "Сб",
        Calendar.SUNDAY to "Вс"
    )

    private val bells = arrayOf(
        8 * 60 + 30 to 9 * 60 + 15,   // 1
        9 * 60 + 25 to 10 * 60 + 10,  // 2
        10 * 60 + 30 to 11 * 60 + 15, // 3
        11 * 60 + 35 to 12 * 60 + 20, // 4
        12 * 60 + 30 to 13 * 60 + 15, // 5
        13 * 60 + 35 to 14 * 60 + 20, // 6
        14 * 60 + 40 to 15 * 60 + 25, // 7
        15 * 60 + 35 to 16 * 60 + 20  // 8 (РМГ Чт)
    )

    private fun slot(
        index: Int,
        subject: String,
        teacher: String,
        room: String,
        sub1: Triple<String, String, String>? = null,
        sub2: Triple<String, String, String>? = null
    ): LessonSlot {
        val (s, e) = bells[index - 1]
        return LessonSlot(index, s, e, subject, teacher, room, false, sub1, sub2)
    }

    private fun extra(startMin: Int, endMin: Int, subject: String): LessonSlot =
        LessonSlot(9, startMin, endMin, subject, "", "", true)

    private val week: Map<Int, List<LessonSlot>> = mapOf(
        Calendar.MONDAY to listOf(
            slot(1, "Разговоры о важном", "Алфимова А.С.", "310"),
            slot(2, "Геометрия", "Алфимова А.С.", "310"),
            slot(3, "Физ-ра", "Казаченкова С.В.", "310"),
            slot(4, "Биология", "Комиссарова Н.Н.", "310"),
            slot(5, "Алгебра", "Алфимова А.С.", "310"),
            slot(6, "Физика", "Михайлова Ю.С.", "310"),
            slot(7, "Рус. яз.", "Хоминская М.Г.", "310"),
            extra(17 * 60 + 45, EXTRA_MON_END_MIN, "Доп. матем")
        ),
        Calendar.TUESDAY to listOf(
            slot(1, "Рус. яз.", "Хоминская М.Г.", "310"),
            slot(2, "История", "Воробьев А.В.", "310"),
            slot(3, "СПЕЦМАТ", "Алфимова А.С.", "310"),
            slot(
                4, "Англ. яз.", "Рябова Е.В. / Пешкова Е.В.", "310",
                sub1 = Triple("Англ. яз.", "Рябова Е.В.", "310"),
                sub2 = Triple("Англ. яз.", "Пешкова Е.В.", "310")
            ),
            slot(5, "Химия", "Кузнецова А.О.", "310"),
            slot(6, "География", "Крысанова О.А.", "310"),
            slot(7, "Лит-ра", "Хоминская М.Г.", "310")
        ),
        Calendar.WEDNESDAY to listOf(
            slot(1, "Рус. яз.", "Хоминская М.Г.", "310"),
            slot(2, "Алгебра", "Алфимова А.С.", "310"),
            slot(3, "ОБЗР", "Хоботов А.Н.", "310"),
            slot(4, "Геометрия", "Алфимова А.С.", "310"),
            slot(
                5, "Англ. яз. / Инф.", "Рябова Е.В. / Алфимова А.С.", "416/310",
                sub1 = Triple("Англ. яз.", "Рябова Е.В.", "416"),
                sub2 = Triple("Информатика", "Алфимова А.С.", "310")
            ),
            slot(
                6, "Инф. / Англ. яз.", "Алфимова А.С. / Пешкова Е.В.", "310/416",
                sub1 = Triple("Информатика", "Алфимова А.С.", "310"),
                sub2 = Triple("Англ. яз.", "Пешкова Е.В.", "416")
            ),
            slot(7, "Физ ВД", "Михайлова Ю.С.", "310"),
            extra(17 * 60 + 45, EXTRA_WED_END_MIN, "Доп. матем")
        ),
        Calendar.THURSDAY to listOf(
            slot(
                1, "Англ. яз.", "Рябова Е.В. / Пешкова Е.В.", "310",
                sub1 = Triple("Англ. яз.", "Рябова Е.В.", "310"),
                sub2 = Triple("Англ. яз.", "Пешкова Е.В.", "310")
            ),
            slot(2, "История", "Воробьев А.В.", "310"),
            slot(3, "Химия", "Кузнецова А.О.", "310"),
            slot(4, "Физ-ра", "Казаченкова С.В.", "310"),
            slot(5, "Алгебра", "Алфимова А.С.", "310"),
            slot(6, "СПЕЦМАТ", "Алфимова А.С.", "310"),
            slot(7, "Биология", "Комиссарова Н.Н.", "310"),
            slot(8, "РМГ", "Алфимова А.С.", "310")
        ),
        Calendar.FRIDAY to listOf(
            slot(1, "Геометрия", "Алфимова А.С.", "310"),
            slot(2, "География", "Крысанова О.А.", "310"),
            slot(3, "Физика", "Михайлова Ю.С.", "310"),
            slot(4, "История", "Воробьев А.В.", "310"),
            slot(5, "ВС", "Алфимова А.С.", "310"),
            slot(6, "Алгебра", "Алфимова А.С.", "310"),
            slot(7, "Лит-ра", "Хоминская М.Г.", "310")
        )
    )

    fun formatDateKey(cal: Calendar): String = String.format(
        Locale.US,
        "%04d-%02d-%02d",
        cal.get(Calendar.YEAR),
        cal.get(Calendar.MONTH) + 1,
        cal.get(Calendar.DAY_OF_MONTH)
    )

    fun formatShortDate(key: String): String {
        val parts = key.split("-")
        return if (parts.size == 3) "${parts[2]}.${parts[1]}" else key
    }

    fun formatMin(totalMin: Int): String {
        val h = (totalMin / 60) % 24
        val m = totalMin % 60
        return String.format(Locale.US, "%02d:%02d", h, m)
    }

    fun isWeekday(calDay: Int): Boolean =
        calDay in Calendar.MONDAY..Calendar.FRIDAY

    fun findHoliday(dateKey: String, vacations: List<VacationRange>): VacationRange? =
        vacations.firstOrNull { v ->
            val start = if (v.start <= v.end) v.start else v.end
            val end = if (v.start <= v.end) v.end else v.start
            dateKey in start..end
        }

    fun activeWindowsForDay(calDay: Int, includeRmg: Boolean): List<ActiveWindow> = when (calDay) {
        Calendar.MONDAY -> listOf(
            ActiveWindow(ACTIVE_START_MIN, ACTIVE_END_DEFAULT_MIN),
            ActiveWindow(EXTRA_NOTIFY_START_MIN, EXTRA_MON_END_MIN)
        )
        Calendar.WEDNESDAY -> listOf(
            ActiveWindow(ACTIVE_START_MIN, ACTIVE_END_DEFAULT_MIN),
            ActiveWindow(EXTRA_NOTIFY_START_MIN, EXTRA_WED_END_MIN)
        )
        Calendar.THURSDAY -> listOf(
            ActiveWindow(ACTIVE_START_MIN, if (includeRmg) ACTIVE_END_THU_MIN else ACTIVE_END_DEFAULT_MIN)
        )
        Calendar.TUESDAY, Calendar.FRIDAY -> listOf(
            ActiveWindow(ACTIVE_START_MIN, ACTIVE_END_DEFAULT_MIN)
        )
        else -> emptyList()
    }

    fun baseSlotsForDay(context: Context, calDay: Int): List<LessonSlot> {
        val edits = SchedulePrefs.getWeekdayEdits(context).filter { it.dayOfWeek == calDay }
        return (week[calDay] ?: emptyList()).map { slot ->
            val edit = edits.firstOrNull { it.lessonIndex == slot.index }
            if (edit != null) {
                slot.copy(
                    subject = edit.subject.ifBlank { slot.subject },
                    room = edit.room,
                    teacher = edit.teacher,
                    sub1 = null,
                    sub2 = null
                )
            } else {
                slot
            }
        }
    }

    private fun resolve(slot: LessonSlot, subgroup: Int): ResolvedLesson {
        val picked = when (subgroup) {
            1 -> slot.sub1
            2 -> slot.sub2
            else -> null
        }
        return ResolvedLesson(
            index = slot.index,
            startText = formatMin(slot.startMin),
            endText = formatMin(slot.endMin),
            startMin = slot.startMin,
            endMin = slot.endMin,
            subject = picked?.first ?: slot.subject,
            teacher = picked?.second ?: slot.teacher,
            room = picked?.third ?: slot.room,
            isExtra = slot.isExtra
        )
    }

    private fun pluralLesson(count: Int): String {
        val m10 = count % 10
        val m100 = count % 100
        return when {
            m10 == 1 && m100 != 11 -> "урок"
            m10 in 2..4 && (m100 < 12 || m100 > 14) -> "урока"
            else -> "уроков"
        }
    }

    private fun computeDayLeftText(windowLessons: List<ResolvedLesson>, nowMin: Int): String {
        val remaining = windowLessons.filter { it.endMin > nowMin }
        if (remaining.isEmpty()) return ""
        val last = remaining.last()
        val afterCurrent = remaining.count { it.startMin > nowMin }
        val activeNow = remaining.any { nowMin >= it.startMin && nowMin < it.endMin }
        return if (activeNow) {
            if (afterCurrent == 0) "последний · до ${last.endText}"
            else "ещё $afterCurrent ${pluralLesson(afterCurrent)} · до ${last.endText}"
        } else {
            "всего ${remaining.size} ${pluralLesson(remaining.size)} · до ${last.endText}"
        }
    }

    private fun findNextSchoolDayLabel(fromCal: Calendar, vacations: List<VacationRange>): String {
        val cursor = fromCal.clone() as Calendar
        cursor.set(Calendar.HOUR_OF_DAY, 12)
        for (step in 1..60) {
            cursor.add(Calendar.DAY_OF_YEAR, 1)
            val dow = cursor.get(Calendar.DAY_OF_WEEK)
            if (!isWeekday(dow)) continue
            val key = formatDateKey(cursor)
            if (findHoliday(key, vacations) != null) continue
            return if (step == 1) "${dayShorts[dow] ?: "завтра"} в 08:00"
            else "${formatShortDate(key)} в 08:00"
        }
        return "в 08:00"
    }

    private fun roomSuffix(room: String): String =
        if (room.isNotEmpty()) " · каб. $room" else ""

    fun snapshotNow(context: Context, cal: Calendar = Calendar.getInstance()): ScheduleSnapshot {
        val subgroup = SchedulePrefs.getSubgroup(context)
        val includeRmg = SchedulePrefs.getIncludeRmg(context)
        val vacations = SchedulePrefs.getVacations(context)
        val overrides = SchedulePrefs.getOverrides(context)
        val dateKey = formatDateKey(cal)
        val day = cal.get(Calendar.DAY_OF_WEEK)
        val nowMin = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
        val timeText = formatMin(nowMin)

        // 1. Holidays / vacations
        val holiday = findHoliday(dateKey, vacations)
        if (holiday != null) {
            val label = holiday.label.trim().ifEmpty { "каникулы" }.lowercase(Locale.ROOT)
            val wake = findNextSchoolDayLabel(cal, vacations)
            return ScheduleSnapshot(
                isPaused = true,
                hasNotification = false,
                statusText = "8м",
                headline = label,
                detail = "Старт: $wake",
                room = "",
                nextLine = "Уведомления нет · до $wake",
                dayLeftText = "",
                timeText = timeText,
                notifTitle = "",
                notifBody = "",
                progressPercent = 0
            )
        }

        // 2. Weekends
        if (!isWeekday(day)) {
            val wake = findNextSchoolDayLabel(cal, vacations)
            return ScheduleSnapshot(
                isPaused = true,
                hasNotification = false,
                statusText = "8м",
                headline = "выходные",
                detail = "Старт: $wake",
                room = "",
                nextLine = "Уведомления нет · до $wake",
                dayLeftText = "",
                timeText = timeText,
                notifTitle = "",
                notifBody = "",
                progressPercent = 0
            )
        }

        val windows = activeWindowsForDay(day, includeRmg)
        val currentWindow = windows.firstOrNull { nowMin >= it.startMin && nowMin < it.endMin }

        // 3. Rest gap / nights
        if (currentWindow == null) {
            val upcomingToday = windows.firstOrNull { it.startMin > nowMin }
            val wake = if (upcomingToday != null) {
                "сегодня в ${formatMin(upcomingToday.startMin)}"
            } else {
                findNextSchoolDayLabel(cal, vacations)
            }
            return ScheduleSnapshot(
                isPaused = true,
                hasNotification = false,
                statusText = "8м",
                headline = "отдых",
                detail = "Старт: $wake",
                room = "",
                nextLine = "Уведомления нет · $wake",
                dayLeftText = "",
                timeText = timeText,
                notifTitle = "",
                notifBody = "",
                progressPercent = 0
            )
        }

        val todayOverrides = overrides.filter { it.date == dateKey }
        val baseLessons = baseSlotsForDay(context, day)
            .filter { !(day == Calendar.THURSDAY && !includeRmg && it.index == 8) }
            .map { resolve(it, subgroup) }
            .sortedBy { it.startMin }

        val appliedLessons = mutableListOf<ResolvedLesson>()
        for (lesson in baseLessons) {
            val match = todayOverrides.firstOrNull { it.lessonIndex == lesson.index }
            if (match == null) {
                appliedLessons.add(lesson)
            } else if (!match.cancelled) {
                appliedLessons.add(
                    lesson.copy(
                        subject = match.subject.ifBlank { lesson.subject },
                        room = match.room,
                        teacher = match.teacher
                    )
                )
            }
        }

        val windowLessons = appliedLessons.filter {
            it.startMin >= currentWindow.startMin && it.startMin < currentWindow.endMin
        }
        val dayLeftText = computeDayLeftText(windowLessons, nowMin)

        val currentIdx = windowLessons.indexOfFirst { nowMin >= it.startMin && nowMin < it.endMin }
        if (currentIdx >= 0) {
            val current = windowLessons[currentIdx]
            val next = windowLessons.getOrNull(currentIdx + 1)
            val remaining = (current.endMin - nowMin).coerceAtLeast(1)
            val pct = (((nowMin - current.startMin) * 100) / (current.endMin - current.startMin).coerceAtLeast(1))
                .coerceIn(0, 100)
            val nextText = if (next != null) {
                val nextRoom = if (next.room.isNotEmpty()) ", ${next.room}" else ""
                "Далее: ${next.subject} (${next.startText}$nextRoom)"
            } else {
                dayLeftText.ifEmpty { if (current.isExtra) "Доп. занятие" else "Последний урок" }
            }
            val labelPrefix = if (current.isExtra) "Доп. занятие" else "${current.index}-й урок"
            val detail = if (current.teacher.isNotEmpty()) {
                "${current.startText}–${current.endText} · ${current.teacher}"
            } else {
                "${current.startText}–${current.endText}"
            }
            val notifBody = if (next != null) {
                "До конца $remaining мин · Далее: ${next.subject} (${next.startText}${if (next.room.isNotEmpty()) ", ${next.room}" else ""})"
            } else {
                "До конца $remaining мин · $dayLeftText"
            }
            return ScheduleSnapshot(
                isPaused = false,
                hasNotification = true,
                statusText = "$labelPrefix · $remaining мин",
                headline = current.subject,
                detail = detail,
                room = current.room,
                nextLine = if (next != null && dayLeftText.isNotEmpty()) "$nextText · $dayLeftText" else nextText,
                dayLeftText = dayLeftText,
                timeText = timeText,
                notifTitle = "${current.subject}${roomSuffix(current.room)}",
                notifBody = notifBody,
                progressPercent = pct
            )
        }

        val nextIdx = windowLessons.indexOfFirst { it.startMin > nowMin }
        if (nextIdx >= 0) {
            val next = windowLessons[nextIdx]
            val mins = (next.startMin - nowMin).coerceAtLeast(1)
            val isBefore = nextIdx == 0
            val waitLabel = if (isBefore) {
                if (next.isExtra) "Скоро доп. матем" else "До 1-го урока"
            } else {
                "Перемена"
            }
            return ScheduleSnapshot(
                isPaused = false,
                hasNotification = true,
                statusText = "$waitLabel · $mins мин",
                headline = next.subject,
                detail = "Начало в ${next.startText}" + if (next.teacher.isNotEmpty()) " · ${next.teacher}" else "",
                room = next.room,
                nextLine = if (dayLeftText.isNotEmpty()) "${next.startText}–${next.endText} · $dayLeftText" else "${next.startText}–${next.endText}",
                dayLeftText = dayLeftText,
                timeText = timeText,
                notifTitle = "Далее: ${next.subject}${roomSuffix(next.room)}",
                notifBody = "${if (isBefore) "Через" else "Перемена"} $mins мин · в ${next.startText}" +
                    if (dayLeftText.isNotEmpty()) " · $dayLeftText" else "",
                progressPercent = 0
            )
        }

        val wake = findNextSchoolDayLabel(cal, vacations)
        return ScheduleSnapshot(
            isPaused = true,
            hasNotification = false,
            statusText = "8м",
            headline = "отдых",
            detail = "Старт: $wake",
            room = "",
            nextLine = "Уведомления нет · $wake",
            dayLeftText = "",
            timeText = timeText,
            notifTitle = "",
            notifBody = "",
            progressPercent = 100
        )
    }
}
