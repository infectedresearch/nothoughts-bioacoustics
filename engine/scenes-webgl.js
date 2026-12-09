/**
 * No Thoughts — Native-4K / Full-DPR WebGL2 Biophilic Visual Suite (7 Shaders)
 * Renders at the visitor's full native display resolution (up to 4K/5K Retina) at 60fps,
 * phase-locked to the 0.1 Hz Mayer-wave breath cycle and circadian Night Warmth dimmer.
 *
 * Scenes:
 *  - caustics     : Fluid Light / Optical Caustics (D ~ 1.4 domain-warped water light)
 *  - rain-ripples : Physical concentric raindrop wave interference on dark twilight water
 *  - deep-sea     : Abyssal ocean light shafts & slow drifting marine snow
 *  - cloud-sea    : Volumetric golden-hour / twilight drifting cloudscape
 *  - aurora       : Silky vertical aurora borealis curtains over a dark starry horizon
 *  - ember-drift  : Soft warm 2200K bokeh hearth embers (built for Pet-Safe & Night)
 *  - night-zenith : Ultra-dim deep-sky Milky Way dust & gentle starlight (built for Sleep)
 */

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const COMMON = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform vec2 uRes;
uniform float uTime;
uniform float uBreath;
uniform float uNightWarmth;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),
    mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.52;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += a * vnoise(p);
    p = rot * p * 1.98;
    a *= 0.5;
  }
  return v;
}
vec3 finish(vec3 col) {
  if (uNightWarmth > 0.01) {
    col = mix(col, col * vec3(1.0, 0.77, 0.52) * 0.72, uNightWarmth);
  }
  col += (hash12(gl_FragCoord.xy + fract(uTime)) - 0.5) * 0.012;
  vec2 vc = vUv - 0.5;
  col *= clamp(1.0 - dot(vc, vc) * 0.52, 0.64, 1.0);
  return clamp(col, 0.0, 1.0);
}
`;

const SHADERS = {
  caustics: COMMON + `
float caustic(vec2 p, float t) {
  vec2 q = vec2(fbm(p * 0.85 + vec2(t * 0.07, -t * 0.05)),
                fbm(p * 0.85 + vec2(-t * 0.05, t * 0.06) + 5.2));
  vec2 r = vec2(fbm(p + 1.35 * q + vec2(1.7, 9.2) + 0.04 * t),
                fbm(p + 1.35 * q + vec2(8.3, 2.8) - 0.03 * t));
  float f = fbm(p + 1.15 * r);
  return pow(clamp(1.0 - abs(f * 2.0 - 1.0), 0.0, 1.0), 2.4);
}
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  float t = uTime * 0.55;
  float field = caustic(uv * 1.45 + vec2(0.0, t * 0.04), t) * 0.68
              + caustic(uv * 2.35 - vec2(t * 0.03, 0.0) + 3.1, t * 0.85) * 0.32;
  float horizon = exp(-pow((vUv.y - (0.48 + 0.05 * uBreath)) * 2.1, 2.0));
  vec3 cBase = mix(vec3(0.022, 0.048, 0.052), vec3(0.042, 0.024, 0.014), uNightWarmth);
  vec3 cMid  = mix(vec3(0.065, 0.175, 0.165), vec3(0.18, 0.095, 0.045), uNightWarmth);
  vec3 cHigh = mix(vec3(0.24, 0.46, 0.40), vec3(0.56, 0.32, 0.14), uNightWarmth);
  vec3 col = mix(cBase, cMid, smoothstep(0.12, 0.72, field + horizon * 0.28));
  col = mix(col, cHigh, smoothstep(0.55, 1.05, field) * (0.42 + 0.22 * uBreath));
  col += vec3(0.42, 0.30, 0.18) * horizon * (0.14 + 0.08 * uBreath) * (0.35 + 0.65 * uNightWarmth);
  outColor = vec4(finish(col), 1.0);
}`,

  'rain-ripples': COMMON + `
