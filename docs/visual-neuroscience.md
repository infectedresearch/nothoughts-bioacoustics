# Visual Neuroscience & UX/UI Architecture for `fracktron.com/nothoughts`

> [!IMPORTANT]
> **Core finding:** If the #1 goal is that `fracktron.com/nothoughts` **actually lowers cortisol and shifts the nervous system into parasympathetic calm**, **audio-visual congruence + zero cognitive friction + natural fractal geometry ($D = 1.3\text{–}1.5$) + zero flicker/aliasing** matter far more than flashy graphics.

---

## 1. Visual Neuroscience: What Actually Lowers Cortisol (and What Secretly Raises It)

| Visual Property | Calms the Nervous System (Parasympathetic) | Spikes Stress (Sympathetic / Cortisol) |
| :--- | :--- | :--- |
| **Fractal Dimension ($D$)** | **Mid-range $D = 1.3\text{–}1.5$** (tree canopies, clouds, ripples, moss, coastlines). Richard Taylor's studies show **up to 60% physiological stress reduction** & higher alpha waves (*Fractal Fluency*). | Flat synthetic geometry ($D \approx 1.0$) or chaotic high-density noise ($D > 1.7$). |
| **Spatial Frequency & Aliasing** | Soft gradients, natural organic edges, smooth anti-aliasing. | High-contrast 1px grids, nearest-neighbor "pixel crawl", shimmering dither patterns (hyper-activates visual cortex V1). |
| **Temporal Motion** | Ultra-slow, continuous, organic drift or **0.1 Hz (10-second) swell** matching baroreflex/breathing resonance. | Abrupt video loop jump-cuts (triggers an orienting reflex!), fast flicker, or jerky mouse-reactive camera motion. |
| **Color Temp & Luminance** | Soft natural greens/teals in daytime; **warm amber (<2700K) & dim luminance** at night. | Bright cool-blue light (460–480 nm) at night suppresses melatonin and keeps HPA-axis alert. |
| **Cognitive Load (ART)** | **Soft Fascination** (Kaplan & Kaplan): effortless, non-demanding motion that quiets the Default Mode Network without asking the user to *do* anything. | Dashboards, visible sliders, timers counting down, or explicit "INHALE / EXHALE" prompts (triggers directed attention & performance anxiety). |

---

## 2. Head-to-Head Comparison of Your 3 Visual Options

