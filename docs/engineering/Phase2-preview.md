# Phase 2 — 预览区技术速查

> 本文只含：文件结构、取景 / 展示分责、刷新依赖、占位规则、时长同步、测试边界。

---

## 1. 文件结构

```text
src/composables/
└── usePreviewScene.ts           # 取景：Clock + 快照 → EvaluatedScene

src/components/editor/
├── PreviewPanel.vue             # 取景入口；把 scene 交给展示
├── PreviewSceneView.vue         # 展示；props 只有 scene
└── __tests__/
    ├── PreviewPanel.test.ts
    └── PreviewSceneView.test.ts

复用（本范围不改公式）：
src/core/evaluation/evaluateTimelineScene.ts
src/types/scene.ts               # EvaluatedScene, EvaluatedLayer
src/composables/usePlaybackClockView.ts
```

| 文件 | 导出 / 职责 |
|---|---|
| `usePreviewScene` | `{ scene: ComputedRef<EvaluatedScene> }`；顺带 `clock.setDuration` |
| `PreviewPanel.vue` | 调 `usePreviewScene`；`<PreviewSceneView :scene="scene" />` |
| `PreviewSceneView.vue` | 只读 `EvaluatedScene`；空画面 / 未就绪 / 层列表 |

签名：

```ts
usePreviewScene(clock?: PlaybackClock): { scene: ComputedRef<EvaluatedScene> }
```

默认 `clock = playbackClock`。

---

## 2. 侧别与持久化

| 侧 | 内容 | 进 Document | 进 undo | 持有 |
|---|---|---|---|---|
| 作者 | `tracks`, `clips`, `assets` | 是 | 编排变更是 | Store 快照 |
| 会话 | 播放头 \(T\) | 否 | 否 | `PlaybackClock` |
| 观众 | `EvaluatedScene` | 否 | 否 | `usePreviewScene` 的 computed（瞬时） |

规则：

- 场景不进 Pinia，不落盘，不进历史栈。  
- 展示方不另存权威时间；\(T\) 只来自 `clock.getTime()`。  
- `selection` / `zoom` / `scrollX` / `ui` 不进入求值输入。  
- 编排或 \(T\) 变化后重新取景；本阶段无场景缓存。

```text
Clock.getTime() ──────────────┐
timeline.getSnapshot() ───────┤
project.assets ───────────────┤
                              ▼
                    evaluateTimelineScene
                              │
                              ▼
                       EvaluatedScene
                              │
                              ▼
                      PreviewSceneView
```

---

## 3. 取景 vs 展示

| 层 | 模块 | 可读 | 可写 |
|---|---|---|---|
| 取景 | `usePreviewScene` / `PreviewPanel` | Store 快照、`assets`、`clock.getTime()` | 仅 `clock.setDuration`（时长同步） |
| 展示 | `PreviewSceneView` | props.`scene` | 无 |

边界扫描：`PreviewSceneView` **不得** import `timelineStore` / `projectStore` / `PlaybackClock`；只引入 `@/types/scene` 与 i18n。

`PreviewPanel` 仍可写 `ui.setActivePanel("preview")`（壳层焦点，与画面无关）。

---

## 4. `usePreviewScene` 行为

### 4.1 求值

```text
void frame / tracks / clips / assets   # 建立依赖
snapshot = timeline.getSnapshot()
scene = evaluateTimelineScene(
  { tracks: snapshot.tracks, clips: snapshot.clips, assets },
  clock.getTime(),
)
```

`frame` 来自 `usePlaybackClockView(clock)`：Clock 订阅与 playing 时 rAF 令牌，保证播放中画面跟随同一座时钟。

### 4.2 时长同步

```text
watch(clips, deep, immediate, flush: "sync")
  duration = max(clip.startTime + clip.duration)   # 空 → 0
  若 duration !== lastSyncedDuration
    clock.setDuration(duration)
```

与 `TransportBar` 播放前 `syncDuration` 同一公式；预览侧在编排变化时主动对齐上界。

### 4.3 何时重求值

