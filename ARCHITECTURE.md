# YTDown — Architecture

This document describes the technical architecture, module responsibilities, IPC contract, and Windows integration of **YTDown**.

---

## System Overview

YTDown pairs a lightweight **React + TypeScript** UI running inside Windows **WebView2** with a **Rust (Tauri v2)** backend that manages system tray lifecycle, global shortcuts, binary engine management, `yt-dlp`/`ffmpeg` subprocess orchestration, and atomic local storage.

```mermaid
flowchart LR
    subgraph UI["Frontend (React + TypeScript in WebView2)"]
        APP["App.tsx\n(Global Shortcuts, Clipboard Hook,\nTheme & Modal State)"]
        DL["DownloadTab.tsx\n(URL, Metadata Preview,\nFilename, Category Presets,\nClipRangeControl)"]
        LIB["LibraryTab.tsx\n(Category Filter, Search,\nPlay, Explorer, 1-Click Move)"]
        MOD["SettingsModal & EngineSetupModal\n(Root Dir, Hotkey, Autostart,\nCategory CRUD, Engine Setup)"]
    end

    subgraph IPC["Tauri v2 IPC"]
        CMD["Commands (invoke)"]
        EVT["Events (window:activated,\ndownload:progress, engine:setup-progress)"]
    end

    subgraph CORE["Rust Backend (src-tauri/src/)"]
        LIBRS["lib.rs\n(Single Instance, Tray, Hotkey,\nAutostart Registry, Close-to-Tray)"]
        ENG["engine.rs\n(Auto-download & Update\nyt-dlp.exe + ffmpeg.exe)"]
        DWN["downloader.rs\n(Metadata Fetch, Arg Builder,\nStaging Runner, Progress Parser)"]
        LIBMOD["library.rs\n(List, Open, Reveal in Explorer,\nMove Category, Delete)"]
        STR["store.rs\n(Atomic JSON Persistence,\nFilename Sanitizer, Safe Move)"]
    end

    subgraph OS["Windows OS & Disk"]
        BIN["%APPDATA%/com.ytdown.app/bin/\nyt-dlp.exe, ffmpeg.exe"]
        DATA["%APPDATA%/com.ytdown.app/\nconfig.json, library.json"]
        OUT["<RootDir>/<Category>/\nor Custom Category Folder"]
        REG["HKCU\\...\\Run\\YTDown\n(Silent --minimized Startup)"]
    end

    APP --> DL
    APP --> LIB
    APP --> MOD
    UI <--> CMD
    EVT --> APP

    CMD --> LIBRS
    CMD --> ENG
    CMD --> DWN
    CMD --> LIBMOD

    LIBRS --> STR
    LIBRS --> REG
    ENG --> BIN
    DWN --> BIN
    DWN --> STR
    DWN -->|atomic move| OUT
    LIBMOD --> STR
    LIBMOD -->|explorer /select & move| OUT
    STR --> DATA
```

---

## Repository Layout

```text
ytdown/
├── index.html                      # Vite entry HTML
├── package.json                    # Frontend dependencies & scripts
├── tsconfig.json                   # Strict TypeScript configuration
├── vite.config.ts                  # Vite dev server (port 1420) & bundler config
├── README.md
├── ARCHITECTURE.md
├── LICENSE
├── src/
│   ├── main.tsx                    # React root mount
│   ├── App.tsx                     # Root state, keyboard ergonomics, Tauri event listeners
│   ├── api.ts                      # Typed wrapper over Tauri commands, events, clipboard & dialog
│   ├── types.ts                    # Shared TypeScript interfaces matching Rust models
│   ├── utils/
│   │   └── format.ts               # Time formatting/parsing, filename sanitization, byte/date helpers
│   ├── styles/
│   │   └── theme.css               # 3-layer Apple HIG theme variables (Dark/Light, Blue, Indigo)
│   └── components/
│       ├── DownloadTab.tsx         # 3-zone 1-screen download UI & progress/completion footer
│       ├── ClipRangeControl.tsx    # Collapsible MM:SS inputs & dual-thumb range slider
│       ├── LibraryTab.tsx          # Category-filtered list, search, 1-click move & Explorer actions
│       ├── SettingsModal.tsx       # Grouped inset settings, category CRUD, autostart & engine controls
│       └── EngineSetupModal.tsx    # First-run yt-dlp/ffmpeg setup progress modal
└── src-tauri/
    ├── Cargo.toml                  # Rust crate dependencies
    ├── build.rs                    # tauri-build codegen
    ├── tauri.conf.json             # Frameless 740x560 window, hidden-by-default startup, CSP
    ├── capabilities/
    │   └── default.json            # Minimal Tauri v2 capability permissions
    ├── icons/                      # Generated PNG & ICO application icons
    └── src/
        ├── main.rs                 # Windows subsystem entrypoint
        ├── lib.rs                  # App setup, tray, global hotkey, autostart, command registration
        ├── models.rs               # Serde structs shared across backend & IPC
        ├── store.rs                # Atomic JSON I/O, Windows filename rules, safe cross-drive move
        ├── engine.rs               # yt-dlp/ffmpeg resolution, GitHub downloader, zip extraction
        ├── downloader.rs           # Metadata & download runner, arg builder, progress parser, cancel
        └── library.rs              # Library queries, Explorer integration, category moves, deletion
```

