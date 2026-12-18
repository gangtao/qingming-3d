/* 07-buildings.js — 建筑零件：屋面（悬山、歇山、庑殿、茅草、腰檐）、木构架、墙与门窗、台基、凉棚、篱墙
 * 约定：房屋本地坐标 X 为面阔，Z 为进深，正面朝 +Z，原点在地面中心。 */
(function () {
'use strict';
var QM = window.QM, T = QM.T, PAL = QM.PAL, PI = Math.PI, abs = Math.abs, sqrt = Math.sqrt, min = Math.min, max = Math.max, pow = Math.pow, floor = Math.floor;
var B = QM.B = {};
var RS = 0.27;                       // 瓦垄间距（米）
var A3 = [0, 0, 0], B3 = [0, 0, 0], C3 = [0, 0, 0], D3 = [0, 0, 0], N3 = [0, 0, 0];

function yTile(rise) { return function (v) { return rise * pow(max(0, 1 - v), 1.32); }; }
function yThatch(rise) { return function (v) { return rise * (1 - pow(max(0, v), 1.4)); }; }
B.yTile = yTile; B.yThatch = yThatch;

/* 一片屋面。本地坐标：上边在 z=0，檐口在 z=run；上边半宽 at，檐口半宽 ab；
 * 高度 = yf(v)，v 从 v0 到 v1；c0 为两端生起，c1 为翼角起翘。 */
function slope(G, o) {
  var at = o.at, ab = o.ab, run = o.run, v0 = o.v0 || 0, v1 = o.v1 === undefined ? 1 : o.v1, yf = o.yf, c0 = o.c0 || 0, c1 = o.c1 || 0, th = o.th, tile = o.tile;
  var nv = o.nv || 4, nu = o.nu || (ab > 3.4 ? 6 : 4), W = nu + 1, H = nv + 1, i, j, q;
  var sl = sqrt(run * run + pow(yf(v0) - yf(v1), 2));
  function P(x, vp, out) {
    var hw = at + (ab - at) * vp, e = hw > 1e-6 ? min(1, abs(x) / hw) : 0;
    out[0] = x; out[1] = yf(v0 + (v1 - v0) * vp) + c0 * pow(e, 2.5) + c1 * e * e * e * vp * vp; out[2] = run * vp;
  }
  function Nr(x, vp, out) {
    P(x - 0.05, vp, A3); P(x + 0.05, vp, B3); P(x, max(0, vp - 0.02), C3); P(x, min(1, vp + 0.02), D3);
    var ux = B3[0] - A3[0], uy = B3[1] - A3[1], uz = B3[2] - A3[2], vx = D3[0] - C3[0], vy = D3[1] - C3[1], vz = D3[2] - C3[2];
    var nx = vy * uz - vz * uy, ny = vz * ux - vx * uz, nz = vx * uy - vy * ux, l = sqrt(nx * nx + ny * ny + nz * nz) || 1; out[0] = nx / l; out[1] = ny / l; out[2] = nz / l;
  }
  var pos = [], k = 0;
  for (j = 0; j < H; j++) for (i = 0; i < W; i++) { var vp = j / nv, hw = at + (ab - at) * vp, x = (2 * i / nu - 1) * hw; P(x, vp, A3); Nr(x, vp, N3); pos[k++] = [A3[0], A3[1], A3[2], N3[0], N3[1], N3[2], vp]; }
  // 上表面
  var ku = tile ? 1 / (4 * RS) : 0.6, kv = tile ? 1 / 1.2 : 0.55, base = G.n;
  G.c(o.col).t(tile ? T.TILE : T.THATCH, 1, 1);
  for (k = 0; k < pos.length; k++) { q = pos[k]; G.v(q[0], q[1], q[2], q[3], q[4], q[5], q[0] * ku, q[6] * sl * kv); }
  for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) { q = base + j * W + i; G.f(q, q + W, q + 1); G.f(q + 1, q + W, q + W + 1); }
  // 底面（椽子）
  if (o.under !== false) {
    base = G.n; G.c(o.colU).t(tile ? T.BARS : T.PLAIN, 1, 1);
    for (k = 0; k < pos.length; k++) { q = pos[k]; G.v(q[0], q[1] - th, q[2], -q[3], -q[4], -q[5], q[0] / 2.2, q[6] * sl / 2.6); }
    for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) { q = base + j * W + i; G.f(q, q + 1, q + W); G.f(q + 1, q + W + 1, q + W); }
  }
  // 檐口
  var te = tile ? th + 0.03 : th;
  G.c(o.colE).t(tile ? T.PLAIN : T.THATCH, 1, 1); base = G.n;
  for (i = 0; i < W; i++) { q = pos[(H - 1) * W + i]; G.v(q[0], q[1], q[2], 0, -0.25, 0.97, q[0] * 0.6, 0.72); G.v(q[0], q[1] - te, q[2] - (tile ? 0 : 0.05), 0, -0.25, 0.97, q[0] * 0.6, 0.98); }
  for (i = 0; i < nu; i++) { q = base + i * 2; G.f(q + 1, q + 3, q + 2); G.f(q + 1, q + 2, q); }
  // 两侧垂边（悬山的出际）
  if (o.verge) for (var sd = 0; sd < 2; sd++) {
    base = G.n; var ix = sd ? nu : 0, nxs = sd ? 1 : -1;
    for (j = 0; j < H; j++) { q = pos[j * W + ix]; G.v(q[0], q[1], q[2], nxs, 0, 0, q[2] * 0.6, 0.72); G.v(q[0], q[1] - te, q[2], nxs, 0, 0, q[2] * 0.6, 0.98); }
    for (j = 0; j < nv; j++) { q = base + j * 2; if (sd) { G.f(q, q + 2, q + 3); G.f(q, q + 3, q + 1); } else { G.f(q, q + 1, q + 3); G.f(q, q + 3, q + 2); } }
  }
  // 瓦垄（细节层）：拱起的筒瓦一条条顺坡而下
  if (tile && o.ribs !== false) {
    G.det(true); G.c(QM.mul(o.col, 1.04)).t(T.TILE, 1, 1);
    var k0 = Math.ceil((-ab + 0.1) / RS - 0.5), k1 = floor((ab - 0.1) / RS - 0.5), kk, rw = 0.068, rh = 0.06;
    for (kk = k0; kk <= k1; kk++) {
      var xr = (kk + 0.5) * RS, vs = ab > at + 1e-6 ? max(0, (abs(xr) + 0.1 - at) / (ab - at)) : 0; if (vs > 0.93) continue;
      var nr = max(1, Math.round(nv * (1 - vs))); base = G.n;
      for (j = 0; j <= nr; j++) {
        var vq = vs + (1 - vs) * j / nr, uu = xr * ku, vv = vq * sl * kv; P(xr, vq, A3); Nr(xr, vq, N3);
        P(xr - rw, vq, B3); G.v(B3[0], B3[1] - 0.005, B3[2], N3[0] - 0.85, N3[1], N3[2], uu - 0.057, vv);
        G.v(A3[0] + N3[0] * rh, A3[1] + N3[1] * rh, A3[2] + N3[2] * rh, N3[0], N3[1], N3[2], uu, vv);
        P(xr + rw, vq, B3); G.v(B3[0], B3[1] - 0.005, B3[2], N3[0] + 0.85, N3[1], N3[2], uu + 0.057, vv);
      }
      for (j = 0; j < nr; j++) { q = base + j * 3; G.f(q, q + 3, q + 1); G.f(q + 1, q + 3, q + 4); G.f(q + 1, q + 4, q + 2); G.f(q + 2, q + 4, q + 5); }
      q = base + nr * 3; G.f(q, q + 2, q + 1);
    }
    G.det(false);
  }
  // 茅草檐口的草梢
  if (!tile && o.fringe !== false) {
    var rng = o.rng, cl = QM.rgb(PAL.thatchDark), xs;
    for (xs = -ab + 0.05; xs < ab; xs += 0.2) { P(xs, 1, A3); var jx = rng.r(-0.06, 0.06); G.line(A3[0], A3[1] - th * 0.6, A3[2] - 0.03, A3[0] + jx, A3[1] - th - rng.r(0.06, 0.24), A3[2] + rng.r(0, 0.1), cl, cl); }
  }
}
B._slope = slope;

