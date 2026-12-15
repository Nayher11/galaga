import type { Particle } from "../model/types";

const MAX_PARTICLES = 260;

/** Partículas de las explosiones. Hay un tope para cuidar el rendimiento. */
export const EffectsController = {
  explode(particles: Particle[], x: number, y: number, color: string, count = 14): void {
    for (let i = 0; i < count && particles.length < MAX_PARTICLES; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 190;
      const life = 0.35 + Math.random() * 0.4;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life,
        maxLife: life,
        size: 2 + Math.random() * 3,
        color: i % 3 === 0 ? "#ffffff" : color,
      });
    }
  },

  update(particles: Particle[], dt: number): Particle[] {
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    return particles.filter((p) => p.life > 0);
  },
};