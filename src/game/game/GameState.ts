import { PlayerController } from "../controller/PlayerController";
import {
  GameStatus,
  type ActiveEffects,
  type Boss,
  type Bullet,
  type Enemy,
  type Particle,
  type Player,
  type PowerUp,
  type Score,
} from "../model/types";

/** Toda la información de una partida en un solo lugar. */
export interface GameState {
  status: GameStatus;
  player: Player;
  enemies: Enemy[];
  bullets: Bullet[];
  enemyBullets: Bullet[];
  powerUps: PowerUp[];
  particles: Particle[];
  boss: Boss | null;
  score: Score;
  effects: ActiveEffects;
  level: number;
  kills: number;
  levelKills: number;
  elapsed: number;
  spawnTimer: number;
  bossWarning: number;
  banner: { text: string; time: number } | null;
  shake: number;
}

export function createInitialState(highScore = 0): GameState {
  return {
    status: GameStatus.MENU,
    player: PlayerController.create(),
    enemies: [],
    bullets: [],
    enemyBullets: [],
    powerUps: [],
    particles: [],
    boss: null,
    score: { current: 0, highScore },
    effects: { rapid: 0, triple: 0, shield: 0 },
    level: 1,
    kills: 0,
    levelKills: 0,
    elapsed: 0,
    spawnTimer: 0.6,
    bossWarning: 0,
    banner: null,
    shake: 0,
  };
}

/** Resumen que la interfaz observa para redibujar el marcador y las pantallas. */
export interface HudSnapshot {
  status: GameStatus;
  score: number;
  highScore: number;
  lives: number;
  level: number;
  kills: number;
  rapid: number;
  triple: number;
  shield: number;
  bossHp: number | null;
}