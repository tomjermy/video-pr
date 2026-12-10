# Phase 1 — 类型骨架技术速查

> 本文只含：文件结构、实体字段、引用关系、侧别归属、求值公式。

---

## 1. 文件结构

```text
src/types/
├── media.ts       # MediaAsset, MediaType, isAssetPathReady
├── timeline.ts    # Track, Clip, TimelineSelection, TrackType
├── scene.ts       # EvaluatedScene, EvaluatedLayer
├── project.ts     # ProjectDocument, SCHEMA_VERSION
└── index.ts       # 再导出
```

| 文件 | 类型 |
|---|---|
| `media.ts` | `MediaAsset` |
| `timeline.ts` | `Track`, `Clip`, `TimelineSelection` |
| `scene.ts` | `EvaluatedScene`, `EvaluatedLayer` |
| `project.ts` | `ProjectDocument`, `SCHEMA_VERSION` |

---

## 2. 侧别与持久化

| 侧 | 类型 | 进 Document | 进 undo |
|---|---|---|---|
| 作者 | `MediaAsset`, `Track`, `Clip` | 是 | 是（编排变更） |
| 会话 | `TimelineSelection`, 播放头 \(T\), zoom/面板 | 否 | 选区建议否 |
| 观众 | `EvaluatedScene`, `EvaluatedLayer` | 否 | 否（瞬时求值） |

```text
ProjectDocument
  ├── assets: MediaAsset[]
  ├── tracks: Track[]
  └── clips: Clip[]          # 扁平；用 trackId / mediaId 挂靠

evaluate(snapshot, T) → EvaluatedScene
```

---

## 3. 字段表

### `MediaAsset`

| 字段 | TS | 说明 |
|---|---|---|
| `id` | `string` | 主键 |
| `name` | `string` | 展示名 |
| `path` | `string` | `""` = 未就绪；非空才可 IPC/解码 |
| `type` | `"video" \| "audio" \| "image"` | 媒体种类 |
| `duration` | `number` | 源时长（秒） |
| `width?` | `number` | 画幅；音频可缺 |
| `height?` | `number` | 画幅；音频可缺 |
| `size` | `number` | 字节数 |

Helper：`isAssetPathReady(asset) => asset.path.length > 0`

### `Track`

| 字段 | TS | 说明 |
|---|---|---|
| `id` | `string` | 主键 |
| `type` | `"video" \| "audio"` | 画轨 / 声轨 |
| `name` | `string` | 轨头文案 |
| `muted` | `boolean` | 轨级静音 |
| `locked` | `boolean` | 轨级锁定 |
| `visible` | `boolean` | 轨级可见 |

### `Clip`

| 字段 | TS | 说明 |
|---|---|---|
| `id` | `string` | 主键 |
| `trackId` | `string` | → `Track.id` |
| `mediaId` | `string` | → `MediaAsset.id` |
| `startTime` | `number` | 时间线起点（秒） |
| `duration` | `number` | 时间线占用长（秒） |
| `trimIn` | `number` | 源内入点（秒） |
| `trimOut` | `number` | 源内出点（秒） |

### `TimelineSelection`

| 字段 | TS | 说明 |
|---|---|---|
| `clipIds` | `string[]` | 当前选中片段；会话态 |

### `ProjectDocument`

| 字段 | TS | 说明 |
|---|---|---|
| `schemaVersion` | `typeof SCHEMA_VERSION` | 现为 `1` |
| `name` | `string` | 工程名 |
| `createdAt` | `string` | ISO |
| `updatedAt` | `string` | ISO |
| `assets` | `MediaAsset[]` | 素材库 |
| `tracks` | `Track[]` | 轨道 |
| `clips` | `Clip[]` | 片段（扁平） |

### `EvaluatedScene`

| 字段 | TS | 说明 |
|---|---|---|
| `time` | `number` | 求值时刻 \(T\) |
| `duration` | `number` | 时间线总长 |
| `layers` | `readonly EvaluatedLayer[]` | 该时刻参与合成的层 |

### `EvaluatedLayer`

| 字段 | TS | 说明 |
|---|---|---|
| `layerId` | `string` | 层 key（可异于 clipId） |
| `clipId` | `string` | → `Clip.id` |
| `mediaId` | `string` | → `MediaAsset.id` |
| `sourcePath` | `string` | 解析后的路径；可 `""` |
| `zIndex` | `number` | 叠层序 |
| `sourceTime` | `number` | 源内时间（秒） |
| `opacity` | `number` | 透明度 |

---

## 4. 引用关系

```text
Clip.trackId  ──► Track.id
Clip.mediaId  ──► MediaAsset.id
EvaluatedLayer.clipId   ──► Clip.id
EvaluatedLayer.mediaId  ──► MediaAsset.id
```

规则：

- 同一 `mediaId` 可对应多个 `Clip`。  
- 删 `Clip` 不默认删 `MediaAsset`。  
- Document 内引用须可解析（clip 的 track/media 都在同文档内）。

---

## 5. 求值公式

```text
若 startTime ≤ T < startTime + duration：
  sourceTime = trimIn + (T - startTime)
  → 产出一层 EvaluatedLayer
否则：
  该 Clip 不贡献层
```

约束（实现时写死并测）：`sourceTime` 与 `[trimIn, trimOut)` 的关系（clamp 或跳过，二选一）。

---

## 6. 实现示意

```ts
// media.ts
export type MediaType = "video" | "audio" | "image";

export interface MediaAsset {
  id: string;
  name: string;
  /** "" until ready; never pass to native IPC. */
  path: string;
  type: MediaType;
  duration: number;
  width?: number;
  height?: number;
  size: number;
}

export function isAssetPathReady(asset: MediaAsset): boolean {
  return asset.path.length > 0;
}
```

```ts
// timeline.ts
export type TrackType = "video" | "audio";

export interface Track {
  id: string;
  type: TrackType;
  name: string;
  muted: boolean;
  locked: boolean;
  visible: boolean;
}

export interface Clip {
  id: string;
  trackId: string;
  mediaId: string;
  startTime: number;
  duration: number;
  trimIn: number;
  trimOut: number;
}

export interface TimelineSelection {
  clipIds: string[];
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
// project.ts
export const SCHEMA_VERSION = 1 as const;

export interface ProjectDocument {
  schemaVersion: typeof SCHEMA_VERSION;
  name: string;
  createdAt: string;
  updatedAt: string;
  assets: MediaAsset[];
  tracks: Track[];
  clips: Clip[];
}
```
