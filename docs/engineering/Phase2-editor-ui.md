# Phase 2 — 编辑器 UI 技术速查

> 本文只含：文件结构、布局分区、面板读写、时间线只读几何、Clock 视图订阅、默认轨引导。

---

## 1. 文件结构

```text
src/components/editor/
├── EditorShell.vue          # 三栏壳 + 默认轨引导
├── MediaLibraryPanel.vue    # 左栏媒体库容器
├── PreviewPanel.vue         # 中栏预览容器
├── TimelinePanel.vue        # 底栏时间线只读绘制
├── TimelineClipBlock.vue    # 片段块几何展示
├── TransportBar.vue         # 播放 / 撤销 / 重做
└── __tests__/
    └── EditorShell.test.ts

src/composables/
└── usePlaybackClockView.ts  # Clock → Vue 视图刷新

src/core/timeline/
├── timeScale.ts             # 秒 ↔ 像素纯函数
├── defaultTracks.ts         # 空工程默认视频轨 + 音频轨
└── __tests__/
    ├── timeScale.test.ts
    └── defaultTracks.test.ts

```

| 文件 | 导出 / 职责 |
|---|---|
| `EditorShell.vue` | 分区布局；挂 Store；空轨时 `replaceTracks` |
| `MediaLibraryPanel.vue` | 读 `project.assets`；焦点 → `"media"` |
| `PreviewPanel.vue` | 预览容器；焦点 → `"preview"` |
| `TimelinePanel.vue` | 轨行 / 片段块 / 播放头；焦点 → `"timeline"` |
| `TimelineClipBlock.vue` | props：`clip` / `label` / `left` / `width` / `selected` |
| `TransportBar.vue` | `clock.play` / `pause`；`history.undo` / `redo` |
| `usePlaybackClockView` | `{ clock, frame }`；subscribe + playing 时 rAF |
| `timeScale.ts` | `timeToX` / `xToTime` / `clampTime` |
| `defaultTracks.ts` | `createDefaultTracks(names)` |

挂载：

```text
createApp → Pinia
→ App 挂 EditorShell
→ tracks.length === 0 时写入默认两轨
→ 子面板读 Store / 订阅 Clock
```

---

## 2. 侧别与持久化

| 侧 | 内容 | 进 Document | 进 undo | 持有 |
|---|---|---|---|---|
| 作者 · 轨/片 | `tracks`, `clips` | 是 | 是（经 Command） | `timeline` |
| 作者 · 素材 | `assets` | 是 | 否（Phase 1 直写） | `project` |
| 会话 · 壳层焦点 | `activePanel` | 否 | 否 | `ui` |
| 会话 · 视口 | `scrollX`, `zoom`, `selection` | 否 | 否 | `timeline` |
| 会话 · 时间 | \(T\)、playing/paused | 否 | 否 | `PlaybackClock` |
| 视图 · 刷新令牌 | `frame` | 否 | 否 | `usePlaybackClockView` |

壳层只分区与接线。导入流水线、拖放、修剪、scrub 手势不在本范围。

默认轨引导：仅 `tracks.length === 0` 时 `timeline.replaceTracks(...)` 一次；之后编排仍走 Command。

---

## 3. 布局与面板

### 3.1 Grid

`EditorShell`：

```text
grid-template-columns: 260px 1fr
grid-template-rows:    auto  1fr  240px

TransportBar     → 第 1 行，跨两列
MediaLibrary     → 第 2 行左
PreviewPanel     → 第 2 行右
TimelinePanel    → 第 3 行，跨两列
```

### 3.2 面板读写

| 表面 | 可读 | 本范围可写 |
|---|---|---|
| `EditorShell` | 四个 Store；Clock 订阅 | 仅空工程 `replaceTracks` |
| `MediaLibraryPanel` | `project.assets`；`ui.activePanel` | `setActivePanel("media")` |
| `PreviewPanel` | `ui.activePanel` | `setActivePanel("preview")` |
| `TimelinePanel` | `tracks` / `clips` / `selection` / `scrollX`；`clock.getTime()` | `setActivePanel("timeline")` |
| `TimelineClipBlock` | 单个 `Clip` + 展示几何 | 无 |
| `TransportBar` | `canUndo` / `canRedo`；Clock 状态 | `play` / `pause`；`undo` / `redo`；`setDuration` |

焦点：各面板 `@pointerdown` → `ui.setActivePanel(...)`。`active` 类画蓝色描边；不进 Document / undo。

### 3.3 `UiPanel`

```ts
type UiPanel = "media" | "preview" | "timeline";
```

默认 `activePanel = "media"`。`reset` 回到 `"media"`、`modal = null`。

---

## 4. 时间线只读几何

常量：

