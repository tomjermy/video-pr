import type { Clip, TimelineState } from "@/types";
import type { Command } from "../Command";

export class AddClipCommand implements Command {
  readonly id: string;
  readonly label: string;
  readonly undoable = true;

  private readonly clip: Clip;

  constructor(clip: Clip) {
    this.clip = clip;
    this.id = `add-clip:${clip.id}`;
    this.label = `Add clip ${clip.id}`;
  }

  apply(state: TimelineState): TimelineState {
    const trackExists = state.tracks.some((t) => t.id === this.clip.trackId);
    if (!trackExists) {
      throw new Error(`Track not found: ${this.clip.trackId}`);
    }

    if (state.clips.some((c) => c.id === this.clip.id)) {
      return state;
    }

    return {
      ...state,
      clips: [...state.clips, this.clip],
      selection: { clipIds: [this.clip.id] },
    };
  }

  invert(): Command {
    return new DeleteClipCommand(this.clip.id, this.clip);
  }
}

export class DeleteClipCommand implements Command {
  readonly id: string;
  readonly label: string;
  readonly undoable = true;

  private readonly clipId: string;
  private removed: Clip | null;

  constructor(clipId: string, removed: Clip | null = null) {
    this.clipId = clipId;
    this.removed = removed;
    this.id = `delete-clip:${clipId}`;
    this.label = `Delete clip ${clipId}`;
  }

  apply(state: TimelineState): TimelineState {
    const existing = state.clips.find((c) => c.id === this.clipId);
    if (!existing) {
      return state;
    }

    // 首次 apply 时记下被删片段，便于仅按 id 构造时仍能 invert 恢复。
    if (!this.removed) {
      this.removed = existing;
    }

    return {
      ...state,
      clips: state.clips.filter((c) => c.id !== this.clipId),
      selection: {
        clipIds: state.selection.clipIds.filter((id) => id !== this.clipId),
      },
    };
  }

  invert(): Command {
    if (!this.removed) {
      throw new Error(
        `DeleteClipCommand(${this.clipId}) cannot invert without removed clip`,
      );
    }
    return new AddClipCommand(this.removed);
  }

  /** 在 apply 前预置被删片段，保证 invert 可恢复。 */
  withRemovedClip(clip: Clip): DeleteClipCommand {
    return new DeleteClipCommand(this.clipId, clip);
  }
}
