// Turns models/Ear1-3.3mf into the small files the website draws (assets/ear1.bin to ear3.bin).
// Run after changing a model: node tools/build-ears.js
// Each file: "u32 vertices, u32 triangles, f32 mm per unit", then positions (i16 x3), shade (u8), indices (u16 x3)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), root = path.join(__dirname, '..');
const load = i => {
  const f = path.join(root, `models/Ear${i}.3mf`), zip = n => execFileSync('unzip', ['-p', f, n], { maxBuffer: 1e8 }).toString();
  const s = zip('3D/Objects/object_1.model'), k = +zip('3D/3dmodel.model').match(/<item [^>]*transform="([\d.]+)/)[1];
  const P = [...s.matchAll(/<vertex x="([^"]+)" y="([^"]+)" z="([^"]+)"/g)].map(m => [m[1] * k, m[2] * k, m[3] * k]);
  const T = [...s.matchAll(/<triangle v1="(\d+)" v2="(\d+)" v3="(\d+)"/g)].map(m => [+m[1], +m[2], +m[3]]);
  const lo = [0, 1, 2].map(a => Math.min(...P.map(p => p[a]))), hi = [0, 1, 2].map(a => Math.max(...P.map(p => p[a])));
  P.forEach(p => { for (let a = 0; a < 3; a++) p[a] -= (lo[a] + hi[a]) / 2; });
  return { P, T, size: hi.map((h, a) => h - lo[a]) };
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const normals = (P, T) => { const N = P.map(() => [0, 0, 0]); for (const [a, b, c] of T) { const n = cross(sub(P[b], P[a]), sub(P[c], P[a])); for (const i of [a, b, c]) for (let k = 0; k < 3; k++) N[i][k] += n[k]; } return N.map(unit); };
// how open to the sky each vertex is: seen from 80 directions, is anything in front of it?
function shade(P, T) {
  const N = normals(P, T), S = 220, hit = new Float32Array(P.length), all = new Float32Array(P.length), R = Math.max(...P.map(p => Math.hypot(...p)));
  for (let d = 0; d < 80; d++) {
    const y = 1 - 2 * (d + .5) / 80, r = Math.sqrt(1 - y * y), D = [Math.cos(d * 2.39996) * r, y, Math.sin(d * 2.39996) * r], U = unit(cross(D, Math.abs(D[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), V = cross(D, U);
    const Q = P.map(p => [(dot(p, U) / R + 1) * S / 2, (dot(p, V) / R + 1) * S / 2, dot(p, D)]), Z = new Float32Array(S * S).fill(-1e9);
    for (const [i, j, k] of T) { const a = Q[i], b = Q[j], c = Q[k], A = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (!A) continue;
      for (let py = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); py <= Math.min(S - 1, Math.max(a[1], b[1], c[1])); py++) for (let px = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); px <= Math.min(S - 1, Math.max(a[0], b[0], c[0])); px++) {
        const x = px + .5, yy = py + .5, w1 = ((x - a[0]) * (c[1] - a[1]) - (yy - a[1]) * (c[0] - a[0])) / A, w2 = ((b[0] - a[0]) * (yy - a[1]) - (b[1] - a[1]) * (x - a[0])) / A; if (w1 < 0 || w2 < 0 || w1 + w2 > 1) continue;
        const z = a[2] + w1 * (b[2] - a[2]) + w2 * (c[2] - a[2]), q = py * S + px; if (z > Z[q]) Z[q] = z; } }
    P.forEach((p, i) => { const w = dot(N[i], D); if (w <= 0) return; all[i] += w; const q = Q[i]; if (q[2] > Z[Math.min(S - 1, q[1] | 0) * S + Math.min(S - 1, q[0] | 0)] - R * .035) hit[i] += w; });
  }
  let o = [...hit].map((h, i) => all[i] ? h / all[i] : 1); const nb = P.map(() => []); for (const [a, b, c] of T) { nb[a].push(b, c); nb[b].push(a, c); nb[c].push(a, b); }
  for (let k = 0; k < 2; k++) o = o.map((v, i) => nb[i].length ? .5 * v + .5 * nb[i].reduce((s, j) => s + o[j], 0) / nb[i].length : v);
  return o;
}
const E = [1, 2, 3].map(load), out = path.join(root, 'assets'), K = 32000 / 40; // 40 mm either side of the centre fits every ear
const pos = P => Buffer.from(Int16Array.from(P.flat().map(v => Math.round(v * K))).buffer), byte = o => Buffer.from(Uint8Array.from(o.map(v => Math.round(255 * v))));
const pad = b => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4)]);
E.forEach((e, i) => { const h = Buffer.alloc(12); h.writeUInt32LE(e.P.length, 0); h.writeUInt32LE(e.T.length, 4); h.writeFloatLE(1 / K, 8);
  fs.writeFileSync(path.join(out, `ear${i + 1}.bin`), Buffer.concat([h, pad(pos(e.P)), pad(byte(shade(e.P, e.T))), Buffer.from(Uint16Array.from(e.T.flat()).buffer)])); console.log(`Ear ${i + 1}: ${e.T.length} triangles, ${e.size.map(v => v.toFixed(1)).join(' x ')} mm`); });
