import React, { useCallback, useEffect, useRef, useState } from "react";
import { Minus, Settings, X } from "lucide-react";
import { api } from "./api";
import logoUrl from "./assets/logo.png";
import { DownloadTab } from "./components/DownloadTab";
import { EngineSetupModal } from "./components/EngineSetupModal";
import { LibraryTab } from "./components/LibraryTab";
import { SettingsModal } from "./components/SettingsModal";
import type {
  AppSettings,
  DownloadProgressEvent,
  EngineSetupProgressEvent,
  EngineStatus,
  LibraryItem,
  OutputFormat,
  VideoMetadata,
} from "./types";
import { QUALITY_OPTIONS, isValidYoutubeUrl } from "./utils/format";

const DEFAULT_SETTINGS: AppSettings = {
  root_dir: "D:\\Videos\\YTDown",
  hotkey: "Ctrl+Shift+D",
  theme: "dark",
  last_ytdlp_check: null,
  categories: [
    { id: "meme", name: "Meme", default_format: "mp4", default_quality: "720p", custom_folder: null },
    {
      id: "reference",
      name: "Reference",
      default_format: "mp4",
      default_quality: "1080p",
      custom_folder: null,
    },
    {
      id: "music",
      name: "Music",
      default_format: "mp3",
      default_quality: "320kbps",
      custom_folder: null,
    },
    {
      id: "sfx",
      name: "SFX",
      default_format: "wav",
      default_quality: "Lossless WAV",
      custom_folder: null,
    },
  ],
};

