import type { MediaAsset } from "./media";
import type { Clip, Track } from "./timeline";

export const SCHEMA_VERSION = 1 as const;

export interface ProjectDocument {
  schemaVersion: typeof SCHEMA_VERSION;
  name: string;
  createdAt: string;
  updatedAt: string;
  assets: MediaAsset[];
  tracks: Track[];
  clips: Clip[];
}
