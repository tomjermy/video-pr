import { ref } from "vue";
import { AddAssetCommand } from "@/core/history/commands/AddAssetCommand";
import { t, type MessageKey } from "@/i18n";
import {
  fileToLocalDescriptor,
  importLocalFile,
  type ImportLocalFileErrorCode,
  type LocalFileDescriptor,
} from "@/services/media/importLocalFile";
import { useHistoryStore } from "@/stores/history";

const ERROR_KEYS: Record<ImportLocalFileErrorCode, MessageKey> = {
  unsupportedType: "editor.media.error.unsupportedType",
  invalidDuration: "editor.media.error.invalidDuration",
  durationReadFailed: "editor.media.error.durationReadFailed",
};

/**
 * 导入流水线：描述 / File → importLocalFile → AddAssetCommand
 */
export function useMediaImport() {
  const history = useHistoryStore();
  const importError = ref<string | null>(null);

  function clearImportError() {
    importError.value = null;
  }

  async function importFromDescriptor(
    descriptor: LocalFileDescriptor,
  ): Promise<boolean> {
    clearImportError();
    const result = await importLocalFile(descriptor);
    if (!result.ok) {
      importError.value = t(ERROR_KEYS[result.error]);
      return false;
    }

    history.execute(new AddAssetCommand(result.asset));
    return true;
  }

  async function importFromFile(file: File): Promise<boolean> {
    // 浏览器 File 通常没有绝对路径；用 object URL 作为本会话可加载标识。
    // 桌面壳若提供非标准 file.path，fileToLocalDescriptor 会优先采用。
    const probeUrl = URL.createObjectURL(file);
    const withPath = file as File & { path?: string };
    const hasNativePath =
      typeof withPath.path === "string" && withPath.path.length > 0;

    try {
      const descriptor = fileToLocalDescriptor(file, {
        path: hasNativePath ? withPath.path : probeUrl,
        probeUrl,
      });
      const ok = await importFromDescriptor(descriptor);
      if (!ok || hasNativePath) {
        URL.revokeObjectURL(probeUrl);
      }
      return ok;
    } catch (error) {
      URL.revokeObjectURL(probeUrl);
      throw error;
    }
  }

  return {
    importError,
    clearImportError,
    importFromDescriptor,
    importFromFile,
  };
}
