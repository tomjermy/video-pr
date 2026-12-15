import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import type { EvaluatedScene } from "@/types/scene";
import PreviewSceneView from "../PreviewSceneView.vue";
import previewSceneViewSource from "../PreviewSceneView.vue?raw";

function mountView(scene: EvaluatedScene) {
  return mount(PreviewSceneView, {
    props: { scene },
  });
}

describe("PreviewSceneView", () => {
  it("shows empty scene for zero layers without throwing", () => {
    const wrapper = mountView({
      time: 3,
      duration: 0,
      layers: [],
    });

    expect(wrapper.find("[data-testid='preview-empty']").exists()).toBe(true);
    expect(wrapper.find("[data-testid='preview-layer-count']").text()).toBe(
      "0",
    );
    expect(wrapper.find("[data-testid='preview-time']").text()).toBe("3");
    expect(wrapper.find("[data-testid='preview-layers']").exists()).toBe(false);
  });

  it("renders path and sourceTime for ready layers", () => {
    const wrapper = mountView({
      time: 12,
      duration: 13,
      layers: [
        {
          layerId: "c1",
          clipId: "c1",
          mediaId: "m1",
          sourcePath: "/tmp/clip.mp4",
          zIndex: 0,
          sourceTime: 7,
          opacity: 1,
        },
      ],
    });

    expect(wrapper.find("[data-testid='preview-empty']").exists()).toBe(false);
    expect(wrapper.findAll("[data-testid='preview-layer']")).toHaveLength(1);
    expect(wrapper.find("[data-testid='preview-layer-path']").text()).toBe(
      "/tmp/clip.mp4",
    );
    expect(
      wrapper.find("[data-testid='preview-layer-source-time']").text(),
    ).toBe("7");
    expect(wrapper.find("[data-testid='preview-layer-z']").text()).toContain(
      "0",
    );
  });

  it("shows not-ready placeholder when sourcePath is empty", () => {
    const wrapper = mountView({
      time: 1,
      duration: 5,
      layers: [
        {
          layerId: "c-missing",
          clipId: "c-missing",
          mediaId: "gone",
          sourcePath: "",
          zIndex: 1000,
          sourceTime: 0,
          opacity: 1,
        },
      ],
    });

    const layer = wrapper.find("[data-testid='preview-layer']");
    expect(layer.classes()).toContain("is-not-ready");
    expect(
      wrapper.find("[data-testid='preview-layer-not-ready']").exists(),
    ).toBe(true);
    expect(wrapper.find("[data-testid='preview-layer-path']").exists()).toBe(
      false,
    );
  });

  it("does not import timelineStore or projectStore", () => {
    expect(previewSceneViewSource).not.toMatch(/timelineStore|projectStore/);
    expect(previewSceneViewSource).toMatch(/EvaluatedScene/);
  });
});