/* 沿折线扫出方木（脊、戗脊）。pts 为底面中线，w 宽，h 高 */
function sweep(G, pts, w, h, caps) {
  var n = pts.length, i, R = [], hw = w / 2;
  for (i = 0; i < n; i++) {
    var a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2], l = sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= l; ty /= l; tz /= l;
    var sx = -tz, sz = tx, sl = sqrt(sx * sx + sz * sz) || 1; sx /= sl; sz /= sl;
    var ux = -sz * ty, uy = sz * tx - sx * tz, uz = sx * ty, p = pts[i], hh = p[3] === undefined ? h : p[3];
    R.push([p[0] - sx * hw, p[1], p[2] - sz * hw, p[0] + sx * hw, p[1], p[2] + sz * hw, p[0] + sx * hw + ux * hh, p[1] + uy * hh, p[2] + sz * hw + uz * hh, p[0] - sx * hw + ux * hh, p[1] + uy * hh, p[2] - sz * hw + uz * hh]);
  }
  function Q(a, ia, b, ib, c, ic, d, id) { G.quad(a[ia], a[ia + 1], a[ia + 2], b[ib], b[ib + 1], b[ib + 2], c[ic], c[ic + 1], c[ic + 2], d[id], d[id + 1], d[id + 2]); }
  for (i = 0; i < n - 1; i++) { var A = R[i], Bq = R[i + 1]; Q(A, 9, A, 6, Bq, 6, Bq, 9); Q(A, 3, Bq, 3, Bq, 6, A, 6); Q(Bq, 0, A, 0, A, 9, Bq, 9); if (caps & 4) Q(A, 0, Bq, 0, Bq, 3, A, 3); }
  if (caps & 1) { A = R[0]; Q(A, 0, A, 3, A, 6, A, 9); } if (caps & 2) { A = R[n - 1]; Q(A, 3, A, 0, A, 9, A, 6); }
}
B.sweep = sweep;

/* 正脊：中间微凹，两端起翘 */
function mainRidge(G, L, y, c0, o) {
  var pts = [], i, n = 10, up = o.up === undefined ? 0.28 : o.up;
  for (i = 0; i <= n; i++) { var e = i / n * 2 - 1, ae = abs(e); pts.push([e * L / 2, y + c0 * pow(ae, 2.5) + up * pow(ae, 7) - 0.03, 0]); }
  G.c(o.colR).t(T.PLAIN, 1, 1); sweep(G, pts, o.rw || 0.24, o.rh || 0.3, 3);
  if (o.wen) { // 鸱尾：坐在脊端，背向外鼓，尖梢向脊心内卷
    var k = o.wen === true ? 1 : o.wen, s, q, prof = [[0, 0, 0.27], [0.1, 0.24, 0.23], [0.14, 0.47, 0.17], [0.08, 0.67, 0.115], [-0.06, 0.8, 0.065], [-0.23, 0.83, 0.02]];
    for (s = -1; s <= 1; s += 2) { var pp = []; for (q = 0; q < prof.length; q++) pp.push([s * (L / 2 - 0.14 + prof[q][0] * k), y + c0 + up - 0.05 + prof[q][1] * k, prof[q][2] * k]); fin(G, pp, 0.27); }
  }
}

