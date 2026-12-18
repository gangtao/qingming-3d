/* 11-landmarks.js — 地标：虹桥、表木、护城河平桥、小板桥、城门城楼、彩楼欢门。
 * 位置都取自原画（02-world.js 里的 BRIDGE / MOATBRIDGE / GATE），桥面登记成“台面”，行人会走上去。 */
(function () {
'use strict';
var QM = window.QM, T = QM.T, PAL = QM.PAL, B = QM.B, Pr = QM.Pr, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, sqrt = Math.sqrt, pow = Math.pow;
var Lm = QM.Lm = {};

/* 栏杆：沿折线 pts [[x,y,z]...] 立望柱，架上中下三道横杆。o: h 高, col, x 交叉撑, bal 竖棂, cap 柱头 */
function railing(G, pts, o) {
  o = o || {}; var h = o.h || 1.0, col = o.col !== undefined ? o.col : PAL.wood, i, k;
  G.t(T.WOOD, 1.5, 0.5, true);
  for (i = 0; i < pts.length; i++) { var p = pts[i]; G.c(col); G.box(p[0] - 0.06, p[1] - 0.06, p[2] - 0.06, p[0] + 0.06, p[1] + h + 0.1, p[2] + 0.06, 63 - 8); if (o.cap) { G.c(QM.mul(col, 0.75)); G.cbox(p[0], p[1] + h + 0.15, p[2], 0.18, 0.1, 0.18); } }
  G.c(col);
  for (i = 0; i < pts.length - 1; i++) {
    var a = pts[i], b = pts[i + 1];
    G.beam(a[0], a[1] + h, a[2], b[0], b[1] + h, b[2], 0.075, 0.075, 0); G.beam(a[0], a[1] + h * 0.52, a[2], b[0], b[1] + h * 0.52, b[2], 0.05, 0.05, 0); G.beam(a[0], a[1] + 0.12, a[2], b[0], b[1] + 0.12, b[2], 0.05, 0.06, 0);
    G.det(true);
    if (o.x) { G.beam(a[0], a[1] + 0.14, a[2], b[0], b[1] + h * 0.5, b[2], 0.03, 0.03, 0); G.beam(a[0], a[1] + h * 0.5, a[2], b[0], b[1] + 0.14, b[2], 0.03, 0.03, 0); }
    if (o.bal) { var nb = max(1, Math.round(sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[2] - a[2]) * (b[2] - a[2])) / 0.28)); for (k = 1; k < nb; k++) { var t = k / nb, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; G.box(x - 0.015, y + h * 0.52, z - 0.015, x + 0.015, y + h, z + 0.015, 63 - 12); } }
    G.det(false);
  }
}
Lm.railing = railing;

/* 表木：桥头的高杆，顶上十字横木，立一只鹤 */
Lm.biaomu = function (G, h) {
  h = h || 8.2; G.c(PAL.woodDark).t(T.WOOD, 1.5, 0.4, true); G.cyl(0, -0.4, 0, 0, h, 0, 0.11, 0.07, 7, 2);
  G.box(-0.16, 0, -0.16, 0.16, 0.5, 0.16, 63 - 12);
  G.beam(-0.75, h - 0.9, 0, 0.75, h - 0.9, 0, 0.07, 0.07); G.beam(0, h - 0.9, -0.75, 0, h - 0.9, 0.75, 0.07, 0.07);
  G.c(0xd8d0bb).t(T.PLAIN); G.sphere(0, h + 0.34, 0, 0.1, 0.1, 0.21, 6, 4);
  G.beam(0, h + 0.38, 0.14, 0, h + 0.66, 0.3, 0.04, 0.04); G.c(PAL.dark); G.beam(0, h + 0.66, 0.3, 0, h + 0.6, 0.48, 0.025, 0.025); G.beam(0, h, 0, 0, h + 0.27, 0, 0.02, 0.02, 0);
};

