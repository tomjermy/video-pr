import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { AddClipCommand } from "@/core/history/commands/ClipCommands";
import { evaluateTimelineScene } from "@/core/evaluation/evaluateTimelineScene";
import { renderScene } from "@/core/evaluation/__tests__/fixtures/fakeRenderer";
import fakeRendererSource from "@/core/evaluation/__tests__/fixtures/fakeRenderer.ts?raw";
import { createPlaybackClock } from "@/core/playback/PlaybackClock";
import type { Clip, MediaAsset, Track } from "@/types";
import { useHistoryStore } from "@/stores/history";
import { useProjectStore } from "@/stores/project";
import { useTimelineStore } from "@/stores/timeline";
import { useUiStore } from "@/stores/ui";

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
  name: "clip.mp4",
  path: "/tmp/clip.mp4",
  type: "video",
  duration: 8,
  size: 1,
};

const clip: Clip = {
  id: "c1",
  trackId: "v1",
  mediaId: "m1",
  startTime: 0,
  duration: 5,
  trimIn: 1,
  trimOut: 6,
};

function evaluateCurrent(time: number) {
  const snapshot = useTimelineStore().getSnapshot();
  return evaluateTimelineScene(
    {
      tracks: snapshot.tracks,
      clips: snapshot.clips,
      assets: useProjectStore().assets,
    },
    time,
  );
}

describe("phase1 kernel e2e", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    useProjectStore().reset();
    useTimelineStore().reset();
    useHistoryStore().clear();
    useUiStore().reset();
  });

  it("adds a clip, evaluates, then undo/redo stays consistent with the timeline", () => {
    const project = useProjectStore();
    const timeline = useTimelineStore();
    const history = useHistoryStore();
    const clock = createPlaybackClock(() => 0);

    project.addAsset(asset);
    timeline.replaceTracks([track]);
    history.execute(new AddClipCommand(clip));

    clock.setDuration(5);
    clock.seek(2);

    const afterAdd = evaluateCurrent(clock.getTime());
    expect(afterAdd.layers).toHaveLength(1);
    expect(afterAdd.layers[0]?.sourceTime).toBe(3);
    expect(renderScene(afterAdd).layerCount).toBe(1);
    expect(timeline.clips).toHaveLength(1);

    const again = evaluateCurrent(clock.getTime());
    expect(again).toEqual(afterAdd);

    history.undo();
    const afterUndo = evaluateCurrent(clock.getTime());
    expect(afterUndo.layers).toHaveLength(0);
    expect(timeline.clips).toHaveLength(0);

    history.redo();
    const afterRedo = evaluateCurrent(clock.getTime());
    expect(afterRedo.layers).toHaveLength(1);
    expect(timeline.clips).toHaveLength(1);
    expect(afterRedo.layers[0]?.clipId).toBe("c1");
  });

  it("keeps render-side code dependent only on EvaluatedScene", () => {
    expect(fakeRendererSource).not.toMatch(/timelineStore|projectStore/);
    expect(fakeRendererSource).toMatch(/from ["']@\/types\/scene["']/);
  });
});
