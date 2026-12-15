import type { EditorState, MediaAsset } from "@/types";
import type { Command } from "../Command";

/** 按 id 移除素材；若仍有片段引用则拒绝删除。 */
export class RemoveAssetCommand implements Command {
  readonly id: string;
  readonly label: string;
  readonly undoable = true;

  private readonly asset: MediaAsset;

  constructor(asset: MediaAsset) {
    this.asset = asset;
    this.id = `remove-asset:${asset.id}`;
    this.label = `Remove asset ${asset.id}`;
  }

  apply(state: EditorState): EditorState {
    const referenced = state.clips.some(
      (clip) => clip.mediaId === this.asset.id,
    );
    if (referenced) {
      throw new Error(
        `Cannot remove asset ${this.asset.id}: still referenced by clips`,
      );
    }

    if (!state.assets.some((asset) => asset.id === this.asset.id)) {
      return state;
    }

    return {
      ...state,
      assets: state.assets.filter((asset) => asset.id !== this.asset.id),
    };
  }

  invert(): Command {
    return new AddAssetCommand(this.asset);
  }
}

/** 将 MediaAsset 写入工程库；同 id 已存在则 no-op */
export class AddAssetCommand implements Command {
  readonly id: string;
  readonly label: string;
  readonly undoable = true;

  private readonly asset: MediaAsset;

  constructor(asset: MediaAsset) {
    this.asset = asset;
    this.id = `add-asset:${asset.id}`;
    this.label = "Add asset";
  }

  apply(state: EditorState): EditorState {
    if (state.assets.some((asset) => asset.id === this.asset.id)) {
      return state;
    }

    return {
      ...state,
      assets: [...state.assets, this.asset],
    };
  }

  invert(): Command {
    return new RemoveAssetCommand(this.asset);
  }
}
