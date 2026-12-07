# Peer-Review Audit: Claims, Evidence Boundaries & DSP Precision

This document records our internal "Reviewer #2" audit of every scientific claim and engineering choice in `No Thoughts`, separating **established peer-reviewed evidence** from **open hypotheses** that our `?study=active` / `?study=sham` protocol is designed to test.

---

## 1. Audited Claims & Exact Primary Literature

| Domain | Primary Citation | Exact Verified Finding & Caveats | How `No Thoughts` Applies It |
| :--- | :--- | :--- | :--- |
| **Acoustic Roughness & Amygdala** | Arnal et al. (2015), *Current Biology* | Screams & artificial alarms occupy 30–150 Hz amplitude modulation ("roughness"), selectively activating the amygdala vs. neutral speech. *Caveat:* Study tested threat alarms, not relaxation noise directly. | Our synthesis & field-recording curation strictly avoid 30–150 Hz modulation roughness and sudden transients so threat circuits are not triggered. |
| **Natural Water & Cortisol** | Thoma et al. (2013), *PLOS ONE* | Randomized TSST trial ($n = 60$ healthy female volunteers). Significant cortisol difference across conditions ($p = 0.025$): lowest in rippling water, highest in relaxing choral music (*Miserere*). Pre-stress music sped up salivary alpha-amylase recovery ($p = 0.026$). | Default FIELD 01 is real flowing water (`water-bed.flac`), avoiding lyrical/melodic cognitive load. |
| **Natural Sounds Meta-Analysis** | Buxton et al. (2021), *PNAS* | Systematic review (36 papers) & meta-analysis (18 papers): natural sounds decreased stress/annoyance ($g = -0.60$) and improved health/positive affect ($g = 1.63$). Water excelled for positive affect; birdsong for stress/annoyance. | Prioritizes authentic water, meadow, rainforest, and coastal ocean soundscapes. |
| **0.1 Hz Baroreflex Resonance** | Lehrer & Vaschillo (HRV Biofeedback literature) | Voluntary paced breathing near ~0.1 Hz (~6 breaths/min) synchronizes respiratory sinus arrhythmia (RSA) with Mayer waves and maximizes baroreflex HRV. *Caveat:* Passive audio modulation alone does not guarantee breathing entrainment without listener alignment. | Positioned honestly as an **unobtrusive auditory pacing cue** (4.5s rise, 5.5s exhale), paired with optional closed-loop BLE HRV tracking (`hrv-ble.js`) to test adaptive resonance locking empirically. |
| **Feline & Mammalian Sensitivity** | Snowdon, Teie & Savage (2015), *Appl. Anim. Behav. Sci.*; Hampton et al. (2020), *J. Feline Med. Surg.* | Cats hear ~45 Hz–85 kHz (acute sensitivity 1–50 kHz) and respond positively to species-appropriate acoustic contours while showing reduced veterinary stress scores. Humans peak at 2–5 kHz (ISO 226). | `Pet-Safe (Mammal)` notches out 2–6 kHz by >20 dB vs. 100–800 Hz core and avoids sharp transients. |
| **Vibroacoustic Sub-Floor & Mains Hum** | Clinical VAT / ECG-EEG engineering | Low-frequency 27–40 Hz resonance engages tactile mechanoreceptors and avoids hospital 50 Hz (EU) and 60 Hz (US) mains interference. *Caveat:* Sub-50 Hz energy is below laptop/phone speaker rolloff and requires headphones, subwoofers, or tactile transducers. | Shifted sub-floor from 26.5/53 Hz (too close to 50 Hz EU mains!) to **27.0 Hz + 40.5 Hz** low-passed at **48 Hz** (≥9.5 Hz clear of both 50 & 60 Hz). |
| **Visual Fractal Fluency** | Taylor (2006), *Leonardo*; Taylor et al. (2011), *Front. Hum. Neurosci.* | Mid-range fractals ($D \approx 1.3\text{–}1.5$) elicit peak visual preference, lower skin conductance, and elevated frontal qEEG alpha markers vs. low-D Euclidean grids or high-D clutter. | Real filmed/neural nature scenes + pure $D \approx 1.4$ WebGL2 optical caustics; zero fake UV-warped stills, zero flicker. |

---

## 2. Explicit Non-Claims (What We Do *Not* Claim)
- We make **zero** claims about "432 Hz cosmic tuning" or "528 Hz DNA repair" (unsubstantiated by clinical evidence).
- We do **not** claim `No Thoughts` is a cleared medical device or clinical treatment.
- We do **not** claim passive 0.1 Hz audio modulation guarantees cortisol drops in every listener without formal RCT validation—which is precisely why we ship deterministic PRNG seeds, live metrology, JSON spec export, and `?study=active` / `?study=sham` protocol modes.
