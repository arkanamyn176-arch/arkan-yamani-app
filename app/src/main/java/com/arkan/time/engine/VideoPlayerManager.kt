package com.arkan.time.engine

import android.content.Context
import android.net.Uri
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.PlaybackParameters
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import com.arkan.time.model.AudioTrack
import com.arkan.time.model.VideoClip
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Wrapper around Media3 ExoPlayer providing clip preview playback, seeking,
 * speed adjustment, volume/mute control, and synchronized background audio track preview.
 */
class VideoPlayerManager(private val context: Context) {

    val exoPlayer: ExoPlayer = ExoPlayer.Builder(context).build()
    private val audioPlayer: ExoPlayer = ExoPlayer.Builder(context).build()

    private val _isPlaying = MutableStateFlow(false)
    val isPlaying: StateFlow<Boolean> = _isPlaying.asStateFlow()

    private val _currentPositionMs = MutableStateFlow(0L)
    val currentPositionMs: StateFlow<Long> = _currentPositionMs.asStateFlow()

    private val _playbackError = MutableStateFlow<String?>(null)
    val playbackError: StateFlow<String?> = _playbackError.asStateFlow()

    private var loadedClipId: String? = null
    private var loadedClipUri: String? = null
    private var loadedClipStartMs: Long = -1L
    private var loadedClipEndMs: Long = -1L
    private var loadedAudioUri: String? = null
    private var activeAudioTrack: AudioTrack? = null
    private var currentClip: VideoClip? = null

    private val listener = object : Player.Listener {
        override fun onIsPlayingChanged(isPlaying: Boolean) {
            _isPlaying.value = isPlaying
            if (isPlaying) {
                if (audioPlayer.mediaItemCount > 0 && !audioPlayer.isPlaying) {
                    audioPlayer.play()
                }
            } else {
                if (audioPlayer.isPlaying) {
                    audioPlayer.pause()
                }
            }
        }

        override fun onPlaybackStateChanged(playbackState: Int) {
            if (playbackState == Player.STATE_ENDED) {
                _isPlaying.value = false
                audioPlayer.pause()
            }
        }

        override fun onPlayerError(error: PlaybackException) {
            _playbackError.value = error.localizedMessage ?: "تعذّر تشغيل المقطع"
            _isPlaying.value = false
        }
    }

    init {
        exoPlayer.addListener(listener)
        exoPlayer.repeatMode = Player.REPEAT_MODE_OFF
        audioPlayer.repeatMode = Player.REPEAT_MODE_OFF
    }

    /**
     * Prepares a VideoClip in ExoPlayer only when its source or trim bounds change.
     */
    fun loadClip(clip: VideoClip?, seekLocalMs: Long? = null) {
        currentClip = clip
        _playbackError.value = null

        if (clip == null || clip.isImage) {
            if (loadedClipId != clip?.id) {
                exoPlayer.stop()
                exoPlayer.clearMediaItems()
                loadedClipId = clip?.id
                loadedClipUri = null
                loadedClipStartMs = -1L
                loadedClipEndMs = -1L
            }
            return
        }

        val needsReload = loadedClipId != clip.id ||
            loadedClipUri != clip.uri ||
            loadedClipStartMs != clip.startMs ||
            loadedClipEndMs != clip.endMs

        if (needsReload) {
            try {
                val uri = Uri.parse(clip.uri)
                val mediaItem = MediaItem.Builder()
                    .setUri(uri)
                    .build()
                exoPlayer.setMediaItem(mediaItem)
                exoPlayer.prepare()
                loadedClipId = clip.id
                loadedClipUri = clip.uri
                loadedClipStartMs = clip.startMs
                loadedClipEndMs = clip.endMs

                val target = (seekLocalMs ?: clip.startMs).coerceIn(clip.startMs, clip.endMs.coerceAtLeast(clip.startMs))
                exoPlayer.seekTo(target)
            } catch (e: Exception) {
                _playbackError.value = "تعذّر فتح الفيديو: ${e.localizedMessage ?: clip.name}"
            }
        } else if (seekLocalMs != null) {
            val target = seekLocalMs.coerceIn(clip.startMs, clip.endMs.coerceAtLeast(clip.startMs))
            exoPlayer.seekTo(target)
        }

        setSpeed(clip.speed)
        setVolume(clip.volume, clip.isMuted)
    }

    fun syncAudioTrack(track: AudioTrack?, projectTimeMs: Long, playing: Boolean) {
        activeAudioTrack = track
        if (track == null) {
            if (loadedAudioUri != null) {
                audioPlayer.stop()
                audioPlayer.clearMediaItems()
                loadedAudioUri = null
            }
            return
        }

        val inRange = projectTimeMs in track.startMs..track.endMs
        if (loadedAudioUri != track.uri) {
            try {
                audioPlayer.setMediaItem(MediaItem.fromUri(Uri.parse(track.uri)))
                audioPlayer.prepare()
                loadedAudioUri = track.uri
            } catch (_: Exception) {
                return
            }
        }

        audioPlayer.volume = track.volume.coerceIn(0f, 1f)
        if (inRange) {
            val offset = (projectTimeMs - track.startMs).coerceAtLeast(0L)
            if (kotlin.math.abs(audioPlayer.currentPosition - offset) > 350L) {
                audioPlayer.seekTo(offset)
            }
            if (playing && !audioPlayer.isPlaying) {
                audioPlayer.play()
            } else if (!playing && audioPlayer.isPlaying) {
                audioPlayer.pause()
            }
        } else if (audioPlayer.isPlaying) {
            audioPlayer.pause()
        }
    }

    fun play() {
        _playbackError.value = null
        val clip = currentClip
        if (clip != null && !clip.isImage) {
            if (exoPlayer.currentPosition >= clip.endMs - 50L) {
                exoPlayer.seekTo(clip.startMs)
            }
            exoPlayer.playWhenReady = true
            exoPlayer.play()
        }
        _isPlaying.value = true
    }

    fun pause() {
        exoPlayer.pause()
        audioPlayer.pause()
        _isPlaying.value = false
    }

    fun togglePlayPause() {
        if (_isPlaying.value) pause() else play()
    }

    fun seekTo(positionMs: Long) {
        val safePos = positionMs.coerceAtLeast(0L)
        val clip = currentClip
        if (clip != null && !clip.isImage && exoPlayer.mediaItemCount > 0) {
            val clamped = safePos.coerceIn(clip.startMs, clip.endMs.coerceAtLeast(clip.startMs))
            exoPlayer.seekTo(clamped)
            _currentPositionMs.value = clamped
        } else {
            _currentPositionMs.value = safePos
        }
    }

    fun setSpeed(speed: Float) {
        val clamped = speed.coerceIn(0.25f, 4.0f)
        exoPlayer.playbackParameters = PlaybackParameters(clamped)
    }

    fun setVolume(volume: Float, isMuted: Boolean) {
        exoPlayer.volume = if (isMuted) 0f else volume.coerceIn(0f, 1.5f)
    }

    fun getCurrentPositionMs(): Long {
        return if (exoPlayer.mediaItemCount > 0) {
            exoPlayer.currentPosition.coerceAtLeast(0L)
        } else {
            _currentPositionMs.value
        }
    }

    fun release() {
        exoPlayer.removeListener(listener)
        exoPlayer.release()
        audioPlayer.release()
    }
}
