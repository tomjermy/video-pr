<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { usePlaybackClockView } from "@/composables/usePlaybackClockView";
import { t } from "@/i18n";
import { useHistoryStore } from "@/stores/history";
import { useTimelineStore } from "@/stores/timeline";

const history = useHistoryStore();
const timeline = useTimelineStore();
const { canUndo, canRedo } = storeToRefs(history);
const { clips } = storeToRefs(timeline);
const { clock, frame } = usePlaybackClockView();

const isPlaying = computed(() => {
  void frame.value;
  return clock.getState() === "playing";
});

function syncDuration() {
  const duration = clips.value.reduce(
    (max, clip) => Math.max(max, clip.startTime + clip.duration),
    0,
  );
  clock.setDuration(duration);
}

function togglePlayback() {
  syncDuration();
  if (clock.getState() === "playing") {
    clock.pause();
    return;
  }
  clock.play();
}
</script>

<template>
  <div class="transport-bar" data-panel="transport">
    <button type="button" @click="togglePlayback">
      {{ isPlaying ? t("editor.transport.pause") : t("editor.transport.play") }}
    </button>
    <button type="button" :disabled="!canUndo" @click="history.undo()">
      {{ t("editor.transport.undo") }}
    </button>
    <button type="button" :disabled="!canRedo" @click="history.redo()">
      {{ t("editor.transport.redo") }}
    </button>
  </div>
</template>

<style scoped>
.transport-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: #22262d;
  border-bottom: 1px solid #2a2e36;
}

.transport-bar button {
  border: 1px solid #3a404b;
  background: #2c313a;
  color: #e8eaed;
  border-radius: 4px;
  padding: 4px 10px;
  font-size: 12px;
  cursor: pointer;
}

.transport-bar button:disabled {
  opacity: 0.45;
  cursor: default;
}
</style>
