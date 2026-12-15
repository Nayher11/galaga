import { describe, expect, it, vi } from "vitest";

import { BossController } from "@/game/controller/BossController";
import { BulletController } from "@/game/controller/BulletController";
import { CollisionController } from "@/game/controller/CollisionController";
import { EnemyFactory } from "@/game/controller/EnemyFactory";
import { MAX_LEVEL } from "@/game/controller/LevelController";
import { PlayerController } from "@/game/controller/PlayerController";
import { GameManager } from "@/game/game/GameManager";
import {
  DEFAULT_SETTINGS,
  EnemyType,
  GameStatus,
  PowerUpType,
  type Bullet,
  type GameRecord,
  type Settings,
} from "@/game/model/types";
import { WORLD_HEIGHT, WORLD_WIDTH } from "@/game/utils/constants";
import { intersects } from "@/game/utils/geometry";
import { getLeaderboard, getStats } from "@/game/utils/storage";

const MANUAL: Settings = { ...DEFAULT_SETTINGS, autoFire: false };

function bulletAt(x: number, y: number): Bullet {
  return { id: 999, x, y, width: 6, height: 16, vx: 0, vy: 0, damage: 1, active: true };
}

function newGame(settings: Settings = MANUAL, onFinish?: (r: GameRecord) => void) {
  const manager = new GameManager(settings, undefined, onFinish);
  manager.start();
  return manager;
}

describe("HU-02 disparos", () => {
  it("limita la frecuencia de disparo", () => {
    const manager = newGame();
    manager.input.fire = true;
    manager.update(0.05);
    manager.update(0.05);
    expect(manager.state.bullets).toHaveLength(1);
    for (let i = 0; i < 5; i++) manager.update(0.05);
    expect(manager.state.bullets).toHaveLength(2);
  });

  it("dispara solo con el disparo automático activo", () => {
    const manager = newGame({ ...DEFAULT_SETTINGS, autoFire: true });
    manager.update(0.016);
    expect(manager.state.bullets).toHaveLength(1);
    expect(manager.state.bullets[0]?.vy).toBeLessThan(0);
  });

  it("retira los proyectiles que salen del escenario", () => {
    const inside = bulletAt(100, 100);
    const outside = { ...bulletAt(100, 5), vy: -600 };
    expect(BulletController.update([inside, outside], 0.05)).toEqual([inside]);
  });
});

describe("HU-03 colisiones", () => {
  it("detecta la intersección entre rectángulos", () => {
    const a = { x: 0, y: 0, width: 10, height: 10 };
    expect(intersects(a, { x: 5, y: 5, width: 10, height: 10 })).toBe(true);
    expect(intersects(a, { x: 10, y: 0, width: 10, height: 10 })).toBe(false);
  });

  it("un mismo proyectil solo impacta a un enemigo", () => {
    const first = { ...EnemyFactory.create(EnemyType.BASIC), x: 100, y: 100 };
    const second = { ...EnemyFactory.create(EnemyType.BASIC), x: 105, y: 100 };
    const bullet = bulletAt(110, 105);
    const destroyed = CollisionController.resolveBulletsVsEnemies([bullet], [first, second]);
    expect(destroyed).toEqual([first]);
    expect(second.hp).toBe(1);
    expect(bullet.active).toBe(false);
  });

  it("resuelve varios proyectiles y enemigos a la vez", () => {
    const enemies = [0, 1, 2].map((i) => ({
      ...EnemyFactory.create(EnemyType.BASIC),
      x: 50 + i * 100,
      y: 100,
    }));
    const bullets = [bulletAt(60, 105), bulletAt(260, 105)];
    const destroyed = CollisionController.resolveBulletsVsEnemies(bullets, enemies);
    expect(destroyed).toEqual([enemies[0], enemies[2]]);
    expect(enemies[1]?.hp).toBe(1);
  });
});