---

## Key Architectural Decisions & Trade-offs

| Decision | Choice | Rationale |
| :--- | :--- | :--- |
| **Desktop Shell** | Tauri v2 (Rust + WebView2) | Uses the OS-provided WebView2 runtime on Windows, keeping the binary small (~15.7 MB), RAM usage low, and cold wake-ups near-instant compared to Electron. |
| **Persistence** | Atomic JSON files (`config.json`, `library.json`) | Writes to `*.json.tmp` and renames atomically via `store::write_json_atomic`. Avoids SQLite migration overhead for a lightweight solo utility while preventing half-written corruption. |
| **Clipboard Detection** | Passive-Smart (`window:activated`) | Reads the clipboard only when the user explicitly opens YTDown via the global hotkey, tray click, or Paste button—never hijacking focus during normal link copying. |
| **External Binaries** | Runtime download into AppData `bin/` | `yt-dlp.exe` and `ffmpeg.exe` are not bundled in the repository or installer. First-run setup fetches official builds into AppData so the repo stays clean and `yt-dlp` updates take one click. |
| **Frameless Window** | `decorations: false` + custom titlebar | Enables an uncluttered symmetric 52px Apple-inspired header (`data-tauri-drag-region`) with centered `Download \| Library` switcher and zero native Windows titlebar chrome. |

---

## Rust Backend Modules & IPC Surface

### Modules

- **`models.rs`**: Defines `OutputFormat` (`Mp4`, `Mp3`, `Wav`), `Category`, `AppSettings`, `VideoMetadata`, `ClipRange`, `DownloadRequest`, `DownloadProgressEvent`, `LibraryItem`, `LibraryItemView`, `EngineStatus`, and `EngineSetupProgressEvent`.
- **`store.rs`**: Manages `config.json` and `library.json` in `app_data_dir()`, creates default settings (`root_dir` under Windows `Videos\YTDown`, 4 starter categories: `Meme`, `Referensi`, `Musik`, `SFX`), sanitizes filenames against Windows illegal characters and reserved device names (`CON`, `PRN`, `AUX`, `NUL`, `COM1–9`, `LPT1–9`), resolves unique paths (`stem (2).ext` on collision without adding clip timestamps), and performs cross-drive safe file moves (`fs::rename` with `fs::copy` + `fs::remove_file` fallback).
- **`engine.rs`**: Resolves `yt-dlp.exe` and `ffmpeg.exe` (AppData `bin/` first, `PATH` fallback). Downloads official `yt-dlp.exe` and FFmpeg archives (`BtbN/FFmpeg-Builds` primary, `gyan.dev` fallback), extracts only `ffmpeg.exe` and `ffprobe.exe`, and handles daily-throttled GitHub release checks (`check_ytdlp_update`).
- **`downloader.rs`**: Holds `DownloadManager` state (`active_download_pid`, `download_cancelled`, `active_metadata_pid`). Cancelling a download or starting a new metadata fetch terminates the child process tree via `taskkill /PID <pid> /T /F` (hidden with `CREATE_NO_WINDOW`) so no orphaned `ffmpeg.exe` processes remain.
- **`library.rs`**: Queries `library.json` with live `exists_on_disk` checks, opens files via `tauri-plugin-opener`, highlights files in Explorer via `explorer.exe /select,<path>`, moves files between category folders, and removes items.
- **`lib.rs`**: Configures `single-instance`, System Tray (`TrayIconBuilder`), dynamic Global Hotkey (`tauri-plugin-global-shortcut`), `CloseRequested` → `window.hide()`, silent `--minimized` startup visibility, and Windows Startup registry commands.

### Tauri Commands

| Command | Module | Purpose |
| :--- | :--- | :--- |
| `get_settings` / `save_settings` | `lib.rs` | Load and atomically persist `AppSettings` |
| `update_hotkey` | `lib.rs` | Re-register global shortcut live and save it |
| `hide_window` | `lib.rs` | Hide the main window back to System Tray |
| `get_autostart` / `set_autostart` | `lib.rs` | Query or toggle `HKCU\...\Run\YTDown` (`"<exe>" --minimized`) |
| `get_engine_status` | `engine.rs` | Report readiness and installed versions of `yt-dlp` & `ffmpeg` |
| `check_ytdlp_update` | `engine.rs` | Check GitHub latest release (throttled to 24h unless `force: true`) |
| `setup_engines` / `update_ytdlp` | `engine.rs` | Download/extract `yt-dlp.exe` & `ffmpeg.exe` into AppData `bin/` |
| `fetch_metadata` | `downloader.rs` | Run `yt-dlp --dump-single-json --no-playlist --skip-download` |
| `start_download` / `cancel_download` | `downloader.rs` | Run download/clip pipeline in staging dir or kill active process tree |
| `list_library` | `library.rs` | Return `LibraryItemView[]` with disk existence flags |
| `open_file` / `reveal_in_explorer` | `library.rs` | Open media in default app or highlight in Windows Explorer |
| `move_library_item_category` | `library.rs` | Move file on disk to target category folder and update `library.json` |
| `delete_library_item` | `library.rs` | Remove entry from `library.json` (and optionally delete file on disk) |

