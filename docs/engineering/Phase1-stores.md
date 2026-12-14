# Phase 1 — Store 技术速查

> 本文只含：文件结构、状态字段、引用关系、侧别归属、变更入口、历史规则。

---

## 1. 文件结构

```text
src/stores/
├── project.ts     # useProjectStore · 工程元数据 + 素材库
├── timeline.ts    # useTimelineStore · 轨/片 + 选区/视口
├── history.ts     # useHistoryStore · 编排命令栈
├── ui.ts          # useUiStore · 壳层面板 / 模态
├── index.ts       # 再导出
└── __tests__/
```

| 文件 | 导出 | Pinia id |
|---|---|---|
| `project.ts` | `useProjectStore` | `project` |
| `timeline.ts` | `useTimelineStore` | `timeline` |
| `history.ts` | `useHistoryStore` | `history` |
| `ui.ts` | `useUiStore`, `UiPanel` | `ui` |
| `index.ts` | 上述 store + `UiPanel` | — |

写法：Options Store（`state` / `getters` / `actions`）。  
`PlaybackClock`、`EvaluatedScene` 不进 Pinia。

```text
src/core/playback/PlaybackClock.ts   # 会话权威时间 T；单例 playbackClock
src/core/history/Command.ts          # Command 契约
src/core/history/commands/ClipCommands.ts
src/core/evaluation/evaluateTimelineScene.ts
```

---

## 2. 侧别与持久化

| 侧 | 持有者 | 字段 | 进 Document | 进 undo |
|---|---|---|---|---|
| 作者 · 工程 | `project` | `name`, `schemaVersion`, `assets`, `dirty` | `name` / `schemaVersion` / `assets` | 否（资产 Phase 1 直写） |
| 作者 · 时间线 | `timeline` | `tracks`, `clips` | 是 | 是（经 `history.execute`） |
| 会话 · 编辑焦点 | `timeline` | `selection`, `zoom`, `scrollX` | 否 | 否 |
| 会话 · 壳层 | `ui` | `activePanel`, `modal` | 否 | 否 |
| 会话 · 时间 | `PlaybackClock` | `T`、`stopped` / `playing` / `paused` | 否 | 否 |
| 意图史 | `history` | `undoStack`, `redoStack` | 否 | 自身即历史 |
| 观众 | 求值产出 | `EvaluatedScene` | 否 | 否 |

```text
ProjectDocument（落盘投影，当前无组装 action）
  ├── schemaVersion  ← project.schemaVersion
  ├── name           ← project.name
  ├── assets         ← project.assets
  ├── tracks         ← timeline.tracks
  └── clips          ← timeline.clips
      # createdAt / updatedAt 不在任何 store
      # selection / zoom / scrollX / dirty / 时钟 / ui / 历史 不进 Document

evaluateTimelineScene({ tracks, clips, assets }, T) → EvaluatedScene
```

`dirty`：编排经 history 成功落地后为 `true`；属 project 会话辅助，不落盘。

---

## 3. 字段与 API

### `useProjectStore` · `project`

| 字段 | TS | 默认 | 说明 |
|---|---|---|---|
| `name` | `string` | `""` | 工程名 |
| `schemaVersion` | `number` | `SCHEMA_VERSION`（`1`） | 文档版本 |
| `assets` | `MediaAsset[]` | `[]` | 素材库；`path: ""` 表示未就绪 |
| `dirty` | `boolean` | `false` | 未保存编排变更 |

| API | 种类 | 行为 |
|---|---|---|
| `getAsset(id)` | getter（返回查找函数） | 按 `id` 找素材；缺失 → `undefined` |
| `addAsset(asset)` | action | `assets = [...assets, asset]`；不改 `clips`，不置 `dirty` |
| `markDirty()` | action | `dirty = true` |
| `markClean()` | action | `dirty = false` |
| `reset()` | action | 回到上表默认 |

### `useTimelineStore` · `timeline`

| 字段 | TS | 默认 | 说明 |
|---|---|---|---|
| `tracks` | `Track[]` | `[]` | 轨道真相 |
| `clips` | `Clip[]` | `[]` | 片段真相（扁平） |
| `selection` | `TimelineSelection` | `{ clipIds: [] }` | 当前选中；会话态 |
| `zoom` | `number` | `1` | 时间线缩放；会话态 |
| `scrollX` | `number` | `0` | 水平滚动；会话态 |

