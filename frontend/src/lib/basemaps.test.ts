import { describe, expect, it } from "vitest";
import { BASEMAP_DARK, BASEMAP_LIGHT, squareBounds, toDegPoly } from "./basemaps";

describe("basemaps", () => {
  it("both styles are version 8 with matching layer ids", () => {
    for (const style of [BASEMAP_DARK, BASEMAP_LIGHT]) {
      expect(style.version).toBe(8);
      expect(style.layers.map((l) => l.id)).toEqual(["studio-base", "studio-labels"]);
    }
  });

  it("toDegPoly returns a closed 5-point ring centred on the point", () => {
    const ring = toDegPoly(34, -118, 100);
    expect(ring).toHaveLength(5);
    expect(ring[0]).toEqual(ring[4]);
    const lngs = ring.map((p) => p[0]);
    const lats = ring.map((p) => p[1]);
    expect((Math.min(...lngs) + Math.max(...lngs)) / 2).toBeCloseTo(-118, 6);
    expect((Math.min(...lats) + Math.max(...lats)) / 2).toBeCloseTo(34, 6);
  });

  it("toDegPoly clamps longitude stretch near the poles", () => {
    const ring = toDegPoly(89.9, 0, 1000);
    expect(Number.isFinite(ring[1][0])).toBe(true);
    expect(ring[1][0]).toBeLessThan(0.1);
  });

  it("squareBounds spans the requested degrees", () => {
    expect(squareBounds(10, 20, 0.5)).toEqual([
      [19.75, 9.75],
      [20.25, 10.25],
    ]);
  });
});
