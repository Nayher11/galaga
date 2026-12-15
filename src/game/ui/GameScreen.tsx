import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { AudioManager } from "../audio/AudioManager";
import { GameManager } from "../game/GameManager";
import { DEFAULT_SETTINGS, GameStatus, type GameRecord, type Settings } from "../model/types";
import { WORLD_HEIGHT, WORLD_WIDTH } from "../utils/constants";
import { getStats, Storage } from "../utils/storage";
import { ArcadeButton } from "./ArcadeButton";
import { GameCanvas } from "./GameCanvas";
import { Hud } from "./Hud";
import { EndOverlay, MenuOverlay, PauseOverlay } from "./Overlays";

const KEY_MAP: Record<string, "left" | "right" | "up" | "down" | "fire"> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  Space: "fire",
};

/**
 * Pantalla del juego: conecta la interfaz con GameManager.
 * No contiene reglas del juego; solo muestra el estado y envía las acciones.
 */
export function GameScreen() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [records, setRecords] = useState<GameRecord[]>([]);
  const [stage, setStage] = useState({ width: 320, height: 480 });
  const stageRef = useRef<HTMLDivElement>(null);

  const [{ manager, audio }] = useState(() => {
    const audioManager = new AudioManager();
    const gameManager = new GameManager(DEFAULT_SETTINGS, audioManager, (record) => {
      setRecords(Storage.saveRecord(record));
    });
    return { manager: gameManager, audio: audioManager };
  });

  const hud = useSyncExternalStore(manager.subscribe, manager.getHud, manager.getHud);
  const status = hud.status;

  // Recupera lo guardado en el dispositivo al abrir el juego.
  useEffect(() => {
    const savedSettings = Storage.loadSettings();
    const savedRecords = Storage.loadRecords();
    setSettings(savedSettings);
    setRecords(savedRecords);
    manager.setSettings(savedSettings);
    manager.setHighScore(getStats(savedRecords).bestScore);
    audio.sfxEnabled = savedSettings.sfx;
  }, [manager, audio]);

  const updateSettings = (next: Settings) => {
    setSettings(next);
    manager.setSettings(next);
    audio.sfxEnabled = next.sfx;
    Storage.saveSettings(next);
  };

  // La música solo suena durante la partida.
  useEffect(() => {
    if (status === GameStatus.PLAYING && settings.music) audio.startMusic();
    else audio.stopMusic();
    return () => audio.stopMusic();
  }, [status, settings.music, audio]);

  // Ajusta el escenario a cualquier tamaño de pantalla manteniendo la proporción.
  useEffect(() => {
    const element = stageRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      const ratio = WORLD_WIDTH / WORLD_HEIGHT;
      const width = Math.floor(Math.min(element.clientWidth, element.clientHeight * ratio));
      setStage({ width, height: Math.floor(width / ratio) });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Teclado y pausa automática al cambiar de pestaña.
  useEffect(() => {
    const onKey = (pressed: boolean) => (event: KeyboardEvent) => {
      const action = KEY_MAP[event.code];
      if (action) {
        if (manager.state.status === GameStatus.PLAYING) event.preventDefault();
        manager.input[action] = pressed;
        return;
      }
      if (pressed && !event.repeat && (event.code === "KeyP" || event.code === "Escape")) {
        if (manager.state.status === GameStatus.PLAYING) manager.pause();
        else manager.resume();
      }
    };
    const down = onKey(true);
    const up = onKey(false);
    const onVisibility = () => {
      if (document.hidden) manager.pause();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [manager]);

  const play = () => {
    audio.unlock();
    manager.start();
  };

  const setFire = (pressed: boolean) => {
    manager.input.fire = pressed;
  };

  return (
    <main className="flex h-dvh select-none flex-col items-center overflow-hidden bg-background text-foreground">
      <div className="flex h-full w-full max-w-[560px] flex-col gap-2 p-2">
        <Hud hud={hud} onPause={() => manager.pause()} />

        <div ref={stageRef} className="flex min-h-0 flex-1 items-center justify-center">
          <div
            className="relative overflow-hidden rounded-md border-2 border-border shadow-glow"
            style={{ width: stage.width, height: stage.height }}
          >
            <GameCanvas manager={manager} width={stage.width} height={stage.height} />

            {status === GameStatus.MENU && (
              <MenuOverlay
                settings={settings}
                records={records}
                onPlay={play}
                onSettings={updateSettings}
                onClearRecords={() => {
                  Storage.clearRecords();
                  setRecords([]);
                }}
              />
            )}
            {status === GameStatus.PAUSED && (
              <PauseOverlay
                onResume={() => manager.resume()}
                onRestart={play}
                onMenu={() => manager.toMenu()}
              />
            )}
            {(status === GameStatus.GAME_OVER || status === GameStatus.VICTORY) && (
              <EndOverlay
                hud={hud}
                victory={status === GameStatus.VICTORY}
                onRestart={play}
                onMenu={() => manager.toMenu()}
              />
            )}
          </div>
        </div>

        <ArcadeButton
          variant="accent"
          className="h-14 shrink-0 touch-none text-sm"
          disabled={status !== GameStatus.PLAYING}
          onPointerDown={() => setFire(true)}
          onPointerUp={() => setFire(false)}
          onPointerLeave={() => setFire(false)}
          onPointerCancel={() => setFire(false)}
          onContextMenu={(event) => event.preventDefault()}
        >
          Disparar
        </ArcadeButton>
      </div>
    </main>
  );
}