import { defineStore } from "pinia";
import type { MediaAsset } from "@/types";
import { SCHEMA_VERSION } from "@/types";

export const useProjectStore = defineStore("project", {
  state: (): {
    name: string;
    schemaVersion: number;
    assets: MediaAsset[];
    dirty: boolean;
  } => ({
    name: "",
    schemaVersion: SCHEMA_VERSION,
    assets: [],
    dirty: false,
  }),
  getters: {
    getAsset: (s) => {
      return (id: string): MediaAsset | undefined =>
        s.assets.find((a) => a.id === id);
    },
  },
  actions: {
    addAsset(asset: MediaAsset) {
      this.assets = [...this.assets, asset];
    },
    /** 由历史栈写回素材库 */
    replaceAssets(assets: MediaAsset[]) {
      this.assets = assets;
    },
    markDirty() {
      this.dirty = true;
    },
    markClean() {
      this.dirty = false;
    },
    reset() {
      this.name = "";
      this.schemaVersion = SCHEMA_VERSION;
      this.assets = [];
      this.dirty = false;
    },
  },
});
