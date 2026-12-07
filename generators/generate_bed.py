#!/usr/bin/env python3
"""
No Thoughts Bioacoustics — Deterministic Offline Soundscape Generator & Metrology Tool

Synthesizes reproducible, decorrelated stereo bioacoustic beds (WAV + companion JSON Stimulus Spec)
grounded in peer-reviewed human & mammalian psychophysiology:
  - Deterministic PRNG seed for IRB / lab reproducibility
  - Low interaural cross-correlation (IACC) decorrelated stereo field
  - 10-band octave spectral contours (canopy, womb, mammal, brown, pink, sham)
  - 0.1 Hz (10s, 45:55 asymmetric) Mayer-wave / baroreflex envelope modulation
  - Optional 27.0 / 40.5 Hz warm vibroacoustic / purr floor (clear of 50 & 60 Hz mains)
  - Automated spectral slope (dB/oct), 2-6 kHz mammalian notch (dB), and IACC measurement

Usage:
  python3 generators/generate_bed.py --preset canopy --duration 60 --seed 1337 --out canopy.wav
  python3 generators/generate_bed.py --preset mammal --purr --duration 60 --out mammal.wav
  python3 generators/generate_bed.py --preset sham --duration 60 --seed 42 --out sham.wav
"""

import argparse
import json
import math
import wave
from datetime import datetime, timezone
from pathlib import Path
import numpy as np

CENTERS_HZ = np.array([32, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000], dtype=np.float64)

PRESETS = {
    "canopy": {
        "bands": [54, 60, 64, 62, 56, 46, 32, 22, 14, 6],
        "breath": True,
        "purr": False,
        "desc": "Foliage-filtered 1/f canopy bed + 0.1 Hz Mayer-wave swell (cortisol & HRV recovery)",
    },
    "womb": {
        "bands": [92, 86, 74, 56, 36, 16, 6, 2, 0, 0],
        "breath": True,
        "purr": False,
        "desc": "Intrauterine <500 Hz low-pass acoustic contour for sleep onset & sensory overload",
    },
    "mammal": {
        "bands": [84, 82, 74, 62, 46, 26, 8, 6, 10, 4],
        "breath": True,
        "purr": True,
        "desc": "Cross-species (human + cat + dog) contour notching out 2-6 kHz sensitivity peak + 27.0/40.5 Hz sub-floor",
    },
    "brown": {
        "bands": [88, 81, 70, 58, 48, 37, 30, 22, 15, 10],
        "breath": True,
        "purr": False,
        "desc": "Deep -6 dB/octave 1/f^2 Brownian contour",
    },
    "pink": {
        "bands": [62, 62, 62, 62, 62, 62, 62, 62, 62, 62],
        "breath": False,
        "purr": False,
        "desc": "Standard -3 dB/octave 1/f pink noise",
    },
    "sham": {
        "bands": [62, 62, 62, 62, 62, 62, 62, 62, 62, 62],
        "breath": False,
        "purr": False,
        "desc": "IRB active-control sham stimulus: loudness-matched unmodulated flat pink noise",
    },
}


def breath_envelope(n_samples: int, sr: int, freq_hz: float = 0.100, depth: float = 0.15) -> np.ndarray:
    """Asymmetric 0.1 Hz Mayer-wave curve: 45% smooth cosine rise, 55% smooth cosine exhale."""
    t = np.arange(n_samples, dtype=np.float64) / sr
    phase = np.mod(t * freq_hz, 1.0)
    curve = np.where(
        phase < 0.45,
        0.5 - 0.5 * np.cos(np.pi * (phase / 0.45)),
        0.5 + 0.5 * np.cos(np.pi * ((phase - 0.45) / 0.55)),
    )
    return (1.0 - depth) + (2.0 * depth) * curve


