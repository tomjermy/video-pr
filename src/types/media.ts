export type MediaType = "video" | "audio" | "image";

export interface MediaAsset {
  id: string;
  name: string;
  path: string;
  type: MediaType;
  duration: number;
  width?: number;
  height?: number;
  size: number;
}

export function isAssetPathReady(asset: MediaAsset): boolean {
  return asset.path.length > 0;
}