describe("HU-04 vidas y estados", () => {
  it("empieza con 3 vidas y un impacto descuenta una sola", () => {
    const manager = newGame();
    expect(manager.state.player.lives).toBe(3);
    expect(manager.damagePlayer()).toBe(true);
    // Segundo impacto inmediato: la nave es invulnerable.
    expect(manager.damagePlayer()).toBe(false);
    expect(manager.state.player.lives).toBe(2);
  });

  it("termina la partida al llegar a cero vidas y guarda el resultado una vez", () => {
    const onFinish = vi.fn();
    const manager = newGame(MANUAL, onFinish);
    for (let i = 0; i < 3; i++) {
      manager.state.player.invulnerableTime = 0;
      manager.damagePlayer();
    }
    expect(manager.state.status).toBe(GameStatus.GAME_OVER);
    manager.state.player.invulnerableTime = 0;
    manager.damagePlayer();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]?.[0]).toMatchObject({ result: "GAME_OVER", level: 1 });
  });

  it("pausa, reanuda y reinicia", () => {
    const manager = newGame();
    manager.pause();
    expect(manager.state.status).toBe(GameStatus.PAUSED);
    const elapsed = manager.state.elapsed;
    manager.update(0.05);
    expect(manager.state.elapsed).toBe(elapsed);
    manager.resume();
    expect(manager.state.status).toBe(GameStatus.PLAYING);

    manager.damagePlayer();
    manager.state.score.current = 500;
    manager.start();
    expect(manager.state.player.lives).toBe(3);
    expect(manager.state.score.current).toBe(0);
    expect(manager.state.enemies).toHaveLength(0);
  });

  it("un enemigo que choca con la nave quita una vida", () => {
    const manager = newGame();
    const p = manager.state.player;
    manager.state.enemies.push({ ...EnemyFactory.create(EnemyType.BASIC), x: p.x, y: p.y });
    manager.update(0.016);
    expect(manager.state.player.lives).toBe(2);
    expect(manager.state.score.current).toBe(0);
  });
});

describe("HU-05 puntuación", () => {
  it("cada tipo de enemigo da sus puntos y el récord se actualiza", () => {
    const manager = newGame();
    manager.state.enemies.push({ ...EnemyFactory.create(EnemyType.BASIC), x: 100, y: 100 });
    manager.state.bullets.push(bulletAt(110, 105));
    manager.update(0.001);
    expect(manager.state.score.current).toBe(10);

    manager.state.enemies.push({ ...EnemyFactory.create(EnemyType.CHASER), x: 300, y: 100 });
    manager.state.bullets.push(bulletAt(310, 105));
    manager.update(0.001);
    expect(manager.state.score.current).toBe(35);
    expect(manager.state.score.highScore).toBe(35);
    expect(manager.state.kills).toBe(2);
  });
});

describe("HU-06 enemigos", () => {
  it("el enemigo resistente necesita 3 impactos", () => {
    const tank = { ...EnemyFactory.create(EnemyType.TANK), x: 100, y: 100 };
    for (let hit = 1; hit <= 3; hit++) {
      const destroyed = CollisionController.resolveBulletsVsEnemies([bulletAt(110, 110)], [tank]);
      expect(destroyed).toHaveLength(hit === 3 ? 1 : 0);
    }
  });

  it("los enemigos aparecen dentro de los límites del escenario", () => {
    for (const type of Object.values(EnemyType)) {
      for (const roll of [0, 0.5, 0.999]) {
        const enemy = EnemyFactory.create(type, 1, () => roll);
        expect(enemy.x).toBeGreaterThanOrEqual(0);
        expect(enemy.x + enemy.width).toBeLessThanOrEqual(WORLD_WIDTH);
      }
    }
  });
});

describe("HU-07 niveles", () => {
  it("sube de nivel al destruir los enemigos requeridos", () => {
    const manager = newGame();
    manager.state.levelKills = 12;
    manager.update(0.016);
    expect(manager.state.level).toBe(2);
    expect(manager.state.levelKills).toBe(0);
  });
});

