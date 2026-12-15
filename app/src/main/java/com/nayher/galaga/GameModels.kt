package com.nayher.galaga

data class Enemy(val x: Float, val y: Float, val phase: Float = 0f, val hp: Int = 1)
data class Shot(val x: Float, val y: Float)
data class Star(val x: Float, val y: Float, val speed: Float, val radius: Float)