/* ---------- 虹桥：木拱桥。桥面是一道连到两岸的弧，桥下是并排的拱骨和横木 ---------- */
Lm.rainbowBridge = function () {
  var Bd = QM.BRIDGE, sx = QM.ux(Bd.s[0]), sz = QM.vz(Bd.s[1]), nx = QM.ux(Bd.n[0]), nz = QM.vz(Bd.n[1]);
  var L = sqrt((nx - sx) * (nx - sx) + (nz - sz) * (nz - sz)), ax = (nx - sx) / L, az = (nz - sz) / L, cx = (sx + nx) / 2, cz = (sz + nz) / 2, hl = L / 2, hw = Bd.width / 2, yaw = Math.atan2(-az, ax), xa = Bd.span / 2;
  var yS = QM.H(sx, sz) + 0.03, yN = QM.H(nx, nz) + 0.03, rise = Bd.top - (yS + yN) / 2, i, s, k;
  function dy(x) { var q = 1 - x * x / (hl * hl); return yS + (yN - yS) * (x / hl + 1) / 2 + (q > 0 ? rise * pow(q, 1.5) : 0); }
  function under(x) { var kx = x / xa; return dy(x) - 0.8 - 0.5 * kx * kx; }
  QM.addDeck({ cx: cx, cz: cz, ax: ax, az: az, hl: hl, hw: hw, fn: function (t) { return dy(t * hl) + 0.06; } });
  var R = Lm.RB = { cx: cx, cz: cz, yaw: yaw, hl: hl, hw: hw, xa: xa, dy: dy, under: under, ax: ax, az: az };
  /* 桥上本地坐标（x 沿桥向北，z 朝观者一侧）→ 世界坐标 */
  R.pt = function (x, z, yo) { return [cx + ax * x - az * z, dy(x) + 0.06 + (yo || 0), cz + az * x + ax * z]; };
  var G = QM.S(cx); G.push(); G.tr(cx, 0, cz); G.ry(yaw);
  var xs = []; for (i = 0; i <= 5; i++) xs.push(-hl + (hl - xa) * i / 5); for (i = 1; i <= 20; i++) xs.push(-xa + 2 * xa * i / 20); for (i = 1; i <= 5; i++) xs.push(xa + (hl - xa) * i / 5);
  // 桥面
  G.c(0xb29a74).t(T.EARTH, 0.4, 0.4);
  G.grid(30, 4, function (u, v, o) { var x = (u * 2 - 1) * hl, z = (v * 2 - 1) * hw; o[0] = x; o[2] = z; o[1] = dy(x) + 0.06 - 0.05 * (2 * v - 1) * (2 * v - 1); }, { flip: true, uvU: 2 * hl, uvV: 2 * hw });
  // 两侧的桥帮
  for (s = -1; s <= 1; s += 2) for (i = 0; i < xs.length - 1; i++) {
    var x0 = xs[i], x1 = xs[i + 1], z = s * hw, t0 = dy(x0) + 0.13, t1 = dy(x1) + 0.13, inA = abs((x0 + x1) / 2) < xa, b0 = inA ? under(x0) : -1.2, b1 = inA ? under(x1) : -1.2;
    if (inA) G.c(PAL.wood).t(T.WOOD, 0.7, 0.7); else G.c(PAL.stone).t(T.STONE, 0.5, 0.5);
    if (s > 0) G.quad(x0, b0, z, x1, b1, z, x1, t1, z, x0, t0, z); else G.quad(x1, b1, z, x0, b0, z, x0, t0, z, x1, t1, z);
    G.c(inA ? PAL.wood : PAL.stone); G.beam(x0, dy(x0) + 0.06, s * (hw - 0.08), x1, dy(x1) + 0.06, s * (hw - 0.08), 0.16, 0.16, 0);
    if (inA) { // 拱骨外沿的一道厚边
      var zz = s * (hw + 0.07), l0 = under(x0) + 0.44, l1 = under(x1) + 0.44; G.c(PAL.woodDark).t(T.WOOD, 0.7, 0.7);
      if (s > 0) { G.quad(x0, b0 - 0.05, zz, x1, b1 - 0.05, zz, x1, l1, zz, x0, l0, zz); G.quad(x0, l0, zz, x1, l1, zz, x1, l1, z, x0, l0, z); G.quad(x0, b0 - 0.05, z, x1, b1 - 0.05, z, x1, b1 - 0.05, zz, x0, b0 - 0.05, zz); }
      else { G.quad(x1, b1 - 0.05, zz, x0, b0 - 0.05, zz, x0, l0, zz, x1, l1, zz); G.quad(x1, l1, zz, x0, l0, zz, x0, l0, z, x1, l1, z); G.quad(x1, b1 - 0.05, z, x0, b0 - 0.05, z, x0, b0 - 0.05, zz, x1, b1 - 0.05, zz); }
    }
  }
  // 桥底：并排的拱骨
  G.c(QM.mul(QM.rgb(PAL.wood), 0.78)).t(T.WOOD, 0.5, 0.5);
  G.grid(14, 30, function (u, v, o) { var x = (u * 2 - 1) * xa; o[0] = x; o[2] = (v * 2 - 1) * (hw - 0.01); o[1] = under(x) + 0.1 * abs(sin(v * 15 * PI)); }, { uvU: 2 * xa, uvV: 2 * hw });
  // 横木，两头露在桥帮外
  G.c(PAL.woodDark).t(T.WOOD, 1.5, 0.4, true);
  for (k = -3; k <= 3; k++) { var xb = k * xa * 0.27, yb = under(xb) - 0.08; G.cyl(xb, yb, -hw - 0.3, xb, yb, hw + 0.3, 0.17, 0.17, 7, 3); }
  // 两岸石砌桥台
  G.c(PAL.stone).t(T.STONE, 0.5, 0.5);
  for (s = -1; s <= 1; s += 2) { var xw = s * xa, yt = under(xw) + 0.2;
    if (s > 0) G.quad(xw, -2.2, -hw, xw, -2.2, hw, xw, yt, hw, xw, yt, -hw); else G.quad(xw, -2.2, hw, xw, -2.2, -hw, xw, yt, -hw, xw, yt, hw);
  }
  // 栏杆
  for (s = -1; s <= 1; s += 2) { var pts = [], np = Math.round((2 * hl - 1.0) / 1.3); for (i = 0; i <= np; i++) { var x = -hl + 0.5 + (2 * hl - 1.0) * i / np; pts.push([x, dy(x) + 0.12, s * (hw - 0.09)]); } railing(G, pts, { h: 1.02, x: true }); }
  G.pop();
  // 四根表木立在桥台边的岸上
  for (s = -1; s <= 1; s += 2) for (k = -1; k <= 1; k += 2) { var p = R.pt(s * (xa + 1.3), k * (hw + 0.9)), gy = QM.H(p[0], p[2]); G.push(); G.tr(p[0], gy, p[2]); G.ry(yaw + k * 0.6); Lm.biaomu(G, 8.4 - (k < 0 ? 0.6 : 0)); G.pop(); }
  QM.paint.shadow(R.pt(-xa - 1.5, 0)[0], R.pt(-xa - 1.5, 0)[2], 5, hw * 2 + 1.5, yaw, 0.28, 2.2); QM.paint.shadow(R.pt(xa + 1.5, 0)[0], R.pt(xa + 1.5, 0)[2], 5, hw * 2 + 1.5, yaw, 0.28, 2.2);
  return R;
};

