import { PowerUpType, type PowerUp } from "../model/types";
import { POWERUP_CONFIG, WORLD_HEIGHT, WORLD_WIDTH } from "../utils/constants";
import { clamp, nextId } from "../utils/geometry";

const TYPES: PowerUpType[] = [
  PowerUpType.RAPID,
  PowerUpType.TRIPLE,
  PowerUpType.SHIELD,
  PowerUpType.LIFE,
];

/** Aparición y caída de las mejoras. */
export const PowerUpController = {
  create(type: PowerUpType, centerX: number, centerY: number): PowerUp {
    const size = 26;
    return {
      id: nextId(),
      type,
      x: clamp(centerX - size / 2, 0, WORLD_WIDTH - size),
      y: centerY - size / 2,
      width: size,
      height: size,
      speed: 110,
    };
  },

  /** Con cierta probabilidad, un enemigo destruido suelta una mejora. */
  maybeDrop(centerX: number, centerY: number, rng: () => number = Math.random): PowerUp | null {
    if (rng() > POWERUP_CONFIG.dropChance) return null;
    const type = TYPES[Math.floor(rng() * TYPES.length)] ?? PowerUpType.RAPID;
    return PowerUpController.create(type, centerX, centerY);
  },

  update(powerUps: PowerUp[], dt: number): PowerUp[] {
    for (const p of powerUps) p.y += p.speed * dt;
    return powerUps.filter((p) => p.y < WORLD_HEIGHT);
  },
};