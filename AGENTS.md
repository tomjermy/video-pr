# AGENTS.md — video-pr 不变量

个人桌面视频项目。栈：**pnpm + Vite + Vue 3 + TypeScript + Tauri 2**；客户端状态：**Pinia**。

本文只约束**结构与依赖**；具体功能另开变更实现。

## 目录结构

```
├── AGENTS.md
├── package.json
├── src/                      # Tier 1：Vue UI + 领域纯逻辑
│   ├── components/           # 仅 UI
│   ├── composables/          # 视图侧组合式函数
│   ├── stores/               # Pinia（按领域拆分）
│   ├── core/                 # 纯逻辑（无 Vue/Pinia/Tauri）
│   ├── workers/              # Tier 2：重 CPU（可空）
│   ├── services/             # IPC / 平台薄适配
│   ├── types/                # 跨层类型
│   └── i18n/                 # en + zh-CN
├── src-tauri/                # Tier 3：Rust / 媒体 / 磁盘
│   ├── src/commands/         # IPC 命令面
│   ├── src/engine/           # 媒体引擎（可空）
│   └── capabilities/         # 最小权限 ACL
├── tests/
├── scripts/
└── docs/engineering/
```

空目录用 `.gitkeep` 占位，便于纳入版本控制。

## Rules

### R1 — 分层落点

| 目录 | 放什么 | 不放什么 |
|------|--------|----------|
| `components/` | SFC / 展示与本地 UI 状态 | 业务权威状态、裸 `invoke` |
| `composables/` | 跨组件视图胶水（生命周期、订阅 store） | 纯领域变换、编解码 |
| `stores/` | Pinia 事实来源；**按领域多 store** | 单巨型全局 store 堆一切 |
| `core/` | 时钟、命令、求值、媒体契约等纯逻辑 | Vue / Pinia / `@tauri-apps/*` |
| `services/` | IPC / 平台 API 薄封装 | 领域规则、UI |
| `workers/` | 重 CPU（可延后） | UI、Pinia |
| `types/` | 跨层共享类型 | 运行时副作用 |
| `i18n/` | 文案目录 | 业务逻辑 |
| `commands/` | Tauri IPC handlers | 与 IPC 无关的大块引擎细节（放 `engine/`） |
| `engine/` | 解码 / 导出等原生能力 | 前端状态 |
| `capabilities/` | 最小权限；按需加权限 | 预开无关 FS/网络权限 |

### R2 — 依赖方向（只允许向下）

```
components   → composables, stores, i18n, types
composables  → stores, services, i18n, types
stores       → core, services, types
services     → @tauri-apps/*, types
core         → types only
workers      → core, types
```

违反即结构错误：例如 `core` import Vue；`components` 直接 `invoke`；`composables` 实现本属 `core` 的纯函数。

### R3 — `core` 纯度

- `src/core/**` 不得依赖 `vue`、`pinia`、`@tauri-apps/*`，也不得依赖 `components` / `stores` / `services` / `composables`。
- 领域状态更新优先不可变：输入不改，返回新值。

### R4 — Store 按领域拆分

- 新状态域 → `src/stores/` 下独立模块，不并进单一万能 store。
- 组件经 store / composable 读写权威状态，不另建平行全局状态。

### R5 — Composables vs Core

- 需要 Vue 生命周期、组件树或 store 订阅 → `composables/`。
- 与 UI 无关的纯变换 / 命令应用 → `core/`。

### R6 — 平台边界

- 前端只通过 `services/` 谈 Tauri；Rust IPC 落在 `commands/`，媒体能力落在 `engine/`。
- `capabilities/` 从最小集扩展，不为未实现功能预开权限。

### R7 — 延后与空目录

- `workers/`、`engine/` 可长期仅有 `.gitkeep`，直到有真实 CPU / 编解码需求。
- 有目录不等于必须实现功能；先遵守落点，再写代码。

### R8 — 源码注释语言

- `src/`、`src-tauri/` 中面向人的注释（`//`、`/* */`、JSDoc/`///`）使用**中文**。
- 标识符、类型名、公开 API 名、日志/协议字段等代码符号保持英文。
- UI 可见文案走 `i18n/`，不靠注释充当界面文案。

## 给 Agent 的执行提示

1. 改代码前先对照本文件的目录与 R2 依赖方向。
2. 新功能只加必要文件；不要为了「填满」空目录而造无用模块。
3. 结构约定见 OpenSpec change `architecture-baseline`；功能实现另开 change。
4. 新增或修改注释时遵守 R8（中文注释）。
