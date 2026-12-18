/* 10-props.js — 街上的零碎：招牌（真写着字）、酒旗、大伞、摊子、桌凳、筐篓缸桶麻包、井、台阶等。
 * 都画进静态网格。招牌的字用页面内嵌的楷体写到几页小画布上，再并进贴图数组的后几层。
 * 本地坐标：y=0 是地面，正面朝 +Z。 */
(function () {
'use strict';
var QM = window.QM, T = QM.T, PAL = QM.PAL, TAU = QM.TAU, PI = Math.PI, sin = Math.sin, cos = Math.cos, floor = Math.floor, min = Math.min, max = Math.max;
var Pr = QM.Pr = {};
var FONT = '"QMKai","LXGW WenKai","Kaiti SC","STKaiti","KaiTi",serif';
QM.FONT = FONT;

/* ---------- 招牌文字页 ---------- */
var pages = [], cache = {}, vNext = 0, hNext = 0, NV = 8;
function page(i) {
  if (!pages[i]) { var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = 'rgb(128,128,128)'; x.fillRect(0, 0, 256, 256); pages[i] = { c: c, x: x }; }
  return pages[i];
}
/* 返回文字在贴图里的位置 {l 层, u0,u1, vT 顶, vB 底, n 字数}；vert 竖写；style 'dark' 为深底浅字 */
Pr.text = function (text, vert, style) {
  var key = text + '|' + (vert ? 1 : 0) + '|' + (style || ''), r = cache[key]; if (r) return r;
  var n = text.length, cell = min(64, floor(256 / n)), bg = style === 'dark' ? 70 : 128, fg = style === 'dark' ? 218 : 30, i, P, x;
  if (vert) {
    var slot = vNext++, pi = floor(slot / 4); if (pi >= NV) { pi = NV - 1; slot = 4 * NV - 1; } P = page(pi); x = P.x; var x0 = (slot % 4) * 64;
    x.fillStyle = 'rgb(' + bg + ',' + bg + ',' + bg + ')'; x.fillRect(x0, 0, 64, 256);
    x.fillStyle = 'rgb(' + fg + ',' + fg + ',' + fg + ')'; x.font = floor(cell * 0.9) + 'px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (i = 0; i < n; i++) x.fillText(text[i], x0 + 32, (i + 0.5) * cell + cell * 0.04);
    r = { l: QM.signBase + pi, u0: (x0 + 32 - cell * 0.58) / 256, u1: (x0 + 32 + cell * 0.58) / 256, vT: 0.002, vB: (n * cell) / 256 - 0.002, n: n, asp: 1.16 / n };
  } else {
    var hs = hNext++, hp = NV + floor(hs / 4); if (hp >= QM.signPages) { hp = QM.signPages - 1; hs = 3; } P = page(hp); x = P.x; var y0 = (hs % 4) * 64;
    x.fillStyle = 'rgb(' + bg + ',' + bg + ',' + bg + ')'; x.fillRect(0, y0, 256, 64);
    x.fillStyle = 'rgb(' + fg + ',' + fg + ',' + fg + ')'; x.font = floor(cell * 0.9) + 'px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (i = 0; i < n; i++) x.fillText(text[i], (i + 0.5) * cell, y0 + 32 + cell * 0.04);
    r = { l: QM.signBase + hp, u0: 0.002, u1: (n * cell) / 256 - 0.002, vT: (y0 + 32 - cell * 0.58) / 256, vB: (y0 + 32 + cell * 0.58) / 256, n: n, asp: n / 1.16 };
  }
  cache[key] = r; return r;
};
/* 招牌文字用量（竖写 32 格、横写 16 格），自查用 */
Pr.signStats = function () { return { vert: vNext, vertCap: NV * 4, horiz: hNext, horizCap: (QM.signPages - NV) * 4, texts: Object.keys(cache).map(function (k) { return k.split('|')[0]; }) }; };
/* 布景做完后把文字页拷进贴图数组 */
Pr.finishSigns = function () {
  if (!QM.texArr) return; var D = QM.texData, i, k;
  for (i = 0; i < pages.length; i++) if (pages[i]) { var im = pages[i].x.getImageData(0, 0, 256, 256).data, off = (QM.signBase + i) * 262144; for (k = 0; k < 262144; k += 4) { var g = im[k]; D[off + k] = g; D[off + k + 1] = g; D[off + k + 2] = g; D[off + k + 3] = 255; } }
  QM.texArr.needsUpdate = true;
};
function face(G, R, x0, y0, x1, y1, z, back) {
  if (back) G.quad(x1, y0, z, x0, y0, z, x0, y1, z, x1, y1, z, R.u0, R.vB, R.u1, R.vT); else G.quad(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z, R.u0, R.vB, R.u1, R.vT);
}
/* 一块写着字的牌子：底边中点在原点，正面朝 +Z。o: cs 字的大小（米）, vert(默认竖写), style, col, frame, th。返回 {w,h} */
Pr.board = function (G, text, o) {
  o = o || {}; var vert = o.vert !== false, R = Pr.text(text, vert, o.style), cs = o.cs || 0.3, w = vert ? cs * 1.16 : cs * R.n, h = vert ? cs * R.n : cs * 1.16, th = o.th || 0.05, f = o.frame === undefined ? 0.035 : o.frame;
  G.c(o.col !== undefined ? o.col : (o.style === 'dark' ? 0x8a5a48 : 0xd9cdaa)).t(R.l, 1, 1);
  face(G, R, -w / 2, f, w / 2, h + f, th / 2, false); face(G, R, -w / 2, f, w / 2, h + f, -th / 2, true);
  G.c(o.fcol !== undefined ? o.fcol : PAL.woodDark).t(T.WOOD, 1.5, 1.5);
  G.box(-w / 2 - f, 0, -th / 2 - 0.006, w / 2 + f, f, th / 2 + 0.006); G.box(-w / 2 - f, h + f, -th / 2 - 0.006, w / 2 + f, h + 2 * f, th / 2 + 0.006);
  G.box(-w / 2 - f, f, -th / 2 - 0.006, -w / 2, h + f, th / 2 + 0.006, 3 + 48); G.box(w / 2, f, -th / 2 - 0.006, w / 2 + f, h + f, th / 2 + 0.006, 3 + 48);
  return { w: w + 2 * f, h: h + 2 * f };
};
/* 立在地上的招牌：一根杆顶着竖牌 */
Pr.signPost = function (G, text, o) {
  o = o || {}; var ph = o.ph === undefined ? 1.5 : o.ph; G.c(PAL.wood).t(T.WOOD, 1.5, 0.4, true); G.cyl(0, 0, 0, 0, ph + 0.05, 0, 0.045, 0.04, 6, 0);
  G.c(PAL.woodDark); G.box(-0.3, 0, -0.06, 0.3, 0.08, 0.06); G.box(-0.06, 0, -0.3, 0.06, 0.08, 0.3);
  G.push(); G.tr(0, ph, 0); var r = Pr.board(G, text, o); G.pop(); return { h: ph + r.h };
};
/* 从檐下横杆上垂下来的竖牌 */
Pr.signHang = function (G, text, o) {
  o = o || {}; var cs = o.cs || 0.3, n = text.length, h = cs * n + 0.07; G.push(); G.tr(0, -h - 0.12, 0); Pr.board(G, text, o); G.pop();
  G.c(PAL.dark).t(T.PLAIN); G.box(-0.012, -0.12, -0.012, 0.012, 0, 0.012, 3 + 48); return { h: h + 0.12 };
};
/* 灯箱招牌（栀子灯）：四面有字的方箱，架在脚架上。texts: [正背面, 左右面] */
Pr.lampBox = function (G, texts, o) {
  o = o || {}; var cs = o.cs || 0.32, A = Pr.text(texts[0], true), Bt = Pr.text(texts[1] || texts[0], true), n = max(A.n, Bt.n), w = cs * 1.3, h = cs * n * 1.04 + 0.1, y0 = o.y === undefined ? 0.95 : o.y, k;
  G.c(PAL.woodDark).t(T.WOOD, 1.5, 0.4, true);
  for (k = 0; k < 4; k++) { var sx = k & 1 ? 1 : -1, sz = k & 2 ? 1 : -1; G.beam(sx * w * 0.62, 0, sz * w * 0.62, sx * w * 0.46, y0, sz * w * 0.46, 0.05, 0.05, 0); }
  G.box(-w * 0.56, y0 - 0.08, -w * 0.56, w * 0.56, y0, w * 0.56); G.box(-w * 0.6, y0 + h, -w * 0.6, w * 0.6, y0 + h + 0.06, w * 0.6);
  G.c(PAL.tile).t(T.PLAIN); G.push(); G.tr(0, y0 + h + 0.06, 0); G.lathe([[w * 0.68, 0], [w * 0.2, 0.2], [0.03, 0.34]], 4, 0); G.pop();
  G.c(0xe2d7b6).t(A.l, 1, 1); face(G, A, -w / 2, y0 + 0.02, w / 2, y0 + h - 0.02, w / 2, false); face(G, A, -w / 2, y0 + 0.02, w / 2, y0 + h - 0.02, -w / 2, true);
  G.t(Bt.l, 1, 1); G.push(); G.ry(PI / 2); face(G, Bt, -w / 2, y0 + 0.02, w / 2, y0 + h - 0.02, w / 2, false); face(G, Bt, -w / 2, y0 + 0.02, w / 2, y0 + h - 0.02, -w / 2, true); G.pop();
  G.c(PAL.woodDark).t(T.WOOD, 1.5, 0.4, true); for (k = 0; k < 4; k++) { sx = k & 1 ? 1 : -1; sz = k & 2 ? 1 : -1; G.box(sx * w / 2 - 0.02, y0, sz * w / 2 - 0.02, sx * w / 2 + 0.02, y0 + h, sz * w / 2 + 0.02, 3 + 48); }
  return { h: y0 + h + 0.4 };
};
/* 酒旗/幌子：杆顶横出一根短杆，挂一幅会飘的布。o: h 杆高, w 布宽, len 布长, col, col2(条纹), stripes, text, arm 横杆朝向(±1 沿 X) */
Pr.flag = function (G, o) {
  o = o || {}; var h = o.h || 4.2, w = o.w || 0.62, len = o.len || 1.7, arm = o.arm || 1, nv = 5, nu = o.stripes || 1, i, j, x0 = arm > 0 ? 0.12 : -0.12 - w, R = o.text ? Pr.text(o.text, true) : null, ph = (o.phase || 0);
  if (o.pole !== false) { G.c(PAL.wood).t(T.WOOD, 1.5, 0.4, true); G.cyl(0, 0, 0, 0, h + 0.25, 0, 0.05, 0.035, 6, 2); G.beam(arm * -0.08, h, 0, arm * (w + 0.22), h, 0, 0.035, 0.035, 3); }
  G.dbl(true);
  for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) {
    var xa = x0 + w * i / nu, xb = x0 + w * (i + 1) / nu, ya = h - 0.03 - len * j / nv, yb = h - 0.03 - len * (j + 1) / nv, wa = 0.34 * Math.pow(j / nv, 1.3), wb = 0.34 * Math.pow((j + 1) / nv, 1.3);
    G.c(nu > 1 && (i & 1) ? (o.col2 !== undefined ? o.col2 : 0xdcd2b8) : (o.col !== undefined ? o.col : 0xd6cba8));
    if (R) G.t(R.l, 1, 1); else G.t(T.CLOTH, 1.2, 1.2);
    var u0 = R ? R.u0 + (R.u1 - R.u0) * i / nu : xa, u1 = R ? R.u0 + (R.u1 - R.u0) * (i + 1) / nu : xb, va = R ? R.vT + (R.vB - R.vT) * j / nv : ya, vb = R ? R.vT + (R.vB - R.vT) * (j + 1) / nv : yb;
    var a, b, c, d; G.w(wb, ph); a = G.v(xa, yb, 0, 0, 0, 1, u0, vb); b = G.v(xb, yb, 0, 0, 0, 1, u1, vb); G.w(wa, ph); c = G.v(xb, ya, 0, 0, 0, 1, u1, va); d = G.v(xa, ya, 0, 0, 0, 1, u0, va); G.f(a, b, c); G.f(a, c, d);
    G.w(wb, ph); a = G.v(xa, yb, 0, 0, 0, -1, u0, vb); b = G.v(xb, yb, 0, 0, 0, -1, u1, vb); G.w(wa, ph); c = G.v(xb, ya, 0, 0, 0, -1, u1, va); d = G.v(xa, ya, 0, 0, 0, -1, u0, va); G.f(a, c, b); G.f(a, d, c);
  }
  G.dbl(false); G.w(0, 0); return { h: h };
};
/* 大伞。o: r 伞面半径, h 伞高, col, tilt 倾斜(弧度), sq 方伞 */
Pr.umbrella = function (G, o) {
  o = o || {}; var r = o.r || 1.45, h = o.h || 2.5, seg = o.sq ? 4 : 10, col = o.col !== undefined ? o.col : 0xcdbf9c, i;
  G.c(PAL.wood).t(T.WOOD, 1.5, 0.4, true); G.cyl(0, 0, 0, 0, h + 0.1, 0, 0.04, 0.035, 6, 0);
  if (o.base !== false) { G.c(PAL.stone).t(T.STONE, 1, 1); G.cbox(0, 0.09, 0, 0.42, 0.18, 0.42); }
  G.push(); G.tr(0, h - 0.36, 0); if (o.tilt) G.rz(o.tilt); if (o.sq) G.ry(PI / 4);
  G.c(col).t(T.CLOTH, 1.5, 1.5); G.lathe([[r, 0], [r * 0.62, 0.2], [r * 0.25, 0.36], [0.05, 0.46]], seg, 0);
  G.c(QM.mul(col, 0.8)); G.lathe([[r, -0.13], [r, 0]], seg, 0);
  G.c(QM.mul(col, 0.62)); G.lathe([[0.05, 0.42], [r * 0.62, 0.17], [r, -0.03]], seg, 0);
  G.det(true); G.c(PAL.woodDark).t(T.PLAIN); for (i = 0; i < seg; i++) { var a = (i + 0.5) / seg * TAU; G.beam(0, 0.4, 0, cos(a) * r * 0.98, -0.02, sin(a) * r * 0.98, 0.018, 0.02, 0); } G.det(false);
  G.c(PAL.dark); G.sphere(0, 0.5, 0, 0.06, 0.07, 0.06, 5, 3);
  G.pop(); return { r: r, h: h };
};
/* 桌、凳 */
Pr.table = function (G, o) {
  o = o || {}; var w = o.w || 1.3, d = o.d || 0.8, h = o.h || 0.74, i; G.c(o.col !== undefined ? o.col : PAL.wood).t(T.WOOD, 1.2, 1.2);
  G.box(-w / 2, h - 0.05, -d / 2, w / 2, h, d / 2); G.c(PAL.woodDark);
  for (i = 0; i < 4; i++) { var sx = i & 1 ? 1 : -1, sz = i & 2 ? 1 : -1; G.box(sx * (w / 2 - 0.08) - 0.03, 0, sz * (d / 2 - 0.08) - 0.03, sx * (w / 2 - 0.08) + 0.03, h - 0.05, sz * (d / 2 - 0.08) + 0.03, 63 - 12); }
  if (o.ware) { G.det(true); G.c(0xd8cfb8).t(T.PLAIN); var rng = o.rng || new QM.RNG(7); for (i = 0; i < o.ware; i++) { var x = rng.r(-w / 2 + 0.15, w / 2 - 0.15), z = rng.r(-d / 2 + 0.12, d / 2 - 0.12); G.push(); G.tr(x, h, z); if (rng.chance(0.3)) { G.c(0x6f6558); G.lathe([[0.035, 0], [0.06, 0.07], [0.03, 0.15], [0.035, 0.19]], 6, 2); G.c(0xd8cfb8); } else G.lathe([[0.03, 0], [0.065, 0.045]], 6, 1); G.pop(); } G.det(false); }
  return { w: w, d: d, h: h };
};
Pr.bench = function (G, o) {
  o = o || {}; var w = o.w || 1.2, h = o.h || 0.44, d = o.d || 0.24; G.c(PAL.wood).t(T.WOOD, 1.2, 1.2); G.box(-w / 2, h - 0.04, -d / 2, w / 2, h, d / 2);
  G.c(PAL.woodDark); G.box(-w / 2 + 0.1, 0, -d / 2 + 0.02, -w / 2 + 0.15, h - 0.04, d / 2 - 0.02, 63 - 12); G.box(w / 2 - 0.15, 0, -d / 2 + 0.02, w / 2 - 0.1, h - 0.04, d / 2 - 0.02, 63 - 12);
};
/* 容器和货 */
Pr.basket = function (G, r, h, fill, col) {
  G.c(col !== undefined ? col : 0xa98f5e).t(T.MAT, 3, 3); G.lathe([[r * 0.72, 0], [r, h]], 8, 1);
  if (fill !== undefined && fill !== null) { G.c(fill).t(T.PLAIN); G.sphere(0, h * 0.96, 0, r * 0.93, r * 0.38, r * 0.93, 7, 3); } else { G.c(0x5d4c36); G.disc(0, h * 0.5, 0, r * 0.84, 8, 1); }
};
Pr.jar = function (G, r, h, col) { G.c(col !== undefined ? col : 0x6b5d4c).t(T.PLAIN); G.lathe([[r * 0.55, 0], [r, h * 0.45], [r * 0.9, h * 0.72], [r * 0.45, h * 0.92], [r * 0.52, h]], 8, 3); };
Pr.barrel = function (G, r, h, col) { G.c(col !== undefined ? col : 0x7a5f43).t(T.WOOD, 2, 2, true); G.lathe([[r * 0.84, 0], [r, h * 0.5], [r * 0.84, h]], 8, 3); G.det(true); G.c(PAL.dark).t(T.PLAIN); G.lathe([[r * 0.93, h * 0.2], [r * 0.955, h * 0.25]], 8, 0); G.lathe([[r * 0.955, h * 0.75], [r * 0.93, h * 0.8]], 8, 0); G.det(false); };
Pr.sack = function (G, x, y, z, rx, ry, rz, col) { G.c(col !== undefined ? col : 0xb5a37c).t(T.CLOTH, 1.5, 1.5); G.sphere(x, y, z, rx, ry, rz, 7, 4); };
/* 一垛麻包：nx×nz 个一层，摞 ny 层 */
Pr.sackPile = function (G, nx, nz, ny, rng, col) {
  rng = rng || new QM.RNG(3); var i, j, k;
  for (k = 0; k < ny; k++) for (i = 0; i < nx - (k > 1 ? 1 : 0); i++) for (j = 0; j < nz; j++) Pr.sack(G, (i - (nx - 1 - (k > 1 ? 1 : 0)) / 2) * 0.62 + rng.r(-0.05, 0.05), 0.15 + k * 0.26, (j - (nz - 1) / 2) * 0.86 + rng.r(-0.05, 0.05), 0.32, 0.16, 0.44, QM.jit(col !== undefined ? col : 0xb5a37c, rng, 0.05, 0.01));
};
Pr.crate = function (G, w, h, d, col) { G.c(col !== undefined ? col : PAL.woodLight).t(T.WOOD, 1.5, 1.5); G.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, 63 - 8); };
/* 摊子：一张案子摆着货。kind: food 蒸饼果子 / fruit 筐 / jars 坛罐 / cloth 布匹 / mixed */
Pr.stall = function (G, o) {
  o = o || {}; var w = o.w || 1.8, d = o.d || 0.85, h = o.h || 0.72, rng = o.rng || new QM.RNG(11), kind = o.kind || 'mixed', i, n;
  Pr.table(G, { w: w, d: d, h: h, col: PAL.woodLight });
  G.push(); G.tr(0, h, 0);
  if (kind === 'food' || kind === 'mixed') { n = floor(w / 0.45); for (i = 0; i < n; i++) { var x = -w / 2 + 0.25 + i * (w - 0.5) / max(1, n - 1); G.c(0x8b7350).t(T.WOOD, 2, 2); G.cbox(x, 0.02, 0, 0.36, 0.04, d * 0.7); G.det(true); G.c(i & 1 ? 0xd9cdb0 : 0xc8a877).t(T.PLAIN); for (var k = 0; k < 6; k++) G.sphere(x - 0.1 + (k % 3) * 0.1, 0.07, -0.14 + floor(k / 3) * 0.26, 0.05, 0.035, 0.05, 5, 3); G.det(false); } }
  if (kind === 'fruit') { n = max(2, floor(w / 0.55)); for (i = 0; i < n; i++) { G.push(); G.tr(-w / 2 + 0.3 + i * (w - 0.6) / max(1, n - 1), 0, 0); Pr.basket(G, 0.22, 0.16, rng.pick([0xa58a4a, 0x9a6a4a, 0x8f9360, 0xb8a070])); G.pop(); } }
  if (kind === 'jars') { n = max(2, floor(w / 0.38)); for (i = 0; i < n; i++) { G.push(); G.tr(-w / 2 + 0.22 + i * (w - 0.44) / max(1, n - 1), 0, rng.r(-0.1, 0.1)); Pr.jar(G, 0.13, 0.3, rng.pick([0x6b5d4c, 0x7a6a55, 0x54483c])); G.pop(); } }
  if (kind === 'cloth') { n = max(2, floor(w / 0.4)); for (i = 0; i < n; i++) { G.c(rng.pick([0xcfc3a6, 0x8fa0a8, 0xb98a7a, 0x9fa88a, 0xd9cdb2])).t(T.CLOTH, 2, 2); G.push(); G.tr(-w / 2 + 0.25 + i * (w - 0.5) / max(1, n - 1), 0.07, 0); G.rx(PI / 2); G.cyl(0, -d * 0.36, 0, 0, d * 0.36, 0, 0.07, 0.07, 6, 3); G.pop(); } }
  G.pop(); return { w: w, d: d, h: h };
};
/* 井：田字形井口 */
Pr.well = function (G) {
  G.c(PAL.stone).t(T.STONE, 1, 1); G.box(-0.95, 0, -0.95, 0.95, 0.32, 0.95, 63 - 8 - 4);
  G.c(0x2f2a24).t(T.PLAIN); G.quad(-0.8, 0.2, 0.8, 0.8, 0.2, 0.8, 0.8, 0.2, -0.8, -0.8, 0.2, -0.8);
  G.c(PAL.stone).t(T.STONE, 1, 1); G.box(-0.95, 0.2, -0.95, -0.72, 0.32, 0.95, 4 + 1); G.box(0.72, 0.2, -0.95, 0.95, 0.32, 0.95, 4 + 2); G.box(-0.72, 0.2, 0.72, 0.72, 0.32, 0.95, 4 + 32); G.box(-0.72, 0.2, -0.95, 0.72, 0.32, -0.72, 4 + 16);
  G.box(-0.72, 0.2, -0.09, 0.72, 0.32, 0.09, 4 + 16 + 32); G.box(-0.09, 0.2, -0.72, 0.09, 0.32, 0.72, 4 + 1 + 2);
};
/* 台阶：从 y=H 往 +Z 方向下到地面 */
Pr.steps = function (G, w, n, rise, run, col) { var i; G.c(col !== undefined ? col : PAL.stone).t(T.STONE, 1, 1); for (i = 0; i < n; i++) G.box(-w / 2, 0, i * run, w / 2, (n - i) * rise, (i + 1) * run, 63 - 8 - (i ? 32 : 0)); };
/* 草垛、石碾 */
Pr.haystack = function (G, r, h) { G.c(PAL.thatch).t(T.THATCH, 0.6, 0.6); G.lathe([[r, 0], [r * 1.05, h * 0.35], [r * 0.6, h * 0.8], [0.05, h]], 9, 0); };
Pr.roller = function (G) { G.c(PAL.stone).t(T.STONE, 1, 1); G.push(); G.tr(0, 0.28, 0); G.rz(PI / 2); G.cyl(0, -0.4, 0, 0, 0.4, 0, 0.28, 0.25, 9, 3); G.pop(); G.c(PAL.woodDark).t(T.WOOD); G.box(-0.5, 0.26, -0.03, 0.5, 0.31, 0.03); };
/* 木料堆 */
Pr.timber = function (G, n, len, rng) { rng = rng || new QM.RNG(5); var i; G.t(T.WOOD, 1.2, 0.5, true); for (i = 0; i < n; i++) { G.c(QM.jit(PAL.woodLight, rng, 0.06, 0.01)); var x = (i % 4 - 1.5) * 0.2, y = 0.09 + floor(i / 4) * 0.17; G.cyl(x, y, -len / 2 + rng.r(-0.2, 0.2), x + rng.r(-0.05, 0.05), y, len / 2 + rng.r(-0.2, 0.2), 0.085, 0.075, 6, 3); } };
/* 拴马桩/系缆桩 */
Pr.post = function (G, h, r) { G.c(PAL.woodDark).t(T.WOOD, 1.5, 0.4, true); G.cyl(0, -0.3, 0, 0, h || 1.1, 0, r || 0.07, (r || 0.07) * 0.9, 6, 2); };
/* 跳板 */
Pr.plank = function (G, x0, y0, z0, x1, y1, z1, w) { G.c(PAL.woodLight).t(T.WOOD, 1, 1); G.beam(x0, y0, z0, x1, y1, z1, w || 0.45, 0.06, 3); };
/* 炊烟的出处（由特效模块画） */
QM.smokes = [];
Pr.smoke = function (G, x, y, z, s) { var p = G.pt(x, y, z); QM.smokes.push([p[0], p[1], p[2], s || 1]); };
})();
