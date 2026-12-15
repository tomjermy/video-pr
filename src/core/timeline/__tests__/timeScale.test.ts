import { describe, expect, it } from "vitest";
import {
  clampTime,
  DEFAULT_PX_PER_SECOND,
  timeToX,
  xToTime,
} from "../timeScale";

describe("timeScale", () => {
  it("maps time to x and back when scrollX is 0", () => {
    const time = 2.5;
    const x = timeToX(time, DEFAULT_PX_PER_SECOND, 0);
    expect(x).toBe(200);
    expect(xToTime(x, DEFAULT_PX_PER_SECOND, 0)).toBeCloseTo(time);
  });

  it("maps time to x and back when scrollX is not 0", () => {
    const time = 4;
    const scrollX = 40;
    const x = timeToX(time, DEFAULT_PX_PER_SECOND, scrollX);
    expect(x).toBe(280);
    expect(xToTime(x, DEFAULT_PX_PER_SECOND, scrollX)).toBeCloseTo(time);
  });

  it("clamps negative x to time 0", () => {
    expect(xToTime(-12, DEFAULT_PX_PER_SECOND, 0)).toBe(0);
    expect(xToTime(-80, DEFAULT_PX_PER_SECOND, 20)).toBe(0);
  });

  it("clamps time into the legal range", () => {
    expect(clampTime(-1, 10)).toBe(0);
    expect(clampTime(12, 10)).toBe(10);
    expect(clampTime(3, 10)).toBe(3);
    expect(clampTime(5, 0)).toBe(0);
  });
});
