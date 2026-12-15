import { EnemyType, type Enemy } from "../model/types";
import { WORLD_WIDTH } from "../utils/constants";
import { nextId } from "../utils/geometry";

interface EnemySpec {
  width: number;
  height: number;
  hp: number;
  speed: number;
  damage: number;
  points: number;
}

/** Características de cada tipo de enemigo. */
export const ENEMY_SPECS: Record<EnemyType, EnemySpec> = {
  BASIC: { width: 34, height: 30, hp: 1, speed: 90, damage: 1, points: 10 },
  FAST: { width: 28, height: 30, hp: 1, speed: 190, damage: 1, points: 20 },
  TANK: { width: 46, height: 42, hp: 3, speed: 55, damage: 1, points: 40 },
  ZIGZAG: { width: 40, height: 26, hp: 2, speed: 100, damage: 1, points: 30 },
  CHASER: { width: 32, height: 32, hp: 1, speed: 130, damage: 1, points: 25 },
};

export type EnemyWeights = Partial<Record<EnemyType, number>>;

/** Centraliza la creación de enemigos. */
export const EnemyFactory = {
  create(type: EnemyType, speedMultiplier = 1, rng: () => number = Math.random): Enemy {
    const spec = ENEMY_SPECS[type];
    const speed = spec.speed * speedMultiplier;
    let vx = 0;
    if (type === EnemyType.FAST) vx = (rng() < 0.5 ? -1 : 1) * speed * 0.6;
    if (type === EnemyType.ZIGZAG) vx = (rng() < 0.5 ? -1 : 1) * speed * 1.3;
    return {
      id: nextId(),
      type,
      // Siempre dentro de los límites horizontales del escenario.
      x: rng() * (WORLD_WIDTH - spec.width),
      y: -spec.height,
      width: spec.width,
      height: spec.height,
      hp: spec.hp,
      maxHp: spec.hp,
      speed,
      vx,
      damage: spec.damage,
      points: spec.points,
      shootTimer: 1.2 + rng() * 1.5,
      hitFlash: 0,
    };
  },

  /** Elige un tipo al azar según los pesos del nivel. */
  createRandom(weights: EnemyWeights, speedMultiplier = 1, rng: () => number = Math.random): Enemy {
    const entries = Object.entries(weights) as [EnemyType, number][];
    const total = entries.reduce((sum, [, w]) => sum + w, 0);
    let roll = rng() * total;
    for (const [type, weight] of entries) {
      roll -= weight;
      if (roll <= 0) return EnemyFactory.create(type, speedMultiplier, rng);
    }
    return EnemyFactory.create(EnemyType.BASIC, speedMultiplier, rng);
  },
};