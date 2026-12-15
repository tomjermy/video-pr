<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { usePlaybackClockView } from "@/composables/usePlaybackClockView";
import { DEFAULT_PX_PER_SECOND, timeToX } from "@/core/timeline/timeScale";
import { t } from "@/i18n";
import { useProjectStore } from "@/stores/project";
import { useTimelineStore } from "@/stores/timeline";
import { useUiStore } from "@/stores/ui";
import type { Clip } from "@/types";
import TimelineClipBlock from "./TimelineClipBlock.vue";

const TRACK_HEADER_WIDTH = 88;
const MIN_TIMELINE_SECONDS = 12;

const timeline = useTimelineStore();
const project = useProjectStore();
const ui = useUiStore();
const { tracks, clips, selection, scrollX } = storeToRefs(timeline);
const { activePanel } = storeToRefs(ui);
const { clock, frame } = usePlaybackClockView();

const pxPerSecond = DEFAULT_PX_PER_SECOND;

const contentDuration = computed(() => {
  const clipEnd = clips.value.reduce(
    (max, clip) => Math.max(max, clip.startTime + clip.duration),
    0,
  );
  return Math.max(MIN_TIMELINE_SECONDS, clipEnd);
});

const laneWidth = computed(
  () => contentDuration.value * pxPerSecond + TRACK_HEADER_WIDTH,
);

const playheadX = computed(() => {
  void frame.value;
  return timeToX(clock.getTime(), pxPerSecond, scrollX.value);
});

function clipsForTrack(trackId: string): Clip[] {
  return clips.value.filter((clip) => clip.trackId === trackId);
}

function clipLabel(clip: Clip): string {
  return project.getAsset(clip.mediaId)?.name ?? clip.mediaId;
}

function clipLeft(clip: Clip): number {
  return timeToX(clip.startTime, pxPerSecond, scrollX.value);
}

function clipWidth(clip: Clip): number {
  return clip.duration * pxPerSecond;
}

function isSelected(clipId: string): boolean {
  return selection.value.clipIds.includes(clipId);
}

function focusPanel() {
  ui.setActivePanel("timeline");
}
</script>

<template>
  <section
    class="timeline-panel"
    data-panel="timeline"
    :class="{ active: activePanel === 'timeline' }"
    @pointerdown="focusPanel"
  >
    <header class="timeline-panel__header">
      {{ t("editor.timeline.title") }}
    </header>
    <div class="timeline-panel__body">
      <div class="timeline-panel__lanes" :style="{ width: `${laneWidth}px` }">
        <div
          v-for="track in tracks"
          :key="track.id"
          class="timeline-track"
          data-testid="timeline-track"
        >
          <div class="timeline-track__name">{{ track.name }}</div>
          <div class="timeline-track__lane">
            <p
              v-if="clipsForTrack(track.id).length === 0"
              class="timeline-track__empty"
            >
              {{ t("editor.timeline.emptyTrack") }}
            </p>
            <TimelineClipBlock
              v-for="clip in clipsForTrack(track.id)"
              :key="clip.id"
              :clip="clip"
              :label="clipLabel(clip)"
              :left="clipLeft(clip)"
              :width="clipWidth(clip)"
              :selected="isSelected(clip.id)"
            />
          </div>
        </div>
        <div
          class="timeline-playhead"
          data-testid="timeline-playhead"
          :style="{ left: `${TRACK_HEADER_WIDTH + playheadX}px` }"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
.timeline-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: #16181c;
  border-top: 1px solid #2a2e36;
}

.timeline-panel.active::after {
  content: "";
  position: absolute;
  inset: 0;
  border: 1px solid #4c8dff;
  pointer-events: none;
  z-index: 2;
}

.timeline-panel__header {
  padding: 8px 12px;
  font-size: 12px;
  letter-spacing: 0.04em;
  color: #b8bec9;
}

.timeline-panel__body {
  position: relative;
  flex: 1;
  overflow: auto;
}

.timeline-panel__lanes {
  position: relative;
  min-height: 100%;
}

.timeline-track {
  display: grid;
  grid-template-columns: 88px 1fr;
  min-height: 48px;
  border-bottom: 1px solid #262a31;
}

.timeline-track__name {
  display: flex;
  align-items: center;
  padding: 0 10px;
  font-size: 12px;
  color: #c5cad3;
  background: #1c1f25;
  border-right: 1px solid #2a2e36;
}

.timeline-track__lane {
  position: relative;
  min-height: 48px;
  background: repeating-linear-gradient(
    90deg,
    #1a1d22 0,
    #1a1d22 79px,
    #22262d 79px,
    #22262d 80px
  );
}

.timeline-track__empty {
  margin: 0;
  padding: 14px 10px;
  font-size: 12px;
  color: #7d8592;
}

.timeline-playhead {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: #ff5d5d;
  pointer-events: none;
}
</style>
