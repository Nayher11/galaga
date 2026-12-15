import type { EnemyWeights } from "./EnemyFactory";

export interface LevelConfig {
  level: number;
  /** Enemigos que hay que destruir para superar el nivel. */
  killsToClear: number;
  /** Segundos entre apariciones. */
  spawnInterval: number;
  speedMultiplier: number;
  maxEnemies: number;
  weights: EnemyWeights;
  /** 0 = sin jefe. */
  bossTier: number;
}

/** Reglas de cada nivel: la dificultad sube de forma progresiva. */
export const LEVELS: LevelConfig[] = [
  {
    level: 1,
    killsToClear: 12,
    spawnInterval: 1.1,
    speedMultiplier: 1,
    maxEnemies: 6,
    weights: { BASIC: 8, FAST: 2 },
    bossTier: 0,
  },
  {
    level: 2,
    killsToClear: 16,
    spawnInterval: 0.95,
    speedMultiplier: 1.1,
    maxEnemies: 7,
    weights: { BASIC: 5, FAST: 3, ZIGZAG: 2 },
    bossTier: 0,
  },
  {
    level: 3,
    killsToClear: 20,
    spawnInterval: 0.85,
    speedMultiplier: 1.2,
    maxEnemies: 8,
    weights: { BASIC: 4, FAST: 3, ZIGZAG: 2, TANK: 2 },
    bossTier: 1,
  },
  {
    level: 4,
    killsToClear: 24,
    spawnInterval: 0.75,
    speedMultiplier: 1.3,
    maxEnemies: 9,
    weights: { BASIC: 3, FAST: 3, ZIGZAG: 2, TANK: 2, CHASER: 3 },
    bossTier: 0,
  },
  {
    level: 5,
    killsToClear: 28,
    spawnInterval: 0.65,
    speedMultiplier: 1.4,
    maxEnemies: 10,
    weights: { BASIC: 2, FAST: 3, ZIGZAG: 3, TANK: 3, CHASER: 3 },
    bossTier: 2,
  },
];

export const MAX_LEVEL = LEVELS.length;

export function getLevel(level: number): LevelConfig {
  const config = LEVELS[Math.min(Math.max(level, 1), MAX_LEVEL) - 1];
  if (!config) throw new Error(`Nivel desconocido: ${level}`);
  return config;
}