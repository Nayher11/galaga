package com.nayher.galaga

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlin.math.abs
import kotlin.random.Random

private val Neon = Color(0xFF35E7FF)
private val Pink = Color(0xFFFF4D9D)
private val Space = Color(0xFF050816)

@Composable
fun GalagaGameScreen() {
    var score by remember { mutableIntStateOf(0) }
    var lives by remember { mutableIntStateOf(3) }
    var playerX by remember { mutableFloatStateOf(0.5f) }
    var playerY by remember { mutableFloatStateOf(0.86f) }
    var enemies by remember { mutableStateOf(List(6) { Enemy((0.12f + it * 0.15f), 0.12f + (it % 2) * 0.09f, it.toFloat()) }) }
    var shots by remember { mutableStateOf(emptyList<Shot>()) }
    var enemyShots by remember { mutableStateOf(emptyList<Shot>()) }
    var elapsed by remember { mutableFloatStateOf(0f) }
    var gameOver by remember { mutableStateOf(false) }
    var paused by remember { mutableStateOf(false) }
    var widthPx by remember { mutableFloatStateOf(1f) }
    var heightPx by remember { mutableFloatStateOf(1f) }
    val stars = remember { List(90) { Star(Random.nextFloat(), Random.nextFloat(), 0.08f + Random.nextFloat() * 0.35f, 1f + Random.nextFloat() * 2f) } }

    fun reset() {
        score = 0; lives = 3; playerX = 0.5f; playerY = 0.86f; elapsed = 0f
        enemies = List(6) { Enemy(0.12f + it * 0.15f, 0.12f + (it % 2) * 0.09f, it.toFloat()) }
        shots = emptyList(); enemyShots = emptyList(); gameOver = false; paused = false
    }

    LaunchedEffect(gameOver, paused) {
        while (!gameOver && !paused) {
            delay(16)
            val dt = 0.016f
            elapsed += dt
            shots = shots.map { it.copy(y = it.y - 0.72f * dt) }.filter { it.y > -0.05f }
            enemyShots = enemyShots.map { it.copy(y = it.y + 0.32f * dt) }.filter { it.y < 1.05f }
            enemies = enemies.map { e ->
                val wave = (kotlin.math.sin(elapsed * 1.6f + e.phase) * 0.025f)
                e.copy(x = (e.x + wave).coerceIn(0.04f, 0.96f), y = e.y + 0.012f * kotlin.math.sin(elapsed + e.phase))
            }
            if ((elapsed * 2).toInt() != ((elapsed - dt) * 2).toInt() && enemies.isNotEmpty()) {
                val e = enemies.random()
                enemyShots = enemyShots + Shot(e.x, e.y + 0.035f)
            }
            val hitEnemyIndices = mutableSetOf<Int>()
            val hitShotIndices = mutableSetOf<Int>()
            shots.forEachIndexed { si, s ->
                enemies.forEachIndexed { ei, e ->
                    if (abs(s.x - e.x) < 0.045f && abs(s.y - e.y) < 0.045f) {
                        hitEnemyIndices += ei; hitShotIndices += si
                    }
                }
            }
            if (hitEnemyIndices.isNotEmpty()) score += hitEnemyIndices.size * 100
            enemies = enemies.filterIndexed { i, _ -> i !in hitEnemyIndices }
            shots = shots.filterIndexed { i, _ -> i !in hitShotIndices }
            if (enemies.isEmpty()) enemies = List(6 + score / 600) { Enemy(Random.nextFloat().coerceIn(0.06f, 0.94f), 0.08f + Random.nextFloat() * 0.18f, Random.nextFloat()) }
            val playerHit = enemyShots.any { abs(it.x - playerX) < 0.045f && abs(it.y - playerY) < 0.04f }
            if (playerHit) {
                lives -= 1
                enemyShots = emptyList()
                if (lives <= 0) gameOver = true
            }
        }
    }
    LaunchedEffect(gameOver, paused) {
        while (!gameOver && !paused) {
            delay(230)
            shots = shots + Shot(playerX, playerY - 0.045f)
        }
    }

    Box(Modifier.fillMaxSize().background(Space)) {
        Canvas(Modifier.fillMaxSize().pointerInput(gameOver, paused) {
            detectDragGestures { change, drag ->
                change.consume()
                if (!gameOver && !paused) {
                    playerX = (playerX + drag.x / size.width).coerceIn(0.06f, 0.94f)
                    playerY = (playerY + drag.y / size.height).coerceIn(0.55f, 0.93f)
                }
            }
        }) {
            widthPx = size.width; heightPx = size.height
            stars.forEach { st ->
                val sy = (st.y + elapsed * st.speed) % 1f
                drawCircle(Color(0xFF8CA6D9).copy(alpha = 0.5f), st.radius, Offset(st.x * size.width, sy * size.height))
            }
            // Retro neon player ship
            val px = playerX * size.width; val py = playerY * size.height
            val ship = Path().apply { moveTo(px, py - 27); lineTo(px - 20, py + 20); lineTo(px, py + 11); lineTo(px + 20, py + 20); close() }
            drawPath(ship, Neon)
            drawCircle(Color.White, 4f, Offset(px, py + 1))
            enemies.forEach { e ->
                val ex = e.x * size.width; val ey = e.y * size.height
                drawCircle(Pink, 13f, Offset(ex, ey))
                drawCircle(Color(0xFFFFB3D6), 5f, Offset(ex, ey + 2))
                drawLine(Pink, Offset(ex - 18, ey - 3), Offset(ex - 8, ey + 8), 3f, cap = StrokeCap.Round)
                drawLine(Pink, Offset(ex + 18, ey - 3), Offset(ex + 8, ey + 8), 3f, cap = StrokeCap.Round)
            }
            shots.forEach { drawRoundRect(Neon, Offset(it.x * size.width - 2, it.y * size.height - 9), Size(4f, 18f), cornerRadius = androidx.compose.ui.geometry.CornerRadius(3f)) }
            enemyShots.forEach { drawCircle(Pink, 5f, Offset(it.x * size.width, it.y * size.height)) }
        }
        Row(Modifier.fillMaxWidth().padding(20.dp), horizontalArrangement = Arrangement.SpaceBetween) {
            Text("SCORE  %06d".format(score), color = Neon, fontWeight = FontWeight.Bold, fontSize = 16.sp)
            Text("♥  $lives", color = Pink, fontWeight = FontWeight.Bold, fontSize = 18.sp)
        }
        Column(Modifier.align(Alignment.BottomCenter).padding(bottom = 28.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text("DRAG TO PILOT  •  AUTO FIRE", color = Color(0xFF8CA6D9), fontSize = 11.sp)
            Spacer(Modifier.height(8.dp))
            Button(onClick = { paused = !paused }, enabled = !gameOver) { Text(if (paused) "RESUME" else "PAUSE") }
        }
        if (paused || gameOver) {
            Column(Modifier.align(Alignment.Center).background(Color(0xE610162B)).padding(28.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Text(if (gameOver) "GAME OVER" else "PAUSED", color = Neon, fontSize = 30.sp, fontWeight = FontWeight.Black)
                Text("FINAL SCORE  $score", color = Color.White, modifier = Modifier.padding(12.dp))
                Button(onClick = { reset() }) { Text(if (gameOver) "PLAY AGAIN" else "CONTINUE") }
            }
        }
    }
}
