import { useEffect, useRef, type PointerEvent } from "react";

import type { GameManager } from "../game/GameManager";
import { WORLD_HEIGHT, WORLD_WIDTH } from "../utils/constants";
import { render } from "./renderer";

interface Props {
  manager: GameManager;
  width: number;
  height: number;
}

/** Lienzo del juego: ejecuta el ciclo de actualización y dibuja cada cuadro. */
export function GameCanvas({ manager, width, height }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      manager.update(dt);
      ctx.setTransform(canvas.width / WORLD_WIDTH, 0, 0, canvas.height / WORLD_HEIGHT, 0, 0);
      render(ctx, manager.state, now / 1000);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [manager, width, height]);

  // Control táctil: la nave sigue al dedo (un poco por encima para no taparla).
  const point = (event: PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const offset = event.pointerType === "touch" ? 50 : 0;
    manager.input.target = {
      x: ((event.clientX - rect.left) / rect.width) * WORLD_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * WORLD_HEIGHT - offset,
    };
  };

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height }}
      className="block touch-none"
      aria-label="Área de juego"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        point(event);
      }}
      onPointerMove={(event) => {
        if (manager.input.target) point(event);
      }}
      onPointerUp={() => {
        manager.input.target = null;
      }}
      onPointerCancel={() => {
        manager.input.target = null;
      }}
    />
  );
}