import { createHrvController } from './hrv-ble.js?v=1';
import { measurePsychoacoustics, downloadStimulusSpec } from './telemetry.js?v=1';

const $ = s => document.querySelector(s), panel = $('#mix'), toggle = $('#layer');
const centers = [32, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
const shapes = {
  Canopy: [54, 60, 64, 62, 56, 46, 32, 22, 14,  6],
  Womb:   [92, 86, 74, 56, 36, 16,  6,  2,  0,  0],
  Mammal: [84, 82, 74, 62, 46, 26,  8,  6, 10,  4],
  Brown:  [88, 81, 70, 58, 48, 37, 30, 22, 15, 10],
  Pink:   [62, 62, 62, 62, 62, 62, 62, 62, 62, 62],
  White:  [20, 24, 28, 34, 40, 48, 57, 67, 80, 95],
};
const modes = {
  decompress: { shape: 'Canopy', breath: true,  purr: false, night: false, hrtf: true  },
  night:      { shape: 'Womb',   breath: true,  purr: false, night: true,  hrtf: true  },
  mammal:     { shape: 'Mammal', breath: true,  purr: true,  night: false, hrtf: false },
};

// IRB-ready study protocol URL params: ?study=active|sham&seed=42&blind=1
const params = new URLSearchParams(location.search);
const studyArm = ['active', 'sham'].includes(params.get('study')) ? params.get('study') : 'open';
const blinded = params.get('blind') === '1';
const prngSeed = (parseInt(params.get('seed'), 10) >>> 0) || 1337;

const clamp = (n, fallback) => Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : fallback;
let saved = {};
try { saved = JSON.parse(localStorage.getItem('field01-mix') || '{}') || {}; } catch {}

let bands = centers.map((_, i) => clamp(saved.bands?.[i], shapes.Canopy[i]));
let volume = clamp(saved.volume, 42);
let blendScale = 0.55;
let userPinnedMode = false;
let activeMode = typeof saved.mode === 'string' && modes[saved.mode] ? saved.mode : 'decompress';
let ctx, master, breathGain, purrGain, spatialWet, pannerL, pannerR, analyser;
let gains = [], on = false, endTimer, driftTimer, telemetryTimer, breathRaf = 0;
let breathPhaseRad = 0, lastFrameMs = performance.now();
let lastMetrics = null;
const sliders = [], buttons = [];

$('#drift').checked = saved.drift === true;
$('#breath').checked = saved.breath !== false;
$('#purr').checked = saved.purr === true;
$('#night-dim').checked = saved.night === true;
$('#hrtf').checked = saved.hrtf !== false;

// Apply study arm overrides cleanly when running under a clinical/lab URL protocol
if (studyArm === 'sham') {
  activeMode = '';
  bands = shapes.Pink.slice();
  $('#breath').checked = false;
  $('#purr').checked = false;
  $('#hrtf').checked = false;
} else if (studyArm === 'active') {
  activeMode = 'decompress';
  bands = shapes.Canopy.slice();
  $('#breath').checked = true;
  $('#purr').checked = false;
  $('#hrtf').checked = true;
}

const studyBadge = $('#study-badge');
if (studyBadge && studyArm !== 'open') {
  studyBadge.hidden = false;
  studyBadge.textContent = blinded
    ? `STUDY PROTOCOL · BLINDED · SEED ${prngSeed}`
    : `STUDY PROTOCOL · ${studyArm.toUpperCase()} ARM · SEED ${prngSeed}`;
}

// Closed-loop Web Bluetooth HRV controller (Polar H10 / BLE 0x180D + simulator)
const hrv = createHrvController(info => {
  const st = $('#hrv-status');
  if (st) st.textContent = info.status;
  const rd = $('#hrv-readout');
  if (rd) {
    rd.textContent = info.connected
      ? `HR ${info.hr ?? '—'} bpm · RMSSD ${info.rmssd ?? '—'} ms · Lock ${info.resonanceHz.toFixed(3)} Hz (${info.breathsPerMin} br/m)`
      : 'Not connected — using standard 0.100 Hz (6.0 br/m)';
  }
  const simBtn = $('#hrv-sim');
  if (simBtn) simBtn.textContent = info.simulated ? 'Stop H10 demo' : 'Simulate Polar H10';
  const bleBtn = $('#hrv-ble');
  if (bleBtn) bleBtn.textContent = info.connected && !info.simulated ? 'Disconnect BLE' : 'Pair BLE HR Strap';
});

// Phase-continuous asymmetric 0.1 Hz (or HRV-locked) breathing curve (45% rise, 55% exhale)
function evalBreath(phase01) {
  if (phase01 < 0.45) return 0.5 - 0.5 * Math.cos(Math.PI * (phase01 / 0.45));
  return 0.5 + 0.5 * Math.cos(Math.PI * ((phase01 - 0.45) / 0.55));
}

function currentResonanceHz() {
  return hrv.isConnected ? hrv.resonanceHz : 0.100;
}

let currentBreathVal = 0.5;
const bootMs = performance.now();
window.__ntBreath = () => {
  if (!$('#breath').checked) return 0.5;
  if (on) return currentBreathVal;
  return evalBreath((((performance.now() - bootMs) * 0.001) * currentResonanceHz()) % 1);
};

function save() {
  if (studyArm !== 'open') return; // Never overwrite user prefs during controlled study trials
  try {
    localStorage.setItem('field01-mix', JSON.stringify({
      bands, volume, mode: activeMode,
      drift: $('#drift').checked,
      breath: $('#breath').checked,
      purr: $('#purr').checked,
      night: $('#night-dim').checked,
      hrtf: $('#hrtf').checked,
    }));
  } catch {}
}

$('#gear').onclick = () => panel.showModal();
$('#dismiss').onclick = () => panel.close();
panel.onclick = e => {
  const r = panel.getBoundingClientRect();
  if (e.target === panel && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) panel.close();
};

const about = $('#about');
if (about) {
  $('#info').onclick = () => about.showModal();
  $('#about-dismiss').onclick = () => about.close();
  about.onclick = e => {
    const r = about.getBoundingClientRect();
    if (e.target === about && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) about.close();
  };
}

function gain(i) { return (bands[i] / 100) ** 2 * Math.sqrt(800 / centers[i]) * 0.88; }

function applyNight() {
  window.dispatchEvent(new CustomEvent('nt-night-dim', { detail: $('#night-dim').checked }));
}

function applyPurr() {
  if (ctx && purrGain && on) purrGain.gain.setTargetAtTime($('#purr').checked ? 0.11 : 0, ctx.currentTime, 0.35);
}

function applySpatial() {
  if (ctx && spatialWet && on) spatialWet.gain.setTargetAtTime($('#hrtf').checked ? 0.36 : 0, ctx.currentTime, 0.35);
}

function update() {
  sliders.forEach((el, i) => {
    el.value = bands[i];
    el.previousElementSibling.value = bands[i] + '%';
    gains[i]?.gain.setTargetAtTime(gain(i), ctx.currentTime, 0.08);
  });
  for (const el of buttons) el.setAttribute('aria-pressed', String(shapes[el.textContent].every((v, i) => v === bands[i])));
  document.querySelectorAll('#modes button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === activeMode)));
  $('#level').value = volume;
  $('#amount').value = volume + '%';
  if (master && on) master.gain.setTargetAtTime((volume / 100) * blendScale, ctx.currentTime, 0.22);
  applyPurr();
  applySpatial();
  applyNight();
}

function applyMode(key, manual = false) {
  const m = modes[key];
  if (!m) return;
  if (manual) userPinnedMode = true;
  activeMode = key;
  bands = shapes[m.shape].slice();
  $('#breath').checked = m.breath;
  $('#purr').checked = m.purr;
  $('#night-dim').checked = m.night;
  $('#hrtf').checked = m.hrtf;
  update();
  save();
}

document.querySelectorAll('#modes button').forEach(b => {
  b.onclick = () => applyMode(b.dataset.mode, true);
});

for (const [name, values] of Object.entries(shapes)) {
  const el = document.createElement('button');
  el.textContent = name;
  el.onclick = () => { userPinnedMode = true; activeMode = ''; bands = values.slice(); update(); save(); };
  buttons.push(el);
  $('#textures').append(el);
}

centers.forEach((hz, i) => {
  const label = document.createElement('label');
  label.className = 'row';
  label.textContent = hz >= 1000 ? hz / 1000 + ' kHz' : hz + ' Hz';
  const el = document.createElement('input');
  el.type = 'range';
  el.setAttribute('aria-label', hz + ' Hz');
  el.oninput = () => { activeMode = ''; bands[i] = +el.value; update(); save(); };
  label.append(document.createElement('output'), el);
  sliders.push(el);
  $('#eq').append(label);
});

$('#level').oninput = e => { volume = +e.target.value; update(); save(); };
$('#breath').onchange = () => save();
$('#purr').onchange = () => { applyPurr(); save(); };
$('#hrtf').onchange = () => { applySpatial(); save(); };
$('#night-dim').onchange = () => { applyNight(); save(); };

// Lab controls: BLE HR strap, Polar H10 demo simulator, and JSON Stimulus Spec export
$('#hrv-ble')?.addEventListener('click', () => {
  if (hrv.isConnected && !hrv.snapshot.simulated) hrv.disconnect();
  else hrv.connectBle();
});
$('#hrv-sim')?.addEventListener('click', () => {
  if (hrv.isConnected && hrv.snapshot.simulated) hrv.disconnect();
  else hrv.startSimulation();
});
$('#export-spec')?.addEventListener('click', () => {
  downloadStimulusSpec({
    studyArm,
    blinded,
    seed: prngSeed,
    sampleRate: ctx?.sampleRate || 48000,
    mode: activeMode,
    centers,
    bands,
    volume,
    breathEnabled: $('#breath').checked,
    resonanceHz: currentResonanceHz(),
    hrtfEnabled: $('#hrtf').checked,
    purrEnabled: $('#purr').checked,
    hrv: hrv.snapshot,
    metrics: lastMetrics,
  });
});

update();

function timer() {
  clearTimeout(endTimer);
  if (on && +$('#sleep').value) endTimer = setTimeout(() => stop(), +$('#sleep').value * 60000);
}
$('#sleep').onchange = timer;

function drift() {
  clearInterval(driftTimer);
  update();
  if (on && $('#drift').checked) {
    driftTimer = setInterval(() => gains.forEach((g, i) => g.gain.setTargetAtTime(gain(i) * (0.85 + Math.random() * 0.3), ctx.currentTime, 2)), 4000);
  }
}
$('#drift').onchange = () => { drift(); save(); };

function updateTelemetryUI() {
  if (!on || !analyser || !ctx) return;
  lastMetrics = measurePsychoacoustics(analyser, ctx.sampleRate);
  if (!lastMetrics) return;
  const elSlope = $('#m-slope');
  const elSharp = $('#m-sharp');
  const elNotch = $('#m-notch');
  const elRes = $('#m-res');
  if (elSlope) elSlope.textContent = `${lastMetrics.slopeDbPerOct} dB/oct`;
  if (elSharp) elSharp.textContent = `${lastMetrics.sharpnessAcum} acum`;
  if (elNotch) elNotch.textContent = `${lastMetrics.petNotchDb} dB`;
  if (elRes) elRes.textContent = $('#breath').checked ? `${currentResonanceHz().toFixed(3)} Hz` : 'Off (flat)';
}

function tickModulation(now) {
  if (!on || !ctx || !breathGain) return;
  breathRaf = requestAnimationFrame(tickModulation);
  const dt = Math.min(0.1, (now - lastFrameMs) * 0.001);
  lastFrameMs = now;

  // Advance continuous breath phase smoothly even as HRV controller adapts resonanceHz
  const hz = currentResonanceHz();
  breathPhaseRad = (breathPhaseRad + dt * hz) % 1;
  currentBreathVal = evalBreath(breathPhaseRad);

  const mod = $('#breath').checked ? 0.85 + 0.30 * currentBreathVal : 1.0;
  breathGain.gain.setTargetAtTime(mod, ctx.currentTime, 0.12);

  // Ultra-slow dual-hemisphere HRTF spatial orbit (0.028 / 0.037 Hz — zero dizziness, open 3D horizon)
  if (pannerL && pannerR && $('#hrtf').checked) {
    const t = now * 0.001;
    const a1 = t * 0.175;
    const a2 = -t * 0.232 + 2.4;
    pannerL.positionX.setTargetAtTime(Math.cos(a1) * 2.8, ctx.currentTime, 0.2);
    pannerL.positionZ.setTargetAtTime(Math.sin(a1) * 2.8, ctx.currentTime, 0.2);
    pannerL.positionY.setTargetAtTime(0.45 + 0.35 * currentBreathVal, ctx.currentTime, 0.2);

    pannerR.positionX.setTargetAtTime(Math.cos(a2) * 3.1, ctx.currentTime, 0.2);
    pannerR.positionZ.setTargetAtTime(Math.sin(a2) * 3.1, ctx.currentTime, 0.2);
    pannerR.positionY.setTargetAtTime(0.35 - 0.25 * currentBreathVal, ctx.currentTime, 0.2);
  }
}

async function stop() {
  if (!on) return;
  toggle.disabled = true;
  on = false;
  clearInterval(driftTimer);
  clearInterval(telemetryTimer);
  clearTimeout(endTimer);
  cancelAnimationFrame(breathRaf);
  master.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
  await new Promise(r => setTimeout(r, 380));
  await ctx.close();
  ctx = master = breathGain = purrGain = spatialWet = pannerL = pannerR = analyser = null;
  gains = [];
  toggle.textContent = 'Start noise layer';
  toggle.setAttribute('aria-pressed', 'false');
  toggle.disabled = false;
}

async function start() {
  if (on) return;
  toggle.disabled = true;
  $('#notice').textContent = '';
  try {
    ctx = new AudioContext();
    await ctx.resume();
    await ctx.audioWorklet.addModule(new URL('./source.js?v=2', import.meta.url));
    const src = new AudioWorkletNode(ctx, 'field-noise', {
      outputChannelCount: [2],
      processorOptions: { seed: prngSeed },
    });

    master = ctx.createGain();
    master.gain.value = 0;
    breathGain = ctx.createGain();
    breathGain.gain.value = 1;

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 18;
    limiter.ratio.value = 4;

    analyser = ctx.createAnalyser();
    analyser.fftSize = 4096;
    analyser.smoothingTimeConstant = 0.85;

    breathGain.connect(master).connect(limiter).connect(analyser).connect(ctx.destination);

    // 10-band octave-compensated EQ bank
    const eqSum = ctx.createGain();
    eqSum.gain.value = 1.0;
    eqSum.connect(breathGain);

    gains = centers.map((hz, i) => {
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = Math.min(hz, ctx.sampleRate * 0.44);
      f.Q.value = 1.4;
      const g = ctx.createGain();
      g.gain.value = gain(i);
      src.connect(f).connect(g).connect(eqSum);
      return g;
    });

    // Binaural HRTF spatial envelopment bus (two decorrelated band-limited air reflections)
    spatialWet = ctx.createGain();
    spatialWet.gain.value = $('#hrtf').checked ? 0.36 : 0;
    const splitter = ctx.createChannelSplitter(2);
    eqSum.connect(splitter);

    const makeSpatialArm = (ch, delaySec, lpHz) => {
      const d = ctx.createDelay(0.1);
      d.delayTime.value = delaySec;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = lpHz;
      const pan = ctx.createPanner();
      pan.panningModel = 'HRTF';
      pan.distanceModel = 'inverse';
      pan.refDistance = 1.5;
      pan.rolloffFactor = 0.7;
      splitter.connect(d, ch).connect(lp).connect(pan).connect(spatialWet);
      return pan;
    };

    pannerL = makeSpatialArm(0, 0.017, 2400);
    pannerR = makeSpatialArm(1, 0.029, 2100);
    spatialWet.connect(breathGain);

    // Warm 27.0 Hz + 40.5 Hz vibroacoustic / purr floor (low-passed at 48 Hz; >=9.5 Hz clear of 50 & 60 Hz mains)
    purrGain = ctx.createGain();
    purrGain.gain.value = 0;
    const purrLp = ctx.createBiquadFilter();
    purrLp.type = 'lowpass';
    purrLp.frequency.value = 48;
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), o2g = ctx.createGain();
    o1.frequency.value = 27.0; o2.frequency.value = 40.5; o2g.gain.value = 0.28;
    const lfo = ctx.createOscillator(), lfoD = ctx.createGain(), env = ctx.createGain();
    lfo.frequency.value = 0.25; lfoD.gain.value = 0.22; env.gain.value = 0.78;
    lfo.connect(lfoD).connect(env.gain);
    o1.connect(env); o2.connect(o2g).connect(env);
    env.connect(purrLp).connect(purrGain).connect(master);
    o1.start(); o2.start(); lfo.start();

    on = true;
    lastFrameMs = performance.now();
    master.gain.setTargetAtTime((volume / 100) * blendScale, ctx.currentTime, 0.45);
    drift();
    timer();
    tickModulation(lastFrameMs);
    telemetryTimer = setInterval(updateTelemetryUI, 750);
    setTimeout(updateTelemetryUI, 400);
    toggle.textContent = 'Stop noise layer';
    toggle.setAttribute('aria-pressed', 'true');
  } catch {
    on = false;
    if (ctx) await ctx.close().catch(() => {});
    ctx = master = breathGain = purrGain = spatialWet = pannerL = pannerR = analyser = null;
    gains = [];
    $('#notice').textContent = 'Audio could not start. Tap to retry.';
  } finally {
    toggle.disabled = false;
  }
}

toggle.onclick = () => (on ? stop() : start());

window.addEventListener('nt-auto-layer', e => {
  const { enable, mode, blendScale: nextScale } = e.detail || {};
  if (Number.isFinite(nextScale)) blendScale = nextScale;
  if (studyArm === 'open' && !userPinnedMode && mode && modes[mode]) applyMode(mode, false);
  else update();
  if (enable) start();
  else stop();
});
