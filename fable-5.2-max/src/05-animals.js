/* 05-animals.js — 牲口和飞鸟：驴、马、牛、骆驼、猪、狗共用一套四足骨架和步态，体形各用一张截面表。
 * 本地坐标：头朝 +Z，蹄底 y=0。 */
(function () {
'use strict';
var QM = window.QM, Rig = QM.Rig, TAU = QM.TAU, PI = Math.PI, sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt, max = Math.max, min = Math.min;
var An = QM.Ani = { spec: {}, kind: {}, act: {} };

/* 沿 YZ 平面里的一条折线放样椭圆截面。pts: [y, z, 半宽(X向), 半厚, 骨A, 骨B, 权重] */
function sweep(G, pts, seg, caps, x0) {
  var n = pts.length, i, j, base = G.n, W = seg + 1, k; x0 = x0 || 0;
  for (i = 0; i < n; i++) {
    var p = pts[i], a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)], ty = b[0] - a[0], tz = b[1] - a[1], l = sqrt(ty * ty + tz * tz) || 1; ty /= l; tz /= l;
    var ny = -tz, nz = ty;
    G.b(p[4] || 0, p[5] === undefined ? (p[4] || 0) : p[5], p[6] || 0);
    for (j = 0; j <= seg; j++) { var an = j / seg * TAU, c = cos(an), s = sin(an); G.v(x0 + c * p[2], p[0] + s * p[3] * ny, p[1] + s * p[3] * nz, c * p[3], s * p[2] * ny, s * p[2] * nz, j / seg, i / (n - 1)); }
  }
  for (i = 0; i < n - 1; i++) for (j = 0; j < seg; j++) { var q = base + i * W + j; G.f(q, q + W, q + 1); G.f(q + 1, q + W, q + W + 1); }
  for (var e = 0; e < 2; e++) if (caps & (e + 1)) {
    var r = pts[e ? n - 1 : 0], r2 = pts[e ? n - 2 : 1], dy = (r[0] - r2[0]), dz = (r[1] - r2[1]), dl = sqrt(dy * dy + dz * dz) || 1; dy /= dl; dz /= dl;
    var my = -dz * (e ? 1 : -1), mz = dy * (e ? 1 : -1);
    G.b(r[4] || 0, r[5] === undefined ? (r[4] || 0) : r[5], r[6] || 0);
    var ci = G.v(x0, r[0], r[1], 0, dy, dz, 0.5, 0.5), b2 = G.n;
    for (k = 0; k < seg; k++) { var a2 = k / seg * TAU; G.v(x0 + cos(a2) * r[2], r[0] + sin(a2) * r[3] * my, r[1] + sin(a2) * r[3] * mz, 0, dy, dz, 0, 0); }
    for (k = 0; k < seg; k++) { if (e) G.f(ci, b2 + (k + 1) % seg, b2 + k); else G.f(ci, b2 + k, b2 + (k + 1) % seg); }
  }
}
An.sweep = sweep;
function scl(pts, k) { return pts.map(function (p) { var q = p.slice(); q[0] *= k; q[1] *= k; q[2] *= k; q[3] *= k; return q; }); }
var HOOF = 0x2f2822, DARK = 0x2b2520;

