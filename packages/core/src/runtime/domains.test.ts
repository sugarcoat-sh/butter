import { describe, expect, it } from "vitest";
import type { NativeTransaction, NativeViewEntry } from "../types";
import { NativeHistoryLedger } from "./history-ledger";
import { PresentationRegistry } from "./presentations";

function entry(key: string): NativeViewEntry {
  return {
    key,
    route: { fullPath: `/${key}` } as NativeViewEntry["route"],
    status: "active",
    mounted: true,
    synthetic: false,
    committed: true,
    lastUsed: 0,
    scrollX: 0,
    scrollY: 0,
  };
}

function transaction(
  overrides: Partial<NativeTransaction> = {},
): NativeTransaction {
  return {
    id: 1,
    kind: "push",
    direction: "forward",
    presentation: "push",
    fromKey: "a",
    toKey: "b",
    progress: 1,
    velocity: 0,
    phase: "committing",
    replace: false,
    ...overrides,
  };
}

describe("runtime domains", () => {
  it("keeps push, replace, and pop semantics inside the history ledger", () => {
    const history = new NativeHistoryLedger();
    const a = entry("a");
    const b = entry("b");
    const c = entry("c");

    history.initialize(a.key);
    history.accept(b, transaction());
    expect(history.keys.value).toEqual(["a", "b"]);
    expect(history.previousKey).toBe("a");

    history.accept(c, transaction({ fromKey: "b", toKey: "c" }));
    history.accept(a, transaction({ kind: "pop", fromKey: "c", toKey: "a" }));
    expect(history.keys.value).toEqual(["a"]);

    history.accept(b, transaction());
    history.accept(a, transaction({ replace: true, fromKey: "b", toKey: "a" }));
    expect(history.keys.value).toEqual(["a"]);
  });

  it("keeps built-in and custom presentations in a dedicated registry", () => {
    const custom = { name: "flip", axis: "x" as const };
    const presentations = new PresentationRegistry([custom]);

    expect(presentations.get("sheet")).toMatchObject({ axis: "y" });
    expect(presentations.get("flip")).toBe(custom);
  });
});
