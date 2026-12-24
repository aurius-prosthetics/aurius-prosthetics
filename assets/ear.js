/* Draws an Aurius ear with WebGL2, no libraries. The shapes are the real print files (see tools/build-ears.js).
   const ear = await Ear(canvas, ['assets/ear1.bin', ...]); ear.draw(state). With several files, `morph` flies each facet from one ear to the next. */
(() => {
const VS = `#version 300 es
layout(location=0) in vec3 pA; layout(location=1) in vec3 pB; layout(location=2) in vec3 pC;
layout(location=3) in vec3 nA; layout(location=4) in vec3 nB; layout(location=5) in vec3 nC; layout(location=6) in vec3 ao;
uniform mat4 uVP; uniform mat3 uR; uniform float uMorph, uK, uPoint, uScatter, uTime; uniform vec3 uMove; uniform float uFloor, uFlatten;
out vec3 vP, vN, vW, vB; out float vA, vF; flat out int vT; flat out float vH;
float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
void main(){
  float k = h1(float(gl_VertexID / 3) + .5), a = clamp(clamp(uMorph, 0., 1.) * 1.7 - k * .7, 0., 1.), b = clamp(clamp(uMorph - 1., 0., 1.) * 1.7 - k * .7, 0., 1.); a = a * a * (3. - 2. * a); b = b * b * (3. - 2. * b);
  vec3 p = mix(mix(pA, pB, a), pC, b) * uK + uMove; vN = mix(mix(nA, nB, a), nC, b) + 1e-4; vF = sin(3.14159 * a) + sin(3.14159 * b); p += normalize(vN) * vF * (.5 + 4. * k); vA = mix(mix(ao.x, ao.y, a), ao.z, b);
  vH = h1(float(gl_VertexID) + .5);
  if (uPoint > 0.) { float t = float(gl_VertexID); p += normalize(vec3(h1(t) - .5, h1(t + 7.) - .5, h1(t + 13.) - .5)) * uScatter * (3. + 26. * h1(t + 3.)); }
  if (uFlatten > 0.) p = vec3(p.xy + vec2(-.42, -.3) * (p.z - uFloor), uFloor + .05);
  vP = p; vW = uR * p; vT = gl_VertexID / 3; int c = gl_VertexID % 3; vB = vec3(c == 0, c == 1, c == 2);
  gl_Position = uVP * vec4(p, 1.); gl_PointSize = uPoint * (.75 + .5 * vH);
}`;
const FS = `#version 300 es
precision highp float;
in vec3 vP, vN, vW, vB; in float vA, vF; flat in int vT; flat in float vH; out vec4 o;
uniform mat3 uR; uniform vec3 uCam, uCol, uCol2, uInk, uGlow; uniform float uPoint, uFacet, uWire, uFlat, uClip, uLayers, uWipe, uScan, uReveal, uAlpha, uGloss, uFlatten, uY0, uY1;
float h1(float n){ return fract(sin(n * 78.233) * 43758.5453); }
vec3 pal(float t){ return .5 + .5 * cos(6.2832 * (t + vec3(0., .33, .67))); }
void main(){
  float yy = (vP.y - uY0) / (uY1 - uY0);
  if (uFlatten > 0.) { if (vP.z > uClip) discard; o = vec4(uCol, 1.) * uAlpha; return; }
  if (vP.z > uClip) discard;
  if (uPoint > 0.) {
    vec2 q = gl_PointCoord - .5; if (dot(q, q) > .25) discard;
    float f = dot(normalize(uR * vN), normalize(uCam - vW)), near = exp(-pow((yy - uScan) * 14., 2.));
    float lit = max(dot(normalize(uR * vN), normalize(vec3(-.5, .75, .7))), 0.) * smoothstep(0., .9, vA), a = uAlpha * smoothstep(-.05, .3, f) * (.1 + .9 * pow(1. - lit, 1.7)) * (yy > uScan ? .6 : 1.); vec3 c = mix(uInk, uGlow, near); a = max(a, near * uAlpha * step(0., f));
    o = vec4(c * a, a); return;
  }
  if (vF > .01 && min(vB.x, min(vB.y, vB.z)) < min(1., vF) * .2) discard; /* facets shrink while they fly */ float id = float(vT); if (h1(id + 3.) > uReveal) discard; if (yy > uScan + .02) discard;
  vec3 V = normalize(uCam - vW), g = normalize(cross(dFdx(vW), dFdy(vW))), n = normalize(uR * vN);
  if (!gl_FrontFacing) { // looking into a half-printed ear: paint the top layer where the eye meets it
    if (uClip > 900.) { n = -n; }
    else { vec3 cam = transpose(uR) * uCam, d = vP - cam, h = cam + d * ((uClip - cam.z) / d.z); float l = mod(floor(uClip / .6), 2.);
      float s = (l > .5 ? h.x + h.y : h.x - h.y) / 1.5, w = fwidth(s), k = smoothstep(.34 + w, .34 - w, abs(fract(s) - .5)); o = vec4(mix(uCol2 * .62, uCol2 * 1.04, k), 1.) * uAlpha; return; }
  }
  if (dot(g, V) < 0.) g = -g; if (dot(g, n) < .72) n = g; n = normalize(mix(n, g, max(uFlat, min(1., vF * 2.))));
  vec3 c = yy > uWipe ? uCol : uCol2; vec3 fc = mix(vec3(.93), pal(h1(id)), .34 + .3 * h1(id + 9.)) * (.84 + .2 * h1(id + 5.)); c = mix(c, fc, max(uFacet, min(1., vF * 2.)));
  if (uLayers > 0.) { float z = vP.z / .62, w = fwidth(z), s = fract(z) - .5; n = normalize(n + uR * vec3(0, 0, 1) * s * 1.1 * uLayers * smoothstep(.75, .25, w)); c *= 1. - uLayers * .16 * smoothstep(.75, .25, w) * smoothstep(.3, .5, abs(s)); }
  vec3 L1 = normalize(vec3(-.5, .75, .7)), L2 = normalize(vec3(.9, .1, .45)), L3 = normalize(vec3(.1, -.6, .5));
  float k = max(dot(n, L1), 0.) * .78 + max(dot(n, L2), 0.) * .26 + max(dot(n, L3), 0.) * .1 + .24, ao = mix(1., smoothstep(-.05, .92, vA), .72 * (1. - min(1., vF)));
  vec3 r = c * k * mix(c * .55 + .25, vec3(1.06), ao) * mix(.62, 1., ao);
  r += uGloss * (pow(max(dot(n, normalize(L1 + V)), 0.), 38.) * .32 + pow(1. - max(dot(n, V), 0.), 3.) * .16) * ao;
  if (uWire > 0.) { vec3 d = fwidth(vB), e = smoothstep(vec3(0), d * 1.15, vB); float m = 1. - min(min(e.x, e.y), e.z); r = mix(r, uInk, m * uWire); }
  if (uScan < 1.02) r = mix(r, uGlow, exp(-pow((yy - uScan) * 26., 2.)));
  if (uClip < 900.) r = mix(r, r * 1.12 + .03, smoothstep(.9, 0., uClip - vP.z));
  o = vec4(r, 1.) * uAlpha;
}`;
const GV = `#version 300 es
layout(location=0) in vec2 q; uniform mat4 uVP; uniform float uFloor; out vec2 g; void main(){ g = q * 110.; gl_Position = uVP * vec4(g, uFloor, 1.); }`;
const GF = `#version 300 es
precision highp float; in vec2 g; out vec4 o; uniform float uGrid, uBed; uniform vec3 uInk, uGlow;
float line(float v, float s){ float x = v / s, w = fwidth(x); return 1. - smoothstep(0., w * 1.2, abs(fract(x - .5) - .5)); }
float box(vec2 p, vec2 b, float r){ vec2 d = abs(p) - b + r; return length(max(d, 0.)) - r; }
void main(){
  float f = smoothstep(105., 30., length(g)), m = max(line(g.x, 10.), line(g.y, 10.)) * .17 + max(line(g.x, 50.), line(g.y, 50.)) * .16, ax = 1. - smoothstep(0., fwidth(g.x) * 1.6, abs(g.x));
  vec4 a = vec4(uInk, 1.) * m * f; a = mix(a, vec4(uGlow, 1.) * f, ax * f * .9); a *= uGrid;
  float d = box(g, vec2(46., 52.), 5.), w = fwidth(d), in1 = smoothstep(w, -w, d); float n = fract(sin(dot(floor(g * 3.), vec2(12.9, 78.2))) * 43758.5);
  vec3 c = vec3(.17, .175, .185) + n * .022 + .05 * max(line(g.x, 10.), line(g.y, 10.)); c += .16 * smoothstep(1.1, 0., abs(d + .8)); vec4 b = vec4(c, 1.) * in1 * uBed;
  o = b + a * (1. - b.a);
}`;
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const rot = (yaw, pitch, roll) => { // turn round the ear's long axis, tip towards the camera, then lean
  const [cy, sy, cx, sx, cz, sz] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  const Z = [cz, sz, 0, -sz, cz, 0, 0, 0, 1], X = [1, 0, 0, 0, cx, sx, 0, -sx, cx], Y = [cy, 0, -sy, 0, 1, 0, sy, 0, cy], m = (a, b) => { const o = Array(9).fill(0); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) o[c * 3 + r] += a[k * 3 + r] * b[c * 3 + k]; return o; };
  return m(X, m(Y, Z)); };
const normals = (P, I) => { const N = new Float32Array(P.length); for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], u = P[c] - P[a], v = P[c + 1] - P[a + 1], w = P[c + 2] - P[a + 2], n = [y * w - z * v, z * u - x * w, x * v - y * u]; for (const i of [a, b, c]) for (let k = 0; k < 3; k++) N[i + k] += n[k]; }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; for (let k = 0; k < 3; k++) N[i + k] /= l; } return N; };
const nozzle = () => { // a printer's hot end, spun from its outline: [radius, height]
  const o = [[.5, 0], [1.4, .9], [3.1, 3.2], [3.1, 4.2], [5.2, 4.4], [5.2, 9.5], [3.4, 9.8], [3.4, 13], [6.2, 13.3], [6.2, 34]], P = [], N = []; let split = 0;
  for (let i = 0; i < o.length - 1; i++) { if (i === 4) split = P.length / 3; const [r, h] = o[i], [s, k] = o[i + 1], l = Math.hypot(k - h, s - r), nr = (k - h) / l, nz = (r - s) / l; for (let j = 0; j < 28; j++) { const a = j / 28 * 6.28319, b = (j + 1) / 28 * 6.28319, v = (R, H, t) => { P.push(R * Math.cos(t), R * Math.sin(t), H); N.push(nr * Math.cos(t), nr * Math.sin(t), nz); }; v(r, h, a); v(r, h, b); v(s, k, b); v(r, h, a); v(s, k, b); v(s, k, a); } }
  return { P: new Float32Array(P), N: new Float32Array(N), split }; };