def spectral_curve(freqs: np.ndarray, bands: list[float]) -> np.ndarray:
    """Smooth log-frequency gain curve matching the 10-band octave bandpass response."""
    gains_oct = np.array([(b / 100.0) ** 2 for b in bands], dtype=np.float64)
    # Pink base (-3 dB/oct = 1/sqrt(f)) modulated by smooth log-interpolated octave gains
    safe_f = np.maximum(freqs, 16.0)
    pink = 1.0 / np.sqrt(safe_f / 800.0)
    interp_gain = np.interp(np.log2(safe_f), np.log2(CENTERS_HZ), gains_oct)
    # Gentle sub-18 Hz DC protection high-pass
    hp = np.clip((freqs - 14.0) / 8.0, 0.0, 1.0)
    return pink * interp_gain * hp


def synthesize_bed(
    preset: str = "canopy",
    duration_sec: float = 30.0,
    sr: int = 48000,
    seed: int = 1337,
    breath: bool | None = None,
    resonance_hz: float = 0.100,
    purr: bool | None = None,
    target_rms_dbfs: float = -22.0,
) -> tuple[np.ndarray, dict]:
    if preset not in PRESETS:
        raise ValueError(f"Unknown preset '{preset}'. Choose from: {', '.join(PRESETS)}")

    cfg = PRESETS[preset]
    use_breath = cfg["breath"] if breath is None else breath
    use_purr = cfg["purr"] if purr is None else purr
    n = int(round(duration_sec * sr))

    # Two independent seeded PRNG streams for natural interaural decorrelation (low IACC)
    rng_l = np.random.default_rng(seed)
    rng_r = np.random.default_rng(seed ^ 0x5BF03635)
    raw_l = rng_l.standard_normal(n)
    raw_r = rng_r.standard_normal(n)

    freqs = np.fft.rfftfreq(n, d=1.0 / sr)
    mag = spectral_curve(freqs, cfg["bands"])

    ch_l = np.fft.irfft(np.fft.rfft(raw_l) * mag, n=n)
    ch_r = np.fft.irfft(np.fft.rfft(raw_r) * mag, n=n)

    if use_breath:
        env = breath_envelope(n, sr, freq_hz=resonance_hz, depth=0.15)
        ch_l *= env
        ch_r *= env

    stereo = np.stack([ch_l, ch_r], axis=1)
    # Normalize noise bed to target RMS before optional vibroacoustic floor
    rms = float(np.sqrt(np.mean(stereo ** 2)))
    target_lin = 10.0 ** (target_rms_dbfs / 20.0)
    if rms > 1e-12:
        stereo *= target_lin / rms

    if use_purr:
        t = np.arange(n, dtype=np.float64) / sr
        purr_env = 0.78 + 0.22 * np.sin(2.0 * np.pi * 0.25 * t)
        # 27.0 Hz fundamental + 40.5 Hz fifth: >= 9.5 Hz clear of both 50 Hz (EU) & 60 Hz (US) mains
        purr_sig = (np.sin(2.0 * np.pi * 27.0 * t) + 0.28 * np.sin(2.0 * np.pi * 40.5 * t)) * purr_env
        purr_sig *= target_lin * 0.30
        stereo[:, 0] += purr_sig
        stereo[:, 1] += purr_sig

    # Soft safety ceiling (zero harsh clipping)
    stereo = np.tanh(stereo * 1.15) / 1.15
    metrics = measure_signal(stereo, sr)

    spec = {
        "schema": "fracktron.nothoughts.stimulus.v2",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "generator": "nothoughts-bioacoustics/generators/generate_bed.py",
        "preset": preset,
        "description": cfg["desc"],
        "studyProtocol": {
            "prngSeed": seed,
            "sampleRateHz": sr,
            "durationSec": duration_sec,
            "targetRmsDbfs": target_rms_dbfs,
        },
        "acousticParameters": {
            "eqCentersHz": CENTERS_HZ.tolist(),
            "eqLevelsPct": cfg["bands"],
            "baroreflexSwell": {
                "enabled": use_breath,
                "frequencyHz": resonance_hz,
                "inhaleExhaleRatio": "45:55",
            },
            "vibroacousticFloor": {
                "enabled": use_purr,
                "fundamentalsHz": [27.0, 40.5],
                "mainsAvoidance": ">=9.5 Hz clear of 50 Hz (EU) and 60 Hz (US) ECG/EEG mains",
            },
        },
        "measuredMetrology": metrics,
    }
    return stereo, spec