vec2 rippleLayer(vec2 p, float t, float scale) {
  vec2 st = p * scale;
  vec2 id = floor(st);
  vec2 gv = fract(st) - 0.5;
  vec2 grad = vec2(0.0);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 offs = vec2(float(x), float(y));
      vec2 cell = id + offs;
      vec2 rnd = hash22(cell);
      float life = fract(t * (0.19 + rnd.x * 0.12) + rnd.y);
      vec2 center = offs + (rnd - 0.5) * 0.72;
      vec2 d = gv - center;
      float r = length(d);
      float ringPos = life * 0.85;
      float env = smoothstep(0.0, 0.08, life) * (1.0 - smoothstep(0.35, 1.0, life));
      float wave = sin((r - ringPos) * 34.0) * exp(-abs(r - ringPos) * 9.5) * env;
      grad += normalize(d + 1e-4) * wave;
    }
  }
  return grad;
}
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  float t = uTime * 0.85;
  vec2 g1 = rippleLayer(uv, t, 3.6);
  vec2 g2 = rippleLayer(uv + vec2(4.2, 1.7), t * 0.78, 5.8) * 0.65;
  vec2 g3 = rippleLayer(uv - vec2(2.3, 5.1), t * 0.62, 2.3) * 0.85;
  vec2 n = (g1 + g2 + g3) * 0.32;
  float skyGrad = smoothstep(0.0, 1.0, vUv.y + n.y * 0.18);
  vec3 waterDeep = vec3(0.025, 0.055, 0.068);
  vec3 waterSky  = vec3(0.11, 0.21, 0.24) * (0.9 + 0.15 * uBreath);
  vec3 col = mix(waterDeep, waterSky, skyGrad);
  // Subtle moonlit specular sheen across ripple crests
  vec3 lightDir = normalize(vec3(-0.35, 0.55, 0.75));
  vec3 surfN = normalize(vec3(n.x, n.y, 1.0));
  float spec = pow(max(0.0, dot(surfN, lightDir)), 18.0);
  col += vec3(0.55, 0.74, 0.72) * spec * 0.55;
  col += vec3(0.16, 0.28, 0.26) * length(n) * 0.35;
  outColor = vec4(finish(col), 1.0);
}`,

  'deep-sea': COMMON + `
