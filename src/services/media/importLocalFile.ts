import type { MediaAsset, MediaType } from "@/types";

/** 图片默认时长（秒） */
export const IMAGE_DEFAULT_DURATION_SECONDS = 5;

const VIDEO_EXTENSIONS = new Set(["mp4", "mov", "webm", "mkv"]);
const AUDIO_EXTENSIONS = new Set(["mp3", "wav", "aac", "m4a"]);
const IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "webp", "gif"]);

/** 导入适配器给出的本地文件描述 */
export interface LocalFileDescriptor {
  name: string;
  size: number;
  mimeType?: string;
  path?: string;
  duration?: number;
  width?: number;
  height?: number;
  probeUrl?: string;
}

export type ImportLocalFileErrorCode =
  "unsupportedType" | "invalidDuration" | "durationReadFailed";

export type ImportLocalFileResult =
  | { ok: true; asset: MediaAsset }
  | { ok: false; error: ImportLocalFileErrorCode };

function createAssetId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `media-${crypto.randomUUID()}`;
  }
  return `media-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  if (dot < 0 || dot === name.length - 1) return "";
  return name.slice(dot + 1).toLowerCase();
}

/** 由扩展名或 MIME 映射素材类型；无法映射则返回 null */
export function resolveMediaType(
  name: string,
  mimeType?: string,
): MediaType | null {
  const ext = extensionOf(name);
  if (VIDEO_EXTENSIONS.has(ext)) return "video";
  if (AUDIO_EXTENSIONS.has(ext)) return "audio";
  if (IMAGE_EXTENSIONS.has(ext)) return "image";

  if (mimeType) {
    if (mimeType.startsWith("video/")) return "video";
    if (mimeType.startsWith("audio/")) return "audio";
    if (mimeType.startsWith("image/")) return "image";
  }

  return null;
}

function isPositiveFinite(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

function readMediaMetadata(
  probeUrl: string,
  type: "video" | "audio",
): Promise<{ duration: number; width?: number; height?: number }> {
  return new Promise((resolve, reject) => {
    const element =
      type === "video"
        ? document.createElement("video")
        : document.createElement("audio");

    element.preload = "metadata";

    const cleanup = () => {
      element.removeAttribute("src");
      element.load();
      element.onloadedmetadata = null;
      element.onerror = null;
    };

    element.onloadedmetadata = () => {
      const duration = element.duration;
      const width =
        type === "video" ? (element as HTMLVideoElement).videoWidth : undefined;
      const height =
        type === "video"
          ? (element as HTMLVideoElement).videoHeight
          : undefined;
      cleanup();

      if (!isPositiveFinite(duration)) {
        reject(new Error("invalid duration"));
        return;
      }

      resolve({
        duration,
        width: width && width > 0 ? width : undefined,
        height: height && height > 0 ? height : undefined,
      });
    };

    element.onerror = () => {
      cleanup();
      reject(new Error("media load failed"));
    };

    element.src = probeUrl;
  });
}

/**
 * 将本地文件描述转为 MediaAsset 草稿，成功后由调用方执行 AddAssetCommand
 */
export async function importLocalFile(
  descriptor: LocalFileDescriptor,
): Promise<ImportLocalFileResult> {
  const type = resolveMediaType(descriptor.name, descriptor.mimeType);
  if (!type) {
    return { ok: false, error: "unsupportedType" };
  }

  let duration: number;
  let width = descriptor.width;
  let height = descriptor.height;

  if (type === "image") {
    duration = IMAGE_DEFAULT_DURATION_SECONDS;
  } else if (descriptor.duration !== undefined) {
    if (!isPositiveFinite(descriptor.duration)) {
      return { ok: false, error: "invalidDuration" };
    }
    duration = descriptor.duration;
  } else if (descriptor.probeUrl) {
    try {
      const meta = await readMediaMetadata(descriptor.probeUrl, type);
      duration = meta.duration;
      width = width ?? meta.width;
      height = height ?? meta.height;
    } catch {
      return { ok: false, error: "durationReadFailed" };
    }
  } else {
    return { ok: false, error: "durationReadFailed" };
  }

  if (!isPositiveFinite(duration)) {
    return { ok: false, error: "invalidDuration" };
  }

  const asset: MediaAsset = {
    id: createAssetId(),
    name: descriptor.name,
    // 真实路径由适配器填入；拿不到则为 ""（未就绪，不得当可打开路径用）
    path: descriptor.path ?? "",
    type,
    duration,
    size: descriptor.size,
  };

  if (type !== "audio") {
    if (width !== undefined && width > 0) asset.width = width;
    if (height !== undefined && height > 0) asset.height = height;
  }

  return { ok: true, asset };
}

/**
 * 浏览器 / 桌面 File → 描述。
 * Chromium/Electron 可能提供非标准 path；否则 path 为空，由上层决定是否写入本会话标识。
 */
export function fileToLocalDescriptor(
  file: File,
  options?: { path?: string; probeUrl?: string },
): LocalFileDescriptor {
  const withPath = file as File & { path?: string };
  const nativePath =
    typeof withPath.path === "string" && withPath.path.length > 0
      ? withPath.path
      : undefined;

  return {
    name: file.name,
    size: file.size,
    mimeType: file.type || undefined,
    path: options?.path ?? nativePath,
    probeUrl: options?.probeUrl,
  };
}
