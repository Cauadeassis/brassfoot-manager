import "fake-indexeddb/auto";
import {
  closeSaveDatabase,
  deleteManualSave,
  getMostRecentSave,
  getSave,
  listSaves,
  AUTOSAVE_SLOT_ID,
  MANUAL_SAVE_SLOTS,
  migrateLegacySave,
  saveAutosave,
  saveManual,
} from "../stores/saveRepository";
import { GameState } from "../types/state";
import { ManualSaveSlot } from "../stores/saveRepository";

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

describe("game save repository", () => {
  beforeEach(async () => {
    await Promise.all(MANUAL_SAVE_SLOTS.map((slot) => deleteManualSave(slot)));
  });

  afterAll(async () => {
    await Promise.all(MANUAL_SAVE_SLOTS.map((slot) => deleteManualSave(slot)));
    await closeSaveDatabase();
  });

  it("migrates the previous localStorage save into autosave", async () => {
    const values = new Map([
      [
        "game-save",
        JSON.stringify({ state: createGameState(2025), version: 3 }),
      ],
    ]);
    const originalWindow = globalThis.window;
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        localStorage: {
          getItem: (key: string) => values.get(key) ?? null,
          removeItem: (key: string) => values.delete(key),
        },
      },
    });

    try {
      await migrateLegacySave();

      expect((await getSave(AUTOSAVE_SLOT_ID))?.season).toBe(2025);
      expect(values.has("game-save")).toBe(false);
    } finally {
      if (originalWindow) {
        Object.defineProperty(globalThis, "window", {
          configurable: true,
          value: originalWindow,
        });
      } else {
        Reflect.deleteProperty(globalThis, "window");
      }
    }
  });

  it("uses one of five slots for autosave and the other four for manual saves", async () => {
    await Promise.all(
      MANUAL_SAVE_SLOTS.map((slot, index) =>
        saveManual(slot, createGameState(2026 + index)),
      ),
    );
    await saveAutosave(createGameState(2030));

    const saves = await listSaves();
    const manualSaves = saves.filter((save) => save.kind === "manual");

    expect(manualSaves).toHaveLength(4);
    expect(saves).toHaveLength(5);
    expect(
      await Promise.all(
        MANUAL_SAVE_SLOTS.map((slot) =>
          getSave(slot).then((save) => save?.slotId),
        ),
      ),
    ).toEqual(MANUAL_SAVE_SLOTS);
    expect((await getSave(AUTOSAVE_SLOT_ID))?.kind).toBe("autosave");
  });

  it("overwrites the reserved first slot and prefers it for continue", async () => {
    await saveManual("manual-2", createGameState(2026), "Career backup");
    await saveAutosave(createGameState(2027));

    const mostRecentSave = await getMostRecentSave();

    expect(mostRecentSave?.slotId).toBe(AUTOSAVE_SLOT_ID);
    expect(mostRecentSave?.season).toBe(2027);
    expect((await getSave("manual-2"))?.name).toBe("Career backup");
    expect((await listSaves()).map((save) => save.slotId)).toContain(
      AUTOSAVE_SLOT_ID,
    );
  });

  it("overwrites only the selected manual slot", async () => {
    await saveManual("manual-2", createGameState(2026));
    await saveManual("manual-3", createGameState(2027));
    await saveManual("manual-2", createGameState(2028));

    expect((await getSave("manual-2"))?.season).toBe(2028);
    expect((await getSave("manual-3"))?.season).toBe(2027);
  });

  it("rejects slot identifiers outside the manual slots", async () => {
    await expect(
      saveManual("manual-6" as ManualSaveSlot, createGameState(2026)),
    ).rejects.toThrow("Slot manual inválido");
  });
});
