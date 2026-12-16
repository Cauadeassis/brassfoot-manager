import Dexie, { Table } from "dexie";
import { GameState } from "../types/state";
import { Modality } from "../types/team";

export const MAX_CAREERS = 15;
export type SaveKind = "autosave" | "manual";
export type SaveId = string;

export interface GameSaveRecord {
  id: SaveId;
  careerId: string;
  kind: SaveKind;
  name: string;
  createdAt: string;
  updatedAt: string;
  teamName: string;
  season: number;
  currentDate: string;
  modality: Modality;
  playTimeSeconds: number;
  storageSizeBytes: number;
  gameState: GameState;
}

interface SaveDatabaseMetadata {
  key: string;
  value: boolean;
}

function deletedCareerKey(careerId: string): string {
  return `deleted-career-${careerId}`;
}

interface LegacySaveRecord {
  slotId: string;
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

class GameSaveDatabase extends Dexie {
  saves!: Table<GameSaveRecord, SaveId>;
  metadata!: Table<SaveDatabaseMetadata, string>;

  constructor() {
    super("futebol-de-bolso-careers");
    this.version(1).stores({
      saves: "id, careerId, kind, updatedAt",
      metadata: "key",
    });
  }
}

const database = new GameSaveDatabase();
const LEGACY_DATABASE_NAME = "futebol-de-bolso-saves";
const LEGACY_DATABASE_MIGRATION_KEY = "legacy-database-migrated";
const LEGACY_MIGRATION_KEY = "legacy-local-storage-migrated";
let migrationInProgress: Promise<void> | null = null;

async function migrateLegacyDatabase(): Promise<void> {
  const alreadyMigrated = await database.metadata.get(
    LEGACY_DATABASE_MIGRATION_KEY,
  );
  if (alreadyMigrated?.value) {
    return;
  }

  const legacyDatabase = new Dexie(LEGACY_DATABASE_NAME);
  legacyDatabase.version(1).stores({
    saves: "slotId, kind, updatedAt",
    metadata: "key",
  });
  legacyDatabase.version(2).stores({
    saves: "slotId, kind, updatedAt",
    metadata: "key",
  });
  await legacyDatabase.open();
  const legacyRecords = (await legacyDatabase
    .table("saves")
    .toArray()) as LegacySaveRecord[];
  legacyDatabase.close();

  const careerIdsByTeam = new Map<string, string>();
  const migratedRecords: GameSaveRecord[] = [];

  for (const legacyRecord of legacyRecords) {
    const teamKey = `${legacyRecord.teamName}:${legacyRecord.modality}`;
    let careerId = careerIdsByTeam.get(teamKey);
    if (!careerId) {
      careerId = legacyRecord.gameState.careerId ?? crypto.randomUUID();
      careerIdsByTeam.set(teamKey, careerId);
    }

    const gameState = {
      ...legacyRecord.gameState,
      careerId,
      playTimeSeconds: legacyRecord.gameState.playTimeSeconds ?? 0,
    };
    migratedRecords.push({
      id:
        legacyRecord.kind === "autosave"
          ? `autosave-${careerId}`
          : `manual-${careerId}-${crypto.randomUUID()}`,
      careerId,
      kind: legacyRecord.kind,
      name: legacyRecord.name,
      createdAt: legacyRecord.createdAt,
      updatedAt: legacyRecord.updatedAt,
      teamName: legacyRecord.teamName,
      season: legacyRecord.season,
      currentDate: legacyRecord.currentDate,
      modality: legacyRecord.modality,
      playTimeSeconds: gameState.playTimeSeconds,
      storageSizeBytes: getStorageSizeBytes(gameState),
      gameState,
    });
  }

  await database.transaction(
    "rw",
    database.saves,
    database.metadata,
    async () => {
      await database.saves.bulkPut(migratedRecords);
      await database.metadata.put({
        key: LEGACY_DATABASE_MIGRATION_KEY,
        value: true,
      });
    },
  );
  await Dexie.delete(LEGACY_DATABASE_NAME);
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

function ensureCareerId(gameState: GameState): GameState {
  return gameState.careerId && gameState.playTimeSeconds !== undefined
    ? gameState
    : {
        ...gameState,
        careerId: gameState.careerId || crypto.randomUUID(),
        playTimeSeconds: gameState.playTimeSeconds ?? 0,
      };
}

function getStorageSizeBytes(gameState: GameState): number {
  const serialized = JSON.stringify(gameState);
  return new TextEncoder().encode(serialized).byteLength;
}

function createSaveRecord(
  id: SaveId,
  gameState: GameState,
  kind: SaveKind,
  existing?: GameSaveRecord,
  name?: string,
): GameSaveRecord {
  const stateWithCareer = ensureCareerId(gameState);
  const teamName = stateWithCareer.userTeamId
    ? (stateWithCareer.teams[stateWithCareer.userTeamId]?.name ?? "Clube")
    : "Carreira";
  const now = new Date().toISOString();

  return {
    id,
    careerId: stateWithCareer.careerId,
    kind,
    name: name?.trim() || existing?.name || `${teamName} — Manual`,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    teamName,
    season: stateWithCareer.season,
    currentDate: stateWithCareer.currentDate,
    modality: stateWithCareer.modality,
    playTimeSeconds: stateWithCareer.playTimeSeconds,
    storageSizeBytes: getStorageSizeBytes(stateWithCareer),
    gameState: stateWithCareer,
  };
}

function normalizeSaveRecord(save: GameSaveRecord): GameSaveRecord {
  const gameState = ensureCareerId(save.gameState);
  return {
    ...save,
    playTimeSeconds: save.playTimeSeconds ?? gameState.playTimeSeconds,
    storageSizeBytes: save.storageSizeBytes ?? getStorageSizeBytes(gameState),
    gameState,
  };
}

export async function migrateLegacySave(): Promise<void> {
  if (typeof window === "undefined") return;
  if (migrationInProgress) return migrationInProgress;

  migrationInProgress = (async () => {
    await migrateLegacyDatabase();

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
        const stateWithCareer = ensureCareerId(legacyState);
        const saveId = `autosave-${stateWithCareer.careerId}`;
        const existing = await database.saves.get(saveId);
        if (!existing) {
          await database.saves.put(
            createSaveRecord(saveId, stateWithCareer, "autosave"),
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
  return (await database.saves.toArray())
    .map(normalizeSaveRecord)
    .sort((first, second) => second.updatedAt.localeCompare(first.updatedAt));
}

export async function getSave(
  saveId: SaveId,
): Promise<GameSaveRecord | undefined> {
  await migrateLegacySave();
  const save = await database.saves.get(saveId);
  return save ? normalizeSaveRecord(save) : undefined;
}

export async function getMostRecentSave(): Promise<GameSaveRecord | undefined> {
  const saves = await listSaves();
  return saves.find((save) => save.kind === "autosave") ?? saves[0];
}

export async function getCareerCount(): Promise<number> {
  const saves = await listSaves();
  return new Set(saves.map((save) => save.careerId)).size;
}

async function assertCareerCapacity(careerId: string): Promise<void> {
  const existingCareer = await database.saves
    .where("careerId")
    .equals(careerId)
    .count();
  if (existingCareer > 0) return;
  if ((await getCareerCount()) >= MAX_CAREERS) {
    throw new Error(`O limite de ${MAX_CAREERS} carreiras foi atingido.`);
  }
}

export async function saveAutosave(gameState: GameState): Promise<void> {
  await migrateLegacySave();
  const stateWithCareer = ensureCareerId(gameState);
  const saveId = `autosave-${stateWithCareer.careerId}`;
  await assertCareerCapacity(stateWithCareer.careerId);
  await database.transaction(
    "rw",
    database.saves,
    database.metadata,
    async () => {
      const deletedCareer = await database.metadata.get(
        deletedCareerKey(stateWithCareer.careerId),
      );
      if (deletedCareer?.value) return;

      const existing = await database.saves.get(saveId);
      await database.saves.put(
        createSaveRecord(saveId, stateWithCareer, "autosave", existing),
      );
    },
  );
}

export async function saveManual(
  gameState: GameState,
  name?: string,
): Promise<GameSaveRecord> {
  await migrateLegacySave();
  const stateWithCareer = ensureCareerId(gameState);
  await assertCareerCapacity(stateWithCareer.careerId);
  const save = createSaveRecord(
    `manual-${stateWithCareer.careerId}-${crypto.randomUUID()}`,
    stateWithCareer,
    "manual",
    undefined,
    name,
  );
  await database.transaction(
    "rw",
    database.saves,
    database.metadata,
    async () => {
      await database.metadata.delete(deletedCareerKey(stateWithCareer.careerId));
      await database.saves.put(save);
    },
  );
  return save;
}

export async function overwriteManualSave(
  saveId: SaveId,
  gameState: GameState,
): Promise<GameSaveRecord> {
  await migrateLegacySave();
  const existing = await database.saves.get(saveId);
  if (existing?.kind !== "manual") {
    throw new Error("Save manual inválido.");
  }

  const save = createSaveRecord(
    saveId,
    ensureCareerId(gameState),
    "manual",
    existing,
  );
  await database.saves.put(save);
  return save;
}

export async function deleteSave(saveId: SaveId): Promise<boolean> {
  await migrateLegacySave();
  return database.transaction(
    "rw",
    database.saves,
    database.metadata,
    async () => {
      const save = await database.saves.get(saveId);
      if (!save) return false;

      await database.saves.delete(saveId);
      const remainingSaves = await database.saves
        .where("careerId")
        .equals(save.careerId)
        .count();
      if (remainingSaves > 0) return false;

      await database.metadata.put({
        key: deletedCareerKey(save.careerId),
        value: true,
      });
      return true;
    },
  );
}

export async function updateManualSaveName(
  saveId: SaveId,
  name: string,
  fallbackName?: string,
): Promise<void> {
  await migrateLegacySave();
  const save = await database.saves.get(saveId);
  if (save?.kind !== "manual") return;
  await database.saves.update(saveId, {
    name: name.trim() || fallbackName?.trim() || save.name,
  });
}

export async function closeSaveDatabase(): Promise<void> {
  database.close();
}