/* ---------- 护城河上的平桥：木桩木梁，桥面略拱，两边栏杆 ---------- */
Lm.moatBridge = function () {
  var M = QM.MOATBRIDGE, x0 = QM.ux(M.u0), x1 = QM.ux(M.u1), z0 = QM.vz(M.v0), z1 = QM.vz(M.v1), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hl = (x1 - x0) / 2, hw = (z1 - z0) / 2, i, s, k;
  var yL = QM.H(x0 - 0.2, cz) + 0.03, yR = QM.H(x1 + 0.2, cz) + 0.03, cam = 0.5;
  function dy(x) { var t = x / hl, q = 1 - t * t; return yL + (yR - yL) * (t + 1) / 2 + (q > 0 ? cam * q : 0); }
  QM.addDeck({ cx: cx, cz: cz, ax: 1, az: 0, hl: hl, hw: hw, fn: function (t) { return dy(t * hl) + 0.05; } });
  var R = Lm.MB = { cx: cx, cz: cz, hl: hl, hw: hw, dy: dy }; R.pt = function (x, z, yo) { return [cx + x, dy(x) + 0.05 + (yo || 0), cz + z]; };
  var G = QM.S(cx); G.push(); G.tr(cx, 0, cz);
  G.c(0xa48a66).t(T.WOOD, 0.8, 0.8);
  G.grid(12, 2, function (u, v, o) { var x = (u * 2 - 1) * hl; o[0] = x; o[2] = (v * 2 - 1) * hw; o[1] = dy(x) + 0.05; }, { flip: true, uvU: 2 * hl, uvV: 2 * hw });
  var N = 12;
  for (s = -1; s <= 1; s += 2) for (i = 0; i < N; i++) { var xa = -hl + 2 * hl * i / N, xb = -hl + 2 * hl * (i + 1) / N, z = s * hw; G.c(PAL.wood).t(T.WOOD, 0.8, 0.8);
    if (s > 0) G.quad(xa, dy(xa) - 0.3, z, xb, dy(xb) - 0.3, z, xb, dy(xb) + 0.07, z, xa, dy(xa) + 0.07, z); else G.quad(xb, dy(xb) - 0.3, z, xa, dy(xa) - 0.3, z, xa, dy(xa) + 0.07, z, xb, dy(xb) + 0.07, z); }
  G.c(QM.mul(QM.rgb(PAL.wood), 0.7)); G.grid(6, 1, function (u, v, o) { var x = (u * 2 - 1) * hl; o[0] = x; o[2] = (v * 2 - 1) * hw; o[1] = dy(x) - 0.3; }, { uvU: 2 * hl, uvV: 2 * hw });
  // 木桩和帽梁
  G.c(PAL.woodDark).t(T.WOOD, 1.5, 0.4, true);
  for (k = -1; k <= 1; k++) { var xp = k * hl * 0.5, yp = dy(xp) - 0.42; G.beam(xp, yp, -hw - 0.25, xp, yp, hw + 0.25, 0.24, 0.24); for (i = 0; i < 5; i++) G.cyl(xp, -2.4, -hw + 0.4 + (2 * hw - 0.8) * i / 4, xp, yp, -hw + 0.4 + (2 * hw - 0.8) * i / 4, 0.15, 0.13, 6, 0); }
  for (s = -1; s <= 1; s += 2) { var pts = [], np = 9; for (i = 0; i <= np; i++) { var x = -hl + 0.15 + (2 * hl - 0.3) * i / np; pts.push([x, dy(x) + 0.05, s * (hw - 0.1)]); }
    pts.unshift([-hl - 0.9, dy(-hl) + 0.02, s * (hw + 0.7)]); pts.push([hl + 0.9, dy(hl) + 0.02, s * (hw + 0.7)]); railing(G, pts, { h: 1.0, bal: true, cap: true }); }
  G.pop(); return R;
};