/* ---------- 体形表 ---------- */
var DONKEY = {
  body: [[0.87, -0.60, 0.06, 0.08], [0.88, -0.52, 0.165, 0.18], [0.85, -0.30, 0.21, 0.22], [0.81, -0.02, 0.23, 0.24], [0.83, 0.24, 0.21, 0.235], [0.88, 0.42, 0.15, 0.2], [0.93, 0.52, 0.07, 0.1]],
  neck: [[0.90, 0.38, 0.10, 0.15, 0], [1.05, 0.56, 0.085, 0.125, 1], [1.19, 0.70, 0.075, 0.10, 1], [1.27, 0.80, 0.08, 0.09, 1, 2, 0.5], [1.26, 0.90, 0.078, 0.085, 2], [1.16, 1.03, 0.06, 0.07, 2], [1.06, 1.14, 0.045, 0.05, 2]],
  pn: [0, 0.92, 0.42], ph: [0, 1.25, 0.8], pt: [0, 0.9, -0.58],
  fore: { x: 0.12, z: 0.34, top: 0.72, knee: 0.4, r: [0.075, 0.045, 0.033, 0.042] }, hind: { x: 0.12, z: -0.44, top: 0.78, knee: 0.43, r: [0.095, 0.05, 0.034, 0.042] },
  tail: [[0.9, -0.57, 0.024, 0.024, 11], [0.72, -0.67, 0.02, 0.02, 11], [0.52, -0.7, 0.034, 0.034, 11], [0.4, -0.7, 0.012, 0.012, 11]], tailDark: 2,
  ears: { x: 0.045, y: 1.29, z: 0.8, ty: 1.52, tz: 0.73, w: 0.034 }, mane: [[1.0, 0.42], [1.31, 0.76], 0.028, 0.06],
  seat: 1.04, stride: 0.9, drop: 0.025, bob: 0.012, lift: 0.1, nod: 0.05, graze: 1.02, gait: [0.25, 0.75, 0, 0.5]
};
var HORSE = (function () {
  var k = 1.3, S = { body: scl(DONKEY.body, k), neck: scl(DONKEY.neck, k), pn: [0, 0.92 * k, 0.42 * k], ph: [0, 1.25 * k, 0.8 * k], pt: [0, 0.9 * k, -0.58 * k],
    fore: { x: 0.15, z: 0.34 * k, top: 0.72 * k, knee: 0.4 * k, r: [0.095, 0.056, 0.04, 0.052] }, hind: { x: 0.15, z: -0.44 * k, top: 0.78 * k, knee: 0.43 * k, r: [0.125, 0.062, 0.042, 0.052] },
    tail: [[1.17, -0.75, 0.035, 0.035, 11], [1.0, -0.9, 0.06, 0.06, 11], [0.7, -0.96, 0.07, 0.07, 11], [0.36, -0.94, 0.03, 0.03, 11]], tailDark: 0,
    ears: { x: 0.055, y: 1.68, z: 1.04, ty: 1.8, tz: 1.02, w: 0.03 }, mane: [[1.3, 0.55], [1.72, 1.0], 0.04, 0.1],
    seat: 1.36, stride: 1.2, drop: 0.03, bob: 0.016, lift: 0.13, nod: 0.06, graze: 1.0, gait: [0.25, 0.75, 0, 0.5] };
  S.body[3][3] *= 1.05; S.body[2][2] *= 1.04; return S;
})();
var OX = {
  body: [[1.02, -0.86, 0.09, 0.13], [1.05, -0.74, 0.25, 0.27], [1.0, -0.42, 0.33, 0.35], [0.95, 0.0, 0.36, 0.39], [0.99, 0.36, 0.32, 0.38], [1.08, 0.6, 0.24, 0.33], [1.1, 0.78, 0.13, 0.2]],
  neck: [[1.08, 0.66, 0.17, 0.25, 0], [1.1, 0.9, 0.14, 0.2, 1], [1.09, 1.08, 0.13, 0.155, 1, 2, 0.5], [1.03, 1.2, 0.125, 0.13, 2], [0.88, 1.33, 0.1, 0.1, 2], [0.76, 1.42, 0.078, 0.072, 2]],
  pn: [0, 1.1, 0.7], ph: [0, 1.09, 1.08], pt: [0, 1.08, -0.84],
  fore: { x: 0.19, z: 0.5, top: 0.84, knee: 0.44, r: [0.105, 0.062, 0.048, 0.062] }, hind: { x: 0.19, z: -0.62, top: 0.9, knee: 0.48, r: [0.13, 0.066, 0.048, 0.062] },
  tail: [[1.08, -0.85, 0.028, 0.028, 11], [0.8, -0.95, 0.02, 0.02, 11], [0.5, -0.97, 0.018, 0.018, 11], [0.36, -0.97, 0.045, 0.045, 11], [0.22, -0.96, 0.012, 0.012, 11]], tailDark: 3,
  ears: null, seat: 1.36, stride: 0.95, drop: 0.03, bob: 0.012, lift: 0.09, nod: 0.035, graze: 0.75, gait: [0.25, 0.75, 0, 0.5]
};
var CAMEL = {
  body: [[1.36, -0.86, 0.09, 0.12], [1.38, -0.72, 0.23, 0.26], [1.33, -0.4, 0.29, 0.32], [1.29, 0.0, 0.31, 0.35], [1.33, 0.36, 0.27, 0.33], [1.38, 0.62, 0.19, 0.26], [1.4, 0.78, 0.1, 0.15]],
  neck: [[1.34, 0.64, 0.13, 0.2, 0], [1.22, 0.9, 0.1, 0.15, 1], [1.36, 1.12, 0.085, 0.11, 1], [1.68, 1.2, 0.075, 0.09, 1], [1.96, 1.24, 0.07, 0.08, 1, 2, 0.5], [2.07, 1.31, 0.076, 0.086, 2], [2.03, 1.48, 0.06, 0.066, 2], [1.97, 1.61, 0.044, 0.046, 2]],
  pn: [0, 1.3, 0.7], ph: [0, 2.0, 1.26], pt: [0, 1.4, -0.84],
  fore: { x: 0.16, z: 0.5, top: 1.12, knee: 0.6, r: [0.1, 0.06, 0.042, 0.075] }, hind: { x: 0.16, z: -0.62, top: 1.18, knee: 0.64, r: [0.125, 0.06, 0.042, 0.075] },
  tail: [[1.4, -0.85, 0.025, 0.025, 11], [1.15, -0.93, 0.02, 0.02, 11], [0.95, -0.94, 0.035, 0.035, 11], [0.85, -0.94, 0.01, 0.01, 11]], tailDark: 2,
  ears: { x: 0.05, y: 2.12, z: 1.3, ty: 2.19, tz: 1.27, w: 0.022 }, seat: 1.72, stride: 1.5, drop: 0.035, bob: 0.02, lift: 0.14, nod: 0.05, graze: 0.5, gait: [0.1, 0.6, 0, 0.5]
};
var PIG = {
  body: [[0.4, -0.5, 0.07, 0.09], [0.41, -0.41, 0.17, 0.18], [0.38, -0.16, 0.215, 0.225], [0.37, 0.1, 0.215, 0.225], [0.39, 0.3, 0.18, 0.2]],
  neck: [[0.39, 0.26, 0.17, 0.19, 0], [0.4, 0.44, 0.13, 0.15, 0, 2, 0.5], [0.37, 0.57, 0.09, 0.1, 2], [0.33, 0.68, 0.058, 0.06, 2], [0.31, 0.72, 0.05, 0.05, 2]],
  pn: [0, 0.4, 0.35], ph: [0, 0.4, 0.42], pt: [0, 0.46, -0.5],
  fore: { x: 0.11, z: 0.24, top: 0.3, knee: 0.16, r: [0.058, 0.036, 0.028, 0.034] }, hind: { x: 0.11, z: -0.32, top: 0.32, knee: 0.17, r: [0.07, 0.038, 0.028, 0.034] },
  tail: [[0.47, -0.49, 0.012, 0.012, 11], [0.5, -0.56, 0.01, 0.01, 11], [0.45, -0.6, 0.009, 0.009, 11], [0.41, -0.56, 0.006, 0.006, 11]], tailDark: 99,
  ears: { x: 0.085, y: 0.5, z: 0.47, ty: 0.47, tz: 0.6, w: 0.05 }, seat: 0.6, stride: 0.5, drop: 0.012, bob: 0.006, lift: 0.045, nod: 0.05, graze: 0.3, gait: [0.25, 0.75, 0, 0.5]
};
var DOG = {
  body: [[0.45, -0.36, 0.04, 0.05], [0.45, -0.29, 0.082, 0.095], [0.44, -0.06, 0.088, 0.105], [0.44, 0.14, 0.1, 0.122], [0.47, 0.27, 0.07, 0.1]],
  neck: [[0.47, 0.24, 0.07, 0.095, 0], [0.57, 0.38, 0.05, 0.062, 1], [0.63, 0.45, 0.056, 0.06, 1, 2, 0.5], [0.62, 0.52, 0.05, 0.052, 2], [0.59, 0.6, 0.03, 0.03, 2], [0.57, 0.65, 0.021, 0.021, 2]],
  pn: [0, 0.5, 0.29], ph: [0, 0.62, 0.45], pt: [0, 0.47, -0.35],
  fore: { x: 0.065, z: 0.19, top: 0.36, knee: 0.2, r: [0.04, 0.024, 0.018, 0.024] }, hind: { x: 0.065, z: -0.27, top: 0.38, knee: 0.21, r: [0.05, 0.026, 0.018, 0.024] },
  tail: [[0.47, -0.35, 0.02, 0.02, 11], [0.56, -0.45, 0.018, 0.018, 11], [0.67, -0.47, 0.016, 0.016, 11], [0.74, -0.42, 0.01, 0.01, 11]], tailDark: 99,
  ears: { x: 0.04, y: 0.68, z: 0.46, ty: 0.75, tz: 0.44, w: 0.025 }, seat: 0.55, stride: 0.56, drop: 0.012, bob: 0.008, lift: 0.05, nod: 0.04, graze: 0.5, gait: [0.25, 0.75, 0, 0.5]
};

