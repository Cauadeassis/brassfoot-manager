import "fake-indexeddb/auto";
import {
  closeSaveDatabase,
  deleteSave,
  getCareerCount,
  getSave,
  listSaves,
  MAX_CAREERS,
  migrateLegacySave,
  saveAutosave,
  saveManual,
  overwriteManualSave,
  updateManualSaveName,
} from "../stores/saveRepository";
import { GameState } from "../types/state";

const createGameState = (
  careerId: string,
  season: number,
  teamName = "Team One",
): GameState =>
  ({
    careerId,
    playTimeSeconds: 125,
    currentDate: `${season}-01-01`,
    modality: "masculine",
    season,
    status: "IDLE",
    userTeamId: "team-1",
    players: {},
    teams: {
      "team-1": {
        id: "team-1",
        name: teamName,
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
    const saves = await listSaves();
    await Promise.all(
      saves
        .filter((save) => save.kind === "manual")
        .map((save) => deleteSave(save.id)),
    );
  });

  afterAll(async () => {
    const saves = await listSaves();
    await Promise.all(
      saves
        .filter((save) => save.kind === "manual")
        .map((save) => deleteSave(save.id)),
    );
    await closeSaveDatabase();
  });

  it("migrates the previous localStorage save into an autosave", async () => {
    const values = new Map([
      [
        "game-save",
        JSON.stringify({
          state: createGameState("legacy-career", 2025),
          version: 3,
        }),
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

      expect((await getSave("autosave-legacy-career"))?.season).toBe(2025);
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

  it("keeps one autosave per career and preserves manual saves", async () => {
    await saveAutosave(createGameState("career-a", 2026));
    await saveManual(createGameState("career-a", 2026), "Before final");
    await saveAutosave(createGameState("career-b", 2027));

    const saves = await listSaves();
    const careerA = saves.filter((save) => save.careerId === "career-a");

    expect(careerA.filter((save) => save.kind === "autosave")).toHaveLength(1);
    expect(careerA.filter((save) => save.kind === "manual")).toHaveLength(1);
    expect(await getCareerCount()).toBeGreaterThanOrEqual(2);
    expect(careerA[0].playTimeSeconds).toBe(125);
    expect(careerA[0].storageSizeBytes).toBeGreaterThan(0);
  });

  it("overwrites only the autosave for the selected career", async () => {
    await saveAutosave(createGameState("career-a", 2026));
    await saveAutosave(createGameState("career-b", 2027));
    await saveAutosave(createGameState("career-a", 2028));

    expect((await getSave("autosave-career-a"))?.season).toBe(2028);
    expect((await getSave("autosave-career-b"))?.season).toBe(2027);
  });

  it("deletes autosaves and removes the career after its last save is deleted", async () => {
    const careerId = "delete-career-final-save";
    await saveAutosave(createGameState(careerId, 2026));
    const manual = await saveManual(
      createGameState(careerId, 2026),
      "Career backup",
    );

    expect(await deleteSave(`autosave-${careerId}`)).toBe(false);
    expect((await listSaves()).some((save) => save.id === manual.id)).toBe(true);

    expect(await deleteSave(manual.id)).toBe(true);
    expect((await listSaves()).some((save) => save.careerId === careerId)).toBe(
      false,
    );
  });

  it("does not recreate a deleted career from a queued autosave", async () => {
    const careerId = "delete-career-pending-autosave";
    await saveAutosave(createGameState(careerId, 2026));

    expect(await deleteSave(`autosave-${careerId}`)).toBe(true);
    await saveAutosave(createGameState(careerId, 2027));

    expect((await listSaves()).some((save) => save.careerId === careerId)).toBe(
      false,
    );
  });

  it("does not overwrite manual saves when an autosave changes", async () => {
    await saveAutosave(createGameState("career-a", 2026));
    const manual = await saveManual(
      createGameState("career-a", 2026),
      "Career backup",
    );
    await saveAutosave(createGameState("career-a", 2027));

    expect((await getSave(manual.id))?.name).toBe("Career backup");
    expect((await getSave(manual.id))?.season).toBe(2026);
  });

  it("updates only the name of a manual save", async () => {
    const manual = await saveManual(
      createGameState("career-a", 2026),
      "Original name",
    );

    await updateManualSaveName(manual.id, "Renamed save");
    const updated = await getSave(manual.id);

    expect(updated?.name).toBe("Renamed save");
    expect(updated?.currentDate).toBe(manual.currentDate);
    expect(updated?.playTimeSeconds).toBe(manual.playTimeSeconds);
    expect(updated?.storageSizeBytes).toBe(manual.storageSizeBytes);
  });

  it("uses the fallback name only when the submitted name is empty", async () => {
    const manual = await saveManual(
      createGameState("career-a", 2026),
      "Original name",
    );

    await updateManualSaveName(manual.id, "   ", "Save manual");
    expect((await getSave(manual.id))?.name).toBe("Save manual");
  });

  it("overwrites a manual save with the current career state", async () => {
    const manual = await saveManual(
      createGameState("career-a", 2026),
      "Original name",
    );
    const overwritten = await overwriteManualSave(
      manual.id,
      createGameState("career-a", 2028),
    );

    expect(overwritten.id).toBe(manual.id);
    expect(overwritten.name).toBe(manual.name);
    expect(overwritten.season).toBe(2028);
    expect(overwritten.playTimeSeconds).toBe(125);
    expect(overwritten.storageSizeBytes).toBeGreaterThan(0);
  });

  it("rejects a new career after the 15-career limit", async () => {
    const saves = await listSaves();
    const existingCareerIds = new Set(saves.map((save) => save.careerId));
    for (let index = existingCareerIds.size; index < MAX_CAREERS; index += 1) {
      await saveAutosave(createGameState(`limit-career-${index}`, 2026));
    }

    await expect(
      saveAutosave(createGameState("overflow-career", 2026)),
    ).rejects.toThrow("limite");
  });
});
