// Deterministic seeded stereo noise with independent decorrelated L/R PRNG streams.
// Reproducible across clinical/research sessions (xoshiro128** + gentle DC blocker).
function rotl(x, k) { return ((x << k) | (x >>> (32 - k))) >>> 0; }

function makeRng(seed) {
  let s0 = (seed >>> 0) || 0x9e3779b9;
  let s1 = Math.imul(s0 ^ 0x85ebca6b, 0xc2b2ae35) >>> 0;
  let s2 = Math.imul(s1 ^ 0x27d4eb2f, 0x165667b1) >>> 0;
  let s3 = Math.imul(s2 ^ 0x1b873593, 0x9e3779b9) >>> 0;
  return () => {
    const res = Math.imul(rotl(Math.imul(s1, 5), 7), 9) >>> 0;
    const t = (s1 << 9) >>> 0;
    s2 ^= s0; s3 ^= s1; s1 ^= s2; s0 ^= s3;
    s2 ^= t; s3 = rotl(s3, 11);
    return (res / 2147483648) - 1;
  };
}

class FieldNoise extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const baseSeed = (options?.processorOptions?.seed >>> 0) || 1337;
    // Two independent seeded streams guarantee low interaural cross-correlation (IACC)
    this.rngs = [makeRng(baseSeed), makeRng(baseSeed ^ 0x5bf03635)];
    this.dcX = [0, 0];
    this.dcY = [0, 0];
  }

  process(_, outputs) {
    const out = outputs[0];
    for (let ch = 0; ch < out.length; ch++) {
      const buf = out[ch];
      const rng = this.rngs[ch % this.rngs.length];
      let x1 = this.dcX[ch % 2];
      let y1 = this.dcY[ch % 2];
      for (let i = 0; i < buf.length; i++) {
        const x0 = rng();
        // Gentle ~16 Hz DC-blocking high-pass (R = 0.9975) to protect speaker excursion
        const y0 = x0 - x1 + 0.9975 * y1;
        x1 = x0;
        y1 = y0;
        buf[i] = y0 * 0.95;
      }
      this.dcX[ch % 2] = x1;
      this.dcY[ch % 2] = y1;
    }
    return true;
  }
}

registerProcessor('field-noise', FieldNoise);
