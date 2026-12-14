import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import type { Command } from "@/core/history/Command";
import type { TimelineState } from "@/types";
import { useHistoryStore } from "@/stores/history";
import { useTimelineStore } from "@/stores/timeline";

function setSelectionCommand(clipIds: string[]): Command {
  return {
    id: `set-selection:${clipIds.join(",")}`,
    label: "Set selection",
    undoable: true,
    apply(state: TimelineState): TimelineState {
      return { ...state, selection: { clipIds: [...clipIds] } };
    },
    invert(): Command {
      return setSelectionCommand([]);
    },
  };
}

describe("history journal", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("undoes, redoes, and clears redo after a new execute", () => {
    const history = useHistoryStore();
    const timeline = useTimelineStore();

    history.execute(setSelectionCommand(["a"]));
    expect(timeline.selection.clipIds).toEqual(["a"]);
    expect(history.canUndo).toBe(true);

    history.execute(setSelectionCommand(["b"]));
    expect(timeline.selection.clipIds).toEqual(["b"]);

    history.undo();
    expect(timeline.selection.clipIds).toEqual([]);
    expect(history.canRedo).toBe(true);

    history.redo();
    expect(timeline.selection.clipIds).toEqual(["b"]);
    expect(history.canRedo).toBe(false);

    history.undo();
    expect(history.canRedo).toBe(true);

    history.execute(setSelectionCommand(["c"]));
    expect(timeline.selection.clipIds).toEqual(["c"]);
    expect(history.canRedo).toBe(false);
  });
});
