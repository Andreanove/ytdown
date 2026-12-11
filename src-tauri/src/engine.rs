use crate::models::{EngineSetupProgressEvent, EngineStatus};
use crate::store::{app_data_dir, load_settings, save_settings_to_disk};
use chrono::Utc;
use futures_util::StreamExt;
use std::fs::{self, File};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Emitter};
use tokio::process::Command;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

const YTDLP_DOWNLOAD_URL: &str =
    "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe";
const YTDLP_LATEST_API: &str = "https://api.github.com/repos/yt-dlp/yt-dlp/releases/latest";
const FFMPEG_PRIMARY_URL: &str =
    "https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/ffmpeg-master-latest-win64-gpl.zip";
const FFMPEG_FALLBACK_URL: &str =
    "https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip";

pub fn apply_no_window(cmd: &mut Command) {
    #[cfg(target_os = "windows")]
    {
        cmd.creation_flags(CREATE_NO_WINDOW);
    }
}

pub fn apply_no_window_std(cmd: &mut std::process::Command) {
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(CREATE_NO_WINDOW);
    }
}

pub fn bin_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app_data_dir(app)?.join("bin");
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create bin folder: {e}"))?;
    Ok(dir)
}

fn find_in_path(exe_name: &str) -> Option<PathBuf> {
    let path_var = std::env::var_os("PATH")?;
    for entry in std::env::split_paths(&path_var) {
        let candidate = entry.join(exe_name);
        if candidate.is_file() {
            return Some(candidate);
        }
    }
    None
}

pub fn resolve_ytdlp_path(app: &AppHandle) -> Option<PathBuf> {
    if let Ok(dir) = bin_dir(app) {
        let local = dir.join("yt-dlp.exe");
        if local.is_file() {
            return Some(local);
        }
    }
    find_in_path("yt-dlp.exe")
}

pub fn resolve_ffmpeg_path(app: &AppHandle) -> Option<PathBuf> {
    if let Ok(dir) = bin_dir(app) {
        let local = dir.join("ffmpeg.exe");
        if local.is_file() {
            return Some(local);
        }
    }
    find_in_path("ffmpeg.exe")
}

async fn read_ytdlp_version(path: &Path) -> Option<String> {
    let mut cmd = Command::new(path);
    cmd.arg("--version");
    apply_no_window(&mut cmd);
    let out = cmd.output().await.ok()?;
    if !out.status.success() {
        return None;
    }
    let ver = String::from_utf8_lossy(&out.stdout).trim().to_string();
    if ver.is_empty() {
        None
    } else {
        Some(ver)
    }
}

async fn read_ffmpeg_version(path: &Path) -> Option<String> {
    let mut cmd = Command::new(path);
    cmd.arg("-version");
    apply_no_window(&mut cmd);
    let out = cmd.output().await.ok()?;
    if !out.status.success() {
        return None;
    }
    let first_line = String::from_utf8_lossy(&out.stdout)
        .lines()
        .next()
        .unwrap_or("")
        .to_string();
    if first_line.is_empty() {
        None
    } else {
        // e.g. "ffmpeg version 7.1-..." -> take short label
        let short = first_line
            .split_whitespace()
            .nth(2)
            .map(|v| format!("v{}", v.split('-').next().unwrap_or(v)))
            .unwrap_or_else(|| "Ready".to_string());
        Some(short)
    }
}

fn emit_setup(app: &AppHandle, step: &str, percent: f32, done: bool, error: Option<String>) {
    let _ = app.emit(
        "engine:setup-progress",
        EngineSetupProgressEvent {
            step: step.to_string(),
            percent,
            done,
            error,
        },
    );
}

