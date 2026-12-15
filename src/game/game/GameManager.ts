import { BossController } from "../controller/BossController";
import { BulletController } from "../controller/BulletController";
import { CollisionController } from "../controller/CollisionController";
import { EffectsController } from "../controller/EffectsController";
import { EnemyController } from "../controller/EnemyController";
import { EnemyFactory } from "../controller/EnemyFactory";
import { getLevel, MAX_LEVEL } from "../controller/LevelController";
import { PlayerController } from "../controller/PlayerController";
import { PowerUpController } from "../controller/PowerUpController";
import {
  GameStatus,
  PowerUpType,
  type Enemy,
  type GameRecord,
  type InputState,
  type Settings,
  type SoundPlayer,
} from "../model/types";
import {
  BOSS_REWARD_POINTS,
  BULLET_SPEEDS,
  FIRE_CONFIG,
  PLAYER_CONFIG,
  POWERUP_CONFIG,
  WORLD_HEIGHT,
} from "../utils/constants";
import { intersects } from "../utils/geometry";
import { PALETTE } from "../utils/palette";
import { createInitialState, type GameState, type HudSnapshot } from "./GameState";

const SILENT: SoundPlayer = { play: () => {} };

const ENEMY_COLORS: Record<Enemy["type"], string> = {
  BASIC: PALETTE.basic,
  FAST: PALETTE.fast,
  TANK: PALETTE.tank,
  ZIGZAG: PALETTE.zigzag,
  CHASER: PALETTE.chaser,
};

/** Coordina la lógica general de la partida. La interfaz solo lo observa. */
export class GameManager {
  state: GameState;
  readonly input: InputState = {
    left: false,
    right: false,
    up: false,
    down: false,
    fire: false,
    target: null,
  };

  private hud: HudSnapshot;
  private listeners = new Set<() => void>();

  constructor(
    private settings: Settings,
    private audio: SoundPlayer = SILENT,
    private onFinish: (record: GameRecord) => void = () => {},
  ) {
    this.state = createInitialState();
    this.hud = this.buildHud();
  }

  // ---- Estado observable -------------------------------------------------

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getHud = (): HudSnapshot => this.hud;

  private buildHud(): HudSnapshot {
    const s = this.state;
    return {
      status: s.status,
      score: s.score.current,
      highScore: s.score.highScore,
      lives: s.player.lives,
      level: s.level,
      kills: s.kills,
      rapid: Math.ceil(s.effects.rapid),
      triple: Math.ceil(s.effects.triple),
      shield: Math.ceil(s.effects.shield),
      bossHp: s.boss ? Math.max(0, Math.ceil((s.boss.hp / s.boss.maxHp) * 100)) : null,
    };
  }

  /** Solo avisa a la interfaz cuando algún dato visible cambió. */
  private emit(): void {
    const next = this.buildHud();
    const prev = this.hud;
    const changed = (Object.keys(next) as (keyof HudSnapshot)[]).some((k) => next[k] !== prev[k]);
    if (!changed) return;
    this.hud = next;
    for (const listener of this.listeners) listener();
  }

  // ---- Estados de la partida --------------------------------------------

  setSettings(settings: Settings): void {
    this.settings = settings;
  }

  setHighScore(highScore: number): void {
    this.state.score.highScore = Math.max(this.state.score.highScore, highScore);
    this.emit();
  }

  /** Reinicia posición, enemigos, proyectiles, vidas y puntuación. */
  start(): void {
    this.state = createInitialState(this.state.score.highScore);
    this.state.status = GameStatus.PLAYING;
    this.state.banner = { text: "NIVEL 1", time: 2 };
    this.emit();
  }

  pause(): void {
    if (this.state.status !== GameStatus.PLAYING) return;
    this.state.status = GameStatus.PAUSED;
    this.emit();
  }

  resume(): void {
    if (this.state.status !== GameStatus.PAUSED) return;
    this.state.status = GameStatus.PLAYING;
    this.emit();
  }

  toMenu(): void {
    this.state = createInitialState(this.state.score.highScore);
    this.emit();
  }

  private finish(result: "GAME_OVER" | "VICTORY"): void {
    const s = this.state;
    if (s.status !== GameStatus.PLAYING) return;
    s.status = result;
    this.audio.play(result === "VICTORY" ? "victory" : "gameOver");
    this.onFinish({
      date: new Date().toISOString(),
      score: s.score.current,
      level: s.level,
      kills: s.kills,
      duration: Math.round(s.elapsed),
      result,
    });
  }

