import type { AppSettings, Category, OutputFormat } from "../types";

export const QUALITY_OPTIONS: Record<OutputFormat, Array<{ value: string; label: string }>> = {
  mp4: [
    { value: "best", label: "Best (Otomatis Terbaik)" },
    { value: "2160p", label: "4K (2160p)" },
    { value: "1440p", label: "1440p" },
    { value: "1080p", label: "1080p (H.264)" },
    { value: "720p", label: "720p (H.264)" },
    { value: "480p", label: "480p (H.264)" },
    { value: "360p", label: "360p (H.264)" },
  ],
  mp3: [
    { value: "320kbps", label: "320 kbps" },
    { value: "192kbps", label: "192 kbps" },
    { value: "128kbps", label: "128 kbps" },
  ],
  wav: [{ value: "Lossless WAV", label: "Lossless WAV (PCM 16-bit)" }],
};

export function isValidYoutubeUrl(raw: string): boolean {
  const s = raw.trim().toLowerCase();
  if (!(s.startsWith("http://") || s.startsWith("https://"))) return false;
  return (
    s.includes("youtube.com/watch") ||
    s.includes("youtu.be/") ||
    s.includes("youtube.com/shorts/") ||
    s.includes("music.youtube.com/watch")
  );
}

export function sanitizeFilename(raw: string): string {
  return (raw || "video")
    .replace(/[<>:"/\\|?*]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\.+$/, "")
    .slice(0, 120);
}

export function formatTime(totalSec: number): string {
  const sec = Math.max(0, Math.round(totalSec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function parseTimeInput(str: string): number | null {
  const clean = str.trim();
  if (!clean) return null;
  if (/^\d+(\.\d+)?$/.test(clean)) return Math.floor(Number(clean));
  const parts = clean.split(":").map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n) || n < 0)) return null;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return `${val >= 10 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

export function formatRelativeDate(epochSec: number): string {
  const now = new Date();
  const dt = new Date(epochSec * 1000);
  const diffDays = Math.floor((now.setHours(0, 0, 0, 0) - new Date(dt).setHours(0, 0, 0, 0)) / 86400000);
  if (diffDays <= 0) return "Hari ini";
  if (diffDays === 1) return "Kemarin";
  return dt.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

export function getCategoryFolder(settings: AppSettings, category?: Category): string {
  if (!category) return settings.root_dir;
  if (category.custom_folder && category.custom_folder.trim()) {
    return category.custom_folder.trim();
  }
  return `${settings.root_dir.replace(/[\\/]+$/, "")}\\${sanitizeFilename(category.name)}`;
}