| 名 | 值 | 说明 |
|---|---|---|
| `DEFAULT_PX_PER_SECOND` | `80` | 默认横向比例 |
| `DEFAULT_SCROLL_X` | `0` | 默认横向滚动 |
| `TRACK_HEADER_WIDTH` | `88` | 轨名列宽（面板内） |
| `MIN_TIMELINE_SECONDS` | `12` | 空/短内容时最小可视秒数 |

### `timeScale.ts`

```text
timeToX(time, pxPerSecond, scrollX) = time * pxPerSecond - scrollX
xToTime(x, pxPerSecond, scrollX)    = max(0, (x + scrollX) / pxPerSecond)
clampTime(time, duration)           = 夹到 [0, duration]；duration ≤ 0 → 0
```

`timeToX` 与 `xToTime` 互逆（含 `scrollX ≠ 0`）。负 `x` → 时间 `0`。

### 面板内换算

```text
contentDuration = max(MIN_TIMELINE_SECONDS, max(clip.startTime + clip.duration))
laneWidth       = contentDuration * pxPerSecond + TRACK_HEADER_WIDTH

clip.left  = timeToX(startTime, pxPerSecond, scrollX)
clip.width = duration * pxPerSecond          # 渲染时 max(width, 2)
playheadX  = timeToX(clock.getTime(), ...)   # 绝对 left = TRACK_HEADER_WIDTH + playheadX
```

标签：`project.getAsset(clip.mediaId)?.name ?? clip.mediaId`。  
选中：`selection.clipIds.includes(clip.id)`。  
空轨：显示空状态文案。

播放头 \(T\) 只来自 `clock.getTime()`，不进 Pinia，不另存权威 `ref`。

---

## 5. Clock 视图订阅

### `usePlaybackClockView(clock = playbackClock)`

| 返回 | 说明 |
|---|---|
| `clock` | 同一座 `PlaybackClock` |
| `frame` | 递增令牌；驱动 computed 重算 |

行为：

```text
onMounted → clock.subscribe(bump + 若 playing 则开 rAF)
playing 时 requestAnimationFrame 循环 bump
非 playing 停 rAF
onUnmounted → unsubscribe + cancelAnimationFrame
```

`TransportBar` / `TimelinePanel` / `EditorShell` 均可调用；多实例各自 `frame`，共享同一 `playbackClock`。

### `TransportBar` 播放

```text
syncDuration ← max(clip.startTime + clip.duration) → clock.setDuration
toggle：playing → pause；否则 play
```

撤销 / 重做按钮绑定 `history.undo` / `history.redo`，受 `canUndo` / `canRedo` 禁用。

---

## 6. 默认轨

### `createDefaultTracks(names)`

```text
[
  { id: video-*, type: "video", name: names.video, muted: false, locked: false, visible: true },
  { id: audio-*, type: "audio", name: names.audio, muted: false, locked: false, visible: true },
]
```

`id` 优先 `crypto.randomUUID()`，否则 `Date.now` + 随机后缀。  
轨名由调用方传入（壳层从文案目录取）。

---

## 7. 引用关系

```text
App
 └─ EditorShell
      ├─ TransportBar ──► history, timeline.clips, PlaybackClock
      ├─ MediaLibraryPanel ──► project.assets, ui
      ├─ PreviewPanel ──► ui
      └─ TimelinePanel ──► timeline, project, ui, PlaybackClock
           └─ TimelineClipBlock ← clip + 几何 props

core/timeline/timeScale     ← TimelinePanel（纯函数）
core/timeline/defaultTracks ← EditorShell（仅空轨）
composables/usePlaybackClockView ← Shell / Timeline / Transport
```

依赖方向（AGENTS R2）：

```text
components → composables, stores, i18n, types
composables → stores, services, i18n, types（本范围未碰 services）
core/timeline → types only
```

禁止：`components` 直接 `invoke`；`core` import Vue / Pinia。

---

## 8. 实现示意

```ts
// timeScale.ts
export const DEFAULT_PX_PER_SECOND = 80;

export function timeToX(time: number, pxPerSecond: number, scrollX: number): number {
  return time * pxPerSecond - scrollX;
}

export function xToTime(x: number, pxPerSecond: number, scrollX: number): number {
  const time = (x + scrollX) / pxPerSecond;
  return time < 0 ? 0 : time;
}
```

```ts
// defaultTracks.ts（结构）
export function createDefaultTracks(names: { video: string; audio: string }): Track[] {
  return [
    { id, type: "video", name: names.video, muted: false, locked: false, visible: true },
    { id, type: "audio", name: names.audio, muted: false, locked: false, visible: true },
  ];
}
```

```text
# EditorShell 空轨引导
if (tracks.length === 0) {
  timeline.replaceTracks(createDefaultTracks({
    video: /* 视频轨名 */,
    audio: /* 音频轨名 */,
  }))
}
```
