import type { MediaAsset } from "./media";

export type TrackType = "video" | "audio";

export interface Track {
  id: string;
  type: TrackType;
  name: string;
  muted: boolean;
  locked: boolean;
  visible: boolean;
}

export interface Clip {
  id: string;
  trackId: string;
  mediaId: string;
  startTime: number;
  duration: number;
  trimIn: number;
  trimOut: number;
}

export interface TimelineSelection {
  clipIds: string[];
}

/** 编排纯数据快照，供求值器与 Command 使用 */
export interface TimelineState {
  tracks: Track[];
  clips: Clip[];
  selection: TimelineSelection;
}

/** 可撤销编辑的完整快照：时间线 + 工程素材库 */
export interface EditorState extends TimelineState {
  assets: MediaAsset[];
}
