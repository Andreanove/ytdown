use crate::engine::{apply_no_window, apply_no_window_std, resolve_ffmpeg_path, resolve_ytdlp_path};
use crate::models::{
    DownloadProgressEvent, DownloadRequest, LibraryItem, LibraryItemView, OutputFormat,
    VideoMetadata,
};
use crate::store::{
    category_folder, load_library_items, load_settings, move_file_safely, resolve_unique_path,
    sanitize_filename, save_library_items,
};
use chrono::Utc;
use regex::Regex;
use std::collections::BTreeSet;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc,
};
use tauri::{AppHandle, Emitter, State};
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command;
use tokio::sync::Mutex;
use uuid::Uuid;

pub struct DownloadManager {
    active_download_pid: Mutex<Option<u32>>,
    download_cancelled: Arc<AtomicBool>,
    active_metadata_pid: Mutex<Option<u32>>,
}

impl Default for DownloadManager {
    fn default() -> Self {
        Self {
            active_download_pid: Mutex::new(None),
            download_cancelled: Arc::new(AtomicBool::new(false)),
            active_metadata_pid: Mutex::new(None),
        }
    }
}

pub fn kill_process_tree(pid: u32) {
    #[cfg(target_os = "windows")]
    {
        let mut cmd = std::process::Command::new("taskkill");
        cmd.args(["/PID", &pid.to_string(), "/T", "/F"]);
        apply_no_window_std(&mut cmd);
        let _ = cmd.output();
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = std::process::Command::new("kill")
            .args(["-9", &pid.to_string()])
            .output();
    }
}

pub fn is_valid_youtube_url(url: &str) -> bool {
    let trimmed = url.trim().to_ascii_lowercase();
    if !(trimmed.starts_with("http://") || trimmed.starts_with("https://")) {
        return false;
    }
    trimmed.contains("youtube.com/watch")
        || trimmed.contains("youtu.be/")
        || trimmed.contains("youtube.com/shorts/")
        || trimmed.contains("music.youtube.com/watch")
}

fn format_ffmpeg_time(sec: f64) -> String {
    let clamped = sec.max(0.0);
    let total_ms = (clamped * 1000.0).round() as u64;
    let ms = total_ms % 1000;
    let total_sec = total_ms / 1000;
    let h = total_sec / 3600;
    let m = (total_sec % 3600) / 60;
    let s = total_sec % 60;
    if ms > 0 {
        format!("{h:02}:{m:02}:{s:02}.{ms:03}")
    } else {
        format!("{h:02}:{m:02}:{s:02}")
    }
}

fn parse_mp4_height(quality: &str) -> Option<u32> {
    let q = quality.trim().to_ascii_lowercase();
    if q == "best" {
        return None;
    }
    let digits: String = q.chars().filter(|c| c.is_ascii_digit()).collect();
    digits.parse::<u32>().ok()
}

fn parse_mp3_kbps(quality: &str) -> &'static str {
    let q = quality.trim().to_ascii_lowercase();
    if q.contains("128") {
        "128K"
    } else if q.contains("192") {
        "192K"
    } else {
        "320K"
    }
}

