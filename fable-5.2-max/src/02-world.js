/* 02-world.js — 世界坐标和地形
 * 原画坐标 (u, v)：以 ref/overview.jpg 的像素为单位，u 向右 0..6000（画心约 128..5874），v 向下 0..281。
 * 世界坐标：X = (u-3000)*0.08（约 1 单位 = 1 米），Z = (v-140.5)*0.16（按原画约 30° 的俯视角还原进深）。
 * 卷首（郊野）在右，卷尾（城内）在左，与原画一致。 */
(function () {
'use strict';
var QM = window.QM, floor = Math.floor, abs = Math.abs, sqrt = Math.sqrt, PAL = QM.PAL;

QM.ux = function (u) { return (u - 3000) * 0.08; };
QM.vz = function (v) { return (v - 140.5) * 0.16; };
QM.xu = function (x) { return x / 0.08 + 3000; };
QM.zv = function (z) { return z / 0.16 + 140.5; };
QM.UMIN = 128; QM.UMAX = 5874;
QM.WATER_Y = -0.7;
QM.SECTIONS = [
  { id: 'country', name: '郊野春色', u0: 4420, u1: 5874, desc: '卷首。汴京郊外薄雾疏林，驮炭的驴队过小桥进城；老柳新绿，农舍、打麦场、菜畦之间，踏青扫墓的轿马正往回走。' },
  { id: 'river', name: '汴河虹桥', u0: 2380, u1: 4420, desc: '全卷高潮。汴河码头漕船卸粮，纤夫拉船逆水而上；一艘大船放倒桅杆正要过虹桥，船上桥上一片呼喊，桥头摊贩车轿挤作一团。' },
  { id: 'city', name: '城门街市', u0: 128, u1: 2380, desc: '卷尾。过护城河、穿城门，驼队出城；城里孙羊正店彩楼欢门高耸，十字街口车水马龙，直到赵太丞家医铺门前。' }
];
QM.sectionAt = function (u) { var s = QM.SECTIONS; return u >= s[0].u0 ? s[0] : u >= s[1].u0 ? s[1] : s[2]; };

/* ---------- 水域（原画坐标的多边形） ---------- */
var NB = [[5050, 640], [4900, 520], [4760, 420], [4620, 330], [4560, 290], [4540, 262], [4500, 228], [4455, 196], [4425, 176], [4370, 163], [4300, 152], [4250, 142], [4215, 128], [4190, 104], [4150, 98],
  [3930, 97], [3700, 96], [3560, 96], [3520, 90], [3470, 62], [3410, 50], [3400, 30], [3392, 22], [3262, 21], [3240, 45], [3190, 50], [3152, 60], [3128, 70], [3118, 65], [3090, 47], [2960, 48], [2910, 47], [2860, 36],
  [2700, 32], [2610, 30], [2575, 14], [2555, 0], [2545, -40], [2540, -160], [2540, -420]];
var SB = [[5250, 760], [5000, 640], [4700, 500], [4400, 400], [4100, 350], [3800, 310], [3620, 280], [3563, 268], [3460, 262], [3425, 242], [3392, 223], [3340, 214], [3300, 200], [3200, 186],
  [3080, 180], [3040, 170], [2992, 154], [2970, 137], [2962, 128], [2930, 108], [2899, 89], [2886, 93], [2866, 113], [2842, 127], [2800, 131], [2600, 133], [2450, 136], [2345, 135], [2318, 100], [2316, 60], [2334, 30], [2380, 0], [2400, -40], [2420, -160], [2420, -420]];
QM.RIVER_NB = NB; QM.RIVER_SB = SB;
/* 河心线（下游→上游：东南→西北）。水流方向与之相反。 */
QM.RIVER_C = [[5100, 660], [4830, 470], [4600, 345], [4420, 245], [4250, 195], [4000, 170], [3700, 165], [3480, 150], [3300, 118], [3120, 115], [2950, 95], [2800, 85], [2620, 84], [2480, 80], [2440, 40], [2462, -40], [2480, -160], [2480, -420]];
var WATER = [
  NB.concat(SB.slice().reverse()),
  // 卷首的沼泽水荡（含若干泥洲，画在下面）
  [[6100, 196], [5900, 198], [5770, 194], [5712, 176], [5650, 182], [5570, 164], [5490, 156], [5410, 160], [5335, 153], [5268, 170], [5210, 194], [5168, 214], [5152, 250], [5172, 300], [5400, 330], [6100, 330]],
  // 小溪（板桥下）
  [[5795, -60], [5775, 40], [5742, 105], [5708, 150], [5722, 180], [5690, 180], [5684, 150], [5712, 100], [5745, 40], [5765, -60]],
  // 护城河（与城墙平行，斜向）
  [[1230, -130], [1262, 0], [1300, 120], [1322, 200], [1345, 300], [1390, 420], [1545, 420], [1500, 300], [1476, 200], [1452, 120], [1414, 0], [1380, -130]],
  // 递铺门前的小沟
  [[1740, 113], [1852, 110], [1853, 116.5], [1741, 119.5]],
  // 城内楼后的一湾水
  [[955, 14], [1002, 12], [1006, 34], [958, 36]]
];
/* 水荡里的泥洲（把水挖掉） */
var ISLES = [
  [[5560, 207], [5690, 203], [5792, 208], [5784, 218], [5690, 220], [5570, 218]],
  [[5252, 201], [5380, 196], [5474, 203], [5462, 212], [5350, 214], [5262, 212]],
  [[5400, 242], [5550, 238], [5642, 246], [5626, 256], [5500, 258], [5412, 252]],
  [[5704, 246], [5850, 242], [5922, 252], [5842, 262], [5722, 260]],
  [[5222, 238], [5330, 234], [5384, 244], [5322, 252], [5232, 248]],
  [[5480, 222], [5560, 220], [5600, 227], [5550, 233], [5484, 231]]
];
QM.WATER_POLYS = WATER;

/* ---------- 道路与行走路线（原画坐标折线，第三个数是半宽，单位米） ---------- */
var RT = QM.ROUTES = {
  main: [[5990, 76, 1.2], [5874, 93, 1.2], [5790, 110, 1.2], [5738, 128, 1.1], [5716, 151, 0.8], [5654, 166, 0.8], [5630, 170, 1.1], [5560, 156, 1.3], [5480, 149, 1.4], [5400, 146, 1.4], [5330, 142, 1.5],
    [5270, 150, 1.4], [5215, 166, 1.3], [5160, 190, 1.3], [5107, 232, 1.2], [5045, 244, 1.2], [4975, 250, 1.3], [4930, 245, 1.3], [4880, 240, 1.4], [4800, 234, 1.5], [4740, 226, 1.5], [4690, 215, 1.5],
    [4655, 195, 1.5], [4625, 170, 1.5], [4585, 150, 1.6], [4545, 132, 1.8], [4500, 122, 2.2], [4450, 118, 2.2], [4400, 114, 2.2], [4365, 106, 2.2], [4338, 90, 1.8], [4322, 62, 1.6], [4300, 38, 1.6],
    [4262, 27, 2.0], [4180, 24, 2.0], [4100, 20, 2.0], [4020, 15, 2.0], [3950, 17, 2.2], [3890, 22, 2.6], [3830, 28, 2.6], [3800, 14, 2.0], [3770, -8, 1.6], [3720, -16, 1.5], [3620, -16, 1.5],
    [3540, -10, 1.5], [3482, -4, 1.4], [3452, 12, 1.3], [3432, 34, 1.3], [3404, 22, 1.2], [3390, 13, 1.2], [3340, 12, 1.3], [3290, 13, 1.3], [3245, 14, 1.3], [3205, 24, 1.5], [3168, 26, 2.0],
    [3125, 31, 2.7], [2892, 125, 2.7], [2884, 158, 3.0], [2866, 190, 3.0], [2810, 212, 3.0], [2755, 232, 3.0], [2722, 256, 2.2], [2702, 285, 2.0], [2650, 303, 2.0], [2500, 308, 2.0], [2350, 306, 2.0],
    [2220, 302, 2.0], [2140, 290, 2.2], [2105, 262, 2.5], [2080, 232, 2.6], [2052, 206, 2.8], [2015, 186, 3.0], [1970, 170, 3.0], [1925, 154, 3.0], [1870, 146, 2.8], [1800, 146, 3.0], [1730, 144, 3.6],
    [1660, 158, 5.0], [1590, 172, 5.5], [1520, 190, 4.6], [1470, 202, 3.6], [1300, 202, 3.6], [1255, 203, 3.6], [1215, 207, 2.8], [1185, 205.5, 2.0], [1150, 195, 1.5], [1060, 161.25, 1.5], [1038, 154, 2.0], [1000, 158, 2.8], [955, 170, 3.4],
    [900, 178, 4.0], [800, 180, 4.0], [700, 184, 4.0], [620, 182, 4.5], [540, 178, 5.0], [460, 176, 4.5], [380, 176, 4.0], [300, 174, 3.6], [230, 172, 3.4], [170, 170, 3.0], [128, 168, 2.6],
    [40, 166, 2.5], [-90, 166, 2.5]],
  tomb: [[4878, -70, 1.2], [4852, 10, 1.2], [4838, 60, 1.2], [4805, 98, 1.3], [4745, 116, 1.4], [4680, 122, 1.5], [4610, 124, 1.5], [4545, 132, 1.5]],
  veg: [[4700, 18, 0.6], [4600, 42, 0.6], [4500, 62, 0.6], [4470, 100, 0.8]],
  quay: [[4460, 152, 1.5], [4400, 144, 1.8], [4330, 140, 1.6], [4270, 133, 1.4], [4300, 100, 1.3], [4322, 62, 1.3]],
  nearbank: [[2884, 158, 2.0], [2925, 178, 1.6], [2965, 194, 1.5], [3040, 204, 1.5], [3120, 206, 1.5], [3200, 206, 1.5], [3290, 212, 1.5], [3370, 228, 1.3], [3430, 258, 1.3], [3480, 300, 1.3]],
  farbank: [[3125, 31, 2.0], [3075, 24, 1.8], [2980, 20, 1.6], [2880, 18, 1.5], [2760, 20, 1.5], [2650, 20, 1.5], [2600, 16, 1.3], [2580, -10, 1.2], [2568, -80, 1.2]],
  cross: [[590, -70, 3.0], [565, 30, 3.5], [545, 100, 4.0], [520, 160, 4.5], [485, 215, 3.5], [450, 265, 3.0], [425, 330, 3.0]],
  lane: [[2322, 64, 1.5], [2250, 58, 1.8], [2180, 56, 2.0], [2110, 62, 2.5], [2090, 100, 3.0], [2078, 150, 3.0], [2056, 196, 2.5]],
  upper: [[1740, 96, 2.0], [1660, 74, 2.6], [1595, 66, 2.6], [1548, 100, 2.6], [1512, 160, 2.6]]
};
/* 虹桥：桥身轴线（南端→北端）在地面上的两个落点与桥面参数 */
QM.BRIDGE = { s: [2892, 125], n: [3125, 31], width: 8.2, top: 5.85, span: 16.24 };
/* 城门：门洞东口（城外一侧）在原画上的位置、门洞朝外的方向（世界坐标 XZ）和门洞长度 */
QM.GATE = { e: [1150, 195], dir: [0.8, 0.6], len: 9 };
/* 护城河平桥 */
QM.MOATBRIDGE = { u0: 1296, u1: 1474, v0: 172, v1: 232, y: 0.55 };

/* ---------- 高度场 ---------- */
var GX0 = -262, GZ0 = -72, CELL = 0.5, NX = 1048, NZ = 262, HG = null, MG = null;
QM.GRID = { x0: GX0, z0: GZ0, cell: CELL, nx: NX, nz: NZ };
function polyPath(ctx, pts, sx, sz, ox, oz, dv) {
  ctx.beginPath();
  for (var i = 0; i < pts.length; i++) { var x = (QM.ux(pts[i][0]) - ox) * sx, z = (QM.vz(pts[i][1] + (dv || 0)) - oz) * sz; if (i) ctx.lineTo(x, z); else ctx.moveTo(x, z); }
  ctx.closePath();
}
function boxBlur(src, w, h, r) {
  var tmp = new Float32Array(w * h), x, y, s, k = 1 / (2 * r + 1), i;
  for (y = 0; y < h; y++) { s = 0; for (x = -r; x <= r; x++) s += src[y * w + (x < 0 ? 0 : x >= w ? w - 1 : x)]; for (x = 0; x < w; x++) { tmp[y * w + x] = s * k; var a = x - r, b = x + r + 1; s += src[y * w + (b >= w ? w - 1 : b)] - src[y * w + (a < 0 ? 0 : a)]; } }
  for (x = 0; x < w; x++) { s = 0; for (y = -r; y <= r; y++) s += tmp[(y < 0 ? 0 : y >= h ? h - 1 : y) * w + x]; for (y = 0; y < h; y++) { src[y * w + x] = s * k; var c = y - r, d = y + r + 1; s += tmp[(d >= h ? h - 1 : d) * w + x] - tmp[(c < 0 ? 0 : c) * w + x]; } }
  void i;
}
QM.buildTerrain = function () {
  // 水域掩膜：用 canvas 把多边形栅格化到 0.5 米的格网上，再模糊成缓坡。
  // 大水面（汴河、水荡、护城河）用宽的模糊，岸线才平滑；小溪小沟用窄的。
  var c = document.createElement('canvas'); c.width = NX; c.height = NZ; var ctx = c.getContext('2d'), i;
  function raster(ids, holes) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, NX, NZ); ctx.fillStyle = '#fff';
    for (i = 0; i < ids.length; i++) { polyPath(ctx, WATER[ids[i]], 1 / CELL, 1 / CELL, GX0, GZ0, -4); ctx.fill(); }
    if (holes) { ctx.fillStyle = '#000'; for (i = 0; i < ISLES.length; i++) { polyPath(ctx, ISLES[i], 1 / CELL, 1 / CELL, GX0, GZ0, -4); ctx.fill(); } }
    var im = ctx.getImageData(0, 0, NX, NZ).data, M = new Float32Array(NX * NZ);
    for (i = 0; i < NX * NZ; i++) M[i] = im[i * 4] / 255;
    return M;
  }
  var big = raster([0, 1, 3], true), small = raster([2, 4, 5], false);
  boxBlur(big, NX, NZ, 3); boxBlur(big, NX, NZ, 3); boxBlur(small, NX, NZ, 1); boxBlur(small, NX, NZ, 2);
  MG = new Float32Array(NX * NZ); HG = new Float32Array(NX * NZ);
  for (var z = 0; z < NZ; z++) for (var x = 0; x < NX; x++) {
    var k = z * NX + x, wx = GX0 + x * CELL, wz = GZ0 + z * CELL, b = big[k], sm = small[k];
    // 郊野微微起伏；镇上、城里平
    var roll = QM.smooth(100, 150, wx), h = roll * (QM.fbm(wx * 0.045 + 7, wz * 0.06 + 3, 3) - 0.48) * 0.5;
    h += (QM.fbm(wx * 0.3, wz * 0.3, 2) - 0.5) * 0.05;
    var db = b < 0.22 ? 0 : b < 0.78 ? -1.4 * (b - 0.22) / 0.56 : -1.4 - 0.6 * (b - 0.78) / 0.22, ds = -1.5 * QM.smooth(0.12, 0.8, sm);
    HG[k] = h * (1 - QM.smooth(0.03, 0.3, Math.max(b, sm))) + Math.min(db, ds);
    MG[k] = Math.max(b, sm > 0.42 ? 0.5 + sm * 0.5 : sm);
  }
  QM._MG = MG; QM._HG = HG;
};
function sampleGrid(G, x, z) {
  var fx = (x - GX0) / CELL, fz = (z - GZ0) / CELL; fx = fx < 0 ? 0 : fx > NX - 1.001 ? NX - 1.001 : fx; fz = fz < 0 ? 0 : fz > NZ - 1.001 ? NZ - 1.001 : fz;
  var xi = floor(fx), zi = floor(fz), tx = fx - xi, tz = fz - zi, k = zi * NX + xi;
  return (G[k] * (1 - tx) + G[k + 1] * tx) * (1 - tz) + (G[k + NX] * (1 - tx) + G[k + NX + 1] * tx) * tz;
}
/* 地面高度 */
QM.H = function (x, z) { return sampleGrid(HG, x, z); };
/* 水域程度 0..1（>0.4 基本就是水面） */
QM.wet = function (x, z) { return sampleGrid(MG, x, z); };
/* 按原画坐标取世界位置 [x, y, z] */
QM.P = function (u, v) { var x = QM.ux(u), z = QM.vz(v); return [x, QM.H(x, z), z]; };

