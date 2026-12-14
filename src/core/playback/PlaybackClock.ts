export type PlaybackState = "stopped" | "playing" | "paused";

export type NowFn = () => number;

export interface PlaybackClock {
  getTime(): number;
  getState(): PlaybackState;
  play(): void;
  pause(): void;
  stop(): void;
  seek(t: number): void;
  setDuration(d: number): void;
  subscribe(listener: () => void): () => void;
}

/**
 * 会话权威播放头。全应用只应有这一套时钟——禁止再建第二套
 */
export function createPlaybackClock(
  now: NowFn = () => performance.now(),
): PlaybackClock {
  let time = 0;
  let duration = 0;
  let state: PlaybackState = "stopped";
  let playStartedAt = 0;
  let timeAtPlayStart = 0;
  const listeners = new Set<() => void>();

  const notify = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  const clamp = (t: number): number => {
    if (!Number.isFinite(t)) return 0;
    if (t < 0) return 0;
    if (t > duration) return duration;
    return t;
  };

  const syncPlayingTime = () => {
    if (state !== "playing") return;
    const elapsedSec = (now() - playStartedAt) / 1000;
    time = clamp(timeAtPlayStart + elapsedSec);
    if (time >= duration && duration > 0) {
      time = duration;
      state = "paused";
    }
  };

  return {
    getTime() {
      syncPlayingTime();
      return time;
    },

    getState() {
      syncPlayingTime();
      return state;
    },

    play() {
      syncPlayingTime();
      if (state === "playing") return;
      if (duration > 0 && time >= duration) {
        time = 0;
      }
      state = "playing";
      playStartedAt = now();
      timeAtPlayStart = time;
      notify();
    },

    pause() {
      syncPlayingTime();
      if (state !== "playing") return;
      state = "paused";
      notify();
    },

    stop() {
      state = "stopped";
      time = 0;
      timeAtPlayStart = 0;
      notify();
    },

    seek(t: number) {
      syncPlayingTime();
      time = clamp(t);
      if (state === "playing") {
        playStartedAt = now();
        timeAtPlayStart = time;
      }
      notify();
    },

    setDuration(d: number) {
      duration = Math.max(0, d);
      time = clamp(time);
      if (state === "playing") {
        playStartedAt = now();
        timeAtPlayStart = time;
      }
      notify();
    },

    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** 全应用单例播放头 */
export const playbackClock: PlaybackClock = createPlaybackClock();
