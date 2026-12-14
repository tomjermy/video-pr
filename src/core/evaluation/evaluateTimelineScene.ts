import type { Clip, MediaAsset, Track } from "@/types";
import type { EvaluatedLayer, EvaluatedScene } from "@/types/scene";

const SAME_TRACK_Z_STRIDE = 1000;
const DEFAULT_OPACITY = 1;

export function evaluateTimelineScene(
  input: { tracks: Track[]; clips: Clip[]; assets: MediaAsset[] },
  time: number,
): EvaluatedScene {
  const safeTime = Number.isFinite(time) ? Math.max(0, time) : 0;
  const duration = computeTimelineDuration(input.clips);
  const assetById = new Map(input.assets.map((asset) => [asset.id, asset]));
  const trackIndexById = new Map(
    input.tracks.map((track, index) => [track.id, index]),
  );
  const trackById = new Map(input.tracks.map((track) => [track.id, track]));

  const active = input.clips.filter((clip) =>
    isClipActiveAt(clip, safeTime, trackById),
  );

  const layers: EvaluatedLayer[] = active.map((clip) => {
    const trackIndex = trackIndexById.get(clip.trackId) ?? 0;
    const sameTrackOrder = active
      .filter((other) => other.trackId === clip.trackId)
      .findIndex((other) => other.id === clip.id);
    const asset = assetById.get(clip.mediaId);

    return {
      layerId: clip.id,
      clipId: clip.id,
      mediaId: clip.mediaId,
      sourcePath: asset?.path ?? "",
      zIndex: trackIndex * SAME_TRACK_Z_STRIDE + Math.max(0, sameTrackOrder),
      sourceTime: resolveSourceTime(clip, safeTime),
      opacity: DEFAULT_OPACITY,
    };
  });

  layers.sort(
    (a, b) => a.zIndex - b.zIndex || a.clipId.localeCompare(b.clipId),
  );

  return {
    time: safeTime,
    duration,
    layers,
  };
}

function computeTimelineDuration(clips: Clip[]): number {
  if (clips.length === 0) return 0;
  return clips.reduce(
    (max, clip) => Math.max(max, clip.startTime + clip.duration),
    0,
  );
}

function isClipActiveAt(
  clip: Clip,
  time: number,
  trackById: Map<string, Track>,
): boolean {
  if (clip.duration <= 0) return false;
  const track = trackById.get(clip.trackId);
  if (!track || track.visible === false) return false;
  return clip.startTime <= time && time < clip.startTime + clip.duration;
}

function resolveSourceTime(clip: Clip, time: number): number {
  const raw = clip.trimIn + (time - clip.startTime);
  const upper =
    clip.trimOut > clip.trimIn
      ? Math.max(clip.trimIn, clip.trimOut - Number.EPSILON)
      : clip.trimIn;
  return Math.max(0, Math.min(Math.max(raw, clip.trimIn), upper));
}