/* 鳍状构件：在 XY 面内沿中线取厚度、沿 Z 挤出。pts: [[x, y, 半厚], ...] */
function fin(G, pts, zw) {
  var n = pts.length, i, Lf = [], Rt = [], hz = zw / 2;
  for (i = 0; i < n; i++) {
    var a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = sqrt(tx * tx + ty * ty) || 1, nx = -ty / l, ny = tx / l, p = pts[i];
    Lf.push([p[0] + nx * p[2], p[1] + ny * p[2]]); Rt.push([p[0] - nx * p[2], p[1] - ny * p[2]]);
  }
  for (i = 0; i < n - 1; i++) {
    var l0 = Lf[i], l1 = Lf[i + 1], r0 = Rt[i], r1 = Rt[i + 1];
    G.quad(r0[0], r0[1], hz, r1[0], r1[1], hz, l1[0], l1[1], hz, l0[0], l0[1], hz);
    G.quad(l0[0], l0[1], -hz, l1[0], l1[1], -hz, r1[0], r1[1], -hz, r0[0], r0[1], -hz);
    G.quad(l0[0], l0[1], hz, l1[0], l1[1], hz, l1[0], l1[1], -hz, l0[0], l0[1], -hz);
    G.quad(r1[0], r1[1], hz, r0[0], r0[1], hz, r0[0], r0[1], -hz, r1[0], r1[1], -hz);
  }
  i = n - 1; G.quad(Lf[i][0], Lf[i][1], hz, Rt[i][0], Rt[i][1], hz, Rt[i][0], Rt[i][1], -hz, Lf[i][0], Lf[i][1], -hz);
}

/* 悬山顶（两坡）。o: w, d, rise, ov(出檐), gov(出际), tile, th, col... 原点在檐口高度的平面中心 */
B.roofGable = function (G, o) {
  var Wx = o.w / 2 + o.gov, Dz = o.d / 2 + o.ov, yf = o.yf, c0 = o.tile ? 0.14 : 0.05, s;
  for (s = 0; s < 2; s++) { G.push(); if (s) G.ry(PI); slope(G, { at: Wx, ab: Wx, run: Dz, yf: yf, c0: c0, th: o.th, tile: o.tile, col: o.col, colU: o.colU, colE: o.colE, verge: true, ribs: o.ribs, rng: o.rng, nv: o.nv }); G.pop(); }
  if (o.tile) mainRidge(G, Wx * 2 + 0.1, yf(0), c0, o);
  else { G.c(o.colE).t(T.THATCH, 1, 1); G.cyl(-Wx, yf(0) - 0.02 + c0, 0, Wx, yf(0) - 0.02 + c0, 0, 0.2, 0.2, 6, 3); }
  // 博风板与悬鱼
  if (o.tile) { G.c(o.colW).t(T.WOOD, 1, 0.5, true);
    for (s = -1; s <= 1; s += 2) { var x = s * (Wx - 0.06), j, n = 5, prev = null;
      for (j = -n; j <= n; j++) { var v = abs(j) / n, z = j / n * Dz, y = yf(v) + c0 - o.th - 0.01, cur = [z, y];
        if (prev) { G.dbl(true); G.quad(x, prev[1] - 0.3, prev[0], x, y - 0.3, z, x, y, z, x, prev[1], prev[0]); G.dbl(false); } prev = cur; }
      G.det(true); G.dbl(true); G.quad(x + s * 0.01, yf(0) + c0 - o.th - 0.86, 0, x + s * 0.01, yf(0) + c0 - o.th - 0.5, 0.2, x + s * 0.01, yf(0) + c0 - o.th - 0.1, 0, x + s * 0.01, yf(0) + c0 - o.th - 0.5, -0.2); G.dbl(false); G.det(false);
    }
  }
};

/* 歇山 / 庑殿顶。lr 为正脊长；vg=0 即庑殿（四坡），vg>0 时上部为两坡带山花 */
B.roofHip = function (G, o) {
  var Wx = o.w / 2 + o.ov, Dz = o.d / 2 + o.ov, yf = o.yf, vg = o.vg || 0, lr = o.lr, c1 = o.c1 === undefined ? 0.5 : o.c1, s, j;
  var base = { yf: yf, th: o.th, tile: o.tile, col: o.col, colU: o.colU, colE: o.colE, ribs: o.ribs, rng: o.rng, nv: o.nv };
  function piece(ex) { var q = {}, k; for (k in base) q[k] = base[k]; for (k in ex) q[k] = ex[k]; return q; }
  for (s = 0; s < 2; s++) {
    G.push(); if (s) G.ry(PI);
    if (vg > 0) slope(G, piece({ at: lr / 2, ab: lr / 2, run: vg * Dz, v0: 0, v1: vg, nv: 2, verge: true, under: false }));
    G.tr(0, 0, vg * Dz); slope(G, piece({ at: lr / 2, ab: Wx, run: (1 - vg) * Dz, v0: vg, v1: 1, c1: c1, nu: 8 })); G.pop();
    G.push(); G.tr((s ? -1 : 1) * lr / 2, 0, 0); G.ry(s ? -PI / 2 : PI / 2); slope(G, piece({ at: vg * Dz, ab: Dz, run: Wx - lr / 2, v0: vg, v1: 1, c1: c1 })); G.pop();
  }
  var colR = o.colR;
  if (o.tile) mainRidge(G, lr + 0.1, yf(0), 0, o); else { G.c(o.colE).t(T.THATCH, 1, 1); G.cyl(-lr / 2 - 0.1, yf(0) - 0.04, 0, lr / 2 + 0.1, yf(0) - 0.04, 0, 0.22, 0.22, 6, 3); }
  // 山花、垂脊、戗脊
  for (var sx = -1; sx <= 1; sx += 2) {
    if (vg > 0) { // 山花板
      var xg = sx * (lr / 2 - 0.22), n = 4, prev = null; G.c(o.colW).t(T.WOOD, 1, 0.5, true);
      for (j = -n; j <= n; j++) { var v = abs(j) / n * vg, z = j / n * vg * Dz, y = yf(v) - o.th, yb = yf(vg) - o.th - 0.05;
        if (prev) { if (sx > 0) G.quad(xg, yb, prev[0], xg, yb, z, xg, y, z, xg, prev[1], prev[0]); else G.quad(xg, yb, z, xg, yb, prev[0], xg, prev[1], prev[0], xg, y, z); } prev = [z, y]; }
    }
    if (!o.tile) continue;
    G.c(colR).t(T.PLAIN, 1, 1);
    for (var sz = -1; sz <= 1; sz += 2) {
      var pts = [];
      if (vg > 0) { for (j = 0; j <= 3; j++) { v = j / 3 * vg; pts.push([sx * (lr / 2 - 0.02), yf(v) - 0.02, sz * v * Dz]); } sweep(G, pts, 0.2, 0.24, 2); }
      pts = []; for (j = 0; j <= 5; j++) { var vp = j / 5; v = vg + vp * (1 - vg); pts.push([sx * (lr / 2 + vp * (Wx - lr / 2)), yf(v) + c1 * vp * vp - 0.03 + (j === 5 ? 0.16 : 0), sz * v * Dz, j === 5 ? 0.14 : 0.24]); }
      sweep(G, pts, 0.2, 0.24, 3);
    }
  }
};

