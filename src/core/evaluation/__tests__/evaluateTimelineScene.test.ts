import { describe, expect, it } from "vitest";
import type { Clip, MediaAsset, Track } from "@/types";
import { evaluateTimelineScene } from "../evaluateTimelineScene";

function makeTrack(overrides: Partial<Track> = {}): Track {
  return {
    id: "v1",
    type: "video",
    name: "V1",
    muted: false,
    locked: false,
    visible: true,
    ...overrides,
  };
}

function makeClip(overrides: Partial<Clip> = {}): Clip {
  return {
    id: "c1",
    trackId: "v1",
    mediaId: "m1",
    startTime: 10,
    duration: 3,
    trimIn: 5,
    trimOut: 8,
    ...overrides,
  };
}

function makeAsset(overrides: Partial<MediaAsset> = {}): MediaAsset {
  return {
    id: "m1",
    name: "clip.mp4",
    path: "/tmp/clip.mp4",
    type: "video",
    duration: 20,
    size: 1,
    ...overrides,
  };
}

function snapshotInput(input: {
  tracks: Track[];
  clips: Clip[];
  assets: MediaAsset[];
}) {
  return structuredClone(input);
}

describe("evaluateTimelineScene", () => {
  it("returns no layers and duration 0 for an empty timeline", () => {
    const scene = evaluateTimelineScene(
      { tracks: [makeTrack()], clips: [], assets: [] },
      0,
    );

    expect(scene.layers).toEqual([]);
    expect(scene.duration).toBe(0);
    expect(scene.time).toBe(0);
  });

  it("emits one layer with sourceTime = trimIn + (T - startTime) when T is in range", () => {
    const clip = makeClip();
    const scene = evaluateTimelineScene(
      { tracks: [makeTrack()], clips: [clip], assets: [makeAsset()] },
      12,
    );

    expect(scene.layers).toHaveLength(1);
    expect(scene.layers[0]).toMatchObject({
      layerId: "c1",
      clipId: "c1",
      mediaId: "m1",
      sourcePath: "/tmp/clip.mp4",
      sourceTime: 7,
      opacity: 1,
    });
    expect(scene.time).toBe(12);
    expect(scene.duration).toBe(13);
  });

  it("includes the start instant", () => {
    const scene = evaluateTimelineScene(
      { tracks: [makeTrack()], clips: [makeClip()], assets: [makeAsset()] },
      10,
    );

    expect(scene.layers).toHaveLength(1);
    expect(scene.layers[0]?.sourceTime).toBe(5);
  });

  it("excludes the end instant", () => {
    const scene = evaluateTimelineScene(
      { tracks: [makeTrack()], clips: [makeClip()], assets: [makeAsset()] },
      13,
    );

    expect(scene.layers).toEqual([]);
    expect(scene.duration).toBe(13);
  });

  it("returns no layers outside the clip range while keeping timeline duration", () => {
    const scene = evaluateTimelineScene(
      { tracks: [makeTrack()], clips: [makeClip()], assets: [makeAsset()] },
      9.9,
    );

    expect(scene.layers).toEqual([]);
    expect(scene.duration).toBe(13);
    expect(scene.time).toBe(9.9);
  });

  it("keeps overlapping layers and stable z-order across repeated evaluation", () => {
    const tracks = [
      makeTrack({ id: "v0", name: "V0" }),
      makeTrack({ id: "v1", name: "V1" }),
    ];
    const clips = [
      makeClip({
        id: "later-on-v0",
        trackId: "v0",
        startTime: 0,
        duration: 4,
        trimIn: 0,
        trimOut: 4,
      }),
      makeClip({
        id: "first-on-v0",
        trackId: "v0",
        startTime: 0,
        duration: 4,
        trimIn: 0,
        trimOut: 4,
      }),
      makeClip({
        id: "on-v1",
        trackId: "v1",
        startTime: 0,
        duration: 4,
        trimIn: 0,
        trimOut: 4,
      }),
    ];
    const input = { tracks, clips, assets: [makeAsset()] };

    const first = evaluateTimelineScene(input, 1);
    const second = evaluateTimelineScene(input, 1);

    expect(first.layers).toHaveLength(3);
    expect(first.layers.map((layer) => layer.clipId)).toEqual([
      "later-on-v0",
      "first-on-v0",
      "on-v1",
    ]);
    expect(first.layers.map((layer) => layer.zIndex)).toEqual([0, 1, 1000]);
    expect(second).toEqual(first);
    expect(JSON.stringify(second)).toBe(JSON.stringify(first));
  });

  it("returns identical results for the same input called twice", () => {
    const input = {
      tracks: [makeTrack()],
      clips: [makeClip()],
      assets: [makeAsset()],
    };

    const a = evaluateTimelineScene(input, 12.5);
    const b = evaluateTimelineScene(input, 12.5);

    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.layers).not.toBe(b.layers);
  });

  it("still emits a layer with empty sourcePath when the asset is missing", () => {
    const scene = evaluateTimelineScene(
      { tracks: [makeTrack()], clips: [makeClip()], assets: [] },
      12,
    );

    expect(scene.layers).toHaveLength(1);
    expect(scene.layers[0]?.sourcePath).toBe("");
    expect(scene.layers[0]?.mediaId).toBe("m1");
  });

  it("still emits a layer with empty sourcePath when the asset path is empty", () => {
    const scene = evaluateTimelineScene(
      {
        tracks: [makeTrack()],
        clips: [makeClip()],
        assets: [makeAsset({ path: "" })],
      },
      12,
    );

    expect(scene.layers).toHaveLength(1);
    expect(scene.layers[0]?.sourcePath).toBe("");
  });

  it("omits clips on invisible tracks", () => {
    const scene = evaluateTimelineScene(
      {
        tracks: [makeTrack({ visible: false })],
        clips: [makeClip()],
        assets: [makeAsset()],
      },
      12,
    );

    expect(scene.layers).toEqual([]);
    expect(scene.duration).toBe(13);
  });

  it("clamps sourceTime back into the trim range without dropping the layer", () => {
    const clip = makeClip({ trimIn: 5, trimOut: 6, duration: 3 });
    const scene = evaluateTimelineScene(
      { tracks: [makeTrack()], clips: [clip], assets: [makeAsset()] },
      12.5,
    );

    const expectedUpper = Math.max(5, 6 - Number.EPSILON);
    expect(scene.layers).toHaveLength(1);
    expect(scene.layers[0]?.sourceTime).toBeGreaterThanOrEqual(5);
    expect(scene.layers[0]?.sourceTime).toBeLessThanOrEqual(expectedUpper);
    expect(scene.layers[0]?.sourceTime).toBe(expectedUpper);
  });

  it("does not mutate tracks, clips, or assets", () => {
    const input = {
      tracks: [makeTrack()],
      clips: [makeClip()],
      assets: [makeAsset()],
    };
    const before = snapshotInput(input);

    evaluateTimelineScene(input, 12);

    expect(input).toEqual(before);
  });

  it("uses max(startTime + duration) as duration, independent of playhead", () => {
    const clips = [
      makeClip({
        id: "a",
        startTime: 0,
        duration: 4,
        trimIn: 0,
        trimOut: 4,
      }),
      makeClip({
        id: "b",
        startTime: 10,
        duration: 3,
        trimIn: 0,
        trimOut: 3,
      }),
    ];

    const scene = evaluateTimelineScene(
      { tracks: [makeTrack()], clips, assets: [makeAsset()] },
      1,
    );

    expect(scene.duration).toBe(13);
    expect(scene.layers).toHaveLength(1);
    expect(scene.layers[0]?.clipId).toBe("a");
  });

  it("skips clips with non-positive duration and clips whose track is missing", () => {
    const scene = evaluateTimelineScene(
      {
        tracks: [makeTrack()],
        clips: [
          makeClip({ id: "zero", duration: 0, startTime: 0 }),
          makeClip({ id: "neg", duration: -1, startTime: 0 }),
          makeClip({ id: "orphan", trackId: "missing", startTime: 0 }),
        ],
        assets: [makeAsset()],
      },
      0,
    );

    expect(scene.layers).toEqual([]);
  });

  it("treats non-finite time as 0 and clamps negative time to 0", () => {
    const input = {
      tracks: [makeTrack()],
      clips: [
        makeClip({
          startTime: 0,
          duration: 3,
          trimIn: 1,
          trimOut: 4,
        }),
      ],
      assets: [makeAsset()],
    };

    const nanScene = evaluateTimelineScene(input, Number.NaN);
    expect(nanScene.time).toBe(0);
    expect(nanScene.layers).toHaveLength(1);
    expect(nanScene.layers[0]?.sourceTime).toBe(1);

    const negativeScene = evaluateTimelineScene(input, -4);
    expect(negativeScene.time).toBe(0);
    expect(negativeScene.layers).toHaveLength(1);
  });

  it("keeps times beyond duration and typically yields no layers", () => {
    const scene = evaluateTimelineScene(
      { tracks: [makeTrack()], clips: [makeClip()], assets: [makeAsset()] },
      99,
    );

    expect(scene.time).toBe(99);
    expect(scene.layers).toEqual([]);
    expect(scene.duration).toBe(13);
  });

  it("emits audio layers and ignores muted/locked flags", () => {
    const scene = evaluateTimelineScene(
      {
        tracks: [
          makeTrack({
            id: "a1",
            type: "audio",
            name: "A1",
            muted: true,
            locked: true,
          }),
        ],
        clips: [makeClip({ trackId: "a1" })],
        assets: [makeAsset({ type: "audio" })],
      },
      12,
    );

    expect(scene.layers).toHaveLength(1);
    expect(scene.layers[0]?.sourcePath).toBe("/tmp/clip.mp4");
  });

  it("sorts equal zIndex layers by clipId", () => {
    const tracks = [makeTrack({ id: "v0" }), makeTrack({ id: "v1" })];
    const clips = [
      makeClip({
        id: "b-clip",
        trackId: "v0",
        startTime: 0,
        duration: 2,
        trimIn: 0,
        trimOut: 2,
      }),
      makeClip({
        id: "a-clip",
        trackId: "v0",
        startTime: 0,
        duration: 2,
        trimIn: 0,
        trimOut: 2,
      }),
    ];

    const scene = evaluateTimelineScene(
      { tracks, clips, assets: [makeAsset()] },
      0.5,
    );

    expect(scene.layers.map((layer) => layer.zIndex)).toEqual([0, 1]);
    expect(scene.layers.map((layer) => layer.clipId)).toEqual([
      "b-clip",
      "a-clip",
    ]);
  });

  it("clamps sourceTime to at least trimIn when trimOut is not greater than trimIn", () => {
    const clip = makeClip({ trimIn: 5, trimOut: 5 });
    const scene = evaluateTimelineScene(
      { tracks: [makeTrack()], clips: [clip], assets: [makeAsset()] },
      12,
    );

    expect(scene.layers).toHaveLength(1);
    expect(scene.layers[0]?.sourceTime).toBe(5);
  });

  it("never returns a negative sourceTime", () => {
    const clip = makeClip({
      startTime: 0,
      duration: 3,
      trimIn: -2,
      trimOut: 2,
    });
    const scene = evaluateTimelineScene(
      { tracks: [makeTrack()], clips: [clip], assets: [makeAsset()] },
      0,
    );

    expect(scene.layers[0]?.sourceTime).toBe(0);
  });
});
