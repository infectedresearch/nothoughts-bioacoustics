/**
 * Technique 3: Museum-Grade Generative Fluid Light & Underwater Caustics (Pure WebGL2)
 * Zero fake photos, zero uncanny valley.
 * Combines Richard Taylor's mid-range fractal fluency (D ~ 1.4) with James Turrell-inspired
 * velvety twilight color breathing synced to the 0.1 Hz Mayer-wave cycle.
 */

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 outColor;

uniform vec2 uRes;
uniform float uTime;
uniform float uBreath;      // 0..1 phase-locked 0.1 Hz swell
uniform float uNightWarmth; // 0..1 circadian warm amber shift

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.52;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += a * vnoise(p);
    p = rot * p * 1.98;
    a *= 0.5;
  }
  return v;
}

// Smooth organic optical caustics (interference of slow fluid waves)
float caustic(vec2 p, float t) {
  vec2 q = vec2(fbm(p * 0.85 + vec2(t * 0.07, -t * 0.05)),
                fbm(p * 0.85 + vec2(-t * 0.05, t * 0.06) + 5.2));
  vec2 r = vec2(fbm(p + 1.35 * q + vec2(1.7, 9.2) + 0.04 * t),
                fbm(p + 1.35 * q + vec2(8.3, 2.8) - 0.03 * t));
  float f = fbm(p + 1.15 * r);
  // Soft caustic ridge (never harsh or spiky)
  float ridge = 1.0 - abs(f * 2.0 - 1.0);
  return pow(clamp(ridge, 0.0, 1.0), 2.4);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  float t = uTime * 0.55;

  // Dual-layer deep fluid caustics
  float c1 = caustic(uv * 1.45 + vec2(0.0, t * 0.04), t);
  float c2 = caustic(uv * 2.35 - vec2(t * 0.03, 0.0) + 3.1, t * 0.85);
  float field = c1 * 0.68 + c2 * 0.32;

  // James Turrell-inspired slow vertical horizon glow
  float horizon = exp(-pow((vUv.y - (0.48 + 0.05 * uBreath)) * 2.1, 2.0));

  // Rich biophilic twilight palette (deep pine-teal -> luminous sea-glass -> warm dusk)
  vec3 deepBase   = vec3(0.022, 0.048, 0.052);
  vec3 midTeal    = vec3(0.065, 0.175, 0.165);
  vec3 softSage   = vec3(0.24,  0.46,  0.40);
  vec3 warmHaze   = vec3(0.42,  0.30,  0.18);

  // Night mode shifts the entire installation into a warm 2400K amber sanctuary
  vec3 cBase = mix(deepBase, vec3(0.042, 0.024, 0.014), uNightWarmth);
  vec3 cMid  = mix(midTeal,  vec3(0.18,  0.095, 0.045), uNightWarmth);
  vec3 cHigh = mix(softSage, vec3(0.56,  0.32,  0.14),  uNightWarmth);

  vec3 col = mix(cBase, cMid, smoothstep(0.12, 0.72, field + horizon * 0.28));
  col = mix(col, cHigh, smoothstep(0.55, 1.05, field) * (0.42 + 0.22 * uBreath));
  col += warmHaze * horizon * (0.14 + 0.08 * uBreath) * (0.35 + 0.65 * uNightWarmth);

  // Subtle filmic grain (breaks 8-bit gradient banding cleanly)
  float grain = (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) * 0.014;
  col += grain;

  // Soft gaze-centering vignette
  vec2 vc = vUv - 0.5;
  col *= clamp(1.0 - dot(vc, vc) * 0.55, 0.62, 1.0);

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

export function createCausticsScene(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;

  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(prog, 'uRes');
  const uTime = gl.getUniformLocation(prog, 'uTime');
  const uBreath = gl.getUniformLocation(prog, 'uBreath');
  const uNight = gl.getUniformLocation(prog, 'uNightWarmth');

  let raf = 0, running = false, startAt = performance.now();
  let night = 0, targetNight = 0;
  let breathGetter = () => 0.5;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);

    night += (targetNight - night) * 0.04;
    const t = reduced ? 0 : (now - startAt) * 0.001;
    gl.useProgram(prog);
    gl.bindVertexArray(vao);
    gl.uniform2f(uRes, w, h);
    gl.uniform1f(uTime, t);
    gl.uniform1f(uBreath, reduced ? 0.5 : breathGetter());
    gl.uniform1f(uNight, night);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  return {
    setNightWarmth(v) { targetNight = Math.max(0, Math.min(1, v)); },
    setBreathGetter(fn) { breathGetter = fn; },
    start() { if (!running) { running = true; raf = requestAnimationFrame(frame); } },
    stop() { running = false; cancelAnimationFrame(raf); },
  };
}
