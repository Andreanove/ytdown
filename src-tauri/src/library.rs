use crate::models::LibraryItemView;
use crate::store::{
    category_folder, load_library_items, load_settings, move_file_safely, resolve_unique_path,
    save_library_items,
};
use std::fs;
use std::path::Path;
use std::process::Command;
use tauri::AppHandle;
use tauri_plugin_opener::OpenerExt;

#[tauri::command]
pub fn list_library(app: AppHandle) -> Result<Vec<LibraryItemView>, String> {
    let items = load_library_items(&app)?;
    Ok(items
        .into_iter()
        .map(|item| {
            let exists_on_disk = Path::new(&item.file_path).is_file();
            LibraryItemView {
                item,
                exists_on_disk,
            }
        })
        .collect())
}

#[tauri::command]
pub fn reveal_in_explorer(file_path: String) -> Result<(), String> {
    let path = Path::new(&file_path);
    #[cfg(target_os = "windows")]
    {
        if path.exists() {
            Command::new("explorer.exe")
                .arg(format!("/select,{}", path.display()))
                .spawn()
                .map_err(|e| format!("Gagal membuka Explorer: {e}"))?;
        } else if let Some(parent) = path.parent() {
            if parent.exists() {
                Command::new("explorer.exe")
                    .arg(parent)
                    .spawn()
                    .map_err(|e| format!("Gagal membuka folder: {e}"))?;
            } else {
                return Err("File dan foldernya tidak ditemukan di disk.".to_string());
            }
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        let target = path.parent().unwrap_or(path);
        Command::new("xdg-open")
            .arg(target)
            .spawn()
            .map_err(|e| format!("Gagal membuka file manager: {e}"))?;
    }
    Ok(())
}

#[tauri::command]
pub fn open_file(app: AppHandle, file_path: String) -> Result<(), String> {
    if !Path::new(&file_path).exists() {
        return Err("File tidak ditemukan di disk.".to_string());
    }
    app.opener()
        .open_path(file_path, None::<&str>)
        .map_err(|e| format!("Gagal memutar/membuka file: {e}"))
}

#[tauri::command]
pub fn move_library_item_category(
    app: AppHandle,
    item_id: String,
    target_category_id: String,
) -> Result<LibraryItemView, String> {
    let settings = load_settings(&app)?;
    let target_cat = settings
        .categories
        .iter()
        .find(|c| c.id == target_category_id)
        .ok_or_else(|| "Kategori tujuan tidak ditemukan.".to_string())?;

    let mut items = load_library_items(&app)?;
    let idx = items
        .iter()
        .position(|i| i.id == item_id)
        .ok_or_else(|| "Item tidak ditemukan di Library.".to_string())?;

    if items[idx].category_id == target_category_id {
        let exists = Path::new(&items[idx].file_path).is_file();
        return Ok(LibraryItemView {
            item: items[idx].clone(),
            exists_on_disk: exists,
        });
    }

    let src = Path::new(&items[idx].file_path).to_path_buf();
    let target_dir = category_folder(&settings, target_cat);

    let exists_on_disk = if src.is_file() {
        let ext = src
            .extension()
            .and_then(|e| e.to_str())
            .unwrap_or(items[idx].format.ext());
        let (dst, new_stem) = resolve_unique_path(&target_dir, &items[idx].filename, ext);
        move_file_safely(&src, &dst)?;
        items[idx].filename = new_stem;
        items[idx].file_path = dst.to_string_lossy().to_string();
        true
    } else {
        false
    };

    items[idx].category_id = target_category_id;
    let updated = items[idx].clone();
    save_library_items(&app, &items)?;

    Ok(LibraryItemView {
        item: updated,
        exists_on_disk,
    })
}

#[tauri::command]
pub fn delete_library_item(
    app: AppHandle,
    item_id: String,
    delete_file_from_disk: bool,
) -> Result<(), String> {
    let mut items = load_library_items(&app)?;
    if let Some(pos) = items.iter().position(|i| i.id == item_id) {
        let removed = items.remove(pos);
        if delete_file_from_disk {
            let p = Path::new(&removed.file_path);
            if p.is_file() {
                fs::remove_file(p)
                    .map_err(|e| format!("Gagal menghapus file di disk: {e}"))?;
            }
        }
        save_library_items(&app, &items)?;
    }
    Ok(())
}