After inspecting your local engines—[living-diorama-25d.js](file:///home/xtat/diorama-studio/engine/living-diorama-25d.js) and [pixelcore.js](file:///home/xtat/diorama-loop/engine/pixelcore.js)—alongside real sourced nature video, here is how they stack up strictly on **real physiological relaxation**:

| Criterion | **1. `diorama-studio` (`living-diorama-25d.js`)** | **2. Sourced Real Nature Video (`.mp4`)** | **3. `pixelcore` (`pixelcore.js`)** |
| :--- | :--- | :--- | :--- |
| **Fractal Fluency ($D = 1.3\text{–}1.5$)** | **Very High** — uses real nature photography as `uColor`, preserving authentic natural fractals. | **Highest (Gold Standard)** — real organic turbulence (flowing streams, swaying leaves). | **Moderate** — pixel grids break fine natural fractals unless heavily softened with bloom/haze. |
| **Loop Seam / Orienting Reflex** | **Zero seams (Infinite 60fps)** — procedural rain, glass drops, mist & depth breath never jump-cut. | **Risky** — short loops create subconscious jump-cuts unless mastered with 8–10s crossfades. | **Zero seams** — `core/period` & procedural fields loop seamlessly. |
| **0.1 Hz Audio-Visual Entrainment** | **Native & Effortless** — lock `uParallax` breath drift + `uBloomBoost` directly to the Web Audio 0.1 Hz LFO. | **Hard** — static video timing can't easily sync to a live 0.1 Hz audio swell. | **Native & Effortless** — `envDrift`, `cloudShadowLevel`, and water waves can lock to 0.1 Hz. |
| **Aliasing / Flicker Risk** | **Very Low** (as long as `uFlicker = 0.0` and rain streaks are soft). | **Low** (watch out for heavy H.264 banding in dark gradients). | **High if careless** — must disable `stepFlicker`, avoid high-contrast dithering, and lean on `createBloomPass` + Oklab ramps. |
| **Payload & Performance** | **~300 KB** (1 WebP + 1 depth map), instant load, 60fps WebGL2. | **5–25 MB** per scene; heavier bandwidth & mobile decode. | **Tiny JS bundle**, instant load. |
| **Overall Relaxation Score** | **9.3 / 10 (Best Overall Engine)** | **9.5 / 10 (Best for Complex Water)** | **7.5–8.0 / 10 (Best for Cozy Night Rooms)** |

---

## 3. The Recommended Hybrid Visual Strategy

You don't have to pick only one—your `room.js` scene switcher can cleanly host **all three** where each one is scientifically strongest:

```mermaid
flowchart TD
    A["fracktron.com/nothoughts Scene Architecture"] --> B["Tier 1: Real Nature + diorama-studio 2.5D (Primary)"]
    A --> C["Tier 2: Seamless Real Video (Turbulent Water)"]
    A --> D["Tier 3: Soft-Bloomed pixelcore (Cozy Night Sanctuary)"]
    B --> B1["Canopy Rain, Frosted Window, Misty Pine Forest, Twilight Cove"]
    C --> C1["Waterfall (Field 01), Dawn Brook, Ocean Tide"]
    D --> D1["Warm Hearth / Rainy Porch (Oklab 2200K, bloom, zero flicker)"]
```

### How to Adapt `living-diorama-25d.js` Specifically for Relaxation
Your existing 2.5D shader is *90% of the way* to a world-class relaxation engine. Four small tweaks make it clinically calm:
1. **Kill `uFlicker` (`0.0`)**: Neon flicker activates threat/orienting circuits; replace it with a **0.1 Hz (10-second) ultra-gentle warm luminance breath** (±3–5%).
2. **Replace mouse-driven parallax with autonomous 0.1 Hz "Breathing Drift"**: Cursor-driven parallax pulls users into active play/inspection (directed attention). Instead, slowly drift `uParallax` on a smooth Lissajous/sine figure-8 over **10–20 seconds** at tiny amplitude (`uDepthScale: 0.012–0.018`).
3. **Soften `rainLayer` & `glassRainOffset`**: Use lower contrast, slightly softer `smoothstep` edges, and slower drop speeds (`0.18–0.30` instead of `0.35–0.80`) so rain feels hypnotic rather than urgent.
4. **Add a `uNightWarmth` uniform (`0..1`)**: Gently shifts scene luminance down and color temperature toward warm ~2400K amber for bedtime use without harsh CSS filter banding.

### How to Adapt `pixelcore` Specifically for Relaxation (If Used for Cozy Rooms)
If you build a `pixelcore` room (e.g., *Rainy Sanctuary Window* or *Twilight Cabin Hearth*):
- **Zero `stepFlicker`**, zero sharp 1px moving dither patterns, zero fast moving critters.
- **Lean heavily on `createBloomPass` + `createShaftsPass` + `Oklab` low-contrast warm ramps** so high spatial frequencies are melted into soft painterly light.
- **Lock `cloudShadowLevel` / `live/field` wind / water waves to a 10–15 second period** (`core/period`).
- Think *cozy warm lamp glow + slow rain on dark glass*—high emotional safety, low visual cortex strain.

---

## 4. UX / UI Design: Nailing the "No Thoughts" Experience

Your current UI already has the single most important scientifically valid UX pattern: **an idle timer (`4800ms`) that fades all controls away completely**. Build on that philosophy with **zero clutter**:

### 1. Keep the Main Stage Sacred (Zero-Decision Landing)
- Open directly into the calm visual + one obvious `Enable sound` action (browser autoplay policy).
- Once sound is on and the pointer rests for ~4 seconds, **everything disappears**—no title, no timer countdown, no breathing circle, no badges. Just the living room.

### 2. Upgrade the `⚙` Drawer from "Audio Nerds Only" to **Biological Modes**
Keep your 10-band EQ tucked inside `<details><summary>Fine tune</summary>` (great design!), and put **3 science-backed one-tap modes** at the top of the drawer:

| Mode | Audio Contour (`mix.js`) | Visual Coupling | Physiological Target |
| :--- | :--- | :--- | :--- |
| **Decompress** *(Default)* | `Canopy` or `Pink` + **0.1 Hz Swell** (4.5s rise / 5.5s fall) | Subtle 0.1 Hz light & depth breath | Fastest post-stress cortisol recovery + baroreflex/HRV peak |
| **Night / Sleep** | `Womb` (<500 Hz heavy rolloff) + gentle 30/60 min fade-out | Auto warm-amber dimmer (~2400K) + lowered brightness | Melatonin preservation + mammalian intrauterine calm |
| **Pet-Safe** | `Mammal` (notches 2–6 kHz feline/human harshness peak; anchors 40–800 Hz + optional soft 28 Hz purr floor) | Ultra-slow motion, zero flicker | Calms humans + cats + dogs sharing the same room |

### 3. Audio-Visual Coupling: The "Invisible Pacer"
Instead of an overt "BREATHE IN / BREATHE OUT" graphic (which makes anxious people monitor themselves), drive both the **Web Audio gain envelope** and the **WebGL2 visual breath (`uParallax` / `uBloomBoost`)** from the same **0.1 Hz (10-second) asymmetric sine oscillator** (4.5s gentle rise, 5.5s slow exhale). Users won't even consciously notice why their shoulders dropped after 90 seconds—their autonomic nervous system just entrains to it.

### 4. Practical Audio Sourcing & Mastering Rules (So It *Actually* Works)
- **No jarring loops:** Every `.flac` bed should be at least 45–90 seconds long with an 8-second equal-power crossfade.
- **Anti-roughness check:** Run a quick listen/spectrogram check to reject any recording with buzzing insects, harsh pebble rattle, or 30–150 Hz mechanical hum.
- **Volume safety:** Start audio with a smooth 1.5–2.0 second fade-in (never an instant pop), and normalize all scenes to `-23 LUFS` so switching scenes with `↓` never startles the listener.
