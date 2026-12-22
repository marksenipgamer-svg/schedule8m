package ru.schedule8m.app

import android.content.Context
import java.util.Calendar
import java.util.Locale

data class LessonSlot(
    val index: Int,
    val startMin: Int,
    val endMin: Int,
    val subject: String,
    val teacher: String,
    val room: String,
    val sub1: Triple<String, String, String>? = null, // subject, teacher, room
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
    val room: String
)

data class ScheduleSnapshot(
    val isRest: Boolean,
    val statusText: String,
    val headline: String,
    val detail: String,
    val room: String,
    val nextLine: String,
    val timeText: String,
    val notifTitle: String,
    val notifBody: String,
    val progressPercent: Int
)

object SchedulePrefs {
    private const val FILE = "schedule_8m_prefs"
    private const val KEY_SUBGROUP = "subgroup" // 0 = both, 1 = first, 2 = second
    private const val KEY_RMG = "include_rmg_thu"

    fun getSubgroup(context: Context): Int =
        context.getSharedPreferences(FILE, Context.MODE_PRIVATE).getInt(KEY_SUBGROUP, 0)

    fun setSubgroup(context: Context, value: Int) {
        context.getSharedPreferences(FILE, Context.MODE_PRIVATE)
            .edit().putInt(KEY_SUBGROUP, value.coerceIn(0, 2)).apply()
    }

    fun getIncludeRmg(context: Context): Boolean =
        context.getSharedPreferences(FILE, Context.MODE_PRIVATE).getBoolean(KEY_RMG, true)

    fun setIncludeRmg(context: Context, value: Boolean) {
        context.getSharedPreferences(FILE, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY_RMG, value).apply()
    }
}