/* 可行走的桥面等“台面”：decks[i] = {cx, cz, ax, az(轴向单位向量), hl(半长), hw(半宽), fn(s∈[-1,1], t∈[-1,1]) → y} */
var decks = QM.decks = [];
QM.addDeck = function (d) { decks.push(d); };
QM.surf = function (x, z) {
  var h = sampleGrid(HG, x, z), i;
  for (i = 0; i < decks.length; i++) { var d = decks[i], dx = x - d.cx, dz = z - d.cz, s = dx * d.ax + dz * d.az, t = -dx * d.az + dz * d.ax; if (abs(s) <= d.hl && abs(t) <= d.hw) { var y = d.fn(s / d.hl, t / d.hw); if (y > h) h = y; } }
  return h;
};

/* ---------- 地面彩绘（一张与世界对位的大贴图，道路、岸线、田畦、屋影都画在上面） ---------- */
var GT = { w: 4096, h: 1024, x0: -262, z0: -72, ppm: 4096 / 524, canvas: null, ctx: null };
QM.GT = GT;
function gx(x) { return (x - GT.x0) * GT.ppm; } function gz(z) { return (z - GT.z0) * GT.ppm; }
function css(c, a) { if (typeof c === 'number') c = QM.rgb(c); return 'rgba(' + Math.round(c[0] * 255) + ',' + Math.round(c[1] * 255) + ',' + Math.round(c[2] * 255) + ',' + (a === undefined ? 1 : a) + ')'; }
QM.css = css;
/* 只留下模糊的影子：把形状画到画布外，用 shadowOffset 把软边影子投回来（各浏览器都支持） */
function soft(ctx, blur, color, draw) {
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = blur; ctx.shadowOffsetX = 20000; ctx.shadowOffsetY = 0; ctx.translate(-20000, 0); ctx.fillStyle = '#000'; ctx.strokeStyle = '#000'; draw(ctx); ctx.restore();
}
function pathUV(ctx, pts, close) { ctx.beginPath(); for (var i = 0; i < pts.length; i++) { var x = gx(QM.ux(pts[i][0])), z = gz(QM.vz(pts[i][1])); if (i) ctx.lineTo(x, z); else ctx.moveTo(x, z); } if (close) ctx.closePath(); }
var paint = QM.paint = {
  /* 一条软边的路：uv 折线，width 米 */
  road: function (pts, width, color, alpha, blur) {
    var ctx = GT.ctx; soft(ctx, (blur === undefined ? 0.9 : blur) * GT.ppm, css(color || PAL.road, alpha === undefined ? 0.55 : alpha), function (c) { c.lineWidth = width * GT.ppm; c.lineJoin = 'round'; c.lineCap = 'round'; pathUV(c, pts); c.stroke(); });
  },
  /* 软边色块（uv 多边形） */
  patch: function (pts, color, alpha, blur) { var ctx = GT.ctx; soft(ctx, (blur === undefined ? 1.2 : blur) * GT.ppm, css(color, alpha), function (c) { pathUV(c, pts, true); c.fill(); }); },
  /* 世界坐标的软椭圆 */
  blob: function (x, z, rx, rz, rot, color, alpha, blur) {
    var ctx = GT.ctx; soft(ctx, (blur === undefined ? Math.min(rx, rz) * 0.6 : blur) * GT.ppm, css(color, alpha), function (c) { c.beginPath(); c.ellipse(gx(x), gz(z), rx * GT.ppm, rz * GT.ppm, -(rot || 0), 0, 6.2832); c.fill(); });
  },
  /* 屋影/物影：世界坐标的软矩形，yaw 为物体朝向 */
  shadow: function (x, z, w, d, yaw, alpha, blur) {
    var ctx = GT.ctx; ctx.save(); ctx.globalCompositeOperation = 'multiply';
    soft(ctx, (blur === undefined ? 0.7 : blur) * GT.ppm, css(0x5a4a3a, alpha === undefined ? 0.5 : alpha), function (c) { c.translate(gx(x), gz(z)); c.rotate(-(yaw || 0)); c.fillRect(-w / 2 * GT.ppm, -d / 2 * GT.ppm, w * GT.ppm, d * GT.ppm); });
    ctx.restore();
  },
  /* 细线（车辙、田垄、岸边水线） */
  line: function (pts, width, color, alpha) { var ctx = GT.ctx; ctx.save(); ctx.strokeStyle = css(color, alpha); ctx.lineWidth = Math.max(1, width * GT.ppm); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; pathUV(ctx, pts); ctx.stroke(); ctx.restore(); },
  lineW: function (x0, z0, x1, z1, width, color, alpha) { var ctx = GT.ctx; ctx.save(); ctx.strokeStyle = css(color, alpha); ctx.lineWidth = Math.max(1, width * GT.ppm); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(gx(x0), gz(z0)); ctx.lineTo(gx(x1), gz(z1)); ctx.stroke(); ctx.restore(); }
};
QM.initGroundPaint = function () {
  var c = GT.canvas = document.createElement('canvas'); c.width = GT.w; c.height = GT.h; var ctx = GT.ctx = c.getContext('2d'), i, rng = new QM.RNG(77);
  ctx.fillStyle = css(PAL.ground); ctx.fillRect(0, 0, GT.w, GT.h);
  // 大块的浓淡：低分辨率噪声放大
  var n = document.createElement('canvas'); n.width = 512; n.height = 128; var nc = n.getContext('2d'), im = nc.createImageData(512, 128), k = 0, x, y;
  for (y = 0; y < 128; y++) for (x = 0; x < 512; x++) { var f = QM.fbm(x * 0.045, y * 0.045, 4), g = QM.fbm(x * 0.15 + 40, y * 0.15, 3), v = (f - 0.5) * 1.5 + (g - 0.5) * 0.6; im.data[k] = v > 0 ? 205 : 92; im.data[k + 1] = v > 0 ? 178 : 72; im.data[k + 2] = v > 0 ? 134 : 50; im.data[k + 3] = Math.min(255, abs(v) * 120); k += 4; }
  nc.putImageData(im, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(n, 0, 0, GT.w, GT.h);
  // 郊野的草色：淡淡的橄榄绿斑
  for (i = 0; i < 260; i++) { var u = rng.r(4300, 6000), vv = rng.r(-120, 400), a = rng.r(0.05, 0.13); paint.blob(QM.ux(u), QM.vz(vv), rng.r(3, 9), rng.r(2, 5), rng.r(-0.4, 0.4), PAL.grass, a, 2.5); }
  for (i = 0; i < 120; i++) paint.blob(rng.r(-250, 250), rng.r(-70, -24), rng.r(4, 12), rng.r(3, 6), 0, PAL.grass, rng.r(0.04, 0.1), 3);
  // 草点：三两笔短划，郊野和河岸多，街市少
  ctx.save(); ctx.lineCap = 'round';
  for (i = 0; i < 3600; i++) { var tu = i < 2400 ? rng.r(4300, 5950) : rng.r(128, 4300), tv = rng.r(-110, 400), tx = gx(QM.ux(tu)), tz = gz(QM.vz(tv)), tn = rng.i(2, 4), tj;
    ctx.strokeStyle = css(rng.chance(0.5) ? 0x5d5a38 : 0x4f4330, rng.r(0.1, 0.24)); ctx.lineWidth = rng.r(0.7, 1.1); ctx.beginPath();
    for (tj = 0; tj < tn; tj++) { var ta = rng.r(-0.9, 0.9), tl = rng.r(1.6, 3.4); ctx.moveTo(tx + tj * 1.4, tz); ctx.lineTo(tx + tj * 1.4 + Math.sin(ta) * tl, tz - Math.cos(ta) * tl); }
    ctx.stroke(); }
  ctx.restore();
  // 道路
  var name; for (name in RT) { var r = RT[name], w = 0; for (i = 0; i < r.length; i++) w += r[i][2]; w = w / r.length * 2 + 1.2; paint.road(r, w, PAL.road, 0.72, 1.0); }
  for (name in RT) { r = RT[name]; w = 0; for (i = 0; i < r.length; i++) w += r[i][2]; w = w / r.length * 2; paint.road(r, w * 0.55, 0xcdb48c, 0.5, 0.6); }
  // 场院、码头、街市的空场
  var yards = [
    [[5326, 104], [5384, 102], [5388, 132], [5330, 134]], [[4296, 96], [4460, 92], [4470, 150], [4380, 158], [4300, 146]], [[3776, 6], [3944, 4], [3948, 92], [3776, 94]],
    [[2700, 132], [2960, 134], [2950, 200], [2800, 272], [2700, 276]], [[2046, 50], [2150, 50], [2150, 262], [2046, 262]], [[1500, 52], [1700, 52], [1706, 232], [1500, 232]],
    [[1196, 150], [1296, 150], [1296, 228], [1196, 228]], [[128, 148], [1000, 148], [1000, 204], [128, 204]], [[500, 0], [640, 0], [640, 110], [500, 110]], [[380, 200], [520, 200], [500, 281], [370, 281]],
    [[3400, 24], [3470, 24], [3476, 62], [3404, 52]], [[4470, 62], [4660, 64], [4664, 104], [4470, 104]]
  ];
  for (i = 0; i < yards.length; i++) paint.patch(yards[i], PAL.road, 0.6, 1.6);
  // 车辙与脚印的碎点
  for (name in RT) { r = RT[name]; if (r[0][2] < 1.4 && name !== 'main') continue; for (i = 0; i < r.length - 1; i++) { for (var j = 0; j < 2; j++) { var o = (j ? 1 : -1) * 0.55; ctx.save(); ctx.strokeStyle = css(PAL.roadDark, 0.16); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(gx(QM.ux(r[i][0])), gz(QM.vz(r[i][1]) + o)); ctx.lineTo(gx(QM.ux(r[i + 1][0])), gz(QM.vz(r[i + 1][1]) + o)); ctx.stroke(); ctx.restore(); } } }
  // 岸：湿泥的深色晕 + 水边一道墨线
  ctx.save(); ctx.globalCompositeOperation = 'multiply';
  for (i = 0; i < WATER.length; i++) soft(ctx, 1.6 * GT.ppm, css(0x7a6648, 0.75), function (c2) { polyPathG(c2, WATER[i]); c2.lineWidth = 3.4 * GT.ppm; c2.lineJoin = 'round'; c2.stroke(); c2.fill(); });
  ctx.restore();
  for (i = 0; i < ISLES.length; i++) paint.patch(ISLES[i], PAL.mud, 0.9, 0.5);
};
function polyPathG(ctx, pts) { ctx.beginPath(); for (var i = 0; i < pts.length; i++) { var x = gx(QM.ux(pts[i][0])), z = gz(QM.vz(pts[i][1] - 4)); if (i) ctx.lineTo(x, z); else ctx.moveTo(x, z); } ctx.closePath(); }

/* ---------- 地面网格 ---------- */
QM.buildGround = function (scene) {
  var tex = new THREE.CanvasTexture(GT.canvas); tex.anisotropy = 4; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; QM.groundTex = tex;
  var mat = new THREE.MeshLambertMaterial({ map: tex }), useArr = !!QM.texArr;
  mat.onBeforeCompile = function (sh) {
    if (useArr) { sh.uniforms.uArr = { value: QM.texArr };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGxz;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGxz = position.xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform mediump sampler2DArray uArr;\nvarying vec2 vGxz;')
        .replace('#include <map_fragment>', '#include <map_fragment>\nvec3 qmD = texture(uArr, vec3(vGxz * 0.31, 0.0)).rgb * texture(uArr, vec3(vGxz.yx * 0.067 + 0.3, 0.0)).rgb * 4.0;\ndiffuseColor.rgb *= mix(vec3(1.0), qmD, 0.7);'); }
    QM.injectFade(sh);
  };
  QM.matGround = mat;
  var step = 1.0, x0 = -262, x1 = 262, z0 = -62, z1 = 50, nxc = 16, cw = (x1 - x0) / nxc, ci, meshes = [];
  for (ci = 0; ci < nxc; ci++) {
    var ax = x0 + ci * cw, nx = Math.round(cw / step), nz = Math.round((z1 - z0) / step), W = nx + 1, Hh = nz + 1, pos = new Float32Array(W * Hh * 3), nor = new Float32Array(W * Hh * 3), uv = new Float32Array(W * Hh * 2), idx = new Uint32Array(nx * nz * 6), i, j, k = 0;
    for (j = 0; j < Hh; j++) for (i = 0; i < W; i++) {
      var x = ax + i * cw / nx, z = z0 + j * (z1 - z0) / nz, h = QM.H(x, z), e = 0.5, hx = QM.H(x + e, z) - QM.H(x - e, z), hz = QM.H(x, z + e) - QM.H(x, z - e), l = sqrt(hx * hx + hz * hz + 4 * e * e);
      pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z; nor[k * 3] = -hx / l; nor[k * 3 + 1] = 2 * e / l; nor[k * 3 + 2] = -hz / l;
      uv[k * 2] = (x - GT.x0) / 524; uv[k * 2 + 1] = 1 - (z - GT.z0) / 131; k++;
    }
    k = 0; for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) { var q = j * W + i; idx[k++] = q; idx[k++] = q + W; idx[k++] = q + 1; idx[k++] = q + 1; idx[k++] = q + W; idx[k++] = q + W + 1; }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingSphere(); var m = new THREE.Mesh(g, mat); scene.add(m); meshes.push(m);
  }
  // 远处一大片空白的“绢地”，让地平线以外也是绢色
  var far = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshBasicMaterial({ color: PAL.silk, fog: false })); far.rotation.x = -Math.PI / 2; far.position.y = -2.6; scene.add(far);
  QM.groundMeshes = meshes;
};

