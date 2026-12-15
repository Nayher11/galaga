import { Heart, Pause, Shield, Sparkles, Zap } from "lucide-react";

import { MAX_LEVEL } from "../controller/LevelController";
import type { HudSnapshot } from "../game/GameState";
import { GameStatus } from "../model/types";

interface Props {
  hud: HudSnapshot;
  onPause: () => void;
}

function Stat({ label, value, testId }: { label: string; value: string; testId: string }) {
  return (
    <div className="min-w-0">
      <div className="font-display text-[8px] text-muted-foreground">{label}</div>
      <div className="font-display truncate text-xs text-foreground" data-testid={testId}>
        {value}
      </div>
    </div>
  );
}

/** Marcador: vidas, puntuación, nivel y mejoras activas. */
export function Hud({ hud, onPause }: Props) {
  const effects = [
    { key: "rapid", label: "Rápido", time: hud.rapid, icon: Zap, color: "text-warning" },
    { key: "triple", label: "Triple", time: hud.triple, icon: Sparkles, color: "text-accent" },
    { key: "shield", label: "Escudo", time: hud.shield, icon: Shield, color: "text-primary" },
  ].filter((e) => e.time > 0);

  return (
    <header className="shrink-0 rounded-md border border-border bg-card px-3 py-2">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto] items-center gap-3">
        <Stat label="PUNTOS" value={String(hud.score).padStart(6, "0")} testId="hud-score" />
        <Stat label="RÉCORD" value={String(hud.highScore).padStart(6, "0")} testId="hud-record" />
        <Stat label="NIVEL" value={`${hud.level}/${MAX_LEVEL}`} testId="hud-level" />
        <button
          type="button"
          onClick={onPause}
          disabled={hud.status !== GameStatus.PLAYING}
          aria-label="Pausar"
          className="flex size-11 shrink-0 items-center justify-center rounded-md border-2 border-border text-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-40"
        >
          <Pause className="size-5" />
        </button>
      </div>
      <div className="mt-2 flex min-h-6 items-center justify-between gap-2">
        <div
          className="flex items-center gap-1"
          role="img"
          aria-label={`Vidas: ${hud.lives}`}
          data-testid="hud-lives"
          data-lives={hud.lives}
        >
          {Array.from({ length: Math.max(hud.lives, 0) }, (_, i) => (
            <Heart key={i} className="size-5 fill-destructive text-destructive" />
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {effects.map(({ key, label, time, icon: Icon, color }) => (
            <span
              key={key}
              className={`flex items-center gap-1 rounded border border-border bg-muted px-2 py-0.5 text-sm font-semibold ${color}`}
            >
              <Icon className="size-4" />
              {label} {time}s
            </span>
          ))}
        </div>
      </div>
    </header>
  );
}