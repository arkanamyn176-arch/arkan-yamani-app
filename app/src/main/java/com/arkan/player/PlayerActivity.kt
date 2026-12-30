package com.arkan.player

import android.app.PictureInPictureParams
import android.content.Context
import android.content.res.Configuration
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.util.Rational
import android.view.GestureDetector
import android.view.MotionEvent
import android.view.View
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.exoplayer.ExoPlayer
import com.arkan.player.databinding.ActivityPlayerBinding
import kotlin.math.abs

class PlayerActivity : AppCompatActivity() {

    private lateinit var binding: ActivityPlayerBinding
    private var player: ExoPlayer? = null
    private var currentUri: Uri? = null
    private var currentSrtUri: Uri? = null
    private var playPosition: Long = 0L
    private val speeds = floatArrayOf(0.5f, 0.75f, 1.0f, 1.25f, 1.5f, 2.0f)
    private var speedIndex = 2

    private lateinit var audioManager: AudioManager
    private lateinit var gestureDetector: GestureDetector

    private val srtPicker =
        registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
            if (uri != null) {
                currentSrtUri = uri
                playPosition = player?.currentPosition ?: 0L
                prepareMedia()
                Toast.makeText(this, "تم تحميل ملف الترجمة", Toast.LENGTH_SHORT).show()
            }
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityPlayerBinding.inflate(layoutInflater)
        setContentView(binding.root)

        audioManager = getSystemService(Context.AUDIO_SERVICE) as AudioManager

        currentUri = intent.getStringExtra("video_uri")?.let { Uri.parse(it) } ?: intent.data
        binding.tvNowPlaying.text = intent.getStringExtra("video_title") ?: "Arkan Player"

        if (currentUri == null) {
            Toast.makeText(this, "لا يوجد فيديو للتشغيل", Toast.LENGTH_SHORT).show()
            finish()
            return
        }

        binding.btnSrt.setOnClickListener { srtPicker.launch(arrayOf("*/*")) }
        binding.btnSpeed.setOnClickListener { showSpeedDialog() }
        binding.btnPip.setOnClickListener { enterPipMode() }

        setupGestures()
        initPlayer()
    }

    private fun initPlayer() {
        player = ExoPlayer.Builder(this).build().also { exo ->
            binding.playerView.player = exo
            prepareMedia()
        }
    }

    private fun prepareMedia() {
        val uri = currentUri ?: return
        val builder = MediaItem.Builder().setUri(uri)

        currentSrtUri?.let { srt ->
            val sub = MediaItem.SubtitleConfiguration.Builder(srt)
                .setMimeType(MimeTypes.APPLICATION_SUBRIP)
                .setLanguage("ar")
                .setSelectionFlags(C.SELECTION_FLAG_DEFAULT)
                .build()
            builder.setSubtitleConfigurations(listOf(sub))
        }

        player?.apply {
            setMediaItem(builder.build())
            seekTo(playPosition)
            setPlaybackSpeed(speeds[speedIndex])
            prepare()
            playWhenReady = true
        }
    }

    private fun showSpeedDialog() {
        val labels = speeds.map { "${it}x" }.toTypedArray()
        AlertDialog.Builder(this)
            .setTitle(R.string.speed)
            .setSingleChoiceItems(labels, speedIndex) { dialog, which ->
                speedIndex = which
                player?.setPlaybackSpeed(speeds[speedIndex])
                binding.btnSpeed.text = labels[which]
                dialog.dismiss()
            }
            .show()
    }

    private fun enterPipMode() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val params = PictureInPictureParams.Builder()
                .setAspectRatio(Rational(16, 9))
                .build()
            enterPictureInPictureMode(params)
        }
    }

    override fun onPictureInPictureModeChanged(
        isInPictureInPictureMode: Boolean,
        newConfig: Configuration
    ) {
        super.onPictureInPictureModeChanged(isInPictureInPictureMode, newConfig)
        binding.topBar.visibility = if (isInPictureInPictureMode) View.GONE else View.VISIBLE
        binding.playerView.useController = !isInPictureInPictureMode
    }

    private fun setupGestures() {
        gestureDetector = GestureDetector(this, object : GestureDetector.SimpleOnGestureListener() {
            override fun onDoubleTap(e: MotionEvent): Boolean {
                val p = player ?: return false
                val width = binding.playerView.width
                if (e.x > width / 2f) {
                    p.seekTo(p.currentPosition + 10_000)
                    showHint("+10s")
                } else {
                    p.seekTo((p.currentPosition - 10_000).coerceAtLeast(0))
                    showHint("-10s")
                }
                return true
            }

            override fun onScroll(
                e1: MotionEvent?,
                e2: MotionEvent,
                distanceX: Float,
                distanceY: Float
            ): Boolean {
                val startX = e1?.x ?: return false
                val width = binding.playerView.width.toFloat()
                if (abs(distanceY) > abs(distanceX)) {
                    if (startX > width / 2f) {
                        adjustVolume(distanceY / 500f)
                    } else {
                        adjustBrightness(distanceY / 500f)
                    }
                    return true
                }
                return false
            }
        })

        binding.playerView.setOnTouchListener { _, event ->
            gestureDetector.onTouchEvent(event)
            if (event.action == MotionEvent.ACTION_UP || event.action == MotionEvent.ACTION_CANCEL) {
                binding.tvGestureHint.postDelayed({
                    binding.tvGestureHint.visibility = View.GONE
                }, 600)
            }
            false
        }
    }

    private fun adjustVolume(delta: Float) {
        val max = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC)
        val cur = audioManager.getStreamVolume(AudioManager.STREAM_MUSIC)
        val step = if (delta > 0) 1 else -1
        val target = (cur + step).coerceIn(0, max)
        audioManager.setStreamVolume(AudioManager.STREAM_MUSIC, target, 0)
        val pct = (target * 100) / max
        showHint("الصوت: $pct%")
    }

    private fun adjustBrightness(delta: Float) {
        val lp = window.attributes
        val cur = if (lp.screenBrightness < 0f) 0.5f else lp.screenBrightness
        lp.screenBrightness = (cur + delta).coerceIn(0.05f, 1.0f)
        window.attributes = lp
        showHint("السطوع: ${(lp.screenBrightness * 100).toInt()}%")
    }

    private fun showHint(text: String) {
        binding.tvGestureHint.text = text
        binding.tvGestureHint.visibility = View.VISIBLE
    }

    override fun onStop() {
        super.onStop()
        playPosition = player?.currentPosition ?: 0L
        if (!isInPictureInPictureMode) {
            player?.pause()
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        player?.release()
        player = null
    }
}
