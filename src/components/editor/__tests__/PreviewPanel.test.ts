import { nextTick } from "vue";
import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";
import { AddClipCommand } from "@/core/history/commands/ClipCommands";
import { playbackClock } from "@/core/playback/PlaybackClock";
import { useHistoryStore } from "@/stores/history";
import { useProjectStore } from "@/stores/project";
import { useTimelineStore } from "@/stores/timeline";
import type { Clip, MediaAsset, Track } from "@/types";
import PreviewPanel from "../PreviewPanel.vue";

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
  duration: 10,
  size: 1,
};

const clip: Clip = {
  id: "c1",
  trackId: "v1",
  mediaId: "m1",
  startTime: 10,
  duration: 3,
  trimIn: 5,
  trimOut: 8,
};

function mountPanel() {
  const pinia = createPinia();
  setActivePinia(pinia);
  return mount(PreviewPanel, {
    attachTo: document.body,
    global: { plugins: [pinia] },
  });
}

describe("PreviewPanel framing", () => {
  beforeEach(() => {
    playbackClock.stop();
    playbackClock.setDuration(0);
  });

  it("shows zero layers on an empty timeline", async () => {
    const wrapper = mountPanel();
    await nextTick();

    expect(wrapper.find("[data-testid='preview-empty']").exists()).toBe(true);
    expect(wrapper.find("[data-testid='preview-layer-count']").text()).toBe(
      "0",
    );
    expect(wrapper.find("[data-testid='preview-time']").text()).toBe("0");

    wrapper.unmount();
  });

  it("shows one layer when T falls inside a clip", async () => {
    const wrapper = mountPanel();
    const timeline = useTimelineStore();
    const project = useProjectStore();

    project.addAsset(asset);
    timeline.replaceTracks([track]);
    timeline.replaceClips([clip]);
    playbackClock.seek(12);
    await nextTick();

    expect(wrapper.find("[data-testid='preview-empty']").exists()).toBe(false);
    expect(wrapper.findAll("[data-testid='preview-layer']")).toHaveLength(1);
    expect(wrapper.find("[data-testid='preview-time']").text()).toBe("12");
    expect(
      wrapper.find("[data-testid='preview-layer-source-time']").text(),
    ).toBe("7");
    expect(wrapper.find("[data-testid='preview-layer-path']").text()).toBe(
      "/tmp/clip.mp4",
    );
    expect(playbackClock.getTime()).toBe(12);

    wrapper.unmount();
  });

  it("shows zero layers when T is outside the clip but still shows time", async () => {
    const wrapper = mountPanel();
    const timeline = useTimelineStore();
    const project = useProjectStore();

    project.addAsset(asset);
    timeline.replaceTracks([track]);
    timeline.replaceClips([clip]);
    playbackClock.seek(13);
    await nextTick();

    expect(wrapper.find("[data-testid='preview-empty']").exists()).toBe(true);
    expect(wrapper.find("[data-testid='preview-layer-count']").text()).toBe(
      "0",
    );
    expect(wrapper.find("[data-testid='preview-time']").text()).toBe("13");

    wrapper.unmount();
  });

  it("keeps not-ready layer when sourcePath is empty", async () => {
    const wrapper = mountPanel();
    const timeline = useTimelineStore();

    timeline.replaceTracks([track]);
    timeline.replaceClips([
      {
        ...clip,
        mediaId: "missing",
        startTime: 0,
        duration: 4,
        trimIn: 0,
        trimOut: 4,
      },
    ]);
    playbackClock.seek(1);
    await nextTick();

    expect(wrapper.find("[data-testid='preview-layer']").exists()).toBe(true);
    expect(
      wrapper.find("[data-testid='preview-layer-not-ready']").exists(),
    ).toBe(true);
    expect(wrapper.find("[data-panel='preview']").exists()).toBe(true);

    wrapper.unmount();
  });

  it("updates scene.time when the playhead seeks", async () => {
    const wrapper = mountPanel();
    const timeline = useTimelineStore();
    const project = useProjectStore();

    project.addAsset(asset);
    timeline.replaceTracks([track]);
    timeline.replaceClips([clip]);

    playbackClock.seek(10);
    await nextTick();
    expect(wrapper.find("[data-testid='preview-time']").text()).toBe("10");

    playbackClock.seek(12);
    await nextTick();
    expect(wrapper.find("[data-testid='preview-time']").text()).toBe("12");
    expect(playbackClock.getTime()).toBe(12);

    wrapper.unmount();
  });

  it("re-frames after undo removes a clip", async () => {
    const wrapper = mountPanel();
    const timeline = useTimelineStore();
    const project = useProjectStore();
    const history = useHistoryStore();

    project.addAsset(asset);
    timeline.replaceTracks([track]);
    history.execute(new AddClipCommand(clip));
    playbackClock.seek(12);
    await nextTick();

    expect(wrapper.findAll("[data-testid='preview-layer']")).toHaveLength(1);

    history.undo();
    await nextTick();

    expect(wrapper.find("[data-testid='preview-empty']").exists()).toBe(true);
    expect(wrapper.find("[data-testid='preview-layer-count']").text()).toBe(
      "0",
    );

    wrapper.unmount();
  });

  it("syncs clock duration from arrangement length", async () => {
    const wrapper = mountPanel();
    const timeline = useTimelineStore();
    const project = useProjectStore();

    project.addAsset(asset);
    timeline.replaceTracks([track]);
    timeline.replaceClips([clip]);
    await nextTick();

    expect(playbackClock.getTime()).toBeLessThanOrEqual(13);

    playbackClock.seek(20);
    await nextTick();
    expect(playbackClock.getTime()).toBe(13);

    wrapper.unmount();
  });
});