/// Build yt-dlp CLI arguments cleanly (pure & testable).
pub fn build_ytdlp_args(
    req: &DownloadRequest,
    ffmpeg_dir: Option<&Path>,
    staging_dir: &Path,
) -> Vec<String> {
    let mut args = Vec::new();

    if let Some(dir) = ffmpeg_dir {
        args.push("--ffmpeg-location".to_string());
        args.push(dir.to_string_lossy().to_string());
    }

    args.extend([
        "--no-playlist".to_string(),
        "--newline".to_string(),
        "--no-warnings".to_string(),
        "--progress-template".to_string(),
        "download:PROG:%(progress._percent_str)s|%(progress._speed_str)s|%(progress._eta_str)s"
            .to_string(),
    ]);

    match req.format {
        OutputFormat::Mp4 => {
            if let Some(h) = parse_mp4_height(&req.quality) {
                args.push("-f".to_string());
                args.push(format!("bv*[height<={h}]+ba/b[height<={h}]/b"));
                args.push("-S".to_string());
                args.push(format!("res:{h},vcodec:h264,acodec:aac,ext:mp4:m4a"));
            } else {
                args.push("-f".to_string());
                args.push("bv*+ba/b".to_string());
                args.push("-S".to_string());
                args.push("res,vcodec:h264,acodec:aac,ext:mp4:m4a".to_string());
            }
            args.push("--merge-output-format".to_string());
            args.push("mp4".to_string());
        }
        OutputFormat::Mp3 => {
            args.extend([
                "-x".to_string(),
                "--audio-format".to_string(),
                "mp3".to_string(),
                "--audio-quality".to_string(),
                parse_mp3_kbps(&req.quality).to_string(),
                "--add-metadata".to_string(),
            ]);
        }
        OutputFormat::Wav => {
            args.extend([
                "-x".to_string(),
                "--audio-format".to_string(),
                "wav".to_string(),
            ]);
        }
    }

    if let Some(clip) = &req.clip {
        if clip.end_sec > clip.start_sec {
            args.push("--download-sections".to_string());
            args.push(format!(
                "*{}-{}",
                format_ffmpeg_time(clip.start_sec),
                format_ffmpeg_time(clip.end_sec)
            ));
            if req.format == OutputFormat::Mp4 {
                args.push("--force-keyframes-at-cuts".to_string());
            }
        }
    }

    let out_template = staging_dir.join("output.%(ext)s");
    args.push("-o".to_string());
    args.push(out_template.to_string_lossy().to_string());
    args.push(req.url.trim().to_string());

    args
}

fn parse_hms_seconds(hms: &str) -> Option<f64> {
    let parts: Vec<&str> = hms.trim().split(':').collect();
    if parts.len() != 3 {
        return None;
    }
    let h: f64 = parts[0].parse().ok()?;
    let m: f64 = parts[1].parse().ok()?;
    let s: f64 = parts[2].parse().ok()?;
    Some(h * 3600.0 + m * 60.0 + s)
}

/// Parse progress output lines from yt-dlp (`PROG:...`) and ffmpeg (`time=HH:MM:SS.xx`).
pub fn parse_progress_line(line: &str, clip_duration: Option<f64>) -> Option<DownloadProgressEvent> {
    let trimmed = line.trim();
    if let Some(rest) = trimmed.strip_prefix("PROG:") {
        let parts: Vec<&str> = rest.split('|').collect();
        let pct = parts
            .first()
            .and_then(|s| s.trim().trim_end_matches('%').parse::<f32>().ok())
            .map(|p| p.clamp(0.0, 100.0));
        let speed = parts
            .get(1)
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty() && s != "N/A" && s != "Unknown B/s");
        let eta = parts
            .get(2)
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty() && s != "N/A" && s != "Unknown");

        return Some(DownloadProgressEvent {
            phase: "downloading".to_string(),
            percent: pct,
            speed,
            eta,
            message: None,
        });
    }

    if let Some(idx) = trimmed.find("time=") {
        let after = &trimmed[idx + 5..];
        let time_token = after.split_whitespace().next().unwrap_or("");
        if let Some(cur_sec) = parse_hms_seconds(time_token) {
            let pct = clip_duration
                .filter(|d| *d > 0.0)
                .map(|d| ((cur_sec / d) * 100.0).clamp(0.0, 99.0) as f32);
            return Some(DownloadProgressEvent {
                phase: "processing".to_string(),
                percent: pct,
                speed: None,
                eta: None,
                message: Some("Memotong & memproses...".to_string()),
            });
        }
    }

    if trimmed.contains("[ExtractAudio]") || trimmed.contains("[Merger]") {
        return Some(DownloadProgressEvent {
            phase: "processing".to_string(),
            percent: Some(96.0),
            speed: None,
            eta: None,
            message: Some("Menggabungkan audio & video...".to_string()),
        });
    }

    None
}

