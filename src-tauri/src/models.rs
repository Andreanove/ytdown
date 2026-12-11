use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum OutputFormat {
    Mp4,
    Mp3,
    Wav,
}

impl OutputFormat {
    pub fn ext(&self) -> &'static str {
        match self {
            OutputFormat::Mp4 => "mp4",
            OutputFormat::Mp3 => "mp3",
            OutputFormat::Wav => "wav",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Category {
    pub id: String,
    pub name: String,
    pub default_format: OutputFormat,
    pub default_quality: String,
    pub custom_folder: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppSettings {
    pub root_dir: String,
    pub hotkey: String,
    pub theme: String,
    pub last_ytdlp_check: Option<i64>,
    pub categories: Vec<Category>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VideoMetadata {
    pub id: String,
    pub title: String,
    pub sanitized_title: String,
    pub channel: String,
    pub duration_sec: Option<f64>,
    pub thumbnail_url: Option<String>,
    pub available_heights: Vec<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ClipRange {
    pub start_sec: f64,
    pub end_sec: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DownloadRequest {
    pub url: String,
    pub filename: String,
    pub category_id: String,
    pub format: OutputFormat,
    pub quality: String,
    pub clip: Option<ClipRange>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DownloadProgressEvent {
    pub phase: String,
    pub percent: Option<f32>,
    pub speed: Option<String>,
    pub eta: Option<String>,
    pub message: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LibraryItem {
    pub id: String,
    pub title: String,
    pub filename: String,
    pub file_path: String,
    pub category_id: String,
    pub format: OutputFormat,
    pub quality: String,
    pub duration_sec: Option<f64>,
    pub clipped: bool,
    pub file_size_bytes: u64,
    pub source_url: String,
    pub downloaded_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LibraryItemView {
    #[serde(flatten)]
    pub item: LibraryItem,
    pub exists_on_disk: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EngineStatus {
    pub ytdlp_ready: bool,
    pub ffmpeg_ready: bool,
    pub ytdlp_version: Option<String>,
    pub ytdlp_latest_version: Option<String>,
    pub update_available: bool,
    pub ffmpeg_version: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EngineSetupProgressEvent {
    pub step: String,
    pub percent: f32,
    pub done: bool,
    pub error: Option<String>,
}
