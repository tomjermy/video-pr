<script setup lang="ts">
import { ref } from "vue";
import { storeToRefs } from "pinia";
import { useMediaImport } from "@/composables/useMediaImport";
import { t } from "@/i18n";
import { isAssetPathReady, type MediaAsset, type MediaType } from "@/types";
import { useProjectStore } from "@/stores/project";
import { useUiStore } from "@/stores/ui";

const NLE_MEDIA_ID_MIME = "application/x-nle-media-id";

const project = useProjectStore();
const ui = useUiStore();
const { assets } = storeToRefs(project);
const { activePanel } = storeToRefs(ui);

const { importError, clearImportError, importFromFile } = useMediaImport();

/** 媒体库侧焦点 */
const focusedMediaId = ref<string | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);

function focusPanel() {
  ui.setActivePanel("media");
}

const TYPE_LABEL_KEYS: Record<
  MediaType,
  | "editor.media.type.video"
  | "editor.media.type.audio"
  | "editor.media.type.image"
> = {
  video: "editor.media.type.video",
  audio: "editor.media.type.audio",
  image: "editor.media.type.image",
};

function typeLabel(type: MediaType): string {
  return t(TYPE_LABEL_KEYS[type]);
}

function formatDuration(seconds: number): string {
  return `${seconds.toFixed(1)}s`;
}

function selectAsset(asset: MediaAsset) {
  focusedMediaId.value = asset.id;
  clearImportError();
}

function openFilePicker() {
  clearImportError();
  fileInputRef.value?.click();
}

async function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  // 清空 value，允许再次选择同一文件
  input.value = "";
  if (!file) return;

  await importFromFile(file);
}

function onDragStart(event: DragEvent, asset: MediaAsset) {
  focusedMediaId.value = asset.id;
  if (!event.dataTransfer) return;
  event.dataTransfer.setData(NLE_MEDIA_ID_MIME, asset.id);
  event.dataTransfer.setData("text/plain", asset.id);
  event.dataTransfer.effectAllowed = "copy";
}
</script>

<template>
  <section
    class="media-panel"
    data-panel="media"
    :class="{ active: activePanel === 'media' }"
    @pointerdown="focusPanel"
  >
    <header class="media-panel__header">
      <span>{{ t("editor.media.title") }}</span>
      <button
        type="button"
        class="media-panel__import"
        data-testid="media-import"
        @click="openFilePicker"
      >
        {{ t("editor.media.import") }}
      </button>
      <input
        ref="fileInputRef"
        type="file"
        class="media-panel__file"
        accept="video/*,audio/*,image/*,.mp4,.mov,.webm,.mkv,.mp3,.wav,.aac,.m4a,.png,.jpg,.jpeg,.webp,.gif"
        @change="onFileChange"
      />
    </header>

    <p v-if="importError" class="media-panel__error" role="alert">
      {{ importError }}
    </p>

    <p v-if="assets.length === 0" class="media-panel__empty">
      {{ t("editor.media.empty") }}
    </p>
    <ul v-else class="media-panel__list">
      <li
        v-for="asset in assets"
        :key="asset.id"
        class="media-panel__item"
        data-testid="media-item"
        :data-media-id="asset.id"
        :class="{ focused: focusedMediaId === asset.id }"
        draggable="true"
        @click="selectAsset(asset)"
        @dragstart="onDragStart($event, asset)"
      >
        <span class="media-panel__name">{{ asset.name }}</span>
        <span class="media-panel__meta">
          {{ typeLabel(asset.type) }} · {{ formatDuration(asset.duration) }}
        </span>
        <span v-if="!isAssetPathReady(asset)" class="media-panel__badge">
          {{ t("editor.media.notReady") }}
        </span>
      </li>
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
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  font-size: 12px;
  letter-spacing: 0.04em;
  color: #b8bec9;
}

.media-panel__import {
  border: 1px solid #3a404c;
  background: #252a33;
  color: #d7dce5;
  border-radius: 4px;
  padding: 2px 8px;
  font-size: 12px;
  cursor: pointer;
}

.media-panel__import:hover {
  border-color: #4c8dff;
}

.media-panel__file {
  display: none;
}

.media-panel__error {
  margin: 0;
  padding: 0 12px 8px;
  font-size: 12px;
  color: #f07178;
}

.media-panel__empty {
  margin: 0;
  padding: 12px;
  font-size: 13px;
  color: #7d8592;
}

.media-panel__list {
  margin: 0;
  padding: 4px 8px 12px;
  list-style: none;
  overflow: auto;
  font-size: 13px;
}

.media-panel__item {
  display: grid;
  grid-template-columns: 1fr auto;
  grid-template-rows: auto auto;
  gap: 2px 8px;
  padding: 8px;
  border-radius: 4px;
  cursor: grab;
  color: #d7dce5;
}

.media-panel__item.focused {
  background: #2a3140;
}

.media-panel__item:hover {
  background: #242933;
}

.media-panel__name {
  grid-column: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.media-panel__meta {
  grid-column: 1;
  font-size: 11px;
  color: #7d8592;
}

.media-panel__badge {
  grid-column: 2;
  grid-row: 1 / span 2;
  align-self: center;
  font-size: 11px;
  color: #e6c07b;
}
</style>