export const App: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [activeTab, setActiveTab] = useState<"download" | "library">("download");

  // Download state
  const [url, setUrl] = useState("");
  const [metadata, setMetadata] = useState<VideoMetadata | null>(null);
  const [metadataLoading, setMetadataLoading] = useState(false);
  const [metadataError, setMetadataError] = useState<string | null>(null);
  const [filename, setFilename] = useState("");
  const filenameEditedRef = useRef(false);

  const [selectedCategoryId, setSelectedCategoryId] = useState("meme");
  const [format, setFormat] = useState<OutputFormat>("mp4");
  const [quality, setQuality] = useState("720p");

  const [clipEnabled, setClipEnabled] = useState(false);
  const [clipStartSec, setClipStartSec] = useState(10);
  const [clipEndSec, setClipEndSec] = useState(15);

  const [downloadPhase, setDownloadPhase] = useState<"ready" | "downloading" | "done">("ready");
  const [downloadProgress, setDownloadProgress] = useState<DownloadProgressEvent | null>(null);
  const [lastSavedItem, setLastSavedItem] = useState<LibraryItem | null>(null);

  // Library state
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>([]);

  // Engine & Modals
  const [engineStatus, setEngineStatus] = useState<EngineStatus | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupRunning, setSetupRunning] = useState(false);
  const [setupProgress, setSetupProgress] = useState<EngineSetupProgressEvent | null>(null);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [updatingYtdlp, setUpdatingYtdlp] = useState(false);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [focusNewCategory, setFocusNewCategory] = useState(false);
  const [autostart, setAutostart] = useState(false);
  const [autostartBusy, setAutostartBusy] = useState(false);

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastClipboardUrlRef = useRef<string>("");

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  // Theme sync
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", settings.theme || "dark");
  }, [settings.theme]);

  const loadLibrary = useCallback(async () => {
    try {
      const items = await api.listLibrary();
      setLibraryItems(items);
    } catch {
      // ignore on early boot
    }
  }, []);

  const runEngineSetup = useCallback(
    async (forceReinstall = false) => {
      setSetupOpen(true);
      setSetupRunning(true);
      setSetupError(null);
      setSetupProgress({ step: "Starting engine download...", percent: 2, done: false, error: null });
      try {
        const status = await api.setupEngines(forceReinstall);
        setEngineStatus(status);
        setSetupRunning(false);
        setSetupOpen(false);
        showToast("Engines ready");
      } catch (err) {
        setSetupRunning(false);
        setSetupError(String(err));
      }
    },
    [showToast]
  );

  const checkClipboardAndFill = useCallback(async () => {
    const clip = (await api.readClipboardText()).trim();
    if (!clip || !isValidYoutubeUrl(clip)) return;
    if (clip === lastClipboardUrlRef.current) return;

    lastClipboardUrlRef.current = clip;
    filenameEditedRef.current = false;
    setUrl(clip);
    setDownloadPhase("ready");
    setActiveTab("download");
    showToast("YouTube URL detected from clipboard");
  }, [showToast]);

  // Initial Boot
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const loaded = await api.getSettings();
        if (!mounted) return;
        setSettings(loaded);
        if (loaded.categories.length > 0) {
          const first = loaded.categories[0];
          setSelectedCategoryId(first.id);
          setFormat(first.default_format);
          setQuality(first.default_quality);
        }
      } catch {
        // fallback defaults
      }

      await loadLibrary();

      try {
        const auto = await api.getAutostart();
        if (mounted) setAutostart(auto);
      } catch {
        // ignore
      }

      try {
        const status = await api.getEngineStatus();
        if (!mounted) return;
        setEngineStatus(status);
        if (!status.ytdlp_ready || !status.ffmpeg_ready) {
          void runEngineSetup(false);
        } else {
          api
            .checkYtdlpUpdate(false)
            .then((updated) => {
              if (mounted) setEngineStatus(updated);
            })
            .catch(() => {});
        }
      } catch {
        // ignore
      }

      await checkClipboardAndFill();
    })();

    return () => {
      mounted = false;
    };
  }, [checkClipboardAndFill, loadLibrary, runEngineSetup]);

  // Tauri Event Listeners
  useEffect(() => {
    const unlisteners: Array<() => void> = [];
    void api
      .onWindowActivated(() => {
        void checkClipboardAndFill();
      })
      .then((u) => unlisteners.push(u));

    void api
      .onDownloadProgress((evt) => {
        setDownloadProgress(evt);
      })
      .then((u) => unlisteners.push(u));

    void api
      .onEngineSetupProgress((evt) => {
        setSetupProgress(evt);
      })
      .then((u) => unlisteners.push(u));

    return () => {
      unlisteners.forEach((u) => u());
    };
  }, [checkClipboardAndFill]);

  // Debounced Metadata Fetch on URL change
  useEffect(() => {
    const trimmed = url.trim();
    if (!trimmed) {
      setMetadata(null);
      setMetadataError(null);
      setMetadataLoading(false);
      return;
    }
    if (!isValidYoutubeUrl(trimmed)) {
      setMetadata(null);
      setMetadataError(null);
      setMetadataLoading(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setMetadataLoading(true);
      setMetadataError(null);
      try {
        const meta = await api.fetchMetadata(trimmed);
        if (cancelled) return;
        setMetadata(meta);
        setMetadataLoading(false);
        if (!filenameEditedRef.current) {
          setFilename(meta.sanitized_title);
        }
        if (meta.duration_sec && meta.duration_sec > 1) {
          const start = Math.min(10, Math.floor(meta.duration_sec * 0.1));
          const end = Math.min(Math.floor(meta.duration_sec), start + 5);
          setClipStartSec(start);
          setClipEndSec(Math.max(start + 1, end));
        }
      } catch (err) {
        if (cancelled) return;
        setMetadataLoading(false);
        setMetadataError(String(err));
      }
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [url]);

  const handleSelectCategory = (catId: string) => {
    setSelectedCategoryId(catId);
    const cat = settings.categories.find((c) => c.id === catId);
    if (cat) {
      setFormat(cat.default_format);
      setQuality(cat.default_quality);
    }
  };

  const handleFormatChange = (fmt: OutputFormat) => {
    setFormat(fmt);
    const opts = QUALITY_OPTIONS[fmt];
    if (!opts.some((o) => o.value === quality) && opts.length > 0) {
      setQuality(opts[0].value);
    }
  };

  const handleStartDownload = useCallback(async () => {
    if (downloadPhase === "downloading") return;
    if (!isValidYoutubeUrl(url)) {
      showToast("Enter a valid YouTube link");
      return;
    }
    if (clipEnabled && clipEndSec <= clipStartSec) {
      showToast("Clip end time must be after start time");
      return;
    }

    setDownloadPhase("downloading");
    setDownloadProgress({
      phase: "downloading",
      percent: 0,
      speed: null,
      eta: null,
      message: clipEnabled ? "Downloading segment..." : "Starting download...",
    });

    try {
      const saved = await api.startDownload({
        url: url.trim(),
        filename: filename.trim() || metadata?.sanitized_title || "video",
        category_id: selectedCategoryId,
        format,
        quality,
        clip: clipEnabled ? { start_sec: clipStartSec, end_sec: clipEndSec } : null,
      });
      setLastSavedItem(saved);
      setDownloadPhase("done");
      await loadLibrary();
    } catch (err) {
      setDownloadPhase("ready");
      showToast(String(err));
    }
  }, [
    clipEnabled,
    clipEndSec,
    clipStartSec,
    downloadPhase,
    filename,
    format,
    loadLibrary,
    metadata?.sanitized_title,
    quality,
    selectedCategoryId,
    showToast,
    url,
  ]);

  const handleCancelDownload = async () => {
    try {
      await api.cancelDownload();
      setDownloadPhase("ready");
      showToast("Download canceled");
    } catch (err) {
      showToast(String(err));
    }
  };

  const handleSaveSettings = async (next: AppSettings) => {
    setSettings(next);
    if (!next.categories.some((c) => c.id === selectedCategoryId) && next.categories.length > 0) {
      setSelectedCategoryId(next.categories[0].id);
    }
    try {
      await api.saveSettings(next);
    } catch (err) {
      showToast(String(err));
    }
  };

  const handleUpdateHotkey = async (hotkey: string) => {
    try {
      const updated = await api.updateHotkey(hotkey);
      setSettings(updated);
      showToast(`Hotkey changed to ${hotkey}`);
    } catch (err) {
      showToast(String(err));
    }
  };

  const handleToggleAutostart = async (next: boolean) => {
    setAutostartBusy(true);
    try {
      const res = await api.setAutostart(next);
      setAutostart(res);
      showToast(res ? "Tray auto-start enabled" : "Tray auto-start disabled");
    } catch (err) {
      showToast(String(err));
    } finally {
      setAutostartBusy(false);
    }
  };

  const handleUpdateYtdlp = async () => {
    setUpdatingYtdlp(true);
    try {
      const status = await api.updateYtdlp();
      setEngineStatus(status);
      showToast(`yt-dlp updated (${status.ytdlp_version || "latest"})`);
    } catch (err) {
      showToast(String(err));
    } finally {
      setUpdatingYtdlp(false);
    }
  };

  const handlePasteClipboard = async () => {
    const clip = (await api.readClipboardText()).trim();
    if (!clip) {
      showToast("Clipboard is empty");
      return;
    }
    lastClipboardUrlRef.current = clip;
    filenameEditedRef.current = false;
    setUrl(clip);
    setDownloadPhase("ready");
  };

  // Global Keyboard Shortcuts (Tab switcher, Esc hide, Enter download)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Tab" && !settingsOpen && !setupOpen) {
        e.preventDefault();
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        setActiveTab((prev) => (prev === "download" ? "library" : "download"));
        return;
      }

      if (e.key === "Escape") {
        if (setupOpen && !setupRunning) {
          setSetupOpen(false);
          return;
        }
        if (settingsOpen) {
          setSettingsOpen(false);
          setFocusNewCategory(false);
          return;
        }
        void api.hideWindow();
        return;
      }

      if (
        e.key === "Enter" &&
        activeTab === "download" &&
        !settingsOpen &&
        !setupOpen &&
        document.activeElement?.tagName !== "BUTTON" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        e.preventDefault();
        void handleStartDownload();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeTab, handleStartDownload, settingsOpen, setupOpen, setupRunning]);

  return (
    <main className="app-window" role="application" aria-label="YTDown">
      {/* Apple 3-column Titlebar (no app name, draggable) */}
      <header className="titlebar" data-tauri-drag-region>
        <div className="titlebar-left" data-tauri-drag-region>
          <span className="titlebar-brand-tile" data-tauri-drag-region>
            <img src={logoUrl} alt="" />
          </span>
        </div>

        <div className="titlebar-center">
          <nav className="title-segmented" role="tablist" aria-label="Main Navigation">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "download"}
              className={`title-seg-btn${activeTab === "download" ? " is-active" : ""}`}
              onClick={() => setActiveTab("download")}
            >
              Download
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "library"}
              className={`title-seg-btn${activeTab === "library" ? " is-active" : ""}`}
              onClick={() => setActiveTab("library")}
            >
              Library
              <span className="tab-count">{libraryItems.length}</span>
            </button>
          </nav>
          <kbd className="tab-hint-kbd" title="Press Tab to switch views">
            Tab
          </kbd>
        </div>

        <div className="titlebar-right">
          <button
            type="button"
            className="icon-btn"
            title="Settings"
            aria-label="Settings"
            onClick={() => {
              setFocusNewCategory(false);
              setSettingsOpen(true);
              void api.getAutostart().then(setAutostart).catch(() => {});
            }}
          >
            <Settings size={16} strokeWidth={1.6} />
            {engineStatus?.update_available && (
              <span className="update-dot" title="yt-dlp update available" />
            )}
          </button>

          <span className="win-sep" aria-hidden="true" />

          <button
            type="button"
            className="icon-btn"
            title="Minimize to Tray (Esc)"
            aria-label="Minimize to Tray"
            onClick={() => void api.hideWindow()}
          >
            <Minus size={14} strokeWidth={1.8} />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn-close"
            title="Close to Tray (Esc)"
            aria-label="Close to Tray"
            onClick={() => void api.hideWindow()}
          >
            <X size={14} strokeWidth={1.8} />
          </button>
        </div>
      </header>

      <div className="app-body">
        {activeTab === "download" ? (
          <DownloadTab
            settings={settings}
            url={url}
            onUrlChange={(nextUrl) => {
              setUrl(nextUrl);
              if (downloadPhase === "done") setDownloadPhase("ready");
            }}
            onPasteClipboard={() => void handlePasteClipboard()}
            metadata={metadata}
            metadataLoading={metadataLoading}
            metadataError={metadataError}
            filename={filename}
            onFilenameChange={(val) => {
              filenameEditedRef.current = true;
              setFilename(val);
            }}
            selectedCategoryId={selectedCategoryId}
            onSelectCategory={handleSelectCategory}
            onOpenNewCategory={() => {
              setFocusNewCategory(true);
              setSettingsOpen(true);
            }}
            format={format}
            onFormatChange={handleFormatChange}
            quality={quality}
            onQualityChange={setQuality}
            clipEnabled={clipEnabled}
            onToggleClip={() => setClipEnabled((p) => !p)}
            clipStartSec={clipStartSec}
            clipEndSec={clipEndSec}
            onClipRangeChange={(s, e) => {
              setClipStartSec(s);
              setClipEndSec(e);
            }}
            downloadPhase={downloadPhase}
            progress={downloadProgress}
            lastSavedItem={lastSavedItem}
            onStartDownload={() => void handleStartDownload()}
            onCancelDownload={() => void handleCancelDownload()}
            onOpenFile={(p) => {
              void api.openFile(p).catch((e) => showToast(String(e)));
            }}
            onRevealFolder={(p) => {
              void api.revealInExplorer(p).catch((e) => showToast(String(e)));
            }}
            onResetDone={() => setDownloadPhase("ready")}
          />
        ) : (
          <LibraryTab
            items={libraryItems}
            categories={settings.categories}
            onPlay={(p) => {
              void api.openFile(p).catch((e) => showToast(String(e)));
            }}
            onReveal={(p) => {
              void api.revealInExplorer(p).catch((e) => showToast(String(e)));
            }}
            onMoveCategory={(itemId, targetCatId) => {
              void api
                .moveLibraryItemCategory(itemId, targetCatId)
                .then((updated) => {
                  setLibraryItems((prev) =>
                    prev.map((it) => (it.id === itemId ? updated : it))
                  );
                  const targetName =
                    settings.categories.find((c) => c.id === targetCatId)?.name || targetCatId;
                  showToast(`Moved to ${targetName}`);
                })
                .catch((e) => showToast(String(e)));
            }}
            onDelete={(itemId, delFile) => {
              void api
                .deleteLibraryItem(itemId, delFile)
                .then(() => {
                  setLibraryItems((prev) => prev.filter((it) => it.id !== itemId));
                  showToast("Removed from Library");
                })
                .catch((e) => showToast(String(e)));
            }}
          />
        )}
      </div>

      <SettingsModal
        open={settingsOpen}
        focusNewCategory={focusNewCategory}
        settings={settings}
        autostart={autostart}
        autostartBusy={autostartBusy}
        engineStatus={engineStatus}
        updatingYtdlp={updatingYtdlp}
        onClose={() => {
          setSettingsOpen(false);
          setFocusNewCategory(false);
        }}
        onSaveSettings={(next) => void handleSaveSettings(next)}
        onUpdateHotkey={(hk) => void handleUpdateHotkey(hk)}
        onToggleAutostart={(next) => void handleToggleAutostart(next)}
        onPickFolder={api.pickFolder}
        onUpdateYtdlp={() => void handleUpdateYtdlp()}
        onReinstallEngines={() => {
          setSettingsOpen(false);
          void runEngineSetup(true);
        }}
      />

      <EngineSetupModal
        open={setupOpen}
        running={setupRunning}
        progress={setupProgress}
        error={setupError}
        onStart={() => void runEngineSetup(false)}
        onClose={() => setSetupOpen(false)}
      />

      {toastMsg && (
        <div className="toast" role="status" aria-live="polite">
          {toastMsg}
        </div>
      )}
    </main>
  );
};

export default App;
