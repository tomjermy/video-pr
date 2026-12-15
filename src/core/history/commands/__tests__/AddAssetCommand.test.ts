import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import type { Clip, EditorState, MediaAsset, Track } from "@/types";
import { useHistoryStore } from "@/stores/history";
import { useProjectStore } from "@/stores/project";
import { useTimelineStore } from "@/stores/timeline";
import { AddAssetCommand, RemoveAssetCommand } from "../AddAssetCommand";

const track: Track = {
  id: "v1",
  type: "video",
  name: "V1",
  muted: false,
  locked: false,
  visible: true,
};

const asset: MediaAsset = {
  id: "m1",
  name: "intro.mp4",
  path: "/tmp/intro.mp4",
  type: "video",
  duration: 10,
  size: 100,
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

describe("AddAssetCommand", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    useTimelineStore().replaceTracks([track]);
  });

  it("execute → undo → redo restores the asset", () => {
    const history = useHistoryStore();
    const project = useProjectStore();

    history.execute(new AddAssetCommand(asset));
    expect(project.assets).toHaveLength(1);
    expect(project.assets[0]?.id).toBe("m1");
    expect(project.dirty).toBe(true);

    history.undo();
    expect(project.assets).toHaveLength(0);

    history.redo();
    expect(project.assets).toHaveLength(1);
    expect(project.assets[0]?.id).toBe("m1");
  });

  it("does not change clips when adding an asset", () => {
    const history = useHistoryStore();
    const timeline = useTimelineStore();
    const before = timeline.getSnapshot();

    history.execute(new AddAssetCommand(asset));

    expect(timeline.clips).toEqual(before.clips);
    expect(timeline.tracks.map((t) => t.id)).toEqual(
      before.tracks.map((t) => t.id),
    );
  });

  it("treats a second apply with the same id as a no-op", () => {
    const command = new AddAssetCommand(asset);
    const once = command.apply(emptyState());
    const twice = command.apply(once);

    expect(once.assets).toHaveLength(1);
    expect(twice).toBe(once);
  });

  it("refuses undo removal while clips still reference the asset", () => {
    const history = useHistoryStore();
    const project = useProjectStore();
    const timeline = useTimelineStore();

    history.execute(new AddAssetCommand(asset));
    timeline.replaceClips([clip]);

    expect(() => history.undo()).toThrow(/still referenced by clips/);
    expect(project.assets).toHaveLength(1);
    expect(history.canUndo).toBe(true);
  });

  it("RemoveAssetCommand keeps assets unchanged when referenced", () => {
    const state = emptyState({ assets: [asset], clips: [clip] });
    const command = new RemoveAssetCommand(asset);

    expect(() => command.apply(state)).toThrow(/still referenced by clips/);
  });
});
