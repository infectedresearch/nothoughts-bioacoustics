#!/usr/bin/env python3
"""Automated DSP & metrology verification tests for No Thoughts Bioacoustics."""

import sys
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "generators"))
from generate_bed import synthesize_bed


def test_determinism():
    a, _ = synthesize_bed("canopy", duration_sec=4.0, sr=24000, seed=42)
    b, _ = synthesize_bed("canopy", duration_sec=4.0, sr=24000, seed=42)
    c, _ = synthesize_bed("canopy", duration_sec=4.0, sr=24000, seed=43)
    assert np.array_equal(a, b), "Identical seeds must produce bit-identical audio"
    assert not np.array_equal(a, c), "Different seeds must produce distinct audio"


def test_interaural_decorrelation():
    _, spec = synthesize_bed("canopy", duration_sec=6.0, sr=24000, seed=1337, purr=False)
    iacc = spec["measuredMetrology"]["iacc"]
    assert abs(iacc) < 0.05, f"Expected decorrelated stereo (|IACC| < 0.05), got {iacc}"


def test_spectral_slopes():
    _, spec_canopy = synthesize_bed("canopy", duration_sec=6.0, sr=48000, seed=1337)
    _, spec_womb = synthesize_bed("womb", duration_sec=6.0, sr=48000, seed=1337)
    _, spec_sham = synthesize_bed("sham", duration_sec=6.0, sr=48000, seed=1337)

    assert spec_canopy["measuredMetrology"]["slopeDbPerOct"] < -4.0, spec_canopy["measuredMetrology"]
    assert spec_womb["measuredMetrology"]["slopeDbPerOct"] < -10.0, spec_womb["measuredMetrology"]
    assert -4.0 < spec_sham["measuredMetrology"]["slopeDbPerOct"] < -2.0, spec_sham["measuredMetrology"]


def test_mammalian_2to6khz_notch():
    _, spec_mammal = synthesize_bed("mammal", duration_sec=6.0, sr=48000, seed=1337, purr=False)
    _, spec_pink = synthesize_bed("pink", duration_sec=6.0, sr=48000, seed=1337)
    notch_mammal = spec_mammal["measuredMetrology"]["petNotch2to6kHzDb"]
    notch_pink = spec_pink["measuredMetrology"]["petNotch2to6kHzDb"]
    assert notch_mammal < -20.0, f"Mammal preset should strongly attenuate 2-6 kHz, got {notch_mammal} dB"
    assert notch_mammal < notch_pink - 10.0, "Mammal preset must attenuate 2-6 kHz far deeper than flat pink"


def test_sham_is_unmodulated():
    stereo, spec = synthesize_bed("sham", duration_sec=20.0, sr=16000, seed=7)
    assert spec["acousticParameters"]["baroreflexSwell"]["enabled"] is False
    # Compare energy in first half of a 10s cycle vs second half: should be nearly flat
    half = stereo.shape[0] // 2
    rms1 = np.sqrt(np.mean(stereo[:half] ** 2))
    rms2 = np.sqrt(np.mean(stereo[half:] ** 2))
    assert abs(rms1 - rms2) / max(rms1, rms2) < 0.05


def test_mains_hum_avoidance():
    stereo, spec = synthesize_bed("mammal", duration_sec=8.0, sr=16000, seed=1337, purr=True)
    assert spec["acousticParameters"]["vibroacousticFloor"]["fundamentalsHz"] == [27.0, 40.5]
    mono = 0.5 * (stereo[:, 0] + stereo[:, 1])
    freqs = np.fft.rfftfreq(len(mono), d=1.0 / 16000)
    power = np.abs(np.fft.rfft(mono * np.hanning(len(mono)))) ** 2
    p27 = np.max(power[(freqs >= 26.0) & (freqs <= 28.0)])
    p50 = np.max(power[(freqs >= 49.5) & (freqs <= 50.5)])
    p60 = np.max(power[(freqs >= 59.5) & (freqs <= 60.5)])
    assert p27 > p50 * 4.0 and p27 > p60 * 4.0, "Purr fundamental (27 Hz) must dominate over 50/60 Hz mains bands"


if __name__ == "__main__":
    for fn in [
        test_determinism,
        test_interaural_decorrelation,
        test_spectral_slopes,
        test_mammalian_2to6khz_notch,
        test_sham_is_unmodulated,
        test_mains_hum_avoidance,
    ]:
        fn()
        print(f"PASS {fn.__name__}")
    print("ALL_DSP_TESTS_PASSED")