| 事件 | 是否重求值 | 驱动 |
|---|---|---|
| 播放 / 暂停停留 / seek / scrub | 是 | `frame`（Clock subscribe / rAF） |
| 加片、修剪、撤销、重做 | 是 | `tracks` / `clips` |
| 导入素材（路径变化） | 是 | `assets` |
| 只改选区 | 否（场景含义不变） | — |
| 只改面板焦点 | 否 | — |

---

## 5. 展示状态机

`PreviewSceneView` 至少画出：

| 信息 | 来源 |
|---|---|
| 当前秒 | `scene.time` |
| 片子总长 | `scene.duration` |
| 层数 | `scene.layers.length` |
| 每层路径 / 源时间 / z | `layer.*` |

```text
取到 scene
  ├─ layers.length === 0
  │     → 空画面（0 层）
  ├─ 存在 sourcePath === "" 的层
  │     → 该层黑底 + 未就绪文案；其它层按路径占位
  └─ 各层 sourcePath 均非空
        → 显示 path + sourceTime + zIndex
```

| 状态 | 含义 |
|---|---|
| 零层 | 这一秒没有内容（空轨、片外、轨不可见等） |
| 未就绪 | 这一秒有层，但 `sourcePath === ""`，不交给文件读取 |
| 有路径 | 本阶段用 DOM 占位列出路径与源时间（非真解码） |

层列表按 `scene.layers` 顺序（求值器已按 `zIndex` 升序）。`layerId` 作 `:key`。

---

## 6. 引用关系

```text
PreviewPanel
  ├─ usePreviewScene
  │     ├─ usePlaybackClockView → PlaybackClock
  │     ├─ useTimelineStore.getSnapshot / tracks / clips
  │     ├─ useProjectStore.assets
  │     └─ evaluateTimelineScene → EvaluatedScene
  └─ PreviewSceneView(:scene)
        └─ types/scene only（+ i18n）
```

与时间线对照：

| 表面 | 画什么 | 数据源 |
|---|---|---|
| `TimelinePanel` | 编辑排列（轨 / 块 / 播放头） | Store + Clock 几何 |
| `PreviewSceneView` | 这一秒观众结果 | 仅 `EvaluatedScene` |

选中态只影响时间线手柄/高亮，不改变「这一秒有哪些层」。

---

## 7. 边界规则

| 场景 | 期望 |
|---|---|
| 空时间线 | 0 层，不抛错；时间仍显示 Clock |
| 加片且 \(T\) 落在片内 | ≥ 1 层 |
| \(T\) 落在片外 | 0 层；`scene.time` 仍为当前秒 |
| `sourcePath === ""` | 未就绪占位，可继续操作 |
| seek 到另一秒 | `scene.time` 与 Clock 一致 |
| 撤销加片 | 层数回到撤销后求值结果 |
| 源文件边界 | `PreviewSceneView` 无 Store / Clock import |

---

## 8. 实现示意

```ts
// usePreviewScene.ts（结构）
export function usePreviewScene(clock = playbackClock) {
  const timeline = useTimelineStore();
  const project = useProjectStore();
  const { tracks, clips } = storeToRefs(timeline);
  const { assets } = storeToRefs(project);
  const { frame } = usePlaybackClockView(clock);

  const scene = computed(() => {
    void frame.value;
    void tracks.value;
    void clips.value;
    void assets.value;
    const snapshot = timeline.getSnapshot();
    return evaluateTimelineScene(
      { tracks: snapshot.tracks, clips: snapshot.clips, assets: assets.value },
      clock.getTime(),
    );
  });

  watch(clips, (next) => {
    const duration = next.reduce(
      (max, c) => Math.max(max, c.startTime + c.duration),
      0,
    );
    clock.setDuration(duration);
  }, { immediate: true, flush: "sync", deep: true });

  return { scene };
}
```

```vue
<!-- PreviewPanel：取景后下传 -->
<script setup lang="ts">
const { scene } = usePreviewScene();
</script>
<template>
  <PreviewSceneView :scene="scene" />
</template>
```

```vue
<!-- PreviewSceneView：只吃 scene -->
<script setup lang="ts">
import type { EvaluatedScene } from "@/types/scene";
defineProps<{ scene: EvaluatedScene }>();
</script>
```
