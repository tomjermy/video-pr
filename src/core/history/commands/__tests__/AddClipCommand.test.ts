import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import type { Clip, EditorState, Track } from "@/types";
import { useHistoryStore } from "@/stores/history";
import { useTimelineStore } from "@/stores/timeline";
import { AddClipCommand } from "../ClipCommands";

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

function emptyState(overrides: Partial<EditorState> = {}): EditorState {
  return {
    tracks: [track],
    clips: [],
    selection: { clipIds: [] },
    assets: [],
    ...overrides,
  };
}

describe("AddClipCommand", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    useTimelineStore().replaceTracks([track]);
  });

  it("execute → undo → redo restores the added clip", () => {
    const history = useHistoryStore();
    const timeline = useTimelineStore();

    history.execute(new AddClipCommand(clip));
    expect(timeline.clips).toHaveLength(1);
    expect(timeline.clips[0]?.id).toBe("c1");

    history.undo();
    expect(timeline.clips).toHaveLength(0);

    history.redo();
    expect(timeline.clips).toHaveLength(1);
    expect(timeline.clips[0]?.id).toBe("c1");
  });

  it("treats a second apply with the same id as a no-op", () => {
    const command = new AddClipCommand(clip);
    const once = command.apply(emptyState());
    const twice = command.apply(once);

    expect(once.clips).toHaveLength(1);
    expect(twice).toBe(once);
    expect(twice.clips).toHaveLength(1);
  });

  it("throws when the target track is missing", () => {
    const command = new AddClipCommand(clip);

    expect(() => command.apply(emptyState({ tracks: [] }))).toThrow(
      "Track not found: v1",
    );
  });
});
