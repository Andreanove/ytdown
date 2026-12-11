# YTDown Promo Motion & Visual Rules

## 1. Project & Format Specifications
- **Resolution:** `1920x1080` (16:9)
- **Frame Rate:** `60 fps` (drop to `30 fps` only if render becomes too heavy)
- **Exact Duration:** `23.0 seconds` (`1380 frames` at 60 fps), synced to `public/audio/track.wav` (`1211.WAV`)
- **Language:** 100% English for all on-screen kinetic typography and YTDown UI labels
- **Brand Palette (100% Light Mode Consistent):**
  - Light Mode Canvas: `#FFFFFF` / `#F5F7FA` (held consistently from `0:00` through the end card at `0:23.0`)
  - Primary Brand Blue: `#0A84FF`
  - Dark Slate Typography: `#0F172A` / `#475569`
  - End Card Logo: render `logo.png` directly without a squircle/container box on the bright Light Mode canvas.
  - Transitions: use continuous overlapping spatial motion handoffs — never fade to blank white between scenes.

## 2. YTDown UI Fidelity Decisions
- **Keep real app labels & presets:**
  - Keep `"Trim"` toggle label (matching `src/components/DownloadTab.tsx`), while Library clip badge stays `"Clip"`.
  - Keep `Meme` preset default quality at `720p` (matching `src/App.tsx`).
- **Intro video duration & trim range:**
  - Use the authentic `intro-meme.mp4` duration `0:35` (`35s`, matching `ClipRangeControl.tsx`'s `safeMax`).
  - Animate the dual-thumb Trim slider cleanly to `00:05` – `00:12`.
- **Window framing & CSS isolation:**
  - Native YTDown window dimensions are `740x560`.
  - Wrap `src/styles/theme.css` inside a dedicated scoped wrapper class so root `html, body, #root` rules never break Remotion's stage.

## 3. Motion & Animation Rules
- Use Remotion's `spring()` and `interpolate()` with `Easing.bezier(0.16, 1, 0.3, 1)` for entrances — **never linear** easing for entrances.
- Keep camera zoom moderate (`1.0 -> 1.15` max per shot, except the deliberate URL zoom-in in Shot 1–2); keep the subject centered and readable at all times.
- Animate **only `transform` and `opacity`**; use light blur (`4–6px`) solely during rapid whip-pan transitions.
- Use clean geometric sans-serif typography (`Inter` or `Plus Jakarta Sans`).
- **Max 6 words** per kinetic text beat.
- **Strictly deterministic rendering:** derive every animation, slider drag, cursor path, and progress bar exclusively from `useCurrentFrame()` and `fps` — never `Date.now()`, CSS `transition`/`animation`, or unseeded `Math.random()`.

## 4. Phase 4 Bans (No "AI Slop")
- No generic purple gradients, no neon glow, no emojis, no sparkles.
- No made-up stats (e.g. `"10x faster"`, `"10,000+ users"`).
- No fake terminals or fake widgets that do not exist in YTDown.
- No `"It's not X. It's Y."` slogans.
- No blurry background blobs, no dot grids.
