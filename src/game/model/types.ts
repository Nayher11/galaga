import type { Rect } from "../utils/geometry";

export const GameStatus = {
  MENU: "MENU",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  GAME_OVER: "GAME_OVER",
  VICTORY: "VICTORY",
} as const;
export type GameStatus = (typeof GameStatus)[keyof typeof GameStatus];

export const EnemyType = {
  BASIC: "BASIC",
  FAST: "FAST",
  TANK: "TANK",
  ZIGZAG: "ZIGZAG",
  CHASER: "CHASER",
} as const;
export type EnemyType = (typeof EnemyType)[keyof typeof EnemyType];

export const PowerUpType = {
  RAPID: "RAPID",
  TRIPLE: "TRIPLE",
  SHIELD: "SHIELD",
  LIFE: "LIFE",
} as const;
export type PowerUpType = (typeof PowerUpType)[keyof typeof PowerUpType];

export interface Player extends Rect {
  speed: number;
  lives: number;
  invulnerableTime: number;
  fireCooldown: number;
}

export interface Bullet extends Rect {
  id: number;
  vx: number;
  vy: number;
  damage: number;
  active: boolean;
}

export interface Enemy extends Rect {
  id: number;
  type: EnemyType;
  hp: number;
  maxHp: number;
  speed: number;
  vx: number;
  damage: number;
  points: number;
  shootTimer: number;
  hitFlash: number;
}

export interface Boss extends Rect {
  tier: number;
  maxHp: number;
  hp: number;
  speed: number;
  direction: 1 | -1;
  phase: 1 | 2 | 3;
  attackTimer: number;
  attackCount: number;
  entering: boolean;
  hitFlash: number;
}

export interface PowerUp extends Rect {
  id: number;
  type: PowerUpType;
  speed: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface Score {
  current: number;
  highScore: number;
}

export interface ActiveEffects {
  rapid: number;
  triple: number;
  shield: number;
}

export interface GameRecord {
  date: string;
  score: number;
  level: number;
  kills: number;
  duration: number;
  result: "GAME_OVER" | "VICTORY";
}

export type BulletSpeed = "LENTA" | "NORMAL" | "RAPIDA";

export interface Settings {
  music: boolean;
  sfx: boolean;
  autoFire: boolean;
  bulletSpeed: BulletSpeed;
}

export const DEFAULT_SETTINGS: Settings = {
  music: true,
  sfx: true,
  autoFire: true,
  bulletSpeed: "NORMAL",
};

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  fire: boolean;
  /** Punto del escenario que señala el dedo o el ratón. */
  target: { x: number; y: number } | null;
}

export type SoundName =
  | "shoot"
  | "hit"
  | "explosion"
  | "powerup"
  | "playerHit"
  | "bossWarning"
  | "levelUp"
  | "gameOver"
  | "victory";

export interface SoundPlayer {
  play(name: SoundName): void;
}