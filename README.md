# YTDown

A lightweight, fast-opening Windows desktop YouTube downloader built with **Tauri v2**, **Rust**, and **React**, designed around a single-screen workflow with automatic category folder organization.

![Platform](https://img.shields.io/badge/platform-Windows-0a84ff?style=flat-square)
![Framework](https://img.shields.io/badge/Tauri-v2-5e5ce6?style=flat-square)
![Backend](https://img.shields.io/badge/Rust-backend-orange?style=flat-square)
![Frontend](https://img.shields.io/badge/React-TypeScript-3178c6?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-30d158?style=flat-square)

**Website & Direct Download:** [andreanove.github.io/ytdown](https://andreanove.github.io/ytdown/) *(Windows 10/11)*

<!-- PROMO VIDEO: Replace the <p>...</p> block below with the bare https://github.com/user-attachments/assets/... URL after uploading docs/media/ytdown-promo.mp4 on GitHub -->
<p align="center">
  <a href="https://andreanove.github.io/ytdown/#promo">
    <img src="docs/media/promo-poster.jpg" alt="YTDown Official Promo Video (0:24)" width="820" />
  </a>
  <br />
  <sub><b>▶ Watch Official Promo (0:24)</b> — <a href="https://andreanove.github.io/ytdown/#promo">Open interactive preview on website</a></sub>
</p>

---

## Screenshots

| **Frame-Accurate Time-Range Clipping** | **In-App Library & 1-Click Category Move** |
| :---: | :---: |
| <img src="docs/images/feature-clip.png" alt="Time-Range Clipping" width="420" /><br/><sub>Cut specific segments with `MM:SS` inputs & visual dual-thumb slider — no auto-timestamp added to filenames.</sub> | <img src="docs/images/feature-library.png" alt="Library & 1-Click Move" width="420" /><br/><sub>Filter by category, search instantly, open in Explorer, or move files between folders in one click.</sub> |
| **Settings, Silent Tray Auto-Start & Engine Updates** | **Clean Light Mode Parity** |
| <img src="docs/images/feature-settings.png" alt="Settings & Auto-Start" width="420" /><br/><sub>Configure root folder, global hotkey, silent Windows startup (`--minimized`), custom categories, and `yt-dlp` updates.</sub> | <img src="docs/images/feature-light-mode.png" alt="Light Mode" width="420" /><br/><sub>Switch smoothly between Dark and Light modes with consistent 3-layer Apple-inspired visual hierarchy.</sub> |

---

## Features

- **Instant & Lightweight**: Uses Windows WebView2 instead of bundling Chromium (~15.7 MB binary, low memory footprint, instant wake-up).
- **System Tray + Passive-Smart Clipboard**: Lives quietly in the Windows System Tray without stealing focus whenever you copy a link. Press `Ctrl+Shift+D` (or click the tray icon) to open the window and automatically fill any YouTube URL currently on your clipboard.
- **1-Screen Category Smart Presets**: Pick a category (`Meme`, `Reference`, `Music`, `SFX`, or your own custom categories) and YTDown automatically applies that category's preferred format and quality — while still letting you override anything before downloading.
- **Editable Filename Before Download**: Pre-filled from a sanitized video title and editable directly before starting the download. Never appends unwanted clip timestamps to your filenames, and safely resolves collisions (`file (2).mp4`) instead of overwriting existing files.
- **Frame-Accurate Time-Range Clipping**: Toggle **Trim** to download only a specific segment (e.g., a 5-second meme clip from a 2-hour video) using `yt-dlp --download-sections` + `--force-keyframes-at-cuts` for MP4, controlled via `MM:SS` inputs or a dual-thumb range slider.
- **Editor-Ready MP4 Priority**: Prioritizes **H.264 + AAC** for `MP4` up to `1080p` so downloads play and import cleanly across Windows Media Player, Discord, Premiere Pro, CapCut, and DaVinci Resolve (falling back to native VP9/AV1 for `1440p` / `4K`). Also supports `MP3` (`320` / `192` / `128 kbps`) and lossless `WAV`.
- **Single-Video Safety**: Always passes `--no-playlist` so links containing `&list=...` will not accidentally download an entire playlist.
- **Auto-Managed Engines**: Automatically downloads official `yt-dlp.exe` and `ffmpeg.exe` binaries on first run into `%APPDATA%\com.ytdown.app\bin\` with hidden console windows (`CREATE_NO_WINDOW`), plus non-blocking daily update checks and 1-click `yt-dlp` updates in Settings.
- **In-App Library & 1-Click Category Move**: Filter by category, search downloaded files, play files directly, reveal & highlight files in Windows Explorer (`explorer /select`), or move a file to another category in one click (automatically moving the file on disk, including across drives).
- **Silent Windows Auto-Start**: Optional per-user startup toggle (*Start automatically in Tray*) in Settings that launches YTDown hidden in the System Tray (`--minimized`) when Windows boots.

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + Shift + D` | Global hotkey: toggle window from/to System Tray & read clipboard YouTube URL *(customizable)* |
| `Tab` | Switch cleanly between **Download** and **Library** tabs |
| `Enter` | Start download immediately (when on the Download tab) |
| `Esc` | Close open Settings/Setup modal, or minimize window to System Tray |

---

## Installation (Windows)

1. Download the latest Windows installer (`YTDown_0.1.0_x64-setup.exe`) or portable binary (`ytdown.exe`) from the [GitHub Releases](https://github.com/Andreanove/ytdown/releases) page.
2. Run the installer and launch **YTDown**.
3. On first launch, YTDown will automatically download `yt-dlp.exe` and `ffmpeg.exe` into `%APPDATA%\com.ytdown.app\bin\` so no manual PATH setup is required.
4. *(Optional)* Open **Settings** (gear icon) and turn on **Start automatically in Tray** so `Ctrl+Shift+D` stays ready after every Windows restart.

> **Note:** Default downloads are saved under your Windows `Videos\YTDown\<Category>\` folder. You can change the root folder or assign a custom folder per category inside **Settings**.

---

## Building from Source

### Prerequisites (Windows)

- [Node.js](https://nodejs.org/) (v20+)
- [Rust](https://www.rust-lang.org/tools/install) (stable `x86_64-pc-windows-msvc` toolchain)
- [Visual Studio 2022 Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) (Desktop development with C++)
- Microsoft Edge WebView2 Runtime (pre-installed on Windows 10/11)

### Commands

```powershell
# 1. Clone the repository
git clone https://github.com/Andreanove/ytdown.git
cd ytdown

# 2. Install frontend dependencies
npm install

# 3. Run in development mode
npm run tauri dev

# 4. Run Rust unit tests & frontend typecheck/build
cargo test --manifest-path src-tauri/Cargo.toml
npm run build

# 5. Build production executable & NSIS installer
npm run tauri build
```

Built artifacts are placed in:
- Executable: `src-tauri/target/release/ytdown.exe`
- NSIS Installer: `src-tauri/target/release/bundle/nsis/`

---

## Architecture

For a detailed breakdown of the Tauri IPC commands/events, download & clipping pipeline, filename sanitization, Windows tray/autostart integration, and frontend state structure, see [ARCHITECTURE.md](ARCHITECTURE.md).

---

## Development Note (Transparency)

This project was built by a **solo developer** using an **AI-assisted development workflow (vibecoding)** out of an urgent, practical need for a lightweight daily YouTube downloader that stays out of the way and keeps downloaded clips neatly organized.

- Every UX flow, keyboard shortcut, folder rule, and architectural trade-off was explicitly specified, reviewed, and daily-driven by the author.
- Core backend behavior (filename sanitization, collision handling, `yt-dlp` argument construction, progress parsing, file moves, and autostart command formatting) is verified with Rust unit tests (`cargo test`).
- Since this is a solo utility project, maintenance time may be limited—**bug reports, code reviews, and pull requests are very welcome**.

---

## Credits & Disclaimer

- Powered by [yt-dlp](https://github.com/yt-dlp/yt-dlp) (Unlicense) and [FFmpeg](https://ffmpeg.org/) (GPL/LGPL) — neither binary is bundled in this repository; both are downloaded separately from their official releases at runtime.
- Built with [Tauri](https://tauri.app/), [React](https://react.dev/), and [Lucide Icons](https://lucide.dev/).
- **Disclaimer**: YTDown is intended for downloading and organizing content you have the right to save (such as personal references, Creative Commons material, or royalty-free assets). Please respect copyright laws and YouTube's Terms of Service.

---

## License

Released under the [MIT License](LICENSE).