/* ---------- 网格 ---------- */
function legPts(L, up, lo, hy) {
  var r = L.r, k = L.knee, t = L.top;
  return [[hy, L.z, r[2] * 1.05, r[2] * 1.05, lo], [k * 0.55, L.z, r[2], r[2], lo], [k, L.z, r[1], r[1], up, lo, 0.5], [(k + t) / 2, L.z, (r[1] + r[0]) * 0.52, (r[1] + r[0]) * 0.6, up], [t, L.z, r[0], r[0] * 1.25, up], [t + r[0] * 1.3, L.z, r[0] * 0.7, r[0], up, 0, 0.5]];
}
function build(S, lod, extras) {
  var G = new QM.Geo(2500), seg = lod ? 5 : 8, ls = lod ? 4 : 6, i, sd;
  G.gr(0).sl(1).c(0.9, 0.9, 0.9);
  sweep(G, S.body, seg, 3);
  // 脖子和头：口鼻一端颜色浅些
  var nk = S.neck, n1 = nk.length - 2; sweep(G, nk.slice(0, n1 + 1), seg, 0); G.c(1, 1, 1); sweep(G, nk.slice(n1), seg, 2);
  for (i = 0; i < 2; i++) for (sd = 1; sd >= -1; sd -= 2) {
    var L = i ? S.hind : S.fore, up = i ? (sd > 0 ? 7 : 9) : (sd > 0 ? 3 : 5), hy = L.r[3] * 1.4;
    G.sl(1).c(0.8, 0.8, 0.8); sweep(G, legPts(L, up, up + 1, hy), ls, 0, sd * L.x);
    G.sl(0).c(HOOF); sweep(G, [[0, L.z + L.r[3] * 0.25, L.r[3] * 1.12, L.r[3] * 1.3, up + 1], [hy, L.z, L.r[3], L.r[3] * 1.05, up + 1]], ls, 1, sd * L.x);
  }
  // 尾巴
  var td = S.tailDark; if (td >= S.tail.length - 1) { G.sl(1).c(0.82, 0.82, 0.82); sweep(G, S.tail, lod ? 3 : 4, 2); }
  else { if (td > 0) { G.sl(1).c(0.82, 0.82, 0.82); sweep(G, S.tail.slice(0, td + 1), lod ? 3 : 4, 0); } G.sl(0).c(DARK); sweep(G, S.tail.slice(td), lod ? 3 : 5, 2); }
  // 耳朵
  if (S.ears) { var E = S.ears; G.sl(1).c(0.8, 0.8, 0.8); for (sd = 1; sd >= -1; sd -= 2) sweep(G, [[E.y, E.z, E.w * 0.75, 0.012, 2], [(E.y + E.ty) / 2, (E.z + E.tz) / 2, E.w, 0.012, 2], [E.ty, E.tz, 0.006, 0.006, 2]], 4, 0, sd * E.x); }
  if (S.mane) { var M = S.mane; G.sl(0).c(DARK); sweep(G, [[M[0][0], M[0][1], M[2], M[3], 1], [(M[0][0] + M[1][0]) / 2, (M[0][1] + M[1][1]) / 2 - 0.02, M[2], M[3] * 1.2, 1], [M[1][0], M[1][1], M[2] * 0.8, M[3] * 0.7, 1, 2, 0.5]], 4, 3); }
  // 眼睛
  if (!lod) { var hp = nk[n1], ex = hp[2] * 0.93; G.sl(0).c(0x15110e).b(2); G.cbox(ex, hp[0] + hp[3] * 0.25, hp[1] + 0.01, 0.012, hp[2] * 0.36, hp[2] * 0.36); G.cbox(-ex, hp[0] + hp[3] * 0.25, hp[1] + 0.01, 0.012, hp[2] * 0.36, hp[2] * 0.36); }
  if (extras) extras(G, lod, S);
  G.gr(0).sl(0).b(0);
  return G;
}
function grp(cat, idx) { return cat * 16 + idx; }
var STRAWC = 0xb89c66, SACK = 0xb9a67e;
/* 驮载：款式一栏 1 驮包 2 鞍垫（坐人） 3 炭篓 4 套车的轭；位(1) 笼头 */
function packs(G, lod, S, k) {
  var y = S.seat, w = S.body[3][2], s = lod ? 5 : 7;
  G.gr(grp(0, 1)).sl(2).c(1, 1, 1).b(0); G.sphere(w + 0.1 * k, y - 0.2 * k, -0.04, 0.15 * k, 0.24 * k, 0.33 * k, s, 4); G.sphere(-w - 0.1 * k, y - 0.2 * k, -0.04, 0.15 * k, 0.24 * k, 0.33 * k, s, 4);
  G.c(0.88, 0.88, 0.88); G.sphere(0, y + 0.1 * k, -0.02, 0.2 * k, 0.13 * k, 0.36 * k, s, 4);
  if (!lod) { G.sl(0).c(0x5a4a38); G.cbox(0, y - 0.02, 0.14 * k, 2 * w + 0.5 * k, 0.02, 0.03); G.cbox(0, y - 0.02, -0.2 * k, 2 * w + 0.5 * k, 0.02, 0.03); }
}
function saddle(G, lod, S, k) {
  var y = S.seat, w = S.body[3][2], ry = S.body[3][3], cy = S.body[3][0];
  G.gr(grp(0, 2)).sl(2).c(1, 1, 1).b(0);
  sweep(G, [[cy + 0.012, -0.3 * k, w + 0.014, ry + 0.014, 0], [cy + 0.012, 0.2 * k, w + 0.014, ry + 0.016, 0]], lod ? 5 : 8, 0);
  G.c(0.72, 0.72, 0.72); G.dbl(true); G.quad(w + 0.03, y - 0.1, -0.22 * k, w + 0.03, y - 0.1, 0.12 * k, w + 0.05, y - 0.55 * k, 0.12 * k, w + 0.05, y - 0.55 * k, -0.22 * k); G.quad(-w - 0.03, y - 0.1, 0.12 * k, -w - 0.03, y - 0.1, -0.22 * k, -w - 0.05, y - 0.55 * k, -0.22 * k, -w - 0.05, y - 0.55 * k, 0.12 * k); G.dbl(false);
  G.sl(0).c(0x5b4532); G.cbox(0, y + 0.03, -0.05 * k, 0.26 * k, 0.07, 0.42 * k); G.cbox(0, y + 0.08, 0.15 * k, 0.2 * k, 0.1, 0.05); G.cbox(0, y + 0.07, -0.26 * k, 0.24 * k, 0.09, 0.05);
}
function baskets(G, lod, S, k) {
  var y = S.seat, w = S.body[3][2], sd, s = lod ? 5 : 7, i;
  G.gr(grp(0, 3)).b(0);
  for (sd = -1; sd <= 1; sd += 2) { G.sl(0).c(STRAWC); G.push(); G.tr(sd * (w + 0.13 * k), y - 0.46 * k, -0.05); G.lathe([[0.11 * k, 0], [0.17 * k, 0.5 * k]], s, 1); G.c(0x2a2622); G.disc(0, 0.47 * k, 0, 0.16 * k, s, 1);
    if (!lod) for (i = 0; i < 5; i++) G.cyl(Math.cos(i * 2.1) * 0.08 * k, 0.4 * k, Math.sin(i * 2.1) * 0.08 * k, Math.cos(i * 2.1) * 0.1 * k, 0.62 * k, Math.sin(i * 2.1) * 0.1 * k, 0.02, 0.02, 3, 2);
    G.pop(); }
  G.sl(0).c(0x5a4a38); G.cbox(0, y + 0.01, -0.05, 2 * w + 0.3 * k, 0.03, 0.06);
}
function halter(G, lod, S) {
  if (lod) return; var h = S.neck[S.neck.length - 2];
  G.gr(grp(3, 0)).sl(0).c(0x4a3c2e); sweep(G, [[h[0] + 0.012, h[1] - 0.012, h[2] + 0.008, h[3] + 0.008, 2], [h[0] - 0.012, h[1] + 0.012, h[2] + 0.008, h[3] + 0.008, 2]], 6, 0);
}
var EXTRA = {
  donkey: function (G, lod, S) { packs(G, lod, S, 1); saddle(G, lod, S, 1); baskets(G, lod, S, 1); halter(G, lod, S); },
  horse: function (G, lod, S) { packs(G, lod, S, 1.25); saddle(G, lod, S, 1.3); halter(G, lod, S);
    if (!lod) { G.gr(0).sl(0).c(DARK).b(2); G.cbox(0, 1.6, 1.1, 0.05, 0.1, 0.07); } },
  ox: function (G, lod, S) {
    var sd; G.gr(0).b(2);
    for (sd = -1; sd <= 1; sd += 2) { G.sl(0).c(0x54493c); G.tube([[sd * 0.09, 1.2, 1.12], [sd * 0.22, 1.27, 1.1], [sd * 0.3, 1.37, 1.13], [sd * 0.31, 1.46, 1.17]], [0.036, 0.03, 0.02, 0.006], lod ? 4 : 5, 0);
      G.sl(1).c(0.78, 0.78, 0.78); G.dbl(true); G.quad(sd * 0.11, 1.12, 1.1, sd * 0.25, 1.1, 1.06, sd * 0.27, 1.16, 1.07, sd * 0.12, 1.17, 1.1); G.dbl(false); }
    G.sl(1).c(0.86, 0.86, 0.86).b(0); G.sphere(0, 1.34, 0.5, 0.16, 0.12, 0.26, lod ? 5 : 7, 4);   // 肩峰
    G.gr(grp(0, 4)).sl(0).c(0x5b4532).b(0); G.cbox(0, 1.43, 0.72, 0.62, 0.07, 0.09); G.cbox(0.27, 1.25, 0.72, 0.045, 0.34, 0.06); G.cbox(-0.27, 1.25, 0.72, 0.045, 0.34, 0.06);
    halter(G, lod, S);
  },
  camel: function (G, lod, S) {
    var s = lod ? 5 : 7; G.gr(0).sl(1).c(0.86, 0.86, 0.86).b(0); G.sphere(0, 1.7, 0.27, 0.19, 0.3, 0.25, s, 4); G.sphere(0, 1.72, -0.33, 0.2, 0.32, 0.26, s, 4);
    G.c(0.72, 0.72, 0.72); G.b(1); G.sphere(0, 1.2, 0.96, 0.08, 0.12, 0.14, 5, 3);   // 脖下长毛
    G.gr(grp(0, 1)).sl(2).c(1, 1, 1).b(0); G.sphere(0.4, 1.5, -0.03, 0.2, 0.34, 0.46, s, 4); G.sphere(-0.4, 1.5, -0.03, 0.2, 0.34, 0.46, s, 4);
    G.c(0.85, 0.85, 0.85); G.push(); G.tr(0, 1.86, -0.03); G.rz(PI / 2); G.cyl(0, -0.42, 0, 0, 0.42, 0, 0.13, 0.13, s, 3); G.pop();
    if (!lod) { G.sl(0).c(0x5a4a38); G.cbox(0, 1.6, 0.2, 1.24, 0.02, 0.03); G.cbox(0, 1.6, -0.26, 1.24, 0.02, 0.03); }
    halter(G, lod, S);
  },
  pig: null, dog: null
};

