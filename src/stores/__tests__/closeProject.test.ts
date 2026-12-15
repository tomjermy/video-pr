import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { AddClipCommand } from "@/core/history/commands/ClipCommands";
import { createPlaybackClock } from "@/core/playback/PlaybackClock";
import type { Clip, MediaAsset, Track } from "@/types";
import { useHistoryStore } from "../history";
import { useProjectStore } from "../project";
import { useTimelineStore } from "../timeline";
import { useUiStore } from "../ui";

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
  name: "a.mp4",
  path: "/tmp/a.mp4",
  type: "video",
  duration: 5,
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

describe("close project contract", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("resets all buckets so the next project starts clean", () => {
    const project = useProjectStore();
    const timeline = useTimelineStore();
    const history = useHistoryStore();
    const ui = useUiStore();
    const clock = createPlaybackClock(() => 1000);

    project.addAsset(asset);
    timeline.replaceTracks([track]);
    history.execute(new AddClipCommand(clip));
    timeline.setSelection({ clipIds: ["c1"] });
    ui.setActivePanel("timeline");
    clock.setDuration(10);
    clock.seek(3);

    project.reset();
    timeline.reset();
    history.clear();
    ui.reset();
    clock.stop();

    expect(project.assets).toEqual([]);
    expect(project.dirty).toBe(false);
    expect(timeline.clips).toEqual([]);
    expect(timeline.tracks).toEqual([]);
    expect(history.canUndo).toBe(false);
    expect(ui.activePanel).toBe("media");
    expect(clock.getTime()).toBe(0);

    timeline.replaceTracks([track]);
    history.execute(new AddClipCommand({ ...clip, id: "c-new" }));
    expect(timeline.clips.map((c) => c.id)).toEqual(["c-new"]);
    expect(history.undoStack).toHaveLength(1);
  });
});
