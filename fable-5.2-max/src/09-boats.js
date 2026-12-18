/* 09-boats.js — 汴河上的船：漕船（两头上翘的方头船身、拱形席篷、舵楼、大舵、可放倒的人字桅）、客船、小船
 * 船的本地坐标：+Z 朝船头，X 为船宽，y=0 是水线，原点在船中。船上没有帆。 */
(function () {
'use strict';
var QM = window.QM, T = QM.T, PAL = QM.PAL, PI = Math.PI, abs = Math.abs, pow = Math.pow, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min;
var Bt = QM.Boat = {};

function mkHull(o) {
  var L = o.L, hb = o.B / 2, dr = o.draft === undefined ? 0.8 : o.draft, fb = o.fb === undefined ? 0.8 : o.fb, su = o.sternUp === undefined ? 1.2 : o.sternUp, bu = o.bowUp === undefined ? 0.8 : o.bowUp, ew = o.endW === undefined ? 0.5 : o.endW, bul = o.bul === undefined ? 0.42 : o.bul;
  var H = { L: L, hb: hb, bul: bul, nu: o.nu || (L > 12 ? 16 : 10) };
  H.z = function (t) { return (t - 0.5) * L; };
  H.b = function (t) { var e = abs(2 * t - 1); return hb * (1 - (1 - ew) * pow(e, 2.6)) * (1 - 0.08 * t); };
  H.k = function (t) { var e = abs(2 * t - 1); return -dr + (dr + 0.5 * (t < 0.5 ? su : bu)) * pow(e, 3.0); };
  H.s = function (t) { return fb + su * pow(max(0, 1 - t), 3.2) + bu * pow(max(0, t), 3.6); };
  H.dk = function (t) { return H.s(t) - bul; };
  H.xq = function (t, q) { return H.b(t) * (1 - pow(1 - q, 2.4)); };
  H.yq = function (t, q) { var k = H.k(t); return k + (H.s(t) - k) * pow(q, 1.7); };
  H.xd = function (t) { var k = H.k(t), s = H.s(t), q = pow(max(0, (s - bul - k) / (s - k)), 1 / 1.7); return H.b(t) * (1 - pow(1 - q, 2.4)) - 0.07; };
  return H;
}
Bt.mkHull = mkHull;

function hull(G, H, C) {
  var nu = H.nu, nv = 5, s, i, j;
  // 外壳
  G.c(C.hull).t(T.WOOD, 0.33, 1.5);
  for (s = -1; s <= 1; s += 2) (function (s) { G.grid(nu, nv, function (u, v, out) { out[0] = s * H.xq(u, v); out[1] = H.yq(u, v); out[2] = H.z(u); }, { flip: s > 0, uvU: H.L, uvV: 1 }); })(s);
  // 首尾封板
  for (var e = 0; e < 2; e++) {
    var t = e, z = H.z(t), yc = (H.k(t) + H.s(t)) / 2, pr = null, pl = null; G.c(C.hull2).t(T.WOOD, 0.5, 1.2);
    for (j = 0; j <= nv; j++) { var q = j / nv, x = H.xq(t, q), y = H.yq(t, q);
      if (pr) { if (e) { G.tri(0, yc, z, pr[0], pr[1], z, x, y, z); G.tri(0, yc, z, -x, y, z, -pr[0], pr[1], z); } else { G.tri(0, yc, z, x, y, z, pr[0], pr[1], z); G.tri(0, yc, z, -pr[0], pr[1], z, -x, y, z); } }
      pr = [x, y]; }
    if (e) G.tri(0, yc, z, pr[0], pr[1], z, -pr[0], pr[1], z); else G.tri(0, yc, z, -pr[0], pr[1], z, pr[0], pr[1], z);
    void pl;
  }
  // 舷墙内侧、甲板
  G.c(C.hullIn).t(T.WOOD, 0.33, 1.5);
  for (i = 0; i < nu; i++) { var t0 = i / nu, t1 = (i + 1) / nu, z0 = H.z(t0), z1 = H.z(t1);
    for (s = -1; s <= 1; s += 2) { var xb0 = s * (H.b(t0) - 0.08), xb1 = s * (H.b(t1) - 0.08), xd0 = s * H.xd(t0), xd1 = s * H.xd(t1);
      if (s > 0) G.quad(xd0, H.dk(t0), z0, xd1, H.dk(t1), z1, xb1, H.s(t1), z1, xb0, H.s(t0), z0); else G.quad(xd1, H.dk(t1), z1, xd0, H.dk(t0), z0, xb0, H.s(t0), z0, xb1, H.s(t1), z1); } }
  G.c(C.deck).t(T.WOOD, 0.8, 0.6, true);
  G.grid(nu, 2, function (u, v, out) { out[0] = (2 * v - 1) * H.xd(u); out[1] = H.dk(u); out[2] = H.z(u); }, { uvU: H.L, uvV: H.hb * 2 });
  // 舷边压条与护舷大㯭
  G.c(C.wale).t(T.WOOD, 0.5, 0.5);
  for (s = -1; s <= 1; s += 2) { var pts = [], p2 = []; for (i = 0; i <= nu; i++) { t = i / nu; pts.push([s * (H.b(t) - 0.04), H.s(t) - 0.02, H.z(t)]); p2.push([s * (H.xq(t, 0.72) + 0.03), H.yq(t, 0.72) - 0.06, H.z(t)]); }
    QM.B.sweep(G, pts, 0.16, 0.09, 3); QM.B.sweep(G, p2, 0.12, 0.13, 3); }
  // 肋头钉帽一排（细节）
  G.det(true); G.c(C.wale);
  for (s = -1; s <= 1; s += 2) for (i = 1; i < nu * 2; i++) { t = i / (nu * 2); G.cbox(s * (H.xq(t, 0.9) + 0.02), H.yq(t, 0.9), H.z(t), 0.05, 0.3, 0.07); }
  G.det(false);
}

/* 船舱：沿船身的一段，两侧矮墙 + 拱顶（席篷）或微拱的板顶。返回 {top(t,x)} 供放人 */
function cabin(G, H, ta, tb, C, o) {
  var wallH = o.wallH, inset = o.inset === undefined ? 0.18 : o.inset, n = max(2, Math.round((tb - ta) * H.L / 1.5)), mat = o.roof === 'mat', m = mat ? 8 : 5, i, s, ov = o.ov || 0, k;
  var xa = function (t) { return max(0.3, H.xd(t) - inset); }, y0 = function (t) { return o.flat !== undefined ? o.flat : H.dk(t); }, rz = function (t) { return o.rise === undefined ? xa(t) * 0.78 : o.rise; };
  G.c(mat ? C.mat : C.roof).t(mat ? T.MAT : T.WOOD, mat ? 1.3 : 0.4, mat ? 1.3 : 1.2);
  G.grid(n, m, function (u, v, out) { var t = ta + (tb - ta) * u, a = v * PI, r = xa(t) + ov; out[0] = r * cos(a); out[1] = y0(t) + wallH + rz(t) * sin(a); out[2] = H.z(t) + (u === 0 ? -ov : u === 1 ? ov : 0); }, { flip: true, uvU: (tb - ta) * H.L, uvV: mat ? 3.4 : 1 });
  if (o.open) { G.c(QM.mul(mat ? C.mat : C.roof, 0.5)).t(T.PLAIN, 1, 1); G.grid(n, m, function (u, v, out) { var t = ta + (tb - ta) * u, a = v * PI, r = xa(t) - 0.05; out[0] = r * cos(a); out[1] = y0(t) + wallH + (rz(t) - 0.05) * sin(a); out[2] = H.z(t); }, { uvU: 1, uvV: 1 }); }
  if (mat) { // 压篷的竹箍
    G.c(QM.mul(C.mat, 0.7)).t(T.PLAIN, 1, 1);
    for (i = 0; i <= n; i++) { var t = ta + (tb - ta) * i / n, pts = []; for (k = 0; k <= 8; k++) { var a = k / 8 * PI; pts.push([(xa(t) + 0.03) * cos(a), y0(t) + wallH + (rz(t) + 0.03) * sin(a), H.z(t)]); } G.tube(pts, 0.035, 4, 0); }
  }
  // 两侧矮墙
  for (i = 0; i < n; i++) { var t0 = ta + (tb - ta) * i / n, t1 = ta + (tb - ta) * (i + 1) / n, z0 = H.z(t0), z1 = H.z(t1);
    for (s = -1; s <= 1; s += 2) {
      var bands = o.win && wallH > 0.9 ? [[0, 0.32, 0], [0.32, 0.86, 1], [0.86, 1, 0]] : [[0, 1, 0]];
      for (k = 0; k < bands.length; k++) { var ya = bands[k][0] * wallH, yb = bands[k][1] * wallH, x0 = s * xa(t0), x1 = s * xa(t1);
        if (bands[k][2]) G.c(C.win).t(o.win === 'bars' ? T.BARS : T.LATTICE, 1.5, 1.5); else G.c(C.cab).t(T.WOOD, 0.5, 1.2, true);
        if (s > 0) G.quad(x1, y0(t1) + ya, z1, x0, y0(t0) + ya, z0, x0, y0(t0) + yb, z0, x1, y0(t1) + yb, z1); else G.quad(x0, y0(t0) + ya, z0, x1, y0(t1) + ya, z1, x1, y0(t1) + yb, z1, x0, y0(t0) + yb, z0); }
    } }
  // 两端山面
  for (var e = 0; e < 2; e++) {
    if (o.ends !== undefined && !(o.ends & (e + 1))) continue;
    t = e ? tb : ta; var z = H.z(t), r = xa(t), yb0 = y0(t), yc = yb0 + wallH * 0.5, poly = [[r, yb0]];
    for (k = 0; k <= m; k++) { a = k / m * PI; poly.push([r * cos(a), yb0 + wallH + rz(t) * sin(a)]); } poly.push([-r, yb0]);
    G.c(C.cab).t(T.WOOD, 0.5, 1.2, true);
    for (k = 0; k < poly.length - 1; k++) { if (e) G.tri(0, yc, z, poly[k][0], poly[k][1], z, poly[k + 1][0], poly[k + 1][1], z); else G.tri(0, yc, z, poly[k + 1][0], poly[k + 1][1], z, poly[k][0], poly[k][1], z); }
    if (e) G.tri(0, yc, z, -r, yb0, z, r, yb0, z); else G.tri(0, yc, z, r, yb0, z, -r, yb0, z);
    var dw = min(0.5, r * 0.45), dh = min(1.6, wallH + rz(t) * 0.55), zz = z + (e ? 0.02 : -0.02); G.c(C.dark).t(T.PLAIN, 1, 1);
    if (e) G.quad(-dw, yb0 + 0.08, zz, dw, yb0 + 0.08, zz, dw, yb0 + dh, zz, -dw, yb0 + dh, zz); else G.quad(dw, yb0 + 0.08, zz, -dw, yb0 + 0.08, zz, -dw, yb0 + dh, zz, dw, yb0 + dh, zz);
  }
  return { ta: ta, tb: tb, top: function (t, xf) { var r = xa(t), x = (xf || 0) * r; return [x, y0(t) + wallH + rz(t) * Math.sqrt(max(0, 1 - (xf || 0) * (xf || 0))), H.z(t)]; } };
}

/* 人字桅：两根杆子在顶上相交，桅脚铰接在船舷内侧，可以向船尾放倒。ang=0 直立，PI/2 放平 */
function mast(G, H, tm, C, o) {
  var z = H.z(tm), xm = max(0.5, H.xd(tm) - 0.2), y0 = (o.base === undefined ? H.dk(tm) : o.base), h = o.h, ang = o.ang || 0, i, s;
  G.push(); G.tr(0, y0, z); G.rx(-ang);
  G.c(C.spar).t(T.WOOD, 1.5, 0.4, true);
  for (s = -1; s <= 1; s += 2) G.cyl(s * xm, 0, 0, s * 0.1, h, 0, 0.12, 0.075, 6, 2);
  G.cyl(0, h - 0.5, 0, 0, h + 0.55, 0, 0.07, 0.05, 5, 2); G.beam(-0.55, h - 0.25, 0, 0.55, h - 0.25, 0, 0.09, 0.09);
  G.det(true); for (i = 1; i < 8; i++) { var f = i / 8, xx = xm + (0.1 - xm) * f; G.beam(-xx, h * f, 0, xx, h * f, 0, 0.05, 0.05, 0); } G.det(false);
  G.pop();
  var apex = [0, y0 + h * cos(ang), z - h * sin(ang)], rope = QM.rgb(0x54483a);
  if (o.stays !== false && ang < 0.35) { for (s = -1; s <= 1; s += 2) { var tb2 = 0.94, ts = 0.1; G.line(apex[0], apex[1], apex[2], s * H.b(tb2) * 0.7, H.s(tb2), H.z(tb2), rope, rope, 0, 0); G.line(apex[0], apex[1], apex[2], s * H.b(ts) * 0.8, H.s(ts), H.z(ts), rope, rope, 0, 0); G.line(apex[0], apex[1], apex[2], s * H.b(tm) * 0.98, H.s(tm), H.z(tm - 0.12), rope, rope, 0, 0); } }
  return apex;
}

/* 大舵：悬在船尾的平衡舵，舵杆穿过尾楼，上有舵柄 */
function rudder(G, H, C, o) {
  var z0 = H.z(0), ys = H.s(0), sc = (o && o.sc) || 1, top = ys + 0.9;
  G.c(C.hull2).t(T.WOOD, 0.5, 1.4, true); G.dbl(true);
  G.quad(0, -1.25 * sc, z0 - 1.5 * sc, 0, -1.25 * sc, z0 + 0.7 * sc, 0, 0.5 * sc, z0 + 0.45 * sc, 0, 0.5 * sc, z0 - 1.25 * sc); G.dbl(false);
  G.c(C.wale).t(T.WOOD, 1.5, 0.4, true); G.cyl(0, -1.2 * sc, z0 - 0.3, 0, top, z0 - 0.3, 0.1, 0.09, 6, 2);
  G.beam(0.03, -0.9 * sc, z0 - 1.45 * sc, 0.03, -0.9 * sc, z0 + 0.65 * sc, 0.05, 0.1); G.beam(-0.03, -0.2 * sc, z0 - 1.35 * sc, -0.03, -0.2 * sc, z0 + 0.55 * sc, 0.05, 0.1);
  G.beam(0, top - 0.1, z0 - 0.3, 0, top - 0.25, z0 + 2.4 * sc, 0.09, 0.1);
}

function palette(o, rng) {
  var hull = QM.jit(o.hullCol || 0x7b6248, rng, 0.08), mat = QM.jit(PAL.mat, rng, 0.07);
  return { hull: hull, hull2: QM.mul(hull, 0.88), hullIn: QM.mul(hull, 0.8), deck: QM.jit(0x8c7354, rng, 0.06), wale: QM.mul(hull, 0.62), mat: mat, roof: QM.jit(0x846b4d, rng, 0.06), cab: QM.jit(0x735a42, rng, 0.06), win: QM.rgb(0x9b8a6c), dark: QM.rgb(0x2e251d), spar: QM.jit(0x6a5540, rng, 0.06) };
}

/* 整船。o.type: cargo 漕船 | passenger 客船 | small 小船 | sampan 舢板；o.mast: 'up'|'down'|'tilt'|undefined；o.L, o.B, o.seed, o.load(0..1 吃水) */
Bt.build = function (G, o) {
  var rng = new QM.RNG(o.seed || 1), type = o.type || 'cargo', C = palette(o, rng), v0 = G.n, info = { type: type, cabins: [] }, H, c, i;
  var load = o.load === undefined ? 0.5 : o.load;
  if (type === 'cargo' || type === 'passenger') {
    var L = o.L || 22, Bm = o.B || L * 0.27;
    H = mkHull({ L: L, B: Bm, draft: 0.8 + 0.4 * load, fb: 1.55 - 0.5 * load, sternUp: 1.5, bowUp: 1.0, endW: 0.52 });
    hull(G, H, C);
    if (type === 'cargo') {
      c = cabin(G, H, 0.3, 0.76, C, { wallH: 0.8, roof: 'mat', inset: 0.25, open: true }); info.cabins.push(c);
      c = cabin(G, H, 0.07, 0.27, C, { wallH: 1.6, roof: 'plank', rise: 0.34, inset: 0.12, win: 'bars', ov: 0.18 }); info.cabins.push(c);
    } else {
      c = cabin(G, H, 0.27, 0.8, C, { wallH: 1.55, roof: 'plank', rise: 0.3, inset: 0.3, win: 'lattice', ov: 0.22 }); info.cabins.push(c);
      c = cabin(G, H, 0.06, 0.25, C, { wallH: 1.9, roof: 'plank', rise: 0.34, inset: 0.12, win: 'bars', ov: 0.2 }); info.cabins.push(c);
      // 舱顶的凉棚架和栏杆
      G.c(C.spar).t(T.WOOD, 1.5, 0.4, true);
      for (i = 0; i <= 5; i++) { var t = 0.3 + 0.47 * i / 5; for (var s = -1; s <= 1; s += 2) { var p = c0top(info.cabins[0], t, s * 0.86); G.cyl(p[0], p[1] - 0.1, p[2], p[0], p[1] + 0.75, p[2], 0.035, 0.03, 4, 0); } }
      for (s = -1; s <= 1; s += 2) { var pa = c0top(info.cabins[0], 0.3, s * 0.86), pb = c0top(info.cabins[0], 0.77, s * 0.86); G.beam(pa[0], pa[1] + 0.72, pa[2], pb[0], pb[1] + 0.72, pb[2], 0.05, 0.05); }
    }
    rudder(G, H, C, { sc: 1.25 });
    // 船头：绞盘、系缆桩、锚
    var tb = 0.9, zb = H.z(tb), yd = H.dk(tb); G.c(C.spar).t(T.WOOD, 1.5, 0.4, true);
    G.box(-0.75, yd, zb - 0.1, -0.6, yd + 0.85, zb + 0.1); G.box(0.6, yd, zb - 0.1, 0.75, yd + 0.85, zb + 0.1); G.cyl(-0.7, yd + 0.6, zb, 0.7, yd + 0.6, zb, 0.14, 0.14, 6, 3);
    G.det(true); for (i = 0; i < 4; i++) { var a = i * PI / 4; G.beam(-0.95, yd + 0.6 + sin(a) * 0.5, zb + cos(a) * 0.5, -0.95, yd + 0.6 - sin(a) * 0.5, zb - cos(a) * 0.5, 0.045, 0.045); } G.det(false);
    G.box(-0.12, H.dk(0.965), H.z(0.965) - 0.12, 0.12, H.dk(0.965) + 0.7, H.z(0.965) + 0.12);
    G.c(C.wale); G.beam(H.b(0.97) * 0.6, H.s(0.97) + 0.1, H.z(0.97), H.b(0.97) * 0.6 + 0.2, H.s(0.97) - 1.3, H.z(0.99) + 0.25, 0.1, 0.1); G.beam(H.b(0.97) * 0.6 - 0.35, H.s(0.97) - 1.15, H.z(0.99) + 0.2, H.b(0.97) * 0.6 + 0.75, H.s(0.97) - 1.15, H.z(0.99) + 0.3, 0.09, 0.09);
    if (o.mast) info.apex = mast(G, H, o.mastT || 0.58, C, { h: o.mastH || L * 0.62, ang: o.mast === 'down' ? 1.32 : o.mast === 'tilt' ? (o.mastAng || 0.7) : 0, base: info.cabins[0].top(o.mastT || 0.58, 0.95)[1] - 0.2 });
    if (o.sacks) { G.c(QM.jit(0xa5916b, rng, 0.06)).t(T.CLOTH, 1, 1); for (i = 0; i < o.sacks; i++) { var ts = 0.8 + rng.r(0, 0.07), xs = rng.r(-0.9, 0.9); G.sphere(xs, H.dk(ts) + 0.2 + (i % 3) * 0.22, H.z(ts), 0.38, 0.2, 0.26, 5, 3); } }
  } else {
    var Ls = o.L || (type === 'sampan' ? 5.5 : 8.5), Bs = o.B || (type === 'sampan' ? 1.5 : 2.1);
    H = mkHull({ L: Ls, B: Bs, draft: 0.32, fb: 0.42, sternUp: 0.45, bowUp: 0.5, endW: 0.42, bul: 0.2, nu: 8 });
    hull(G, H, C);
    if (type === 'small' && o.awn !== false) { c = cabin(G, H, 0.32, 0.68, C, { wallH: 0.2, roof: 'mat', inset: 0.08, open: true, rise: 0.85, ends: 0 }); info.cabins.push(c); }
    G.c(C.deck).t(T.WOOD, 0.8, 0.6); for (i = 1; i <= 3; i++) { t = 0.15 + i * 0.2; if (type === 'small' && t > 0.3 && t < 0.7) continue; G.box(-H.xd(t), H.dk(t) + 0.12, H.z(t) - 0.12, H.xd(t), H.dk(t) + 0.17, H.z(t) + 0.12); }
  }
  info.H = H;
  /* 给人物定位用：甲板上一点（xf 为 -1..1 的横向位置） */
  info.deck = function (t, xf) { return [H.xd(t) * (xf || 0), H.dk(t), H.z(t)]; };
  info.rail = function (t, side) { return [side * (H.b(t) - 0.2), H.dk(t), H.z(t)]; };
  // 吃水线以下压暗（湿）
  var P = G.P, Cc = G.C, wy = QM.WATER_Y;
  for (i = v0; i < G.n; i++) { var f = 0.66 + 0.34 * QM.smooth(wy - 0.05, wy + 0.35, P[i * 3 + 1]); Cc[i * 3] *= f; Cc[i * 3 + 1] *= f; Cc[i * 3 + 2] *= f; }
  return info;
};
function c0top(c, t, xf) { return c.top(t, xf); }

/* 把一条船放进世界：u,v 为船中在原画上的位置，heading 船头朝向（弧度，0 朝 +Z，PI/2 朝 +X）。返回船对象 */
QM.placeBoat = function (o) {
  var x = o.x !== undefined ? o.x : QM.ux(o.u), z = o.z !== undefined ? o.z : QM.vz(o.v), hd = o.heading || 0, big = !o.type || o.type === 'cargo' || o.type === 'passenger';
  var id = QM.addBoat(x, z, hd, o.amp === undefined ? (big ? 0.6 : 1.6) : o.amp), G = QM.S(x), wy = QM.WATER_Y + (o.dy || 0);
  G.sl(id); G.push(); G.tr(x, wy, z); G.ry(hd);
  var info = Bt.build(G, o);
  G.pop(); G.sl(0);
  var ch = Math.cos(hd), sh = Math.sin(hd);
  var boat = { id: id, x: x, z: z, y: wy, heading: hd, info: info, o: o,
    /* 船本地坐标 → 世界坐标 */
    w: function (p) { return [x + p[0] * ch + p[2] * sh, wy + p[1], z - p[0] * sh + p[2] * ch]; } };
  (QM.boatList || (QM.boatList = [])).push(boat);
  return boat;
};
})();
