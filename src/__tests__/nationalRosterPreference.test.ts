import {
  getNationalRosterPreference,
  setNationalRosterPreference,
} from "../stores/nationalRosterPreference";

describe("national roster preference", () => {
  const originalDocument = Object.getOwnPropertyDescriptor(
    globalThis,
    "document",
  );
  const fakeDocument = { cookie: "" };

  beforeEach(() => {
    fakeDocument.cookie = "";
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: fakeDocument,
    });
  });

  afterAll(() => {
    if (originalDocument) {
      Object.defineProperty(globalThis, "document", originalDocument);
    } else {
      Reflect.deleteProperty(globalThis, "document");
    }
  });

  it("persists the selected roster mode outside individual game saves", () => {
    expect(getNationalRosterPreference()).toBeNull();

    setNationalRosterPreference("manual");
    expect(getNationalRosterPreference()).toBe("manual");

    setNationalRosterPreference("automatic");
    expect(getNationalRosterPreference()).toBe("automatic");
  });
});
