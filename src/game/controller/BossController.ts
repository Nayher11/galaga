import type { Boss, Bullet, Player } from "../model/types";
import { WORLD_WIDTH } from "../utils/constants";
import type { Rect } from "../utils/geometry";
import { BulletController } from "./BulletController";

const REST_Y = 64;

/** Movimiento, fases y ataques del jefe. */
export const BossController = {
  create(tier: number): Boss {
    const width = 170;
    const height = 92;
    const maxHp = 80 * tier;
    return {
      tier,
      x: WORLD_WIDTH / 2 - width / 2,
      y: -height,
      width,
      height,
      maxHp,
      hp: maxHp,
      speed: 70 + tier * 15,
      direction: 1,
      phase: 1,
      attackTimer: 1.5,
      attackCount: 0,
      entering: true,
      hitFlash: 0,
    };
  },

  /** La fase depende de la energía restante. */
  phaseFor(boss: Boss): 1 | 2 | 3 {
    const ratio = boss.hp / boss.maxHp;
    if (ratio > 0.66) return 1;
    if (ratio > 0.33) return 2;
    return 3;
  },

  /** Núcleo central: los impactos aquí hacen daño doble. */
  weakPoint(boss: Boss): Rect {
    return { x: boss.x + boss.width / 2 - 18, y: boss.y + boss.height - 34, width: 36, height: 34 };
  },

  update(boss: Boss, dt: number, player: Player): Bullet[] {
    boss.hitFlash = Math.max(0, boss.hitFlash - dt);

    if (boss.entering) {
      boss.y += 60 * dt;
      if (boss.y >= REST_Y) {
        boss.y = REST_Y;
        boss.entering = false;
      }
      return [];
    }

    boss.phase = BossController.phaseFor(boss);
    const speed = boss.speed * (boss.phase === 3 ? 1.7 : boss.phase === 2 ? 1.25 : 1);
    boss.x += boss.direction * speed * dt;
    if (boss.x <= 0) {
      boss.x = 0;
      boss.direction = 1;
    } else if (boss.x >= WORLD_WIDTH - boss.width) {
      boss.x = WORLD_WIDTH - boss.width;
      boss.direction = -1;
    }

    boss.attackTimer -= dt;
    if (boss.attackTimer > 0) return [];

    const cx = boss.x + boss.width / 2;
    const cy = boss.y + boss.height;
    const shots: Bullet[] = [];
    const aimed = (speedShot: number) => {
      const dx = player.x + player.width / 2 - cx;
      const dy = player.y + player.height / 2 - cy;
      const len = Math.hypot(dx, dy) || 1;
      shots.push(
        BulletController.createEnemyBullet(cx, cy, (dx / len) * speedShot, (dy / len) * speedShot),
      );
    };
    const fan = (count: number, spread: number, speedShot: number) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI / 2 + (i - (count - 1) / 2) * spread;
        shots.push(
          BulletController.createEnemyBullet(
            cx,
            cy,
            Math.cos(angle) * speedShot,
            Math.sin(angle) * speedShot,
          ),
        );
      }
    };

    boss.attackCount += 1;
    if (boss.phase === 1) {
      // Fase 1: disparo dirigido a la nave.
      aimed(230);
      boss.attackTimer = 1.1;
    } else if (boss.phase === 2) {
      // Fase 2: abanico de tres proyectiles.
      fan(3, 0.3, 240);
      boss.attackTimer = 0.95;
    } else {
      // Fase 3: alterna una ráfaga amplia con disparos dirigidos.
      if (boss.attackCount % 2 === 0) fan(7, 0.27, 230);
      else aimed(300);
      boss.attackTimer = 0.7;
    }
    return shots;
  },
};