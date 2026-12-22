package ru.schedule8m.app

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.widget.Button
import android.widget.Switch
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat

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

        val switchRmg = findViewById<Switch>(R.id.switch_rmg)
        switchRmg.isChecked = SchedulePrefs.getIncludeRmg(this)
        switchRmg.setOnCheckedChangeListener { _, checked ->
            SchedulePrefs.setIncludeRmg(this, checked)
            refreshAll()
        }

        btnSubBoth.setOnClickListener { setSubgroup(0) }
        btnSub1.setOnClickListener { setSubgroup(1) }
        btnSub2.setOnClickListener { setSubgroup(2) }

        findViewById<Button>(R.id.btn_perm_notif).setOnClickListener { requestNotifPermission() }
        findViewById<Button>(R.id.btn_perm_exact).setOnClickListener { openExactAlarmSettings() }
        findViewById<Button>(R.id.btn_perm_battery).setOnClickListener { openBatterySettings() }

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
        val activeText = android.graphics.Color.parseColor("#07090F")
        val idleText = android.graphics.Color.parseColor("#EDF1F7")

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
        txtRoom.text = if (snapshot.room.isNotEmpty()) "каб. ${snapshot.room}" else ""
        txtNext.text = snapshot.nextLine
        UpdateScheduler.triggerNowAndScheduleNext(this)
    }

    private fun requestNotifPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val ok = ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
            if (!ok) {
                ActivityCompat.requestPermissions(
                    this,
                    arrayOf(Manifest.permission.POST_NOTIFICATIONS),
                    100
                )
            }
        }
    }

    private fun openExactAlarmSettings() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            startActivity(
                Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
                    data = Uri.parse("package:$packageName")
                }
            )
        }
    }

    private fun openBatterySettings() {
        val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
            data = Uri.parse("package:$packageName")
        }
        try {
            startActivity(intent)
        } catch (_: Exception) {
            startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
        }
    }
}