async fn download_file_with_progress(
    client: &reqwest::Client,
    url: &str,
    dest: &Path,
    app: &AppHandle,
    label: &str,
    base_pct: f32,
    span_pct: f32,
) -> Result<(), String> {
    let resp = client
        .get(url)
        .send()
        .await
        .map_err(|e| format!("Failed to download {label}: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("Server returned status {} for {label}", resp.status()));
    }

    let total = resp.content_length();
    let tmp = dest.with_extension("download.tmp");
    let mut file = File::create(&tmp).map_err(|e| format!("Failed to create temp file: {e}"))?;
    let mut stream = resp.bytes_stream();
    let mut downloaded: u64 = 0;
    let mut last_emitted: f32 = -1.0;

    while let Some(chunk) = stream.next().await {
        let bytes = chunk.map_err(|e| format!("Connection interrupted while downloading {label}: {e}"))?;
        file.write_all(&bytes)
            .map_err(|e| format!("Failed to write {label}: {e}"))?;
        downloaded += bytes.len() as u64;

        let pct = match total {
            Some(t) if t > 0 => base_pct + ((downloaded as f32 / t as f32) * span_pct),
            _ => base_pct + (span_pct * 0.5),
        };
        if (pct - last_emitted).abs() >= 1.5 {
            last_emitted = pct;
            let mb = downloaded as f64 / (1024.0 * 1024.0);
            let msg = match total {
                Some(t) if t > 0 => {
                    let total_mb = t as f64 / (1024.0 * 1024.0);
                    format!("Downloading {label} ({mb:.1} / {total_mb:.1} MB)...")
                }
                _ => format!("Downloading {label} ({mb:.1} MB)..."),
            };
            emit_setup(app, &msg, pct.min(99.0), false, None);
        }
    }

    file.flush().map_err(|e| format!("Failed to flush {label}: {e}"))?;
    drop(file);

    if dest.exists() {
        let _ = fs::remove_file(dest);
    }
    fs::rename(&tmp, dest).map_err(|e| format!("Failed to move {label}: {e}"))?;
    Ok(())
}

fn extract_ffmpeg_binaries(zip_path: &Path, target_bin_dir: &Path) -> Result<(), String> {
    let file = File::open(zip_path).map_err(|e| format!("Failed to open ffmpeg archive: {e}"))?;
    let mut archive =
        zip::ZipArchive::new(file).map_err(|e| format!("Invalid ffmpeg archive: {e}"))?;

    let mut found_ffmpeg = false;
    for i in 0..archive.len() {
        let mut entry = archive
            .by_index(i)
            .map_err(|e| format!("Failed to read ffmpeg zip entry: {e}"))?;
        if entry.is_dir() {
            continue;
        }
        let name = entry.name().to_string();
        let file_name = Path::new(&name)
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("");

        if file_name.eq_ignore_ascii_case("ffmpeg.exe")
            || file_name.eq_ignore_ascii_case("ffprobe.exe")
        {
            let out_path = target_bin_dir.join(file_name);
            let tmp_path = out_path.with_extension("extract.tmp");
            let mut out_file =
                File::create(&tmp_path).map_err(|e| format!("Failed to create {file_name}: {e}"))?;
            let mut buf = [0u8; 65536];
            loop {
                let n = entry
                    .read(&mut buf)
                    .map_err(|e| format!("Failed to extract {file_name}: {e}"))?;
                if n == 0 {
                    break;
                }
                out_file
                    .write_all(&buf[..n])
                    .map_err(|e| format!("Failed to write {file_name}: {e}"))?;
            }
            out_file
                .flush()
                .map_err(|e| format!("Failed to flush {file_name}: {e}"))?;
            drop(out_file);
            if out_path.exists() {
                let _ = fs::remove_file(&out_path);
            }
            fs::rename(&tmp_path, &out_path)
                .map_err(|e| format!("Failed to save {file_name}: {e}"))?;
            if file_name.eq_ignore_ascii_case("ffmpeg.exe") {
                found_ffmpeg = true;
            }
        }
    }

    if !found_ffmpeg {
        return Err("ffmpeg.exe was not found in the archive.".to_string());
    }
    Ok(())
}

#[tauri::command]
pub async fn get_engine_status(app: AppHandle) -> Result<EngineStatus, String> {
    let ytdlp = resolve_ytdlp_path(&app);
    let ffmpeg = resolve_ffmpeg_path(&app);

    let ytdlp_version = match &ytdlp {
        Some(p) => read_ytdlp_version(p).await,
        None => None,
    };
    let ffmpeg_version = match &ffmpeg {
        Some(p) => read_ffmpeg_version(p).await,
        None => None,
    };

    Ok(EngineStatus {
        ytdlp_ready: ytdlp.is_some(),
        ffmpeg_ready: ffmpeg.is_some(),
        ytdlp_version,
        ytdlp_latest_version: None,
        update_available: false,
        ffmpeg_version,
    })
}

#[tauri::command]
pub async fn check_ytdlp_update(app: AppHandle, force: bool) -> Result<EngineStatus, String> {
    let mut status = get_engine_status(app.clone()).await?;
    if !status.ytdlp_ready {
        return Ok(status);
    }

    let mut settings = load_settings(&app)?;
    let now = Utc::now().timestamp();
    if !force {
        if let Some(last) = settings.last_ytdlp_check {
            if now - last < 86_400 {
                return Ok(status);
            }
        }
    }

    let client = reqwest::Client::builder()
        .user_agent("YTDown/0.1")
        .timeout(std::time::Duration::from_secs(10))
        .build()
        .map_err(|e| format!("HTTP client error: {e}"))?;

    if let Ok(resp) = client.get(YTDLP_LATEST_API).send().await {
        if resp.status().is_success() {
            if let Ok(json) = resp.json::<serde_json::Value>().await {
                if let Some(tag) = json.get("tag_name").and_then(|v| v.as_str()) {
                    let latest = tag.trim().to_string();
                    let update_available = status
                        .ytdlp_version
                        .as_deref()
                        .map(|cur| cur.trim() != latest)
                        .unwrap_or(false);
                    status.ytdlp_latest_version = Some(latest);
                    status.update_available = update_available;
                }
            }
        }
    }

    settings.last_ytdlp_check = Some(now);
    let _ = save_settings_to_disk(&app, &settings);

    Ok(status)
}

#[tauri::command]
pub async fn setup_engines(app: AppHandle, force_reinstall: Option<bool>) -> Result<EngineStatus, String> {
    let dir = bin_dir(&app)?;
    let force = force_reinstall.unwrap_or(false);
    let ytdlp_dest = dir.join("yt-dlp.exe");
    let ffmpeg_dest = dir.join("ffmpeg.exe");

    let client = reqwest::Client::builder()
        .user_agent("YTDown/0.1")
        .build()
        .map_err(|e| {
            let msg = format!("Failed to prepare HTTP client: {e}");
            emit_setup(&app, "Failed to start download", 0.0, false, Some(msg.clone()));
            msg
        })?;

    if force || (!ytdlp_dest.is_file() && resolve_ytdlp_path(&app).is_none()) {
        emit_setup(&app, "Downloading yt-dlp.exe...", 2.0, false, None);
        if let Err(e) = download_file_with_progress(
            &client,
            YTDLP_DOWNLOAD_URL,
            &ytdlp_dest,
            &app,
            "yt-dlp.exe",
            2.0,
            25.0,
        )
        .await
        {
            emit_setup(&app, "Failed to download yt-dlp.exe", 0.0, false, Some(e.clone()));
            return Err(e);
        }
    }

    if force || (!ffmpeg_dest.is_file() && resolve_ffmpeg_path(&app).is_none()) {
        emit_setup(&app, "Downloading ffmpeg.exe...", 28.0, false, None);
        let zip_path = dir.join("ffmpeg_bundle.zip");

        let dl_res = download_file_with_progress(
            &client,
            FFMPEG_PRIMARY_URL,
            &zip_path,
            &app,
            "ffmpeg.exe",
            28.0,
            60.0,
        )
        .await;

        let dl_res = match dl_res {
            Ok(()) => Ok(()),
            Err(_) => {
                download_file_with_progress(
                    &client,
                    FFMPEG_FALLBACK_URL,
                    &zip_path,
                    &app,
                    "ffmpeg.exe (mirror)",
                    28.0,
                    60.0,
                )
                .await
            }
        };

        if let Err(e) = dl_res {
            let _ = fs::remove_file(&zip_path);
            emit_setup(&app, "Failed to download ffmpeg.exe", 28.0, false, Some(e.clone()));
            return Err(e);
        }

        emit_setup(&app, "Extracting ffmpeg.exe...", 90.0, false, None);
        let extract_res = tokio::task::spawn_blocking({
            let zip_clone = zip_path.clone();
            let dir_clone = dir.clone();
            move || extract_ffmpeg_binaries(&zip_clone, &dir_clone)
        })
        .await
        .map_err(|e| format!("Extraction thread failed: {e}"))?;

        let _ = fs::remove_file(&zip_path);
        if let Err(e) = extract_res {
            emit_setup(&app, "Failed to extract ffmpeg.exe", 90.0, false, Some(e.clone()));
            return Err(e);
        }
    }

    emit_setup(&app, "Engines ready", 100.0, true, None);
    get_engine_status(app).await
}

#[tauri::command]
pub async fn update_ytdlp(app: AppHandle) -> Result<EngineStatus, String> {
    let dir = bin_dir(&app)?;
    let dest = dir.join("yt-dlp.exe");
    let client = reqwest::Client::builder()
        .user_agent("YTDown/0.1")
        .build()
        .map_err(|e| format!("Failed to create HTTP client: {e}"))?;

    download_file_with_progress(
        &client,
        YTDLP_DOWNLOAD_URL,
        &dest,
        &app,
        "yt-dlp.exe",
        10.0,
        85.0,
    )
    .await?;

    emit_setup(&app, "yt-dlp updated successfully", 100.0, true, None);
    get_engine_status(app).await
}
