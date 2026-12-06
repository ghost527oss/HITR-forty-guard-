import { afterEach, describe, expect, it, vi } from "vitest";
import {
  RealHeatUnavailable,
  askAssistant,
  getFortyGuardStatus,
  getHeatGrid,
  getHeatJob,
  getHeatPoint,
  getKnowledgeStats,
  getPlan,
  getWeatherNow,
  submitHeatArea,
  trainModel,
} from "./api";

function mockFetch(status: number, body: unknown = {}) {
  const fn = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("get helpers", () => {
  it("builds the right URLs", async () => {
    const f = mockFetch(200, { ok: 1 });
    await getHeatPoint(34.5, -118.25);
    await getHeatGrid(34, -118, 0.1, 5);
    await getPlan(34, -118, 2);
    await getKnowledgeStats();
    await getFortyGuardStatus();
    expect(f.mock.calls.map((c) => c[0])).toEqual([
      "/api/heat/point?lat=34.5&lng=-118.25",
      "/api/heat/grid?lat=34&lng=-118&span_deg=0.1&steps=5",
      "/api/planner/plan?lat=34&lng=-118&change_level=2",
      "/api/ai/status",
      "/api/fortyguard/selfcheck",
    ]);
  });

  it("throws with method, path and status on HTTP errors", async () => {
    mockFetch(500);
    await expect(getHeatPoint(1, 2)).rejects.toThrow("GET /api/heat/point?lat=1&lng=2 -> 500");
  });

  it("encodes the activity id when polling a job", async () => {
    const f = mockFetch(200, { status: "ready" });
    await getHeatJob("a b/c");
    expect(f.mock.calls[0][0]).toBe("/api/heat/job/a%20b%2Fc");
  });
});

describe("submitHeatArea", () => {
  const bounds = { west: -118.3, south: 34, east: -118.2, north: 34.1 };

  it("sends the bounding box and granularity", async () => {
    const f = mockFetch(202, { status: "processing", count: 0, points: [] });
    await submitHeatArea(bounds, 60);
    const url = String(f.mock.calls[0][0]);
    expect(url).toContain("/api/heat/area?");
    expect(url).toContain("west=-118.3");
    expect(url).toContain("granularity=60");
  });

  it("maps 503 to RealHeatUnavailable so callers can use the mock", async () => {
    mockFetch(503);
    await expect(submitHeatArea(bounds)).rejects.toBeInstanceOf(RealHeatUnavailable);
  });

  it("surfaces other failures", async () => {
    mockFetch(429);
    await expect(submitHeatArea(bounds)).rejects.toThrow("-> 429");
  });
});

describe("askAssistant", () => {
  it("POSTs the question as JSON", async () => {
    const f = mockFetch(200, { answer: "drink water" });
    const reply = await askAssistant("heat stroke?");
    expect(reply).toEqual({ answer: "drink water" });
    const init = f.mock.calls[0][1] as RequestInit;
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ question: "heat stroke?" });
  });

  it("throws on non-2xx", async () => {
    mockFetch(422);
    await expect(askAssistant("x")).rejects.toThrow("POST /api/ai/ask -> 422");
  });
});

describe("trainModel", () => {
  it("POSTs and returns the parsed body", async () => {
    const f = mockFetch(200, { iterations: 1 });
    expect(await trainModel()).toEqual({ iterations: 1 });
    expect((f.mock.calls[0][1] as RequestInit).method).toBe("POST");
  });
});

describe("getWeatherNow", () => {
  it("maps Open-Meteo fields and fills defaults", async () => {
    mockFetch(200, {
      current: { temperature_2m: 31, wind_speed_10m: 4, wind_direction_10m: 270, relative_humidity_2m: 20 },
      daily: { time: ["d1", "d2"], temperature_2m_max: [35, 36], temperature_2m_min: [20] },
    });
    const w = await getWeatherNow(34, -118);
    expect(w).toMatchObject({ temp_c: 31, wind_ms: 4, wind_dir: 270, rh: 20 });
    expect(w.days).toEqual([
      { t_max_c: 35, t_min_c: 20 },
      { t_max_c: 36, t_min_c: 0 },
    ]);
  });

  it("uses safe defaults for an empty response", async () => {
    mockFetch(200, {});
    expect(await getWeatherNow(0, 0)).toEqual({ temp_c: 0, wind_ms: 0, wind_dir: 0, rh: 40, days: [] });
  });

  it("throws when the weather service fails", async () => {
    mockFetch(503);
    await expect(getWeatherNow(0, 0)).rejects.toThrow("open-meteo 503");
  });
});

describe("RealHeatUnavailable", () => {
  it("is an Error with a stable name", () => {
    const e = new RealHeatUnavailable();
    expect(e).toBeInstanceOf(Error);
    expect(e.name).toBe("RealHeatUnavailable");
  });
});
