import { zhCN, type MessageKey } from "./zh-CN";

export type { MessageKey };

export function t(key: MessageKey): string {
  return zhCN[key];
}
