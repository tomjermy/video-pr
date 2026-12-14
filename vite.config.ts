/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { fileURLToPath, URL } from "node:url";
import process from "node:process";
const host = process.env.TAURI_DEV_HOST;

// Vite 配置
export default defineConfig(() => ({
  plugins: [vue()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  // Vitest：采用 happy-dom 模拟浏览器环境
  test: {
    environment: "happy-dom",
  },

  // 以下为 Tauri 开发相关选项，仅在 `tauri dev` / `tauri build` 时生效
  //
  // 1. 避免 Vite 清屏遮住 Rust 报错
  clearScreen: false,
  // 2. Tauri 需要固定端口；端口被占用则直接失败
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      // 3. 忽略 src-tauri，避免与 Cargo 互相触发热更新
      ignored: ["**/src-tauri/**"],
    },
  },
}));