/* 腰檐（一圈披檐）。inner 为墙面的半宽半深 iw, id；dep 出挑 */
B.roofSkirt = function (G, o) {
  var iw = o.iw, id = o.id, dep = o.dep, rs = o.rise || dep * 0.42, yf = function (v) { return rs * pow(max(0, 1 - v), 1.2); }, c1 = 0.3, s;
  var sides = o.sides === undefined ? 15 : o.sides, q = { run: dep, yf: yf, c1: c1, th: o.th || 0.1, tile: o.tile !== false, col: o.col, colU: o.colU, colE: o.colE, nv: 2, ribs: o.ribs, rng: o.rng };
  function piece(at, ab) { var r = {}, k; for (k in q) r[k] = q[k]; r.at = at; r.ab = ab; return r; }
  if (sides & 1) { G.push(); G.tr(0, 0, id); slope(G, piece(iw, iw + dep)); G.pop(); }
  if (sides & 2) { G.push(); G.ry(PI); G.tr(0, 0, id); slope(G, piece(iw, iw + dep)); G.pop(); }
  if (sides & 4) { G.push(); G.tr(iw, 0, 0); G.ry(PI / 2); slope(G, piece(id, id + dep)); G.pop(); }
  if (sides & 8) { G.push(); G.tr(-iw, 0, 0); G.ry(-PI / 2); slope(G, piece(id, id + dep)); G.pop(); }
  if (q.tile) { G.c(o.colR).t(T.PLAIN, 1, 1);
    for (var sx = -1; sx <= 1; sx += 2) for (var sz = -1; sz <= 1; sz += 2) {
      if ((sz > 0 && !(sides & 1)) || (sz < 0 && !(sides & 2)) || (sx > 0 && !(sides & 4)) || (sx < 0 && !(sides & 8))) continue;
      var pts = [], j; for (j = 0; j <= 3; j++) { var vp = j / 3; pts.push([sx * (iw + vp * dep), yf(vp) + c1 * vp * vp - 0.02 + (j === 3 ? 0.12 : 0), sz * (id + vp * dep), j === 3 ? 0.12 : 0.2]); } sweep(G, pts, 0.18, 0.2, 3);
    } }
};