const get = u => fetch(u).then(r => { if (!r.ok) throw Error(u + ' ' + r.status); return r.arrayBuffer(); });

const read = b => { const H = new DataView(b), nv = H.getUint32(0, true), nt = H.getUint32(4, true), al = n => n + (4 - n % 4) % 4, o = 12 + al(nv * 6), P = new Int16Array(b, 12, nv * 3), I = new Uint16Array(b, o + al(nv), nt * 3), K = H.getFloat32(8, true), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < P.length; i++) { const v = P[i] * K, a = i % 3; if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v; } return { P, I, K, lo, hi, nv, A: new Uint8Array(b, o, nv), N: normals(P, I) }; };
/* the order a mesh's facets are handed out in: bands from top to bottom, then round the ear, so a facet lands near where it was */
const order = ({ P, I }, n) => { const t = I.length / 3, c = [], B = 90; for (let i = 0; i < t; i++) { const m = k => P[I[i * 3] * 3 + k] + P[I[i * 3 + 1] * 3 + k] + P[I[i * 3 + 2] * 3 + k]; c.push([i, m(1), Math.atan2(m(2), m(0))]); }
  c.sort((a, b) => a[1] - b[1]); c.forEach((x, i) => x[3] = Math.floor(i * B / t)); c.sort((a, b) => a[3] - b[3] || a[2] - b[2]); return Int32Array.from({ length: n }, (_, i) => c[Math.floor(i * t / n)][0]); };