| API | 种类 | 行为 |
|---|---|---|
| `getSnapshot()` | action | 浅拷贝 `tracks` / `clips`，`selection.clipIds` 另拷一份 |
| `replaceTracks(tracks)` | action | 整表替换轨道 |
| `replaceClips(clips)` | action | 整表替换片段 |
| `setSelection(sel)` | action | `selection = { clipIds: [...sel.clipIds] }`；不入 undo |
| `setZoom(zoom)` | action | 写 `zoom` |
| `setScrollX(scrollX)` | action | 写 `scrollX` |
| `reset()` | action | 回到上表默认 |

`getSnapshot()` 产出 `TimelineState`：

| 字段 | 来源 | 不含 |
|---|---|---|
| `tracks` | `tracks.map(t => ({ ...t }))` | — |
| `clips` | `clips.map(c => ({ ...c }))` | — |
| `selection` | `{ clipIds: [...selection.clipIds] }` | `zoom`, `scrollX` |

`replaceTracks` / `replaceClips` 按调用方给出的数组引用写入，供 Command 落地与测试使用。编排编辑的对外入口是 `history.execute`。

### `useHistoryStore` · `history`

| 字段 | TS | 默认 | 说明 |
|---|---|---|---|
| `undoStack` | `Command[]` | `[]` | 已执行且 `undoable` 的命令 |
| `redoStack` | `Command[]` | `[]` | 已撤销、可重做的命令 |

| API | 种类 | 行为 |
|---|---|---|
| `canUndo` | getter | `undoStack.length > 0` |
| `canRedo` | getter | `redoStack.length > 0` |
| `execute(command)` | action | 落地命令；见 §5 |
| `undo()` | action | 空栈直接返回；否则 invert 后落地 |
| `redo()` | action | 空栈直接返回；否则再次 `apply` |
| `clear()` | action | 两栈清空 |

依赖：`history` → `timeline`（`getSnapshot` / `replace*` / `setSelection`）与 `project.markDirty`。  
`project` / `timeline` / `ui` 互不引用。

### `useUiStore` · `ui`

| 字段 | TS | 默认 | 说明 |
|---|---|---|---|
| `activePanel` | `"media" \| "export"` | `"media"` | 当前壳层面板 |
| `modal` | `null \| string` | `null` | 当前模态标识 |

| API | 种类 | 行为 |
|---|---|---|
| `setActivePanel(panel)` | action | 写 `activePanel` |
| `setModal(modal)` | action | 写 `modal` |
| `reset()` | action | 回到上表默认 |

### 非 Store

| 模块 | 角色 |
|---|---|
| `PlaybackClock` | 全应用唯一「现在」；`getTime` / `play` / `pause` / `stop` / `seek` / `setDuration` / `subscribe` |
| `evaluateTimelineScene` | 纯函数；输入快照 + `T`，输出 `EvaluatedScene` |
| `Command` | `id` / `label` / `undoable` / `apply(state) → TimelineState` / `invert() → Command` |

---

## 4. 引用关系

```text
Clip.trackId     ──► Track.id          （timeline 内）
Clip.mediaId     ──► MediaAsset.id     （timeline → project.assets）
history.execute  ──► timeline.getSnapshot
                 ──► Command.apply
                 ──► timeline.replaceTracks / replaceClips / setSelection
                 ──► project.markDirty
getSnapshot      ──► evaluateTimelineScene（+ project.assets + Clock.getTime）
```

规则：

- 删 `Clip` 不删 `MediaAsset`；`addAsset` 不改时间线。  
- 同一 `mediaId` 可被多条 `Clip` 引用。  
- `AddClipCommand.apply`：目标 `trackId` 不存在则抛错；同 `id` 已存在则原样返回；成功则追加 clip，并把 `selection` 设为该 clip。  
- `DeleteClipCommand.apply`：按 id 删除；不存在则原样返回；同时从 `selection.clipIds` 去掉该 id。  
- 求值与假渲染只吃纯数据 / `EvaluatedScene`，不订阅 store。