/* ---------- 墙面与门窗（画在 z=0 的平面上，朝 +Z；x 从 -w/2 到 w/2 分 n 间） ---------- */
function faceQ(G, x0, y0, x1, y1, z) { G.quad(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z); }
function backQ(G, x0, y0, x1, y1, z) { G.quad(x1, y0, z, x0, y0, z, x0, y1, z, x1, y1, z); }
function panel(G, kind, x0, x1, y1, C, rng) {
  var dk = 0.62, sill = 0.86, top = y1 - 0.22, IN = -0.07;
  if (kind === 'open' || !kind) return;
  if (kind === 'wall' || kind === 'earth' || kind === 'brick') {
    var cw = kind === 'earth' ? C.earth : kind === 'brick' ? PAL.brick : C.wall;
    G.c(cw).t(kind === 'brick' ? T.BRICK : kind === 'earth' ? T.EARTH : T.PLASTER, kind === 'brick' ? 0.8 : 0.45, kind === 'brick' ? 0.8 : 0.45); faceQ(G, x0, 0, x1, y1, 0);
    G.c(QM.mul(QM.rgb(cw), dk)); backQ(G, x0, 0, x1, y1, IN);
    if (kind === 'wall') { G.det(true); G.c(C.wood).t(T.WOOD, 1, 0.5); G.box(x0, 1.0, 0, x1, 1.09, 0.03, 63 - 32); G.det(false); }
    return;
  }
  if (kind === 'plank') { G.c(C.wood2).t(T.WOOD, 0.5, 1.1, true); faceQ(G, x0, 0, x1, y1, 0); G.c(QM.mul(QM.rgb(C.wood2), dk)); backQ(G, x0, 0, x1, y1, IN); return; }
  if (kind === 'lattice' || kind === 'bars') {
    G.c(C.wood2).t(T.WOOD, 0.5, 1.1, true); faceQ(G, x0, 0, x1, sill, 0); faceQ(G, x0, top, x1, y1, 0);
    G.c(QM.mul(QM.rgb(C.wood2), dk)); backQ(G, x0, 0, x1, sill, IN); backQ(G, x0, top, x1, y1, IN);
    if (kind === 'lattice') { G.c(C.paper).t(T.LATTICE, 1.5, 1.5); faceQ(G, x0, sill, x1, top, 0); G.c(QM.mul(QM.rgb(C.paper), 0.8)); backQ(G, x0, sill, x1, top, IN); }
    else { G.c(C.bars).t(T.BARS, 1, 1); var nb = max(1, Math.round((x1 - x0) / 0.115 / 8)); G.quad(x0, sill, 0, x1, sill, 0, x1, top, 0, x0, top, 0, 0, 0.03, nb, 0.5); G.c(QM.mul(QM.rgb(C.bars), 0.8)); G.quad(x1, sill, IN, x0, sill, IN, x0, top, IN, x1, top, IN, 0, 0.03, nb, 0.5); }
    G.det(true); G.c(C.wood).t(T.WOOD, 1, 0.5); G.box(x0, sill - 0.04, 0, x1, sill + 0.05, 0.035, 63 - 32); G.box(x0, top - 0.04, 0, x1, top + 0.04, 0.03, 63 - 32);
    var xm = (x0 + x1) / 2; if (x1 - x0 > 1.5) G.box(xm - 0.035, sill, 0, xm + 0.035, top, 0.03, 63 - 32 - 4 - 8); G.det(false);
    return;
  }
  if (kind === 'half' || kind === 'counter') {
    G.c(C.wood2).t(T.WOOD, 0.5, 1.1, true); faceQ(G, x0, 0, x1, sill, 0); G.c(QM.mul(QM.rgb(C.wood2), dk)); backQ(G, x0, 0, x1, sill, IN);
    G.c(C.wood).t(T.WOOD, 1, 0.5); G.box(x0, sill - 0.03, IN - 0.04, x1, sill + 0.04, 0.05);
    return;
  }
  if (kind === 'rail') {
    G.c(C.wood).t(T.WOOD, 1, 0.5); G.box(x0, 0.88, -0.03, x1, 0.95, 0.03); G.box(x0, 0.4, -0.02, x1, 0.45, 0.02); G.box(x0, 0.06, -0.02, x1, 0.11, 0.02);
    G.det(true); for (var xr = x0 + 0.3; xr < x1 - 0.1; xr += 0.42) G.box(xr - 0.02, 0.11, -0.015, xr + 0.02, 0.88, 0.015, 3 + 16 + 32); G.det(false);
    return;
  }
  if (kind === 'curtain') {
    G.c(C.cloth).t(T.CLOTH, 1, 1); var cy = y1 - 0.2, ch = rng.r(0.5, 0.9), nx = max(2, Math.round((x1 - x0) / 0.5)), i; G.dbl(true);
    for (i = 0; i < nx; i++) { var xa = x0 + (x1 - x0) * i / nx, xb = x0 + (x1 - x0) * (i + 1) / nx; G.w(0, rng.r(0, 6));
      var a = G.v(xa, cy, 0.03, 0, 0, 1, xa, cy), b = G.v(xb, cy, 0.03, 0, 0, 1, xb, cy); G.w(0.1, rng.r(0, 6)); var c = G.v(xb, cy - ch, 0.05, 0, 0, 1, xb, cy - ch), d = G.v(xa, cy - ch, 0.05, 0, 0, 1, xa, cy - ch); G.f(a, d, c); G.f(a, c, b); G.f(a, c, d); G.f(a, b, c); }
    G.dbl(false); G.w(0, 0); return;
  }
  if (kind === 'door' || kind === 'gate') {
    var dw = min(kind === 'gate' ? 2.2 : 1.25, x1 - x0 - 0.3), xc = (x0 + x1) / 2, dh = min(2.15, y1 - 0.35), cwall = kind === 'gate' ? C.wood2 : C.wall;
    G.c(cwall).t(kind === 'gate' ? T.WOOD : T.PLASTER, 0.45, 0.45); if (xc - dw / 2 - x0 > 0.02) { faceQ(G, x0, 0, xc - dw / 2, y1, 0); faceQ(G, xc + dw / 2, 0, x1, y1, 0); } faceQ(G, xc - dw / 2, dh, xc + dw / 2, y1, 0);
    G.c(QM.mul(QM.rgb(cwall), dk)); if (xc - dw / 2 - x0 > 0.02) { backQ(G, x0, 0, xc - dw / 2, y1, IN); backQ(G, xc + dw / 2, 0, x1, y1, IN); } backQ(G, xc - dw / 2, dh, xc + dw / 2, y1, IN);
    G.c(C.wood).t(T.WOOD, 1, 0.5); G.box(xc - dw / 2 - 0.06, 0, -0.08, xc - dw / 2, dh + 0.08, 0.04); G.box(xc + dw / 2, 0, -0.08, xc + dw / 2 + 0.06, dh + 0.08, 0.04); G.box(xc - dw / 2 - 0.06, dh, -0.08, xc + dw / 2 + 0.06, dh + 0.1, 0.05); G.box(xc - dw / 2, 0, -0.08, xc + dw / 2, 0.1, 0.04);
    G.c(C.door).t(T.WOOD, 0.5, 1.2, true);
    for (var s = -1; s <= 1; s += 2) { G.push(); G.tr(xc + s * dw / 2, 0.1, -0.05); G.ry(s * (o_door(rng))); G.box(s > 0 ? -dw / 2 : 0, 0, -0.022, s > 0 ? 0 : dw / 2, dh - 0.1, 0.022); G.pop(); }
    return;
  }
}
function o_door(rng) { return -(0.5 + rng.next() * 1.0); }
B.panel = panel;
function panels(G, spec, n, w, y1, C, rng) {
  var bw = w / n, i;
  for (i = 0; i < n; i++) { var kind = typeof spec === 'string' ? spec : spec[min(i, spec.length - 1)]; panel(G, kind, -w / 2 + i * bw + 0.09, -w / 2 + (i + 1) * bw - 0.09, y1, C, rng); }
}

function palette(o, rng) {
  var j = function (c, a) { return QM.jit(QM.rgb(c), rng, a === undefined ? 0.05 : a, 0.018); };
  var tile = j(o.tileCol || PAL.tile, 0.07), th = j(o.thatchCol || PAL.thatch, 0.07);
  return { tile: tile, tileE: QM.mul(tile, 0.72), ridge: QM.mul(tile, 0.66), thatch: th, thatchE: QM.mul(th, 0.78), under: j(0x4c3b2c, 0.04), wood: j(o.woodCol || PAL.woodDark, 0.06), wood2: j(o.wood2Col || PAL.wood, 0.06),
    wall: j(o.wallCol || PAL.plaster, 0.05), earth: j(PAL.earthWall, 0.05), paper: j(0xa8997a, 0.04), bars: j(0x8a7458, 0.04), door: j(0x5d4634, 0.05), cloth: j(o.clothCol || PAL.cloth, 0.05), stone: j(PAL.stone, 0.04), floor: j(0x8d7858, 0.04) };
}
B.palette = palette;

