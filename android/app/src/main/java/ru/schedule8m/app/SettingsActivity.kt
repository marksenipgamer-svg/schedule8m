package ru.schedule8m.app

import android.app.DatePickerDialog
import android.graphics.Color
import android.os.Bundle
import android.widget.ArrayAdapter
import android.widget.Button
import android.widget.CheckBox
import android.widget.EditText
import android.widget.ImageButton
import android.widget.LinearLayout
import android.widget.Spinner
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import java.util.Calendar
import java.util.Locale

class SettingsActivity : AppCompatActivity() {

    private var vacStart = ""
    private var vacEnd = ""
    private var ovrDate = ""

    private lateinit var btnVacStart: Button
    private lateinit var btnVacEnd: Button
    private lateinit var inputVacLabel: EditText
    private lateinit var listVacations: LinearLayout

    private lateinit var btnOvrDate: Button
    private lateinit var spinnerOvrLesson: Spinner
    private lateinit var checkOvrCancel: CheckBox
    private lateinit var inputOvrSubject: EditText
    private lateinit var inputOvrRoom: EditText
    private lateinit var inputOvrTeacher: EditText
    private lateinit var listOverrides: LinearLayout

    private lateinit var spinnerEditDay: Spinner
    private lateinit var spinnerEditLesson: Spinner
    private lateinit var inputEditSubject: EditText
    private lateinit var inputEditRoom: EditText
    private lateinit var inputEditTeacher: EditText

