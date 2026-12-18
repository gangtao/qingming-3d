/* 00-core.js — 基础零件：数学、随机数、颜色、几何构建器（Geo）
 * 约定：Y 向上；模型本地 +Z 为“正面/前进方向”；世界 +Z 朝向观众（画面下方），-Z 为画面上方。 */
(function () {
'use strict';
var QM = window.QM = window.QM || {};
var PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt, abs = Math.abs, floor = Math.floor;
QM.PI = PI; QM.TAU = TAU;
QM.clamp = function (x, a, b) { return x < a ? a : x > b ? b : x; };
QM.lerp = function (a, b, t) { return a + (b - a) * t; };
QM.smooth = function (a, b, x) { var t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
QM.wrapPi = function (a) { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };

/* ---------- 可复现随机数 ---------- */
function RNG(seed) { this.s = (seed >>> 0) || 1; }
RNG.prototype = {
  next: function () { var t = this.s = (this.s + 0x6D2B79F5) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; },
  r: function (a, b) { return a + (b - a) * this.next(); },
  i: function (a, b) { return a + floor(this.next() * (b - a + 1)); },
  pick: function (arr) { return arr[floor(this.next() * arr.length)]; },
  chance: function (p) { return this.next() < p; },
  sign: function () { return this.next() < 0.5 ? -1 : 1; },
  g: function () { return (this.next() + this.next() + this.next() + this.next() - 2) * 0.866; },
  fork: function (k) { return new RNG((this.s ^ Math.imul((k | 0) + 0x9E3779B9, 0x85EBCA6B)) >>> 0); }
};
QM.RNG = RNG;
QM.hash2 = function (x, y) { var h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
QM.vnoise = function (x, y) {
  var xi = floor(x), yi = floor(y), fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  var a = QM.hash2(xi, yi), b = QM.hash2(xi + 1, yi), c = QM.hash2(xi, yi + 1), d = QM.hash2(xi + 1, yi + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
};
QM.fbm = function (x, y, oct) { var s = 0, a = 0.5, f = 1; for (var i = 0; i < (oct || 4); i++) { s += a * QM.vnoise(x * f, y * f); a *= 0.5; f *= 2.03; } return s; };

/* ---------- 颜色 ---------- */
QM.rgb = function (hex) { if (typeof hex !== 'number') return hex; return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255]; };
QM.hex = function (c) { return (Math.round(QM.clamp(c[0], 0, 1) * 255) << 16) | (Math.round(QM.clamp(c[1], 0, 1) * 255) << 8) | Math.round(QM.clamp(c[2], 0, 1) * 255); };
QM.mix = function (a, b, t) { if (typeof a === 'number') a = QM.rgb(a); if (typeof b === 'number') b = QM.rgb(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
QM.mul = function (a, k) { if (typeof a === 'number') a = QM.rgb(a); return [a[0] * k, a[1] * k, a[2] * k]; };
/* 明度、冷暖轻微抖动，保持在绢本褐色调里 */
QM.jit = function (c, rng, amt, warm) {
  if (typeof c === 'number') c = QM.rgb(c);
  var k = 1 + (rng.next() - 0.5) * 2 * (amt === undefined ? 0.08 : amt), w = (rng.next() - 0.5) * 2 * (warm === undefined ? 0.03 : warm);
  return [QM.clamp(c[0] * k + w, 0, 1), QM.clamp(c[1] * k, 0, 1), QM.clamp(c[2] * k - w, 0, 1)];
};
/* 打包成 24 位整数（给实例着色用） */
QM.pack = function (c) { if (typeof c === 'number') return c; return (Math.round(QM.clamp(c[0], 0, 1) * 255) * 65536) + (Math.round(QM.clamp(c[1], 0, 1) * 255) * 256) + Math.round(QM.clamp(c[2], 0, 1) * 255); };

/* ---------- 几何构建器 ----------
 * 一个 Geo 累积顶点（位置/法线/颜色/uv/附加四元组/分组）和两套索引（0 主体，1 近看细节）以及线段。
 * 静态网格：X = (贴图层, 风摆权重, 风摆相位, 0)；骨架网格：X = (骨A, 骨B, B权重, 着色槽)，G = 变体分组。 */
function Geo(cap) {
  cap = cap || 1024;
  this.cap = cap; this.n = 0;
  this.P = new Float32Array(cap * 3); this.N = new Float32Array(cap * 3); this.C = new Float32Array(cap * 3);
  this.U = new Float32Array(cap * 2); this.X = new Float32Array(cap * 4); this.G = new Float32Array(cap);
  this.I = [new Uint32Array(cap * 2), new Uint32Array(64)]; this.ni = [0, 0]; this.di = 0;
  this.lcap = 64; this.ln = 0; this.LP = new Float32Array(64 * 3); this.LC = new Float32Array(64 * 3); this.LW = new Float32Array(64 * 3);
  this.m = new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]); this.st = []; this.flip = false;
  this.cr = 1; this.cg = 1; this.cb = 1;
  this.x0 = 0; this.x1 = 0; this.x2 = 0; this.x3 = 0; this.g0 = 0;
  this.su = 1; this.sv = 1; this.swap = false; this.ds = false;
}
var G = Geo.prototype;
G._grow = function (need) {
  var cap = this.cap; while (cap < need) cap *= 2;
  function g(a, k) { var b = new Float32Array(cap * k); b.set(a); return b; }
  this.P = g(this.P, 3); this.N = g(this.N, 3); this.C = g(this.C, 3); this.U = g(this.U, 2); this.X = g(this.X, 4); this.G = g(this.G, 1); this.cap = cap;
};
G._growI = function (k, need) { var a = this.I[k], cap = a.length; while (cap < need) cap *= 2; var b = new Uint32Array(cap); b.set(a); this.I[k] = b; };
/* --- 变换栈（列向量：X轴 m0..2，Y轴 m3..5，Z轴 m6..8，平移 m9..11） --- */
G.push = function () { this.st.push(new Float64Array(this.m)); return this; };
G.pop = function () { this.m = this.st.pop(); this._det(); return this; };
G.reset = function () { this.m = new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]); this.st.length = 0; this.flip = false; return this; };
G._det = function () { var m = this.m; this.flip = (m[0] * (m[4] * m[8] - m[5] * m[7]) - m[3] * (m[1] * m[8] - m[2] * m[7]) + m[6] * (m[1] * m[5] - m[2] * m[4])) < 0; };
G.tr = function (x, y, z) { var m = this.m; m[9] += m[0] * x + m[3] * y + m[6] * z; m[10] += m[1] * x + m[4] * y + m[7] * z; m[11] += m[2] * x + m[5] * y + m[8] * z; return this; };
G.ry = function (a) { var m = this.m, c = cos(a), s = sin(a), i, x, z; for (i = 0; i < 3; i++) { x = m[i]; z = m[6 + i]; m[i] = x * c - z * s; m[6 + i] = x * s + z * c; } return this; };
G.rx = function (a) { var m = this.m, c = cos(a), s = sin(a), i, y, z; for (i = 0; i < 3; i++) { y = m[3 + i]; z = m[6 + i]; m[3 + i] = y * c + z * s; m[6 + i] = -y * s + z * c; } return this; };
G.rz = function (a) { var m = this.m, c = cos(a), s = sin(a), i, x, y; for (i = 0; i < 3; i++) { x = m[i]; y = m[3 + i]; m[i] = x * c + y * s; m[3 + i] = -x * s + y * c; } return this; };
G.sc = function (x, y, z) { var m = this.m, i; if (y === undefined) { y = x; z = x; } for (i = 0; i < 3; i++) { m[i] *= x; m[3 + i] *= y; m[6 + i] *= z; } this._det(); return this; };
/* 把本地点变到当前坐标系（给布景代码算位置用） */
G.pt = function (x, y, z) { var m = this.m; return [m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]]; };
/* --- 状态 --- */
G.c = function (r, g, b) { if (g === undefined) { if (typeof r === 'number') { this.cr = ((r >> 16) & 255) / 255; this.cg = ((r >> 8) & 255) / 255; this.cb = (r & 255) / 255; } else { this.cr = r[0]; this.cg = r[1]; this.cb = r[2]; } } else { this.cr = r; this.cg = g; this.cb = b; } return this; };
G.t = function (layer, su, sv, swap) { this.x0 = layer || 0; this.su = su || 1; this.sv = sv || su || 1; this.swap = !!swap; return this; };
G.w = function (weight, phase) { this.x1 = weight || 0; this.x2 = phase || 0; return this; };
G.b = function (a, b, w) { this.x0 = a; this.x1 = (b === undefined ? a : b); this.x2 = w || 0; return this; };
G.sl = function (n) { this.x3 = n; return this; };
G.gr = function (n) { this.g0 = n; return this; };
G.det = function (f) { this.di = f ? 1 : 0; return this; };
G.dbl = function (f) { this.ds = !!f; return this; };
/* --- 顶点与三角形 --- */
G.v = function (x, y, z, nx, ny, nz, u, v) {
  if (this.n >= this.cap) this._grow(this.n + 1);
  var m = this.m, i = this.n, k = i * 3, P = this.P, N = this.N, C = this.C;
  P[k] = m[0] * x + m[3] * y + m[6] * z + m[9]; P[k + 1] = m[1] * x + m[4] * y + m[7] * z + m[10]; P[k + 2] = m[2] * x + m[5] * y + m[8] * z + m[11];
  var a = m[0] * nx + m[3] * ny + m[6] * nz, b = m[1] * nx + m[4] * ny + m[7] * nz, c = m[2] * nx + m[5] * ny + m[8] * nz, l = sqrt(a * a + b * b + c * c) || 1;
  N[k] = a / l; N[k + 1] = b / l; N[k + 2] = c / l;
  C[k] = this.cr; C[k + 1] = this.cg; C[k + 2] = this.cb;
  if (this.swap) { this.U[i * 2] = v * this.su; this.U[i * 2 + 1] = u * this.sv; } else { this.U[i * 2] = u * this.su; this.U[i * 2 + 1] = v * this.sv; }
  k = i * 4; this.X[k] = this.x0; this.X[k + 1] = this.x1; this.X[k + 2] = this.x2; this.X[k + 3] = this.x3; this.G[i] = this.g0;
  this.n = i + 1; return i;
};
G.f = function (a, b, c) {
  var k = this.di, n = this.ni[k]; if (n + 3 > this.I[k].length) this._growI(k, n + 3);
  var I = this.I[k]; if (this.flip) { I[n] = a; I[n + 1] = c; I[n + 2] = b; } else { I[n] = a; I[n + 1] = b; I[n + 2] = c; } this.ni[k] = n + 3;
};
/* 平面四边形（a,b,c,d 逆时针），法线自动计算；uv 可按主轴从本地坐标投影 */
G.quad = function (ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, u0, v0, u1, v1) {
  var ux = bx - ax, uy = by - ay, uz = bz - az, vx = dx - ax, vy = dy - ay, vz = dz - az;
  var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = sqrt(nx * nx + ny * ny + nz * nz);
  if (l < 1e-12) { vx = cx - ax; vy = cy - ay; vz = cz - az; nx = uy * vz - uz * vy; ny = uz * vx - ux * vz; nz = ux * vy - uy * vx; l = sqrt(nx * nx + ny * ny + nz * nz) || 1; }
  nx /= l; ny /= l; nz /= l;
  var i0, i1, i2, i3;
  if (u0 !== undefined) {
    i0 = this.v(ax, ay, az, nx, ny, nz, u0, v0); i1 = this.v(bx, by, bz, nx, ny, nz, u1, v0); i2 = this.v(cx, cy, cz, nx, ny, nz, u1, v1); i3 = this.v(dx, dy, dz, nx, ny, nz, u0, v1);
  } else {
    var X = abs(nx), Y = abs(ny), Z = abs(nz);
    if (X >= Y && X >= Z) { i0 = this.v(ax, ay, az, nx, ny, nz, az, ay); i1 = this.v(bx, by, bz, nx, ny, nz, bz, by); i2 = this.v(cx, cy, cz, nx, ny, nz, cz, cy); i3 = this.v(dx, dy, dz, nx, ny, nz, dz, dy); }
    else if (Y >= Z) { i0 = this.v(ax, ay, az, nx, ny, nz, ax, az); i1 = this.v(bx, by, bz, nx, ny, nz, bx, bz); i2 = this.v(cx, cy, cz, nx, ny, nz, cx, cz); i3 = this.v(dx, dy, dz, nx, ny, nz, dx, dz); }
    else { i0 = this.v(ax, ay, az, nx, ny, nz, ax, ay); i1 = this.v(bx, by, bz, nx, ny, nz, bx, by); i2 = this.v(cx, cy, cz, nx, ny, nz, cx, cy); i3 = this.v(dx, dy, dz, nx, ny, nz, dx, dy); }
  }
  this.f(i0, i1, i2); this.f(i0, i2, i3);
  if (this.ds) {
    var p = this.n; this.ds = false;
    var j0 = this.v(ax, ay, az, -nx, -ny, -nz, 0, 0), j1 = this.v(bx, by, bz, -nx, -ny, -nz, 0, 0), j2 = this.v(cx, cy, cz, -nx, -ny, -nz, 0, 0), j3 = this.v(dx, dy, dz, -nx, -ny, -nz, 0, 0);
    this.U[j0 * 2] = this.U[i0 * 2]; this.U[j0 * 2 + 1] = this.U[i0 * 2 + 1]; this.U[j1 * 2] = this.U[i1 * 2]; this.U[j1 * 2 + 1] = this.U[i1 * 2 + 1];
    this.U[j2 * 2] = this.U[i2 * 2]; this.U[j2 * 2 + 1] = this.U[i2 * 2 + 1]; this.U[j3 * 2] = this.U[i3 * 2]; this.U[j3 * 2 + 1] = this.U[i3 * 2 + 1];
    this.f(j0, j2, j1); this.f(j0, j3, j2); this.ds = true; void p;
  }
  return this;
};
G.tri = function (ax, ay, az, bx, by, bz, cx, cy, cz) {
  var ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
  var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
  var X = abs(nx), Y = abs(ny), Z = abs(nz), i0, i1, i2;
  if (X >= Y && X >= Z) { i0 = this.v(ax, ay, az, nx, ny, nz, az, ay); i1 = this.v(bx, by, bz, nx, ny, nz, bz, by); i2 = this.v(cx, cy, cz, nx, ny, nz, cz, cy); }
  else if (Y >= Z) { i0 = this.v(ax, ay, az, nx, ny, nz, ax, az); i1 = this.v(bx, by, bz, nx, ny, nz, bx, bz); i2 = this.v(cx, cy, cz, nx, ny, nz, cx, cz); }
  else { i0 = this.v(ax, ay, az, nx, ny, nz, ax, ay); i1 = this.v(bx, by, bz, nx, ny, nz, bx, by); i2 = this.v(cx, cy, cz, nx, ny, nz, cx, cy); }
  this.f(i0, i1, i2);
  if (this.ds) { var j0 = this.v(ax, ay, az, -nx, -ny, -nz, 0, 0), j1 = this.v(bx, by, bz, -nx, -ny, -nz, 0, 0), j2 = this.v(cx, cy, cz, -nx, -ny, -nz, 0, 0); this.f(j0, j2, j1); }
  return this;
};
/* 轴对齐盒（本地坐标的最小/最大角）。faces 位掩码：1 +X，2 -X，4 +Y，8 -Y，16 +Z，32 -Z */
G.box = function (x0, y0, z0, x1, y1, z1, faces) {
  var f = faces === undefined ? 63 : faces, t;
  if (x0 > x1) { t = x0; x0 = x1; x1 = t; } if (y0 > y1) { t = y0; y0 = y1; y1 = t; } if (z0 > z1) { t = z0; z0 = z1; z1 = t; }
  var ds = this.ds; this.ds = false;
  if (f & 1) this.quad(x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1);
  if (f & 2) this.quad(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0);
  if (f & 4) this.quad(x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0);
  if (f & 8) this.quad(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1);
  if (f & 16) this.quad(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1);
  if (f & 32) this.quad(x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0);
  this.ds = ds; return this;
};
/* 中心在 (cx, cy, cz) 的盒 */
G.cbox = function (cx, cy, cz, w, h, d, faces) { return this.box(cx - w / 2, cy - h / 2, cz - d / 2, cx + w / 2, cy + h / 2, cz + d / 2, faces); };
/* 从 A 到 B 的方木（截面 w×h），caps: 1 A端 2 B端 */
function frame(ax, ay, az, bx, by, bz, out) {
  var dx = bx - ax, dy = by - ay, dz = bz - az, l = sqrt(dx * dx + dy * dy + dz * dz) || 1e-9; dx /= l; dy /= l; dz /= l;
  var ux = 0, uy = 1, uz = 0; if (abs(dy) > 0.985) { ux = 1; uy = 0; }
  var sx = uy * dz - uz * dy, sy = uz * dx - ux * dz, sz = ux * dy - uy * dx, sl = sqrt(sx * sx + sy * sy + sz * sz); sx /= sl; sy /= sl; sz /= sl;
  out[0] = dx; out[1] = dy; out[2] = dz; out[3] = sx; out[4] = sy; out[5] = sz;
  out[6] = dy * sz - dz * sy; out[7] = dz * sx - dx * sz; out[8] = dx * sy - dy * sx; out[9] = l;
}
var FR = new Float64Array(10);
G.beam = function (ax, ay, az, bx, by, bz, w, h, caps) {
  frame(ax, ay, az, bx, by, bz, FR); if (h === undefined) h = w; if (caps === undefined) caps = 3;
  var sx = FR[3] * w / 2, sy = FR[4] * w / 2, sz = FR[5] * w / 2, ux = FR[6] * h / 2, uy = FR[7] * h / 2, uz = FR[8] * h / 2, L = FR[9];
  var ds = this.ds; this.ds = false;
  // 四个侧面：+up, +side, -up, -side（side × up = dir）
  this.quad(ax + sx + ux, ay + sy + uy, az + sz + uz, ax - sx + ux, ay - sy + uy, az - sz + uz, bx - sx + ux, by - sy + uy, bz - sz + uz, bx + sx + ux, by + sy + uy, bz + sz + uz, 0, 0, w, L);
  this.quad(ax + sx - ux, ay + sy - uy, az + sz - uz, ax + sx + ux, ay + sy + uy, az + sz + uz, bx + sx + ux, by + sy + uy, bz + sz + uz, bx + sx - ux, by + sy - uy, bz + sz - uz, 0, 0, h, L);
  this.quad(ax - sx - ux, ay - sy - uy, az - sz - uz, ax + sx - ux, ay + sy - uy, az + sz - uz, bx + sx - ux, by + sy - uy, bz + sz - uz, bx - sx - ux, by - sy - uy, bz - sz - uz, 0, 0, w, L);
  this.quad(ax - sx + ux, ay - sy + uy, az - sz + uz, ax - sx - ux, ay - sy - uy, az - sz - uz, bx - sx - ux, by - sy - uy, bz - sz - uz, bx - sx + ux, by - sy + uy, bz - sz + uz, 0, 0, h, L);
  if (caps & 1) this.quad(ax - sx - ux, ay - sy - uy, az - sz - uz, ax - sx + ux, ay - sy + uy, az - sz + uz, ax + sx + ux, ay + sy + uy, az + sz + uz, ax + sx - ux, ay + sy - uy, az + sz - uz, 0, 0, w, h);
  if (caps & 2) this.quad(bx - sx - ux, by - sy - uy, bz - sz - uz, bx + sx - ux, by + sy - uy, bz + sz - uz, bx + sx + ux, by + sy + uy, bz + sz + uz, bx - sx + ux, by - sy + uy, bz - sz + uz, 0, 0, w, h);
  this.ds = ds; return this;
};
/* 圆柱/圆台：A(半径 ra) 到 B(半径 rb)，seg 边，caps: 1 A端 2 B端 */
G.cyl = function (ax, ay, az, bx, by, bz, ra, rb, seg, caps) {
  frame(ax, ay, az, bx, by, bz, FR); seg = seg || 6; if (rb === undefined) rb = ra;
  var dx = FR[0], dy = FR[1], dz = FR[2], sx = FR[3], sy = FR[4], sz = FR[5], ux = FR[6], uy = FR[7], uz = FR[8], L = FR[9], i, a, c, s, nx, ny, nz;
  var base = this.n, sl = (ra - rb) / L, cu = TAU * Math.max(ra, rb);
  for (i = 0; i <= seg; i++) {
    a = i / seg * TAU; c = cos(a); s = sin(a); nx = sx * c + ux * s; ny = sy * c + uy * s; nz = sz * c + uz * s;
    this.v(ax + nx * ra, ay + ny * ra, az + nz * ra, nx + dx * sl, ny + dy * sl, nz + dz * sl, i / seg * cu, 0);
    this.v(bx + nx * rb, by + ny * rb, bz + nz * rb, nx + dx * sl, ny + dy * sl, nz + dz * sl, i / seg * cu, L);
  }
  for (i = 0; i < seg; i++) { var p = base + i * 2; this.f(p, p + 2, p + 3); this.f(p, p + 3, p + 1); }
  if (caps) {
    var k, cx, cy, cz, r, sg, ci;
    for (k = 1; k <= 2; k++) if (caps & k) {
      if (k === 1) { cx = ax; cy = ay; cz = az; r = ra; sg = -1; } else { cx = bx; cy = by; cz = bz; r = rb; sg = 1; }
      if (r < 1e-6) continue;
      ci = this.v(cx, cy, cz, dx * sg, dy * sg, dz * sg, 0, 0); var b2 = this.n;
      for (i = 0; i < seg; i++) { a = i / seg * TAU; c = cos(a); s = sin(a); this.v(cx + (sx * c + ux * s) * r, cy + (sy * c + uy * s) * r, cz + (sz * c + uz * s) * r, dx * sg, dy * sg, dz * sg, c * r, s * r); }
      for (i = 0; i < seg; i++) { if (sg > 0) this.f(ci, b2 + i, b2 + (i + 1) % seg); else this.f(ci, b2 + (i + 1) % seg, b2 + i); }
    }
  }
  return this;
};
/* 沿折线的管（树干、枝、缆）。pts: [[x,y,z],...]，radii: 数或数组；caps: 1 起点 2 终点 */
G.tube = function (pts, radii, seg, caps) {
  var n = pts.length, i, j; seg = seg || 6; if (n < 2) return this;
  var tx, ty, tz, l, px = 0, py = 0, pz = 0, sx, sy, sz, ux, uy, uz, base = this.n, acc = 0;
  for (i = 0; i < n; i++) {
    var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], p = pts[i], r = typeof radii === 'number' ? radii : radii[i];
    tx = b[0] - a[0]; ty = b[1] - a[1]; tz = b[2] - a[2]; l = sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= l; ty /= l; tz /= l;
    if (i === 0) { frame(0, 0, 0, tx, ty, tz, FR); sx = FR[3]; sy = FR[4]; sz = FR[5]; }
    else { // 平行输运：把上一个 side 投影到新切向的法平面
      var d = sx * tx + sy * ty + sz * tz; sx -= tx * d; sy -= ty * d; sz -= tz * d; l = sqrt(sx * sx + sy * sy + sz * sz) || 1; sx /= l; sy /= l; sz /= l;
      acc += sqrt((p[0] - px) * (p[0] - px) + (p[1] - py) * (p[1] - py) + (p[2] - pz) * (p[2] - pz));
    }
    ux = ty * sz - tz * sy; uy = tz * sx - tx * sz; uz = tx * sy - ty * sx; px = p[0]; py = p[1]; pz = p[2];
    for (j = 0; j <= seg; j++) { var an = j / seg * TAU, c = cos(an), s = sin(an), nx = sx * c + ux * s, ny = sy * c + uy * s, nz = sz * c + uz * s; this.v(px + nx * r, py + ny * r, pz + nz * r, nx, ny, nz, j / seg * TAU * r, acc); }
  }
  for (i = 0; i < n - 1; i++) for (j = 0; j < seg; j++) { var q = base + i * (seg + 1) + j; this.f(q, q + 1, q + seg + 2); this.f(q, q + seg + 2, q + seg + 1); }
  if (caps) {
    for (var k = 1; k <= 2; k++) if (caps & k) {
      var e = k === 1 ? 0 : n - 1, o = k === 1 ? 1 : n - 2, pe = pts[e], po = pts[o], ex = pe[0] - po[0], ey = pe[1] - po[1], ez = pe[2] - po[2], el = sqrt(ex * ex + ey * ey + ez * ez) || 1;
      var ci = this.v(pe[0], pe[1], pe[2], ex / el, ey / el, ez / el, 0, 0), rb = base + e * (seg + 1);
      for (j = 0; j < seg; j++) { if (k === 2) this.f(ci, rb + j, rb + j + 1); else this.f(ci, rb + j + 1, rb + j); }
    }
  }
  return this;
};
/* 参数曲面：fn(u, v, out) 写 out[0..2]，u、v ∈ [0,1]；法线由相邻点差分得到。opts: {flip, closeU, uvU, uvV} */
var GP = new Float64Array(3);
G.grid = function (nu, nv, fn, opts) {
  opts = opts || {};
  var i, j, k, W = nu + 1, H = nv + 1, pos = new Float64Array(W * H * 3), nor = new Float64Array(W * H * 3);
  for (j = 0; j < H; j++) for (i = 0; i < W; i++) { fn(i / nu, j / nv, GP); k = (j * W + i) * 3; pos[k] = GP[0]; pos[k + 1] = GP[1]; pos[k + 2] = GP[2]; }
  for (j = 0; j < H; j++) for (i = 0; i < W; i++) {
    var i0 = i > 0 ? i - 1 : (opts.closeU ? nu - 1 : i), i1 = i < nu ? i + 1 : (opts.closeU ? 1 : i), j0 = j > 0 ? j - 1 : j, j1 = j < nv ? j + 1 : j;
    var a = (j * W + i0) * 3, b = (j * W + i1) * 3, c = (j0 * W + i) * 3, d = (j1 * W + i) * 3;
    var ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[d] - pos[c], vy = pos[d + 1] - pos[c + 1], vz = pos[d + 2] - pos[c + 2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = sqrt(nx * nx + ny * ny + nz * nz);
    if (l < 1e-12) { nx = 0; ny = 1; nz = 0; l = 1; }
    if (opts.flip) l = -l; k = (j * W + i) * 3; nor[k] = nx / l; nor[k + 1] = ny / l; nor[k + 2] = nz / l;
  }
  var uU = opts.uvU === undefined ? 1 : opts.uvU, uV = opts.uvV === undefined ? 1 : opts.uvV, base = this.n, pass, sgn = 1;
  for (pass = 0; pass < (this.ds ? 2 : 1); pass++) {
    base = this.n;
    for (j = 0; j < H; j++) for (i = 0; i < W; i++) { k = (j * W + i) * 3; this.v(pos[k], pos[k + 1], pos[k + 2], nor[k] * sgn, nor[k + 1] * sgn, nor[k + 2] * sgn, i / nu * uU, j / nv * uV); }
    for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) {
      var q = base + j * W + i;
      if ((!!opts.flip) !== (pass === 1)) { this.f(q, q + W + 1, q + 1); this.f(q, q + W, q + W + 1); } else { this.f(q, q + 1, q + W + 1); this.f(q, q + W + 1, q + W); }
    }
    sgn = -1;
  }
  return this;
};
/* 旋转体：profile [[r,y],...] 自下而上，绕 Y 轴；caps: 1 底 2 顶 */
G.lathe = function (prof, seg, caps) {
  seg = seg || 8; var n = prof.length, i, j, base = this.n, acc = 0;
  for (i = 0; i < n; i++) {
    var a = prof[Math.max(0, i - 1)], b = prof[Math.min(n - 1, i + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = sqrt(dr * dr + dy * dy) || 1, nr = dy / l, ny = -dr / l, r = prof[i][0], y = prof[i][1];
    if (i > 0) acc += sqrt((r - prof[i - 1][0]) * (r - prof[i - 1][0]) + (y - prof[i - 1][1]) * (y - prof[i - 1][1]));
    for (j = 0; j <= seg; j++) { var an = j / seg * TAU, c = cos(an), s = sin(an); this.v(c * r, y, s * r, c * nr, ny, s * nr, j / seg * TAU * Math.max(r, 0.05), acc); }
  }
  for (i = 0; i < n - 1; i++) for (j = 0; j < seg; j++) { var q = base + i * (seg + 1) + j; this.f(q, q + seg + 1, q + seg + 2); this.f(q, q + seg + 2, q + 1); }
  if (caps & 1 && prof[0][0] > 1e-6) this.disc(0, prof[0][1], 0, prof[0][0], seg, -1);
  if (caps & 2 && prof[n - 1][0] > 1e-6) this.disc(0, prof[n - 1][1], 0, prof[n - 1][0], seg, 1);
  return this;
};
/* 水平圆片，dir=1 朝上，-1 朝下 */
G.disc = function (cx, cy, cz, r, seg, dir) {
  seg = seg || 8; dir = dir || 1; var ci = this.v(cx, cy, cz, 0, dir, 0, cx, cz), b = this.n, i;
  for (i = 0; i < seg; i++) { var a = i / seg * TAU; this.v(cx + cos(a) * r, cy, cz + sin(a) * r, 0, dir, 0, cx + cos(a) * r, cz + sin(a) * r); }
  for (i = 0; i < seg; i++) { if (dir > 0) this.f(ci, b + (i + 1) % seg, b + i); else this.f(ci, b + i, b + (i + 1) % seg); }
  return this;
};
/* 椭球 */
G.sphere = function (cx, cy, cz, rx, ry, rz, su, sv) {
  su = su || 8; sv = sv || 6; if (ry === undefined) { ry = rx; rz = rx; }
  var base = this.n, i, j;
  for (j = 0; j <= sv; j++) { var ph = j / sv * PI, sp = sin(ph), cp = cos(ph);
    for (i = 0; i <= su; i++) { var th = i / su * TAU, x = cos(th) * sp, z = sin(th) * sp; this.v(cx + x * rx, cy + cp * ry, cz + z * rz, x / rx, cp / ry, z / rz, i / su, j / sv); } }
  for (j = 0; j < sv; j++) for (i = 0; i < su; i++) { var q = base + j * (su + 1) + i; if (j > 0) this.f(q, q + 1, q + su + 2); if (j < sv - 1) this.f(q, q + su + 2, q + su + 1); }
  return this;
};
/* 凸多边形柱：poly [[x,y],...]（逆时针，XY 平面），沿 Z 从 z0 到 z1；caps: 1 z0 面 2 z1 面；sides=false 时不出侧面 */
G.extrude = function (poly, z0, z1, caps, sides) {
  var n = poly.length, i, ds = this.ds; this.ds = false;
  if (sides !== false) for (i = 0; i < n; i++) { var a = poly[i], b = poly[(i + 1) % n]; this.quad(a[0], a[1], z1, a[0], a[1], z0, b[0], b[1], z0, b[0], b[1], z1); }
  if (caps === undefined) caps = 3;
  var k, base;
  if (caps & 2) { base = this.n; for (i = 0; i < n; i++) this.v(poly[i][0], poly[i][1], z1, 0, 0, 1, poly[i][0], poly[i][1]); for (k = 1; k < n - 1; k++) this.f(base, base + k, base + k + 1); }
  if (caps & 1) { base = this.n; for (i = 0; i < n; i++) this.v(poly[i][0], poly[i][1], z0, 0, 0, -1, poly[i][0], poly[i][1]); for (k = 1; k < n - 1; k++) this.f(base, base + k + 1, base + k); }
  this.ds = ds; return this;
};
/* 线段（柳条、缆绳、桅索）。ca/cb 可给两端颜色，wa/wb 两端风摆权重 */
G.line = function (ax, ay, az, bx, by, bz, ca, cb, wa, wb) {
  if (this.ln + 2 > this.lcap) { var cap = this.lcap * 2; var p = new Float32Array(cap * 3); p.set(this.LP); this.LP = p; p = new Float32Array(cap * 3); p.set(this.LC); this.LC = p; p = new Float32Array(cap * 3); p.set(this.LW); this.LW = p; this.lcap = cap; }
  var m = this.m, k = this.ln * 3, P = this.LP, C = this.LC, W = this.LW, w = this.ln * 3;
  P[k] = m[0] * ax + m[3] * ay + m[6] * az + m[9]; P[k + 1] = m[1] * ax + m[4] * ay + m[7] * az + m[10]; P[k + 2] = m[2] * ax + m[5] * ay + m[8] * az + m[11];
  P[k + 3] = m[0] * bx + m[3] * by + m[6] * bz + m[9]; P[k + 4] = m[1] * bx + m[4] * by + m[7] * bz + m[10]; P[k + 5] = m[2] * bx + m[5] * by + m[8] * bz + m[11];
  if (ca) { C[k] = ca[0]; C[k + 1] = ca[1]; C[k + 2] = ca[2]; } else { C[k] = this.cr; C[k + 1] = this.cg; C[k + 2] = this.cb; }
  if (cb) { C[k + 3] = cb[0]; C[k + 4] = cb[1]; C[k + 5] = cb[2]; } else { C[k + 3] = C[k]; C[k + 4] = C[k + 1]; C[k + 5] = C[k + 2]; }
  W[w] = wa || 0; W[w + 1] = this.x2; W[w + 2] = this.x3; W[w + 3] = wb === undefined ? (wa || 0) : wb; W[w + 4] = this.x2; W[w + 5] = this.x3;
  this.ln += 2; return this;
};
/* 把另一个 Geo（模板）按当前变换盖进来；tint 可整体乘色 */
G.add = function (o, tint) {
  var n = o.n, i, k, m = this.m, base = this.n;
  if (base + n > this.cap) this._grow(base + n);
  var P = this.P, N = this.N, C = this.C, tr = 1, tg = 1, tb = 1; if (tint) { tr = tint[0]; tg = tint[1]; tb = tint[2]; }
  for (i = 0; i < n; i++) {
    k = i * 3; var x = o.P[k], y = o.P[k + 1], z = o.P[k + 2], d = (base + i) * 3;
    P[d] = m[0] * x + m[3] * y + m[6] * z + m[9]; P[d + 1] = m[1] * x + m[4] * y + m[7] * z + m[10]; P[d + 2] = m[2] * x + m[5] * y + m[8] * z + m[11];
    x = o.N[k]; y = o.N[k + 1]; z = o.N[k + 2]; var a = m[0] * x + m[3] * y + m[6] * z, b = m[1] * x + m[4] * y + m[7] * z, c = m[2] * x + m[5] * y + m[8] * z, l = sqrt(a * a + b * b + c * c) || 1;
    N[d] = a / l; N[d + 1] = b / l; N[d + 2] = c / l; C[d] = o.C[k] * tr; C[d + 1] = o.C[k + 1] * tg; C[d + 2] = o.C[k + 2] * tb;
  }
  this.U.set(o.U.subarray(0, n * 2), base * 2); this.X.set(o.X.subarray(0, n * 4), base * 4); this.G.set(o.G.subarray(0, n), base);
  if (this.x3) for (i = 0; i < n; i++) this.X[(base + i) * 4 + 3] = this.x3;
  this.n = base + n;
  for (var g = 0; g < 2; g++) {
    var cnt = o.ni[g], dst = this.di ? 1 : g, at = this.ni[dst]; if (!cnt) continue;
    if (at + cnt > this.I[dst].length) this._growI(dst, at + cnt);
    var I = this.I[dst], S = o.I[g];
    if (this.flip) for (i = 0; i < cnt; i += 3) { I[at + i] = S[i] + base; I[at + i + 1] = S[i + 2] + base; I[at + i + 2] = S[i + 1] + base; }
    else for (i = 0; i < cnt; i++) I[at + i] = S[i] + base;
    this.ni[dst] = at + cnt;
  }
  for (i = 0; i < o.ln; i += 2) { k = i * 3; this.line(o.LP[k], o.LP[k + 1], o.LP[k + 2], o.LP[k + 3], o.LP[k + 4], o.LP[k + 5], [o.LC[k] * tr, o.LC[k + 1] * tg, o.LC[k + 2] * tb], [o.LC[k + 3] * tr, o.LC[k + 4] * tg, o.LC[k + 5] * tb], o.LW[i * 3], o.LW[i * 3 + 3]); }
  return this;
};
/* 统计 */
G.stats = function () { return { v: this.n, t: (this.ni[0] + this.ni[1]) / 3, l: this.ln / 2 }; };

/* ---------- 输出成 three.js 几何 ---------- */
function i8(src, n) { var a = new Int8Array(n * 3), i; for (i = 0; i < n * 3; i++) a[i] = Math.round(QM.clamp(src[i], -1, 1) * 127); return a; }
function u8(src, n, k) { var a = new Uint8Array(n * k), i; for (i = 0; i < n * k; i++) a[i] = Math.round(QM.clamp(src[i], 0, 1) * 255); return a; }
function idx(I, n) { return new THREE.BufferAttribute(I.slice(0, n), 1); }
/* 静态块：返回 {main, detail, lines} 三个 BufferGeometry（可能为 null），主体与细节共用顶点缓冲 */
G.toStatic = function () {
  var n = this.n, out = { main: null, detail: null, lines: null }, i;
  if (n && (this.ni[0] || this.ni[1])) {
    var pos = new THREE.BufferAttribute(this.P.slice(0, n * 3), 3), nor = new THREE.BufferAttribute(i8(this.N, n), 3, true), col = new THREE.BufferAttribute(u8(this.C, n, 3), 3, true);
    var uv = new THREE.BufferAttribute(this.U.slice(0, n * 2), 2), tx = new Uint8Array(n * 4);
    for (i = 0; i < n; i++) { tx[i * 4] = this.X[i * 4]; tx[i * 4 + 1] = Math.round(QM.clamp(this.X[i * 4 + 1], 0, 1) * 255); tx[i * 4 + 2] = Math.round((((this.X[i * 4 + 2] / TAU) % 1) + 1) % 1 * 255); tx[i * 4 + 3] = this.X[i * 4 + 3]; }
    var at = new THREE.BufferAttribute(tx, 4, false);
    for (var g = 0; g < 2; g++) {
      if (!this.ni[g]) continue;
      var bg = new THREE.BufferGeometry(); bg.setAttribute('position', pos); bg.setAttribute('normal', nor); bg.setAttribute('color', col); bg.setAttribute('uv', uv); bg.setAttribute('aTex', at);
      bg.setIndex(idx(this.I[g], this.ni[g])); bg.computeBoundingSphere(); bg.computeBoundingBox();
      if (g === 0) out.main = bg; else out.detail = bg;
    }
    // 包围球按“实际用到的顶点”算太慢，直接用全体顶点的包围盒即可
  }
  if (this.ln) {
    var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(this.LP.slice(0, this.ln * 3), 3));
    lg.setAttribute('color', new THREE.BufferAttribute(u8(this.LC, this.ln, 3), 3, true)); lg.setAttribute('aWind', new THREE.BufferAttribute(this.LW.slice(0, this.ln * 3), 3));
    lg.computeBoundingSphere(); out.lines = lg;
  }
  return out;
};
/* 骨架网格：position / normal / color / aRig(骨A,骨B,权重,着色槽) / aGrp */
G.toRig = function () {
  var n = this.n, bg = new THREE.BufferGeometry(), i, rg = new Uint8Array(n * 4), gp = new Uint8Array(n);
  for (i = 0; i < n; i++) { rg[i * 4] = this.X[i * 4]; rg[i * 4 + 1] = this.X[i * 4 + 1]; rg[i * 4 + 2] = Math.round(QM.clamp(this.X[i * 4 + 2], 0, 1) * 255); rg[i * 4 + 3] = this.X[i * 4 + 3]; gp[i] = this.G[i]; }
  bg.setAttribute('position', new THREE.BufferAttribute(this.P.slice(0, n * 3), 3)); bg.setAttribute('normal', new THREE.BufferAttribute(i8(this.N, n), 3, true));
  bg.setAttribute('color', new THREE.BufferAttribute(u8(this.C, n, 3), 3, true)); bg.setAttribute('aRig', new THREE.BufferAttribute(rg, 4, false)); bg.setAttribute('aGrp', new THREE.BufferAttribute(gp, 1, false));
  var I = new Uint32Array(this.ni[0] + this.ni[1]); I.set(this.I[0].subarray(0, this.ni[0])); I.set(this.I[1].subarray(0, this.ni[1]), this.ni[0]);
  bg.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(I) : I, 1));
  return bg;
};
QM.Geo = Geo;
})();
