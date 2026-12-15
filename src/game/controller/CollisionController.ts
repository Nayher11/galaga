import type { Boss, Bullet, Enemy, Player, PowerUp } from "../model/types";
import { intersects, type Rect } from "../utils/geometry";
import { BossController } from "./BossController";

/** Detección de colisiones por intersección de rectángulos. */
export const CollisionController = {
  /** El área de impacto de la nave es algo menor que su dibujo. */
  playerHitbox(player: Player): Rect {
    return {
      x: player.x + 7,
      y: player.y + 8,
      width: player.width - 14,
      height: player.height - 12,
    };
  },

  /**
   * Cada proyectil impacta como máximo a un enemigo y queda desactivado,
   * así un mismo disparo nunca genera impactos repetidos.
   */
  resolveBulletsVsEnemies(bullets: Bullet[], enemies: Enemy[]): Enemy[] {
    const destroyed: Enemy[] = [];
    for (const bullet of bullets) {
      if (!bullet.active) continue;
      for (const enemy of enemies) {
        if (enemy.hp <= 0 || !intersects(bullet, enemy)) continue;
        bullet.active = false;
        enemy.hp -= bullet.damage;
        enemy.hitFlash = 0.1;
        if (enemy.hp <= 0) destroyed.push(enemy);
        break;
      }
    }
    return destroyed;
  },

  /** Devuelve el daño total al jefe; el punto débil recibe el doble. */
  resolveBulletsVsBoss(bullets: Bullet[], boss: Boss): number {
    if (boss.entering) return 0;
    const weak = BossController.weakPoint(boss);
    let damage = 0;
    for (const bullet of bullets) {
      if (!bullet.active || !intersects(bullet, boss)) continue;
      bullet.active = false;
      damage += intersects(bullet, weak) ? bullet.damage * 2 : bullet.damage;
    }
    return damage;
  },

  findEnemyHittingPlayer(player: Player, enemies: Enemy[]): Enemy | null {
    const box = CollisionController.playerHitbox(player);
    return enemies.find((e) => e.hp > 0 && intersects(box, e)) ?? null;
  },

  findBulletHittingPlayer(player: Player, bullets: Bullet[]): Bullet | null {
    const box = CollisionController.playerHitbox(player);
    return bullets.find((b) => b.active && intersects(box, b)) ?? null;
  },

  findPowerUpTouchingPlayer(player: Player, powerUps: PowerUp[]): PowerUp | null {
    return powerUps.find((p) => intersects(player, p)) ?? null;
  },
};