    private val dayValues = arrayOf(
        Calendar.MONDAY,
        Calendar.TUESDAY,
        Calendar.WEDNESDAY,
        Calendar.THURSDAY,
        Calendar.FRIDAY
    )
    private val dayLabels = arrayOf("Понедельник", "Вторник", "Среда", "Четверг", "Пятница")
    private val lessonValues = arrayOf(1, 2, 3, 4, 5, 6, 7, 8, 9)
    private val lessonLabels = arrayOf(
        "1 урок", "2 урок", "3 урок", "4 урок",
        "5 урок", "6 урок", "7 урок", "8 урок (РМГ)", "Доп. матем (17:45)"
    )

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_settings)

        findViewById<ImageButton>(R.id.btn_back_settings).setOnClickListener { finish() }

        val today = ScheduleData.formatDateKey(Calendar.getInstance())
        vacStart = today
        vacEnd = today
        ovrDate = today

        btnVacStart = findViewById(R.id.btn_vac_start)
        btnVacEnd = findViewById(R.id.btn_vac_end)
        inputVacLabel = findViewById(R.id.input_vac_label)
        listVacations = findViewById(R.id.list_vacations)

        btnVacStart.text = "С: ${ScheduleData.formatShortDate(vacStart)}"
        btnVacEnd.text = "По: ${ScheduleData.formatShortDate(vacEnd)}"
        btnVacStart.setOnClickListener {
            pickDate { key ->
                vacStart = key
                btnVacStart.text = "С: ${ScheduleData.formatShortDate(key)}"
            }
        }
        btnVacEnd.setOnClickListener {
            pickDate { key ->
                vacEnd = key
                btnVacEnd.text = "По: ${ScheduleData.formatShortDate(key)}"
            }
        }
        findViewById<Button>(R.id.btn_add_vac).setOnClickListener { addVacation() }

        btnOvrDate = findViewById(R.id.btn_ovr_date)
        spinnerOvrLesson = findViewById(R.id.spinner_ovr_lesson)
        checkOvrCancel = findViewById(R.id.check_ovr_cancel)
        inputOvrSubject = findViewById(R.id.input_ovr_subject)
        inputOvrRoom = findViewById(R.id.input_ovr_room)
        inputOvrTeacher = findViewById(R.id.input_ovr_teacher)
        listOverrides = findViewById(R.id.list_overrides)

        btnOvrDate.text = "Дата: ${ScheduleData.formatShortDate(ovrDate)}"
        btnOvrDate.setOnClickListener {
            pickDate { key ->
                ovrDate = key
                btnOvrDate.text = "Дата: ${ScheduleData.formatShortDate(key)}"
            }
        }

        val lessonAdapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, lessonLabels)
        spinnerOvrLesson.adapter = lessonAdapter
        findViewById<Button>(R.id.btn_add_ovr).setOnClickListener { addOverride() }

        spinnerEditDay = findViewById(R.id.spinner_edit_day)
        spinnerEditLesson = findViewById(R.id.spinner_edit_lesson)
        inputEditSubject = findViewById(R.id.input_edit_subject)
        inputEditRoom = findViewById(R.id.input_edit_room)
        inputEditTeacher = findViewById(R.id.input_edit_teacher)

        spinnerEditDay.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, dayLabels)
        spinnerEditLesson.adapter = lessonAdapter

        findViewById<Button>(R.id.btn_save_weekday).setOnClickListener { saveWeekdayEdit() }
        findViewById<Button>(R.id.btn_reset_weekday).setOnClickListener {
            SchedulePrefs.clearWeekdayEdits(this)
            UpdateScheduler.triggerNowAndScheduleNext(this)
            Toast.makeText(this, "Расписание сброшено", Toast.LENGTH_SHORT).show()
        }

        renderVacations()
        renderOverrides()
    }

    private fun pickDate(onPicked: (String) -> Unit) {
        val cal = Calendar.getInstance()
        DatePickerDialog(
            this,
            { _, year, month, day ->
                val key = String.format(Locale.US, "%04d-%02d-%02d", year, month + 1, day)
                onPicked(key)
            },
            cal.get(Calendar.YEAR),
            cal.get(Calendar.MONTH),
            cal.get(Calendar.DAY_OF_MONTH)
        ).show()
    }

    private fun addVacation() {
        val start = if (vacStart <= vacEnd) vacStart else vacEnd
        val end = if (vacStart <= vacEnd) vacEnd else vacStart
        val label = inputVacLabel.text.toString().trim().ifEmpty { "Каникулы" }
        val next = SchedulePrefs.getVacations(this) + VacationRange(
            id = System.currentTimeMillis().toString(),
            label = label,
            start = start,
            end = end
        )
        SchedulePrefs.saveVacations(this, next)
        UpdateScheduler.triggerNowAndScheduleNext(this)
        renderVacations()
        Toast.makeText(this, "Добавлено: $label", Toast.LENGTH_SHORT).show()
    }

    private fun addOverride() {
        val lessonIndex = lessonValues[spinnerOvrLesson.selectedItemPosition]
        val cancelled = checkOvrCancel.isChecked
        val subject = inputOvrSubject.text.toString().trim()
        val room = inputOvrRoom.text.toString().trim()
        val teacher = inputOvrTeacher.text.toString().trim()

        val filtered = SchedulePrefs.getOverrides(this)
            .filterNot { it.date == ovrDate && it.lessonIndex == lessonIndex }
        val next = filtered + DateOverride(
            id = System.currentTimeMillis().toString(),
            date = ovrDate,
            lessonIndex = lessonIndex,
            subject = if (cancelled) "" else subject,
            room = if (cancelled) "" else room,
            teacher = if (cancelled) "" else teacher,
            cancelled = cancelled
        )
        SchedulePrefs.saveOverrides(this, next)
        inputOvrSubject.setText("")
        inputOvrRoom.setText("")
        inputOvrTeacher.setText("")
        checkOvrCancel.isChecked = false
        UpdateScheduler.triggerNowAndScheduleNext(this)
        renderOverrides()
        Toast.makeText(this, "Замена сохранена", Toast.LENGTH_SHORT).show()
    }

    private fun saveWeekdayEdit() {
        val dayOfWeek = dayValues[spinnerEditDay.selectedItemPosition]
        val lessonIndex = lessonValues[spinnerEditLesson.selectedItemPosition]
        val subject = inputEditSubject.text.toString().trim()
        val room = inputEditRoom.text.toString().trim()
        val teacher = inputEditTeacher.text.toString().trim()
        if (subject.isEmpty() && room.isEmpty() && teacher.isEmpty()) {
            Toast.makeText(this, "Заполни предмет или кабинет", Toast.LENGTH_SHORT).show()
            return
        }
        SchedulePrefs.saveWeekdayEdit(
            this,
            WeekdayEdit(dayOfWeek, lessonIndex, subject, room, teacher)
        )
        inputEditSubject.setText("")
        inputEditRoom.setText("")
        inputEditTeacher.setText("")
        UpdateScheduler.triggerNowAndScheduleNext(this)
        Toast.makeText(this, "Сохранено", Toast.LENGTH_SHORT).show()
    }

    private fun renderVacations() {
        listVacations.removeAllViews()
        SchedulePrefs.getVacations(this).forEach { v ->
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                setPadding(0, 10, 0, 10)
            }
            val label = TextView(this).apply {
                layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
                val range = if (v.start == v.end) ScheduleData.formatShortDate(v.start)
                else "${ScheduleData.formatShortDate(v.start)}–${ScheduleData.formatShortDate(v.end)}"
                text = "${v.label} · $range"
                setTextColor(Color.parseColor("#EDF1F7"))
                textSize = 13f
            }
            val del = Button(this).apply {
                text = "Удалить"
                isAllCaps = false
                setBackgroundResource(R.drawable.bg_btn_glass)
                setTextColor(Color.parseColor("#9AA5B8"))
                textSize = 11f
                setOnClickListener {
                    SchedulePrefs.saveVacations(
                        this@SettingsActivity,
                        SchedulePrefs.getVacations(this@SettingsActivity).filterNot { it.id == v.id }
                    )
                    UpdateScheduler.triggerNowAndScheduleNext(this@SettingsActivity)
                    renderVacations()
                }
            }
            row.addView(label)
            row.addView(del)
            listVacations.addView(row)
        }
    }

    private fun renderOverrides() {
        listOverrides.removeAllViews()
        SchedulePrefs.getOverrides(this).forEach { o ->
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                setPadding(0, 10, 0, 10)
            }
            val lName = if (o.lessonIndex == 9) "Доп. матем" else "${o.lessonIndex} ур."
            val desc = when {
                o.cancelled -> "отменён"
                o.subject.isNotEmpty() && o.room.isNotEmpty() -> "${o.subject} (${o.room})"
                o.subject.isNotEmpty() -> o.subject
                o.room.isNotEmpty() -> "каб. ${o.room}"
                else -> "правка"
            }
            val label = TextView(this).apply {
                layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
                text = "${ScheduleData.formatShortDate(o.date)} · $lName — $desc"
                setTextColor(Color.parseColor("#EDF1F7"))
                textSize = 13f
            }
            val del = Button(this).apply {
                text = "Удалить"
                isAllCaps = false
                setBackgroundResource(R.drawable.bg_btn_glass)
                setTextColor(Color.parseColor("#9AA5B8"))
                textSize = 11f
                setOnClickListener {
                    SchedulePrefs.saveOverrides(
                        this@SettingsActivity,
                        SchedulePrefs.getOverrides(this@SettingsActivity).filterNot { it.id == o.id }
                    )
                    UpdateScheduler.triggerNowAndScheduleNext(this@SettingsActivity)
                    renderOverrides()
                }
            }
            row.addView(label)
            row.addView(del)
            listOverrides.addView(row)
        }
    }
}
