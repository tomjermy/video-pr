import type { EvaluatedScene } from "@/types/scene";

export function renderScene(scene: EvaluatedScene): {
  layerCount: number;
  time: number;
} {
  return { layerCount: scene.layers.length, time: scene.time };
}
