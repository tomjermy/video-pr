import { describe, expect, it } from "vitest";
import { createDefaultTracks } from "../defaultTracks";

describe("createDefaultTracks", () => {
  it("returns unlocked visible video and audio tracks", () => {
    const tracks = createDefaultTracks({ video: "V", audio: "A" });
    expect(tracks).toHaveLength(2);
    expect(tracks[0]).toMatchObject({
      type: "video",
      name: "V",
      muted: false,
      locked: false,
      visible: true,
    });
    expect(tracks[1]).toMatchObject({
      type: "audio",
      name: "A",
      muted: false,
      locked: false,
      visible: true,
    });
    expect(tracks[0]?.id).not.toBe(tracks[1]?.id);
  });
});
