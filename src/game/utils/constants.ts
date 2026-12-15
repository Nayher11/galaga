// Medidas del mundo lógico. El lienzo se escala a cualquier pantalla,
// pero toda la lógica trabaja siempre con estas coordenadas.
export const WORLD_WIDTH = 480;
export const WORLD_HEIGHT = 720;

export const PLAYER_CONFIG = {
  width: 44,
  height: 40,
  speed: 330,
  lives: 3,
  maxLives: 5,
  invulnerability: 1.5,
  minY: WORLD_HEIGHT * 0.4,
} as const;

export const FIRE_CONFIG = {
  cooldown: 0.24,
  rapidCooldown: 0.11,
} as const;

export const BULLET_SPEEDS = {
  LENTA: 380,
  NORMAL: 560,
  RAPIDA: 760,
} as const;

export const POWERUP_CONFIG = {
  duration: 8,
  dropChance: 0.14,
} as const;

export const BOSS_REWARD_POINTS = 500;