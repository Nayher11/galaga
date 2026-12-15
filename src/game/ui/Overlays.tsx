import { useState, type ReactNode } from "react";

import { Switch } from "@/components/ui/switch";

import type { HudSnapshot } from "../game/GameState";
import type { BulletSpeed, GameRecord, Settings } from "../model/types";
import { getLeaderboard, getStats } from "../utils/storage";
import { ArcadeButton } from "./ArcadeButton";

function Panel({ children, label }: { children: ReactNode; label: string }) {
  return (
    <section
      aria-label={label}
      className="absolute inset-0 flex flex-col items-center overflow-y-auto bg-background/85 p-4 backdrop-blur-sm"
    >
      <div className="my-auto flex w-full max-w-sm flex-col gap-3">{children}</div>
    </section>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return (
    <h2 className="font-display text-center text-base leading-relaxed text-primary">{children}</h2>
  );
}

function formatDuration(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// ---- Menú principal -------------------------------------------------------

interface MenuProps {
  settings: Settings;
  records: GameRecord[];
  onPlay: () => void;
  onSettings: (settings: Settings) => void;
  onClearRecords: () => void;
}

type MenuView = "main" | "instructions" | "settings" | "records";

export function MenuOverlay({ settings, records, onPlay, onSettings, onClearRecords }: MenuProps) {
  const [view, setView] = useState<MenuView>("main");
  const back = <ArcadeButton onClick={() => setView("main")}>Volver</ArcadeButton>;

  if (view === "instructions") {
    return (
      <Panel label="Instrucciones">
        <Heading>Instrucciones</Heading>
        <ul className="space-y-2 rounded-md border border-border bg-card p-4 text-base leading-snug">
          <li>
            <strong className="text-primary">Mover:</strong> arrastra el dedo sobre el escenario, o
            usa las flechas / WASD.
          </li>
          <li>
            <strong className="text-primary">Disparar:</strong> botón DISPARAR o barra espaciadora.
            Con el disparo automático la nave dispara sola.
          </li>
          <li>
            <strong className="text-primary">Pausa:</strong> botón de pausa, tecla P o Esc.
          </li>
          <li>
            <strong className="text-primary">Enemigos:</strong> verdes (básicos), amarillos
            (rápidos, en diagonal), morados (resistentes, 3 impactos), azules (de lado a lado y
            disparan) y rojos (te persiguen).
          </li>
          <li>
            <strong className="text-primary">Mejoras:</strong> R disparo rápido, 3 disparo triple, E
            escudo, + vida extra.
          </li>
          <li>
            <strong className="text-primary">Jefes:</strong> aparecen en los niveles 3 y 5. Su
            núcleo amarillo recibe daño doble.
          </li>
        </ul>
        {back}
      </Panel>
    );
  }

  if (view === "settings") {
    const toggles: { key: "music" | "sfx" | "autoFire"; label: string }[] = [
      { key: "music", label: "Música" },
      { key: "sfx", label: "Efectos de sonido" },
      { key: "autoFire", label: "Disparo automático" },
    ];
    const speeds: { value: BulletSpeed; label: string }[] = [
      { value: "LENTA", label: "Lenta" },
      { value: "NORMAL", label: "Normal" },
      { value: "RAPIDA", label: "Rápida" },
    ];
    return (
      <Panel label="Configuración">
        <Heading>Configuración</Heading>
        <div className="space-y-4 rounded-md border border-border bg-card p-4">
          {toggles.map(({ key, label }) => (
            <label key={key} className="flex min-h-11 items-center justify-between gap-4 text-lg">
              {label}
              <Switch
                checked={settings[key]}
                onCheckedChange={(checked) => onSettings({ ...settings, [key]: checked })}
                aria-label={label}
              />
            </label>
          ))}
          <div>
            <div className="mb-2 text-lg">Velocidad de los disparos</div>
            <div className="grid grid-cols-3 gap-2">
              {speeds.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={settings.bulletSpeed === value}
                  onClick={() => onSettings({ ...settings, bulletSpeed: value })}
                  className={`min-h-11 rounded-md border-2 px-2 text-base font-semibold transition-colors ${
                    settings.bulletSpeed === value
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-foreground hover:border-primary"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
        {back}
      </Panel>
    );
  }

  if (view === "records") {
    const stats = getStats(records);
    const board = getLeaderboard(records);
    return (
      <Panel label="Récords">
        <Heading>Récords</Heading>
        <dl className="grid grid-cols-3 gap-2 text-center">
          {[
            { label: "Partidas", value: stats.gamesPlayed },
            { label: "Mejor", value: stats.bestScore },
            { label: "Nivel máx.", value: stats.maxLevel },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-md border border-border bg-card p-2">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="font-display mt-1 text-xs text-warning">{value}</dd>
            </div>
          ))}
        </dl>
        {board.length === 0 ? (
          <p className="rounded-md border border-border bg-card p-4 text-center text-muted-foreground">
            Aún no hay partidas guardadas. ¡Juega la primera!
          </p>
        ) : (
          <div className="overflow-x-auto rounded-md border border-border bg-card">
            <table className="w-full text-left text-base">
              <thead className="text-sm text-muted-foreground">
                <tr>
                  <th className="px-2 py-1.5">#</th>
                  <th className="px-2 py-1.5">Puntos</th>
                  <th className="px-2 py-1.5">Nivel</th>
                  <th className="px-2 py-1.5">Bajas</th>
                  <th className="px-2 py-1.5">Tiempo</th>
                  <th className="px-2 py-1.5">Fecha</th>
                </tr>
              </thead>
              <tbody>
                {board.map((record, index) => (
                  <tr key={`${record.date}-${index}`} className="border-t border-border">
                    <td className="px-2 py-1.5 text-muted-foreground">{index + 1}</td>
                    <td className="px-2 py-1.5 font-bold text-primary">{record.score}</td>
                    <td className="px-2 py-1.5">{record.level}</td>
                    <td className="px-2 py-1.5">{record.kills}</td>
                    <td className="px-2 py-1.5">{formatDuration(record.duration)}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">
                      {new Date(record.date).toLocaleDateString("es")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {board.length > 0 && <ArcadeButton onClick={onClearRecords}>Borrar historial</ArcadeButton>}
        {back}
      </Panel>
    );
  }

  return (
    <Panel label="Menú principal">
      <h1 className="font-display text-center text-2xl leading-snug text-primary [text-shadow:0_0_18px_var(--primary)] sm:text-3xl">
        ASALTO
        <br />
        <span className="text-accent [text-shadow:0_0_18px_var(--accent)]">ESTELAR</span>
      </h1>
      <p className="mb-2 text-center text-lg text-muted-foreground">
        Defiende la galaxia. 5 niveles, 2 jefes.
      </p>
      <ArcadeButton variant="primary" onClick={onPlay}>
        Jugar
      </ArcadeButton>
      <ArcadeButton onClick={() => setView("instructions")}>Instrucciones</ArcadeButton>
      <ArcadeButton onClick={() => setView("settings")}>Configuración</ArcadeButton>
      <ArcadeButton onClick={() => setView("records")}>Récords</ArcadeButton>
    </Panel>
  );
}

// ---- Pausa ------------------------------------------------------------------

interface PauseProps {
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
}

export function PauseOverlay({ onResume, onRestart, onMenu }: PauseProps) {
  return (
    <Panel label="Pausa">
      <Heading>Pausa</Heading>
      <ArcadeButton variant="primary" onClick={onResume}>
        Reanudar
      </ArcadeButton>
      <ArcadeButton onClick={onRestart}>Reiniciar</ArcadeButton>
      <ArcadeButton onClick={onMenu}>Menú principal</ArcadeButton>
    </Panel>
  );
}

// ---- Fin de partida (derrota o victoria) -------------------------------------

interface EndProps {
  hud: HudSnapshot;
  victory: boolean;
  onRestart: () => void;
  onMenu: () => void;
}

export function EndOverlay({ hud, victory, onRestart, onMenu }: EndProps) {
  const isRecord = hud.score > 0 && hud.score >= hud.highScore;
  return (
    <Panel label={victory ? "Victoria" : "Fin de la partida"}>
      <h2
        className={`font-display text-center text-xl leading-relaxed ${
          victory ? "text-success" : "text-destructive"
        }`}
      >
        {victory ? "¡VICTORIA!" : "GAME OVER"}
      </h2>
      {isRecord && (
        <p className="font-display text-center text-[10px] text-warning">¡NUEVO RÉCORD!</p>
      )}
      <dl className="grid grid-cols-2 gap-2 text-center">
        {[
          { label: "Puntuación", value: hud.score, testId: "end-score" },
          { label: "Récord", value: hud.highScore, testId: "end-record" },
          { label: "Nivel", value: hud.level, testId: "end-level" },
          { label: "Enemigos", value: hud.kills, testId: "end-kills" },
        ].map(({ label, value, testId }) => (
          <div key={label} className="rounded-md border border-border bg-card p-3">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="font-display mt-1 text-sm text-foreground" data-testid={testId}>
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <ArcadeButton variant="primary" onClick={onRestart}>
        Jugar de nuevo
      </ArcadeButton>
      <ArcadeButton onClick={onMenu}>Menú principal</ArcadeButton>
    </Panel>
  );
}