import { SaveSlotData } from '../types/game';

const STORAGE_PREFIX = 'carpocalypse_save_v1_';
export const SAVE_SLOTS = ['autosave', 'slot1', 'slot2', 'slot3'] as const;
export type SaveSlotId = (typeof SAVE_SLOTS)[number];

export interface SaveSlotSummary {
  slotId: SaveSlotId;
  exists: boolean;
  savedAt?: number;
  day?: number;
  era?: number;
  mode?: string;
  population?: number;
  discoveredCount?: number;
  universeNumber?: number;
  corrupted?: boolean;
}

export function validateSaveData(raw: unknown): raw is SaveSlotData {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  if (obj.version !== 1 && obj.version !== 2) return false;
  if (typeof obj.day !== 'number' || !Number.isFinite(obj.day)) return false;
  if (typeof obj.evolutionPoints !== 'number' || !Number.isFinite(obj.evolutionPoints)) return false;
  if (!obj.resources || typeof obj.resources !== 'object') return false;
  if (!Array.isArray(obj.carps)) return false;
  return true;
}

export class SaveManager {
  public static saveToSlot(slotId: SaveSlotId, data: SaveSlotData): boolean {
    try {
      const payload: SaveSlotData = { ...data, slotId, savedAt: Date.now() };
      localStorage.setItem(STORAGE_PREFIX + slotId, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  public static loadFromSlot(slotId: SaveSlotId): SaveSlotData | null {
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + slotId);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      if (!validateSaveData(parsed)) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  public static deleteSlot(slotId: SaveSlotId): void {
    try {
      localStorage.removeItem(STORAGE_PREFIX + slotId);
    } catch {
      // ignore storage errors
    }
  }

  public static listSlots(): SaveSlotSummary[] {
    return SAVE_SLOTS.map((slotId) => {
      try {
        const raw = localStorage.getItem(STORAGE_PREFIX + slotId);
        if (!raw) return { slotId, exists: false };
        const parsed: unknown = JSON.parse(raw);
        if (!validateSaveData(parsed)) {
          return { slotId, exists: true, corrupted: true };
        }
        const aggTotal = parsed.aggregatedBySpecies
          ? Object.values(parsed.aggregatedBySpecies).reduce(
              (sum, n) => sum + (Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0),
              0
            )
          : 0;
        return {
          slotId,
          exists: true,
          savedAt: parsed.savedAt,
          day: Math.floor(parsed.day),
          era: parsed.era,
          mode: parsed.mode,
          population: parsed.carps.length + aggTotal,
          discoveredCount: parsed.speciesUnlocked?.length ?? 1,
          universeNumber: parsed.prestige?.universeNumber ?? 1,
        };
      } catch {
        return { slotId, exists: true, corrupted: true };
      }
    });
  }

  public static exportJSON(data: SaveSlotData): string {
    return JSON.stringify(data, null, 2);
  }

  public static parseImportJSON(jsonStr: string): { ok: true; data: SaveSlotData } | { ok: false; error: string } {
    try {
      const parsed: unknown = JSON.parse(jsonStr);
      if (!validateSaveData(parsed)) {
        return { ok: false, error: 'Invalid CARPOCALYPSE save schema or unsupported version.' };
      }
      return { ok: true, data: parsed };
    } catch {
      return { ok: false, error: 'Malformed JSON file. Could not parse save data.' };
    }
  }
}
