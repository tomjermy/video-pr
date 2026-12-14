import { defineStore } from "pinia";
import type { Clip, TimelineSelection, TimelineState, Track } from "@/types";

export const useTimelineStore = defineStore("timeline", {
  state: (): {
    tracks: Track[];
    clips: Clip[];
    selection: TimelineSelection;
    zoom: number;
    scrollX: number;
  } => ({
    tracks: [],
    clips: [],
    selection: { clipIds: [] },
    zoom: 1,
    scrollX: 0,
  }),
  actions: {
    getSnapshot(): TimelineState {
      return {
        tracks: this.tracks.map((t) => ({ ...t })),
        clips: this.clips.map((c) => ({ ...c })),
        selection: { clipIds: [...this.selection.clipIds] },
      };
    },
    replaceClips(clips: Clip[]) {
      this.clips = clips;
    },
    replaceTracks(tracks: Track[]) {
      this.tracks = tracks;
    },
    setSelection(sel: TimelineSelection) {
      this.selection = { clipIds: [...sel.clipIds] };
    },
    setZoom(zoom: number) {
      this.zoom = zoom;
    },
    setScrollX(scrollX: number) {
      this.scrollX = scrollX;
    },
    reset() {
      this.tracks = [];
      this.clips = [];
      this.selection = { clipIds: [] };
      this.zoom = 1;
      this.scrollX = 0;
    },
  },
});
