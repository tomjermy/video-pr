import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { AddClipCommand } from "@/core/history/commands/ClipCommands";
import { createPlaybackClock } from "@/core/playback/PlaybackClock";
import type { Clip, MediaAsset, Track } from "@/types";
import { useHistoryStore } from "@/stores/history";
import { useProjectStore } from "@/stores/project";
import { useTimelineStore } from "@/stores/timeline";
import { evaluateTimelineScene } from "../evaluateTimelineScene";
import { renderScene } from "./fixtures/fakeRenderer";
import fakeRendererSource from "./fixtures/fakeRenderer.ts?raw";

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
  trimIn: 0,
  trimOut: 5,
};

describe("fake renderer boundary", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("renders evaluated layers after adding a clip through history", () => {
    const timeline = useTimelineStore();
    const project = useProjectStore();
    const history = useHistoryStore();
    const clock = createPlaybackClock(() => 0);

    timeline.replaceTracks([track]);
    project.addAsset(asset);
    history.execute(new AddClipCommand(clip));

    const snapshot = timeline.getSnapshot();
    const scene = evaluateTimelineScene(
      {
        tracks: snapshot.tracks,
        clips: snapshot.clips,
        assets: project.assets,
      },
      clock.getTime(),
    );
    const rendered = renderScene(scene);

    expect(scene.layers).toHaveLength(1);
    expect(rendered.layerCount).toBe(1);
    expect(rendered.time).toBe(clock.getTime());
  });

  it("keeps the fake renderer free of store imports", () => {
    expect(fakeRendererSource).not.toMatch(/timelineStore/);
    expect(fakeRendererSource).not.toMatch(/projectStore/);
    expect(fakeRendererSource).not.toMatch(/from\s+["'][^"']*stores/);
    expect(fakeRendererSource).toMatch(/EvaluatedScene/);
  });
});