/* ---------- 郊外小溪上的板桥 ---------- */
Lm.plankBridge = function (a, b, w) {
  var x0 = QM.ux(a[0]), z0 = QM.vz(a[1]), x1 = QM.ux(b[0]), z1 = QM.vz(b[1]), L = sqrt((x1 - x0) * (x1 - x0) + (z1 - z0) * (z1 - z0)), ax = (x1 - x0) / L, az = (z1 - z0) / L, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hl = L / 2, hw = (w || 1.8) / 2, i, s;
  var ya = QM.H(x0, z0) + 0.04, yb = QM.H(x1, z1) + 0.04;
  function dy(x) { var t = x / hl; return ya + (yb - ya) * (t + 1) / 2 + 0.14 * max(0, 1 - t * t); }
  QM.addDeck({ cx: cx, cz: cz, ax: ax, az: az, hl: hl, hw: hw, fn: function (t) { return dy(t * hl) + 0.05; } });
  var G = QM.S(cx); G.push(); G.tr(cx, 0, cz); G.ry(Math.atan2(-az, ax));
  G.c(0xa58c66).t(T.WOOD, 0.8, 0.8); var N = 6;
  for (i = 0; i < N; i++) { var xa = -hl + 2 * hl * i / N, xb = -hl + 2 * hl * (i + 1) / N; G.beam(xa, dy(xa) - 0.01, 0, xb, dy(xb) - 0.01, 0, 2 * hw, 0.12, 0); }
  G.c(PAL.woodDark).t(T.WOOD, 1.5, 0.4, true);
  for (s = -1; s <= 1; s += 2) { G.beam(-hl - 0.3, dy(-hl) - 0.16, s * (hw - 0.2), hl + 0.3, dy(hl) - 0.16, s * (hw - 0.2), 0.2, 0.2); for (i = -1; i <= 1; i += 2) G.cyl(i * hl * 0.55, -1.8, s * (hw - 0.15), i * hl * 0.55, dy(0) - 0.2, s * (hw - 0.15), 0.1, 0.09, 5, 0);
    var pts = []; for (i = 0; i <= 3; i++) { var x = -hl + 0.2 + (2 * hl - 0.4) * i / 3; pts.push([x, dy(x), s * (hw - 0.06)]); } railing(G, pts, { h: 0.8 }); }
  G.pop();
};

