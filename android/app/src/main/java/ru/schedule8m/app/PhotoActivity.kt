package ru.schedule8m.app

import android.annotation.SuppressLint
import android.graphics.Matrix
import android.os.Bundle
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import android.widget.ImageButton
import android.widget.ImageView
import androidx.appcompat.app.AppCompatActivity

class PhotoActivity : AppCompatActivity() {

    private lateinit var imageView: ImageView
    private val matrix = Matrix()
    private lateinit var scaleDetector: ScaleGestureDetector
    private var currentScale = 1f
    private var lastX = 0f
    private var lastY = 0f
    private var isDragging = false

    @SuppressLint("ClickableViewAccessibility")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_photo)

        imageView = findViewById(R.id.photo_zoom_view)
        imageView.scaleType = ImageView.ScaleType.FIT_CENTER

        findViewById<ImageButton>(R.id.btn_close_photo).setOnClickListener { finish() }

        scaleDetector = ScaleGestureDetector(
            this,
            object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
                override fun onScale(detector: ScaleGestureDetector): Boolean {
                    val nextScale = (currentScale * detector.scaleFactor).coerceIn(1f, 4f)
                    val delta = nextScale / currentScale
                    currentScale = nextScale
                    if (currentScale == 1f) {
                        imageView.scaleType = ImageView.ScaleType.FIT_CENTER
                        matrix.reset()
                    } else {
                        imageView.scaleType = ImageView.ScaleType.MATRIX
                        matrix.postScale(delta, delta, detector.focusX, detector.focusY)
                        imageView.imageMatrix = matrix
                    }
                    return true
                }
            }
        )

        imageView.setOnTouchListener { _, event ->
            if (event.actionMasked == MotionEvent.ACTION_DOWN && currentScale == 1f) {
                matrix.set(imageView.imageMatrix)
            }
            scaleDetector.onTouchEvent(event)

            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    lastX = event.x
                    lastY = event.y
                    isDragging = true
                }
                MotionEvent.ACTION_MOVE -> {
                    if (isDragging && currentScale > 1f && !scaleDetector.isInProgress) {
                        val dx = event.x - lastX
                        val dy = event.y - lastY
                        matrix.postTranslate(dx, dy)
                        imageView.scaleType = ImageView.ScaleType.MATRIX
                        imageView.imageMatrix = matrix
                        lastX = event.x
                        lastY = event.y
                    }
                }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                    isDragging = false
                }
            }
            true
        }
    }
}
