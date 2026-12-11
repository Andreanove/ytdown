use crate::models::{AppSettings, Category, LibraryItem, OutputFormat};
use serde::{de::DeserializeOwned, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager};

const WINDOWS_RESERVED_NAMES: &[&str] = &[
    "CON", "PRN", "AUX", "NUL", "COM1", "COM2", "COM3", "COM4", "COM5", "COM6", "COM7", "COM8",
    "COM9", "LPT1", "LPT2", "LPT3", "LPT4", "LPT5", "LPT6", "LPT7", "LPT8", "LPT9",
];

pub fn app_data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to read app_data_dir: {e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create app_data_dir: {e}"))?;
    Ok(dir)
}

pub fn config_path(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(app_data_dir(app)?.join("config.json"))
}

pub fn library_path(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(app_data_dir(app)?.join("library.json"))
}

pub fn default_root_dir() -> String {
    let base = dirs::video_dir()
        .or_else(dirs::home_dir)
        .unwrap_or_else(|| PathBuf::from("D:\\Videos"));
    base.join("YTDown").to_string_lossy().to_string()
}

pub fn default_categories() -> Vec<Category> {
    vec![
        Category {
            id: "meme".to_string(),
            name: "Meme".to_string(),
            default_format: OutputFormat::Mp4,
            default_quality: "720p".to_string(),
            custom_folder: None,
        },
        Category {
            id: "reference".to_string(),
            name: "Reference".to_string(),
            default_format: OutputFormat::Mp4,
            default_quality: "1080p".to_string(),
            custom_folder: None,
        },
        Category {
            id: "music".to_string(),
            name: "Music".to_string(),
            default_format: OutputFormat::Mp3,
            default_quality: "320kbps".to_string(),
            custom_folder: None,
        },
        Category {
            id: "sfx".to_string(),
            name: "SFX".to_string(),
            default_format: OutputFormat::Wav,
            default_quality: "Lossless WAV".to_string(),
            custom_folder: None,
        },
    ]
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            root_dir: default_root_dir(),
            hotkey: "Ctrl+Shift+D".to_string(),
            theme: "dark".to_string(),
            last_ytdlp_check: None,
            categories: default_categories(),
        }
    }
}

pub fn write_json_atomic<T: Serialize>(path: &Path, value: &T) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("Failed to create folder {}: {e}", parent.display()))?;
    }
    let tmp = path.with_extension("json.tmp");
    let data = serde_json::to_vec_pretty(value)
        .map_err(|e| format!("Failed to serialize JSON: {e}"))?;
    fs::write(&tmp, data).map_err(|e| format!("Failed to write {}: {e}", tmp.display()))?;
    if path.exists() {
        let _ = fs::remove_file(path);
    }
    fs::rename(&tmp, path).map_err(|e| format!("Failed to save {}: {e}", path.display()))?;
    Ok(())
}

pub fn read_json_or_default<T: DeserializeOwned + Default>(path: &Path) -> Result<T, String> {
    if !path.exists() {
        return Ok(T::default());
    }
    let raw = fs::read_to_string(path).map_err(|e| format!("Failed to read {}: {e}", path.display()))?;
    serde_json::from_str::<T>(&raw).map_err(|e| format!("Invalid JSON format in {}: {e}", path.display()))
}

pub fn load_settings(app: &AppHandle) -> Result<AppSettings, String> {
    let path = config_path(app)?;
    if !path.exists() {
        let defaults = AppSettings::default();
        write_json_atomic(&path, &defaults)?;
        return Ok(defaults);
    }
    let mut settings: AppSettings = read_json_or_default(&path)?;
    if settings.categories.is_empty() {
        settings.categories = default_categories();
    }
    if settings.root_dir.trim().is_empty() {
        settings.root_dir = default_root_dir();
    }
    if settings.hotkey.trim().is_empty() {
        settings.hotkey = "Ctrl+Shift+D".to_string();
    }
    Ok(settings)
}

pub fn save_settings_to_disk(app: &AppHandle, settings: &AppSettings) -> Result<(), String> {
    let path = config_path(app)?;
    write_json_atomic(&path, settings)
}

pub fn load_library_items(app: &AppHandle) -> Result<Vec<LibraryItem>, String> {
    let path = library_path(app)?;
    read_json_or_default(&path)
}

pub fn save_library_items(app: &AppHandle, items: &[LibraryItem]) -> Result<(), String> {
    let path = library_path(app)?;
    write_json_atomic(&path, &items)
}