/* a scan's dots: spread evenly over the surface */
const dots = ({ P, I, N, A }, n) => { const t = I.length / 3, sum = new Float64Array(t), v = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; let S = 0, seed = 9; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; for (let i = 0; i < t; i++) { const [a, b, c] = [0, 1, 2].map(k => v(I[i * 3 + k])), x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], u = c[0] - a[0], w = c[1] - a[1], q = c[2] - a[2]; sum[i] = S += Math.hypot(y * q - z * w, z * u - x * q, x * w - y * u); }
  const p = new Int16Array(n * 3), m = new Float32Array(n * 3), a = new Uint8Array(n); for (let i = 0; i < n; i++) { const g = rnd() * S; let l = 0, h = t - 1; while (l < h) { const d = l + h >> 1; sum[d] < g ? l = d + 1 : h = d; } let r = rnd(), s = rnd(); if (r + s > 1) { r = 1 - r; s = 1 - s; } for (let k = 0; k < 3; k++) { p[i * 3 + k] = P[I[l * 3] * 3 + k] * (1 - r - s) + P[I[l * 3 + 1] * 3 + k] * r + P[I[l * 3 + 2] * 3 + k] * s; m[i * 3 + k] = N[I[l * 3] * 3 + k]; } a[i] = A[I[l * 3]]; } return { p, m, a, n }; };