object ScheduleData {
    const val ACTIVE_START_MIN = 8 * 60 // 08:00
    const val ACTIVE_END_DEFAULT_MIN = 15 * 60 + 30 // 15:30
    const val ACTIVE_END_THU_MIN = 16 * 60 + 20 // 16:20 (РМГ)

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
        return LessonSlot(index, s, e, subject, teacher, room, sub1, sub2)
    }

    private val week: Map<Int, List<LessonSlot>> = mapOf(
        Calendar.MONDAY to listOf(
            slot(1, "Разговоры о важном", "Алфимова А.С.", "310"),
            slot(2, "Геометрия", "Алфимова А.С.", "310"),
            slot(3, "Физ-ра", "Казаченкова С.В.", "310"),
            slot(4, "Биология", "Комиссарова Н.Н.", "310"),
            slot(5, "Алгебра", "Алфимова А.С.", "310"),
            slot(6, "Физика", "Михайлова Ю.С.", "310"),
            slot(7, "Рус. яз.", "Хоминская М.Г.", "310")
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
            slot(7, "Физ ВД", "Михайлова Ю.С.", "310")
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

    fun formatMin(totalMin: Int): String {
        val h = (totalMin / 60) % 24
        val m = totalMin % 60
        return String.format(Locale.US, "%02d:%02d", h, m)
    }

    fun isWeekday(calDay: Int): Boolean =
        calDay in Calendar.MONDAY..Calendar.FRIDAY

    fun activeEndForDay(calDay: Int, includeRmg: Boolean): Int =
        if (calDay == Calendar.THURSDAY && includeRmg) ACTIVE_END_THU_MIN else ACTIVE_END_DEFAULT_MIN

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
            room = picked?.third ?: slot.room
        )
    }

    private fun nextWakeLabel(calDay: Int, nowMin: Int, includeRmg: Boolean): String {
        if (isWeekday(calDay) && nowMin < ACTIVE_START_MIN) {
            return "сегодня в 08:00"
        }
        if (isWeekday(calDay) && nowMin >= activeEndForDay(calDay, includeRmg)) {
            if (calDay == Calendar.FRIDAY) return "Пн в 08:00"
            return "${dayShorts[calDay + 1] ?: "завтра"} в 08:00"
        }
        return "Пн в 08:00"
    }

    fun snapshotNow(context: Context, cal: Calendar = Calendar.getInstance()): ScheduleSnapshot {
        val subgroup = SchedulePrefs.getSubgroup(context)
        val includeRmg = SchedulePrefs.getIncludeRmg(context)
        val day = cal.get(Calendar.DAY_OF_WEEK)
        val nowMin = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
        val timeText = formatMin(nowMin)
        val activeEnd = activeEndForDay(day, includeRmg)

        if (!isWeekday(day) || nowMin < ACTIVE_START_MIN || nowMin >= activeEnd) {
            val wake = nextWakeLabel(day, nowMin, includeRmg)
            return ScheduleSnapshot(
                isRest = true,
                statusText = "пауза",
                headline = "отдых",
                detail = "Старт: $wake",
                room = "",
                nextLine = "Обновления остановлены до $wake",
                timeText = timeText,
                notifTitle = "отдых",
                notifBody = "Обновления на паузе · старт: $wake",
                progressPercent = 0
            )
        }

        val today = (week[day] ?: emptyList())
            .filter { !(day == Calendar.THURSDAY && !includeRmg && it.index == 8) }
            .map { resolve(it, subgroup) }

        val currentIdx = today.indexOfFirst { nowMin >= it.startMin && nowMin < it.endMin }
        if (currentIdx >= 0) {
            val current = today[currentIdx]
            val next = today.getOrNull(currentIdx + 1)
            val remaining = (current.endMin - nowMin).coerceAtLeast(1)
            val pct = (((nowMin - current.startMin) * 100) / (current.endMin - current.startMin).coerceAtLeast(1))
                .coerceIn(0, 100)
            val nextText = if (next != null) {
                val roomNote = if (next.room != current.room) " · смена → ${next.room}" else ""
                "Далее: ${next.subject} (${next.startText}, ${next.room})$roomNote"
            } else {
                "Последний урок сегодня"
            }
            return ScheduleSnapshot(
                isRest = false,
                statusText = "${current.index}-й урок · осталось $remaining мин",
                headline = current.subject,
                detail = "${current.startText}–${current.endText} · ${current.teacher}",
                room = current.room,
                nextLine = nextText,
                timeText = timeText,
                notifTitle = "${current.subject} · каб. ${current.room}",
                notifBody = "До конца $remaining мин · $nextText",
                progressPercent = pct
            )
        }

        val nextIdx = today.indexOfFirst { it.startMin > nowMin }
        if (nextIdx >= 0) {
            val next = today[nextIdx]
            val prev = if (nextIdx > 0) today[nextIdx - 1] else null
            val mins = (next.startMin - nowMin).coerceAtLeast(1)
            val isBefore = nextIdx == 0
            val swap = prev != null && prev.room != next.room
            val nextLine = if (swap && prev != null) {
                "Смена кабинета: ${prev.room} → ${next.room}"
            } else {
                "${next.startText}–${next.endText} · ${next.teacher}"
            }
            return ScheduleSnapshot(
                isRest = false,
                statusText = "${if (isBefore) "До 1-го урока" else "Перемена"} · $mins мин",
                headline = next.subject,
                detail = "Начало в ${next.startText} · ${next.teacher}",
                room = next.room,
                nextLine = nextLine,
                timeText = timeText,
                notifTitle = "Далее: ${next.subject} · каб. ${next.room}",
                notifBody = "${if (isBefore) "Через" else "Перемена"} $mins мин · в ${next.startText}" +
                    if (swap && prev != null) " · ${prev.room}→${next.room}" else "",
                progressPercent = 0
            )
        }

        val wake = nextWakeLabel(day, activeEnd, includeRmg)
        return ScheduleSnapshot(
            isRest = true,
            statusText = "пауза",
            headline = "отдых",
            detail = "Уроки закончились · $wake",
            room = "",
            nextLine = "Обновления остановлены до $wake",
            timeText = timeText,
            notifTitle = "отдых",
            notifBody = "Уроки закончились · старт: $wake",
            progressPercent = 100
        )
    }
}