/* ---------- 夯土墙（城门两侧长满树的土城）：沿折线扫一个梯形断面 ---------- */
function rampart(G, pts) {   // pts: [[x, z, 高, 底半宽, 顶半宽], ...]
  var n = pts.length, S = [], i, k;
  for (i = 0; i < n; i++) { var a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = sqrt(tx * tx + tz * tz) || 1, px = -tz / l, pz = tx / l, p = pts[i];
    S.push([[p[0] - px * p[3], -0.6, p[1] - pz * p[3]], [p[0] - px * p[4], p[2], p[1] - pz * p[4]], [p[0] + px * p[4], p[2] + 0.12, p[1] + pz * p[4]], [p[0] + px * p[3], -0.6, p[1] + pz * p[3]]]); }
  for (i = 0; i < n - 1; i++) for (k = 0; k < 3; k++) { var A = S[i], C = S[i + 1];
    if (k === 1) G.c(QM.mix(QM.rgb(PAL.rammed), QM.rgb(PAL.grass), 0.45)).t(T.EARTH, 0.3, 0.3); else G.c(PAL.rammed).t(T.EARTH, 0.25, 0.5);
    G.quad(A[k + 1][0], A[k + 1][1], A[k + 1][2], A[k][0], A[k][1], A[k][2], C[k][0], C[k][1], C[k][2], C[k + 1][0], C[k + 1][1], C[k + 1][2]); }
  var E = S[n - 1]; G.c(PAL.rammed).t(T.EARTH, 0.25, 0.5); G.quad(E[3][0], E[3][1], E[3][2], E[0][0], E[0][1], E[0][2], E[1][0], E[1][1], E[1][2], E[2][0], E[2][1], E[2][2]);
}
Lm.rampart = rampart;

