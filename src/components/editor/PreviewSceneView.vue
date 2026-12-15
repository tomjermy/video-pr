<script setup lang="ts">
import { computed } from "vue";
import { t } from "@/i18n";
import type { EvaluatedScene } from "@/types/scene";

const props = defineProps<{
  scene: EvaluatedScene;
}>();

const isEmpty = computed(() => props.scene.layers.length === 0);
</script>

<template>
  <div class="preview-scene" data-testid="preview-scene">
    <div class="preview-scene__meta">
      <span data-testid="preview-time">{{ scene.time }}</span>
      <span data-testid="preview-duration">{{ scene.duration }}</span>
      <span data-testid="preview-layer-count">{{ scene.layers.length }}</span>
    </div>

    <div
      v-if="isEmpty"
      class="preview-scene__empty"
      data-testid="preview-empty"
    >
      <p>{{ t("editor.preview.emptyScene") }}</p>
      <p class="preview-scene__hint">{{ t("editor.preview.zeroLayers") }}</p>
    </div>

    <ul v-else class="preview-scene__layers" data-testid="preview-layers">
      <li
        v-for="layer in scene.layers"
        :key="layer.layerId"
        class="preview-scene__layer"
        :class="{ 'is-not-ready': layer.sourcePath === '' }"
        data-testid="preview-layer"
        :data-layer-id="layer.layerId"
        :data-z-index="layer.zIndex"
      >
        <template v-if="layer.sourcePath === ''">
          <p data-testid="preview-layer-not-ready">
            {{ t("editor.preview.notReady") }}
          </p>
        </template>
        <template v-else>
          <p data-testid="preview-layer-path">{{ layer.sourcePath }}</p>
          <p data-testid="preview-layer-source-time">
            {{ layer.sourceTime }}
          </p>
        </template>
        <p class="preview-scene__z" data-testid="preview-layer-z">
          z={{ layer.zIndex }}
        </p>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.preview-scene {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  color: #c5cad3;
  font-size: 12px;
}

.preview-scene__meta {
  display: flex;
  gap: 12px;
  padding: 8px 10px;
  border-bottom: 1px solid #262a31;
  color: #8b929e;
}

.preview-scene__empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: #7d8592;
}

.preview-scene__empty p,
.preview-scene__layer p {
  margin: 0;
}

.preview-scene__hint {
  font-size: 11px;
  opacity: 0.8;
}

.preview-scene__layers {
  flex: 1;
  margin: 0;
  padding: 8px;
  list-style: none;
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.preview-scene__layer {
  padding: 10px 12px;
  border: 1px solid #2a2e36;
  background: #16181c;
}

.preview-scene__layer.is-not-ready {
  background: #000;
  border-color: #1a1a1a;
  color: #9aa0a8;
}

.preview-scene__z {
  margin-top: 6px;
  color: #7d8592;
  font-size: 11px;
}
</style>
