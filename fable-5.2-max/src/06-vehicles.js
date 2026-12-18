/* 06-vehicles.js — 车轿和橹：独轮车（串车）、席篷牛车、平板大车、轿子，以及船上的长橹。
 * 本地坐标：车头朝 +Z，轮底 y=0。骨骼 0 车身，1 车轮（绕车轴转，一个相位周期转一圈）。 */
(function () {
'use strict';
var QM = window.QM, Rig = QM.Rig, TAU = QM.TAU, PI = Math.PI, sin = Math.sin, cos = Math.cos;
var V = QM.Veh = { kind: {}, act: {}, spec: {} };
var WOOD = 0x6d553c, WOODD = 0x4f3d2c, WOODL = 0x8a6d4b, IRON = 0x38322c, SACK = 0xb9a67e;
function grp(cat, idx) { return cat * 16 + idx; }

/* 车轮：轴沿 X，圆心在原点。r 半径，w 轮辋宽，nsp 辐条数 */
function wheel(G, r, w, nsp, lod, hub) {
  var seg = lod ? 12 : 20, t = r * 0.12, hr = r * 0.13, i, sw = r * 0.045;
  G.push(); G.rz(-PI / 2);
  G.c(WOODD); G.lathe([[r, -w / 2], [r, w / 2]], seg, 0); G.lathe([[r - t, w / 2], [r - t, -w / 2]], seg, 0);
  G.c(WOOD); G.lathe([[r - t, -w / 2], [r, -w / 2]], seg, 0); G.lathe([[r, w / 2], [r - t, w / 2]], seg, 0);
  G.c(WOODD); G.cyl(0, -hub / 2, 0, 0, hub / 2, 0, hr, hr, lod ? 6 : 8, 3);
  G.c(WOODL);
  for (i = 0; i < nsp; i++) { G.push(); G.ry(i * TAU / nsp); G.box(hr * 0.8, -sw * 0.8, -sw, r - t * 0.9, sw * 0.8, sw, 4 | 8 | 16 | 32); G.pop(); }
  G.pop();
}
function sack(G, x, y, z, rx, ry, rz, lod) { G.sphere(x, y, z, rx, ry, rz, lod ? 5 : 7, 4); }
function barrel(G, x, y, z, r, h, lod) { G.push(); G.tr(x, y, z); G.lathe([[r * 0.82, 0], [r, h * 0.5], [r * 0.82, h]], lod ? 6 : 8, 2); G.pop(); }

/* ---------- 独轮车 ---------- */
function buildBarrow(lod) {
  var G = new QM.Geo(1500), R = 0.46, sd, i;
  G.gr(0).sl(0).b(1); G.push(); G.tr(0, R, 0); wheel(G, R, 0.07, 12, lod, 0.3); G.pop();
  G.b(0).c(WOOD);
  for (sd = -1; sd <= 1; sd += 2) {
    G.beam(sd * 0.3, 0.64, -0.7, sd * 0.3, 0.64, 0.95, 0.05, 0.06, 3); G.beam(sd * 0.3, 0.64, -0.7, sd * 0.25, 0.86, -1.5, 0.045, 0.05, 3);   // 车辕和把手
    G.beam(sd * 0.3, 0.64, 0.95, sd * 0.22, 0.72, 1.35, 0.04, 0.045, 3);
    G.c(WOODD); G.beam(sd * 0.3, 0.62, -0.62, sd * 0.3, 0.06, -0.7, 0.045, 0.045, 3);   // 撑脚
    G.c(WOODL); G.box(sd > 0 ? 0.1 : -0.52, 0.66, -0.58, sd > 0 ? 0.52 : -0.1, 0.69, 0.6);   // 两侧货板
    G.c(WOOD); G.box(sd * 0.09 - 0.012, 0.64, -0.5, sd * 0.09 + 0.012, 1.0, 0.5);   // 轮罩侧板
  }
  G.box(-0.1, 0.99, -0.5, 0.1, 1.02, 0.5); G.beam(-0.32, 0.64, -0.6, 0.32, 0.64, -0.6, 0.045, 0.05, 0); G.beam(-0.32, 0.64, 0.62, 0.32, 0.64, 0.62, 0.045, 0.05, 0);
  // 货：1 麻包 2 木桶 3 苫布盖着的一堆
  G.gr(grp(0, 1)).sl(2).c(1, 1, 1);
  for (sd = -1; sd <= 1; sd += 2) { sack(G, sd * 0.31, 0.83, -0.25, 0.2, 0.14, 0.3, lod); sack(G, sd * 0.31, 0.83, 0.28, 0.2, 0.14, 0.28, lod); G.c(0.9, 0.9, 0.9); sack(G, sd * 0.29, 1.06, 0.02, 0.19, 0.13, 0.32, lod); G.c(1, 1, 1); }
  sack(G, 0, 1.2, 0, 0.3, 0.13, 0.36, lod);
  G.gr(grp(0, 2)).sl(0).c(0x7a5f43);
  for (sd = -1; sd <= 1; sd += 2) for (i = -1; i <= 1; i += 2) barrel(G, sd * 0.31, 0.69, i * 0.28, 0.2, 0.5, lod);
  G.gr(grp(0, 3)).sl(2).c(1, 1, 1); G.sphere(0, 0.98, 0.02, 0.56, 0.42, 0.68, lod ? 6 : 9, lod ? 4 : 5);
  if (!lod) { G.sl(0).c(0x54493c); G.cbox(0, 1.12, 0.3, 1.0, 0.012, 0.02); G.cbox(0, 1.12, -0.26, 1.0, 0.012, 0.02); }
  G.gr(0).sl(0).b(0); return G;
}
/* ---------- 席篷牛车 ---------- */
function buildWagon(lod) {
  var G = new QM.Geo(2500), R = 0.8, sd, nu = lod ? 5 : 9;
  G.gr(0).sl(0).b(1);
  for (sd = -1; sd <= 1; sd += 2) { G.push(); G.tr(sd * 0.95, R, 0); wheel(G, R, 0.09, 16, lod, 0.3); G.pop(); }
  G.c(WOODD); G.cyl(-1.0, R, 0, 1.0, R, 0, 0.055, 0.055, 6, 0);
  G.b(0).c(WOOD); G.box(-0.74, 0.98, -1.35, 0.74, 1.08, 1.35);
  G.c(WOODD); G.box(-0.6, 0.84, -0.1, 0.6, 0.98, 0.1);
  for (sd = -1; sd <= 1; sd += 2) {
    G.c(WOOD); G.beam(sd * 0.56, 1.02, 1.3, sd * 0.4, 1.3, 3.55, 0.07, 0.085, 3);   // 辕
    G.c(WOODL); G.box(sd > 0 ? 0.7 : -0.74, 1.08, -1.3, sd > 0 ? 0.74 : -0.7, 1.58, 1.3);   // 厢板
    G.c(WOODD); G.box(sd * 0.72 - 0.035, 1.08, 1.28, sd * 0.72 + 0.035, 1.6, 1.34); G.box(sd * 0.72 - 0.035, 1.08, -1.34, sd * 0.72 + 0.035, 1.6, -1.28);
  }
  G.c(WOODD); G.beam(-0.48, 1.3, 3.5, 0.48, 1.3, 3.5, 0.07, 0.07, 3);
  // 拱形席篷，前后出檐
  G.sl(1).c(1, 1, 1);
  G.grid(nu, 1, function (u, v, o) { var a = PI * u; o[0] = -cos(a) * 0.8; o[1] = 1.56 + sin(a) * 0.78; o[2] = 1.62 - v * 3.24; }, {});
  G.c(0.62, 0.62, 0.62); G.grid(nu, 1, function (u, v, o) { var a = PI * u; o[0] = -cos(a) * 0.77; o[1] = 1.55 + sin(a) * 0.75; o[2] = 1.62 - v * 3.24; }, { flip: true });
  // 前后帘子（各挂半幅）
  G.sl(2).c(1, 1, 1); G.dbl(true); G.quad(-0.7, 1.1, 1.33, 0.05, 1.1, 1.33, 0.05, 2.22, 1.33, -0.7, 1.95, 1.33); G.quad(-0.7, 1.1, -1.33, 0.7, 1.1, -1.33, 0.7, 1.95, -1.33, -0.7, 1.95, -1.33); G.dbl(false);
  if (!lod) { G.sl(0).c(0x54493c); for (sd = -2; sd <= 2; sd++) G.grid(6, 1, function (u, v, o) { var a = PI * u; o[0] = -cos(a) * 0.815; o[1] = 1.56 + sin(a) * 0.795; o[2] = sd * 0.7 + 0.03 - v * 0.06; }, {}); }
  G.gr(0).sl(0).b(0); return G;
}
/* ---------- 平板大车 ---------- */
function buildCart(lod) {
  var G = new QM.Geo(2000), R = 0.62, sd, i;
  G.gr(0).sl(0).b(1);
  for (sd = -1; sd <= 1; sd += 2) { G.push(); G.tr(sd * 0.78, R, 0); wheel(G, R, 0.08, 14, lod, 0.26); G.pop(); }
  G.c(WOODD); G.cyl(-0.82, R, 0, 0.82, R, 0, 0.05, 0.05, 6, 0);
  G.b(0).c(WOODL); G.box(-0.62, 0.78, -1.25, 0.62, 0.86, 1.25);
  G.c(WOODD); G.box(-0.5, 0.67, -0.09, 0.5, 0.78, 0.09);
  for (sd = -1; sd <= 1; sd += 2) {
    G.c(WOOD); G.beam(sd * 0.5, 0.82, 1.2, sd * 0.36, 0.98, 3.0, 0.065, 0.075, 3); G.beam(sd * 0.6, 1.04, -1.22, sd * 0.6, 1.04, 1.22, 0.04, 0.05, 3);
    for (i = -2; i <= 2; i++) G.beam(sd * 0.6, 0.86, i * 0.58, sd * 0.6, 1.04, i * 0.58, 0.035, 0.035, 0);
  }
  G.c(WOODD); G.beam(-0.42, 0.98, 2.95, 0.42, 0.98, 2.95, 0.06, 0.06, 3);
  G.gr(grp(0, 1)).sl(2).c(1, 1, 1);
  for (i = -1; i <= 1; i++) { sack(G, -0.28, 1.0, i * 0.72, 0.28, 0.15, 0.34, lod); sack(G, 0.28, 1.0, i * 0.72, 0.28, 0.15, 0.34, lod); }
  G.c(0.9, 0.9, 0.9); sack(G, 0, 1.25, -0.36, 0.34, 0.15, 0.36, lod); sack(G, 0, 1.25, 0.38, 0.34, 0.15, 0.36, lod); G.c(1, 1, 1); sack(G, 0, 1.47, 0, 0.3, 0.13, 0.36, lod);
  G.gr(grp(0, 2)).sl(0).c(0x7a5f43);
  for (i = -1; i <= 1; i++) { barrel(G, -0.3, 0.86, i * 0.74, 0.27, 0.62, lod); barrel(G, 0.3, 0.86, i * 0.74, 0.27, 0.62, lod); }
  G.gr(grp(0, 3)).sl(2).c(1, 1, 1); G.sphere(0, 1.02, 0, 0.66, 0.62, 1.28, lod ? 6 : 9, lod ? 4 : 5);
  if (!lod) { G.sl(0).c(0x54493c); G.cbox(0, 1.3, 0.6, 1.3, 0.012, 0.02); G.cbox(0, 1.3, -0.6, 1.3, 0.012, 0.02); }
  G.gr(0).sl(0).b(0); return G;
}
/* ---------- 轿子 ---------- */
function buildSedan(lod) {
  var G = new QM.Geo(1500), sd, i, hw = 0.4, hd = 0.47, H = 1.28;
  G.gr(0).sl(0).b(0);
  G.c(WOODD); G.box(-hw, 0, -hd, hw, 0.06, hd);
  for (sd = -1; sd <= 1; sd += 2) {
    for (i = -1; i <= 1; i += 2) { G.c(WOODD); G.box(sd * hw - 0.025, 0, i * hd - 0.025, sd * hw + 0.025, H, i * hd + 0.025); }
    G.c(WOOD); G.box(sd > 0 ? hw - 0.02 : -hw, 0.06, -hd, sd > 0 ? hw : -hw + 0.02, 0.6, hd);    // 侧面下半截木板
    G.c(0xcabd9c); G.box(sd > 0 ? hw - 0.012 : -hw + 0.004, 0.6, -hd, sd > 0 ? hw - 0.004 : -hw + 0.012, H, hd);   // 上半截糊纸的格子窗
    if (!lod) { G.c(WOODD); for (i = -3; i <= 3; i++) G.box(sd * (hw + 0.002) - 0.006, 0.6, i * 0.125 - 0.009, sd * (hw + 0.002) + 0.006, H, i * 0.125 + 0.009);
      for (i = 0; i < 5; i++) G.box(sd * (hw + 0.002) - 0.006, 0.66 + i * 0.13, -hd, sd * (hw + 0.002) + 0.006, 0.678 + i * 0.13, hd); }
    G.c(WOODL); G.cyl(sd * 0.36, 0.9, -1.8, sd * 0.36, 0.9, 1.8, 0.026, 0.026, lod ? 4 : 6, 3);   // 轿杆
    G.c(WOODD); G.cbox(sd * 0.39, 0.9, 0.3, 0.04, 0.08, 0.05); G.cbox(sd * 0.39, 0.9, -0.3, 0.04, 0.08, 0.05);
  }
  G.c(WOOD); G.box(-hw, 0.06, -hd, hw, H, -hd + 0.02); G.box(-hw, 1.02, hd - 0.02, hw, H, hd);
  G.sl(2).c(1, 1, 1); G.dbl(true); G.quad(-hw + 0.03, 0.08, hd + 0.004, hw - 0.03, 0.08, hd + 0.004, hw - 0.03, 1.04, hd + 0.004, -hw + 0.03, 1.04, hd + 0.004); G.dbl(false);
  // 轿顶：四面出檐，中间一个顶子
  G.sl(1).c(1, 1, 1); var e = 0.13, y0 = H, y1 = H + 0.26, t = 0.1;
  G.quad(-hw - e, y0, hd + e, hw + e, y0, hd + e, t, y1, t, -t, y1, t); G.quad(hw + e, y0, -hd - e, -hw - e, y0, -hd - e, -t, y1, -t, t, y1, -t);
  G.quad(hw + e, y0, hd + e, hw + e, y0, -hd - e, t, y1, -t, t, y1, t); G.quad(-hw - e, y0, -hd - e, -hw - e, y0, hd + e, -t, y1, t, -t, y1, -t);
  G.quad(-t, y1, t, t, y1, t, t, y1, -t, -t, y1, -t); G.c(0.6, 0.6, 0.6); G.quad(-hw - e, y0, -hd - e, hw + e, y0, -hd - e, hw + e, y0, hd + e, -hw - e, y0, hd + e);
  G.sl(0).c(WOODD); G.sphere(0, y1 + 0.05, 0, 0.055, 0.07, 0.055, 6, 4);
  G.gr(0).sl(0).b(0); return G;
}
/* ---------- 长橹：支点在原点，橹叶朝 -Z 伸到水里 ---------- */
function buildOar(lod) {
  var G = new QM.Geo(300); G.gr(0).sl(0).b(0).c(WOODL);
  G.cyl(0, 0.34, 1.5, 0, -0.62, -2.7, 0.035, 0.04, lod ? 4 : 6, 1);
  G.c(WOOD); G.push(); G.tr(0, -0.62, -2.7); G.rx(-0.224); G.box(-0.11, -0.022, -2.3, 0.11, 0.022, 0.05); G.pop();
  G.c(WOODD); G.cbox(0, 0.36, 1.5, 0.3, 0.035, 0.035);
  return G;
}

var SK2 = { n: 2, parent: [-1, 0], pivot: [[0, 0, 0], [0, 0, 0]], limbs: [] };
function rollAct(R, wob) { return function (ph, P) { P.ovr[1] = { q: Rig.q.x(TAU * ph), p: [0, R, 0] }; P.e[0] = [0, 0, wob * sin(TAU * ph * 3)]; P.off = [0, 0.006 * sin(TAU * ph * 5), 0]; }; }
V.init = function (scene) {
  var defs = [['barrow', buildBarrow, 0.46, 0.012, 40], ['wagon', buildWagon, 0.8, 0.004, 16], ['cart', buildCart, 0.62, 0.005, 24]], i;
  for (i = 0; i < defs.length; i++) {
    var d = defs[i], sk = { n: 2, parent: [-1, 0], pivot: [[0, 0, 0], [0, d[2], 0]], limbs: [] };
    V.act[d[0]] = { roll: Rig.bake(sk, rollAct(d[2], d[3])) }; V.spec[d[0]] = { R: d[2], stride: TAU * d[2] };
    V.kind[d[0]] = Rig.addKind(d[0], [d[1](0), d[1](1)], d[4], scene);
  }
  V.act.sedan = { carry: Rig.bake(SK2, function (ph, P) { P.off = [0.008 * sin(TAU * ph), 0.014 * cos(2 * TAU * ph + 0.9), 0]; P.e[0] = [0.01 * sin(2 * TAU * ph), 0, 0.012 * sin(TAU * ph)]; }) };
  V.kind.sedan = Rig.addKind('sedan', [buildSedan(0), buildSedan(1)], 16, scene); V.spec.sedan = { stride: 0.8 };
  V.act.oar = { scull: Rig.bake(SK2, function (ph, P) { P.e[0] = [0.05 * sin(2 * TAU * ph), 0.3 * sin(TAU * ph), 0.35 * cos(TAU * ph)]; }) };
  V.kind.oar = Rig.addKind('oar', [buildOar(0)], 40, scene);
};
})();
