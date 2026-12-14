import { describe, expect, it } from "vitest";
import { createPlaybackClock } from "../PlaybackClock";

describe("PlaybackClock", () => {
  it("play advances time with injected now, pause freezes, seek jumps, stop resets to 0", () => {
    let nowMs = 0;
    const clock = createPlaybackClock(() => nowMs);
    clock.setDuration(10);

    clock.play();
    nowMs = 2500;
    expect(clock.getTime()).toBeCloseTo(2.5);
    expect(clock.getState()).toBe("playing");

    clock.pause();
    nowMs = 5000;
    expect(clock.getTime()).toBeCloseTo(2.5);
    expect(clock.getState()).toBe("paused");

    clock.seek(7);
    expect(clock.getTime()).toBe(7);

    clock.stop();
    expect(clock.getTime()).toBe(0);
    expect(clock.getState()).toBe("stopped");
  });

  it("clamps seek to [0, duration]", () => {
    const clock = createPlaybackClock(() => 0);
    clock.setDuration(5);

    clock.seek(-1);
    expect(clock.getTime()).toBe(0);

    clock.seek(99);
    expect(clock.getTime()).toBe(5);
  });

  it("supports subscribe / unsubscribe", () => {
    const clock = createPlaybackClock(() => 0);
    let count = 0;
    const unsub = clock.subscribe(() => {
      count += 1;
    });

    clock.seek(1);
    clock.play();
    expect(count).toBe(2);

    unsub();
    clock.pause();
    expect(count).toBe(2);
  });
});
