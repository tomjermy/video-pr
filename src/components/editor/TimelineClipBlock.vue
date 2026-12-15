<script setup lang="ts">
import type { Clip } from "@/types";

defineProps<{
  clip: Clip;
  label: string;
  left: number;
  width: number;
  selected: boolean;
}>();
</script>

<template>
  <div
    class="timeline-clip"
    data-testid="timeline-clip"
    :data-clip-id="clip.id"
    :class="{ selected }"
    :style="{ left: `${left}px`, width: `${Math.max(width, 2)}px` }"
    :title="label"
  >
    <span class="timeline-clip__label">{{ label }}</span>
  </div>
</template>

<style scoped>
.timeline-clip {
  position: absolute;
  top: 6px;
  bottom: 6px;
  overflow: hidden;
  border-radius: 4px;
  background: #3d6ea8;
  color: #f4f7fb;
  font-size: 12px;
  line-height: 1.2;
  padding: 4px 6px;
  box-sizing: border-box;
}

.timeline-clip.selected {
  outline: 2px solid #f0c14b;
}

.timeline-clip__label {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