/* 房屋。o: w 面阔, d 进深, h 檐柱高, bays 间数, roof: gable|hip|xie|thatch|thatchgable|none,
 * front/back/left/right: 墙面做法（字符串或每间一个的数组），plat 台基高，storeys 层数 … */
B.house = function (G, o) {
  var w = o.w, d = o.d, h = o.h || 3.0, plat = o.plat === undefined ? 0.22 : o.plat, n = o.bays || max(1, Math.round(w / 2.7)), rng = new QM.RNG(o.seed || 7), C = o.C || palette(o, rng);
  var roof = o.roof || 'gable', thatch = roof.indexOf('thatch') === 0, tile = !thatch, th = thatch ? 0.3 : 0.11, ov = o.ov === undefined ? (thatch ? 0.7 : 0.8) : o.ov, gov = o.gov === undefined ? 0.5 : o.gov;
  var rise = o.rise || (thatch ? d * 0.34 + 0.6 : d * 0.27 + 0.5), yf = thatch ? yThatch(rise) : yTile(rise), i, s, st2 = o.storeys === 2, h2 = o.h2 || 2.7, sk = o.skirt === undefined ? 1.05 : o.skirt;
  var info = { w: w, d: d, plat: plat, h: h, top: 0 };
  G.push();
  // 台基
  if (plat > 0.02) { G.c(C.stone).t(T.STONE, 0.5, 1.2); var pe = o.pe === undefined ? 0.28 : o.pe; G.box(-w / 2 - pe, -0.3, -d / 2 - pe, w / 2 + pe, plat, d / 2 + pe, 63 - 8); }
  G.c(C.floor).t(T.EARTH, 0.4, 0.4); G.quad(-w / 2 + 0.05, plat + 0.012, d / 2 - 0.05, w / 2 - 0.05, plat + 0.012, d / 2 - 0.05, w / 2 - 0.05, plat + 0.012, -d / 2 + 0.05, -w / 2 + 0.05, plat + 0.012, -d / 2 + 0.05);
  G.tr(0, plat, 0);
  function storey(hh, fr, bk, lf, rt, cr) {
    var nz = d > 5.6 ? 2 : 1, bw = w / n;
    G.c(C.wood).t(T.WOOD, 1.5, 0.4, true);
    for (i = 0; i <= n; i++) { var x = -w / 2 + i * bw; G.cyl(x, 0, d / 2, x, hh, d / 2, cr, cr * 0.9, 6, 0); G.cyl(x, 0, -d / 2, x, hh, -d / 2, cr, cr * 0.9, 6, 0); if (nz === 2 && (i === 0 || i === n)) G.cyl(x, 0, 0, x, hh, 0, cr, cr * 0.9, 6, 0); }
    G.t(T.WOOD, 1, 0.4);
    G.box(-w / 2, hh - 0.24, d / 2 - 0.06, w / 2, hh - 0.02, d / 2 + 0.06, 63 - 3); G.box(-w / 2, hh - 0.24, -d / 2 - 0.06, w / 2, hh - 0.02, -d / 2 + 0.06, 63 - 3);
    G.box(-w / 2 - 0.06, hh - 0.24, -d / 2, -w / 2 + 0.06, hh - 0.02, d / 2, 63 - 48); G.box(w / 2 - 0.06, hh - 0.24, -d / 2, w / 2 + 0.06, hh - 0.02, d / 2, 63 - 48);
    for (i = 1; i < n; i++) { x = -w / 2 + i * bw; G.box(x - 0.08, hh - 0.2, -d / 2, x + 0.08, hh, d / 2, 3 + 8); }      // 梁
    G.push(); G.tr(0, 0, d / 2); panels(G, fr, n, w, hh - 0.02, C, rng); G.pop();
    G.push(); G.tr(0, 0, -d / 2); G.ry(PI); panels(G, bk, n, w, hh - 0.02, C, rng); G.pop();
    G.push(); G.tr(w / 2, 0, 0); G.ry(PI / 2); panels(G, rt, nz, d, hh - 0.02, C, rng); G.pop();
    G.push(); G.tr(-w / 2, 0, 0); G.ry(-PI / 2); panels(G, lf, nz, d, hh - 0.02, C, rng); G.pop();
  }
  var fr = o.front || 'wall', bk = o.back || 'wall', lf = o.left || o.side || 'wall', rt = o.right || o.side || 'wall';
  storey(h, fr, bk, lf, rt, o.cr || 0.115);
  var yTop = h;
  if (st2) {
    // 腰檐 + 平座 + 上层
    G.push(); G.tr(0, h - 0.05, 0); B.roofSkirt(G, { iw: w / 2, id: d / 2, dep: sk, th: 0.1, col: C.tile, colU: C.under, colE: C.tileE, colR: C.ridge, rng: rng, ribs: o.ribs, sides: o.skirtSides }); G.pop();
    var yb = h + 0.62, bo = o.balc === undefined ? 0.5 : o.balc;
    G.c(C.wood).t(T.WOOD, 1, 0.5); G.box(-w / 2 - bo, yb - 0.14, -d / 2 - bo, w / 2 + bo, yb, d / 2 + bo);
    if (bo > 0.2) { // 平座栏杆
      var rs = [[0, 0, d / 2 + bo - 0.05, w + 2 * bo - 0.1, 0], [0, 0, -d / 2 - bo + 0.05, w + 2 * bo - 0.1, PI], [w / 2 + bo - 0.05, 0, 0, d + 2 * bo - 0.1, PI / 2], [-w / 2 - bo + 0.05, 0, 0, d + 2 * bo - 0.1, -PI / 2]];
      for (i = 0; i < 4; i++) { G.push(); G.tr(rs[i][0], yb, rs[i][2]); G.ry(rs[i][4]); panel(G, 'rail', -rs[i][3] / 2, rs[i][3] / 2, 1, C, rng); G.c(C.wood); G.box(-rs[i][3] / 2 - 0.04, 0, -0.04, -rs[i][3] / 2 + 0.04, 1.08, 0.04); G.pop(); }
    }
    G.push(); G.tr(0, yb, 0); storey(h2, o.front2 || 'lattice', o.back2 || 'lattice', o.side2 || 'lattice', o.side2 || 'lattice', 0.1); G.pop();
    yTop = yb + h2;
  }
  // 屋顶
  var Dz = d / 2 + ov, vw = (d / 2) / Dz, ry = yTop + th + 0.04 - yf(vw), R = { w: w, d: d, ov: ov, gov: gov, yf: yf, th: th, tile: tile, col: tile ? C.tile : C.thatch, colU: C.under, colE: tile ? C.tileE : C.thatchE, colR: C.ridge, colW: C.wood2, rng: rng, ribs: o.ribs, wen: o.wen, up: o.up };
  info.top = plat + ry + rise;
  if (roof !== 'none') {
    G.push(); G.tr(0, ry, 0);
    if (roof === 'gable' || roof === 'thatchgable') {
      B.roofGable(G, R);
      // 山墙上部
      for (s = -1; s <= 1; s += 2) { var xw = s * w / 2, nn = 4, prev = null, kind = s < 0 ? lf : rt; if (kind === 'open' || (kind && kind.join)) kind = 'wall'; var cg = kind === 'plank' ? C.wood2 : kind === 'earth' ? C.earth : C.wall;
        G.c(cg).t(kind === 'plank' ? T.WOOD : kind === 'earth' ? T.EARTH : T.PLASTER, 0.45, 0.45); G.dbl(true);
        for (i = -nn; i <= nn; i++) { var z = i / nn * d / 2, yy = yf(abs(z) / Dz) - th - 0.01 + (tile ? 0 : 0.0), y0 = yTop - ry - 0.03;
          if (prev) { if (s > 0) G.quad(xw, y0, prev[0], xw, y0, z, xw, yy, z, xw, prev[1], prev[0]); else G.quad(xw, y0, z, xw, y0, prev[0], xw, prev[1], prev[0], xw, yy, z); } prev = [z, yy]; }
        G.dbl(false);
        G.det(true); G.c(C.wood).t(T.WOOD, 1, 0.5); G.box(xw - 0.05, yTop - ry, -0.07, xw + 0.05, yf(0) - th - 0.25, 0.07, 63 - 12); G.box(xw - 0.05, yTop - ry + (yf(0) - th - yTop + ry) * 0.45, -d * 0.24, xw + 0.05, yTop - ry + (yf(0) - th - yTop + ry) * 0.45 + 0.14, d * 0.24, 63 - 48); G.det(false);
      }
    } else {
      R.lr = o.lr || (roof === 'xie' ? max(w - d * 0.55, w * 0.5) : max(w - d * (thatch ? 0.8 : 0.92), 0.4)); R.vg = roof === 'xie' ? (o.vg || 0.45) : 0; R.c1 = thatch ? 0 : (o.c1 === undefined ? QM.clamp(d * 0.07, 0.2, 0.5) : o.c1);
      B.roofHip(G, R);
    }
    G.pop();
  }
  G.pop();
  return info;
};

