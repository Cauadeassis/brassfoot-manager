import "fake-indexeddb/auto";
import Dexie from "dexie";
import { closeSaveDatabase, listSaves } from "../stores/saveRepository";
import { GameState } from "../types/state";

const createGameState = (season: number): GameState =>
  ({
    careerId: "migrated-career",
    playTimeSeconds: 0,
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

  it("moves legacy slot saves into career-bound records", async () => {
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

    const originalWindow = globalThis.window;
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        localStorage: {
          getItem: () => null,
          removeItem: () => undefined,
        },
      },
    });

    const saves = await listSaves();

    expect(saves).toHaveLength(2);
    expect(saves.every((save) => save.careerId === "migrated-career")).toBe(
      true,
    );
    expect(saves.some((save) => save.kind === "autosave")).toBe(true);
    expect(saves.some((save) => save.kind === "manual")).toBe(true);
    expect(
      saves.every((save) => save.gameState.careerId === "migrated-career"),
    ).toBe(true);

    if (originalWindow) {
      Object.defineProperty(globalThis, "window", {
        configurable: true,
        value: originalWindow,
      });
    } else {
      Reflect.deleteProperty(globalThis, "window");
    }
  });
});
