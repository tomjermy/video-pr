# Phase 1 — 求值器技术速查

> 本文只含：文件结构、输入输出字段、引用关系、侧别归属、求值公式、边界规则。

---

## 1. 文件结构

```text
src/core/evaluation/
├── evaluateTimelineScene.ts
└── __tests__/
    ├── evaluateTimelineScene.test.ts
    ├── fakeRendererBoundary.test.ts
    └── fixtures/fakeRenderer.ts

src/types/scene.ts                 # EvaluatedScene, EvaluatedLayer
src/core/__tests__/phase1Kernel.e2e.test.ts
```

| 文件 | 导出 |
|---|---|
| `evaluateTimelineScene.ts` | `evaluateTimelineScene` |
| `scene.ts` | `EvaluatedScene`, `EvaluatedLayer` |
| `fixtures/fakeRenderer.ts` | `renderScene` |

签名：

```ts
evaluateTimelineScene(
  input: { tracks: Track[]; clips: Clip[]; assets: MediaAsset[] },
  time: number,
): EvaluatedScene
```

纯函数。只吃普通数据 + `time`。不读 Store、时钟、磁盘；不改入参；不缓存上次结果。

---

## 2. 侧别与持久化

| 侧 | 内容 | 进 Document | 进 undo | 持有 |
|---|---|---|---|---|
| 作者 | `tracks`, `clips`, `assets` | 是 | 编排变更是 | Store 快照 |
| 会话 | 播放头 \(T\) | 否 | 否 | `PlaybackClock` |
| 观众 | `EvaluatedScene`, `EvaluatedLayer` | 否 | 否 | 瞬时返回值 |

```text
timeline.getSnapshot() → { tracks, clips, selection }
project.assets
clock.getTime() → T

evaluateTimelineScene({ tracks, clips, assets }, T) → EvaluatedScene
        │
        ▼
预览 / 导出 / renderScene(scene)
```

规则：

- `selection`、`zoom`、`scrollX`、`ui` 不进入求值输入。  
- 场景不进 Pinia，不落盘，不进历史栈。  
- 编排或 \(T\) 变化后，由调用方重新取快照再算。  
- 假渲染器只 import `@/types/scene` 的 `EvaluatedScene`。

调用方组装（内核测试路径）：

```text
snapshot = timeline.getSnapshot()
scene = evaluateTimelineScene(
  { tracks: snapshot.tracks, clips: snapshot.clips, assets: project.assets },
  clock.getTime(),
)
```

---

## 3. 字段表

### 输入 `input`

| 字段 | TS | 求值用途 |
|---|---|---|
| `tracks` | `Track[]` | 按 `id` 对齐 `clip.trackId`；数组下标参与 `zIndex` |
| `clips` | `Clip[]` | 候选层；数组顺序参与同轨叠层 |
| `assets` | `MediaAsset[]` | 按 `id` 对齐 `clip.mediaId`，写出 `sourcePath` |
| `time` | `number` | 求值时刻 \(T\) |

用到的作者字段：

| 来源 | 字段 | 作用 |
|---|---|---|
| `Track` | `id` | 匹配 `clip.trackId` |
| `Track` | `visible` | `false` → 该轨片段不出层 |
| `Track` | `type` | 画面轨 / 声音轨都可出层 |
| `Track` | `muted`, `locked`, `name` | 不参与出层判断 |
| `Clip` | `id` | → `layerId`、`clipId` |
| `Clip` | `trackId` | → 所属轨 |
| `Clip` | `mediaId` | → `mediaId`；查素材 |
| `Clip` | `startTime`, `duration` | 时间线占用区间 `[startTime, startTime + duration)` |
| `Clip` | `trimIn`, `trimOut` | 源内取样与 clamp |
| `MediaAsset` | `id` | 匹配 `clip.mediaId` |
| `MediaAsset` | `path` | → `sourcePath`；可 `""` |
| `MediaAsset` | `type`, `duration`, `width?`, `height?`, `size`, `name` | 不参与出层判断 |

### `EvaluatedScene`

| 字段 | TS | 来源 |
|---|---|---|
| `time` | `number` | 规范化后的 \(T\) |
| `duration` | `number` | `max(startTime + duration)`；无 clip → `0` |
| `layers` | `readonly EvaluatedLayer[]` | 该时刻活跃层；按 `zIndex` 升序，同分再按 `clipId` |

### `EvaluatedLayer`

