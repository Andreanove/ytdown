mod downloader;
mod engine;
mod library;
mod models;
mod store;

use downloader::{cancel_download, fetch_metadata, start_download, DownloadManager};
use engine::{
    apply_no_window_std, check_ytdlp_update, get_engine_status, setup_engines, update_ytdlp,
};
use library::{
    delete_library_item, list_library, move_library_item_category, open_file, reveal_in_explorer,
};
use models::AppSettings;
use store::{load_settings, save_settings_to_disk};
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, WindowEvent,
};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

fn show_and_activate_main(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
        let _ = app.emit("window:activated", ());
    }
}

fn toggle_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let visible = window.is_visible().unwrap_or(false);
        let minimized = window.is_minimized().unwrap_or(false);
        let focused = window.is_focused().unwrap_or(false);
        if visible && !minimized && focused {
            let _ = window.hide();
        } else {
            show_and_activate_main(app);
        }
    }
}

fn normalize_shortcut(raw: &str) -> String {
    raw.trim()
        .replace("Ctrl+", "CommandOrControl+")
        .replace("ctrl+", "CommandOrControl+")
}

fn register_global_shortcut(app: &AppHandle, shortcut_str: &str) -> Result<(), String> {
    let gs = app.global_shortcut();
    let _ = gs.unregister_all();
    let normalized = normalize_shortcut(shortcut_str);
    gs.on_shortcut(normalized.as_str(), |app_handle, _shortcut, event| {
        if event.state == ShortcutState::Pressed {
            toggle_main_window(app_handle);
        }
    })
    .map_err(|e| format!("Gagal mendaftarkan shortcut {shortcut_str}: {e}"))
}

#[tauri::command]
fn get_settings(app: AppHandle) -> Result<AppSettings, String> {
    load_settings(&app)
}

#[tauri::command]
fn save_settings(app: AppHandle, settings: AppSettings) -> Result<AppSettings, String> {
    save_settings_to_disk(&app, &settings)?;
    Ok(settings)
}

#[tauri::command]
fn update_hotkey(app: AppHandle, hotkey: String) -> Result<AppSettings, String> {
    register_global_shortcut(&app, &hotkey)?;
    let mut settings = load_settings(&app)?;
    settings.hotkey = hotkey;
    save_settings_to_disk(&app, &settings)?;
    Ok(settings)
}

#[tauri::command]
fn hide_window(app: AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.hide();
    }
}

const AUTOSTART_REG_KEY: &str = r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run";
const AUTOSTART_VALUE_NAME: &str = "YTDown";

pub fn format_autostart_command(exe_path: &std::path::Path) -> String {
    format!("\"{}\" --minimized", exe_path.display())
}

#[tauri::command]
fn get_autostart() -> Result<bool, String> {
    #[cfg(target_os = "windows")]
    {
        let mut cmd = std::process::Command::new("reg");
        cmd.args(["query", AUTOSTART_REG_KEY, "/v", AUTOSTART_VALUE_NAME]);
        apply_no_window_std(&mut cmd);
        let out = cmd
            .output()
            .map_err(|e| format!("Gagal memeriksa registry startup: {e}"))?;
        Ok(out.status.success())
    }
    #[cfg(not(target_os = "windows"))]
    {
        Ok(false)
    }
}

#[tauri::command]
fn set_autostart(enabled: bool) -> Result<bool, String> {
    #[cfg(target_os = "windows")]
    {
        if enabled {
            let exe = std::env::current_exe()
                .map_err(|e| format!("Gagal membaca path aplikasi: {e}"))?;
            let command_str = format_autostart_command(&exe);
            let mut cmd = std::process::Command::new("reg");
            cmd.args([
                "add",
                AUTOSTART_REG_KEY,
                "/v",
                AUTOSTART_VALUE_NAME,
                "/t",
                "REG_SZ",
                "/d",
                &command_str,
                "/f",
            ]);
            apply_no_window_std(&mut cmd);
            let out = cmd
                .output()
                .map_err(|e| format!("Gagal menyimpan startup registry: {e}"))?;
            if !out.status.success() {
                let err = String::from_utf8_lossy(&out.stderr);
                return Err(format!("Gagal mengaktifkan auto-start: {}", err.trim()));
            }
            Ok(true)
        } else {
            let mut cmd = std::process::Command::new("reg");
            cmd.args(["delete", AUTOSTART_REG_KEY, "/v", AUTOSTART_VALUE_NAME, "/f"]);
            apply_no_window_std(&mut cmd);
            let _ = cmd.output();
            Ok(false)
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = enabled;
        Ok(false)
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(DownloadManager::default())
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            show_and_activate_main(app);
        }))
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let settings = load_settings(app.handle()).unwrap_or_default();

            // Setup System Tray
            let open_item = MenuItem::with_id(app, "open", "Buka YTDown", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "quit", "Keluar", true, None::<&str>)?;
            let tray_menu = Menu::with_items(app, &[&open_item, &quit_item])?;

            let mut tray_builder = TrayIconBuilder::with_id("main-tray")
                .menu(&tray_menu)
                .tooltip("YTDown")
                .show_menu_on_left_click(false)
                .on_menu_event(|app_handle, event| match event.id.as_ref() {
                    "open" => show_and_activate_main(app_handle),
                    "quit" => app_handle.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        toggle_main_window(tray.app_handle());
                    }
                });

            if let Some(icon) = app.default_window_icon() {
                tray_builder = tray_builder.icon(icon.clone());
            }
            tray_builder.build(app)?;

            // Register Global Hotkey (non-fatal if another app claimed it)
            let _ = register_global_shortcut(app.handle(), &settings.hotkey);

            // Show main window on normal launch; stay silent in tray when launched with --minimized
            let start_minimized = std::env::args().any(|a| a == "--minimized");
            if !start_minimized {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }

            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .invoke_handler(tauri::generate_handler![
            get_settings,
            save_settings,
            update_hotkey,
            hide_window,
            get_autostart,
            set_autostart,
            get_engine_status,
            check_ytdlp_update,
            setup_engines,
            update_ytdlp,
            fetch_metadata,
            start_download,
            cancel_download,
            list_library,
            reveal_in_explorer,
            open_file,
            move_library_item_category,
            delete_library_item,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::Path;

    #[test]
    fn test_format_autostart_command() {
        let p = Path::new(r"C:\Program Files\YTDown\ytdown.exe");
        assert_eq!(
            format_autostart_command(p),
            r#""C:\Program Files\YTDown\ytdown.exe" --minimized"#
        );
    }
}
