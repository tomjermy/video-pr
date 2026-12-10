export interface EvaluatedLayer {
  layerId: string;
  clipId: string;
  mediaId: string;
  sourcePath: string;
  zIndex: number;
  sourceTime: number;
  opacity: number;
}

export interface EvaluatedScene {
  time: number;
  duration: number;
  layers: readonly EvaluatedLayer[];
}
