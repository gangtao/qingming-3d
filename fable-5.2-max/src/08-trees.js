/* 08-trees.js — 树木：老柳（粗矮歪斜的树干、截头处放射出细枝）、枯枝杂树、灌丛、芦草。
 * 树干和大枝是实体，细枝是线段；线段带风摆权重，由着色器驱动。 */
(function () {
'use strict';
var QM = window.QM, T = QM.T, PAL = QM.PAL, TAU = QM.TAU, sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt;
var Tr = QM.Tr = {};
function norm(v) { var l = sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; }
/* 一根枝条（折线），逐段下垂；返回各节点 */
function shoot(G, p, d, L, n, droop, rng, c0, c1, w0, w1, wig) {
  var x = p[0], y = p[1], z = p[2], dx = d[0], dy = d[1], dz = d[2], i, st = L / n, pts = [[x, y, z]], ca = c0;
  for (i = 0; i < n; i++) {
    var t1 = (i + 1) / n, nx = x + dx * st, ny = y + dy * st, nz = z + dz * st, cb = QM.mix(c0, c1, t1);
    G.line(x, y, z, nx, ny, nz, ca, cb, w0 + (w1 - w0) * i / n, w0 + (w1 - w0) * t1);
    x = nx; y = ny; z = nz; pts.push([x, y, z]); ca = cb;
    dy -= droop; dx += rng.r(-wig, wig); dz += rng.r(-wig, wig); var l = sqrt(dx * dx + dy * dy + dz * dz); dx /= l; dy /= l; dz /= l;
  }
  return pts;
}
Tr.shoot = shoot;

/* 老柳。o: h 干高, r 干粗, lean 倾斜, dir 倾斜方向, crown 枝条长, limbs 大枝数, dens 枝条疏密, seed */
Tr.willow = function (G, o) {
  o = o || {}; var rng = new QM.RNG(o.seed || 1), h = o.h || rng.r(2.4, 3.8), r0 = o.r || rng.r(0.36, 0.56), lean = o.lean === undefined ? rng.r(0.05, 0.35) : o.lean, dir = o.dir === undefined ? rng.r(0, TAU) : o.dir, crown = o.crown || rng.r(4.2, 6.2);
  var lx = sin(dir) * Math.tan(lean), lz = cos(dir) * Math.tan(lean), bark = QM.jit(PAL.trunk, rng, 0.1), i, k, j, ph = rng.r(0, TAU), n = 5, pts = [], rad = [];
  for (i = 0; i <= n; i++) { var t = i / n, y = -0.35 + t * (h + 0.35), wob = 0.16 * r0 / 0.4; pts.push([lx * y * (0.55 + 0.45 * t) + (i > 1 ? rng.r(-wob, wob) : 0), y, lz * y * (0.55 + 0.45 * t) + (i > 1 ? rng.r(-wob, wob) : 0)]); rad.push(r0 * (i === 0 ? 1.55 : i === 1 ? 1.14 : 1 - 0.2 * t + rng.r(-0.05, 0.1))); }
  G.c(bark).t(T.BARK, 1.1, 0.45).w(0, 0); G.tube(pts, rad, 7, 0);
  var top = pts[n]; G.sphere(top[0], top[1] + 0.02, top[2], r0 * 0.95, r0 * 0.66, r0 * 0.95, 6, 4);
  for (i = 0; i < 5; i++) { var kt = rng.r(0.12, 0.9), ka = rng.r(0, TAU), ky = kt * h, kr = r0 * (1 - 0.2 * kt); G.sphere(lx * ky * 0.8 + cos(ka) * kr * 0.8, ky, lz * ky * 0.8 + sin(ka) * kr * 0.8, r0 * 0.3, r0 * 0.36, r0 * 0.3, 5, 3); }
  var heads = [[top[0], top[1] + r0 * 0.3, top[2], 0, 1, 0]], nl = o.limbs === undefined ? rng.i(3, 5) : o.limbs, a0 = rng.r(0, TAU);
  for (i = 0; i < nl; i++) {
    var az = a0 + i * TAU / Math.max(1, nl) + rng.r(-0.5, 0.5), el = rng.r(0.4, 1.0), L = rng.r(0.9, 2.0) * (h / 3), dx = cos(el) * sin(az), dy = sin(el), dz = cos(el) * cos(az);
    var sy = h * rng.r(0.62, 0.94), s = [lx * sy * 0.9, sy, lz * sy * 0.9], m = [s[0] + dx * L * 0.5 + rng.r(-0.15, 0.15), s[1] + dy * L * 0.5 + rng.r(0, 0.25), s[2] + dz * L * 0.5 + rng.r(-0.15, 0.15)], e = [s[0] + dx * L, s[1] + dy * L + 0.2, s[2] + dz * L];
    G.tube([s, m, e], [r0 * 0.55, r0 * 0.4, r0 * 0.3], 5, 0); G.sphere(e[0], e[1], e[2], r0 * 0.42, r0 * 0.34, r0 * 0.42, 5, 3);
    heads.push([e[0], e[1], e[2], dx, dy * 0.6, dz]);
  }
  /* 树冠：截头处先分出几根上扬的小枝（实体，画里是深色的骨架），每根枝头再成把地散出细条，
   * 一把细条大致朝同一方向，先扬后垂——原画里的柳条就是这样一把一把梳出来的。 */
  var cTw = QM.jit(PAL.twig, rng, 0.1), cTip = QM.mix(PAL.twig, PAL.willow, 0.72), cLeaf = QM.jit(PAL.willow, rng, 0.1), cLeaf2 = QM.jit(PAL.willowPale, rng, 0.1), dens = o.dens === undefined ? 1 : o.dens, leaf = o.leaf === undefined ? 0.8 : o.leaf;
  var cBr = QM.mix(bark, PAL.twig, 0.5), tips = [];
  function fan(tp, bd, sc) {
    var nt = Math.max(3, Math.round(rng.i(6, 9) * dens)), hl = sqrt(bd[0] * bd[0] + bd[2] * bd[2]) || 1, px = -bd[2] / hl, pz = bd[0] / hl, q, jj;
    for (q = 0; q < nt; q++) {
      var sp2 = (q / (nt - 1) - 0.5) * 1.5 + rng.r(-0.12, 0.12), up = rng.r(-0.05, 0.5), dd = norm([bd[0] + px * sp2, bd[1] * 0.55 + 0.12 + up, bd[2] + pz * sp2]);
      G.w(0.06, ph + rng.r(-0.7, 0.7));
      var pp = shoot(G, tp, dd, crown * rng.r(0.26, 0.44) * sc, 5, rng.r(0.24, 0.42), rng, cTw, cTip, 0.06, 0.5, 0.04);
      for (jj = 2; jj <= 5; jj++) if (rng.chance(leaf * 0.8)) shoot(G, pp[jj], norm([dd[0] * 0.35 + rng.r(-0.25, 0.25), rng.r(-1, -0.5), dd[2] * 0.35 + rng.r(-0.25, 0.25)]), rng.r(0.3, 0.75), 2, 0.12, rng, cLeaf, cLeaf2, 0.2 + jj * 0.06, 0.75, 0.08);
    }
  }
  for (k = 0; k < heads.length; k++) {
    var hd = heads[k], nb = k === 0 ? rng.i(3, 4) : rng.i(2, 3), b0 = rng.r(0, TAU);
    for (i = 0; i < nb; i++) {
      az = b0 + i * TAU / nb + rng.r(-0.45, 0.45); el = rng.r(0.5, 1.2);
      var bd = norm([cos(el) * sin(az) + hd[3] * 0.9, sin(el) + hd[4] * 0.5, cos(el) * cos(az) + hd[5] * 0.9]), Lb = crown * rng.r(0.17, 0.27), br = r0 * rng.r(0.15, 0.2);
      var b1 = [hd[0] + bd[0] * Lb * 0.5 + rng.r(-0.1, 0.1), hd[1] + bd[1] * Lb * 0.5 + rng.r(0, 0.14), hd[2] + bd[2] * Lb * 0.5 + rng.r(-0.1, 0.1)], b2 = [hd[0] + bd[0] * Lb, hd[1] + bd[1] * Lb * 0.92, hd[2] + bd[2] * Lb];
      G.c(cBr).t(T.BARK, 2.2, 0.8).w(0, 0); G.tube([[hd[0], hd[1], hd[2]], b1, b2], [br, br * 0.66, br * 0.34], 3, 0);
      fan(b2, bd, 1);
      if (rng.chance(0.8)) { // 分一个杈
        var fa = az + rng.sign() * rng.r(0.6, 1.1), fd = norm([sin(fa) * 0.9 + bd[0] * 0.4, rng.r(0.25, 0.7), cos(fa) * 0.9 + bd[2] * 0.4]), Lf = Lb * rng.r(0.55, 0.8), f2 = [b1[0] + fd[0] * Lf, b1[1] + fd[1] * Lf, b1[2] + fd[2] * Lf];
        G.c(cBr).t(T.BARK, 2.2, 0.8).w(0, 0); G.tube([b1, f2], [br * 0.5, br * 0.26], 3, 0);
        fan(f2, fd, 0.85);
      }
    }
  }
  G.w(0, 0);
};

/* 枯枝杂树。o: h 高, r 干粗, depth 分枝层数, buds 是否带嫩芽, spread 张开程度, seed */
Tr.bare = function (G, o) {
  o = o || {}; var rng = new QM.RNG(o.seed || 2), h = o.h || rng.r(5, 8), r0 = o.r || (h * 0.021 + 0.05), maxD = o.depth === undefined ? 3 : o.depth, spread = o.spread || 0.75, ph = rng.r(0, TAU);
  var pale = o.pale === undefined ? 0.2 : o.pale, bark = QM.mix(QM.jit(PAL.trunkDark, rng, 0.1), PAL.silk, pale), cTw = QM.mix(QM.jit(PAL.twig, rng, 0.1), PAL.silk, pale * 0.8), cTw2 = QM.mix(cTw, PAL.silk, 0.25), cBud = QM.jit(o.budCol || PAL.willowPale, rng, 0.1), buds = o.buds, lean = o.lean || 0, dir = o.dir || 0;
  function grow(p, d, len, r, depth, w) {
    var segs = depth === 0 ? 4 : 3, pts = [p], rad = [r], i, q = p, dd = d.slice(), dirs = [];
    for (i = 0; i < segs; i++) { var wg = depth === 0 ? 0.1 : 0.24; dd = norm([dd[0] + rng.r(-wg, wg), dd[1] + rng.r(-0.1, 0.2), dd[2] + rng.r(-wg, wg)]); q = [q[0] + dd[0] * len / segs, q[1] + dd[1] * len / segs, q[2] + dd[2] * len / segs]; pts.push(q); rad.push(r * (1 - 0.5 * (i + 1) / segs)); dirs.push(dd.slice()); }
    var w1 = w + 0.12 * (1 + depth * 0.5);
    if (r > 0.045) { G.c(bark).t(T.BARK, 1.1, 0.45).w(0, 0); G.tube(pts, rad, depth === 0 ? 7 : 5, 0); }
    else { G.w(0, ph + rng.r(-0.5, 0.5)); for (i = 0; i < segs; i++) G.line(pts[i][0], pts[i][1], pts[i][2], pts[i + 1][0], pts[i + 1][1], pts[i + 1][2], depth > 2 ? cTw2 : cTw, depth > 2 ? cTw2 : cTw, w + (w1 - w) * i / segs, w + (w1 - w) * (i + 1) / segs); }
    if (depth >= maxD) { if (buds) for (i = 1; i <= segs; i++) { var b = pts[i]; G.line(b[0], b[1], b[2], b[0] + rng.r(-0.12, 0.12), b[1] + rng.r(0.02, 0.16), b[2] + rng.r(-0.12, 0.12), cBud, cBud, w1, w1); } return; }
    for (i = depth === 0 ? 2 : 1; i <= segs; i++) {
      var nc = i === segs ? 2 : (rng.chance(0.75) ? 1 : 2), c;
      for (c = 0; c < nc; c++) { var az = rng.r(0, TAU), sp = spread * rng.r(0.7, 1.25), base = dirs[i - 1], cd = norm([base[0] + cos(az) * sp, base[1] + rng.r(-0.1, 0.5) * sp, base[2] + sin(az) * sp]);
        grow(pts[i], cd, len * rng.r(0.52, 0.72), rad[i] * 0.66, depth + 1, w + (w1 - w) * i / segs); }
    }
  }
  G.c(bark).t(T.BARK, 1.1, 0.45).w(0, 0); G.cyl(0, -0.35, 0, 0, 0.32, 0, r0 * 1.6, r0 * 1.0, 7, 0);
  grow([0, 0.3, 0], norm([sin(dir) * lean, 1, cos(dir) * lean]), h * 0.55, r0, 0, 0);
  G.w(0, 0);
};

/* 灌丛：从地面丛生的细枝 */
Tr.shrub = function (G, o) {
  o = o || {}; var rng = new QM.RNG(o.seed || 3), h = o.h || rng.r(0.8, 1.6), n = o.n || rng.i(7, 12), i, c0 = QM.jit(PAL.twig, rng, 0.1), c1 = QM.jit(o.col || PAL.willow, rng, 0.1), ph = rng.r(0, TAU), rad = o.rad || 0.5;
  for (i = 0; i < n; i++) { var az = rng.r(0, TAU), rr = rng.r(0, rad), el = rng.r(0.7, 1.4); G.w(0, ph + rng.r(-0.5, 0.5));
    var sp = shoot(G, [cos(az) * rr * 0.4, -0.05, sin(az) * rr * 0.4], norm([cos(az) * cos(el), sin(el), sin(az) * cos(el)]), h * rng.r(0.6, 1.1), 3, 0.08, rng, c0, c1, 0, 0.3, 0.12);
    if (rng.chance(0.7)) shoot(G, sp[2], norm([rng.r(-1, 1), rng.r(0.3, 1), rng.r(-1, 1)]), h * 0.35, 2, 0.1, rng, c1, c1, 0.2, 0.4, 0.1); }
  G.w(0, 0);
};
/* 芦草丛 */
Tr.reeds = function (G, o) {
  o = o || {}; var rng = new QM.RNG(o.seed || 4), h = o.h || rng.r(0.5, 1.1), n = o.n || rng.i(6, 10), i, c0 = QM.jit(o.col0 || 0x6d6240, rng, 0.1), c1 = QM.jit(o.col || PAL.grass, rng, 0.12), ph = rng.r(0, TAU), rad = o.rad || 0.35;
  for (i = 0; i < n; i++) { var az = rng.r(0, TAU), rr = rng.r(0, rad), x = cos(az) * rr, z = sin(az) * rr, tx = x + cos(az) * h * rng.r(0.1, 0.5), tz = z + sin(az) * h * rng.r(0.1, 0.5), hh = h * rng.r(0.6, 1.1);
    G.w(0, ph + rng.r(-0.5, 0.5)); G.line(x, -0.05, z, (x + tx) / 2, hh * 0.6, (z + tz) / 2, c0, c1, 0, 0.25); G.line((x + tx) / 2, hh * 0.6, (z + tz) / 2, tx, hh, tz, c1, c1, 0.25, 0.6); }
  G.w(0, 0);
};
/* 树桩 */
Tr.stump = function (G, o) { o = o || {}; var rng = new QM.RNG(o.seed || 5), r = o.r || 0.3, h = o.h || 0.6; G.c(QM.jit(PAL.trunk, rng, 0.1)).t(T.BARK, 1.1, 0.45).w(0, 0); G.cyl(0, -0.3, 0, 0, h, 0, r * 1.3, r * 0.9, 7, 2); };
})();
