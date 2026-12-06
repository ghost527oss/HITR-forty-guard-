import { afterEach, describe, expect, it, vi } from "vitest";
import { loadHeatGrid } from "./heatGrid";

const cell = { lat: 1, lng: 2, temp_f: 90, temp_c: 32, risk: "high", color: "#f00", source: "mock" };

function respond(body: unknown) {
  const fn = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => body });
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("loadHeatGrid", () => {
  it("prefers cells and requests a 24-step grid", async () => {
    const f = respond({ provider: "mock", count: 1, cells: [cell] });
    expect(await loadHeatGrid(10, 20, 0.1)).toEqual([cell]);
    expect(String(f.mock.calls[0][0])).toContain("span_deg=0.1&steps=24");
  });

  it("falls back to points, then to an empty list", async () => {
    respond({ provider: "real", count: 1, points: [cell] });
    expect(await loadHeatGrid(10, 20)).toEqual([cell]);
    respond({ provider: "mock", count: 0 });
    expect(await loadHeatGrid(10, 20)).toEqual([]);
  });
});