/* ---------- 骨架和动作 ---------- */
function skeleton(S) {
  var F = S.fore, H = S.hind, by = S.body[3][0];
  return { n: 12, parent: [-1, 0, 1, 0, 3, 0, 5, 0, 7, 0, 9, 0],
    pivot: [[0, by, 0], S.pn, S.ph, [F.x, F.top, F.z], [F.x, F.knee, F.z], [-F.x, F.top, F.z], [-F.x, F.knee, F.z], [H.x, H.top, H.z], [H.x, H.knee, H.z], [-H.x, H.top, H.z], [-H.x, H.knee, H.z], S.pt],
    limbs: [{ up: 3, lo: 4, l1: F.top - F.knee, l2: F.knee, hint: [0, 0.2, 1] }, { up: 5, lo: 6, l1: F.top - F.knee, l2: F.knee, hint: [0, 0.2, 1] },
      { up: 7, lo: 8, l1: H.top - H.knee, l2: H.knee, hint: [0, 0.2, -1] }, { up: 9, lo: 10, l1: H.top - H.knee, l2: H.knee, hint: [0, 0.2, -1] }] };
}
function stand(S, P, sp) { var F = S.fore, H = S.hind; sp = sp || 0; P.tg[0] = [F.x, 0, F.z + 0.02 + sp]; P.tg[1] = [-F.x, 0, F.z - 0.02 + sp]; P.tg[2] = [H.x, 0, H.z + 0.03 - sp]; P.tg[3] = [-H.x, 0, H.z - 0.03 - sp]; }
function actions(S) {
  var st = S.stride, D = 0.66, h = S.fore.top;
  return {
    walk: function (ph, P) {
      var i; P.off = [0, -S.drop + S.bob * cos(2 * TAU * ph + 0.6), 0]; P.e[0] = [0.012 * sin(2 * TAU * ph), 0, 0.02 * sin(TAU * ph)];
      P.e[1] = [S.nod * sin(2 * TAU * ph + 1.2), 0.03 * sin(TAU * ph), 0]; P.e[2] = [-S.nod * 0.6 * sin(2 * TAU * ph + 1.2), 0, 0]; P.e[11] = [0.06, 0, 0.3 * sin(TAU * ph + 0.4)];
      for (i = 0; i < 4; i++) {
        var p = (ph + S.gait[i]) % 1, L = i < 2 ? S.fore : S.hind, sd = i % 2 ? -1 : 1, z, y;
        if (p < D) { z = st * D * (0.5 - p / D); y = 0; } else { var u = (p - D) / (1 - D), e = u * u * (3 - 2 * u); z = st * D * (-0.5 + e); y = S.lift * sin(PI * u); }
        P.tg[i] = [sd * L.x, y, L.z + z];
      }
    },
    idle: function (ph, P) {
      var sw = Math.pow(max(0, sin(TAU * ph * 2)), 3);
      P.off = [0, -S.drop, 0]; P.e[1] = [0.05 * sin(TAU * ph), 0.12 * sin(TAU * ph + 1), 0]; P.e[2] = [0.04 * sin(TAU * ph * 2), 0.1 * sin(TAU * ph + 2), 0]; P.e[11] = [0.05, 0, 0.5 * sw * sin(TAU * ph * 6)]; stand(S, P);
    },
    graze: function (ph, P) {
      P.off = [0, -S.drop * 1.5, 0]; P.e[0] = [0.03, 0, 0]; P.e[1] = [S.graze + 0.05 * sin(TAU * ph * 2), 0.1 * sin(TAU * ph), 0]; P.e[2] = [0.25 + 0.1 * sin(TAU * ph * 4), 0, 0]; P.e[11] = [0.05, 0, 0.3 * sin(TAU * ph * 3)]; stand(S, P, 0.04);
    },
    lie: function (ph, P) {
      var F = S.fore, H = S.hind, by = S.body[3][0], ry = S.body[3][3], d = by - ry - 0.02;
      P.off = [0, -d, 0]; P.e[0] = [0, 0, 0.06]; P.e[1] = [-0.12 + 0.03 * sin(TAU * ph), 0.1 * sin(TAU * ph), 0]; P.e[2] = [0.05, 0.06 * sin(TAU * ph * 5), 0.05 * sin(TAU * ph * 5 + 1)]; P.e[11] = [0.3, 0, 0.3 * sin(TAU * ph * 2)];
      P.tg[0] = [F.x + 0.03, 0.03, F.z + h * 0.42]; P.tg[1] = [-F.x - 0.03, 0.03, F.z + h * 0.42]; P.tg[2] = [H.x + h * 0.25, 0.03, H.z + h * 0.42]; P.tg[3] = [-H.x - h * 0.25, 0.03, H.z + h * 0.42];
      P.hint[0] = [0, 1, 1]; P.hint[1] = [0, 1, 1]; P.hint[2] = [0.6, 1, -0.6]; P.hint[3] = [-0.6, 1, -0.6];
    }
  };
}