/* 凉棚/披檐：从墙上 (y0) 斜出到外沿 (y1)，外沿用杆子撑着。kind: mat|cloth|thatch|tile */
B.awning = function (G, o) {
  var w = o.w, dep = o.dep, y0 = o.y0, y1 = o.y1, rng = o.rng || new QM.RNG(3), kind = o.kind || 'mat', col = o.col || (kind === 'cloth' ? PAL.cloth : kind === 'thatch' ? PAL.thatch : PAL.mat), np = o.poles === undefined ? max(2, Math.round(w / 2.4) + 1) : o.poles, i;
  var sag = o.sag === undefined ? 0.12 : o.sag;
  G.dbl(true); G.c(col).t(kind === 'cloth' ? T.CLOTH : kind === 'thatch' ? T.THATCH : T.MAT, kind === 'mat' ? 1.2 : 0.6, kind === 'mat' ? 1.2 : 0.6);
  G.grid(4, 3, function (u, v, out) { out[0] = (0.5 - u) * w; out[2] = v * dep; out[1] = y0 + (y1 - y0) * v - sag * Math.sin(v * PI) * (0.6 + 0.4 * Math.sin(u * PI)); }, { uvU: w, uvV: dep });
  G.dbl(false);
  G.c(o.pcol || PAL.woodDark).t(T.WOOD, 1.5, 0.4, true);
  G.beam(-w / 2, y1 + 0.02, dep - 0.03, w / 2, y1 + 0.02, dep - 0.03, 0.06, 0.06);
  for (i = 0; i < np; i++) { var x = -w / 2 + 0.08 + (w - 0.16) * (np === 1 ? 0.5 : i / (np - 1)); G.cyl(x + rng.r(-0.05, 0.05), o.py || 0, dep - 0.03 + rng.r(-0.04, 0.04), x, y1 + 0.03, dep - 0.03, 0.04, 0.035, 5, 0); }
};

