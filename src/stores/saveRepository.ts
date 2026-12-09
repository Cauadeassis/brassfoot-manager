import Dexie, { Table } from "dexie";
import { GameState } from "../types/state";
import { Modality } from "../types/team";

export const AUTOSAVE_SLOT_ID = "manual-1" as const;
export type ManualSaveSlot = "manual-2" | "manual-3" | "manual-4" | "manual-5";
export type SaveSlotId = typeof AUTOSAVE_SLOT_ID | ManualSaveSlot;
export type SaveKind = "autosave" | "manual";

export const MANUAL_SAVE_SLOTS: readonly ManualSaveSlot[] = [
  "manual-2",
  "manual-3",
  "manual-4",
  "manual-5",
];
export const SAVE_SLOT_IDS: readonly SaveSlotId[] = [
  AUTOSAVE_SLOT_ID,
  ...MANUAL_SAVE_SLOTS,
];

export interface GameSaveRecord {
  slotId: SaveSlotId;
  kind: SaveKind;
  name: string;
  createdAt: string;
  updatedAt: string;
  teamName: string;
  season: number;
  currentDate: string;
  modality: Modality;
  gameState: GameState;
}

interface SaveDatabaseMetadata {
  key: string;
  value: boolean;
}

class GameSaveDatabase extends Dexie {
  saves!: Table<GameSaveRecord, SaveSlotId>;
  metadata!: Table<SaveDatabaseMetadata, string>;

  constructor() {
    super("futebol-de-bolso-saves");
    this.version(1).stores({
      saves: "slotId, kind, updatedAt",
      metadata: "key",
    });
    this.version(2)
      .stores({
        saves: "slotId, kind, updatedAt",
        metadata: "key",
      })
      .upgrade(async (transaction) => {
        const saves = transaction.table("saves");
        const oldAutosave = await saves.get("autosave");
        const firstSlot = await saves.get(AUTOSAVE_SLOT_ID);

        if (oldAutosave) {
          await saves.put({
            ...oldAutosave,
            slotId: AUTOSAVE_SLOT_ID,
            kind: "autosave",
          });
          await saves.delete("autosave");
        } else if (firstSlot && firstSlot.kind !== "autosave") {
          await saves.put({ ...firstSlot, kind: "autosave" });
        }
      });
  }
}

const database = new GameSaveDatabase();
const LEGACY_MIGRATION_KEY = "legacy-local-storage-migrated";
let migrationInProgress: Promise<void> | null = null;

function isManualSaveSlot(slotId: string): slotId is ManualSaveSlot {
  return MANUAL_SAVE_SLOTS.some((slot) => slot === slotId);
}

function isGameState(value: unknown): value is GameState {
  if (!value || typeof value !== "object") return false;
  const state = value as Partial<GameState>;
  return (
    typeof state.currentDate === "string" &&
    typeof state.season === "number" &&
    typeof state.teams === "object" &&
    state.teams !== null &&
    typeof state.players === "object" &&
    state.players !== null &&
    (typeof state.userTeamId === "string" || state.userTeamId === null)
  );
}

function createSaveRecord(
  slotId: SaveSlotId,
  gameState: GameState,
  kind: SaveKind,
  existing?: GameSaveRecord,
  name?: string,
): GameSaveRecord {
  const teamName = gameState.userTeamId
    ? (gameState.teams[gameState.userTeamId]?.name ?? "Clube")
    : "Carreira";
  const now = new Date().toISOString();

  return {
    slotId,
    kind,
    name: name?.trim() || existing?.name || `${teamName} — ${gameState.season}`,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    teamName,
    season: gameState.season,
    currentDate: gameState.currentDate,
    modality: gameState.modality,
    gameState,
  };
}

export async function migrateLegacySave(): Promise<void> {
  if (typeof window === "undefined") return;
  if (migrationInProgress) return migrationInProgress;

  migrationInProgress = (async () => {
    const alreadyMigrated = await database.metadata.get(LEGACY_MIGRATION_KEY);
    if (alreadyMigrated?.value) return;

    const legacyValue = window.localStorage.getItem("game-save");
    if (!legacyValue) {
      await database.metadata.put({
        key: LEGACY_MIGRATION_KEY,
        value: true,
      });
      return;
    }

    let parsedValue: unknown;
    try {
      parsedValue = JSON.parse(legacyValue);
    } catch (error) {
      throw new Error("O save antigo está corrompido e não pôde ser migrado.", {
        cause: error,
      });
    }

    const legacyState =
      typeof parsedValue === "object" && parsedValue !== null
        ? "state" in parsedValue
          ? (parsedValue as { state: unknown }).state
          : parsedValue
        : null;
    if (!isGameState(legacyState)) {
      throw new Error("O save antigo tem um formato inválido.");
    }

    if (!legacyState.userTeamId || !legacyState.teams[legacyState.userTeamId]) {
      await database.metadata.put({
        key: LEGACY_MIGRATION_KEY,
        value: true,
      });
      window.localStorage.removeItem("game-save");
      return;
    }

    await database.transaction(
      "rw",
      database.saves,
      database.metadata,
      async () => {
        const autosave = await database.saves.get(AUTOSAVE_SLOT_ID);
        if (!autosave) {
          await database.saves.put(
            createSaveRecord(AUTOSAVE_SLOT_ID, legacyState, "autosave"),
          );
        }
        await database.metadata.put({
          key: LEGACY_MIGRATION_KEY,
          value: true,
        });
      },
    );
    window.localStorage.removeItem("game-save");
  })();

  try {
    await migrationInProgress;
  } finally {
    migrationInProgress = null;
  }
}

export async function listSaves(): Promise<GameSaveRecord[]> {
  await migrateLegacySave();
  return (await database.saves.toArray()).sort((first, second) =>
    second.updatedAt.localeCompare(first.updatedAt),
  );
}

export async function getSave(
  slotId: SaveSlotId,
): Promise<GameSaveRecord | undefined> {
  await migrateLegacySave();
  return database.saves.get(slotId);
}

export async function getMostRecentSave(): Promise<GameSaveRecord | undefined> {
  const saves = await listSaves();
  return saves.find((save) => save.slotId === AUTOSAVE_SLOT_ID) ?? saves[0];
}

export async function saveAutosave(gameState: GameState): Promise<void> {
  await migrateLegacySave();
  const existing = await database.saves.get(AUTOSAVE_SLOT_ID);
  await database.saves.put(
    createSaveRecord(AUTOSAVE_SLOT_ID, gameState, "autosave", existing),
  );
}

export async function saveManual(
  slotId: ManualSaveSlot,
  gameState: GameState,
  name?: string,
): Promise<void> {
  if (!isManualSaveSlot(slotId)) {
    throw new Error(`Slot manual inválido: ${slotId}`);
  }

  await migrateLegacySave();
  const existing = await database.saves.get(slotId);
  await database.saves.put(
    createSaveRecord(slotId, gameState, "manual", existing, name),
  );
}

export async function deleteManualSave(slotId: ManualSaveSlot): Promise<void> {
  if (!isManualSaveSlot(slotId)) {
    throw new Error(`Slot manual inválido: ${slotId}`);
  }

  await migrateLegacySave();
  await database.saves.delete(slotId);
}

export async function closeSaveDatabase(): Promise<void> {
  database.close();
}
