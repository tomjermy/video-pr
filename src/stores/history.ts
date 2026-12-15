import { defineStore } from "pinia";
import type { Command } from "@/core/history/Command";
import type { EditorState, TimelineState } from "@/types";
import { useProjectStore } from "./project";
import { useTimelineStore } from "./timeline";

function applyToTimeline(next: TimelineState) {
  const timeline = useTimelineStore();
  timeline.replaceTracks(next.tracks);
  timeline.replaceClips(next.clips);
  timeline.setSelection(next.selection);
}

function getEditorSnapshot(): EditorState {
  const timeline = useTimelineStore();
  const project = useProjectStore();
  const base = timeline.getSnapshot();
  return {
    ...base,
    assets: project.assets.map((asset) => ({ ...asset })),
  };
}

function applyEditorState(next: EditorState) {
  applyToTimeline(next);
  useProjectStore().replaceAssets(next.assets);
}

export const useHistoryStore = defineStore("history", {
  state: (): {
    undoStack: Command[];
    redoStack: Command[];
  } => ({
    undoStack: [],
    redoStack: [],
  }),
  getters: {
    canUndo: (s) => s.undoStack.length > 0,
    canRedo: (s) => s.redoStack.length > 0,
  },
  actions: {
    execute(command: Command) {
      const project = useProjectStore();
      const next = command.apply(getEditorSnapshot());
      applyEditorState(next);
      project.markDirty();

      if (command.undoable) {
        this.undoStack = [...this.undoStack, command];
        this.redoStack = [];
      }
    },
    undo() {
      if (this.undoStack.length === 0) return;

      const command = this.undoStack[this.undoStack.length - 1]!;
      const project = useProjectStore();
      const inverted = command.invert();
      const next = inverted.apply(getEditorSnapshot());
      applyEditorState(next);
      project.markDirty();

      this.undoStack = this.undoStack.slice(0, -1);
      this.redoStack = [...this.redoStack, command];
    },
    redo() {
      if (this.redoStack.length === 0) return;

      const command = this.redoStack[this.redoStack.length - 1]!;
      const project = useProjectStore();
      const next = command.apply(getEditorSnapshot());
      applyEditorState(next);
      project.markDirty();

      this.redoStack = this.redoStack.slice(0, -1);
      this.undoStack = [...this.undoStack, command];
    },
    clear() {
      this.undoStack = [];
      this.redoStack = [];
    },
  },
});