  // ---- Reglas ------------------------------------------------------------

  private addPoints(points: number): void {
    const score = this.state.score;
    score.current += points;
    if (score.current > score.highScore) score.highScore = score.current;
  }

  /**
   * Aplica un impacto a la nave. Durante la invulnerabilidad no descuenta nada,
   * así una misma colisión nunca quita varias vidas.
   */
  damagePlayer(): boolean {
    const s = this.state;
    const p = s.player;
    if (s.status !== GameStatus.PLAYING || p.invulnerableTime > 0) return false;

    if (s.effects.shield > 0) {
      s.effects.shield = 0;
      p.invulnerableTime = 0.8;
      this.audio.play("hit");
      return false;
    }

    p.lives -= 1;
    p.invulnerableTime = PLAYER_CONFIG.invulnerability;
    s.shake = 0.35;
    this.audio.play("playerHit");
    EffectsController.explode(
      s.particles,
      p.x + p.width / 2,
      p.y + p.height / 2,
      PALETTE.player,
      18,
    );
    if (p.lives <= 0) this.finish("GAME_OVER");
    return true;
  }

  applyPowerUp(type: PowerUpType): void {
    const s = this.state;
    switch (type) {
      case PowerUpType.RAPID:
        s.effects.rapid = POWERUP_CONFIG.duration;
        break;
      case PowerUpType.TRIPLE:
        s.effects.triple = POWERUP_CONFIG.duration;
        break;
      case PowerUpType.SHIELD:
        s.effects.shield = POWERUP_CONFIG.duration + 4;
        break;
      case PowerUpType.LIFE:
        s.player.lives = Math.min(PLAYER_CONFIG.maxLives, s.player.lives + 1);
        break;
    }
    this.audio.play("powerup");
  }

  private destroyEnemy(enemy: Enemy, byPlayer: boolean): void {
    const s = this.state;
    const cx = enemy.x + enemy.width / 2;
    const cy = enemy.y + enemy.height / 2;
    EffectsController.explode(s.particles, cx, cy, ENEMY_COLORS[enemy.type]);
    this.audio.play("explosion");
    if (!byPlayer) return;
    this.addPoints(enemy.points);
    s.kills += 1;
    s.levelKills += 1;
    const drop = PowerUpController.maybeDrop(cx, cy);
    if (drop) s.powerUps.push(drop);
  }

  private advanceLevel(): void {
    const s = this.state;
    if (s.level >= MAX_LEVEL) {
      this.finish("VICTORY");
      return;
    }
    s.level += 1;
    s.levelKills = 0;
    s.spawnTimer = 1.5;
    s.banner = { text: `NIVEL ${s.level}`, time: 2 };
    this.audio.play("levelUp");
  }

  private defeatBoss(): void {
    const s = this.state;
    const boss = s.boss;
    if (!boss) return;
    const cx = boss.x + boss.width / 2;
    const cy = boss.y + boss.height / 2;
    for (let i = 0; i < 5; i++) {
      EffectsController.explode(
        s.particles,
        cx + (i - 2) * 30,
        cy + ((i % 2) - 0.5) * 30,
        PALETTE.boss,
        16,
      );
    }
    s.shake = 0.6;
    this.audio.play("explosion");
    // Recompensa: puntos, una vida y una mejora.
    this.addPoints(BOSS_REWARD_POINTS * boss.tier);
    s.player.lives = Math.min(PLAYER_CONFIG.maxLives, s.player.lives + 1);
    s.powerUps.push(PowerUpController.create(PowerUpType.TRIPLE, cx, cy));
    s.boss = null;
    s.enemyBullets = [];
    this.advanceLevel();
  }