/* ---------- 水面：一整张压在地形下面的水平面，只在地形低于水位处露出；墨线水纹顺流而动 ---------- */
QM.buildWater = function (scene) {
  // 噪声贴图（四方连续）
  var S = 128, data = new Uint8Array(S * S * 4), x, y, k = 0, pn = QM.pnoise;
  for (y = 0; y < S; y++) for (x = 0; x < S; x++) { data[k++] = 255 * (0.6 * pn(x / 16, y / 16, 8, 8) + 0.4 * pn(x / 8 + 3, y / 8, 16, 16)); data[k++] = 255 * (0.5 * pn(x / 8, y / 8 + 5, 16, 16) + 0.5 * pn(x / 4, y / 4, 32, 32)); data[k++] = 255 * pn(x / 32 + 1, y / 32 + 2, 4, 4); data[k++] = 255; }
  var nt = new THREE.DataTexture(data, S, S, THREE.RGBAFormat); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.minFilter = THREE.LinearMipmapLinearFilter; nt.magFilter = THREE.LinearFilter; nt.generateMipmaps = true; nt.needsUpdate = true; QM.noiseTex = nt;
  // 网格：4 米一格；每个顶点带上就近的河流方向（池塘、护城河为 0）
  var x0 = -262, x1 = 262, z0 = -62, z1 = 50, st = 4, nx = (x1 - x0) / st, nz = (z1 - z0) / st, W = nx + 1, Hh = nz + 1, pos = new Float32Array(W * Hh * 3), fl = new Float32Array(W * Hh * 3), idx = [], i, j;
  var C = QM.RIVER_C.map(function (p) { return [QM.ux(p[0]), QM.vz(p[1])]; });
  k = 0;
  for (j = 0; j < Hh; j++) for (i = 0; i < W; i++) {
    var px = x0 + i * st, pz = z0 + j * st, best = 1e9, fx = 0, fz = 0;
    for (var s = 0; s < C.length - 1; s++) { var a = C[s], b = C[s + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz, t = QM.clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / L2, 0, 1), qx = a[0] + dx * t - px, qz = a[1] + dz * t - pz, d2 = qx * qx + qz * qz, L = sqrt(L2), wgt = 1 / (d2 * d2 + 4000); if (d2 < best) best = d2; fx -= dx / L * wgt; fz -= dz / L * wgt; }
    var fl2 = sqrt(fx * fx + fz * fz) || 1; fx /= fl2; fz /= fl2;
    var near = 1 - QM.smooth(26, 40, sqrt(best));
    pos[k * 3] = px; pos[k * 3 + 1] = QM.WATER_Y; pos[k * 3 + 2] = pz; fl[k * 3] = fx * near; fl[k * 3 + 1] = fz * near; fl[k * 3 + 2] = QM.wet(px, pz); k++;
  }
  for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) {
    var q = j * W + i, wsum = fl[q * 3 + 2] + fl[(q + 1) * 3 + 2] + fl[(q + W) * 3 + 2] + fl[(q + W + 1) * 3 + 2];
    var cxm = x0 + (i + 0.5) * st, czm = z0 + (j + 0.5) * st, any = wsum > 0.001 || QM.wet(cxm, czm) > 0.001 || QM.wet(cxm - 1.5, czm - 1.5) > 0.001 || QM.wet(cxm + 1.5, czm + 1.5) > 0.001 || QM.wet(cxm - 1.5, czm + 1.5) > 0.001 || QM.wet(cxm + 1.5, czm - 1.5) > 0.001;
    if (any) idx.push(q, q + W, q + 1, q + 1, q + W, q + W + 1);
  }
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aFlow', new THREE.BufferAttribute(fl, 3)); g.setIndex(idx);
  if (!QM.uBand.value) QM.injectFade({ uniforms: {}, vertexShader: '', fragmentShader: '' });
  var mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uNoise: { value: null }, uCol: { value: new THREE.Color(PAL.water) }, uDeep: { value: new THREE.Color(PAL.waterDeep) }, uInk: { value: new THREE.Color(0x4a4032) }, uBand: { value: null }, uEnd: { value: null }, uSilk: { value: null } }]),
    fog: true,
    vertexShader: ['attribute vec3 aFlow;', 'varying vec2 vXZ;', 'varying vec3 vFlow;', QM.FADE_PARS_V, '#include <fog_pars_vertex>',
      'void main(){ vXZ = position.xz; vFlow = aFlow; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; vFade = qmFade(position);', '#include <fog_vertex>', '}'].join('\n'),
    fragmentShader: ['uniform sampler2D uNoise;', 'uniform float uTime;', 'uniform vec3 uCol;', 'uniform vec3 uDeep;', 'uniform vec3 uInk;', 'varying vec2 vXZ;', 'varying vec3 vFlow;', QM.FADE_PARS_F, '#include <fog_pars_fragment>',
      'float rip(vec2 p){',
      '  float n = texture2D(uNoise, p * vec2(0.017, 0.043)).r;',
      '  float n2 = texture2D(uNoise, p * vec2(0.071, 0.19) + 0.37).g;',
      '  return smoothstep(0.9, 0.99, sin(p.y * 2.3 + n * 10.0 + n2 * 2.4));',
      '}',
      'void main(){',
      '  vec2 fl = vFlow.xy + vec2(0.05, 0.0); float sp2 = dot(fl, fl);',
      '  float wA = fl.x * fl.x / sp2, wB = 1.0 - wA;',
      '  float T = 9.0, ph1 = fract(uTime / T), ph2 = fract(uTime / T + 0.5), w1 = 1.0 - abs(ph1 * 2.0 - 1.0), w2 = 1.0 - w1;',
      '  vec2 adv = fl * 1.5 * T, q1 = vXZ - adv * (ph1 - 0.5), q2 = vXZ - adv * (ph2 - 0.5) + 17.3;',
      '  float r = (rip(q1) * w1 + rip(q2) * w2) * wA + (rip(q1.yx) * w1 + rip(q2.yx) * w2) * wB;',
      '  float gate = smoothstep(0.36, 0.6, texture2D(uNoise, vXZ * vec2(0.011, 0.027) + 0.71).b);',
      '  float wob = texture2D(uNoise, vXZ * 0.03 - fl * uTime * 0.02).g;',
      '  float deep = smoothstep(0.35, 1.0, vFlow.z);',
      '  vec3 col = mix(uDeep, uCol, 0.3 + 0.7 * deep);',
      '  col *= 0.95 + 0.1 * wob;',
      '  col = mix(col, uInk, r * gate * 0.36);',
      '  gl_FragColor = vec4(col, 1.0);', '#include <fog_fragment>', QM.FADE_F, '}'].join('\n')
  });
  mat.uniforms.uNoise.value = nt; mat.uniforms.uBand = QM.uBand; mat.uniforms.uEnd = QM.uEnd; mat.uniforms.uSilk = QM.uSilk;
  QM.matWater = mat; var m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 1; scene.add(m); QM.waterMesh = m;
};
})();
