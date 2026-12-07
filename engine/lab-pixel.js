/**
 * Technique 4: Hand-Crafted Atmospheric Pixel Art Sanctuary (320x180 Crisp Pixel Canvas)
 * Honest, intentional stylization in the pixelcore spirit — zero fake photo-warping:
 *  - Layered twilight mountain ridges & misty pine silhouettes
 *  - Softly glowing moon + warm amber lakeside cabin window
 *  - Real scanline sine-displaced water reflections across the dark lake
 *  - Slow drifting pixel clouds, lazy fireflies, and gentle twilight rain
 *  - Synced softly to the 0.1 Hz Mayer-wave breathing rhythm
 */

const W = 320;
const H = 180;
const HORIZON = 112;

function seeded(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function createPixelSanctuary(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const off = document.createElement('canvas');
  off.width = W;
  off.height = H;
  const g = off.getContext('2d');

  // Pre-build static mountain ridge heights & pine treeline
  const ridgeFar = new Float32Array(W);
  const ridgeMid = new Float32Array(W);
  const pineNear = new Float32Array(W);
  for (let x = 0; x < W; x++) {
    ridgeFar[x] = 68 + Math.sin(x * 0.017) * 14 + Math.sin(x * 0.043 + 1.2) * 6;
    ridgeMid[x] = 82 + Math.sin(x * 0.024 + 2.5) * 10 + Math.cos(x * 0.061) * 4;
    // Jagged pine silhouettes along shoreline, leaving a calm clearing on right for cabin
    const treeH = (x > 218 && x < 268) ? 2 : (4 + Math.floor(seeded(Math.floor(x / 3)) * 12));
    pineNear[x] = HORIZON - treeH - (x % 3 === 1 ? 3 : 0);
  }

  const stars = Array.from({ length: 42 }, (_, i) => ({
    x: Math.floor(seeded(i * 3 + 1) * W),
    y: Math.floor(seeded(i * 3 + 2) * 56),
    p: seeded(i * 3 + 3) * 6.28,
  }));

  const clouds = Array.from({ length: 6 }, (_, i) => ({
    x: seeded(i * 5 + 1) * W,
    y: 16 + seeded(i * 5 + 2) * 34,
    w: 36 + Math.floor(seeded(i * 5 + 3) * 44),
    h: 5 + Math.floor(seeded(i * 5 + 4) * 5),
    s: 1.4 + seeded(i * 5 + 5) * 1.4,
  }));

  const fireflies = Array.from({ length: 14 }, (_, i) => ({
    bx: 25 + seeded(i * 7 + 1) * (W - 50),
    by: HORIZON - 18 + seeded(i * 7 + 2) * 26,
    p: seeded(i * 7 + 3) * 6.28,
    sp: 0.35 + seeded(i * 7 + 4) * 0.45,
  }));

  const drops = Array.from({ length: 38 }, (_, i) => ({
    x: seeded(i * 9 + 1) * W,
    y: seeded(i * 9 + 2) * H,
    v: 34 + seeded(i * 9 + 3) * 22,
    len: 3 + Math.floor(seeded(i * 9 + 4) * 3),
  }));

  let raf = 0, running = false, startAt = performance.now();
  let night = 0, targetNight = 0;
  let breathGetter = () => 0.5;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function drawSkyAndLand(t, breath) {
    // Rich dusk-to-amber sky bands (zero banding harshness, authentic pixel steps)
    const skyColors = night > 0.5
      ? ['#0d0b10', '#161117', '#22171b', '#301f20', '#3f2822']
      : ['#091218', '#0e1d26', '#152b35', '#1e3a42', '#29494c'];

    const bandH = Math.ceil(HORIZON / skyColors.length);
    skyColors.forEach((c, idx) => {
      g.fillStyle = c;
      g.fillRect(0, idx * bandH, W, bandH + 1);
    });

    // Soft breathing moon + halo
    const mx = 86, my = 34;
    g.fillStyle = night > 0.5 ? 'rgba(255, 198, 130, 0.08)' : 'rgba(185, 228, 224, 0.08)';
    g.beginPath();
    g.arc(mx, my, 18 + breath * 3, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = night > 0.5 ? 'rgba(255, 210, 150, 0.14)' : 'rgba(205, 240, 234, 0.14)';
    g.beginPath();
    g.arc(mx, my, 11 + breath * 1.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = night > 0.5 ? '#ffe3b8' : '#e4f6f0';
    g.fillRect(mx - 4, my - 4, 8, 8);
    g.fillRect(mx - 5, my - 3, 10, 6);
    g.fillRect(mx - 3, my - 5, 6, 10);

    // Gentle twinkling stars
    for (const s of stars) {
      const a = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * 0.7 + s.p));
      g.fillStyle = `rgba(220, 242, 235, ${a.toFixed(2)})`;
      g.fillRect(s.x, s.y, 1, 1);
    }

    // Slow drifting twilight clouds
    g.fillStyle = night > 0.5 ? 'rgba(72, 46, 38, 0.42)' : 'rgba(42, 74, 82, 0.42)';
    for (const c of clouds) {
      const cx = Math.floor(((c.x + t * c.s) % (W + c.w)) - c.w);
      g.fillRect(cx, Math.floor(c.y), c.w, c.h);
      g.fillRect(cx + 6, Math.floor(c.y) - 2, c.w - 12, 2);
    }

    // Far misty ridge
    g.fillStyle = night > 0.5 ? '#1b1417' : '#12262d';
    for (let x = 0; x < W; x++) g.fillRect(x, Math.floor(ridgeFar[x]), 1, HORIZON - Math.floor(ridgeFar[x]));

    // Mid ridge
    g.fillStyle = night > 0.5 ? '#130e11' : '#0c1b21';
    for (let x = 0; x < W; x++) g.fillRect(x, Math.floor(ridgeMid[x]), 1, HORIZON - Math.floor(ridgeMid[x]));

    // Soft shoreline mist layer
    g.fillStyle = night > 0.5
      ? `rgba(110, 74, 52, ${(0.12 + 0.05 * breath).toFixed(2)})`
      : `rgba(120, 175, 168, ${(0.11 + 0.05 * breath).toFixed(2)})`;
    g.fillRect(0, HORIZON - 10, W, 10);

    // Near pine shoreline
    g.fillStyle = '#070e11';
    for (let x = 0; x < W; x++) g.fillRect(x, Math.floor(pineNear[x]), 1, HORIZON - Math.floor(pineNear[x]));

    // Tiny cozy lakeside cabin silhouette + warm breathing amber window
    const cx = 236, cy = HORIZON - 11;
    g.fillStyle = '#060a0c';
    g.fillRect(cx, cy + 3, 18, 8);
    // Pitched roof
    for (let r = 0; r < 5; r++) g.fillRect(cx - 2 + r * 2, cy + 3 - r, 22 - r * 4, 1);
    // Chimney + tiny drifting smoke pixels
    g.fillRect(cx + 13, cy - 3, 2, 5);
    for (let k = 0; k < 4; k++) {
      const sy = cy - 5 - ((Math.floor(t * 3 + k * 4)) % 14);
      const sx = cx + 13 + Math.round(Math.sin(t * 0.8 + k) * 2);
      g.fillStyle = `rgba(180, 195, 190, ${(0.22 - k * 0.04).toFixed(2)})`;
      g.fillRect(sx, sy, 2, 1);
    }
    // Warm hearth window (gently breathes on 0.1 Hz)
    g.fillStyle = `rgba(255, 184, 92, ${(0.18 + 0.10 * breath).toFixed(2)})`;
    g.fillRect(cx + 3, cy + 4, 10, 7);
    g.fillStyle = '#ffcb7d';
    g.fillRect(cx + 6, cy + 6, 4, 3);
  }

  function drawLakeReflection(t, breath) {
    // Dark lake base
    g.fillStyle = night > 0.5 ? '#0b090c' : '#071319';
    g.fillRect(0, HORIZON, W, H - HORIZON);

    // Scanline-displaced reflection of sky, moon, ridges & warm cabin window
    const lakeH = H - HORIZON;
    for (let y = 0; y < lakeH; y++) {
      const srcY = Math.max(0, HORIZON - 1 - Math.floor(y * 1.15));
      const wave = Math.round(Math.sin(y * 0.42 - t * 1.65) * (0.8 + y * 0.035));
      g.globalAlpha = Math.max(0.22, 0.72 - (y / lakeH) * 0.48);
      g.drawImage(off, 0, srcY, W, 1, wave, HORIZON + y, W, 1);
    }
    g.globalAlpha = 1.0;

    // Shimmering moon & cabin light columns on water
    for (let y = 2; y < lakeH; y += 2) {
      const shimmer = Math.sin(y * 0.55 - t * 2.1);
      if (shimmer > 0.15) {
        const wMoon = Math.max(2, Math.floor(8 - y * 0.08 + shimmer * 3));
        g.fillStyle = night > 0.5
          ? `rgba(255, 206, 138, ${(0.24 * (1 - y / lakeH)).toFixed(2)})`
          : `rgba(195, 238, 228, ${(0.24 * (1 - y / lakeH)).toFixed(2)})`;
        g.fillRect(86 - Math.floor(wMoon / 2) + Math.round(shimmer * 2), HORIZON + y, wMoon, 1);
      }
      if (y < 44 && Math.cos(y * 0.65 - t * 1.8) > 0.05) {
        g.fillStyle = `rgba(255, 190, 98, ${(0.34 * (1 - y / 46) * (0.8 + 0.2 * breath)).toFixed(2)})`;
        g.fillRect(241 + Math.round(Math.sin(y * 0.5 - t * 1.5) * 1.5), HORIZON + y, 4, 1);
      }
    }
  }

  function drawAtmosphere(t) {
    // Soft diagonal twilight rain streaks
    g.fillStyle = 'rgba(190, 220, 220, 0.18)';
    for (const d of drops) {
      const y = (d.y + t * d.v) % H;
      const x = (d.x - t * d.v * 0.15 + W * 10) % W;
      g.fillRect(Math.floor(x), Math.floor(y), 1, d.len);
    }

    // Lazy drifting warm fireflies near shoreline
    for (const f of fireflies) {
      const glow = 0.5 + 0.5 * Math.sin(t * f.sp + f.p);
      if (glow < 0.25) continue;
      const fx = Math.floor(f.bx + Math.sin(t * 0.32 + f.p) * 9);
      const fy = Math.floor(f.by + Math.cos(t * 0.27 + f.p) * 4);
      g.fillStyle = `rgba(255, 226, 140, ${(glow * 0.72).toFixed(2)})`;
      g.fillRect(fx, fy, 1, 1);
    }
  }

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);

    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    night += (targetNight - night) * 0.05;
    const t = reduced ? 0 : (now - startAt) * 0.001;
    const breath = reduced ? 0.5 : breathGetter();

    drawSkyAndLand(t, breath);
    drawLakeReflection(t, breath);
    drawAtmosphere(t);

    // Crisp integer/cover blit to screen with imageSmoothingEnabled = false
    ctx.imageSmoothingEnabled = false;
    const scale = Math.max(w / W, h / H);
    const dw = Math.ceil(W * scale);
    const dh = Math.ceil(H * scale);
    const dx = Math.floor((w - dw) * 0.5);
    const dy = Math.floor((h - dh) * 0.5);
    ctx.drawImage(off, dx, dy, dw, dh);
  }

  return {
    setNightWarmth(v) { targetNight = Math.max(0, Math.min(1, v)); },
    setBreathGetter(fn) { breathGetter = fn; },
    start() { if (!running) { running = true; raf = requestAnimationFrame(frame); } },
    stop() { running = false; cancelAnimationFrame(raf); },
  };
}
