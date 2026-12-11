import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import type { AppSettings, Category, EngineStatus, OutputFormat } from "../types";
import { QUALITY_OPTIONS, getCategoryFolder } from "../utils/format";

interface SettingsModalProps {
  open: boolean;
  focusNewCategory: boolean;
  settings: AppSettings;
  autostart: boolean;
  autostartBusy: boolean;
  engineStatus: EngineStatus | null;
  updatingYtdlp: boolean;
  onClose: () => void;
  onSaveSettings: (next: AppSettings) => void;
  onUpdateHotkey: (hotkey: string) => void;
  onToggleAutostart: (next: boolean) => void;
  onPickFolder: (defaultPath?: string) => Promise<string | null>;
  onUpdateYtdlp: () => void;
  onReinstallEngines: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  focusNewCategory,
  settings,
  autostart,
  autostartBusy,
  engineStatus,
  updatingYtdlp,
  onClose,
  onSaveSettings,
  onUpdateHotkey,
  onToggleAutostart,
  onPickFolder,
  onUpdateYtdlp,
  onReinstallEngines,
}) => {
  const [newName, setNewName] = useState("");
  const [newFormat, setNewFormat] = useState<OutputFormat>("mp4");
  const [newQuality, setNewQuality] = useState("1080p");
  const newCatInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open && focusNewCategory) {
      setTimeout(() => newCatInputRef.current?.focus(), 60);
    }
  }, [open, focusNewCategory]);

  if (!open) return null;

  const handleFormatChange = (fmt: OutputFormat) => {
    setNewFormat(fmt);
    const firstOpt = QUALITY_OPTIONS[fmt][0];
    if (firstOpt) setNewQuality(firstOpt.value);
  };

  const handleBrowseRoot = async () => {
    const picked = await onPickFolder(settings.root_dir);
    if (picked) {
      onSaveSettings({ ...settings, root_dir: picked });
    }
  };

  const handleSetCategoryFolder = async (cat: Category) => {
    if (cat.custom_folder) {
      const nextCats = settings.categories.map((c) =>
        c.id === cat.id ? { ...c, custom_folder: null } : c
      );
      onSaveSettings({ ...settings, categories: nextCats });
      return;
    }
    const picked = await onPickFolder(getCategoryFolder(settings, cat));
    if (picked) {
      const nextCats = settings.categories.map((c) =>
        c.id === cat.id ? { ...c, custom_folder: picked } : c
      );
      onSaveSettings({ ...settings, categories: nextCats });
    }
  };

  const handleDeleteCategory = (catId: string) => {
    if (settings.categories.length <= 1) return;
    onSaveSettings({
      ...settings,
      categories: settings.categories.filter((c) => c.id !== catId),
    });
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const id = `${trimmed.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`;
    const next: Category = {
      id,
      name: trimmed,
      default_format: newFormat,
      default_quality: newQuality,
      custom_folder: null,
    };
    onSaveSettings({
      ...settings,
      categories: [...settings.categories, next],
    });
    setNewName("");
  };

  const engineOk = Boolean(engineStatus?.ytdlp_ready && engineStatus?.ffmpeg_ready);
  const engineSummary = engineStatus
    ? `yt-dlp ${engineStatus.ytdlp_version || "not installed"}${
        engineStatus.update_available && engineStatus.ytdlp_latest_version
          ? ` (update ${engineStatus.ytdlp_latest_version} available)`
          : ""
      } · ffmpeg ${engineStatus.ffmpeg_version || "not installed"}`
    : "Checking engine status...";

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settingsTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h3 id="settingsTitle">Settings</h3>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close Settings"
            onClick={onClose}
          >
            <X size={15} strokeWidth={1.8} />
          </button>
        </div>

        <div className="modal-body">
          {/* General */}
          <div className="settings-section">
            <div className="settings-section-title">General</div>
            <div className="settings-inset-group">
              <div className="settings-row">
                <div className="settings-label">
                  <strong>Main Folder</strong>
                  <span>Default category destination</span>
                </div>
                <div className="settings-inline">
                  <input
                    type="text"
                    className="text-input settings-input"
                    value={settings.root_dir}
                    onChange={(e) =>
                      onSaveSettings({ ...settings, root_dir: e.target.value })
                    }
                  />
                  <button type="button" className="quiet-btn" onClick={handleBrowseRoot}>
                    Choose
                  </button>
                </div>
              </div>

              <div className="settings-row">
                <div className="settings-label">
                  <strong>Global Hotkey</strong>
                  <span>Quick open &amp; read clipboard</span>
                </div>
                <select
                  className="select-input settings-select"
                  value={settings.hotkey}
                  onChange={(e) => onUpdateHotkey(e.target.value)}
                >
                  <option value="Ctrl+Shift+D">Ctrl + Shift + D</option>
                  <option value="Ctrl+Alt+Y">Ctrl + Alt + Y</option>
                  <option value="Alt+Shift+D">Alt + Shift + D</option>
                </select>
              </div>

              <div className="settings-row">
                <div className="settings-label">
                  <strong>Start automatically in Tray</strong>
                  <span>Run silently in System Tray at Windows startup</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={autostart}
                  aria-label="Start automatically in Tray"
                  disabled={autostartBusy}
                  className={`apple-switch${autostart ? " is-on" : ""}`}
                  onClick={() => onToggleAutostart(!autostart)}
                >
                  <span className="apple-switch-thumb" />
                </button>
              </div>

              <div className="settings-row">
                <div className="settings-label">
                  <strong>Appearance</strong>
                  <span>Dark or Light</span>
                </div>
                <div className="segmented settings-seg">
                  <button
                    type="button"
                    className={`seg-btn${settings.theme === "dark" ? " is-active" : ""}`}
                    onClick={() => onSaveSettings({ ...settings, theme: "dark" })}
                  >
                    Dark
                  </button>
                  <button
                    type="button"
                    className={`seg-btn${settings.theme === "light" ? " is-active" : ""}`}
                    onClick={() => onSaveSettings({ ...settings, theme: "light" })}
                  >
                    Light
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Categories */}
          <div className="settings-section">
            <div className="settings-section-title">Categories &amp; Presets</div>
            <div className="settings-inset-group">
              {settings.categories.map((cat) => (
                <div key={cat.id} className="settings-row">
                  <div className="settings-cat-info">
                    <strong>
                      {cat.name} · {cat.default_format.toUpperCase()} {cat.default_quality}
                    </strong>
                    <span>{getCategoryFolder(settings, cat)}</span>
                  </div>
                  <div className="settings-inline">
                    <button
                      type="button"
                      className="quiet-btn"
                      onClick={() => handleSetCategoryFolder(cat)}
                    >
                      {cat.custom_folder ? "Reset Folder" : "Custom Folder"}
                    </button>
                    {settings.categories.length > 1 && (
                      <button
                        type="button"
                        className="lib-icon-btn is-danger"
                        title="Delete category"
                        onClick={() => handleDeleteCategory(cat.id)}
                      >
                        <X size={14} strokeWidth={1.8} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <form className="add-cat-form" onSubmit={handleAddCategory}>
              <input
                ref={newCatInputRef}
                type="text"
                className="text-input settings-input"
                placeholder="New category name..."
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
              />
              <select
                className="select-input settings-select-sm"
                value={newFormat}
                onChange={(e) => handleFormatChange(e.target.value as OutputFormat)}
              >
                <option value="mp4">MP4</option>
                <option value="mp3">MP3</option>
                <option value="wav">WAV</option>
              </select>
              <select
                className="select-input settings-select-sm"
                value={newQuality}
                onChange={(e) => setNewQuality(e.target.value)}
              >
                {QUALITY_OPTIONS[newFormat].map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.value}
                  </option>
                ))}
              </select>
              <button type="submit" className="quiet-btn is-strong">
                Add
              </button>
            </form>
          </div>

          {/* Engine */}
          <div className="settings-section">
            <div className="settings-section-title">Engine</div>
            <div className="settings-inset-group">
              <div className="settings-row">
                <div className="engine-status">
                  <span className={`engine-dot${engineOk ? "" : " is-missing"}`} />
                  <div>
                    <strong>yt-dlp &amp; ffmpeg</strong>
                    <span>{engineSummary}</span>
                  </div>
                </div>
                <div className="settings-inline">
                  <button
                    type="button"
                    className="quiet-btn"
                    disabled={updatingYtdlp}
                    onClick={onUpdateYtdlp}
                  >
                    {updatingYtdlp ? "Updating..." : "Update yt-dlp"}
                  </button>
                  <button type="button" className="quiet-btn" onClick={onReinstallEngines}>
                    Reinstall Engines
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