| 字段 | TS | 来源 |
|---|---|---|
| `layerId` | `string` | `clip.id` |
| `clipId` | `string` | `clip.id` |
| `mediaId` | `string` | `clip.mediaId`（素材缺失时仍保留） |
| `sourcePath` | `string` | `asset.path`；缺失素材 → `""` |
| `zIndex` | `number` | `trackIndex * 1000 + sameTrackOrder` |
| `sourceTime` | `number` | clamp 后的源内时间 |
| `opacity` | `number` | 常量 `1` |

常量：`SAME_TRACK_Z_STRIDE = 1000`，`DEFAULT_OPACITY = 1`。

### `renderScene`

| 入 | 出 |
|---|---|
| `EvaluatedScene` | `{ layerCount: scene.layers.length, time: scene.time }` |

---

## 4. 引用关系

```text
Clip.trackId            ──► Track.id
Clip.mediaId            ──► MediaAsset.id
EvaluatedLayer.clipId   ──► Clip.id
EvaluatedLayer.layerId  ──► Clip.id
EvaluatedLayer.mediaId  ──► MediaAsset.id
EvaluatedLayer.sourcePath ← MediaAsset.path | ""
```

规则：

- 同一 `mediaId` 可对应多个活跃 `Clip`，各出一层。  
- 素材缺失或 `path === ""` 仍出层，`sourcePath = ""`。  
- `trackId` 找不到轨 → 该 clip 不出层。  
- 场景 `duration` 对全部 clips 取 `max(startTime + duration)`，含不可见轨上的片段；与当前 \(T\) 无关。  
- 显示方只读 `EvaluatedScene`，不回写时间线。

---

## 5. 求值公式

### 时间规范化

```text
safeTime = Number.isFinite(time) ? max(0, time) : 0
scene.time = safeTime
```

| 传入 `time` | `scene.time` | 层 |
|---|---|---|
| 有限且 \(\ge 0\) | 原值 | 按 `safeTime` 判定 |
| `NaN` / `±Infinity` | `0` | 按 \(T = 0\) 判定 |
| \(< 0\) | `0` | 按 \(T = 0\) 判定 |
| \(>\) 场景 `duration` | 原值（不 clamp 到总长） | 通常 `[]` |

### 场景总长

```text
duration = clips.length === 0
  ? 0
  : max(clip.startTime + clip.duration)   # 对全部 clips
```

空轨不贡献时长。总长与播放头无关。零时长 / 负时长 clip 仍计入 `startTime + duration`。

### 活跃判定

clip 出层，当且仅当同时满足：

```text
clip.duration > 0
track = tracks 中 id === clip.trackId 的项，且存在
track.visible !== false
clip.startTime ≤ T < clip.startTime + clip.duration
```

半开区间：含起点，不含终点。

| \(T\) 相对 clip（例：`startTime=10`, `duration=3`） | 出层 |
|---|---|
| `9.9` | 否 |
| `10` | 是；`sourceTime` 起点为 `trimIn` |
| `12` | 是 |
| `13` | 否 |
| 范围外 | 否；`scene.duration` 仍为整线长度 |

`layers = []` 表示该时刻无层，属正常结果。

### 源内时间

```text
raw = trimIn + (T - startTime)

upper = trimOut > trimIn
  ? max(trimIn, trimOut - Number.EPSILON)
  : trimIn

sourceTime = max(0, min(max(raw, trimIn), upper))
```

约束：

- 越出 `[trimIn, trimOut)` 时 clamp，层仍保留。  
- `trimOut <= trimIn` 时 `sourceTime` 收到 `trimIn`，再保证 \(\ge 0\)。  
- 结果永不小于 `0`（例如 `trimIn < 0` 且 \(T\) 在起点）。  
- clamp 只改取样时刻，不改出层与否。

例：`startTime=10`, `trimIn=5`, \(T=12\) → `sourceTime = 7`。

### 叠层

```text
trackIndex     = tracks 中该轨下标（从 0；查不到时用 0）
sameTrackOrder = 当前活跃且同 trackId 的 clips 中，按 clips 原序的序号（从 0）
zIndex         = trackIndex * 1000 + max(0, sameTrackOrder)
```

- `tracks` 越靠后，`zIndex` 越大。  
- 同轨重叠时，`clips` 中更靠后的活跃片段 `sameTrackOrder` 更大。  
- 该时刻未活跃的同轨片段不参与编号。  
- 输出按 `zIndex` 升序；相等时按 `clipId.localeCompare`。

