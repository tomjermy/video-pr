import { describe, expect, it } from "vitest";
import type { Clip, MediaAsset, ProjectDocument, Track } from "@/types";
import { SCHEMA_VERSION, isAssetPathReady } from "@/types";

describe("schema smoke", () => {
  it("constructs a minimal ProjectDocument with schemaVersion 1", () => {
    const asset: MediaAsset = {
      id: "m1",
      name: "clip.mp4",
      path: "",
      type: "video",
      duration: 8,
      size: 1,
    };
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
      trackId: track.id,
      mediaId: asset.id,
      startTime: 0,
      duration: 5,
      trimIn: 0,
      trimOut: 5,
    };

    const document: ProjectDocument = {
      schemaVersion: SCHEMA_VERSION,
      name: "Demo",
      createdAt: "2026-12-14T00:00:00.000Z",
      updatedAt: "2026-12-14T00:00:00.000Z",
      assets: [asset],
      tracks: [track],
      clips: [clip],
    };

    expect(SCHEMA_VERSION).toBe(1);
    expect(document.schemaVersion).toBe(1);
    expect(document.assets).toHaveLength(1);
    expect(document.tracks[0]?.id).toBe(clip.trackId);
    expect(document.clips[0]?.mediaId).toBe(asset.id);
    expect(isAssetPathReady(asset)).toBe(false);
    expect(isAssetPathReady({ ...asset, path: "/tmp/clip.mp4" })).toBe(true);
  });
});