float snowLayer(vec2 uv, float t, float scale) {
  vec2 p = uv * scale + vec2(sin(t * 0.12) * 0.3, -t * 0.08);
  vec2 id = floor(p);
  vec2 f = fract(p) - 0.5;
  vec2 rnd = hash22(id);
  vec2 pos = (rnd - 0.5) * 0.65 + vec2(sin(t * 0.4 + rnd.x * 6.28), cos(t * 0.3 + rnd.y * 6.28)) * 0.12;
  float d = length(f - pos);
  return smoothstep(0.11, 0.01, d) * step(0.68, rnd.x) * (0.35 + 0.65 * sin(t * 0.6 + rnd.y * 6.28));
}
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  float t = uTime * 0.45;
  // Deep ocean vertical gradient
  vec3 abyss = vec3(0.012, 0.036, 0.058);
  vec3 midOcean = vec3(0.028, 0.125, 0.165);
  vec3 surface = vec3(0.11, 0.34, 0.38);
  vec3 col = mix(abyss, midOcean, smoothstep(0.0, 0.72, vUv.y));
  col = mix(col, surface, smoothstep(0.68, 1.05, vUv.y) * (0.55 + 0.18 * uBreath));
  // Soft volumetric sun shafts filtering from ocean surface
  float angle = uv.x * 1.65 - (1.0 - vUv.y) * 0.55;
  float r1 = fbm(vec2(angle * 2.6 + t * 0.08, vUv.y * 0.5 - t * 0.03));
  float r2 = fbm(vec2(angle * 4.8 - t * 0.05, vUv.y * 0.8 + t * 0.02));
  float rays = smoothstep(0.42, 0.86, r1 * 0.65 + r2 * 0.35) * smoothstep(0.05, 0.95, vUv.y);
  col += vec3(0.18, 0.44, 0.46) * rays * (0.32 + 0.14 * uBreath);
  // Gentle drifting marine snow & bioluminescent motes
  float s1 = snowLayer(uv, t, 8.5);
  float s2 = snowLayer(uv + 2.7, t * 0.7, 15.0) * 0.6;
  col += vec3(0.55, 0.86, 0.84) * (s1 * 0.24 + s2 * 0.16);
  outColor = vec4(finish(col), 1.0);
}`,

  'cloud-sea': COMMON + `
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  float t = uTime * 0.045;
  // Serene twilight sky above, soft rolling cloud deck below
  vec3 skyTop = vec3(0.045, 0.078, 0.135);
  vec3 skyMid = vec3(0.16, 0.21, 0.28);
  vec3 horizonGlow = vec3(0.54, 0.36, 0.26) * (0.75 + 0.25 * uBreath);
  vec3 col = mix(skyMid, skyTop, smoothstep(0.35, 1.0, vUv.y));
  col += horizonGlow * exp(-pow((vUv.y - 0.46) * 4.2, 2.0)) * 0.65;
  // Multi-layer perspective drifting cloud sea
  float persp = 1.0 / max(0.18, 1.08 - vUv.y * 0.85);
  vec2 cp = vec2(uv.x * persp * 0.85 - t * 1.2, persp * 0.55 - t * 0.65);
  float c1 = fbm(cp * 1.4);
  float c2 = fbm(cp * 2.7 + vec2(c1 * 0.9, -t * 0.8));
  float clouds = smoothstep(0.28, 0.82, c1 * 0.55 + c2 * 0.45);
  float deckMask = smoothstep(0.68, 0.22, vUv.y);
  vec3 cloudDark = vec3(0.08, 0.10, 0.15);
  vec3 cloudLit  = vec3(0.58, 0.46, 0.40) * (0.85 + 0.18 * uBreath);
  vec3 cloudCol = mix(cloudDark, cloudLit, smoothstep(0.35, 0.85, c2));
  col = mix(col, cloudCol, clouds * deckMask * 0.92);
  outColor = vec4(finish(col), 1.0);
}`,

  aurora: COMMON + `
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  float t = uTime * 0.16;
  // Arctic midnight sky
  vec3 col = mix(vec3(0.015, 0.032, 0.048), vec3(0.008, 0.014, 0.028), vUv.y);
  // Subtle distant starfield
  vec2 sg = floor(gl_FragCoord.xy * 0.35);
  float sr = hash12(sg);
  if (sr > 0.9965 && vUv.y > 0.22) {
    float tw = 0.55 + 0.45 * sin(uTime * 0.9 + sr * 900.0);
    col += vec3(0.75, 0.86, 0.92) * tw * 0.45 * smoothstep(0.22, 0.55, vUv.y);
  }
  // Layered silky vertical aurora curtains
  float auroraAcc = 0.0;
  vec3 aurCol = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float xShift = uv.x * (1.35 + fi * 0.45) + sin(t * (0.45 + fi * 0.15) + fi * 2.1) * 0.35;
    float wave = fbm(vec2(xShift * 1.4, t * 0.35 + fi * 3.7));
    float ribbon = exp(-abs(vUv.y - (0.42 + wave * 0.28 + fi * 0.05)) * (5.5 - fi * 0.6));
    float streaks = smoothstep(0.25, 0.85, fbm(vec2(xShift * 4.8 + wave * 1.2, vUv.y * 0.7 - t * 0.2)));
    float band = ribbon * streaks * (0.42 + 0.18 * uBreath);
    vec3 cLow = vec3(0.14, 0.72, 0.52);
    vec3 cTop = vec3(0.28, 0.22, 0.58);
    aurCol += mix(cLow, cTop, smoothstep(0.35, 0.82, vUv.y)) * band * (0.65 - fi * 0.14);
    auroraAcc += band;
  }
  col += aurCol * smoothstep(0.14, 0.35, vUv.y);
  // Dark mountain horizon silhouette at bottom
  float mtn = 0.14 + 0.045 * sin(uv.x * 2.8 + 0.6) + 0.025 * fbm(vec2(uv.x * 5.0, 1.0));
  col = mix(vec3(0.008, 0.014, 0.018), col, smoothstep(mtn - 0.006, mtn + 0.006, vUv.y));
  outColor = vec4(finish(col), 1.0);
}`,

  'ember-drift': COMMON + `
