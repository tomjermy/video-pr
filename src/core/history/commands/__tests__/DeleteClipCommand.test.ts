import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import type { Clip, EditorState, Track } from "@/types";
import { useHistoryStore } from "@/stores/history";
import { useTimelineStore } from "@/stores/timeline";
import { AddClipCommand, DeleteClipCommand } from "../ClipCommands";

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

function stateWithClip(): EditorState {
  return {
    tracks: [track],
    clips: [clip],
    selection: { clipIds: [clip.id] },
    assets: [],
  };
}

describe("DeleteClipCommand", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    useTimelineStore().replaceTracks([track]);
  });

  it("execute delete → undo → redo", () => {
    const history = useHistoryStore();
    const timeline = useTimelineStore();

    history.execute(new AddClipCommand(clip));
    history.execute(new DeleteClipCommand(clip.id, clip));

    expect(timeline.clips).toHaveLength(0);
    expect(timeline.selection.clipIds).toEqual([]);

    history.undo();
    expect(timeline.clips).toHaveLength(1);
    expect(timeline.clips[0]?.id).toBe("c1");

    history.redo();
    expect(timeline.clips).toHaveLength(0);
  });

  it("restores a clip deleted by id after apply records it", () => {
    const command = new DeleteClipCommand(clip.id);
    const deleted = command.apply(stateWithClip());

    expect(deleted.clips).toEqual([]);

    const restored = command.invert().apply(deleted);
    expect(restored.clips).toHaveLength(1);
    expect(restored.clips[0]).toEqual(clip);
  });

  it("no-ops when the clip id does not exist", () => {
    const state = stateWithClip();
    const next = new DeleteClipCommand("missing").apply(state);

    expect(next).toBe(state);
    expect(next.clips).toHaveLength(1);
  });
});
