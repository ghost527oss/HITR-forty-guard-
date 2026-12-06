import { beforeEach, describe, expect, it, vi } from "vitest";
import { PALETTE_KEY, THEME_KEY, applyStoredTheme, applyTheme, readStoredPalette, readStoredTheme } from "./theme";

function installDom() {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  });
  const classes = new Set<string>();
  const attrs = new Map<string, string>();
  vi.stubGlobal("document", {
    documentElement: {
      classList: {
        toggle: (c: string, on: boolean) => (on ? classes.add(c) : classes.delete(c)),
      },
      setAttribute: (k: string, v: string) => attrs.set(k, v),
    },
  });
  return { store, classes, attrs };
}

describe("theme", () => {
  let dom: ReturnType<typeof installDom>;
  beforeEach(() => {
    vi.unstubAllGlobals();
    dom = installDom();
  });

  it("defaults to light and soft-classic", () => {
    expect(readStoredTheme()).toBe("light");
    expect(readStoredPalette()).toBe("soft-classic");
  });

  it("ignores unknown palettes", () => {
    dom.store.set(PALETTE_KEY, "neon");
    expect(readStoredPalette()).toBe("soft-classic");
  });

  it("applyTheme updates the DOM and storage", () => {
    applyTheme("dark", "ocean-cool");
    expect(dom.classes.has("dark")).toBe(true);
    expect(dom.attrs.get("data-palette")).toBe("ocean-cool");
    expect(dom.store.get(THEME_KEY)).toBe("dark");
    expect(dom.store.get(PALETTE_KEY)).toBe("ocean-cool");
  });

  it("applyStoredTheme restores a saved choice", () => {
    dom.store.set(THEME_KEY, "dark");
    dom.store.set(PALETTE_KEY, "warm-amber");
    applyStoredTheme();
    expect(dom.classes.has("dark")).toBe(true);
    expect(dom.attrs.get("data-palette")).toBe("warm-amber");
  });
});