例：`tracks = [v0, v1]`，\(T=1\) 时三层均活跃，clips 顺序为 `later-on-v0`, `first-on-v0`, `on-v1`：

```text
later-on-v0  → zIndex 0
first-on-v0  → zIndex 1
on-v1        → zIndex 1000
layers 顺序  → 同上
```

### 路径

| 情况 | `sourcePath` | 出层 |
|---|---|---|
| 找到素材且 `path !== ""` | `asset.path` | 是（若活跃） |
| 找到素材且 `path === ""` | `""` | 是（若活跃） |
| 找不到 `mediaId` | `""` | 是（若活跃） |
| 轨不可见 / 不在时间窗 / 轨缺失 / `duration <= 0` | — | 否 |

`isAssetPathReady`：`path.length > 0`。空路径留给显示方占位；求值器保留该层。

### 稳定性

同一 `input` + 同一 `time` 两次调用：深度相等，返回新对象与新 `layers` 数组。不改 `tracks` / `clips` / `assets`。

---

## 6. 实现示意

```ts
// evaluateTimelineScene.ts
const SAME_TRACK_Z_STRIDE = 1000;
const DEFAULT_OPACITY = 1;

export function evaluateTimelineScene(
  input: { tracks: Track[]; clips: Clip[]; assets: MediaAsset[] },
  time: number,
): EvaluatedScene {
  const safeTime = Number.isFinite(time) ? Math.max(0, time) : 0;
  const duration = computeTimelineDuration(input.clips);
  const assetById = new Map(input.assets.map((asset) => [asset.id, asset]));
  const trackIndexById = new Map(
    input.tracks.map((track, index) => [track.id, index]),
  );
  const trackById = new Map(input.tracks.map((track) => [track.id, track]));

  const active = input.clips.filter((clip) =>
    isClipActiveAt(clip, safeTime, trackById),
  );

  const layers: EvaluatedLayer[] = active.map((clip) => {
    const trackIndex = trackIndexById.get(clip.trackId) ?? 0;
    const sameTrackOrder = active
      .filter((other) => other.trackId === clip.trackId)
      .findIndex((other) => other.id === clip.id);
    const asset = assetById.get(clip.mediaId);

    return {
      layerId: clip.id,
      clipId: clip.id,
      mediaId: clip.mediaId,
      sourcePath: asset?.path ?? "",
      zIndex: trackIndex * SAME_TRACK_Z_STRIDE + Math.max(0, sameTrackOrder),
      sourceTime: resolveSourceTime(clip, safeTime),
      opacity: DEFAULT_OPACITY,
    };
  });

  layers.sort(
    (a, b) => a.zIndex - b.zIndex || a.clipId.localeCompare(b.clipId),
  );

  return { time: safeTime, duration, layers };
}
```

```ts
function computeTimelineDuration(clips: Clip[]): number {
  if (clips.length === 0) return 0;
  return clips.reduce(
    (max, clip) => Math.max(max, clip.startTime + clip.duration),
    0,
  );
}

function isClipActiveAt(
  clip: Clip,
  time: number,
  trackById: Map<string, Track>,
): boolean {
  if (clip.duration <= 0) return false;
  const track = trackById.get(clip.trackId);
  if (!track || track.visible === false) return false;
  return clip.startTime <= time && time < clip.startTime + clip.duration;
}

function resolveSourceTime(clip: Clip, time: number): number {
  const raw = clip.trimIn + (time - clip.startTime);
  const upper =
    clip.trimOut > clip.trimIn
      ? Math.max(clip.trimIn, clip.trimOut - Number.EPSILON)
      : clip.trimIn;
  return Math.max(0, Math.min(Math.max(raw, clip.trimIn), upper));
}
```

```ts
// scene.ts
export interface EvaluatedLayer {
  layerId: string;
  clipId: string;
  mediaId: string;
  sourcePath: string;
  zIndex: number;
  sourceTime: number;
  opacity: number;
}

export interface EvaluatedScene {
  time: number;
  duration: number;
  layers: readonly EvaluatedLayer[];
}
```

```ts
// fixtures/fakeRenderer.ts
import type { EvaluatedScene } from "@/types/scene";

export function renderScene(scene: EvaluatedScene): {
  layerCount: number;
  time: number;
} {
  return { layerCount: scene.layers.length, time: scene.time };
}
```
