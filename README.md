# No Thoughts · Open Bioacoustics & Psychoacoustic Research

**Live Instrument:** [https://fracktron.com/nothoughts/](https://fracktron.com/nothoughts/)

An open, zero-pseudoscience bioacoustic research repository and reproducible Web Audio + Python DSP toolkit engineered from peer-reviewed human & mammalian psychophysiology to accelerate **cortisol recovery**, quiet **amygdala threat detection**, and elevate **vagally-mediated Heart Rate Variability (HRV)**.

---

## Core Scientific Principles

1. **Anti-Roughness Acoustic Floor (*Arnal et al., Current Biology 2015*):**
   Human screams and alarm sirens occupy a 30–150 Hz amplitude-modulation niche ("roughness") that selectively activates the amygdala. All beds eliminate 30–150 Hz modulation roughness and abrupt transients.
2. **0.1 Hz Mayer-Wave Baroreflex Resonance (*Lehrer & Vaschillo*):**
   Subtle, asymmetric **0.1 Hz** (10-second cycle: 4.5s gentle rise, 5.5s smooth exhale) envelope modulation entrains slow respiration and maximizes Respiratory Sinus Arrhythmia (RSA) and baroreflex gain.
3. **Safe-Habitat Water & $1/f$ Spectral Slope (*Thoma et al., PLOS ONE 2013; Buxton et al., PNAS 2021*):**
   Controlled stress-recovery trials show gentle flowing water outperforms both silence and relaxing music on salivary cortisol suppression. Procedural contours follow natural $-3$ to $-6\text{ dB/oct}$ ($1/f$–$1/f^2$) slopes with zero high-frequency hiss fatigue.
4. **Cross-Species Mammalian & Sleep Acoustics (*Snowdon & Teie; Leeds; Wells*):**
   - **Night / Sleep (`womb`):** Steep `<500 Hz` low-pass rolloff mirroring maternal intrauterine filtering, paired with a ~2400K circadian dimmer.
   - **Pet-Safe (`mammal`):** Domestic cats amplify 2–6 kHz by ~3× in their ear canal. `mammal` notches out 2–6 kHz (`-20+ dB` vs. core) and adds an optional low-passed **26.5 / 53 Hz** warm purr/vibroacoustic floor (strictly avoiding 50/60 Hz ECG/EEG mains interference).
5. **Closed-Loop Acoustic Stimulation (CLAS) & Reproducible Lab Protocol:**
   - **Deterministic `xoshiro128**` stereo AudioWorklet** (`engine/source.js`) with dual independent decorrelated L/R channels (low IACC).
   - **Binaural HRTF Spatial Envelopment** (`engine/mix.js`) projecting diffuse reflections outside the head over headphones.
   - **Client-Side Web Bluetooth HRV (`engine/hrv-ble.js`)** reading raw R-R intervals (`0x180D` / `0x2A37`, Polar H10 / Garmin / Wahoo) to compute vagal RMSSD and adaptively lock resonance frequency (`0.085–0.115 Hz`).
   - **IRB-Ready Study Modes:** `?study=active&seed=42`, `?study=sham&seed=42`, `&blind=1`, plus 1-click JSON Stimulus Spec export (`engine/telemetry.js`).

---

## Repository Structure

```text
nothoughts-bioacoustics/
├── docs/
│   ├── bioacoustics-research.md   # Human & mammalian cortisol/HRV acoustic literature review
│   ├── visual-neuroscience.md     # Visual fractal fluency (D = 1.3-1.5), ART & UX architecture
│   └── clinical-roadmap.md        # ISO 12913 / Zwicker metrology, CLAS HRV & IRB trial protocol
├── engine/
│   ├── source.js                  # Deterministic seeded xoshiro128** stereo AudioWorklet
│   ├── hrv-ble.js                 # Web Bluetooth BLE 0x180D R-R interval & RMSSD resonance locker
│   ├── telemetry.js               # Live FFT spectral slope / sharpness / notch metrology + JSON export
│   ├── mix.js                     # Full Web Audio 10-band EQ + HRTF + 0.1 Hz + study protocol engine
│   ├── lab-caustics.js            # Pure WebGL2 D ~ 1.4 fluid light & optical caustics
│   └── lab-pixel.js               # 320x180 hand-crafted twilight pixel sanctuary
├── generators/
│   └── generate_bed.py            # Offline deterministic WAV + JSON Stimulus Spec CLI generator
└── tests/
    └── test_dsp.py                # Automated determinism, IACC, spectral slope & 2-6 kHz notch tests
```

---

## Quickstart: Offline Python Generator & Tests

Requires Python 3.10+ and `numpy`:

```bash
# Run automated DSP & metrology tests
python3 tests/test_dsp.py

# Generate a deterministic 60-second Canopy Rain bed + JSON Stimulus Spec
python3 generators/generate_bed.py --preset canopy --duration 60 --seed 1337 --out out/canopy.wav

# Generate a Pet-Safe (Human + Cat + Dog) bed with 26.5 Hz purr floor
python3 generators/generate_bed.py --preset mammal --purr --duration 60 --seed 1337 --out out/mammal.wav

# Generate a loudness-matched IRB Sham Control bed (flat unmodulated pink)
python3 generators/generate_bed.py --preset sham --duration 60 --seed 42 --out out/sham.wav
```

---

## License

MIT License — open for researchers, clinicians, sound designers, and developers.