/* ---------- 城门：砖砌城台、排叉柱门洞、平座上的木构城楼、台后的马道 ---------- */
Lm.gate = function () {
  var Gt = QM.GATE, ex = QM.ux(Gt.e[0]), ez = QM.vz(Gt.e[1]), dx = Gt.dir[0], dz = Gt.dir[1], len = Gt.len, cx = ex - dx * len / 2, cz = ez - dz * len / 2, yaw = Math.atan2(dx, dz);
  var y0 = QM.H(ex, ez), H = 8.4, hx = 8.5, hz = len / 2, bt = 0.7, G = QM.S(cx), i, k, s, sg;
  var ow = 2.3, oc = 1.3, oh1 = 5.2, oh2 = 7.0, rng = new QM.RNG(1127);
  var R = Lm.GT = { cx: cx, cz: cz, y: y0, yaw: yaw, H: H, hx: hx, hz: hz };
  R.pt = function (x, y, z) { return [cx + dz * x + dx * z, y0 + y, cz - dx * x + dz * z]; };
  G.push(); G.tr(cx, y0, cz); G.ry(yaw);
  function zf(y) { return hz - bt * y / H; } function xf(y) { return hx - bt * y / H; }
  var BR = 0.85;
  // 城台前后两面（挖出门洞）
  for (sg = 1; sg >= -1; sg -= 2) {
    var poly = function (pts) { var b = [], j; for (j = 0; j < pts.length; j++) b.push(G.v(pts[j][0], pts[j][1], sg * zf(pts[j][1]), 0, bt / H, sg, pts[j][0], pts[j][1])); for (j = 1; j < pts.length - 1; j++) { if (sg > 0) G.f(b[0], b[j], b[j + 1]); else G.f(b[0], b[j + 1], b[j]); } };
    G.c(PAL.brick).t(T.BRICK, BR, BR);
    poly([[-xf(-0.6), -0.6], [-ow, -0.6], [-ow, H], [-xf(H), H]]); poly([[ow, -0.6], [xf(-0.6), -0.6], [xf(H), H], [ow, H]]);
    poly([[-ow, oh1], [-oc, oh2], [-oc, H], [-ow, H]]); poly([[oc, oh2], [ow, oh1], [ow, H], [oc, H]]); poly([[-oc, oh2], [oc, oh2], [oc, H], [-oc, H]]);
    // 门框：立颊、斜撑、门额
    G.c(PAL.woodRed).t(T.WOOD, 1, 0.5);
    for (s = -1; s <= 1; s += 2) { G.beam(s * (ow + 0.16), 0, sg * (zf(0) + 0.07), s * (ow + 0.16), oh1 + 0.1, sg * (zf(oh1) + 0.07), 0.34, 0.16, 0); G.beam(s * (ow + 0.16), oh1 + 0.1, sg * (zf(oh1) + 0.07), s * (oc + 0.1), oh2 + 0.18, sg * (zf(oh2) + 0.07), 0.34, 0.16, 0); }
    G.beam(-oc - 0.35, oh2 + 0.2, sg * (zf(oh2) + 0.07), oc + 0.35, oh2 + 0.2, sg * (zf(oh2) + 0.07), 0.16, 0.4);
  }
  // 城台两端和台顶
  G.c(PAL.brick).t(T.BRICK, BR, BR);
  G.quad(xf(-0.6), -0.6, zf(-0.6), xf(-0.6), -0.6, -zf(-0.6), xf(H), H, -zf(H), xf(H), H, zf(H)); G.quad(-xf(-0.6), -0.6, -zf(-0.6), -xf(-0.6), -0.6, zf(-0.6), -xf(H), H, zf(H), -xf(H), H, -zf(H));
  G.c(QM.mul(QM.rgb(PAL.brick), 1.08)).t(T.BRICK, 0.4, 0.8); G.quad(-xf(H), H, zf(H), xf(H), H, zf(H), xf(H), H, -zf(H), -xf(H), H, -zf(H));
  // 门洞里面：砖壁 + 排叉柱
  G.c(QM.mul(QM.rgb(PAL.brick), 0.8)).t(T.BRICK, BR, BR);
  G.quad(ow, 0, -zf(0), ow, 0, zf(0), ow, oh1, zf(oh1), ow, oh1, -zf(oh1)); G.quad(-ow, 0, zf(0), -ow, 0, -zf(0), -ow, oh1, -zf(oh1), -ow, oh1, zf(oh1));
  G.c(QM.mul(QM.rgb(PAL.woodDark), 0.85)).t(T.WOOD, 1, 0.5);
  G.quad(ow, oh1, -zf(oh1), ow, oh1, zf(oh1), oc, oh2, zf(oh2), oc, oh2, -zf(oh2)); G.quad(-ow, oh1, zf(oh1), -ow, oh1, -zf(oh1), -oc, oh2, -zf(oh2), -oc, oh2, zf(oh2));
  G.quad(-oc, oh2, -zf(oh2), oc, oh2, -zf(oh2), oc, oh2, zf(oh2), -oc, oh2, zf(oh2));
  G.c(PAL.woodRed).t(T.WOOD, 1.5, 0.4, true);
  for (k = 0; k < 9; k++) { var zk = -3.6 + 7.2 * k / 8;
    for (s = -1; s <= 1; s += 2) { G.cyl(s * (ow - 0.13), 0, zk, s * (ow - 0.13), oh1, zk, 0.12, 0.11, 6, 0); G.beam(s * (ow - 0.13), oh1, zk, s * (oc - 0.03), oh2 - 0.1, zk, 0.2, 0.2, 0); }
    G.beam(-oc, oh2 - 0.11, zk, oc, oh2 - 0.11, zk, 0.2, 0.22, 0); }
  for (s = -1; s <= 1; s += 2) G.beam(s * (ow - 0.13), oh1, -3.7, s * (ow - 0.13), oh1, 3.7, 0.2, 0.2);
  // 两扇敞开的城门，贴在门洞壁上，钉着门钉
  for (s = -1; s <= 1; s += 2) { G.c(0x6b3f33).t(T.WOOD, 0.8, 0.8); G.box(s * (ow - 0.3) - 0.06, 0.06, 1.55, s * (ow - 0.3) + 0.06, 5.0, 3.75);
    G.det(true); G.c(PAL.dark).t(T.PLAIN); for (i = 0; i < 5; i++) for (k = 0; k < 4; k++) G.cbox(s * (ow - 0.37), 0.7 + i * 0.95, 1.85 + k * 0.55, 0.03, 0.09, 0.09); G.det(false); }
  // 马道：城台西南端通到地面的砖砌礓礤坡道，两边有栏杆
  var run = 10.5, rw = 2.1, xt = -xf(H) + 0.25;
  G.c(PAL.brick).t(T.BRICK, BR, BR); G.extrude([[xt - run, -0.6], [xt, -0.6], [xt, H], [xt - run, 0]], -rw, rw, 3, true);
  for (s = -1; s <= 1; s += 2) { var rp = []; for (i = 0; i <= 8; i++) rp.push([xt - run * i / 8, H * (1 - i / 8) + 0.02, s * (rw - 0.1)]); railing(G, rp, { h: 1.0, x: true }); }
  // 台顶西南角的平台栏杆
  var yT = H + 0.01, xe = -xf(H) + 0.12, ze = zf(H) - 0.12;
  railing(G, [[-4.6, yT, ze], [-6.2, yT, ze], [xe, yT, ze], [xe, yT, rw + 0.15]], { h: 1.0, bal: true, cap: true }); railing(G, [[-4.6, yT, -ze], [-6.2, yT, -ze], [xe, yT, -ze], [xe, yT, -rw - 0.15]], { h: 1.0, bal: true, cap: true });
  // 城楼：平座（斗拱层 + 楼板 + 栏杆），五间楼身，庑殿顶
  var tx = 1.25, tw = 10.5, td = 5.4, bo = 0.95;
  G.push(); G.tr(tx, H, 0);
  G.c(QM.mul(QM.rgb(PAL.woodRed), 0.8)).t(T.LATTICE, 1.4, 1.4); G.box(-tw / 2 - bo + 0.25, 0, -td / 2 - bo + 0.25, tw / 2 + bo - 0.25, 0.5, td / 2 + bo - 0.25, 63 - 12);
  G.c(PAL.wood).t(T.WOOD, 1, 1); G.box(-tw / 2 - bo, 0.5, -td / 2 - bo, tw / 2 + bo, 0.66, td / 2 + bo);
  var bx = tw / 2 + bo - 0.1, bz = td / 2 + bo - 0.1, rr = [], nbx = 8, nbz = 4;
  for (i = 0; i <= nbx; i++) rr.push([-bx + 2 * bx * i / nbx, 0.66, bz]); for (i = 1; i <= nbz; i++) rr.push([bx, 0.66, bz - 2 * bz * i / nbz]); for (i = 1; i <= nbx; i++) rr.push([bx - 2 * bx * i / nbx, 0.66, -bz]); for (i = 1; i < nbz; i++) rr.push([-bx, 0.66, -bz + 2 * bz * i / nbz]);
  railing(G, rr.slice(0, rr.length - 1), { h: 0.95, bal: true, cap: true, col: PAL.woodRed }); railing(G, [rr[rr.length - 1], [-bx, 0.66, 0.9]], { h: 0.95, bal: true, cap: true, col: PAL.woodRed }); railing(G, [[-bx, 0.66, -0.9], rr[rr.length - 2]], { h: 0.95, bal: true, col: PAL.woodRed });
  G.push(); G.tr(0, 0.66, 0);
  var C = B.palette({ woodCol: PAL.woodRed, wood2Col: PAL.woodRed }, rng);
  B.house(G, { w: tw, d: td, h: 3.3, bays: 5, plat: 0, roof: 'hip', rise: 2.7, ov: 1.55, front: ['lattice', 'lattice', 'open', 'lattice', 'lattice'], back: ['lattice', 'lattice', 'open', 'lattice', 'lattice'], left: 'lattice', right: 'lattice', wen: 1, up: 0.5, C: C, seed: 77 });
  G.c(QM.mul(QM.rgb(PAL.woodRed), 0.78)).t(T.LATTICE, 1.4, 1.4); G.box(-tw / 2 - 0.2, 2.9, -td / 2 - 0.2, tw / 2 + 0.2, 3.28, td / 2 + 0.2, 63 - 12);
  G.push(); G.tr(-tw / 2 - 0.03, 0, 0); G.ry(-PI / 2); B.panel(G, 'door', -0.75, 0.75, 2.9, C, rng); G.pop();
  // 楼上的大鼓
  G.c(0x8b5a44).t(T.WOOD, 1, 1); G.push(); G.tr(1.2, 1.25, 0); G.rz(PI / 2); G.lathe([[0.62, -0.5], [0.76, 0], [0.62, 0.5]], 10, 0); G.c(0xd6cbac).t(T.PLAIN); G.disc(0, 0.5, 0, 0.62, 10, 1); G.disc(0, -0.5, 0, 0.62, 10, -1); G.pop();
  G.c(PAL.woodDark).t(T.WOOD, 1, 1); for (s = -1; s <= 1; s += 2) { G.beam(1.2 + s * 0.4, 0, -0.55, 1.2 + s * 0.4, 0.75, -0.3, 0.08, 0.08); G.beam(1.2 + s * 0.4, 0, 0.55, 1.2 + s * 0.4, 0.75, 0.3, 0.08, 0.08); }
  G.pop();
  // 楼西南头的木梯，下到台顶
  G.push(); G.tr(-tw / 2 - bo, 0, 0); G.ry(-PI / 2); Pr.steps(G, 1.7, 4, 0.165, 0.3, PAL.wood); G.pop();
  G.pop();
  // 东北一侧接着一段长满树的土城
  rampart(G, [[hx - 0.5, 0, 6.6, 4.3, 2.2], [13.5, 0, 5.6, 4.0, 1.8], [19.3, -1.7, 4.0, 3.4, 1.2], [24.7, -4.3, 2.2, 2.6, 0.5]]);
  G.pop();
  QM.paint.shadow(cx + dz * 0.6 - dx * 1.2, cz - dx * 0.6 - dz * 1.2 + 0.8, 2 * hx + 3, len + 4, yaw, 0.34, 2.6);
  QM.count.buildings++;
  return R;
};