describe("HU-08 mejoras", () => {
  it("el escudo absorbe un impacto y la vida extra tiene tope", () => {
    const manager = newGame();
    manager.applyPowerUp(PowerUpType.SHIELD);
    manager.damagePlayer();
    expect(manager.state.player.lives).toBe(3);
    expect(manager.state.effects.shield).toBe(0);

    for (let i = 0; i < 5; i++) manager.applyPowerUp(PowerUpType.LIFE);
    expect(manager.state.player.lives).toBe(5);
  });

  it("el disparo triple lanza tres proyectiles", () => {
    const manager = newGame();
    manager.applyPowerUp(PowerUpType.TRIPLE);
    manager.input.fire = true;
    manager.update(0.016);
    expect(manager.state.bullets).toHaveLength(3);
  });
});

describe("HU-09 jefe", () => {
  it("aparece al completar el nivel 3 tras el aviso", () => {
    const manager = newGame();
    manager.state.level = 3;
    manager.state.levelKills = 20;
    manager.update(0.016);
    expect(manager.state.boss).toBeNull();
    expect(manager.state.bossWarning).toBeGreaterThan(0);
    for (let i = 0; i < 60; i++) manager.update(0.05);
    expect(manager.state.boss).not.toBeNull();
  });

  it("el punto débil recibe daño doble y las fases cambian con la vida", () => {
    const boss = BossController.create(1);
    boss.entering = false;
    boss.y = 64;
    const weak = BossController.weakPoint(boss);
    const onWeak = bulletAt(weak.x + 10, weak.y + 10);
    const onBody = bulletAt(boss.x + 5, boss.y + 40);
    expect(CollisionController.resolveBulletsVsBoss([onWeak], boss)).toBe(2);
    expect(CollisionController.resolveBulletsVsBoss([onBody], boss)).toBe(1);

    expect(BossController.phaseFor(boss)).toBe(1);
    boss.hp = boss.maxHp * 0.5;
    expect(BossController.phaseFor(boss)).toBe(2);
    boss.hp = boss.maxHp * 0.2;
    expect(BossController.phaseFor(boss)).toBe(3);
  });

  it("derrotar al jefe final da la victoria", () => {
    const onFinish = vi.fn();
    const manager = newGame(MANUAL, onFinish);
    manager.state.level = MAX_LEVEL;
    const boss = BossController.create(2);
    boss.entering = false;
    boss.y = 64;
    boss.hp = 1;
    manager.state.boss = boss;
    manager.state.bullets.push(bulletAt(boss.x + 5, boss.y + 40));
    manager.update(0.001);
    expect(manager.state.status).toBe(GameStatus.VICTORY);
    expect(manager.state.score.current).toBe(1000);
    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});

describe("HU-01 nave dentro del escenario", () => {
  it("no sale de los límites", () => {
    const player = PlayerController.create();
    const input = { left: true, right: false, up: false, down: true, fire: false, target: null };
    for (let i = 0; i < 200; i++) PlayerController.update(player, input, 0.05);
    expect(player.x).toBe(0);
    expect(player.y).toBe(WORLD_HEIGHT - player.height);
  });
});

describe("HU-12 estadísticas", () => {
  const records: GameRecord[] = [
    { date: "2026-01-01", score: 120, level: 2, kills: 9, duration: 40, result: "GAME_OVER" },
    { date: "2026-01-02", score: 900, level: 5, kills: 60, duration: 300, result: "VICTORY" },
    { date: "2026-01-03", score: 400, level: 3, kills: 30, duration: 120, result: "GAME_OVER" },
  ];

  it("ordena la clasificación de mayor a menor", () => {
    expect(getLeaderboard(records).map((r) => r.score)).toEqual([900, 400, 120]);
  });

  it("calcula partidas jugadas, mejor puntuación y nivel máximo", () => {
    expect(getStats(records)).toMatchObject({ gamesPlayed: 3, bestScore: 900, maxLevel: 5 });
  });
});