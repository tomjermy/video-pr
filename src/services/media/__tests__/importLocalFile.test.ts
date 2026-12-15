import { describe, expect, it } from "vitest";
import {
  IMAGE_DEFAULT_DURATION_SECONDS,
  importLocalFile,
  resolveMediaType,
} from "../importLocalFile";

describe("resolveMediaType", () => {
  it("maps extensions to video / audio / image", () => {
    expect(resolveMediaType("a.mp4")).toBe("video");
    expect(resolveMediaType("a.MOV")).toBe("video");
    expect(resolveMediaType("a.webm")).toBe("video");
    expect(resolveMediaType("a.mkv")).toBe("video");
    expect(resolveMediaType("a.mp3")).toBe("audio");
    expect(resolveMediaType("a.wav")).toBe("audio");
    expect(resolveMediaType("a.aac")).toBe("audio");
    expect(resolveMediaType("a.m4a")).toBe("audio");
    expect(resolveMediaType("a.png")).toBe("image");
    expect(resolveMediaType("a.jpg")).toBe("image");
    expect(resolveMediaType("a.jpeg")).toBe("image");
    expect(resolveMediaType("a.webp")).toBe("image");
    expect(resolveMediaType("a.gif")).toBe("image");
  });

  it("falls back to MIME when extension is unknown", () => {
    expect(resolveMediaType("raw", "video/mp4")).toBe("video");
    expect(resolveMediaType("raw", "audio/mpeg")).toBe("audio");
    expect(resolveMediaType("raw", "image/png")).toBe("image");
  });

  it("returns null for unsupported clues", () => {
    expect(resolveMediaType("notes.txt")).toBeNull();
    expect(resolveMediaType("notes.txt", "text/plain")).toBeNull();
  });
});

describe("importLocalFile", () => {
  it("builds a video asset from a ready descriptor", async () => {
    const result = await importLocalFile({
      name: "clip.mp4",
      size: 1024,
      mimeType: "video/mp4",
      path: "/tmp/clip.mp4",
      duration: 12.5,
      width: 1920,
      height: 1080,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.asset.name).toBe("clip.mp4");
    expect(result.asset.type).toBe("video");
    expect(result.asset.path).toBe("/tmp/clip.mp4");
    expect(result.asset.duration).toBe(12.5);
    expect(result.asset.size).toBe(1024);
    expect(result.asset.width).toBe(1920);
    expect(result.asset.height).toBe(1080);
    expect(result.asset.id.length).toBeGreaterThan(0);
  });

  it("uses a fixed 5s duration for images", async () => {
    const result = await importLocalFile({
      name: "still.png",
      size: 200,
      path: "/tmp/still.png",
      width: 800,
      height: 600,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.asset.type).toBe("image");
    expect(result.asset.duration).toBe(IMAGE_DEFAULT_DURATION_SECONDS);
    expect(result.asset.width).toBe(800);
    expect(result.asset.height).toBe(600);
  });

  it("keeps path empty when the adapter omits it", async () => {
    const result = await importLocalFile({
      name: "voice.mp3",
      size: 50,
      duration: 3,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.asset.path).toBe("");
    expect(result.asset.type).toBe("audio");
  });

  it("rejects unsupported types without writing a draft", async () => {
    const result = await importLocalFile({
      name: "doc.pdf",
      size: 10,
    });

    expect(result).toEqual({ ok: false, error: "unsupportedType" });
  });

  it("rejects non-positive duration from the adapter", async () => {
    const zero = await importLocalFile({
      name: "bad.mp4",
      size: 1,
      duration: 0,
    });
    const negative = await importLocalFile({
      name: "bad.mp4",
      size: 1,
      duration: -2,
    });
    const nan = await importLocalFile({
      name: "bad.mp4",
      size: 1,
      duration: Number.NaN,
    });

    expect(zero).toEqual({ ok: false, error: "invalidDuration" });
    expect(negative).toEqual({ ok: false, error: "invalidDuration" });
    expect(nan).toEqual({ ok: false, error: "invalidDuration" });
  });

  it("fails when A/V duration cannot be probed", async () => {
    const result = await importLocalFile({
      name: "missing.mp4",
      size: 1,
    });

    expect(result).toEqual({ ok: false, error: "durationReadFailed" });
  });

  it("does not mutate timeline concerns (pure draft only)", async () => {
    const result = await importLocalFile({
      name: "a.wav",
      size: 8,
      duration: 1.25,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect("trackId" in result.asset).toBe(false);
    expect(Object.keys(result.asset).sort()).toEqual(
      ["duration", "id", "name", "path", "size", "type"].sort(),
    );
  });
});
