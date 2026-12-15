import { BossController } from "../controller/BossController";
import type { GameState } from "../game/GameState";
import { GameStatus, type Boss, type Enemy, type Player, type PowerUp } from "../model/types";
import { WORLD_HEIGHT, WORLD_WIDTH } from "../utils/constants";
import { PALETTE } from "../utils/palette";

interface Star {
  x: number;
  y: number;
  speed: number;
  size: number;
}

let stars: Star[] | null = null;
let lastTime = 0;

function getStars(): Star[] {
  if (!stars) {
    stars = Array.from({ length: 90 }, (_, i) => {
      const layer = (i % 3) + 1;
      return {
        x: Math.random() * WORLD_WIDTH,
        y: Math.random() * WORLD_HEIGHT,
        speed: 14 * layer * layer,
        size: layer * 0.7,
      };
    });
  }
  return stars;
}

function drawBackground(ctx: CanvasRenderingContext2D, dt: number, moving: boolean): void {
  ctx.fillStyle = PALETTE.space;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  ctx.fillStyle = PALETTE.star;
  for (const star of getStars()) {
    if (moving) {
      star.y += star.speed * dt;
      if (star.y > WORLD_HEIGHT) {
        star.y = 0;
        star.x = Math.random() * WORLD_WIDTH;
      }
    }
    ctx.globalAlpha = 0.35 + star.size * 0.25;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  p: Player,
  time: number,
  shield: boolean,
): void {
  // Parpadeo durante la invulnerabilidad.
  if (p.invulnerableTime > 0 && Math.floor(time * 12) % 2 === 0) return;
  const cx = p.x + p.width / 2;
  ctx.save();
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 12;
  // Llama del motor.
  ctx.fillStyle = "#ff9d3f";
  ctx.beginPath();
  ctx.moveTo(cx - 6, p.y + p.height - 4);
  ctx.lineTo(cx, p.y + p.height + 6 + Math.sin(time * 40) * 4);
  ctx.lineTo(cx + 6, p.y + p.height - 4);
  ctx.fill();
  // Cuerpo triangular con alas.
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.moveTo(cx, p.y);
  ctx.lineTo(p.x + p.width, p.y + p.height);
  ctx.lineTo(cx, p.y + p.height - 10);
  ctx.lineTo(p.x, p.y + p.height);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.playerAccent;
  ctx.beginPath();
  ctx.moveTo(cx, p.y + 10);
  ctx.lineTo(cx + 5, p.y + 24);
  ctx.lineTo(cx - 5, p.y + 24);
  ctx.closePath();
  ctx.fill();
  if (shield) {
    ctx.strokeStyle = PALETTE.shield;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.6 + Math.sin(time * 8) * 0.25;
    ctx.beginPath();
    ctx.arc(cx, p.y + p.height / 2, p.width * 0.78, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

const ENEMY_COLOR: Record<Enemy["type"], string> = {
  BASIC: PALETTE.basic,
  FAST: PALETTE.fast,
  TANK: PALETTE.tank,
  ZIGZAG: PALETTE.zigzag,
  CHASER: PALETTE.chaser,
};

function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, time: number): void {
  const { x, y, width: w, height: h } = e;
  const cx = x + w / 2;
  ctx.save();
  ctx.fillStyle = e.hitFlash > 0 ? "#ffffff" : ENEMY_COLOR[e.type];
  ctx.shadowColor = ENEMY_COLOR[e.type];
  ctx.shadowBlur = 8;
  ctx.beginPath();
  switch (e.type) {
    case "BASIC": {
      // Bicho con alas que aletean.
      const flap = Math.sin(time * 10 + e.id) * 3;
      ctx.moveTo(cx, y + h);
      ctx.lineTo(x, y + 6 + flap);
      ctx.lineTo(x + w * 0.3, y);
      ctx.lineTo(x + w * 0.7, y);
      ctx.lineTo(x + w, y + 6 + flap);
      break;
    }
    case "FAST":
      // Dardo delgado.
      ctx.moveTo(cx, y + h);
      ctx.lineTo(x, y);
      ctx.lineTo(cx, y + h * 0.3);
      ctx.lineTo(x + w, y);
      break;
    case "TANK":
      // Bloque hexagonal pesado.
      ctx.moveTo(x + w * 0.25, y);
      ctx.lineTo(x + w * 0.75, y);
      ctx.lineTo(x + w, y + h * 0.5);
      ctx.lineTo(x + w * 0.75, y + h);
      ctx.lineTo(x + w * 0.25, y + h);
      ctx.lineTo(x, y + h * 0.5);
      break;
    case "ZIGZAG":
      // Platillo.
      ctx.ellipse(cx, y + h * 0.6, w / 2, h * 0.4, 0, 0, Math.PI * 2);
      ctx.moveTo(cx + w * 0.25, y + h * 0.45);
      ctx.arc(cx, y + h * 0.45, w * 0.25, 0, Math.PI, true);
      break;
    case "CHASER":
      // Flecha que apunta a la nave.
      ctx.moveTo(cx, y + h);
      ctx.lineTo(x, y + h * 0.35);
      ctx.lineTo(x + w * 0.3, y);
      ctx.lineTo(cx, y + h * 0.3);
      ctx.lineTo(x + w * 0.7, y);
      ctx.lineTo(x + w, y + h * 0.35);
      break;
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // Ojos.
  ctx.fillStyle = PALETTE.space;
  ctx.fillRect(cx - 7, y + h * 0.45, 4, 4);
  ctx.fillRect(cx + 3, y + h * 0.45, 4, 4);
  // Barra de resistencia para los enemigos que aguantan varios impactos.
  if (e.maxHp > 1) {
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(x, y - 7, w, 3);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x, y - 7, w * (e.hp / e.maxHp), 3);
  }
  ctx.restore();
}

function drawBoss(ctx: CanvasRenderingContext2D, boss: Boss, time: number): void {
  const { x, y, width: w, height: h } = boss;
  ctx.save();
  ctx.shadowColor = PALETTE.boss;
  ctx.shadowBlur = 18;
  ctx.fillStyle = boss.hitFlash > 0 ? "#ffffff" : PALETTE.boss;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.2, y);
  ctx.lineTo(x + w * 0.8, y);
  ctx.lineTo(x + w, y + h * 0.45);
  ctx.lineTo(x + w * 0.85, y + h);
  ctx.lineTo(x + w * 0.62, y + h * 0.7);
  ctx.lineTo(x + w * 0.38, y + h * 0.7);
  ctx.lineTo(x + w * 0.15, y + h);
  ctx.lineTo(x, y + h * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.space;
  ctx.fillRect(x + w * 0.25, y + h * 0.25, 22, 8);
  ctx.fillRect(x + w * 0.75 - 22, y + h * 0.25, 22, 8);
  // Punto débil: núcleo que late.
  const weak = BossController.weakPoint(boss);
  const pulse = 0.75 + Math.sin(time * 6) * 0.25;
  ctx.shadowColor = PALETTE.bossCore;
  ctx.shadowBlur = 16 * pulse;
  ctx.fillStyle = PALETTE.bossCore;
  ctx.beginPath();
  ctx.arc(
    weak.x + weak.width / 2,
    weak.y + weak.height / 2,
    (weak.width / 2) * (0.7 + pulse * 0.2),
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.restore();

  // Barra de vida del jefe.
  const barW = WORLD_WIDTH - 80;
  ctx.fillStyle = "rgba(255,255,255,0.15)";
  ctx.fillRect(40, 22, barW, 10);
  ctx.fillStyle = boss.phase === 3 ? "#ff5a5a" : boss.phase === 2 ? "#ffd23f" : PALETTE.boss;
  ctx.fillRect(40, 22, barW * Math.max(0, boss.hp / boss.maxHp), 10);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1;
  ctx.strokeRect(40, 22, barW, 10);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '8px "Press Start 2P", monospace';
  ctx.textAlign = "center";
  ctx.fillText(`JEFE · FASE ${boss.phase}`, WORLD_WIDTH / 2, 16);
}

const POWERUP_STYLE: Record<PowerUp["type"], { color: string; label: string }> = {
  RAPID: { color: "#ffd23f", label: "R" },
  TRIPLE: { color: "#ff3fb4", label: "3" },
  SHIELD: { color: "#7df9ff", label: "E" },
  LIFE: { color: "#5cff8f", label: "+" },
};

function drawPowerUp(ctx: CanvasRenderingContext2D, p: PowerUp, time: number): void {
  const style = POWERUP_STYLE[p.type];
  const cx = p.x + p.width / 2;
  const cy = p.y + p.height / 2;
  ctx.save();
  ctx.shadowColor = style.color;
  ctx.shadowBlur = 10 + Math.sin(time * 8) * 4;
  ctx.strokeStyle = style.color;
  ctx.lineWidth = 2;
  ctx.fillStyle = "rgba(7,8,24,0.85)";
  ctx.beginPath();
  ctx.arc(cx, cy, p.width / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = style.color;
  ctx.font = '11px "Press Start 2P", monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(style.label, cx + 1, cy + 1);
  ctx.restore();
}

/** Dibuja un cuadro completo de la partida. */
export function render(ctx: CanvasRenderingContext2D, state: GameState, time: number): void {
  const dt = Math.min(Math.max(time - lastTime, 0), 0.05);
  lastTime = time;
  const active = state.status === GameStatus.PLAYING;

  ctx.save();
  if (state.shake > 0 && active) {
    ctx.translate((Math.random() - 0.5) * 10 * state.shake, (Math.random() - 0.5) * 10 * state.shake);
  }
  drawBackground(ctx, dt, state.status !== GameStatus.PAUSED);

  if (state.status !== GameStatus.MENU) {
    for (const p of state.powerUps) drawPowerUp(ctx, p, time);
    for (const e of state.enemies) drawEnemy(ctx, e, time);
    if (state.boss) drawBoss(ctx, state.boss, time);

    // Proyectiles de la nave con estela luminosa.
    ctx.save();
    ctx.shadowColor = PALETTE.bullet;
    ctx.shadowBlur = 10;
    for (const b of state.bullets) {
      const gradient = ctx.createLinearGradient(0, b.y, 0, b.y + b.height + 10);
      gradient.addColorStop(0, "#ffffff");
      gradient.addColorStop(0.4, PALETTE.bullet);
      gradient.addColorStop(1, "rgba(255,243,107,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(b.x, b.y, b.width, b.height + 10);
    }
    ctx.shadowColor = PALETTE.enemyBullet;
    ctx.fillStyle = PALETTE.enemyBullet;
    for (const b of state.enemyBullets) {
      ctx.beginPath();
      ctx.arc(b.x + b.width / 2, b.y + b.height / 2, b.width / 2 + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (state.status !== GameStatus.GAME_OVER) {
      drawPlayer(ctx, state.player, time, state.effects.shield > 0);
    }

    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    if (state.banner && active) {
      const warning = state.bossWarning > 0;
      if (!warning || Math.floor(time * 5) % 2 === 0) {
        ctx.font = '20px "Press Start 2P", monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor = warning ? "#ff5a5a" : PALETTE.player;
        ctx.shadowBlur = 16;
        ctx.fillStyle = warning ? "#ff5a5a" : PALETTE.text;
        ctx.fillText(state.banner.text, WORLD_WIDTH / 2, WORLD_HEIGHT * 0.38);
        ctx.shadowBlur = 0;
      }
    }
  }
  ctx.restore();
}