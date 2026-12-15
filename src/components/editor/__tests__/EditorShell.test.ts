import { nextTick } from "vue";
import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";
import { playbackClock } from "@/core/playback/PlaybackClock";
import { DEFAULT_PX_PER_SECOND, timeToX } from "@/core/timeline/timeScale";
import { useProjectStore } from "@/stores/project";
import { useTimelineStore } from "@/stores/timeline";
import { useUiStore } from "@/stores/ui";
import type { Clip, MediaAsset } from "@/types";
import EditorShell from "../EditorShell.vue";

function mountShell() {
  const pinia = createPinia();
  setActivePinia(pinia);
  return mount(EditorShell, {
    attachTo: document.body,
    global: { plugins: [pinia] },
  });
}

describe("EditorShell layout", () => {
  beforeEach(() => {
    playbackClock.stop();
    playbackClock.setDuration(0);
  });

  it("renders media, preview, and timeline together", () => {
    const wrapper = mountShell();

    expect(wrapper.find("[data-panel='media']").exists()).toBe(true);
    expect(wrapper.find("[data-panel='preview']").exists()).toBe(true);
    expect(wrapper.find("[data-panel='timeline']").exists()).toBe(true);
    expect(useUiStore().activePanel).toBe("media");

    wrapper.unmount();
  });

  it("seeds default video and audio tracks for an empty project", () => {
    const wrapper = mountShell();
    const timeline = useTimelineStore();

    expect(timeline.tracks).toHaveLength(2);
    expect(timeline.tracks.map((track) => track.type)).toEqual([
      "video",
      "audio",
    ]);
    expect(timeline.tracks.every((track) => track.muted === false)).toBe(true);
    expect(timeline.tracks.every((track) => track.locked === false)).toBe(true);
    expect(timeline.tracks.every((track) => track.visible === true)).toBe(true);
    expect(wrapper.findAll("[data-testid='timeline-track']")).toHaveLength(2);

    wrapper.unmount();
  });

  it("draws a clip block from timeline seconds", async () => {
    const wrapper = mountShell();
    const timeline = useTimelineStore();
    const project = useProjectStore();
    const videoTrackId = timeline.tracks[0]!.id;
    const asset: MediaAsset = {
      id: "m1",
      name: "intro.mp4",
      path: "/tmp/intro.mp4",
      type: "video",
      duration: 4,
      size: 1,
    };
    const clip: Clip = {
      id: "c1",
      trackId: videoTrackId,
      mediaId: "m1",
      startTime: 1,
      duration: 2,
      trimIn: 0,
      trimOut: 2,
    };

    project.addAsset(asset);
    timeline.replaceClips([clip]);
    await nextTick();

    const block = wrapper.find("[data-clip-id='c1']");
    expect(block.exists()).toBe(true);
    expect(block.attributes("data-testid")).toBe("timeline-clip");
    expect(block.text()).toContain("intro.mp4");
    expect((block.element as HTMLElement).style.left).toBe(
      `${timeToX(1, DEFAULT_PX_PER_SECOND, 0)}px`,
    );
    expect((block.element as HTMLElement).style.width).toBe(
      `${2 * DEFAULT_PX_PER_SECOND}px`,
    );

    wrapper.unmount();
  });

  it("places the playhead from the clock after seek(2)", async () => {
    const wrapper = mountShell();
    const timeline = useTimelineStore();
    const videoTrackId = timeline.tracks[0]!.id;

    timeline.replaceClips([
      {
        id: "c-play",
        trackId: videoTrackId,
        mediaId: "missing-media",
        startTime: 0,
        duration: 8,
        trimIn: 0,
        trimOut: 8,
      },
    ]);
    playbackClock.setDuration(8);
    playbackClock.seek(2);
    await nextTick();

    const playhead = wrapper.find("[data-testid='timeline-playhead']");
    const left = Number.parseFloat(
      (playhead.element as HTMLElement).style.left,
    );
    const expected = 88 + timeToX(2, DEFAULT_PX_PER_SECOND, 0);
    expect(Math.abs(left - expected)).toBeLessThanOrEqual(1);
    expect(wrapper.find("[data-clip-id='c-play']").text()).toContain(
      "missing-media",
    );

    wrapper.unmount();
  });
});
