import type { Bullet, Player } from "../model/types";
import { WORLD_HEIGHT, WORLD_WIDTH } from "../utils/constants";
import { nextId } from "../utils/geometry";

/** Crea y mueve los proyectiles, y retira los que salen del escenario. */
export const BulletController = {
  createPlayerBullets(player: Player, speed: number, triple: boolean): Bullet[] {
    const base = (vx: number): Bullet => ({
      id: nextId(),
      x: player.x + player.width / 2 - 3,
      y: player.y - 12,
      width: 6,
      height: 16,
      vx,
      vy: -speed,
      damage: 1,
      active: true,
    });
    return triple ? [base(0), base(-130), base(130)] : [base(0)];
  },

  createEnemyBullet(centerX: number, centerY: number, vx: number, vy: number): Bullet {
    return {
      id: nextId(),
      x: centerX - 4,
      y: centerY - 4,
      width: 8,
      height: 8,
      vx,
      vy,
      damage: 1,
      active: true,
    };
  },

  update(bullets: Bullet[], dt: number): Bullet[] {
    for (const b of bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    return bullets.filter(
      (b) =>
        b.active &&
        b.y + b.height > 0 &&
        b.y < WORLD_HEIGHT &&
        b.x + b.width > 0 &&
        b.x < WORLD_WIDTH,
    );
  },
};