/* ---------- 彩楼欢门：酒店门前用杆子绑扎的高架子，挂彩帛、绣球 ----------
 * 本地坐标：正面朝 +Z，底在 y=0。o: w 宽, h 顶高, d 进深, n 间数, y1 首层横杆高, prof(t) 立面轮廓 */
Lm.cailou = function (G, o) {
  var w = o.w, h = o.h || 9, d = o.d === undefined ? 1.5 : o.d, n = o.n || max(2, Math.round(w / 1.15)), y1 = o.y1 || 2.9, dl = o.dl || 1.08, rng = new QM.RNG(o.seed || 9), i, k, s;
  var prof = o.prof || function (t) { return 0.6 + 0.4 * (1 - abs(t)); }, hs = [], xs = [], cols = o.cols || [0x86949a, 0xa26f5e, 0xcfc3a2, 0x979d84];
  for (i = 0; i <= n; i++) { xs.push(-w / 2 + w * i / n); hs.push(max(y1 + 0.5, h * prof(2 * i / n - 1))); }
  G.c(0x8f7650).t(T.WOOD, 1.5, 0.4, true);
  for (s = 0; s < 2; s++) { var z = -s * d;
    for (i = 0; i <= n; i++) G.cyl(xs[i], 0, z, xs[i] + rng.r(-0.04, 0.04), hs[i] + 0.35, z, 0.06, 0.045, 5, 0);
    for (i = 0; i < n; i++) { var hm = min(hs[i], hs[i + 1]);
      for (k = 0; y1 + k * dl <= hm + 0.01; k++) G.beam(xs[i] - 0.12, y1 + k * dl, z, xs[i + 1] + 0.12, y1 + k * dl, z, 0.07, 0.07, 0);
      G.beam(xs[i], hs[i], z, xs[i + 1], hs[i + 1], z, 0.07, 0.07, 0);
      if (s === 0) { G.det(true); for (k = 1; y1 + (k + 1) * dl <= hm + 0.01; k++) { var ya = y1 + k * dl, yb = ya + dl; if ((i + k) & 1) G.beam(xs[i], ya, z, xs[i + 1], yb, z, 0.04, 0.04, 0); else G.beam(xs[i], yb, z, xs[i + 1], ya, z, 0.04, 0.04, 0); } G.det(false); }
    }
    if (d < 0.05) break;
  }
  if (d >= 0.05) for (i = 0; i <= n; i++) for (k = 0; y1 + k * dl <= hs[i] + 0.01; k++) G.beam(xs[i], y1 + k * dl, 0.1, xs[i], y1 + k * dl, -d - 0.1, 0.06, 0.06, 3);
  // 彩帛：挂在横杆下的布帷，随风摆
  function hang(xa, xb, yT, len, zz, col, ph) { var a, b, c, e, sgn; G.c(col).t(T.CLOTH, 1.5, 1.5);
    for (sgn = 1; sgn >= -1; sgn -= 2) { G.w(0.2, ph); a = G.v(xa, yT - len, zz, 0, 0, sgn, xa, yT - len); b = G.v(xb, yT - len * 0.82, zz, 0, 0, sgn, xb, yT - len); G.w(0, 0); c = G.v(xb, yT, zz, 0, 0, sgn, xb, yT); e = G.v(xa, yT, zz, 0, 0, sgn, xa, yT); if (sgn > 0) { G.f(a, b, c); G.f(a, c, e); } else { G.f(a, c, b); G.f(a, e, c); } } }
  for (i = 0; i < n; i++) { hang(xs[i] + 0.04, xs[i + 1] - 0.04, y1 - 0.04, 0.62, 0.05, cols[i % cols.length], i * 1.7);
    var hm2 = min(hs[i], hs[i + 1]); if (y1 + 2 * dl <= hm2) hang(xs[i] + 0.04, xs[i + 1] - 0.04, y1 + 2 * dl - 0.04, 0.5, 0.05, cols[(i + 2) % cols.length], i * 2.3 + 1); }
  // 绣球和垂下的花穗
  G.det(true);
  for (i = 1; i < n; i += 2) { var yy = min(hs[i], y1 + dl) - 0.02; G.c(PAL.dark).t(T.PLAIN); G.box(xs[i] - 0.01, yy - 0.45, 0.09, xs[i] + 0.01, yy, 0.11, 3 + 48); G.c(cols[(i >> 1) % 2 ? 1 : 0]); G.sphere(xs[i], yy - 0.6, 0.1, 0.17, 0.17, 0.17, 6, 4); G.c(cols[2]); G.box(xs[i] - 0.03, yy - 1.05, 0.08, xs[i] + 0.03, yy - 0.76, 0.12, 63 - 4); }
  G.det(false);
  // 顶上挑出的杆头扎一束
  G.c(cols[1]).t(T.CLOTH, 1, 1); var im = n >> 1; G.sphere(xs[im], hs[im] + 0.45, 0, 0.16, 0.2, 0.16, 6, 4);
  return { w: w, h: h, d: d };
};
})();
