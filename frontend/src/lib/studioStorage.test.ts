import { beforeEach, describe, expect, it, vi } from "vitest";
import { compareStudioPair, loadStudioPair, saveStudioSlot } from "./studioCompare";

const base = {
  locationName: "Fresno",
  lat: 36.7,
  lng: -119.8,
  placements: [],
  summary: { maxDropC: 1, affectedCells: 4, maxBeforeF: 100, maxAfterF: 98 },
};

describe("studio A/B storage", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    });
  });

  it("starts empty", () => {
    expect(loadStudioPair()).toEqual({ A: null, B: null });
  });

  it("saves slots independently and persists them", () => {
    saveStudioSlot("A", base);
    const pair = saveStudioSlot("B", { ...base, summary: { ...base.summary, maxDropC: 3 } });
    expect(pair.A?.label).toBe("A");
    expect(pair.B?.summary.maxDropC).toBe(3);
    expect(loadStudioPair().A?.locationName).toBe("Fresno");
  });

  it("recovers from corrupt storage", () => {
    localStorage.setItem("hitr.studio-ab", "{not json");
    expect(loadStudioPair()).toEqual({ A: null, B: null });
  });

  it("compares two saved designs", () => {
    const a = saveStudioSlot("A", base).A!;
    const b = saveStudioSlot("B", { ...base, summary: { ...base.summary, maxDropC: 3, affectedCells: 10 } }).B!;
    expect(compareStudioPair(a, b)).toEqual({ dropDeltaC: 2, cellsDelta: 6, countA: 0, countB: 0 });
  });
});