---

## 5. 历史规则

```text
execute(command):
  next = command.apply(timeline.getSnapshot())
  写回 tracks / clips / selection
  project.markDirty()
  若 command.undoable:
    undoStack = [...undoStack, command]
    redoStack = []
  否则:
    栈不变

undo():
  若 undoStack 为空 → 返回
  command = undoStack 末项
  next = command.invert().apply(timeline.getSnapshot())
  写回 tracks / clips / selection
  project.markDirty()
  undoStack 弹出末项
  redoStack = [...redoStack, command]

redo():
  若 redoStack 为空 → 返回
  command = redoStack 末项
  next = command.apply(timeline.getSnapshot())
  写回 tracks / clips / selection
  project.markDirty()
  redoStack 弹出末项
  undoStack = [...undoStack, command]
```

约束：

- 新的可撤销 `execute` 清空 redo。  
- `undoable: false` 仍 `apply` 并 `markDirty`，不入栈、不清 redo。  
- 撤销用 `invert()`，不整仓深拷贝快照。  
- `undo` / `redo` 会写回 `selection`（命令产出里带选区）；时钟与 `ui` 不动。  
- 直接 `setSelection` / `setZoom` / `setScrollX` 不碰历史栈。

### 变更入口

```text
导入素材     → project.addAsset
加片 / 删片  → history.execute(Command)
点选         → timeline.setSelection
缩放 / 滚动  → timeline.setZoom / setScrollX
面板 / 模态  → ui.setActivePanel / setModal
播放头       → PlaybackClock.seek / play / pause / stop
预览         → timeline.getSnapshot() + project.assets + Clock.getTime()
               → evaluateTimelineScene → EvaluatedScene
```

### 关工程

```text
project.reset()
timeline.reset()
history.clear()
ui.reset()
clock.stop()          # T = 0，state = stopped
```

清完后各桶回到默认；下一工程从空线再编排，undo 栈长度为当次命令数。

---

## 6. 实现示意

```ts
// project.ts
export const useProjectStore = defineStore("project", {
  state: () => ({
    name: "",
    schemaVersion: SCHEMA_VERSION,
    assets: [] as MediaAsset[],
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
```

```ts
// timeline.ts
export const useTimelineStore = defineStore("timeline", {
  state: () => ({
    tracks: [] as Track[],
    clips: [] as Clip[],
    selection: { clipIds: [] } as TimelineSelection,
    zoom: 1,
    scrollX: 0,
  }),
  actions: {
    getSnapshot(): TimelineState {
      return {
        tracks: this.tracks.map((t) => ({ ...t })),
        clips: this.clips.map((c) => ({ ...c })),
        selection: { clipIds: [...this.selection.clipIds] },
      };
    },
    replaceClips(clips: Clip[]) {
      this.clips = clips;
    },
    replaceTracks(tracks: Track[]) {
      this.tracks = tracks;
    },
    setSelection(sel: TimelineSelection) {
      this.selection = { clipIds: [...sel.clipIds] };
    },
    setZoom(zoom: number) {
      this.zoom = zoom;
    },
    setScrollX(scrollX: number) {
      this.scrollX = scrollX;
    },
    reset() {
      this.tracks = [];
      this.clips = [];
      this.selection = { clipIds: [] };
      this.zoom = 1;
      this.scrollX = 0;
    },
  },
});
```

```ts
// history.ts（落地辅助）
function applyToTimeline(next: TimelineState) {
  const timeline = useTimelineStore();
  timeline.replaceTracks(next.tracks);
  timeline.replaceClips(next.clips);
  timeline.setSelection(next.selection);
}
```

```ts
// ui.ts
export type UiPanel = "media" | "export";

export const useUiStore = defineStore("ui", {
  state: () => ({
    activePanel: "media" as UiPanel,
    modal: null as null | string,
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
```

```ts
// index.ts
export { useProjectStore } from "./project";
export { useTimelineStore } from "./timeline";
export { useHistoryStore } from "./history";
export { useUiStore } from "./ui";
export type { UiPanel } from "./ui";
```
