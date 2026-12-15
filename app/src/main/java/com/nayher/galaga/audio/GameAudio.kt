package com.nayher.galaga.audio

import android.content.Context
import android.media.AudioManager
import android.media.ToneGenerator

/** Lightweight synthesized arcade cues; no copyrighted audio assets required. */
class GameAudio(context: Context) {
    private val tone = ToneGenerator(AudioManager.STREAM_MUSIC, 45)
    @Volatile var enabled: Boolean = true
    fun shot() { if (enabled) tone.startTone(ToneGenerator.TONE_PROP_BEEP, 55) }
    fun explosion() { if (enabled) tone.startTone(ToneGenerator.TONE_PROP_NACK, 110) }
    fun pickup() { if (enabled) tone.startTone(ToneGenerator.TONE_PROP_ACK, 90) }
    fun release() { tone.release() }
}