fn find_staged_output(staging_dir: &Path, preferred_ext: &str) -> Result<PathBuf, String> {
    let entries = fs::read_dir(staging_dir)
        .map_err(|e| format!("Gagal membaca folder sementara: {e}"))?;

    let mut fallback: Option<PathBuf> = None;
    for entry in entries.flatten() {
        let p = entry.path();
        if !p.is_file() {
            continue;
        }
        let name = p
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("")
            .to_ascii_lowercase();
        if name.ends_with(".part") || name.ends_with(".ytdl") || name.ends_with(".tmp") {
            continue;
        }
        if let Some(ext) = p.extension().and_then(|e| e.to_str()) {
            if ext.eq_ignore_ascii_case(preferred_ext) {
                return Ok(p);
            }
        }
        if fallback.is_none() {
            fallback = Some(p);
        }
    }

    fallback.ok_or_else(|| "File hasil unduhan tidak ditemukan setelah selesai.".to_string())
}

#[tauri::command]
pub async fn fetch_metadata(
    app: AppHandle,
    manager: State<'_, DownloadManager>,
    url: String,
) -> Result<VideoMetadata, String> {
    if !is_valid_youtube_url(&url) {
        return Err("URL harus berupa link video YouTube yang valid.".to_string());
    }

    let ytdlp = resolve_ytdlp_path(&app)
        .ok_or_else(|| "yt-dlp.exe belum tersedia. Jalankan setup engine dulu.".to_string())?;

    // Cancel any previous metadata fetch
    {
        let mut prev = manager.active_metadata_pid.lock().await;
        if let Some(pid) = prev.take() {
            kill_process_tree(pid);
        }
    }

    let mut cmd = Command::new(ytdlp);
    cmd.args([
        "--dump-single-json",
        "--no-playlist",
        "--no-warnings",
        "--skip-download",
        url.trim(),
    ])
    .stdout(Stdio::piped())
    .stderr(Stdio::piped());
    apply_no_window(&mut cmd);

    let child = cmd
        .spawn()
        .map_err(|e| format!("Gagal menjalankan yt-dlp: {e}"))?;

    if let Some(pid) = child.id() {
        *manager.active_metadata_pid.lock().await = Some(pid);
    }

    let output = child
        .wait_with_output()
        .await
        .map_err(|e| format!("Gagal menunggu metadata: {e}"))?;

    *manager.active_metadata_pid.lock().await = None;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        let msg = stderr
            .lines()
            .rfind(|l| !l.trim().is_empty())
            .unwrap_or("Gagal mengambil info video dari YouTube.");
        return Err(msg.to_string());
    }

    let json: serde_json::Value = serde_json::from_slice(&output.stdout)
        .map_err(|e| format!("Gagal membaca JSON metadata: {e}"))?;

    let id = json
        .get("id")
        .and_then(|v| v.as_str())
        .unwrap_or("video")
        .to_string();
    let title = json
        .get("title")
        .and_then(|v| v.as_str())
        .unwrap_or("Video YouTube")
        .to_string();
    let sanitized_title = sanitize_filename(&title);
    let channel = json
        .get("channel")
        .or_else(|| json.get("uploader"))
        .and_then(|v| v.as_str())
        .unwrap_or("YouTube")
        .to_string();
    let duration_sec = json.get("duration").and_then(|v| v.as_f64());
    let thumbnail_url = json
        .get("thumbnail")
        .and_then(|v| v.as_str())
        .map(|s| s.to_string());

    let mut heights = BTreeSet::new();
    if let Some(formats) = json.get("formats").and_then(|v| v.as_array()) {
        for f in formats {
            if let Some(h) = f.get("height").and_then(|v| v.as_u64()) {
                let vcodec = f.get("vcodec").and_then(|v| v.as_str()).unwrap_or("none");
                if vcodec != "none" && h >= 144 {
                    heights.insert(h as u32);
                }
            }
        }
    }

    Ok(VideoMetadata {
        id,
        title,
        sanitized_title,
        channel,
        duration_sec,
        thumbnail_url,
        available_heights: heights.into_iter().collect(),
    })
}

