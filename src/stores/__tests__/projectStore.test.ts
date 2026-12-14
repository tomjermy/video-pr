import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import type { MediaAsset } from "@/types";
import { useProjectStore } from "../project";

function makeAsset(overrides: Partial<MediaAsset> = {}): MediaAsset {
  return {
    id: "asset-1",
    name: "clip.mp4",
    path: "",
    type: "video",
    duration: 10,
    size: 0,
    ...overrides,
  };
}

describe("projectStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("adds an unready asset and can get it", () => {
    const store = useProjectStore();
    const asset = makeAsset({ path: "" });

    store.addAsset(asset);

    expect(store.assets).toHaveLength(1);
    expect(store.getAsset("asset-1")).toEqual(asset);
    expect(store.getAsset("asset-1")?.path).toBe("");
  });

  it("marks dirty / clean", () => {
    const store = useProjectStore();
    expect(store.dirty).toBe(false);

    store.markDirty();
    expect(store.dirty).toBe(true);

    store.markClean();
    expect(store.dirty).toBe(false);
  });

  it("reset clears assets and dirty", () => {
    const store = useProjectStore();
    store.addAsset(makeAsset());
    store.markDirty();
    store.name = "Demo";

    store.reset();

    expect(store.assets).toEqual([]);
    expect(store.dirty).toBe(false);
    expect(store.name).toBe("");
    expect(store.getAsset("asset-1")).toBeUndefined();
  });
});