### Tauri Events

| Event | Emitter | Payload |
| :--- | :--- | :--- |
| `window:activated` | `lib.rs` (Tray / Hotkey / Single-instance) | `()` — triggers passive-smart clipboard check in `App.tsx` |
| `download:progress` | `downloader.rs` | `DownloadProgressEvent` (`phase`, `percent`, `speed`, `eta`, `message`) |
| `engine:setup-progress` | `engine.rs` | `EngineSetupProgressEvent` (`step`, `percent`, `done`, `error`) |

---

## Download, Codec & Clipping Pipeline

```mermaid
sequenceDiagram
    participant UI as DownloadTab (React)
    participant DWN as downloader.rs
    participant YT as yt-dlp.exe + ffmpeg.exe
    participant FS as Category Folder

    UI->>DWN: start_download(DownloadRequest)
    DWN->>FS: Create .ytdown_tmp_<uuid> staging dir
    DWN->>YT: Spawn with CREATE_NO_WINDOW + --no-playlist
    Note over DWN,YT: MP4: -S "res:H,vcodec:h264,acodec:aac,ext:mp4:m4a"<br/>Clip: --download-sections "*start-end" (+ --force-keyframes-at-cuts for MP4)
    loop stdout & stderr lines
        YT-->>DWN: PROG:%|speed|eta OR ffmpeg time=HH:MM:SS.xx
        DWN-->>UI: emit("download:progress")
    end
    alt Success
        DWN->>FS: resolve_unique_path(user filename, no clip timestamp)
        DWN->>FS: Atomic move from staging -> final file & delete staging dir
        DWN->>FS: Prepend LibraryItem to library.json
        DWN-->>UI: Return LibraryItemView
    else Cancelled or Error
        DWN->>YT: taskkill /PID /T /F (if cancelled)
        DWN->>FS: Delete .ytdown_tmp_<uuid> cleanly
    end
```

### Key Pipeline Guarantees

1. **Staging Isolation**: Downloads always run inside `<target_dir>/.ytdown_tmp_<uuid>/`. Partial `.part` or `.ytdl` files never pollute the user's category folders if a download fails or is cancelled.
2. **MP4 Compatibility vs. High Resolution**: Using `-f "bv*[height<=H]+ba/b[height<=H]/b"` paired with `-S "res:H,vcodec:h264,acodec:aac,ext:mp4:m4a"` guarantees `H.264 + AAC` for `360p`–`1080p` while allowing `1440p` and `4K` to select full-resolution VP9/AV1 streams because `res:H` takes sorting precedence.
3. **Dual-Mode Progress**: `parse_progress_line` parses both `yt-dlp`'s custom `PROG:` template and `ffmpeg`'s `time=HH:MM:SS.xx` lines (computing percentage against `end_sec - start_sec` when clipping).

---

## Windows Integration Details

- **No Console Flash**: Every `tokio::process::Command` and `std::process::Command` in `engine.rs`, `downloader.rs`, and `lib.rs` applies `CREATE_NO_WINDOW` (`0x08000000`).
- **Silent Boot (`--minimized`)**: `tauri.conf.json` sets `"visible": false` on the main window. On startup, `lib.rs` only calls `window.show()` if `--minimized` is absent from `std::env::args()`.
- **Per-User Startup Registry**: `set_autostart` writes `"<current_exe_path>" --minimized` to `HKCU\Software\Microsoft\Windows\CurrentVersion\Run\YTDown` via `reg.exe`, requiring no Administrator elevation.

---

## Frontend Architecture

- **State & Shortcuts (`App.tsx`)**: Owns `AppSettings`, `libraryItems`, `engineStatus`, metadata debounce (`320 ms`), download phase, and global keybindings (`Tab` switches Download ↔ Library when no modal is open, `Esc` closes modals or hides to tray, `Enter` starts download).
- **3-Layer Apple HIG Styling (`src/styles/theme.css`)**:
  - Neutral Dark (`#1c1c1e` / `#252528`) and Light (`#fbfbfd` / `#f2f2f7`) surfaces with specular inner top highlights (`inset 0 1px 0`).
  - **Primary Accent (Apple Blue)**: Primary Download CTA, progress track, active `Potong` toggle, focus rings.
  - **Secondary Accent (Apple Indigo)**: Active category pill and library category filter, visually separating *destination folder* from *action controls*.
  - **Semantic Green / Red**: Strictly reserved for completion checks, engine health dots, validation errors, and destructive hover states.

---

## Testing & Verification

Run the Rust unit test suite (`8` tests covering filename sanitization, collision resolution, `yt-dlp` argument construction, progress line parsing, cross-directory file moves, and autostart command formatting) and the frontend typecheck/build:

```powershell
cargo test --manifest-path src-tauri/Cargo.toml
npm run build
```
