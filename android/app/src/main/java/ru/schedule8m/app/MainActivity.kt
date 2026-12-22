package ru.schedule8m.app

import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.view.View
import android.widget.Button
import android.widget.ImageButton
import android.widget.ImageView
import android.widget.Switch
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {

    private lateinit var txtStatus: TextView
    private lateinit var txtSubject: TextView
    private lateinit var txtRoom: TextView
    private lateinit var txtNext: TextView
    private lateinit var btnSubBoth: Button
    private lateinit var btnSub1: Button
    private lateinit var btnSub2: Button

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        txtStatus = findViewById(R.id.txt_status)
        txtSubject = findViewById(R.id.txt_subject)
        txtRoom = findViewById(R.id.txt_room)
        txtNext = findViewById(R.id.txt_next)
        btnSubBoth = findViewById(R.id.btn_sub_both)
        btnSub1 = findViewById(R.id.btn_sub_1)
        btnSub2 = findViewById(R.id.btn_sub_2)

        findViewById<ImageButton>(R.id.btn_settings).setOnClickListener {
            startActivity(Intent(this, SettingsActivity::class.java))
        }

        findViewById<ImageView>(R.id.img_schedule).setOnClickListener {
            startActivity(Intent(this, PhotoActivity::class.java))
        }

        val switchRmg = findViewById<Switch>(R.id.switch_rmg)
        switchRmg.isChecked = SchedulePrefs.getIncludeRmg(this)
        switchRmg.setOnCheckedChangeListener { _, checked ->
            SchedulePrefs.setIncludeRmg(this, checked)
            refreshAll()
        }

        btnSubBoth.setOnClickListener { setSubgroup(0) }
        btnSub1.setOnClickListener { setSubgroup(1) }
        btnSub2.setOnClickListener { setSubgroup(2) }

        updateSubgroupButtons(SchedulePrefs.getSubgroup(this))
        refreshAll()
    }

    override fun onResume() {
        super.onResume()
        refreshAll()
    }

    private fun setSubgroup(value: Int) {
        SchedulePrefs.setSubgroup(this, value)
        updateSubgroupButtons(value)
        refreshAll()
    }

    private fun updateSubgroupButtons(selected: Int) {
        val activeBg = R.drawable.bg_btn_accent
        val idleBg = R.drawable.bg_btn_glass
        val activeText = Color.parseColor("#07090F")
        val idleText = Color.parseColor("#EDF1F7")

        btnSubBoth.setBackgroundResource(if (selected == 0) activeBg else idleBg)
        btnSubBoth.setTextColor(if (selected == 0) activeText else idleText)
        btnSub1.setBackgroundResource(if (selected == 1) activeBg else idleBg)
        btnSub1.setTextColor(if (selected == 1) activeText else idleText)
        btnSub2.setBackgroundResource(if (selected == 2) activeBg else idleBg)
        btnSub2.setTextColor(if (selected == 2) activeText else idleText)
    }

    private fun refreshAll() {
        val snapshot = ScheduleData.snapshotNow(this)
        txtStatus.text = "${snapshot.timeText} · ${snapshot.statusText}"
        txtSubject.text = snapshot.headline
        if (snapshot.room.isNotEmpty()) {
            txtRoom.visibility = View.VISIBLE
            txtRoom.text = "каб. ${snapshot.room}"
        } else {
            txtRoom.visibility = View.GONE
        }
        txtNext.text = snapshot.nextLine
        UpdateScheduler.triggerNowAndScheduleNext(this)
    }
}
