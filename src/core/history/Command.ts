import type { TimelineState } from "@/types";

/** 可撤销的编辑操作：apply 改状态，invert 生成反向操作。 */
export interface Command {
  readonly id: string;
  readonly label: string;
  readonly undoable: boolean;
  apply(state: TimelineState): TimelineState;
  invert(): Command;
}