window.Ear = async (canvas, files) => {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!gl) throw Error('no WebGL2');
  const S = (await Promise.all(files.map(get))).map(read), tris = S[0].I.length / 3; while (S.length < 3) S.push(S[S.length - 1]);
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; } return { p, u }; };
  // where the nozzle runs: the ear's outline at each height, by angle
  const path = [], C = S[2], K = C.K, nv = C.nv, L = 40, A = 72; for (let l = 0; l < L; l++) { const z0 = C.lo[2] + (C.hi[2] - C.lo[2]) * (l + .5) / L, pts = []; for (let i = 0; i < nv; i++) if (Math.abs(C.P[i * 3 + 2] * K - z0) < 1) pts.push([C.P[i * 3] * K, C.P[i * 3 + 1] * K]); const cx = pts.reduce((s, p) => s + p[0], 0) / (pts.length || 1), cy = pts.reduce((s, p) => s + p[1], 0) / (pts.length || 1), r = new Float32Array(A); for (const [x, y] of pts) { const q = Math.floor((Math.atan2(y - cy, x - cx) / 6.28319 + 1) % 1 * A); r[q] = Math.max(r[q], Math.hypot(x - cx, y - cy)); } for (let k = 0; k < 3; k++) for (let q = 0; q < A; q++) if (!r[q]) r[q] = (r[(q + 1) % A] + r[(q + A - 1) % A]) / 2; path.push({ cx, cy, r }); }
  const nz = nozzle(), most = Math.max(...S.map(s => s.I.length / 3)), N = most * 3, D0 = dots(S[0], 60000); S.forEach(s => s.O = order(s, most));
  let M, G, vao, pvao, nvao, gvao;
  const build = () => {
    M = prog(VS, FS); G = prog(GV, GF);
    const attr = (loc, data, size, type, norm) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, type, !!norm, 0, 0); };
    gl.bindVertexArray(vao = gl.createVertexArray()); const ao = new Uint8Array(N * 3), dao = new Uint8Array(D0.n * 3).map((_, i) => D0.a[i / 3 | 0]);
    S.forEach((s, k) => { const p = new Int16Array(N * 3), m = new Int8Array(N * 3); for (let t = 0; t < N / 3; t++) for (let v = 0; v < 3; v++) { const i = s.I[s.O[t] * 3 + v], o = (t * 3 + v) * 3; for (let q = 0; q < 3; q++) { p[o + q] = s.P[i * 3 + q]; m[o + q] = Math.round(s.N[i * 3 + q] * 127); } ao[o + k] = s.A[i]; } attr(k, p, 3, gl.SHORT); attr(3 + k, m, 3, gl.BYTE, 1); }); attr(6, ao, 3, gl.UNSIGNED_BYTE, 1);
    gl.bindVertexArray(pvao = gl.createVertexArray()); for (const k of [0, 1, 2]) { attr(k, D0.p, 3, gl.SHORT); attr(3 + k, D0.m, 3, gl.FLOAT); } attr(6, dao, 3, gl.UNSIGNED_BYTE, 1);
    gl.bindVertexArray(nvao = gl.createVertexArray()); for (const k of [0, 1, 2]) { attr(k, nz.P, 3, gl.FLOAT); attr(3 + k, nz.N, 3, gl.FLOAT); } gl.vertexAttrib3f(6, 1, 1, 1);
    gl.bindVertexArray(gvao = gl.createVertexArray()); attr(0, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2, gl.FLOAT); gl.bindVertexArray(null);
  };
  build(); let last; canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { build(); if (last) draw(last); });
  const set = ({ u }, o) => { for (const k in o) { if (!u[k]) continue; const [l, t] = u[k], v = o[k]; t === gl.FLOAT_MAT4 ? gl.uniformMatrix4fv(l, false, v) : t === gl.FLOAT_MAT3 ? gl.uniformMatrix3fv(l, false, v) : t === gl.FLOAT_VEC3 ? gl.uniform3fv(l, v) : gl.uniform1f(l, v); } };
  const base = { yaw: 0, pitch: 0, roll: 0, size: 1, x: 0, y: 0, morph: 0, facet: 0, wire: 0, flat: 0, col: [.93, .93, .94], col2: null, wipe: -1, points: 0, scatter: 0, scan: 9, reveal: 2, clip: 1, layers: 0, gloss: .5, grid: 0, bed: 0, shadow: 0, nozzle: 0, time: 0, ink: [.07, .075, .085], glow: [.1, .74, .38], paper: [.957, .961, .965] };
  function draw(s) {
    last = s = { ...base, ...s }; const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr); if (!w || !h || gl.isContextLost()) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, w, h);
    const D = 260, half = 38 / s.size, asp = w / h, f = D / half, n = 40, fr = 620, a = Math.min(1, s.morph), b = Math.max(0, s.morph - 1), mixS = (k, i) => (S[0][k][i] * (1 - a) + S[1][k][i] * a) * (1 - b) + S[2][k][i] * b, z0 = mixS('lo', 2), z1 = mixS('hi', 2);
    const R = rot(s.yaw, s.pitch, s.roll), P = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, -s.x, -s.y, -(fr + n) / (fr - n), -1, 0, 0, -2 * fr * n / (fr - n), 0]), V = new Float32Array([R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0, 0, 0, -D, 1]), VP = mul(P, V);
    const clip = s.clip >= 1 ? 1e3 : z0 + (z1 - z0) * s.clip, com = { uVP: VP, uR: R, uCam: [0, 0, D], uMorph: s.morph, uK: K, uMove: [0, 0, 0], uFloor: z0, uFlatten: 0, uPoint: 0, uScatter: s.scatter, uTime: s.time, uInk: s.ink, uGlow: s.glow, uClip: clip, uScan: s.scan, uReveal: s.reveal, uWipe: s.wipe, uCol: s.col, uCol2: s.col2 || s.col, uFacet: s.facet, uWire: s.wire, uFlat: s.flat, uLayers: s.layers, uGloss: s.gloss, uAlpha: 1, uY0: mixS('lo', 1), uY1: mixS('hi', 1) };
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (s.grid > .004 || s.bed > .004) { gl.depthMask(false); gl.useProgram(G.p); set(G, { uVP: VP, uFloor: z0 - .06, uGrid: s.grid, uBed: s.bed, uInk: s.ink, uGlow: s.glow }); gl.bindVertexArray(gvao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); }
    gl.useProgram(M.p); gl.bindVertexArray(vao);
    if (s.shadow > .004 && s.clip > 0) { const k = s.shadow * .2, g = s.bed; set(M, { ...com, uFlatten: 1, uCol: s.paper.map((v, i) => v * (1 - k) * (1 - g) + [.09, .092, .1][i] * g) }); gl.drawArrays(gl.TRIANGLES, 0, N); gl.clear(gl.DEPTH_BUFFER_BIT); }
    if (s.clip > 0 && s.reveal > 0 && s.scan > -.1) { set(M, com); gl.drawArrays(gl.TRIANGLES, 0, N); }
    if (s.points > .004) { gl.bindVertexArray(pvao); set(M, { ...com, uPoint: Math.max(1.5, h / 560), uAlpha: s.points }); gl.depthMask(false); gl.drawArrays(gl.POINTS, 0, D0.n); gl.depthMask(true); }
    if (s.nozzle > .004) { const t = Math.max(0, Math.min(1, s.clip)), l = path[Math.min(L - 1, Math.floor(t * L))], q = s.time * .45 % 1 * A, i = Math.floor(q), e = q - i, rr = l.r[i] * (1 - e) + l.r[(i + 1) % A] * e, g = q / A * 6.28319, mv = [l.cx + Math.cos(g) * rr * .96, l.cy + Math.sin(g) * rr * .96, z0 + (z1 - z0) * t + .2 + (1 - s.nozzle) * 60];
      gl.bindVertexArray(nvao); const m = { ...com, uMorph: 0, uK: 1, uMove: mv, uClip: 1e3, uScan: 9, uReveal: 2, uFacet: 0, uWire: 0, uFlat: 0, uLayers: 0, uGloss: 1.6, uWipe: 99, uAlpha: Math.min(1, s.nozzle * 3) }; set(M, { ...m, uCol2: [.86, .66, .32] }); gl.drawArrays(gl.TRIANGLES, 0, nz.split); set(M, { ...m, uCol2: [.25, .26, .28] }); gl.drawArrays(gl.TRIANGLES, nz.split, nz.P.length / 3 - nz.split); }
  }
  return { draw, tris, size: [0, 1, 2].map(i => S[0].hi[i] - S[0].lo[i]) };
};
})();