float bokehLayer(vec2 uv, float t, float scale, float speed) {
  vec2 p = uv * scale + vec2(sin(t * 0.15) * 0.3, -t * speed);
  vec2 id = floor(p);
  vec2 f = fract(p) - 0.5;
  vec2 rnd = hash22(id);
  vec2 pos = (rnd - 0.5) * 0.65 + vec2(sin(t * 0.45 + rnd.x * 6.28) * 0.14, 0.0);
  float r = length(f - pos);
  float size = 0.06 + rnd.y * 0.14;
  float glow = smoothstep(size, 0.0, r) * step(0.58, rnd.x);
  return glow * (0.55 + 0.45 * sin(t * 0.8 + rnd.y * 6.28));
}
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  float t = uTime * 0.55;
  // Deep 2200K cozy hearth ambient wash (zero blue light)
  vec3 col = mix(vec3(0.14, 0.052, 0.014), vec3(0.024, 0.012, 0.008), smoothstep(0.0, 0.95, vUv.y));
  float hearth = fbm(vec2(uv.x * 1.8, uv.y * 1.4 - t * 0.18));
  float bottomGlow = smoothstep(0.75, 0.0, vUv.y) * (0.72 + 0.28 * uBreath);
  col += vec3(0.36, 0.14, 0.032) * hearth * bottomGlow * 0.85;
  // Soft rising out-of-focus warm embers
  float e1 = bokehLayer(uv, t, 5.0, 0.22);
  float e2 = bokehLayer(uv + 3.1, t, 9.5, 0.30) * 0.7;
  float e3 = bokehLayer(uv - 1.9, t, 15.0, 0.18) * 0.45;
  col += vec3(1.0, 0.56, 0.18) * (e1 * 0.55 + e2 * 0.42 + e3 * 0.30) * (0.8 + 0.2 * uBreath);
  outColor = vec4(finish(col), 1.0);
}`,

  'night-zenith': COMMON + `
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  float t = uTime * 0.02;
  // Ultra-slow sky rotation
  float c = cos(t * 0.25), s = sin(t * 0.25);
  vec2 ruv = mat2(c, -s, s, c) * uv;
  // Deep sleep-safe obsidian sky + faint diagonal Milky Way dust band
  vec3 col = vec3(0.008, 0.012, 0.022);
  float band = exp(-pow((ruv.y + ruv.x * 0.42) * 3.1, 2.0));
  float dust = fbm(ruv * 3.2 + vec2(1.4, -0.7));
  float rift = smoothstep(0.38, 0.72, fbm(ruv * 5.8 + 2.3));
  vec3 milky = mix(vec3(0.045, 0.062, 0.095), vec3(0.095, 0.088, 0.125), dust);
  col += milky * band * (0.45 + 0.55 * dust) * (1.0 - rift * 0.45) * (0.85 + 0.18 * uBreath);
  // Multi-scale crisp twinkling stars
  for (int i = 0; i < 2; i++) {
    float sc = i == 0 ? 110.0 : 210.0;
    vec2 cell = floor(ruv * sc);
    vec2 f = fract(ruv * sc) - 0.5;
    vec2 rnd = hash22(cell + float(i) * 41.0);
    float d = length(f - (rnd - 0.5) * 0.65);
    float star = smoothstep(0.14, 0.01, d) * step(i == 0 ? 0.985 : 0.992, rnd.x);
    float tw = 0.62 + 0.38 * sin(uTime * (0.4 + rnd.y * 0.8) + rnd.x * 100.0);
    vec3 tint = mix(vec3(0.82, 0.88, 1.0), vec3(1.0, 0.90, 0.76), rnd.y);
    col += tint * star * tw * (i == 0 ? 0.65 : 0.40);
  }
  outColor = vec4(finish(col), 1.0);
}`,
};

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

export function createWebGLSuite(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const programs = new Map();
  function getProgram(name) {
    if (programs.has(name)) return programs.get(name);
    const fragSrc = SHADERS[name] || SHADERS.caustics;
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, fragSrc));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.bindVertexArray(vao);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const entry = {
      prog,
      uRes: gl.getUniformLocation(prog, 'uRes'),
      uTime: gl.getUniformLocation(prog, 'uTime'),
      uBreath: gl.getUniformLocation(prog, 'uBreath'),
      uNight: gl.getUniformLocation(prog, 'uNightWarmth'),
    };
    programs.set(name, entry);
    return entry;
  }

  let currentName = 'caustics';
  let raf = 0, running = false, startAt = performance.now();
  let night = 0, targetNight = 0;
  let breathGetter = () => 0.5;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    // Native max browser resolution up to 4K (3840px wide)
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = Math.min(3840, Math.max(1, Math.floor(canvas.clientWidth * dpr)));
    const h = Math.min(2160, Math.max(1, Math.floor(canvas.clientHeight * dpr)));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);

    night += (targetNight - night) * 0.04;
    const t = reduced ? 0 : (now - startAt) * 0.001;
    const p = getProgram(currentName);
    gl.useProgram(p.prog);
    gl.bindVertexArray(vao);
    gl.uniform2f(p.uRes, w, h);
    gl.uniform1f(p.uTime, t);
    gl.uniform1f(p.uBreath, reduced ? 0.5 : breathGetter());
    gl.uniform1f(p.uNight, night);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  return {
    setScene(name) { currentName = SHADERS[name] ? name : 'caustics'; },
    setNightWarmth(v) { targetNight = Math.max(0, Math.min(1, v)); },
    setBreathGetter(fn) { breathGetter = fn; },
    start() { if (!running) { running = true; raf = requestAnimationFrame(frame); } },
    stop() { running = false; cancelAnimationFrame(raf); },
  };
}
