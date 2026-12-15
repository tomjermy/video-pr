import { defineStore } from "pinia";

export type UiPanel = "media" | "preview" | "timeline";

export const useUiStore = defineStore("ui", {
  state: (): {
    activePanel: UiPanel;
    modal: null | string;
  } => ({
    activePanel: "media",
    modal: null,
  }),
  actions: {
    setActivePanel(panel: UiPanel) {
      this.activePanel = panel;
    },
    setModal(modal: null | string) {
      this.modal = modal;
    },
    reset() {
      this.activePanel = "media";
      this.modal = null;
    },
  },
});
