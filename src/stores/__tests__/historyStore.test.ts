import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { AddClipCommand } from "@/core/history/commands/ClipCommands";
import type { Command } from "@/core/history/Command";
import type { Clip, TimelineState, Track } from "@/types";
import { useHistoryStore } from "../history";
import { useProjectStore } from "../project";
import { useTimelineStore } from "../timeline";

const track: Track = {
  id: "v1",
  type: "video",
  name: "V1",
  muted: false,
  locked: false,
  visible: true,
};

const clip: Clip = {
  id: "c1",
  trackId: "v1",
  mediaId: "m1",
  startTime: 0,
  duration: 5,
  trimIn: 0,
  trimOut: 5,
};

function makeNonUndoableSelection(clipIds: string[]): Command {
  return {
    id: "set-selection",
    label: "Set selection",
    undoable: false,
    apply(state: TimelineState): TimelineState {
      return { ...state, selection: { clipIds: [...clipIds] } };
    },
    invert(): Command {
      return makeNonUndoableSelection([]);
    },
  };
}

describe("historyStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    useTimelineStore().replaceTracks([track]);
  });

  it("execute AddClip → undo → redo", () => {
    const history = useHistoryStore();
    const timeline = useTimelineStore();
    const project = useProjectStore();

    history.execute(new AddClipCommand(clip));
    expect(timeline.clips).toHaveLength(1);
    expect(history.canUndo).toBe(true);
    expect(history.canRedo).toBe(false);
    expect(project.dirty).toBe(true);

    history.undo();
    expect(timeline.clips).toHaveLength(0);
    expect(history.canUndo).toBe(false);
    expect(history.canRedo).toBe(true);

    history.redo();
    expect(timeline.clips).toHaveLength(1);
    expect(timeline.clips[0]?.id).toBe("c1");
    expect(history.canUndo).toBe(true);
    expect(history.canRedo).toBe(false);
  });

  it("does not push undoable:false commands onto the stack", () => {
    const history = useHistoryStore();
    const timeline = useTimelineStore();

    history.execute(makeNonUndoableSelection(["c1"]));

    expect(timeline.selection.clipIds).toEqual(["c1"]);
    expect(history.canUndo).toBe(false);
    expect(history.undoStack).toHaveLength(0);
  });

  it("new execute clears redo", () => {
    const history = useHistoryStore();
    const clip2: Clip = { ...clip, id: "c2", startTime: 5 };

    history.execute(new AddClipCommand(clip));
    history.undo();
    expect(history.canRedo).toBe(true);

    history.execute(new AddClipCommand(clip2));
    expect(history.canRedo).toBe(false);
    expect(useTimelineStore().clips.map((c) => c.id)).toEqual(["c2"]);
  });

  it("clear empties stacks (close-project contract)", () => {
    const history = useHistoryStore();
    history.execute(new AddClipCommand(clip));
    history.clear();

    expect(history.undoStack).toEqual([]);
    expect(history.redoStack).toEqual([]);
    expect(history.canUndo).toBe(false);
  });

  it("selection via timeline does not dirty undo stack", () => {
    const history = useHistoryStore();
    const timeline = useTimelineStore();

    timeline.setSelection({ clipIds: ["c1"] });

    expect(history.undoStack).toHaveLength(0);
    expect(timeline.selection.clipIds).toEqual(["c1"]);
  });
});
