// ───────── 基础工具：随机数、插值、噪声、样条 ─────────
'use strict';
const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, min, max, sqrt, floor, ceil, atan2, hypot, round, exp } = Math;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
function RNG(seed) { let s = seed >>> 0 || 1; const f = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.r = (a, b) => a + (b - a) * f(); f.i = (a, b) => floor(f.r(a, b + 1)); f.pick = a => a[floor(f() * a.length)]; f.sgn = () => f() < .5 ? -1 : 1; return f; }
const R = RNG(1127);           // 全局随机源（靖康元年之后一年，取个好记的数）
const hash2 = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function noise2(x, y) { const xi = floor(x), yi = floor(y), a = x - xi, b = y - yi, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), u), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v); }
const fbm = (x, y) => noise2(x, y) * .55 + noise2(x * 2.1 + 7, y * 2.1) * .28 + noise2(x * 4.3, y * 4.3 + 3) * .17;
const hexRGB = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];

// 折线 → 等距重采样的平滑曲线，按弧长取点
const DROPPED = [], HOUSES = { n: 0, moved: 0, list: [] }, BLOCK = []; // 房屋清单与遮挡体
class Curve {
  constructor(pts, step = .5, smooth = true) {
    let p = pts.map(q => [q[0], q[1]]);
    if (smooth) { const o = [];
      for (let i = 0; i < p.length - 1; i++) { const a = p[max(0, i - 1)], b = p[i], c = p[i + 1], d = p[min(p.length - 1, i + 2)];
        const L = hypot(c[0] - b[0], c[1] - b[1]), n = max(2, ceil(L / 1.0));
        // 向心参数化，避免疏密不均时打结
        const t0 = 0, t1 = t0 + max(1e-3, sqrt(hypot(b[0] - a[0], b[1] - a[1]))), t2 = t1 + max(1e-3, sqrt(L)), t3 = t2 + max(1e-3, sqrt(hypot(d[0] - c[0], d[1] - c[1])));
        for (let k = 0; k < n; k++) { const t = lerp(t1, t2, k / n), r = [];
          for (let j = 0; j < 2; j++) {
            const A1 = i === 0 ? b[j] : (t1 - t) / (t1 - t0) * a[j] + (t - t0) / (t1 - t0) * b[j], A2 = (t2 - t) / (t2 - t1) * b[j] + (t - t1) / (t2 - t1) * c[j], A3 = i === p.length - 2 ? c[j] : (t3 - t) / (t3 - t2) * c[j] + (t - t2) / (t3 - t2) * d[j];
            const B1 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2, B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3;
            r.push((t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2); }
          o.push(r); } }
      o.push(p[p.length - 1]); p = o; }
    const S = [0]; for (let i = 1; i < p.length; i++) S.push(S[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    this.len = S[S.length - 1]; this.n = max(2, ceil(this.len / step)); this.step = this.len / this.n;
    this.X = new Float32Array(this.n + 1); this.Z = new Float32Array(this.n + 1);
    for (let i = 0, j = 0; i <= this.n; i++) { const s = i * this.step; while (j < S.length - 2 && S[j + 1] < s) j++; const t = clamp((s - S[j]) / (S[j + 1] - S[j] || 1), 0, 1);
      this.X[i] = lerp(p[j][0], p[j + 1][0], t); this.Z[i] = lerp(p[j][1], p[j + 1][1], t); }
  }
  at(s, o = [0, 0]) { const f = clamp(s / this.step, 0, this.n - 1e-6), i = floor(f), t = f - i; o[0] = lerp(this.X[i], this.X[i + 1], t); o[1] = lerp(this.Z[i], this.Z[i + 1], t);
    if (s < 0) { const e = this.dir(0); o[0] += e[0] * s; o[1] += e[1] * s; } else if (s > this.len) { const e = this.dir(this.len); o[0] += e[0] * (s - this.len); o[1] += e[1] * (s - this.len); } return o; }
  dir(s) { const f = clamp(s / this.step, 0, this.n - .001), i = floor(f), dx = this.X[i + 1] - this.X[i], dz = this.Z[i + 1] - this.Z[i], l = hypot(dx, dz) || 1; return [dx / l, dz / l]; }
  near(x, z, s0 = -1, win = 1e9) { let b = 1e18, bi = 0; const a = s0 < 0 ? 0 : max(0, floor((s0 - win) / this.step)), e = s0 < 0 ? this.n : min(this.n, ceil((s0 + win) / this.step));
    for (let i = a; i <= e; i++) { const dx = this.X[i] - x, dz = this.Z[i] - z, d = dx * dx + dz * dz; if (d < b) { b = d; bi = i; } } return [bi * this.step, sqrt(b)]; }
  offset(d) { const P = []; const k = max(1, round(1 / this.step)); for (let i = 0; i <= this.n; i += k) { const e = this.dir(max(.01, i * this.step - .4)), g = this.dir(min(this.len - .01, i * this.step + .4)); let nx = -(e[1] + g[1]), nz = e[0] + g[0]; const l = hypot(nx, nz) || 1; P.push([this.X[i] + nx / l * d, this.Z[i] + nz / l * d]); }
    return new Curve(P, this.step, false); }
}
