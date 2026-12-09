/**
 * Hand-Crafted Atmospheric Pixel Sanctuaries (320x180 Crisp Pixel Canvas)
 * Supports two intentional, zero-uncanny-valley cozy rooms:
 *  - 'lake'  : Twilight mountain lake with moon, cabin hearth reflection & fireflies
 *  - 'porch' : Rainy cabin porch looking out over misty pines with hanging warm lantern & puddle ripples
 */

const W = 320;
const H = 180;
const HORIZON = 112;

function seeded(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function createPixelSanctuary(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const off = document.createElement('canvas');
  off.width = W;
  off.height = H;
  const g = off.getContext('2d');

  const ridgeFar = new Float32Array(W);
  const ridgeMid = new Float32Array(W);
  const pineNear = new Float32Array(W);
  for (let x = 0; x < W; x++) {
    ridgeFar[x] = 68 + Math.sin(x * 0.017) * 14 + Math.sin(x * 0.043 + 1.2) * 6;
    ridgeMid[x] = 82 + Math.sin(x * 0.024 + 2.5) * 10 + Math.cos(x * 0.061) * 4;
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

  const drops = Array.from({ length: 58 }, (_, i) => ({
    x: seeded(i * 9 + 1) * W,
    y: seeded(i * 9 + 2) * H,
    v: 36 + seeded(i * 9 + 3) * 28,
    len: 3 + Math.floor(seeded(i * 9 + 4) * 4),
  }));

  let mode = 'lake';
  let raf = 0, running = false, startAt = performance.now();
  let night = 0, targetNight = 0;
  let breathGetter = () => 0.5;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function drawLake(t, breath) {
    const skyColors = night > 0.5
      ? ['#0d0b10', '#161117', '#22171b', '#301f20', '#3f2822']
      : ['#091218', '#0e1d26', '#152b35', '#1e3a42', '#29494c'];

    const bandH = Math.ceil(HORIZON / skyColors.length);
    skyColors.forEach((c, idx) => { g.fillStyle = c; g.fillRect(0, idx * bandH, W, bandH + 1); });

    const mx = 86, my = 34;
    g.fillStyle = night > 0.5 ? 'rgba(255,198,130,0.08)' : 'rgba(185,228,224,0.08)';
    g.beginPath(); g.arc(mx, my, 18 + breath * 3, 0, Math.PI * 2); g.fill();
    g.fillStyle = night > 0.5 ? 'rgba(255,210,150,0.14)' : 'rgba(205,240,234,0.14)';
    g.beginPath(); g.arc(mx, my, 11 + breath * 1.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = night > 0.5 ? '#ffe3b8' : '#e4f6f0';
    g.fillRect(mx - 4, my - 4, 8, 8);
    g.fillRect(mx - 5, my - 3, 10, 6);
    g.fillRect(mx - 3, my - 5, 6, 10);

    for (const s of stars) {
      const a = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * 0.7 + s.p));
      g.fillStyle = `rgba(220,242,235,${a.toFixed(2)})`;
      g.fillRect(s.x, s.y, 1, 1);
    }

    g.fillStyle = night > 0.5 ? 'rgba(72,46,38,0.42)' : 'rgba(42,74,82,0.42)';
    for (const c of clouds) {
      const cx = Math.floor(((c.x + t * c.s) % (W + c.w)) - c.w);
      g.fillRect(cx, Math.floor(c.y), c.w, c.h);
      g.fillRect(cx + 6, Math.floor(c.y) - 2, c.w - 12, 2);
    }

    g.fillStyle = night > 0.5 ? '#1b1417' : '#12262d';
    for (let x = 0; x < W; x++) g.fillRect(x, Math.floor(ridgeFar[x]), 1, HORIZON - Math.floor(ridgeFar[x]));
    g.fillStyle = night > 0.5 ? '#130e11' : '#0c1b21';
    for (let x = 0; x < W; x++) g.fillRect(x, Math.floor(ridgeMid[x]), 1, HORIZON - Math.floor(ridgeMid[x]));

    g.fillStyle = night > 0.5
      ? `rgba(110,74,52,${(0.12 + 0.05 * breath).toFixed(2)})`
      : `rgba(120,175,168,${(0.11 + 0.05 * breath).toFixed(2)})`;
    g.fillRect(0, HORIZON - 10, W, 10);

    g.fillStyle = '#070e11';
    for (let x = 0; x < W; x++) g.fillRect(x, Math.floor(pineNear[x]), 1, HORIZON - Math.floor(pineNear[x]));

    const cx = 236, cy = HORIZON - 11;
    g.fillStyle = '#060a0c';
    g.fillRect(cx, cy + 3, 18, 8);
    for (let r = 0; r < 5; r++) g.fillRect(cx - 2 + r * 2, cy + 3 - r, 22 - r * 4, 1);
    g.fillRect(cx + 13, cy - 3, 2, 5);
    for (let k = 0; k < 4; k++) {
      const sy = cy - 5 - ((Math.floor(t * 3 + k * 4)) % 14);
      const sx = cx + 13 + Math.round(Math.sin(t * 0.8 + k) * 2);
      g.fillStyle = `rgba(180,195,190,${(0.22 - k * 0.04).toFixed(2)})`;
      g.fillRect(sx, sy, 2, 1);
    }
    g.fillStyle = `rgba(255,184,92,${(0.18 + 0.10 * breath).toFixed(2)})`;
    g.fillRect(cx + 3, cy + 4, 10, 7);
    g.fillStyle = '#ffcb7d';
    g.fillRect(cx + 6, cy + 6, 4, 3);

    g.fillStyle = night > 0.5 ? '#0b090c' : '#071319';
    g.fillRect(0, HORIZON, W, H - HORIZON);
    const lakeH = H - HORIZON;
    for (let y = 0; y < lakeH; y++) {
      const srcY = Math.max(0, HORIZON - 1 - Math.floor(y * 1.15));
      const wave = Math.round(Math.sin(y * 0.42 - t * 1.65) * (0.8 + y * 0.035));
      g.globalAlpha = Math.max(0.22, 0.72 - (y / lakeH) * 0.48);
      g.drawImage(off, 0, srcY, W, 1, wave, HORIZON + y, W, 1);
    }
    g.globalAlpha = 1.0;

    for (let y = 2; y < lakeH; y += 2) {
      const shimmer = Math.sin(y * 0.55 - t * 2.1);
      if (shimmer > 0.15) {
        const wMoon = Math.max(2, Math.floor(8 - y * 0.08 + shimmer * 3));
        g.fillStyle = night > 0.5
          ? `rgba(255,206,138,${(0.24 * (1 - y / lakeH)).toFixed(2)})`
          : `rgba(195,238,228,${(0.24 * (1 - y / lakeH)).toFixed(2)})`;
        g.fillRect(86 - Math.floor(wMoon / 2) + Math.round(shimmer * 2), HORIZON + y, wMoon, 1);
      }
      if (y < 44 && Math.cos(y * 0.65 - t * 1.8) > 0.05) {
        g.fillStyle = `rgba(255,190,98,${(0.34 * (1 - y / 46) * (0.8 + 0.2 * breath)).toFixed(2)})`;
        g.fillRect(241 + Math.round(Math.sin(y * 0.5 - t * 1.5) * 1.5), HORIZON + y, 4, 1);
      }
    }

    g.fillStyle = 'rgba(190,220,220,0.18)';
    for (let i = 0; i < 36; i++) {
      const d = drops[i];
      g.fillRect(Math.floor((d.x - t * d.v * 0.15 + W * 10) % W), Math.floor((d.y + t * d.v) % H), 1, d.len);
    }
    for (const f of fireflies) {
      const glow = 0.5 + 0.5 * Math.sin(t * f.sp + f.p);
      if (glow < 0.25) continue;
      g.fillStyle = `rgba(255,226,140,${(glow * 0.72).toFixed(2)})`;
      g.fillRect(Math.floor(f.bx + Math.sin(t * 0.32 + f.p) * 9), Math.floor(f.by + Math.cos(t * 0.27 + f.p) * 4), 1, 1);
    }
  }

  function drawPorch(t, breath) {
    // Misty twilight mountain dusk outside
    const sky = night > 0.5
      ? ['#100b0e', '#1a1215', '#271a1c', '#352321']
      : ['#0b151b', '#12222b', '#1b313a', '#264147'];
    const bh = Math.ceil(132 / sky.length);
    sky.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * bh, W, bh + 1); });

    // Distant misty mountains & pine forest
    g.fillStyle = night > 0.5 ? '#1b1315' : '#13252c';
    for (let x = 0; x < W; x++) g.fillRect(x, Math.floor(ridgeFar[x] + 6), 1, 132 - Math.floor(ridgeFar[x] + 6));
    g.fillStyle = night > 0.5 ? '#130d0f' : '#0d1b20';
    for (let x = 0; x < W; x++) g.fillRect(x, Math.floor(ridgeMid[x] + 10), 1, 132 - Math.floor(ridgeMid[x] + 10));

    // Drifting forest fog bank
    const fogX = Math.floor((t * 4) % W);
    g.fillStyle = `rgba(140,175,172,${(0.11 + 0.05 * breath).toFixed(2)})`;
    g.fillRect(0, 96, W, 24);
    g.fillStyle = `rgba(170,200,196,${(0.08 + 0.04 * breath).toFixed(2)})`;
    g.fillRect((fogX) % W - 80, 102, 120, 10);
    g.fillRect((fogX + 160) % W - 80, 108, 140, 8);

    // Rain falling outside the porch roof
    g.fillStyle = 'rgba(195,222,226,0.22)';
    for (const d of drops) {
      const y = (d.y + t * d.v) % 136;
      const x = (d.x - t * d.v * 0.14 + W * 10) % W;
      g.fillRect(Math.floor(x), Math.floor(y), 1, d.len);
    }

    // Wet garden puddle ground outside railing with raindrop rings
    g.fillStyle = '#091012';
    g.fillRect(0, 126, W, 54);
    for (let i = 0; i < 6; i++) {
      const life = ((t * 0.45 + i * 0.17) % 1);
      const rx = 45 + i * 44;
      const ry = 132 + (i % 3) * 3;
      const r = Math.floor(life * 8);
      g.strokeStyle = `rgba(170,205,205,${((1 - life) * 0.25).toFixed(2)})`;
      g.strokeRect(rx - r, ry - Math.floor(r * 0.35), r * 2, Math.max(1, Math.floor(r * 0.7)));
    }

    // Warm porch overhang, wooden posts & railing framing the view
    g.fillStyle = '#140d0a';
    g.fillRect(0, 0, W, 18);           // Roof eaves
    g.fillRect(0, 18, 22, H - 18);     // Left timber post
    g.fillRect(W - 22, 18, 22, H - 18);// Right timber post
    g.fillRect(0, 138, W, 5);          // Top rail
    for (let x = 28; x < W - 24; x += 14) g.fillRect(x, 143, 3, 24); // Balusters
    g.fillStyle = '#1b110c';
    g.fillRect(0, 166, W, 14);         // Porch floorboards

    // Soft hanging warm amber lantern (sways imperceptibly, breathes on 0.1 Hz)
    const lx = 256 + Math.round(Math.sin(t * 0.6) * 1.2);
    const ly = 36;
    g.fillStyle = '#0c0806';
    g.fillRect(lx, 18, 1, ly - 18);
    // Warm radial lantern halo illuminating eaves & porch wood
    const rad1 = 42 + breath * 8;
    g.fillStyle = `rgba(255,172,76,${(0.08 + 0.04 * breath).toFixed(2)})`;
    g.beginPath(); g.arc(lx, ly + 4, rad1, 0, Math.PI * 2); g.fill();
    g.fillStyle = `rgba(255,190,104,${(0.14 + 0.06 * breath).toFixed(2)})`;
    g.beginPath(); g.arc(lx, ly + 4, 18 + breath * 3, 0, Math.PI * 2); g.fill();
    // Lantern housing & warm glass
    g.fillStyle = '#1e140e';
    g.fillRect(lx - 4, ly, 9, 11);
    g.fillStyle = '#ffd592';
    g.fillRect(lx - 2, ly + 2, 5, 6);
    // Warm reflection on wet porch railing below lantern
    g.fillStyle = `rgba(255,184,96,${(0.16 + 0.08 * breath).toFixed(2)})`;
    g.fillRect(lx - 18, 138, 36, 2);
  }

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }

    night += (targetNight - night) * 0.05;
    const t = reduced ? 0 : (now - startAt) * 0.001;
    const breath = reduced ? 0.5 : breathGetter();

    if (mode === 'porch') drawPorch(t, breath);
    else drawLake(t, breath);

    ctx.imageSmoothingEnabled = false;
    const scale = Math.max(w / W, h / H);
    const dw = Math.ceil(W * scale);
    const dh = Math.ceil(H * scale);
    ctx.drawImage(off, Math.floor((w - dw) * 0.5), Math.floor((h - dh) * 0.5), dw, dh);
  }

  return {
    setScene(name) { mode = name === 'porch' ? 'porch' : 'lake'; },
    setNightWarmth(v) { targetNight = Math.max(0, Math.min(1, v)); },
    setBreathGetter(fn) { breathGetter = fn; },
    start() { if (!running) { running = true; raf = requestAnimationFrame(frame); } },
    stop() { running = false; cancelAnimationFrame(raf); },
  };
}
