/* ==========================================================================
   YTDown Showcase — antigravity.google × Apple Craft Interactive Script
   ========================================================================== */

(() => {
  "use strict";

  const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const TRANSLATIONS = {
    en: {
      nav_why: "Why YTDown",
      nav_features: "Features",
      nav_workflow: "Workflow",
      nav_about: "About",
      nav_download: "Download",

      theme_dark: "Dark",
      theme_light: "Light",

      promo_unmute: "Enable Sound",
      promo_mute: "Mute",
      promo_theater_title: "YTDown — Official Promo",
      promo_theater_caption: "Lightweight Windows YouTube downloader & frame-accurate clipper",

      hero_eyebrow: "Windows 10/11 · 100% Ad-Free · Open Source",
      hero_title_html:
        'Download YouTube clips.<br /><span class="title-muted">Zero ads, zero messy folders.</span>',
      hero_sub:
        "Built for meme creators and YouTube editors. Pick a category template, rename before saving, and grab the exact 5-second clip you need — cleanly organized in one window.",
      hero_cta: "Download Setup for Windows",
      hero_github: "View on GitHub ↗",
      hero_platform_note:
        "Currently built & tested for Windows 10/11 (64-bit) only · Direct setup installer · Free & Open Source (MIT)",
      click_zoom: "Click to zoom",

      why_title: "No sketchy sites. No sorting chores.",
      why_sub: "Designed to replace ad-filled web downloaders and cluttered Downloads folders.",
      why_1_title: "100% Clean & Ad-Free",
      why_1_desc:
        "Skip pop-up ads, redirects, and fake download buttons. Everything runs locally on your Windows PC with zero tracking.",
      why_2_title: "Zero Manual File Sorting",
      why_2_desc:
        "Category templates (Meme, Reference, Music, SFX, or custom) automatically apply format & quality and save directly to tidy folders.",
      why_3_title: "Made for Meme & Video Creators",
      why_3_desc:
        "Grab a 5-second H.264 clip or clean WAV sound effect from a 2-hour video — ready immediately for Premiere, CapCut, DaVinci, or Discord.",

      feat_title: "Focused tools for a fast daily loop.",
      feat_sub: "Select any feature to smoothly cross-fade through the real desktop UI.",
      tab_clip: "Time-Range Clip",
      tab_library: "Library & 1-Click Move",
      tab_settings: "Tray Auto-Start & Engine",
      tab_light: "Dark & Light Mode",

      feat_clip_badge: "Precision Cutting",
      feat_clip_heading: "Download only the 5 seconds you need.",
      feat_clip_desc:
        "Stop downloading two-hour podcasts just to extract one reaction clip. Cut exact timestamps with frame-accurate MP4 keyframes.",
      feat_clip_li1: "Flexible MM:SS inputs synced with a visual dual-thumb slider",
      feat_clip_li2: "Editable pre-download filename — no unwanted auto-timestamps",
      feat_clip_li3: "H.264 + AAC prioritized up to 1080p for instant editor compatibility",

      feat_lib_badge: "Clean Organization",
      feat_lib_heading: "Search, play, and re-sort files in one click.",
      feat_lib_desc:
        "Every downloaded clip and audio track is indexed by category so you never have to dig through a cluttered Downloads folder again.",
      feat_lib_li1: "Instant search & category filter pills with live counts",
      feat_lib_li2: "Highlight any file directly inside Windows Explorer",
      feat_lib_li3: "Move files between folders (even across drives) in one click",

      feat_set_badge: "Zero Maintenance",
      feat_set_heading: "Ready after every boot, engines self-managed.",
      feat_set_desc:
        "Flip on silent tray auto-start once and summon YTDown anytime with Ctrl+Shift+D. yt-dlp and FFmpeg install automatically on first run.",
      feat_set_li1: "Silent --minimized Windows startup toggle (no Admin required)",
      feat_set_li2: "Custom destination folders & smart presets per category",
      feat_set_li3: "1-click yt-dlp updates without touching a terminal",

      feat_light_badge: "Calm Interface",
      feat_light_heading: "Consistent Dark & Light modes, day or night.",
      feat_light_desc:
        "Designed with a restrained 3-layer visual hierarchy so format choices, destinations, and actions remain effortless to scan.",
      feat_light_li1: "Switch views instantly via Tab; dismiss back to tray with Esc",
      feat_light_li2: "Always passes --no-playlist to prevent accidental batch downloads",
      feat_light_li3: "Safe collision numbering (2) instead of overwriting existing files",

      wf_title: "Stay in flow with four keys.",
      wf_sub: "Silent in the background until summoned, then finished in seconds.",
      wf_1_title: "Wake & Read Clipboard",
      wf_1_desc:
        "Lives quietly in the tray and reads YouTube URLs passively only when you summon it.",
      wf_2_title: "Download ↔ Library",
      wf_2_desc:
        "Flip effortlessly between the downloader screen and your categorized file library.",
      wf_3_title: "One-Key Start",
      wf_3_desc:
        "Pick your category template, tweak the filename if needed, and press Enter.",
      wf_4_title: "Dismiss to Tray",
      wf_4_desc:
        "Hide the window straight back to the Windows System Tray with hotkeys active.",

      about_title: "Under the hood & story.",
      about_sub: "Lightweight native stack paired with transparent solo-builder notes.",
      tech_kicker: "Architecture",
      tech_title: "Small binary, native performance.",
      tech_desc:
        "Built with Tauri v2 and Windows WebView2 instead of bundling Chromium (~15.7 MB installer). Subprocesses run with CREATE_NO_WINDOW, config/library JSON writes are atomic, and 8 Rust unit tests verify argument, filename, and move logic.",
      tech_link: "Read ARCHITECTURE.md →",

      dev_kicker: "Development Note",
      dev_title: "Honest solo-builder story.",
      dev_desc_1:
        "YTDown was created by a solo developer using an AI-assisted workflow (vibecoding) out of an urgent daily need: downloading clips cleanly without ads and keeping meme & reference folders organized automatically.",
      dev_desc_2:
        "Every shortcut, category rule, and UI detail was directed and daily-tested by the author. Bug reports, reviews, and pull requests from the community are genuinely welcome.",
      dev_portfolio: "Portfolio →",
      dev_releases: "GitHub Releases →",

      footer_credits:
        "Powered by yt-dlp & FFmpeg (downloaded separately on first run). Built & tested on Windows 10/11."
    },

    id: {
      nav_why: "Kenapa YTDown",
      nav_features: "Fitur",
      nav_workflow: "Alur",
      nav_about: "Tentang",
      nav_download: "Download",

      theme_dark: "Dark",
      theme_light: "Light",

      promo_unmute: "Nyalakan Suara",
      promo_mute: "Bisukan",
      promo_theater_title: "YTDown — Promo Resmi",
      promo_theater_caption: "Downloader & pemotong klip YouTube ringan untuk Windows",

      hero_eyebrow: "Windows 10/11 · 100% Tanpa Iklan · Open Source",
      hero_title_html:
        'Download klip YouTube.<br /><span class="title-muted">Tanpa iklan, tanpa folder berantakan.</span>',
      hero_sub:
        "Dibuat khusus untuk kreator meme dan editor YouTube. Pilih template kategori, ubah nama sebelum unduh, dan ambil potongan 5 detik yang dibutuhkan — rapi dalam satu jendela.",
      hero_cta: "Download Setup untuk Windows",
      hero_github: "Lihat di GitHub ↗",
      hero_platform_note:
        "Saat ini masih khusus & diuji di Windows 10/11 (64-bit) · Langsung mengunduh file setup · Gratis & Open Source (MIT)",
      click_zoom: "Klik untuk zoom",

      why_title: "Bebas situs iklan. Bebas pindah file manual.",
      why_sub: "Dirancang untuk menggantikan situs download penuh iklan dan folder Downloads yang berantakan.",
      why_1_title: "100% Bersih Tanpa Iklan",
      why_1_desc:
        "Tidak perlu lagi berhadapan dengan pop-up iklan, redirect, atau tombol palsu. Semua berjalan lokal di Windows tanpa pelacakan.",
      why_2_title: "Tanpa Ribet Pindah File",
      why_2_desc:
        "Template kategori (Meme, Reference, Music, SFX, atau custom) otomatis mengatur format & kualitas lalu menyimpan ke folder yang tepat.",
      why_3_title: "Pas untuk Kreator Meme & YouTube",
      why_3_desc:
        "Ambil klip 5 detik H.264 atau efek suara WAV bersih dari video 2 jam — langsung siap masuk Premiere, CapCut, DaVinci, atau Discord.",

      feat_title: "Alat ringkas untuk alur harian yang cepat.",
      feat_sub: "Pilih fitur di bawah untuk melihat pratinjau UI desktop dengan transisi mulus.",
      tab_clip: "Potong Waktu (Clip)",
      tab_library: "Library & Pindah 1-Klik",
      tab_settings: "Auto-Start Tray & Engine",
      tab_light: "Mode Dark & Light",

      feat_clip_badge: "Potong Presisi",
      feat_clip_heading: "Unduh tepat 5 detik yang kamu butuhkan.",
      feat_clip_desc:
        "Tidak perlu mengunduh podcast 2 jam hanya demi 1 klip reaksi meme. Potong rentang waktu akurat hingga per detik.",
      feat_clip_li1: "Input MM:SS fleksibel yang sinkron dengan dual-thumb range slider",
      feat_clip_li2: "Nama file bebas diedit sebelum unduh — tanpa akhiran waktu otomatis",
      feat_clip_li3: "Prioritas H.264 + AAC hingga 1080p agar langsung mulus di editor video",

      feat_lib_badge: "Manajemen Rapi",
      feat_lib_heading: "Cari, putar, dan rapikan file dalam satu klik.",
      feat_lib_desc:
        "Setiap klip video dan audio otomatis tercatat per kategori supaya kamu tidak perlu membongkar folder Downloads lagi.",
      feat_lib_li1: "Pencarian instan & filter kategori lengkap dengan jumlah file",
      feat_lib_li2: "Buka & langsung sorot file di dalam Windows Explorer",
      feat_lib_li3: "Pindah kategori (termasuk lintas drive) dalam satu klik",

      feat_set_badge: "Serba Otomatis",
      feat_set_heading: "Selalu siap saat laptop menyala.",
      feat_set_desc:
        "Aktifkan startup senyap di tray sekali saja dan panggil YTDown kapan pun lewat Ctrl+Shift+D. yt-dlp & FFmpeg terpasang otomatis.",
      feat_set_li1: "Switch startup --minimized senyap di tray (tanpa hak Admin)",
      feat_set_li2: "Atur folder tujuan custom & preset untuk tiap kategori",
      feat_set_li3: "Update yt-dlp 1-klik tanpa perlu membuka terminal",

      feat_light_badge: "Antarmuka Tenang",
      feat_light_heading: "Mode Dark & Light yang nyaman siang maupun malam.",
      feat_light_desc:
        "Hierarki visual 3-lapis menjaga pilihan format, folder tujuan, dan tombol aksi tetap jelas dibaca tanpa melelahkan mata.",
      feat_light_li1: "Ganti tampilan cepat lewat tombol Tab; tutup ke tray lewat Esc",
      feat_light_li2: "Selalu memakai --no-playlist agar aman dari link playlist",
      feat_light_li3: "Penomoran aman (2) jika nama sama, tidak menimpa file lama",

      wf_title: "Tetap di alur cepat dengan empat tombol.",
      wf_sub: "Diam tenang di tray sampai dipanggil, lalu selesai dalam hitungan detik.",
      wf_1_title: "Panggil & Auto-Isi Clipboard",
      wf_1_desc:
        "Berjalan senyap di tray dan hanya membaca link YouTube dari clipboard saat kamu memanggilnya.",
      wf_2_title: "Download ↔ Library",
      wf_2_desc:
        "Berpindah sekejap antara layar download dan daftar file per kategori.",
      wf_3_title: "Mulai Sekali Tekan",
      wf_3_desc:
        "Pilih template kategori, ubah nama file jika perlu, lalu tekan Enter.",
      wf_4_title: "Kembali ke Tray",
      wf_4_desc:
        "Sembunyikan jendela ke Windows System Tray sambil menjaga shortcut tetap aktif.",

      about_title: "Di balik layar & cerita.",
      about_sub: "Arsitektur native ringan disertai catatan jujur pembuatnya.",
      tech_kicker: "Arsitektur",
      tech_title: "Binary kecil, performa native.",
      tech_desc:
        "Dibangun dengan Tauri v2 dan WebView2 bawaan Windows tanpa membundel Chromium (~15.7 MB installer). Subproses berjalan tanpa kedipan CMD (CREATE_NO_WINDOW), JSON atomik, dan 8 unit test Rust.",
      tech_link: "Baca ARCHITECTURE.md →",

      dev_kicker: "Catatan Pembuat",
      dev_title: "Dibuat jujur oleh satu orang.",
      dev_desc_1:
        "YTDown dibuat oleh satu developer menggunakan alur AI-assisted (vibecoding) karena kebutuhan harian yang mendesak: download klip bersih tanpa iklan dan langsung rapi terorganisir.",
      dev_desc_2:
        "Semua shortcut, aturan kategori, dan detail UI diarahkan serta dipakai harian oleh pembuatnya. Laporan bug, review, dan pull request sangat terbuka.",
      dev_portfolio: "Portofolio →",
      dev_releases: "Rilis GitHub →",

      footer_credits:
        "Didukung oleh yt-dlp & FFmpeg (diunduh terpisah saat pertama dibuka). Dibangun & diuji di Windows 10/11."
    }
  };

  const params = new URLSearchParams(window.location.search);
  const urlLang = params.get("lang");
  const urlTheme = params.get("theme");
  let currentLang = urlLang && TRANSLATIONS[urlLang] ? urlLang : (localStorage.getItem("ytdown_lang") || "en");
  let currentTheme = urlTheme === "light" || urlTheme === "dark" ? urlTheme : (localStorage.getItem("ytdown_theme_v2") || "light");
  let activeFeature = "clip";
  let userManuallyPaused = false;
  let userManuallyMuted = false;
  let awaitingGestureUnmute = false;
  let pausedByScroll = false;
  let isScrubbing = false;
  let wasHeroPlayingBeforeLightbox = false;

  const themeIconSun = document.getElementById("themeIconSun");
  const themeIconMoon = document.getElementById("themeIconMoon");
  const themeLabel = document.getElementById("themeLabel");
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxVideo = document.getElementById("lightboxVideo");
  const lightboxTitle = document.getElementById("lightboxTitle");
  const lightboxCaption = document.getElementById("lightboxCaption");

  const promoStage = document.getElementById("promoStage");
  const promoDock = document.getElementById("promoDock");
  const heroPromoVideo = document.getElementById("heroPromoVideo");
  const promoSoundBtn = document.getElementById("promoSoundBtn");
  const promoSoundLabel = document.getElementById("promoSoundLabel");
  const promoIconMuted = document.getElementById("promoIconMuted");
  const promoIconSound = document.getElementById("promoIconSound");
  const promoPlayBtn = document.getElementById("promoPlayBtn");
  const promoIconPause = document.getElementById("promoIconPause");
  const promoIconPlay = document.getElementById("promoIconPlay");
  const promoExpandBtn = document.getElementById("promoExpandBtn");
  const promoScrub = document.getElementById("promoScrub");
  const promoTime = document.getElementById("promoTime");

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const total = Math.floor(sec);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function syncPromoUI() {
    if (!heroPromoVideo) return;
    const dict = TRANSLATIONS[currentLang];
    const isMuted = heroPromoVideo.muted;
    const isPaused = heroPromoVideo.paused;

    if (promoIconMuted && promoIconSound) {
      promoIconMuted.hidden = !isMuted;
      promoIconSound.hidden = isMuted;
    }
    if (promoSoundLabel) {
      promoSoundLabel.textContent = isMuted ? dict.promo_unmute : dict.promo_mute;
    }
    if (promoSoundBtn) {
      promoSoundBtn.setAttribute("aria-pressed", String(!isMuted));
      promoSoundBtn.classList.toggle("is-needs-sound", isMuted);
    }
    if (promoIconPause && promoIconPlay) {
      promoIconPause.hidden = isPaused;
      promoIconPlay.hidden = !isPaused;
    }
    if (promoStage) {
      promoStage.classList.toggle("is-playing", !isPaused);
      promoStage.classList.toggle("is-unmuted", !isMuted);
    }
  }

  function syncPromoProgress() {
    if (!heroPromoVideo || isScrubbing) return;
    const duration = heroPromoVideo.duration;
    const current = heroPromoVideo.currentTime || 0;
    if (Number.isFinite(duration) && duration > 0) {
      const ratio = Math.min(1, Math.max(0, current / duration));
      if (promoScrub) {
        promoScrub.value = String(Math.round(ratio * 1000));
        promoScrub.style.setProperty("--progress", `${(ratio * 100).toFixed(2)}%`);
      }
      if (promoTime) {
        promoTime.textContent = `${formatTime(current)} / ${formatTime(duration)}`;
      }
    }
  }

  function applyTheme(theme, persist = false) {
    currentTheme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", currentTheme);
    if (persist) {
      localStorage.setItem("ytdown_theme_v2", currentTheme);
    }

    themeIconSun.hidden = currentTheme !== "dark";
    themeIconMoon.hidden = currentTheme === "dark";
    const dict = TRANSLATIONS[currentLang];
    themeLabel.textContent = currentTheme === "dark" ? dict.theme_dark : dict.theme_light;
  }

  function applyLanguage(lang) {
    currentLang = TRANSLATIONS[lang] ? lang : "en";
    document.documentElement.lang = currentLang;
    localStorage.setItem("ytdown_lang", currentLang);

    const dict = TRANSLATIONS[currentLang];
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key && dict[key]) el.textContent = dict[key];
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const key = el.getAttribute("data-i18n-html");
      if (key && dict[key]) el.innerHTML = dict[key];
    });

    document.querySelectorAll(".pill-opt").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.lang === currentLang);
    });

    themeLabel.textContent = currentTheme === "dark" ? dict.theme_dark : dict.theme_light;
    syncPromoUI();
  }

  function applyFeature(featureKey) {
    activeFeature = featureKey;

    document.querySelectorAll(".ftab-btn").forEach((btn) => {
      const active = btn.dataset.feature === featureKey;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    document.querySelectorAll(".fade-panel").forEach((panel) => {
      panel.classList.toggle("is-active", panel.dataset.feature === featureKey);
    });

    document.querySelectorAll(".fade-shot").forEach((img) => {
      img.classList.toggle("is-active", img.dataset.feature === featureKey);
    });
  }

  function openLightbox(src, title, caption) {
    if (lightboxVideo) {
      lightboxVideo.pause();
      lightboxVideo.hidden = true;
    }
    lightboxImg.hidden = false;
    lightboxImg.src = src;
    lightboxImg.alt = title || "YTDown";
    lightboxTitle.textContent = title || "YTDown";
    lightboxCaption.textContent = caption || "";
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
  }

  function openVideoLightbox() {
    if (!lightboxVideo) return;
    const dict = TRANSLATIONS[currentLang];
    if (heroPromoVideo) {
      wasHeroPlayingBeforeLightbox = !heroPromoVideo.paused;
      const startAt = Number.isFinite(heroPromoVideo.duration) && heroPromoVideo.currentTime < heroPromoVideo.duration - 0.5
        ? heroPromoVideo.currentTime
        : 0;
      lightboxVideo.currentTime = startAt;
      heroPromoVideo.pause();
      syncPromoUI();
    } else {
      lightboxVideo.currentTime = 0;
    }
    lightboxImg.hidden = true;
    lightboxVideo.hidden = false;
    lightboxVideo.muted = false;
    lightboxTitle.textContent = dict.promo_theater_title;
    lightboxCaption.textContent = dict.promo_theater_caption;
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    lightboxVideo.play().catch(() => {});
  }

  function closeLightbox() {
    if (lightboxVideo && !lightboxVideo.hidden) {
      const resumeAt = lightboxVideo.currentTime;
      lightboxVideo.pause();
      lightboxVideo.hidden = true;
      if (heroPromoVideo) {
        if (Number.isFinite(resumeAt)) {
          heroPromoVideo.currentTime = resumeAt;
          syncPromoProgress();
        }
        if (wasHeroPlayingBeforeLightbox && !userManuallyPaused && !pausedByScroll && !REDUCED_MOTION) {
          heroPromoVideo.play().catch(() => {});
        }
        syncPromoUI();
      }
    }
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
  }

  async function syncLatestRelease() {
    try {
      const res = await fetch("https://api.github.com/repos/Andreanove/ytdown/releases/latest", {
        headers: { Accept: "application/vnd.github+json" }
      });
      if (!res.ok) return;
      const data = await res.json();
      const tag = data.tag_name;
      const setupAsset = Array.isArray(data.assets)
        ? data.assets.find((a) => /-setup\.exe$/i.test(a.name))
        : null;

      if (tag) {
        document.querySelectorAll(".js-version-badge").forEach((el) => {
          el.textContent = tag;
        });
      }
      if (setupAsset && setupAsset.browser_download_url) {
        document.querySelectorAll(".js-download-link").forEach((a) => {
          a.setAttribute("href", setupAsset.browser_download_url);
        });
      }
    } catch {
      // Fallback URL works directly
    }
  }

  // Event Bindings
  document.querySelectorAll(".pill-opt").forEach((btn) => {
    btn.addEventListener("click", () => applyLanguage(btn.dataset.lang));
  });

  document.getElementById("themeToggleBtn").addEventListener("click", () => {
    applyTheme(currentTheme === "dark" ? "light" : "dark", true);
  });

  document.querySelectorAll(".ftab-btn").forEach((btn) => {
    btn.addEventListener("click", () => applyFeature(btn.dataset.feature));
  });

  // Hero Promo Video Controls (Smart Autoplay + Auto-Unmute + Scrubber + Scroll Pause)
  if (heroPromoVideo) {
    heroPromoVideo.addEventListener("play", syncPromoUI);
    heroPromoVideo.addEventListener("pause", syncPromoUI);
    heroPromoVideo.addEventListener("volumechange", syncPromoUI);
    heroPromoVideo.addEventListener("timeupdate", syncPromoProgress);
    heroPromoVideo.addEventListener("loadedmetadata", syncPromoProgress);

    function detachGestureUnlock() {
      window.removeEventListener("pointerdown", unlockOnFirstGesture, true);
      window.removeEventListener("keydown", unlockOnFirstGesture, true);
    }

    function unlockOnFirstGesture(e) {
      detachGestureUnlock();
      if (promoDock && promoDock.contains(e.target)) {
        return;
      }
      if (awaitingGestureUnmute && !userManuallyMuted && !userManuallyPaused && !pausedByScroll) {
        awaitingGestureUnmute = false;
        heroPromoVideo.muted = false;
        heroPromoVideo.play().catch(() => {});
        syncPromoUI();
      }
    }

    async function attemptSmartAutoplay() {
      if (REDUCED_MOTION) {
        heroPromoVideo.muted = false;
        heroPromoVideo.pause();
        syncPromoUI();
        return;
      }

      try {
        heroPromoVideo.muted = false;
        await heroPromoVideo.play();
        awaitingGestureUnmute = false;
        syncPromoUI();
      } catch {
        heroPromoVideo.muted = true;
        awaitingGestureUnmute = true;
        try {
          await heroPromoVideo.play();
        } catch {
          // Poster remains visible if browser blocks all autoplay
        }
        window.addEventListener("pointerdown", unlockOnFirstGesture, true);
        window.addEventListener("keydown", unlockOnFirstGesture, true);
        syncPromoUI();
      }
    }

    heroPromoVideo.addEventListener("click", () => {
      if (awaitingGestureUnmute && heroPromoVideo.muted) {
        awaitingGestureUnmute = false;
        userManuallyMuted = false;
        detachGestureUnlock();
        heroPromoVideo.muted = false;
        heroPromoVideo.play().catch(() => {});
        syncPromoUI();
        return;
      }
      if (heroPromoVideo.paused) {
        userManuallyPaused = false;
        heroPromoVideo.play().catch(() => {});
      } else {
        userManuallyPaused = true;
        heroPromoVideo.pause();
      }
      syncPromoUI();
    });

    if (promoSoundBtn) {
      promoSoundBtn.addEventListener("click", () => {
        awaitingGestureUnmute = false;
        detachGestureUnlock();
        if (heroPromoVideo.muted) {
          userManuallyMuted = false;
          heroPromoVideo.muted = false;
          heroPromoVideo.play().catch(() => {});
        } else {
          userManuallyMuted = true;
          heroPromoVideo.muted = true;
        }
        syncPromoUI();
      });
    }

    if (promoPlayBtn) {
      promoPlayBtn.addEventListener("click", () => {
        awaitingGestureUnmute = false;
        detachGestureUnlock();
        if (heroPromoVideo.paused) {
          userManuallyPaused = false;
          if (!userManuallyMuted) heroPromoVideo.muted = false;
          heroPromoVideo.play().catch(() => {});
        } else {
          userManuallyPaused = true;
          heroPromoVideo.pause();
        }
        syncPromoUI();
      });
    }

    if (promoScrub) {
      promoScrub.addEventListener("pointerdown", () => {
        isScrubbing = true;
      });
      promoScrub.addEventListener("touchstart", () => {
        isScrubbing = true;
      }, { passive: true });
      promoScrub.addEventListener("input", () => {
        const duration = heroPromoVideo.duration;
        const ratio = Number(promoScrub.value) / 1000;
        promoScrub.style.setProperty("--progress", `${(ratio * 100).toFixed(2)}%`);
        if (Number.isFinite(duration) && duration > 0) {
          const target = ratio * duration;
          heroPromoVideo.currentTime = target;
          if (promoTime) {
            promoTime.textContent = `${formatTime(target)} / ${formatTime(duration)}`;
          }
        }
      });
      const finishScrub = () => {
        isScrubbing = false;
      };
      promoScrub.addEventListener("change", finishScrub);
      promoScrub.addEventListener("pointerup", finishScrub);
      promoScrub.addEventListener("touchend", finishScrub);
    }

    if (promoExpandBtn) {
      promoExpandBtn.addEventListener("click", () => {
        awaitingGestureUnmute = false;
        detachGestureUnlock();
        openVideoLightbox();
      });
    }

    if (promoStage && "IntersectionObserver" in window) {
      const promoVisibilityObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) {
              if (!heroPromoVideo.paused) {
                pausedByScroll = true;
                heroPromoVideo.pause();
                syncPromoUI();
              }
            } else if (pausedByScroll) {
              pausedByScroll = false;
              if (!userManuallyPaused && !lightbox.classList.contains("is-open") && !REDUCED_MOTION) {
                heroPromoVideo.play().catch(() => {});
              }
              syncPromoUI();
            }
          });
        },
        { threshold: 0.2 }
      );
      promoVisibilityObs.observe(promoStage);
    }

    syncPromoUI();
    void attemptSmartAutoplay();
  }

  document.getElementById("featureZoomBtn").addEventListener("click", () => {
    const activeImg = document.querySelector(".fade-shot.is-active");
    const activePanel = document.querySelector(".fade-panel.is-active");
    if (!activeImg) return;
    const title = activePanel?.querySelector("h3")?.textContent || "YTDown";
    const desc = activePanel?.querySelector("p")?.textContent || "";
    openLightbox(activeImg.src, title, desc);
  });

  document.getElementById("lightboxClose").addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lightbox.classList.contains("is-open")) closeLightbox();
  });

  // Scroll Reveal + Scroll-Spy
  function initScrollAndNav() {
    const revealObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    document.querySelectorAll(".reveal").forEach((el) => revealObs.observe(el));

    const navLinks = document.querySelectorAll(".nav-links a");
    const spyObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute("id");
            navLinks.forEach((a) => {
              a.classList.toggle("is-active", a.getAttribute("href") === `#${id}`);
            });
          }
        });
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );
    document.querySelectorAll("section[id]").forEach((s) => spyObs.observe(s));
  }

  // Weightless Ambient Canvas (Adapts to Dark & Light Mode)
  function initAntigravityCanvas() {
    const canvas = document.getElementById("antigravity-canvas");
    if (!canvas || REDUCED_MOTION) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    const pointer = { x: -9999, y: -9999, active: false };
    const nodes = [];

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seed() {
      nodes.length = 0;
      for (let i = 0; i < 24; i++) {
        nodes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.22,
          vy: -0.08 - Math.random() * 0.18,
          r: 1.4 + Math.random() * 1.8,
          ring: i % 5 === 0,
          blue: i % 3 === 0
        });
      }
    }

    function tick() {
      ctx.clearRect(0, 0, width, height);
      const isLight = currentTheme === "light";

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (pointer.active) {
          const dx = n.x - pointer.x;
          const dy = n.y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 0.1 && d2 < 22500) {
            const dist = Math.sqrt(d2);
            const force = (1 - dist / 150) * 0.4;
            n.vx += (dx / dist) * force;
            n.vy += (dy / dist) * force;
          }
        }
        n.vx *= 0.985;
        n.vy = Math.max(-0.45, n.vy * 0.985 - 0.0015);
        n.x += n.vx;
        n.y += n.vy;

        if (n.y < -20) { n.y = height + 20; n.x = Math.random() * width; }
        if (n.x < -20) n.x = width + 20;
        if (n.x > width + 20) n.x = -20;

        const color = n.blue
          ? (isLight ? "rgba(0, 113, 227, 0.22)" : "rgba(10, 132, 255, 0.28)")
          : (isLight ? "rgba(17, 19, 23, 0.14)" : "rgba(255, 255, 255, 0.14)");

        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        if (n.ring) {
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r + 1.5, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      requestAnimationFrame(tick);
    }

    resize();
    seed();
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; }, { passive: true });
    window.addEventListener("pointerleave", () => { pointer.active = false; });
    requestAnimationFrame(tick);
  }

  // Interactive Studio Dot-Grid Spotlight on Hero
  function initHeroSpotlight() {
    const heroEl = document.getElementById("promo");
    if (!heroEl || REDUCED_MOTION) return;

    heroEl.addEventListener("pointermove", (e) => {
      const rect = heroEl.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      heroEl.style.setProperty("--hero-mx", `${x.toFixed(1)}px`);
      heroEl.style.setProperty("--hero-my", `${y.toFixed(1)}px`);
      heroEl.style.setProperty("--hero-spot-opacity", "1");
    }, { passive: true });

    heroEl.addEventListener("pointerleave", () => {
      heroEl.style.setProperty("--hero-spot-opacity", "0.45");
    }, { passive: true });
  }

  // Init
  applyTheme(currentTheme);
  applyLanguage(currentLang);
  applyFeature(activeFeature);
  initScrollAndNav();
  initHeroSpotlight();
  initAntigravityCanvas();
  void syncLatestRelease();
})();
