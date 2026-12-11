import React, { useMemo } from "react";
import { Check, Scissors, X } from "lucide-react";
import type {
  AppSettings,
  DownloadProgressEvent,
  LibraryItem,
  OutputFormat,
  VideoMetadata,
} from "../types";
import {
  QUALITY_OPTIONS,
  formatTime,
  getCategoryFolder,
  isValidYoutubeUrl,
  sanitizeFilename,
} from "../utils/format";
import { ClipRangeControl } from "./ClipRangeControl";

interface DownloadTabProps {
  settings: AppSettings;
  url: string;
  onUrlChange: (url: string) => void;
  onPasteClipboard: () => void;
  metadata: VideoMetadata | null;
  metadataLoading: boolean;
  metadataError: string | null;
  filename: string;
  onFilenameChange: (name: string) => void;
  selectedCategoryId: string;
  onSelectCategory: (catId: string) => void;
  onOpenNewCategory: () => void;
  format: OutputFormat;
  onFormatChange: (fmt: OutputFormat) => void;
  quality: string;
  onQualityChange: (q: string) => void;
  clipEnabled: boolean;
  onToggleClip: () => void;
  clipStartSec: number;
  clipEndSec: number;
  onClipRangeChange: (start: number, end: number) => void;
  downloadPhase: "ready" | "downloading" | "done";
  progress: DownloadProgressEvent | null;
  lastSavedItem: LibraryItem | null;
  onStartDownload: () => void;
  onCancelDownload: () => void;
  onOpenFile: (path: string) => void;
  onRevealFolder: (path: string) => void;
  onResetDone: () => void;
}