/* ---------- 飞鸟 ---------- */
function buildBird() {
  var G = new QM.Geo(200); G.gr(0).sl(1).c(1, 1, 1).b(0);
  sweep(G, [[0, -0.2, 0.004, 0.004, 0], [0, -0.08, 0.04, 0.03, 0], [0.005, 0.05, 0.05, 0.045, 0], [0.015, 0.15, 0.03, 0.03, 0], [0.01, 0.21, 0.004, 0.004, 0]], 5, 0);
  G.dbl(true);
  G.b(1); G.quad(0.03, 0.01, 0.1, 0.03, 0.01, -0.04, 0.36, 0.01, -0.1, 0.4, 0.01, 0.03);
  G.b(2); G.quad(-0.03, 0.01, -0.04, -0.03, 0.01, 0.1, -0.4, 0.01, 0.03, -0.36, 0.01, -0.1);
  G.b(0); G.quad(-0.035, 0, -0.14, 0.035, 0, -0.14, 0.06, 0, -0.29, -0.06, 0, -0.29);
  G.dbl(false); return G;
}
var BIRD = { n: 3, parent: [-1, 0, 0], pivot: [[0, 0, 0], [0.03, 0.01, 0], [-0.03, 0.01, 0]], limbs: [] };

An.init = function (scene) {
  var names = ['donkey', 'horse', 'ox', 'camel', 'pig', 'dog'], specs = [DONKEY, HORSE, OX, CAMEL, PIG, DOG], maxN = [110, 60, 60, 30, 40, 40], i, k;
  for (i = 0; i < names.length; i++) {
    var S = specs[i], nm = names[i], sk = skeleton(S), ac = actions(S); An.spec[nm] = S; An.act[nm] = {};
    for (k in ac) { if (k === 'lie' && nm !== 'ox' && nm !== 'dog' && nm !== 'pig' && nm !== 'camel') continue; An.act[nm][k] = Rig.bake(sk, ac[k]); }
    An.kind[nm] = Rig.addKind(nm, [build(S, 0, EXTRA[nm]), build(S, 1, EXTRA[nm])], maxN[i], scene);
  }
  An.act.bird = { fly: Rig.bake(BIRD, function (ph, P) { var f = sin(TAU * ph), g = 0.75 * f + 0.1; P.off = [0, 0.03 * cos(TAU * ph), 0]; P.e[1] = [0, 0, g]; P.e[2] = [0, 0, -g]; }),
    glide: Rig.bake(BIRD, function (ph, P) { var g = 0.16 + 0.05 * sin(TAU * ph); P.e[0] = [0, 0, 0.1 * sin(TAU * ph)]; P.e[1] = [0, 0, g]; P.e[2] = [0, 0, -g]; }) };
  An.kind.bird = Rig.addKind('bird', [buildBird()], 80, scene);
};
An.stride = function (nm) { return An.spec[nm].stride; };
})();
