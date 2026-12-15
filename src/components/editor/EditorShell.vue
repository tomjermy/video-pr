<script setup lang="ts">
import { storeToRefs } from "pinia";
import { createDefaultTracks } from "@/core/timeline/defaultTracks";
import { usePlaybackClockView } from "@/composables/usePlaybackClockView";
import { t } from "@/i18n";
import { useHistoryStore } from "@/stores/history";
import { useProjectStore } from "@/stores/project";
import { useTimelineStore } from "@/stores/timeline";
import { useUiStore } from "@/stores/ui";
import MediaLibraryPanel from "./MediaLibraryPanel.vue";
import PreviewPanel from "./PreviewPanel.vue";
import TimelinePanel from "./TimelinePanel.vue";
import TransportBar from "./TransportBar.vue";

const project = useProjectStore();
const timeline = useTimelineStore();
const history = useHistoryStore();
const ui = useUiStore();

const { assets } = storeToRefs(project);
const { tracks } = storeToRefs(timeline);
const { canUndo } = storeToRefs(history);
const { activePanel } = storeToRefs(ui);

usePlaybackClockView();

if (tracks.value.length === 0) {
  timeline.replaceTracks(
    createDefaultTracks({
      video: t("editor.track.video"),
      audio: t("editor.track.audio"),
    }),
  );
}
</script>

<template>
  <div
    class="editor-shell"
    data-testid="editor-shell"
    :data-active-panel="activePanel"
    :data-asset-count="assets.length"
    :data-can-undo="canUndo"
    :data-track-count="tracks.length"
  >
    <TransportBar />
    <MediaLibraryPanel />
    <PreviewPanel />
    <TimelinePanel />
  </div>
</template>

<style scoped>
.editor-shell {
  display: grid;
  grid-template-columns: 260px 1fr;
  grid-template-rows: auto 1fr 240px;
  width: 100%;
  height: 100%;
  background: #14161a;
  color: #e8eaed;
}

.editor-shell > :first-child {
  grid-column: 1 / -1;
}

.editor-shell > :last-child {
  grid-column: 1 / -1;
}
</style>
