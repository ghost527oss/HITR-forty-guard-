import { describe, expect, it } from "vitest";
import type { Plan } from "../api";
import {
  appendDraftRevision,
  childDraftRevisions,
  createDraftHistory,
  currentDraftChanges,
  selectDraftRevision,
  undoDraftRevision,
  type DraftChange,
} from "./draftHistory";

const plan = {} as Plan;
const note = (id: string): DraftChange => ({ id, kind: "note", summary: id });

describe("draft history", () => {
  it("starts empty", () => {
    const h = createDraftHistory(plan);
    expect(h.currentRevisionId).toBeNull();
    expect(currentDraftChanges(h)).toEqual([]);
  });

  it("chains revisions and returns changes oldest first", () => {
    let h = createDraftHistory(plan);
    h = appendDraftRevision(h, "one", [note("a")]);
    h = appendDraftRevision(h, "two", [note("b"), note("c")]);
    expect(currentDraftChanges(h).map((c) => c.id)).toEqual(["a", "b", "c"]);
  });

  it("undo moves to the parent and keeps the alternative", () => {
    let h = appendDraftRevision(createDraftHistory(plan), "one", [note("a")]);
    const first = h.currentRevisionId;
    h = appendDraftRevision(h, "two", [note("b")]);
    const second = h.currentRevisionId as string;
    h = undoDraftRevision(h);
    expect(h.currentRevisionId).toBe(first);
    expect(h.revisions[second]).toBeDefined();
    h = undoDraftRevision(h);
    expect(h.currentRevisionId).toBeNull();
    expect(undoDraftRevision(h)).toBe(h);
  });

  it("branches from an earlier revision", () => {
    let h = appendDraftRevision(createDraftHistory(plan), "root", [note("a")]);
    const root = h.currentRevisionId;
    h = appendDraftRevision(h, "left", [note("b")]);
    h = selectDraftRevision(h, root);
    h = appendDraftRevision(h, "right", [note("c")]);
    expect(currentDraftChanges(h).map((c) => c.id)).toEqual(["a", "c"]);
    expect(childDraftRevisions(h, root).map((r) => r.label).sort()).toEqual(["left", "right"]);
  });

  it("ignores selecting an unknown revision", () => {
    const h = createDraftHistory(plan);
    expect(selectDraftRevision(h, "nope")).toBe(h);
  });

  it("stops the chain at a missing parent", () => {
    const h = { basePlan: plan, revisions: {}, currentRevisionId: "ghost" };
    expect(currentDraftChanges(h)).toEqual([]);
    expect(undoDraftRevision(h).currentRevisionId).toBeNull();
  });
});