/* 棚子：四（或六）根柱子顶一个席/草/瓦顶，四面透空。 */
B.shed = function (G, o) {
  var w = o.w, d = o.d, h = o.h || 2.4, rng = new QM.RNG(o.seed || 5), kind = o.kind || 'thatch', C = palette(o, rng), nx = o.nx || (w > 4 ? 3 : 2), i, s;
  G.c(C.wood).t(T.WOOD, 1.5, 0.4, true);
  for (i = 0; i < nx; i++) for (s = -1; s <= 1; s += 2) { var x = -w / 2 + w * i / (nx - 1); G.cyl(x + rng.r(-0.04, 0.04), 0, s * d / 2, x, h, s * d / 2, 0.07, 0.06, 5, 0); }
  G.t(T.WOOD, 1, 0.4); G.beam(-w / 2 - 0.1, h, d / 2, w / 2 + 0.1, h, d / 2, 0.09, 0.11); G.beam(-w / 2 - 0.1, h, -d / 2, w / 2 + 0.1, h, -d / 2, 0.09, 0.11); G.beam(-w / 2, h, -d / 2, -w / 2, h, d / 2, 0.08, 0.1); G.beam(w / 2, h, -d / 2, w / 2, h, d / 2, 0.08, 0.1);
  var tile = kind === 'tile', th = tile ? 0.1 : kind === 'mat' ? 0.05 : 0.24, rise = o.rise || d * (tile ? 0.3 : 0.36) + 0.2, yf = tile ? yTile(rise) : yThatch(rise), col = tile ? C.tile : kind === 'mat' ? QM.jit(QM.rgb(PAL.mat), rng, 0.05) : C.thatch;
  G.push(); G.tr(0, h + th + 0.04, 0);
  var R = { w: w, d: d, ov: o.ov || 0.45, gov: 0.3, yf: yf, th: th, tile: tile, col: col, colU: tile ? C.under : QM.mul(col, 0.62), colE: tile ? C.tileE : QM.mul(col, 0.8), colR: C.ridge, colW: C.wood2, rng: rng, ribs: o.ribs };
  if (kind === 'mat') { for (s = 0; s < 2; s++) { G.push(); if (s) G.ry(PI); var Wx = w / 2 + 0.3, Dz = d / 2 + 0.45; G.dbl(true); G.c(col).t(T.MAT, 1.2, 1.2); G.quad(-Wx, 0, Dz, Wx, 0, Dz, Wx, rise, 0, -Wx, rise, 0); G.dbl(false); G.pop(); } G.c(C.wood); G.beam(-w / 2 - 0.3, rise, 0, w / 2 + 0.3, rise, 0, 0.07, 0.07); }
  else if (o.hip) { R.lr = max(w - d * 0.8, 0.3); R.vg = 0; R.c1 = 0; B.roofHip(G, R); } else B.roofGable(G, R);
  G.pop();
};

/* 篱笆与矮墙。pts 为本地 XZ 折线 [[x,z],...]；kind: wattle 编篱 | rail 木栏 | wall 土墙带瓦顶 | pale 木栅 */
B.fence = function (G, pts, kind, o) {
  o = o || {}; var h = o.h || (kind === 'wall' ? 1.9 : kind === 'rail' ? 0.95 : 1.25), rng = new QM.RNG(o.seed || 11), i, yfn = o.y || function () { return 0; };
  for (i = 0; i < pts.length - 1; i++) {
    var a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = sqrt(dx * dx + dz * dz), ang = Math.atan2(-dz, dx), ya = yfn(a[0], a[1]), yb = yfn(b[0], b[1]);
    G.push(); G.tr(a[0], ya, a[1]); G.ry(ang); var sl = (yb - ya);
    if (kind === 'wall') {
      G.c(o.col || PAL.earthWall).t(T.EARTH, 0.4, 0.5); G.quad(0, -0.3, 0.16, L, -0.3 + sl, 0.16, L, h + sl, 0.16, 0, h, 0.16); G.quad(L, -0.3 + sl, -0.16, 0, -0.3, -0.16, 0, h, -0.16, L, h + sl, -0.16);
      G.c(PAL.tile).t(T.TILE, 1, 1); G.quad(0, h, 0.34, L, h + sl, 0.34, L, h + sl + 0.22, 0, 0, h + 0.22, 0, 0, 0.6, L / (4 * RS), 0.9); G.quad(L, h + sl, -0.34, 0, h, -0.34, 0, h + 0.22, 0, L, h + sl + 0.22, 0, 0, 0.6, L / (4 * RS), 0.9);
      G.c(PAL.ridge).t(T.PLAIN, 1, 1); G.beam(0, h + 0.22, 0, L, h + sl + 0.22, 0, 0.14, 0.1);
    } else if (kind === 'wattle') {
      G.dbl(true); G.c(o.col || PAL.matDark).t(T.MAT, 1.6, 1.6); G.quad(0, 0, 0, L, sl, 0, L, h * 0.92 + sl, 0, 0, h * 0.92, 0); G.dbl(false);
      G.c(PAL.woodDark).t(T.WOOD, 1.5, 0.4, true); var np = max(2, Math.round(L / 1.3) + 1), k; for (k = 0; k < np; k++) { var x = L * k / (np - 1); G.cyl(x, sl * k / (np - 1) - 0.1, 0, x + rng.r(-0.04, 0.04), sl * k / (np - 1) + h + rng.r(-0.05, 0.1), 0, 0.035, 0.03, 4, 0); }
    } else if (kind === 'rail') {
      G.c(o.col || PAL.woodDark).t(T.WOOD, 1, 0.5); np = max(2, Math.round(L / 1.6) + 1);
      for (k = 0; k < np; k++) { x = L * k / (np - 1); G.box(x - 0.05, sl * k / (np - 1) - 0.1, -0.05, x + 0.05, sl * k / (np - 1) + h + 0.08, 0.05, 63 - 8); }
      G.beam(0, h, 0, L, h + sl, 0, 0.07, 0.07); G.beam(0, h * 0.5, 0, L, h * 0.5 + sl, 0, 0.05, 0.06);
    } else { // pale：一排细木桩
      G.c(o.col || PAL.woodDark).t(T.WOOD, 1.5, 0.4, true); np = max(2, Math.round(L / 0.22));
      for (k = 0; k <= np; k++) { x = L * k / np; G.cyl(x, sl * k / np - 0.1, 0, x + rng.r(-0.03, 0.03), sl * k / np + h + rng.r(-0.12, 0.12), 0, 0.028, 0.02, 3, 0); }
      G.beam(0, h * 0.7, 0.03, L, h * 0.7 + sl, 0.03, 0.04, 0.04);
    }
    G.pop();
  }
};
})();
