import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { readText } from "@tauri-apps/plugin-clipboard-manager";
import { open } from "@tauri-apps/plugin-dialog";
import type {
  AppSettings,
  DownloadProgressEvent,
  DownloadRequest,
  EngineSetupProgressEvent,
  EngineStatus,
  LibraryItem,
  VideoMetadata,
} from "./types";

export const api = {
  getSettings: () => invoke<AppSettings>("get_settings"),
  saveSettings: (settings: AppSettings) => invoke<AppSettings>("save_settings", { settings }),
  updateHotkey: (hotkey: string) => invoke<AppSettings>("update_hotkey", { hotkey }),
  hideWindow: () => invoke<void>("hide_window"),
  getAutostart: () => invoke<boolean>("get_autostart"),
  setAutostart: (enabled: boolean) => invoke<boolean>("set_autostart", { enabled }),

  getEngineStatus: () => invoke<EngineStatus>("get_engine_status"),
  checkYtdlpUpdate: (force: boolean) => invoke<EngineStatus>("check_ytdlp_update", { force }),
  setupEngines: (forceReinstall = false) =>
    invoke<EngineStatus>("setup_engines", { forceReinstall }),
  updateYtdlp: () => invoke<EngineStatus>("update_ytdlp"),

  fetchMetadata: (url: string) => invoke<VideoMetadata>("fetch_metadata", { url }),
  startDownload: (request: DownloadRequest) => invoke<LibraryItem>("start_download", { request }),
  cancelDownload: () => invoke<void>("cancel_download"),

  listLibrary: () => invoke<LibraryItem[]>("list_library"),
  revealInExplorer: (filePath: string) => invoke<void>("reveal_in_explorer", { filePath }),
  openFile: (filePath: string) => invoke<void>("open_file", { filePath }),
  moveLibraryItemCategory: (itemId: string, targetCategoryId: string) =>
    invoke<LibraryItem>("move_library_item_category", { itemId, targetCategoryId }),
  deleteLibraryItem: (itemId: string, deleteFileFromDisk: boolean) =>
    invoke<void>("delete_library_item", { itemId, deleteFileFromDisk }),

  readClipboardText: async (): Promise<string> => {
    try {
      const text = await readText();
      return text || "";
    } catch {
      return "";
    }
  },

  pickFolder: async (defaultPath?: string): Promise<string | null> => {
    const selected = await open({
      directory: true,
      multiple: false,
      defaultPath,
    });
    return typeof selected === "string" ? selected : null;
  },

  onWindowActivated: (cb: () => void): Promise<UnlistenFn> => listen("window:activated", cb),
  onDownloadProgress: (cb: (evt: DownloadProgressEvent) => void): Promise<UnlistenFn> =>
    listen<DownloadProgressEvent>("download:progress", (e) => cb(e.payload)),
  onEngineSetupProgress: (cb: (evt: EngineSetupProgressEvent) => void): Promise<UnlistenFn> =>
    listen<EngineSetupProgressEvent>("engine:setup-progress", (e) => cb(e.payload)),
};