#[tauri::command]
pub async fn cancel_download(
    app: AppHandle,
    manager: State<'_, DownloadManager>,
) -> Result<(), String> {
    manager.download_cancelled.store(true, Ordering::SeqCst);
    let pid_opt = { *manager.active_download_pid.lock().await };
    if let Some(pid) = pid_opt {
        kill_process_tree(pid);
    }
    let _ = app.emit(
        "download:progress",
        DownloadProgressEvent {
            phase: "cancelled".to_string(),
            percent: None,
            speed: None,
            eta: None,
            message: Some("Download dibatalkan".to_string()),
        },
    );
    Ok(())
}

#[tauri::command]
pub async fn start_download(
    app: AppHandle,
    manager: State<'_, DownloadManager>,
    request: DownloadRequest,
) -> Result<LibraryItemView, String> {
    if !is_valid_youtube_url(&request.url) {
        return Err("URL YouTube tidak valid.".to_string());
    }

    if let Some(clip) = &request.clip {
        if clip.end_sec <= clip.start_sec {
            return Err("Waktu selesai clip harus lebih besar dari waktu mulai.".to_string());
        }
    }

    let ytdlp = resolve_ytdlp_path(&app)
        .ok_or_else(|| "yt-dlp.exe belum tersedia. Jalankan setup engine dulu.".to_string())?;
    let ffmpeg = resolve_ffmpeg_path(&app)
        .ok_or_else(|| "ffmpeg.exe belum tersedia. Jalankan setup engine dulu.".to_string())?;

    let settings = load_settings(&app)?;
    let category = settings
        .categories
        .iter()
        .find(|c| c.id == request.category_id)
        .or_else(|| settings.categories.first())
        .ok_or_else(|| "Kategori tidak ditemukan.".to_string())?
        .clone();

    let target_dir = category_folder(&settings, &category);
    fs::create_dir_all(&target_dir)
        .map_err(|e| format!("Gagal membuat folder tujuan {}: {e}", target_dir.display()))?;

    let staging_dir = target_dir.join(format!(".ytdown_tmp_{}", Uuid::new_v4()));
    fs::create_dir_all(&staging_dir)
        .map_err(|e| format!("Gagal membuat folder sementara: {e}"))?;

    manager.download_cancelled.store(false, Ordering::SeqCst);

    let clip_duration = request
        .clip
        .as_ref()
        .map(|c| (c.end_sec - c.start_sec).max(0.1));
    let ffmpeg_dir = ffmpeg.parent();
    let args = build_ytdlp_args(&request, ffmpeg_dir, &staging_dir);

    let mut cmd = Command::new(&ytdlp);
    cmd.args(&args)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    apply_no_window(&mut cmd);

    let mut child = match cmd.spawn() {
        Ok(c) => c,
        Err(e) => {
            let _ = fs::remove_dir_all(&staging_dir);
            return Err(format!("Gagal memulai yt-dlp: {e}"));
        }
    };

    if let Some(pid) = child.id() {
        *manager.active_download_pid.lock().await = Some(pid);
    }

    let _ = app.emit(
        "download:progress",
        DownloadProgressEvent {
            phase: "downloading".to_string(),
            percent: Some(0.0),
            speed: None,
            eta: None,
            message: Some(if request.clip.is_some() {
                "Mengunduh segmen clip...".to_string()
            } else {
                "Memulai unduhan...".to_string()
            }),
        },
    );

    let last_stderr = Arc::new(Mutex::new(String::new()));

    let stdout_task = child.stdout.take().map(|stdout| {
        let app_clone = app.clone();
        tokio::spawn(async move {
            let mut reader = BufReader::new(stdout).lines();
            while let Ok(Some(line)) = reader.next_line().await {
                if let Some(evt) = parse_progress_line(&line, clip_duration) {
                    let _ = app_clone.emit("download:progress", evt);
                }
            }
        })
    });

    let stderr_task = child.stderr.take().map(|stderr| {
        let app_clone = app.clone();
        let err_buf = Arc::clone(&last_stderr);
        tokio::spawn(async move {
            let mut reader = BufReader::new(stderr).lines();
            let err_re = Regex::new(r"(?i)^error:").ok();
            while let Ok(Some(line)) = reader.next_line().await {
                if let Some(evt) = parse_progress_line(&line, clip_duration) {
                    let _ = app_clone.emit("download:progress", evt);
                }
                if !line.trim().is_empty() {
                    let is_err = err_re.as_ref().map(|r| r.is_match(line.trim())).unwrap_or(false);
                    let mut guard = err_buf.lock().await;
                    if is_err || guard.is_empty() {
                        *guard = line.trim().to_string();
                    }
                }
            }
        })
    });

    let status = child
        .wait()
        .await
        .map_err(|e| format!("Proses yt-dlp terganggu: {e}"))?;

    *manager.active_download_pid.lock().await = None;
    if let Some(t) = stdout_task {
        let _ = t.await;
    }
    if let Some(t) = stderr_task {
        let _ = t.await;
    }

    if manager.download_cancelled.load(Ordering::SeqCst) {
        let _ = fs::remove_dir_all(&staging_dir);
        return Err("Download dibatalkan.".to_string());
    }

    if !status.success() {
        let err_msg = last_stderr.lock().await.clone();
        let _ = fs::remove_dir_all(&staging_dir);
        let final_msg = if err_msg.is_empty() {
            "yt-dlp gagal mengunduh video.".to_string()
        } else {
            err_msg
        };
        let _ = app.emit(
            "download:progress",
            DownloadProgressEvent {
                phase: "error".to_string(),
                percent: None,
                speed: None,
                eta: None,
                message: Some(final_msg.clone()),
            },
        );
        return Err(final_msg);
    }

    let _ = app.emit(
        "download:progress",
        DownloadProgressEvent {
            phase: "moving".to_string(),
            percent: Some(98.0),
            speed: None,
            eta: None,
            message: Some(format!("Menyimpan ke {}...", category.name)),
        },
    );

    let staged_file = match find_staged_output(&staging_dir, request.format.ext()) {
        Ok(p) => p,
        Err(e) => {
            let _ = fs::remove_dir_all(&staging_dir);
            return Err(e);
        }
    };

    let actual_ext = staged_file
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or(request.format.ext());

    // Exact user-chosen filename (never auto-appends clip timestamps)
    let desired_stem = if request.filename.trim().is_empty() {
        "video"
    } else {
        request.filename.trim()
    };
    let (final_path, final_stem) = resolve_unique_path(&target_dir, desired_stem, actual_ext);

    if let Err(e) = move_file_safely(&staged_file, &final_path) {
        let _ = fs::remove_dir_all(&staging_dir);
        return Err(e);
    }
    let _ = fs::remove_dir_all(&staging_dir);

    let file_size_bytes = fs::metadata(&final_path).map(|m| m.len()).unwrap_or(0);
    let item = LibraryItem {
        id: Uuid::new_v4().to_string(),
        title: final_stem.clone(),
        filename: final_stem,
        file_path: final_path.to_string_lossy().to_string(),
        category_id: category.id,
        format: request.format,
        quality: request.quality,
        duration_sec: clip_duration,
        clipped: request.clip.is_some(),
        file_size_bytes,
        source_url: request.url,
        downloaded_at: Utc::now().timestamp(),
    };

    let mut items = load_library_items(&app)?;
    items.insert(0, item.clone());
    save_library_items(&app, &items)?;

    let view = LibraryItemView {
        item,
        exists_on_disk: true,
    };

    let _ = app.emit(
        "download:progress",
        DownloadProgressEvent {
            phase: "done".to_string(),
            percent: Some(100.0),
            speed: None,
            eta: None,
            message: Some("Selesai".to_string()),
        },
    );

    Ok(view)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::ClipRange;
    use std::path::PathBuf;

    #[test]
    fn test_build_ytdlp_args_mp4_h264_and_1080p() {
        let req = DownloadRequest {
            url: "https://www.youtube.com/watch?v=abc123&list=PL99".to_string(),
            filename: "Meme Keren".to_string(),
            category_id: "meme".to_string(),
            format: OutputFormat::Mp4,
            quality: "1080p".to_string(),
            clip: None,
        };
        let args = build_ytdlp_args(&req, Some(Path::new("C:\\bin")), Path::new("D:\\tmp"));
        assert!(args.contains(&"--no-playlist".to_string()));
        assert!(args.contains(&"bv*[height<=1080]+ba/b[height<=1080]/b".to_string()));
        assert!(args.contains(&"res:1080,vcodec:h264,acodec:aac,ext:mp4:m4a".to_string()));
        assert!(args.contains(&"--merge-output-format".to_string()));
        assert!(!args.contains(&"--download-sections".to_string()));
    }

    #[test]
    fn test_build_ytdlp_args_mp4_4k_and_clip_keyframes() {
        let req = DownloadRequest {
            url: "https://youtu.be/abc123".to_string(),
            filename: "Clip 4K".to_string(),
            category_id: "referensi".to_string(),
            format: OutputFormat::Mp4,
            quality: "2160p".to_string(),
            clip: Some(ClipRange {
                start_sec: 10.0,
                end_sec: 15.0,
            }),
        };
        let args = build_ytdlp_args(&req, None, &PathBuf::from("D:\\tmp"));
        assert!(args.contains(&"res:2160,vcodec:h264,acodec:aac,ext:mp4:m4a".to_string()));
        assert!(args.contains(&"--download-sections".to_string()));
        assert!(args.contains(&"*00:00:10-00:00:15".to_string()));
        assert!(args.contains(&"--force-keyframes-at-cuts".to_string()));
    }

    #[test]
    fn test_build_ytdlp_args_mp3_and_wav_clip() {
        let mp3_req = DownloadRequest {
            url: "https://www.youtube.com/watch?v=music".to_string(),
            filename: "Lagu".to_string(),
            category_id: "musik".to_string(),
            format: OutputFormat::Mp3,
            quality: "320kbps".to_string(),
            clip: None,
        };
        let mp3_args = build_ytdlp_args(&mp3_req, None, Path::new("D:\\tmp"));
        assert!(mp3_args.contains(&"mp3".to_string()));
        assert!(mp3_args.contains(&"320K".to_string()));

        let wav_req = DownloadRequest {
            url: "https://www.youtube.com/watch?v=sfx".to_string(),
            filename: "Boom".to_string(),
            category_id: "sfx".to_string(),
            format: OutputFormat::Wav,
            quality: "Lossless WAV".to_string(),
            clip: Some(ClipRange {
                start_sec: 65.0,
                end_sec: 70.0,
            }),
        };
        let wav_args = build_ytdlp_args(&wav_req, None, Path::new("D:\\tmp"));
        assert!(wav_args.contains(&"wav".to_string()));
        assert!(wav_args.contains(&"*00:01:05-00:01:10".to_string()));
        // WAV does not need --force-keyframes-at-cuts
        assert!(!wav_args.contains(&"--force-keyframes-at-cuts".to_string()));
    }

    #[test]
    fn test_parse_progress_lines() {
        let p1 = parse_progress_line("PROG: 42.5%| 5.20MiB/s|00:04", None).unwrap();
        assert_eq!(p1.phase, "downloading");
        assert!((p1.percent.unwrap() - 42.5).abs() < 0.01);
        assert_eq!(p1.speed.as_deref(), Some("5.20MiB/s"));
        assert_eq!(p1.eta.as_deref(), Some("00:04"));

        let p2 = parse_progress_line(
            "frame=  120 fps= 60 q=28.0 size= 512kB time=00:00:02.50 bitrate=1677.7kbits/s",
            Some(5.0),
        )
        .unwrap();
        assert_eq!(p2.phase, "processing");
        assert!((p2.percent.unwrap() - 50.0).abs() < 0.1);
    }
}
