import type { InputState, Player } from "../model/types";
import { PLAYER_CONFIG, WORLD_HEIGHT, WORLD_WIDTH } from "../utils/constants";
import { clamp } from "../utils/geometry";

/** Mueve la nave y la mantiene dentro del área de juego. */
export const PlayerController = {
  create(): Player {
    return {
      x: WORLD_WIDTH / 2 - PLAYER_CONFIG.width / 2,
      y: WORLD_HEIGHT - PLAYER_CONFIG.height - 30,
      width: PLAYER_CONFIG.width,
      height: PLAYER_CONFIG.height,
      speed: PLAYER_CONFIG.speed,
      lives: PLAYER_CONFIG.lives,
      invulnerableTime: 0,
      fireCooldown: 0,
    };
  },

  update(player: Player, input: InputState, dt: number): void {
    const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      player.x += (dx / len) * player.speed * dt;
      player.y += (dy / len) * player.speed * dt;
    } else if (input.target) {
      // Control táctil: la nave persigue el dedo con un tope de velocidad.
      const tx = input.target.x - player.width / 2;
      const ty = input.target.y - player.height / 2;
      const distX = tx - player.x;
      const distY = ty - player.y;
      const dist = Math.hypot(distX, distY);
      const step = player.speed * 3 * dt;
      if (dist <= step) {
        player.x = tx;
        player.y = ty;
      } else {
        player.x += (distX / dist) * step;
        player.y += (distY / dist) * step;
      }
    }

    player.x = clamp(player.x, 0, WORLD_WIDTH - player.width);
    player.y = clamp(player.y, PLAYER_CONFIG.minY, WORLD_HEIGHT - player.height);
  },
};