import { EnemyType, type Bullet, type Enemy, type Player } from "../model/types";
import { WORLD_WIDTH } from "../utils/constants";
import { clamp } from "../utils/geometry";
import { BulletController } from "./BulletController";

/** Mueve cada enemigo según su patrón. Devuelve un disparo si el enemigo ataca. */
export const EnemyController = {
  update(enemy: Enemy, dt: number, player: Player): Bullet | null {
    enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
    let shot: Bullet | null = null;

    switch (enemy.type) {
      case EnemyType.BASIC:
      case EnemyType.TANK:
        // Movimiento vertical descendente.
        enemy.y += enemy.speed * dt;
        break;
      case EnemyType.FAST:
        // Movimiento diagonal con rebote en los bordes.
        enemy.x += enemy.vx * dt;
        enemy.y += enemy.speed * dt;
        break;
      case EnemyType.ZIGZAG:
        // Movimiento horizontal de lado a lado, bajando despacio, y dispara.
        enemy.x += enemy.vx * dt;
        enemy.y += enemy.speed * 0.3 * dt;
        enemy.shootTimer -= dt;
        if (enemy.shootTimer <= 0 && enemy.y > 0) {
          enemy.shootTimer = 2.2;
          shot = BulletController.createEnemyBullet(
            enemy.x + enemy.width / 2,
            enemy.y + enemy.height,
            0,
            220,
          );
        }
        break;
      case EnemyType.CHASER: {
        // Perseguidor: corrige su trayectoria hacia la nave.
        enemy.y += enemy.speed * dt;
        const targetX = player.x + player.width / 2 - enemy.width / 2;
        const diff = targetX - enemy.x;
        const step = enemy.speed * 0.9 * dt;
        enemy.x += Math.abs(diff) <= step ? diff : Math.sign(diff) * step;
        break;
      }
    }

    const maxX = WORLD_WIDTH - enemy.width;
    if (enemy.x <= 0 || enemy.x >= maxX) enemy.vx = -enemy.vx;
    enemy.x = clamp(enemy.x, 0, maxX);
    return shot;
  },
};