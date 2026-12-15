<script setup lang="ts">
import { storeToRefs } from "pinia";
import { t } from "@/i18n";
import { useProjectStore } from "@/stores/project";
import { useUiStore } from "@/stores/ui";

const project = useProjectStore();
const ui = useUiStore();
const { assets } = storeToRefs(project);
const { activePanel } = storeToRefs(ui);

function focusPanel() {
  ui.setActivePanel("media");
}
</script>

<template>
  <section
    class="media-panel"
    data-panel="media"
    :class="{ active: activePanel === 'media' }"
    @pointerdown="focusPanel"
  >
    <header class="media-panel__header">{{ t("editor.media.title") }}</header>
    <p v-if="assets.length === 0" class="media-panel__empty">
      {{ t("editor.media.empty") }}
    </p>
    <ul v-else class="media-panel__list">
      <li v-for="asset in assets" :key="asset.id">{{ asset.name }}</li>
    </ul>
  </section>
</template>

<style scoped>
.media-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: #1b1e24;
  border-right: 1px solid #2a2e36;
}

.media-panel.active::after {
  content: "";
  position: absolute;
  inset: 0;
  border: 1px solid #4c8dff;
  pointer-events: none;
  z-index: 2;
}

.media-panel__header {
  padding: 8px 12px;
  font-size: 12px;
  letter-spacing: 0.04em;
  color: #b8bec9;
}

.media-panel__empty {
  margin: 0;
  padding: 12px;
  font-size: 13px;
  color: #7d8592;
}

.media-panel__list {
  margin: 0;
  padding: 8px 12px;
  list-style: none;
  overflow: auto;
  font-size: 13px;
}
</style>
