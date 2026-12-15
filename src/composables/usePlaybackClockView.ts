import { onMounted, onUnmounted, ref, type Ref } from "vue";
import {
  playbackClock,
  type PlaybackClock,
} from "@/core/playback/PlaybackClock";

export function usePlaybackClockView(clock: PlaybackClock = playbackClock): {
  clock: PlaybackClock;
  frame: Ref<number>;
} {
  const frame = ref(0);
  let rafId = 0;
  let unsubscribe: (() => void) | undefined;

  const bump = () => {
    frame.value += 1;
  };

  const loop = () => {
    if (clock.getState() !== "playing") {
      rafId = 0;
      return;
    }
    bump();
    rafId = requestAnimationFrame(loop);
  };

  const startLoopIfPlaying = () => {
    if (clock.getState() === "playing" && rafId === 0) {
      rafId = requestAnimationFrame(loop);
    }
  };

  onMounted(() => {
    unsubscribe = clock.subscribe(() => {
      bump();
      startLoopIfPlaying();
    });
  });

  onUnmounted(() => {
    unsubscribe?.();
    if (rafId !== 0) {
      cancelAnimationFrame(rafId);
    }
  });

  return { clock, frame };
}