  /** Aparición de enemigos, aviso del jefe y paso de nivel. */
  private updateLevel(dt: number): void {
    const s = this.state;
    if (s.boss) return;
    const config = getLevel(s.level);

    if (s.bossWarning > 0) {
      s.bossWarning -= dt;
      if (s.bossWarning <= 0) {
        s.bossWarning = 0;
        s.boss = BossController.create(config.bossTier);
      }
      return;
    }

    if (s.levelKills >= config.killsToClear) {
      if (config.bossTier > 0) {
        // Condición de aparición del jefe: completar los enemigos del nivel.
        s.bossWarning = 2.5;
        s.banner = { text: "¡ALERTA! JEFE", time: 2.5 };
        this.audio.play("bossWarning");
      } else {
        this.advanceLevel();
      }
      return;
    }

    s.spawnTimer -= dt;
    if (s.spawnTimer <= 0 && s.enemies.length < config.maxEnemies) {
      s.spawnTimer = config.spawnInterval;
      s.enemies.push(EnemyFactory.createRandom(config.weights, config.speedMultiplier));
    }
  }

  // ---- Ciclo principal ---------------------------------------------------

  update(rawDt: number): void {
    const s = this.state;
    if (s.status !== GameStatus.PLAYING) return;
    const dt = Math.min(rawDt, 0.05);
    const p = s.player;

    s.elapsed += dt;
    PlayerController.update(p, this.input, dt);
    p.invulnerableTime = Math.max(0, p.invulnerableTime - dt);
    p.fireCooldown = Math.max(0, p.fireCooldown - dt);
    s.effects.rapid = Math.max(0, s.effects.rapid - dt);
    s.effects.triple = Math.max(0, s.effects.triple - dt);
    s.effects.shield = Math.max(0, s.effects.shield - dt);
    s.shake = Math.max(0, s.shake - dt);
    if (s.banner) {
      s.banner.time -= dt;
      if (s.banner.time <= 0) s.banner = null;
    }

    // Disparo manual o automático, con frecuencia limitada.
    if ((this.input.fire || this.settings.autoFire) && p.fireCooldown === 0) {
      p.fireCooldown = s.effects.rapid > 0 ? FIRE_CONFIG.rapidCooldown : FIRE_CONFIG.cooldown;
      s.bullets.push(
        ...BulletController.createPlayerBullets(
          p,
          BULLET_SPEEDS[this.settings.bulletSpeed],
          s.effects.triple > 0,
        ),
      );
      this.audio.play("shoot");
    }

    s.bullets = BulletController.update(s.bullets, dt);
    s.enemyBullets = BulletController.update(s.enemyBullets, dt);
    this.updateLevel(dt);

    for (const enemy of s.enemies) {
      const shot = EnemyController.update(enemy, dt, p);
      if (shot) s.enemyBullets.push(shot);
    }
    // Los enemigos que salen por abajo se retiran sin dar puntos.
    s.enemies = s.enemies.filter((e) => e.y < WORLD_HEIGHT);

    if (s.boss) s.enemyBullets.push(...BossController.update(s.boss, dt, p));
    s.powerUps = PowerUpController.update(s.powerUps, dt);

    // Proyectiles contra enemigos.
    const destroyed = CollisionController.resolveBulletsVsEnemies(s.bullets, s.enemies);
    for (const enemy of destroyed) this.destroyEnemy(enemy, true);

    // Proyectiles contra el jefe.
    if (s.boss) {
      const damage = CollisionController.resolveBulletsVsBoss(s.bullets, s.boss);
      if (damage > 0) {
        s.boss.hp -= damage;
        s.boss.hitFlash = 0.08;
        this.audio.play("hit");
        if (s.boss.hp <= 0) this.defeatBoss();
      }
    }
    s.bullets = s.bullets.filter((b) => b.active);

    // Enemigos, jefe y proyectiles enemigos contra la nave.
    const rammer = CollisionController.findEnemyHittingPlayer(p, s.enemies);
    if (rammer) {
      rammer.hp = 0;
      this.destroyEnemy(rammer, false);
      this.damagePlayer();
    }
    s.enemies = s.enemies.filter((e) => e.hp > 0);

    const enemyShot = CollisionController.findBulletHittingPlayer(p, s.enemyBullets);
    if (enemyShot) {
      enemyShot.active = false;
      this.damagePlayer();
    }
    if (s.boss && !s.boss.entering) {
      if (intersects(CollisionController.playerHitbox(p), s.boss)) this.damagePlayer();
    }

    const picked = CollisionController.findPowerUpTouchingPlayer(p, s.powerUps);
    if (picked) {
      s.powerUps = s.powerUps.filter((u) => u !== picked);
      this.applyPowerUp(picked.type);
    }

    s.particles = EffectsController.update(s.particles, dt);
    this.emit();
  }
}