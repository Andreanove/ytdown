export type OutputFormat = "mp4" | "mp3" | "wav";

export interface Category {
  id: string;
  name: string;
  default_format: OutputFormat;
  default_quality: string;
  custom_folder: string | null;
}

export interface AppSettings {
  root_dir: string;
  hotkey: string;
  theme: "dark" | "light";
  last_ytdlp_check: number | null;
  categories: Category[];
}

export interface VideoMetadata {
  id: string;
  title: string;
  sanitized_title: string;
  channel: string;
  duration_sec: number | null;
  thumbnail_url: string | null;
  available_heights: number[];
}

export interface ClipRange {
  start_sec: number;
  end_sec: number;
}

export interface DownloadRequest {
  url: string;
  filename: string;
  category_id: string;
  format: OutputFormat;
  quality: string;
  clip: ClipRange | null;
}

export interface DownloadProgressEvent {
  phase: "downloading" | "processing" | "moving" | "done" | "error" | "cancelled";
  percent: number | null;
  speed: string | null;
  eta: string | null;
  message: string | null;
}

export interface LibraryItem {
  id: string;
  title: string;
  filename: string;
  file_path: string;
  category_id: string;
  format: OutputFormat;
  quality: string;
  duration_sec: number | null;
  clipped: boolean;
  file_size_bytes: number;
  source_url: string;
  downloaded_at: number;
  exists_on_disk: boolean;
}

export interface EngineStatus {
  ytdlp_ready: boolean;
  ffmpeg_ready: boolean;
  ytdlp_version: string | null;
  ytdlp_latest_version: string | null;
  update_available: boolean;
  ffmpeg_version: string | null;
}

export interface EngineSetupProgressEvent {
  step: string;
  percent: number;
  done: boolean;
  error: string | null;
}
