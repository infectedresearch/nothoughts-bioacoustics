# No Thoughts · Open Bioacoustics & Psychoacoustic Research

**Live Instrument:** [https://fracktron.com/nothoughts/](https://fracktron.com/nothoughts/)

An open, zero-pseudoscience bioacoustic research repository and reproducible Web Audio + Python DSP toolkit informed by peer-reviewed human & mammalian psychophysiology. Designed as both a calm everyday listening space and an auditable, deterministic stimulus generator for formal stress-recovery and autonomic physiology research.

> **Scientific Scope & Honesty:** `No Thoughts` is an open research instrument and relaxation tool informed by peer-reviewed literature—not a cleared medical device. Individual closed-loop and spatial parameter combinations are explicitly instrumented with deterministic seeds and an IRB-ready `?study=active` / `?study=sham` protocol so they can be empirically tested rather than assumed.

---

## Peer-Reviewed Foundations (Audited)

1. **Anti-Roughness Acoustic Floor (*Arnal et al., Current Biology 2015*):**
   Human screams and artificial alarms occupy a 30–150 Hz amplitude-modulation niche ("roughness") that selectively activates the amygdala. All procedural beds and crossfaded nature loops avoid 30–150 Hz modulation roughness and abrupt transients so auditory threat-detection circuits remain quiet.
2. **0.1 Hz Mayer-Wave Baroreflex Pacing (*Lehrer & Vaschillo*):**
   Paced breathing near the cardiovascular baroreflex resonance frequency (~**0.1 Hz**, ~6 breaths/min) maximizes Respiratory Sinus Arrhythmia (RSA) and vagal HRV. Our subtle 10-second asymmetric swell (4.5s rise, 5.5s exhale) provides an unobtrusive auditory pacing cue—and when paired with a BLE Heart Rate strap, adaptively tracks toward the listener's own peak RMSSD.
3. **Natural Water & $1/f$ Spectral Slope (*Thoma et al., PLOS ONE 2013; Buxton et al., PNAS 2021*):**
   - In a randomized acute psychosocial stress trial ($n = 60$ healthy female volunteers; *Thoma et al., 2013*), rippling water yielded the lowest salivary cortisol response ($p = 0.025$), while pre-stress relaxing music accelerated salivary alpha-amylase recovery ($p = 0.026$).
   - A systematic review and meta-analysis of 18 publications (*Buxton et al., PNAS 2021*) found natural sounds significantly reduced stress and annoyance ($g = -0.60$) and improved health/positive affect ($g = 1.63$), with water excelling for positive affect and birdsong for stress/annoyance reduction.
   - Procedural contours follow natural $-3$ to $-6\text{ dB/oct}$ ($1/f$–$1/f^2$) slopes to avoid high-frequency hiss fatigue.
4. **Cross-Species Mammalian & Sleep Acoustics (*Snowdon, Teie & Savage, 2015; Hampton et al., 2020*):**
   - **Night / Sleep (`womb`):** Steep `<500 Hz` low-pass rolloff mirroring maternal intrauterine tissue/fluid attenuation, paired with a ~2400K warm dimmer.
   - **Pet-Safe (`mammal`):** Humans peak in auditory sensitivity at 2–5 kHz (ISO 226), and domestic cats (*Felis catus*) possess acute hearing across 1–50 kHz (range ~45 Hz–85 kHz). `mammal` strongly attenuates 2–6 kHz (`-20+ dB` vs. 100–800 Hz core) and layers a soft **27.0 / 40.5 Hz** vibroacoustic/purr sub-floor (low-passed at 48 Hz, staying ≥9.5 Hz clear of both 50 Hz EU and 60 Hz US ECG/EEG mains; best experienced on headphones, subwoofers, or tactile transducers).
5. **Visual Fractal Fluency (*Taylor, Leonardo 2006; Taylor et al., Front. Hum. Neurosci. 2011*):**
   Visual scenes prioritize authentic mid-range natural fractals ($D \approx 1.3\text{–}1.5$, associated with lower skin conductance and elevated frontal qEEG alpha relaxation markers), zero flicker, and UI chrome that fades out after 4.8 seconds once sound starts.

---

## Lab-Grade Engine Capabilities

- **Deterministic `xoshiro128**` Stereo AudioWorklet (`engine/source.js`):** Dual independent seeded PRNG streams guarantee low interaural cross-correlation (`|IACC| < 0.05`) and bit-reproducible stimuli.
- **Binaural HRTF Spatial Envelopment (`engine/mix.js`):** Dual-hemisphere `PannerNode` (`panningModel = 'HRTF'`) reflection bus orbiting ultra-slowly (`0.028 / 0.037 Hz`) to project the soundscape outside the head over headphones.
- **Client-Side Web Bluetooth HRV (`engine/hrv-ble.js`):** Connects directly in Chromium (zero server telemetry / zero PHI) to standard BLE Heart Rate monitors (`0x180D` / `0x2A37`, e.g., Polar H10) to parse raw R-R intervals, compute vagal RMSSD (ms), and adapt resonance frequency (`0.085–0.115 Hz`). Includes a built-in Polar H10 RSA simulator.
- **Live Psychoacoustic Metrology & JSON Spec Export (`engine/telemetry.js`):** Real-time FFT spectral slope (`dB/oct`), Zwicker-inspired sharpness proxy (`acum`), 2–6 kHz attenuation (`dB`), and 1-click JSON Stimulus Spec export.
- **IRB-Ready Study Modes:** `?study=active&seed=42`, `?study=sham&seed=42` (loudness-matched flat unmodulated pink control), and `&blind=1`.

---

## Repository Structure

```text
nothoughts-bioacoustics/
├── docs/
│   ├── peer-review-audit.md       # Line-by-line claim scrutiny, exact stats & limitations
│   ├── bioacoustics-research.md   # Human & mammalian cortisol/HRV acoustic literature review
│   ├── visual-neuroscience.md     # Visual fractal fluency (D = 1.3-1.5), ART & UX architecture
│   └── clinical-roadmap.md        # ISO 12913 / Zwicker metrology, CLAS HRV & IRB trial protocol
├── engine/
│   ├── source.js                  # Deterministic seeded xoshiro128** stereo AudioWorklet
│   ├── hrv-ble.js                 # Web Bluetooth BLE 0x180D R-R interval & RMSSD resonance locker
│   ├── telemetry.js               # Live FFT spectral slope / sharpness / notch metrology + JSON export
│   ├── mix.js                     # Full Web Audio 10-band EQ + HRTF + 0.1 Hz + study protocol engine
│   ├── scenes-webgl.js            # 7 native-4K WebGL2 biophilic shaders (caustics, ripples, aurora, embers, etc.)
│   └── lab-pixel.js               # 320x180 hand-crafted pixel sanctuaries (Twilight Lake & Rainy Porch)
├── generators/
│   └── generate_bed.py            # Offline deterministic WAV + JSON Stimulus Spec CLI generator
└── tests/
    └── test_dsp.py                # Automated determinism, IACC, slope, notch & mains-avoidance tests
```

---

## Quickstart: Offline Python Generator & Automated DSP Tests

Requires Python 3.10+ and `numpy`:

```bash
# Run all 6 automated DSP & metrology verification tests
python3 tests/test_dsp.py

# Generate a deterministic 60-second Canopy bed + companion .spec.json
python3 generators/generate_bed.py --preset canopy --duration 60 --seed 1337 --out out/canopy.wav

# Generate a Pet-Safe (Human + Cat + Dog) bed with 27.0/40.5 Hz mains-clean sub-floor
python3 generators/generate_bed.py --preset mammal --purr --duration 60 --seed 1337 --out out/mammal.wav

# Generate a loudness-matched IRB Sham Control bed (unmodulated flat pink)
python3 generators/generate_bed.py --preset sham --duration 60 --seed 42 --out out/sham.wav
```

---

## License

MIT License — open for researchers, clinicians, sound designers, and developers.
