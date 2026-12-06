import { describe, expect, it } from "vitest";
import { dropletSvg, treesSvg } from "./mapIcons";

describe("mapIcons", () => {
  it("renders sized, stroked svg markup", () => {
    const svg = dropletSvg("#123456", 20);
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain('width="20"');
    expect(svg).toContain('stroke="#123456"');
    expect(svg.match(/<path /g)).toHaveLength(1);
  });

  it("trees icon has several paths and sensible defaults", () => {
    const svg = treesSvg();
    expect(svg.match(/<path /g)!.length).toBeGreaterThan(1);
    expect(svg).toContain('width="14"');
  });
});
