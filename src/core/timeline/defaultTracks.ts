import type { Track } from "@/types";

export interface DefaultTrackNames {
  video: string;
  audio: string;
}

function createTrackId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function createDefaultTracks(names: DefaultTrackNames): Track[] {
  return [
    {
      id: createTrackId("video"),
      type: "video",
      name: names.video,
      muted: false,
      locked: false,
      visible: true,
    },
    {
      id: createTrackId("audio"),
      type: "audio",
      name: names.audio,
      muted: false,
      locked: false,
      visible: true,
    },
  ];
}
