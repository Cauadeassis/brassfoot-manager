import "fake-indexeddb/auto";
import Dexie from "dexie";
import {
  AUTOSAVE_SLOT_ID,
  closeSaveDatabase,
  getSave,
  listSaves,
} from "../stores/saveRepository";
import { GameState } from "../types/state";

const createGameState = (season: number): GameState =>
  ({
    currentDate: `${season}-01-01`,
    modality: "masculine",
    season,
    status: "IDLE",
    userTeamId: "team-1",
    players: {},
    teams: {
      "team-1": {
        id: "team-1",
        name: "Team One",
      },
    },
    payrollSalaryDays: {},
    competitions: [],
    calendar: [],
    notifications: [],
    results: [],
  }) as unknown as GameState;

describe("save database migration", () => {
  afterAll(async () => {
    await closeSaveDatabase();
  });

  it("moves the old autosave into Slot 1 and replaces its old manual save", async () => {
    const oldDatabase = new Dexie("futebol-de-bolso-saves");
    oldDatabase.version(1).stores({
      saves: "slotId, kind, updatedAt",
      metadata: "key",
    });
    await oldDatabase.open();
    await oldDatabase.table("saves").bulkPut([
      {
        slotId: "autosave",
        kind: "autosave",
        name: "Old autosave",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-02T00:00:00.000Z",
        teamName: "Team One",
        season: 2027,
        currentDate: "2027-01-01",
        modality: "masculine",
        gameState: createGameState(2027),
      },
      {
        slotId: "manual-1",
        kind: "manual",
        name: "Old manual save",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
        teamName: "Team One",
        season: 2026,
        currentDate: "2026-01-01",
        modality: "masculine",
        gameState: createGameState(2026),
      },
    ]);
    oldDatabase.close();

    const migratedAutosave = await getSave(AUTOSAVE_SLOT_ID);
    const saves = await listSaves();

    expect(migratedAutosave?.season).toBe(2027);
    expect(migratedAutosave?.kind).toBe("autosave");
    expect(saves).toHaveLength(1);
    expect(saves[0].slotId).toBe(AUTOSAVE_SLOT_ID);
  });
});
