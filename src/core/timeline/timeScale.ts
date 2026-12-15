export const DEFAULT_PX_PER_SECOND = 80;
export const DEFAULT_SCROLL_X = 0;

export function timeToX(
  time: number,
  pxPerSecond: number,
  scrollX: number,
): number {
  return time * pxPerSecond - scrollX;
}

export function xToTime(
  x: number,
  pxPerSecond: number,
  scrollX: number,
): number {
  const time = (x + scrollX) / pxPerSecond;
  return time < 0 ? 0 : time;
}

export function clampTime(time: number, duration: number): number {
  if (duration <= 0) return 0;
  if (time < 0) return 0;
  if (time > duration) return duration;
  return time;
}