def measure_signal(stereo: np.ndarray, sr: int) -> dict:
    """Compute spectral slope (dB/oct), 2-6 kHz mammalian safety notch (dB), IACC, and RMS."""
    mono = 0.5 * (stereo[:, 0] + stereo[:, 1])
    win = np.hanning(len(mono))
    spec = np.abs(np.fft.rfft(mono * win)) ** 2
    freqs = np.fft.rfftfreq(len(mono), d=1.0 / sr)
    db = 10.0 * np.log10(np.maximum(spec, 1e-20))

    # Spectral slope (100 Hz - 8000 Hz)
    m_slope = (freqs >= 100.0) & (freqs <= 8000.0)
    x = np.log2(freqs[m_slope])
    y = db[m_slope]
    slope = float(np.polyfit(x, y, 1)[0])

    # 2-6 kHz feline/human harshness ratio vs 100-800 Hz core
    core = np.mean(spec[(freqs >= 100.0) & (freqs <= 800.0)])
    feline = np.mean(spec[(freqs >= 2000.0) & (freqs <= 6000.0)])
    notch_db = float(10.0 * np.log10(max(feline, 1e-20) / max(core, 1e-20)))

    # Interaural Cross-Correlation (zero-lag correlation between L and R)
    l_norm = stereo[:, 0] - np.mean(stereo[:, 0])
    r_norm = stereo[:, 1] - np.mean(stereo[:, 1])
    iacc = float(np.dot(l_norm, r_norm) / (np.linalg.norm(l_norm) * np.linalg.norm(r_norm) + 1e-12))

    rms_dbfs = float(20.0 * np.log10(max(float(np.sqrt(np.mean(stereo ** 2))), 1e-12)))
    peak_dbfs = float(20.0 * np.log10(max(float(np.max(np.abs(stereo))), 1e-12)))

    return {
        "slopeDbPerOct": round(slope, 2),
        "petNotch2to6kHzDb": round(notch_db, 2),
        "iacc": round(iacc, 4),
        "rmsDbfs": round(rms_dbfs, 2),
        "peakDbfs": round(peak_dbfs, 2),
    }


def write_wav(path: Path, stereo: np.ndarray, sr: int):
    pcm = np.clip(stereo * 32767.0, -32768, 32767).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


def main():
    p = argparse.ArgumentParser(description="Generate reproducible bioacoustic relaxation beds (WAV + JSON spec).")
    p.add_argument("--preset", choices=list(PRESETS.keys()), default="canopy")
    p.add_argument("--duration", type=float, default=30.0, help="Duration in seconds")
    p.add_argument("--sr", type=int, default=48000, help="Sample rate (Hz)")
    p.add_argument("--seed", type=int, default=1337, help="Deterministic PRNG seed")
    p.add_argument("--resonance", type=float, default=0.100, help="Baroreflex swell frequency in Hz (default 0.100)")
    p.add_argument("--breath", dest="breath", action="store_true", default=None)
    p.add_argument("--no-breath", dest="breath", action="store_false")
    p.add_argument("--purr", dest="purr", action="store_true", default=None)
    p.add_argument("--no-purr", dest="purr", action="store_false")
    p.add_argument("--out", type=Path, required=True, help="Output WAV path (writes matching .spec.json alongside)")
    args = p.parse_args()

    stereo, spec = synthesize_bed(
        preset=args.preset,
        duration_sec=args.duration,
        sr=args.sr,
        seed=args.seed,
        breath=args.breath,
        resonance_hz=args.resonance,
        purr=args.purr,
    )
    args.out.parent.mkdir(parents=True, exist_ok=True)
    write_wav(args.out, stereo, args.sr)
    spec_path = args.out.with_suffix(".spec.json")
    spec_path.write_text(json.dumps(spec, indent=2) + "\n")
    print(f"Wrote {args.out} + {spec_path}")
    print("Metrology:", json.dumps(spec["measuredMetrology"]))


if __name__ == "__main__":
    main()
