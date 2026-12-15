import { computed, watch, type ComputedRef } from "vue";
import { storeToRefs } from "pinia";
import { evaluateTimelineScene } from "@/core/evaluation/evaluateTimelineScene";
import {
  playbackClock,
  type PlaybackClock,
} from "@/core/playback/PlaybackClock";
import { useProjectStore } from "@/stores/project";
import { useTimelineStore } from "@/stores/timeline";
import type { EvaluatedScene } from "@/types/scene";
import { usePlaybackClockView } from "./usePlaybackClockView";

/**
 * 预览取景：采用 Clock 当前时间 + 时间线/工程快照求出 EvaluatedScene
 * 展示组件只应消费返回的 scene
 */
export function usePreviewScene(clock: PlaybackClock = playbackClock): {
  scene: ComputedRef<EvaluatedScene>;
} {
  const timeline = useTimelineStore();
  const project = useProjectStore();
  const { tracks, clips } = storeToRefs(timeline);
  const { assets } = storeToRefs(project);
  const { frame } = usePlaybackClockView(clock);

  const scene = computed((): EvaluatedScene => {
    void frame.value;
    void tracks.value;
    void clips.value;
    void assets.value;

    const snapshot = timeline.getSnapshot();
    return evaluateTimelineScene(
      {
        tracks: snapshot.tracks,
        clips: snapshot.clips,
        assets: assets.value,
      },
      clock.getTime(),
    );
  });

  let lastSyncedDuration: number | undefined;
  watch(
    clips,
    (nextClips) => {
      const duration = nextClips.reduce(
        (max, clip) => Math.max(max, clip.startTime + clip.duration),
        0,
      );
      if (duration === lastSyncedDuration) return;
      lastSyncedDuration = duration;
      clock.setDuration(duration);
    },
    { immediate: true, flush: "sync", deep: true },
  );

  return { scene };
}
