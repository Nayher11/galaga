import { DEFAULT_SETTINGS, type GameRecord, type Settings } from "../model/types";

const RECORDS_KEY = "asalto-estelar:records";
const SETTINGS_KEY = "asalto-estelar:settings";
const MAX_RECORDS = 50;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Sin almacenamiento disponible: el juego sigue funcionando sin guardar.
  }
}

/** Almacenamiento local de resultados y configuración. */
export const Storage = {
  loadRecords(): GameRecord[] {
    const data = read<GameRecord[]>(RECORDS_KEY, []);
    return Array.isArray(data) ? data : [];
  },

  saveRecord(record: GameRecord): GameRecord[] {
    const records = [record, ...Storage.loadRecords()].slice(0, MAX_RECORDS);
    write(RECORDS_KEY, records);
    return records;
  },

  clearRecords(): void {
    write(RECORDS_KEY, []);
  },

  loadSettings(): Settings {
    return { ...DEFAULT_SETTINGS, ...read<Partial<Settings>>(SETTINGS_KEY, {}) };
  },

  saveSettings(settings: Settings): void {
    write(SETTINGS_KEY, settings);
  },
};

export interface GameStats {
  gamesPlayed: number;
  bestScore: number;
  maxLevel: number;
  totalKills: number;
}

export function getStats(records: GameRecord[]): GameStats {
  return {
    gamesPlayed: records.length,
    bestScore: records.reduce((max, r) => Math.max(max, r.score), 0),
    maxLevel: records.reduce((max, r) => Math.max(max, r.level), 0),
    totalKills: records.reduce((sum, r) => sum + r.kills, 0),
  };
}

/** Clasificación: de mayor a menor puntuación. */
export function getLeaderboard(records: GameRecord[], limit = 10): GameRecord[] {
  return [...records].sort((a, b) => b.score - a.score).slice(0, limit);
}