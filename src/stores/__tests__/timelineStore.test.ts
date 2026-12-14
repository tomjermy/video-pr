import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import type { Clip, Track } from "@/types";
import { useTimelineStore } from "../timeline";

const videoTrack: Track = {
  id: "v1",
  type: "video",
  name: "V1",
  muted: false,
  locked: false,
  visible: true,
};

const audioTrack: Track = {
  id: "a1",
  type: "audio",
  name: "A1",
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

describe("timelineStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("writes tracks/clips, updates selection, and resets", () => {
    const store = useTimelineStore();

    store.replaceTracks([videoTrack, audioTrack]);
    store.replaceClips([clip]);
    store.setSelection({ clipIds: ["c1"] });

    expect(store.tracks).toHaveLength(2);
    expect(store.clips).toHaveLength(1);
    expect(store.selection.clipIds).toEqual(["c1"]);

    store.reset();

    expect(store.tracks).toEqual([]);
    expect(store.clips).toEqual([]);
    expect(store.selection).toEqual({ clipIds: [] });
    expect(store.zoom).toBe(1);
    expect(store.scrollX).toBe(0);
  });

  it("getSnapshot returns a structured-cloneable plain object", () => {
    const store = useTimelineStore();
    store.replaceTracks([videoTrack]);
    store.replaceClips([clip]);
    store.setSelection({ clipIds: ["c1"] });

    const snapshot = store.getSnapshot();
    const cloned = structuredClone(snapshot);

    expect(cloned).toEqual(snapshot);
    expect(typeof cloned).toBe("object");
    expect(Object.values(cloned).every((v) => typeof v !== "function")).toBe(
      true,
    );
  });
});
