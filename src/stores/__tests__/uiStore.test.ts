import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useUiStore } from "../ui";

describe("uiStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("updates panel/modal and resets", () => {
    const store = useUiStore();

    store.setActivePanel("preview");
    store.setModal("confirm-export");
    expect(store.activePanel).toBe("preview");
    expect(store.modal).toBe("confirm-export");

    store.setActivePanel("timeline");
    expect(store.activePanel).toBe("timeline");

    store.reset();
    expect(store.activePanel).toBe("media");
    expect(store.modal).toBeNull();
  });
});
