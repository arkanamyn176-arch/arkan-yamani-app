package com.arkan.player

import android.Manifest
import android.content.ContentUris
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.provider.MediaStore
import android.view.View
import android.widget.EditText
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.LinearLayoutManager
import com.arkan.player.databinding.ActivityMainBinding

class MainActivity : AppCompatActivity() {

    private lateinit var binding: ActivityMainBinding

    private val permissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            if (granted) loadVideos() else binding.tvEmpty.visibility = View.VISIBLE
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)

        binding.rvVideos.layoutManager = LinearLayoutManager(this)
        binding.btnOpenUrl.setOnClickListener { showUrlDialog() }

        checkAndLoad()
    }

    private fun checkAndLoad() {
        val perm = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            Manifest.permission.READ_MEDIA_VIDEO
        } else {
            Manifest.permission.READ_EXTERNAL_STORAGE
        }

        if (ContextCompat.checkSelfPermission(this, perm) == PackageManager.PERMISSION_GRANTED) {
            loadVideos()
        } else {
            permissionLauncher.launch(perm)
        }
    }

    private fun loadVideos() {
        val list = mutableListOf<VideoItem>()
        val projection = arrayOf(
            MediaStore.Video.Media._ID,
            MediaStore.Video.Media.DISPLAY_NAME,
            MediaStore.Video.Media.DURATION,
            MediaStore.Video.Media.SIZE
        )
        val sort = "${MediaStore.Video.Media.DATE_MODIFIED} DESC"

        contentResolver.query(
            MediaStore.Video.Media.EXTERNAL_CONTENT_URI,
            projection, null, null, sort
        )?.use { cursor ->
            val idCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media._ID)
            val nameCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.DISPLAY_NAME)
            val durCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.DURATION)
            val sizeCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.SIZE)

            while (cursor.moveToNext()) {
                val id = cursor.getLong(idCol)
                val uri = ContentUris.withAppendedId(
                    MediaStore.Video.Media.EXTERNAL_CONTENT_URI, id
                )
                list.add(
                    VideoItem(
                        id = id,
                        title = cursor.getString(nameCol) ?: "Video",
                        uri = uri,
                        durationMs = cursor.getLong(durCol),
                        sizeBytes = cursor.getLong(sizeCol)
                    )
                )
            }
        }

        binding.tvEmpty.visibility = if (list.isEmpty()) View.VISIBLE else View.GONE
        binding.rvVideos.adapter = VideoAdapter(list) { item ->
            openPlayer(item.uri.toString(), item.title)
        }
    }

    private fun showUrlDialog() {
        val input = EditText(this).apply {
            hint = "https://example.com/video.mp4 أو .m3u8"
            setSingleLine()
        }
        AlertDialog.Builder(this)
            .setTitle(R.string.open_url)
            .setView(input)
            .setPositiveButton("تشغيل") { _, _ ->
                val url = input.text.toString().trim()
                if (url.isNotEmpty()) openPlayer(url, url)
            }
            .setNegativeButton("إلغاء", null)
            .show()
    }

    private fun openPlayer(uriStr: String, title: String) {
        startActivity(Intent(this, PlayerActivity::class.java).apply {
            putExtra("video_uri", uriStr)
            putExtra("video_title", title)
        })
    }
}