export const DownloadTab: React.FC<DownloadTabProps> = ({
  settings,
  url,
  onUrlChange,
  onPasteClipboard,
  metadata,
  metadataLoading,
  metadataError,
  filename,
  onFilenameChange,
  selectedCategoryId,
  onSelectCategory,
  onOpenNewCategory,
  format,
  onFormatChange,
  quality,
  onQualityChange,
  clipEnabled,
  onToggleClip,
  clipStartSec,
  clipEndSec,
  onClipRangeChange,
  downloadPhase,
  progress,
  lastSavedItem,
  onStartDownload,
  onCancelDownload,
  onOpenFile,
  onRevealFolder,
  onResetDone,
}) => {
  const selectedCategory = useMemo(
    () => settings.categories.find((c) => c.id === selectedCategoryId) || settings.categories[0],
    [settings.categories, selectedCategoryId]
  );

  const destFolder = useMemo(
    () => getCategoryFolder(settings, selectedCategory),
    [settings, selectedCategory]
  );

  const qualityChoices = QUALITY_OPTIONS[format];
  const validUrl = isValidYoutubeUrl(url);
  const clipDuration = Math.max(1, Math.round(clipEndSec - clipStartSec));
  const summaryText = `${selectedCategory?.name || "Default"} · ${format.toUpperCase()} ${quality}${
    clipEnabled ? ` · ${clipDuration} dtk` : ""
  }`;

  const previewTitle = metadataLoading
    ? "Mengambil info video..."
    : metadata
      ? metadata.title
      : url.trim()
        ? validUrl
          ? "Siap diunduh"
          : "Link belum dikenali"
        : "Tempel link YouTube untuk mulai";

  const previewSub = metadataError
    ? metadataError
    : metadata
      ? `${metadata.channel}${metadata.duration_sec ? ` · ${formatTime(metadata.duration_sec)}` : ""}`
      : url.trim()
        ? validUrl
          ? "Klik Download kapan saja atau tunggu metadata"
          : "Gunakan link youtube.com/watch, youtu.be, atau shorts"
        : "Ctrl+Shift+D otomatis membaca clipboard saat jendela dibuka";

  const pctValue = progress?.percent ?? 0;
  const statusLine = (() => {
    const label =
      progress?.phase === "moving"
        ? `Menyimpan ke ${selectedCategory?.name || "folder"}`
        : progress?.phase === "processing"
          ? progress.message || "Memotong & memproses"
          : clipEnabled
            ? "Mengunduh segmen"
            : "Mengunduh";
    const parts = [label];
    if (progress?.percent !== null && progress?.percent !== undefined) {
      parts.push(`${Math.round(progress.percent)}%`);
    }
    if (progress?.speed) parts.push(progress.speed);
    if (progress?.eta) parts.push(`ETA ${progress.eta}`);
    return parts.join(" · ");
  })();

  return (
    <section className="tab-panel" role="tabpanel">
      <div className="download-content">
        {/* Zone 1: Link & Unboxed Preview */}
        <div className="zone">
          <div className="url-field">
            <input
              type="url"
              className="text-input"
              placeholder="Tempel link YouTube..."
              value={url}
              onChange={(e) => onUrlChange(e.target.value)}
              autoComplete="off"
              spellCheck={false}
            />
            <button className="inline-text-btn" type="button" onClick={onPasteClipboard}>
              Tempel
            </button>
            {url && (
              <button
                className="inline-clear-btn"
                type="button"
                title="Bersihkan URL"
                aria-label="Bersihkan URL"
                onClick={() => onUrlChange("")}
              >
                <X size={14} strokeWidth={1.8} />
              </button>
            )}
          </div>

          <div className={`preview-strip${metadataLoading ? " is-loading" : ""}`}>
            <div className="preview-thumb">
              {metadata?.thumbnail_url ? (
                <img src={metadata.thumbnail_url} alt="" />
              ) : (
                <svg viewBox="0 0 160 90" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <linearGradient id="appleFallbackThumb" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#1e293b" />
                      <stop offset="100%" stopColor="#18181b" />
                    </linearGradient>
                  </defs>
                  <rect width="160" height="90" fill="url(#appleFallbackThumb)" />
                  <circle cx="128" cy="20" r="34" fill="rgba(10, 132, 255, 0.14)" />
                  <circle cx="32" cy="76" r="28" fill="rgba(94, 92, 230, 0.14)" />
                  <circle cx="80" cy="45" r="15" fill="rgba(255, 255, 255, 0.14)" />
                  <polygon points="75,38 88,45 75,52" fill="#ffffff" />
                </svg>
              )}
            </div>
            <div className="preview-meta-col">
              <h2 className="preview-title">{previewTitle}</h2>
              <p className={`preview-subtitle${metadataError ? " is-error" : ""}`}>{previewSub}</p>
            </div>
            <div className="preview-shimmer" aria-hidden="true" />
          </div>
        </div>

        {/* Zone 2: Filename & Category */}
        <div className="zone">
          <div className="field-group">
            <div className="field-head">
              <label className="field-label" htmlFor="filenameInput">
                Nama file
              </label>
              <span
                className="dest-path"
                title={`${destFolder}\\${sanitizeFilename(filename) || "video"}.${format}`}
              >
                {destFolder}
              </span>
            </div>
            <div className="filename-field">
              <input
                id="filenameInput"
                type="text"
                className="text-input filename-input"
                placeholder="Nama file sebelum didownload..."
                value={filename}
                onChange={(e) => onFilenameChange(e.target.value)}
                spellCheck={false}
              />
              <span className="ext-suffix">.{format}</span>
            </div>
          </div>

          <div className="field-group">
            <div className="field-head">
              <span className="field-label">Kategori</span>
            </div>
            <div className="category-row" role="radiogroup" aria-label="Pilih Kategori">
              {settings.categories.map((cat) => {
                const active = cat.id === selectedCategory?.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`cat-pill${active ? " is-active" : ""}`}
                    title={`Preset: ${cat.default_format.toUpperCase()} ${cat.default_quality}`}
                    onClick={() => onSelectCategory(cat.id)}
                  >
                    {cat.name}
                  </button>
                );
              })}
              <button
                type="button"
                className="cat-add-btn"
                title="Tambah kategori baru"
                aria-label="Tambah kategori baru"
                onClick={onOpenNewCategory}
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* Zone 3: Format, Quality & Potong */}
        <div className="zone">
          <div className="options-row">
            <div className="segmented" role="radiogroup" aria-label="Format Output">
              {(["mp4", "mp3", "wav"] as OutputFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  className={`seg-btn${format === fmt ? " is-active" : ""}`}
                  onClick={() => onFormatChange(fmt)}
                >
                  {fmt.toUpperCase()}
                </button>
              ))}
            </div>

            <select
              className="select-input quality-select"
              aria-label="Kualitas"
              value={quality}
              onChange={(e) => onQualityChange(e.target.value)}
            >
              {qualityChoices.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              className={`clip-toggle-btn${clipEnabled ? " is-active" : ""}`}
              aria-expanded={clipEnabled}
              aria-pressed={clipEnabled}
              onClick={onToggleClip}
            >
              <Scissors size={14} strokeWidth={1.7} />
              <span>Potong</span>
            </button>
          </div>

          <ClipRangeControl
            enabled={clipEnabled}
            maxDurationSec={metadata?.duration_sec || 180}
            startSec={clipStartSec}
            endSec={clipEndSec}
            onChange={onClipRangeChange}
          />
        </div>
      </div>

      {/* Footer (64px) */}
      <footer className="download-footer">
        {downloadPhase === "ready" && (
          <div className="footer-ready">
            <button
              type="button"
              className="primary-btn"
              disabled={!validUrl}
              onClick={onStartDownload}
            >
              <span className="primary-btn-label">Download</span>
              <span className="primary-btn-meta">
                <span>{summaryText}</span>
                <kbd className="btn-kbd">Enter</kbd>
              </span>
            </button>
          </div>
        )}

        {downloadPhase === "downloading" && (
          <div className="footer-progress">
            <div className="progress-line">
              <span className="progress-status">{statusLine}</span>
              <button type="button" className="quiet-btn" onClick={onCancelDownload}>
                Batal
              </button>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${pctValue}%` }} />
            </div>
          </div>
        )}

        {downloadPhase === "done" && lastSavedItem && (
          <div className="footer-done">
            <div className="done-summary">
              <span className="done-icon" aria-hidden="true">
                <Check size={15} strokeWidth={2.2} />
              </span>
              <span className="done-text">
                Tersimpan di {selectedCategory?.name} — {lastSavedItem.filename}.{lastSavedItem.format}
              </span>
            </div>
            <div className="done-actions">
              <button
                type="button"
                className="quiet-btn"
                onClick={() => onOpenFile(lastSavedItem.file_path)}
              >
                Putar
              </button>
              <button
                type="button"
                className="quiet-btn"
                onClick={() => onRevealFolder(lastSavedItem.file_path)}
              >
                Buka Folder
              </button>
              <button type="button" className="quiet-btn is-strong" onClick={onResetDone}>
                Selesai
              </button>
            </div>
          </div>
        )}
      </footer>
    </section>
  );
};
