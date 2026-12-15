<script setup lang="ts">
import { storeToRefs } from "pinia";
import { usePreviewScene } from "@/composables/usePreviewScene";
import { t } from "@/i18n";
import { useUiStore } from "@/stores/ui";
import PreviewSceneView from "./PreviewSceneView.vue";

const ui = useUiStore();
const { activePanel } = storeToRefs(ui);
const { scene } = usePreviewScene();

function focusPanel() {
  ui.setActivePanel("preview");
}
</script>

<template>
  <section
    class="preview-panel"
    data-panel="preview"
    :class="{ active: activePanel === 'preview' }"
    @pointerdown="focusPanel"
  >
    <header class="preview-panel__header">
      {{ t("editor.preview.title") }}
    </header>
    <div class="preview-panel__stage">
      <PreviewSceneView :scene="scene" />
    </div>
  </section>
</template>

<style scoped>
.preview-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: #121418;
}

.preview-panel.active::after {
  content: "";
  position: absolute;
  inset: 0;
  border: 1px solid #4c8dff;
  pointer-events: none;
  z-index: 2;
}

.preview-panel__header {
  padding: 8px 12px;
  font-size: 12px;
  letter-spacing: 0.04em;
  color: #b8bec9;
}

.preview-panel__stage {
  flex: 1;
  display: flex;
  min-height: 0;
  margin: 8px 12px 12px;
  background: #0b0c0f;
  color: #7d8592;
  font-size: 13px;
  overflow: hidden;
}
</style>