/// Sanitize a filename safely for Windows filesystems without appending clip timestamps.
pub fn sanitize_filename(raw: &str) -> String {
    let mut cleaned = String::with_capacity(raw.len());
    let mut prev_space = false;

    for ch in raw.chars() {
        if ch.is_control() || matches!(ch, '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*') {
            if !prev_space && !cleaned.is_empty() {
                cleaned.push(' ');
                prev_space = true;
            }
            continue;
        }
        if ch.is_whitespace() {
            if !prev_space && !cleaned.is_empty() {
                cleaned.push(' ');
                prev_space = true;
            }
        } else {
            cleaned.push(ch);
            prev_space = false;
        }
    }

    let trimmed = cleaned.trim_matches(|c: char| c == ' ' || c == '.').to_string();
    let mut truncated: String = trimmed.chars().take(120).collect();
    truncated = truncated.trim_matches(|c: char| c == ' ' || c == '.').to_string();

    if truncated.is_empty() {
        return "video".to_string();
    }

    let upper = truncated.to_ascii_uppercase();
    if WINDOWS_RESERVED_NAMES.contains(&upper.as_str()) {
        return format!("{truncated}_file");
    }

    truncated
}

/// Resolve collision-free path: exact `<stem>.<ext>` if available, else `<stem> (2).<ext>`.
pub fn resolve_unique_path(dir: &Path, stem: &str, ext: &str) -> (PathBuf, String) {
    let safe_stem = sanitize_filename(stem);
    let candidate = dir.join(format!("{safe_stem}.{ext}"));
    if !candidate.exists() {
        return (candidate, safe_stem);
    }

    let mut idx = 2usize;
    loop {
        let numbered = format!("{safe_stem} ({idx})");
        let next = dir.join(format!("{numbered}.{ext}"));
        if !next.exists() {
            return (next, numbered);
        }
        idx += 1;
    }
}

pub fn category_folder(settings: &AppSettings, category: &Category) -> PathBuf {
    if let Some(custom) = &category.custom_folder {
        let trimmed = custom.trim();
        if !trimmed.is_empty() {
            return PathBuf::from(trimmed);
        }
    }
    PathBuf::from(&settings.root_dir).join(sanitize_filename(&category.name))
}

/// Move file across directories, falling back to copy + remove across drives.
pub fn move_file_safely(src: &Path, dst: &Path) -> Result<(), String> {
    if let Some(parent) = dst.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create destination folder {}: {e}", parent.display()))?;
    }
    match fs::rename(src, dst) {
        Ok(()) => Ok(()),
        Err(_) => {
            fs::copy(src, dst).map_err(|e| format!("Failed to copy file to destination: {e}"))?;
            fs::remove_file(src).map_err(|e| format!("Failed to remove source file after copy: {e}"))?;
            Ok(())
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn make_temp_dir(label: &str) -> PathBuf {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let dir = std::env::temp_dir().join(format!("ytdown_test_{label}_{nanos}"));
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn test_sanitize_filename_windows_rules() {
        assert_eq!(
            sanitize_filename(r#"Video <Keren>: "Test" | 100%? *yes*..."#),
            "Video Keren Test 100% yes"
        );
        assert_eq!(sanitize_filename("CON"), "CON_file");
        assert_eq!(sanitize_filename("nul"), "nul_file");
        assert_eq!(sanitize_filename("   ...   "), "video");
        let long_name = "a".repeat(200);
        assert_eq!(sanitize_filename(&long_name).chars().count(), 120);
    }

    #[test]
    fn test_resolve_unique_path_no_timestamp_and_safe_collision() {
        let dir = make_temp_dir("unique");
        let (p1, name1) = resolve_unique_path(&dir, "Meme Lucu", "mp4");
        assert_eq!(name1, "Meme Lucu");
        assert_eq!(p1.file_name().unwrap().to_string_lossy(), "Meme Lucu.mp4");

        fs::write(&p1, b"first").unwrap();
        let (p2, name2) = resolve_unique_path(&dir, "Meme Lucu", "mp4");
        assert_eq!(name2, "Meme Lucu (2)");
        assert_eq!(p2.file_name().unwrap().to_string_lossy(), "Meme Lucu (2).mp4");

        fs::write(&p2, b"second").unwrap();
        let (p3, name3) = resolve_unique_path(&dir, "Meme Lucu", "mp4");
        assert_eq!(name3, "Meme Lucu (3)");
        assert_eq!(p3.file_name().unwrap().to_string_lossy(), "Meme Lucu (3).mp4");

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn test_move_file_between_categories() {
        let dir = make_temp_dir("move");
        let cat_a = dir.join("Meme");
        let cat_b = dir.join("Referensi");
        fs::create_dir_all(&cat_a).unwrap();

        let src = cat_a.join("clip.mp4");
        fs::write(&src, b"video-bytes").unwrap();

        let (dst, stem) = resolve_unique_path(&cat_b, "clip", "mp4");
        assert_eq!(stem, "clip");
        move_file_safely(&src, &dst).unwrap();

        assert!(!src.exists());
        assert!(dst.exists());
        assert_eq!(fs::read(&dst).unwrap(), b"video-bytes");

        let _ = fs::remove_dir_all(&dir);
    }
}
