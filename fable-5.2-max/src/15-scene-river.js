/* 15-scene-river.js — 第二段：汴河虹桥（原画 u 2380–4420）。
 * 自右向左：码头卸粮 → 临河饭馆、漕船、纤夫 → 虹桥与桥下抢险的大船 → 桥头街市、十千脚店 → 河湾泊船、茶坊。 */
(function () {
'use strict';
var QM = window.QM;
QM.sceneRiver = function () {
  var K = QM.K, A = QM.A, Pr = QM.Pr, Lm = QM.Lm, B = QM.B, PAL = QM.PAL, T = QM.T, R = K.rng, S = K.S, E = K.E, W = K.W, N = K.N, PI = Math.PI, i, b, p, q;
  function boat(o) { QM.count.boats++; return QM.placeBoat(o); }
  function tbl(n, o) { return function (G, f) { K.tables(G, f, n, o); }; }
  function pennant(G, x, y, z, w, h, col, ph) { G.c(col).t(T.CLOTH, 1, 1); G.dbl(true); G.w(0, ph); var a = G.v(x, y, z, 0, 0, 1, 0, 0), c = G.v(x + w, y, z, 0, 0, 1, 1, 0); G.w(0.25, ph); var d = G.v(x + w * 0.5, y - h, z, 0, 0, 1, 0.5, 1); G.f(a, d, c); G.w(0, 0); G.dbl(false); }

  /* ================= 码头：卸粮、饭铺、泊船（u 4200–4540） ================= */
  K.shop(4268, 124, 9.4, 4.6, { yaw: -0.12, h: 2.7, inside: function (G, f) { K.tables(G, f, 3); K.man(G, 3.9, 1.5, W, 'tray', { role: 'worker', prop: 8, y: f.plat }); } });
  K.blds([
    [4387, 84, 5.4, 3.6, { inside: tbl(2) }],
    [4366, 46, 5.6, 4.6, { storeys: 2, balc: 0.6, front: ['lattice', 'door'], front2: 'rail', h: 2.7 }],
    [4236, 9, 5.6, 4, { front: ['open', 'half'] }], [4160, 6, 5.2, 4, { front: ['half', 'open'] }], [4104, 4, 6, 4, { inside: tbl(2) }], [4042, 2, 5.4, 4, { front: ['lattice', 'open'] }], [3976, 0, 5, 4, { front: ['open', 'half'] }]
  ]);
  K.at(4428, 36, 0.3, function (G) {                                             // 高台上的小亭
    G.c(PAL.stone).t(T.STONE, 1, 1); G.box(-1.9, -0.3, -1.9, 1.9, 1.15, 1.9, 63 - 8); G.push(); G.tr(0, 0, 1.9); Pr.steps(G, 1.3, 5, 0.23, 0.28); G.pop();
    G.push(); G.tr(0, 1.15, 0); B.house(G, { w: 2.9, d: 2.9, h: 2.3, roof: 'hip', lr: 0.25, front: 'rail', back: 'rail', side: 'rail', plat: 0.04, bays: 1, seed: 77 }); G.pop();
    K.man(G, 0.3, 0.2, S, 'lean', { role: 'gent', y: 1.2 });
  }); QM.count.buildings++;
  K.at(4352, 102, 0, function (G) {                                               // 挂着一串小旗的高竿
    Pr.post(G, 6.4, 0.07); G.w(0, 0); G.line(0, 6.3, 0, 2.6, 0.5, 0.7, 0x4a4032, 0x4a4032, 0, 0);
    for (var k = 1; k < 7; k++) { var t = k / 7.5; pennant(G, 2.6 * t - 0.12, 6.3 - 5.8 * t, 0.7 * t, 0.26, 0.36, [0xc9bea4, 0x8fa0a8, 0xb98a7a][k % 3], k * 0.9); }
  });
  K.willow(4222, 122, { h: 5.6, r: 0.6, lean: 0.4, dir: 3.6, crown: 8 }); K.willow(4470, 150, { h: 5.4, r: 0.6, crown: 7.5, lean: 0.25, dir: 0.5 }); K.willow(4512, 190, { h: 6.2, r: 0.75, crown: 8.5, lean: 0.2, dir: 5 }); K.willow(4530, 128, { h: 4.6, r: 0.5, crown: 6 });
  K.at(4246, 150, -0.15, function (G) {                                           // 水边的木栈台
    G.c(0xa58c66).t(T.WOOD, 0.8, 0.8); G.box(-1.6, 0.25, -2.6, 1.6, 0.37, 2.2); G.c(PAL.woodDark).t(T.WOOD, 1.5, 0.4, true);
    for (var a = -1; a <= 1; a += 2) for (var c = -2; c <= 2; c += 2) G.cyl(a * 1.45, -2.4, c, a * 1.45, 0.25, c, 0.09, 0.08, 5, 0);
    K.man(G, 0.5, 1.2, S, 'squat', { role: 'worker', y: 0.37 }); K.man(G, -0.6, 0.2, E, 'stand', { role: 'towns', y: 0.37 });
  });
  K.umb(4292, 134, { r: 1.7 }); K.stallAt(4296, 137, 0.2, { kind: 'food', cust: 2 });
  /* 卸粮：货主坐在麻包上发筹，脚夫背着麻包从船上下来 */
  K.at(4394, 134, 0.25, function (G) { Pr.sackPile(G, 4, 2, 3, R); K.man(G, -0.2, 0, 0.2, 'sit', { role: 'towns', y: 0.38 }); G.tr(2.9, 0, 0.9); G.ry(0.5); Pr.sackPile(G, 3, 2, 2, R); });
  K.fig(4378, 141, E, 'point', { role: 'towns' }); A.group(3, { u: 4402, v: 105, roles: ['towns', 'gent', 'worker'] }); K.fig(4345, 139, N, 'sleeves', { role: 'gent' }); K.fig(4446, 107, W, 'stand', { role: 'traveler', prop: 4 });
  K.fig(4420, 131, W + 0.4, 'lift', { role: 'porter', prop: 0, garb: 3 }); K.fig(4409, 147, N, 'bow', { role: 'porter', prop: 9 });
  var b1 = boat({ u: 4322, v: 206, heading: PI - 0.28, type: 'cargo', L: 15, load: 0.8, seed: 41, sacks: 7 });
  var b2 = boat({ u: 4366, v: 214, heading: PI - 0.2, type: 'cargo', L: 14, load: 0.35, seed: 42 });
  var b3 = boat({ u: 4412, v: 222, heading: PI - 0.45, type: 'cargo', L: 12, load: 0.6, seed: 43, sacks: 4 });
  var b4 = boat({ u: 4480, v: 258, heading: E - 0.2, type: 'small', L: 8.5, seed: 44 });
  var b5 = boat({ u: 4278, v: 192, heading: PI + 0.25, type: 'cargo', L: 13, load: 0.5, seed: 45 });
  var b6 = boat({ u: 4118, v: 128, heading: E, type: 'passenger', L: 14, seed: 46 });
  var g1 = K.gangplank(b1, 0.93, 0.2, 4357, 153, 0.9), g3 = K.gangplank(b3, 0.93, 0.2, 4450, 184, 0.8);
  K.crew(b1, [[0.86, -0.3, PI, 'lift', { garb: 3 }], [0.8, 0.4, 2, 'stand'], [0.5, 0, 0.4, 'point', { roof: 0 }], [0.16, 0, 1.4, 'sit', { roof: 1 }]]);
  K.crew(b2, [[0.9, 0.1, -0.6, 'haul'], [0.55, 0.2, 2.5, 'squat', { roof: 0 }], [0.15, 0.2, 0.3, 'stand', { roof: 1 }]]);
  K.crew(b3, [[0.88, -0.2, 0.5, 'bow', { prop: 9, role: 'porter' }], [0.45, 0.1, -1.2, 'sit', { roof: 0 }]]);
  K.crew(b4, [[0.2, 0, 0.3, 'squat'], [0.8, 0, PI, 'pole', { prop: 7 }]]);
  K.crew(b5, [[0.5, 0, PI, 'sit', { roof: 0 }], [0.9, 0, 0.5, 'haul'], [0.13, 0, 0, 'lookUp', { roof: 1 }]]);
  K.crew(b6, [[0.9, 0.3, 0.3, 'stand'], [0.86, -0.3, 2, 'talk', { role: 'gent' }], [0.5, 0.4, 1.5, 'sit', { roof: 0, role: 'gent' }], [0.4, -0.3, -1.5, 'sit', { roof: 0, role: 'towns' }], [0.03, 0, 0, 'stand']]);
  K.scull(b6, { n: 1 });
  /* 背麻包的脚夫：船 → 跳板 → 麻包堆 → 铺子里（两头都藏得住，循环走） */
  var wp = function (u, v, hw) { return [QM.ux(u), QM.vz(v), hw || 0.6]; };
  A.addRoute('unload', [[g1.a[0], g1.a[2], 0.3], [g1.b[0], g1.b[2], 0.35], wp(4372, 146), wp(4392, 126, 0.8), wp(4412, 112, 0.8), wp(4404, 96, 0.5), wp(4392, 80, 0.4)], { h0: true, h1: true, smooth: 1 });
  for (i = 0; i < 6; i++) A.walker({ route: 'unload', dir: 1, role: 'porter', prop: 9, garb: i % 2 ? 3 : 2, lat: 0.1, v: 0.82 + 0.03 * i });
  for (i = 0; i < 3; i++) A.walker({ route: 'unload', dir: -1, role: 'porter', prop: 0, garb: 2, lat: 0.25, v: 1.05 });
  A.addRoute('unload3', [[g3.a[0], g3.a[2], 0.3], [g3.b[0], g3.b[2], 0.35], wp(4440, 160), wp(4428, 142, 0.7)], { h0: true, smooth: 1 });
  for (i = 0; i < 3; i++) A.walker({ route: 'unload3', dir: i ? 1 : -1, role: 'porter', prop: i ? 9 : 0, lat: 0.1, v: 0.85 });
  K.label(4398, 126, '码头卸粮', 3.4); K.label(4322, 200, '漕船', 5.2);
  A.crowd('quay', 7, { mix: [['porter', 2], ['worker', 2], ['towns', 1], ['boatman', 1]] });
  K.figs([[4318, 66, S, 'stand', { role: 'porter', prop: 1 }], [4290, 46, E, 'talk', { role: 'towns' }], [4262, 44, S, 'vendor', { role: 'towns' }], [4280, 42, W, 'stand', { role: 'worker' }]]);
  K.stallAt(4266, 40, 0.3, { kind: 'mixed', cust: 1 }); K.at(4197, 14, 0, function (G) { Pr.signPost(G, '新酒', { ph: 2.6, cs: 0.3 }); });
  A.group(3, { u: 4120, v: 14, acts: ['sit', 'sitDrink', 'talk'] }); K.stallAt(4078, 9, 0, { kind: 'food', umb: true, cust: 2 }); K.stallAt(4012, 8, 0, { kind: 'fruit', cust: 1 });

  /* ================= 临河饭馆、货栈、漕船（u 3700–4200） ================= */
  K.shop(4035, 93, 16.8, 6.4, { h: 3.0, plat: 0.75, bays: 7, front: ['rail', 'rail', 'rail', 'lattice', 'lattice', 'wall', 'wall'], back: 'wall', inside: function (G, f) {
    K.tea(G, -7, 1.6, { n: 3, y: f.plat }); K.tea(G, -4.6, 1.4, { n: 2, y: f.plat, rot: PI / 2 }); K.tea(G, -2.3, 1.7, { n: 4, y: f.plat }); K.tea(G, -6, -1.3, { n: 2, y: f.plat });
    K.man(G, -5.7, 2.75, S, 'lean', { y: f.plat, role: 'gent' }); K.man(G, -3.4, 2.75, S + 0.3, 'lean', { y: f.plat, role: 'towns' }); K.man(G, -1.1, 2.3, W, 'tray', { y: f.plat, role: 'worker', prop: 8 });
    G.c(PAL.woodDark).t(T.WOOD, 1.5, 0.4, true); for (var k = -8; k <= 8; k += 2) G.cyl(k, -2.6, 3.45, k, f.plat, 3.45, 0.11, 0.1, 5, 0);
    G.push(); G.tr(-5.9, f.plat, 3.2); B.awning(G, { w: 5.2, dep: 1.5, y0: 2.75, y1: 2.35, kind: 'cloth', col: 0x8fa0a8, poles: 0 }); G.pop();
  } });
  K.label(4035, 80, '临河饭馆', 6);
  K.shop(3900, 77, 6.4, 4.4, { front: ['wall', 'door', 'wall'], wallCol: 0xd6ccb2, h: 3.0 });
  K.at(3912, 8, 0.15, function (G) {                                             // 木料架
    G.c(PAL.woodDark).t(T.WOOD, 1.5, 0.4, true); G.cyl(-2, -0.2, 0, -2, 2.6, 0, 0.07, 0.06, 5, 0); G.cyl(2, -0.2, 0, 2, 2.6, 0, 0.07, 0.06, 5, 0); G.beam(-2.2, 2.5, 0, 2.2, 2.5, 0, 0.08, 0.08, 3);
    G.c(PAL.woodLight); for (var k = 0; k < 11; k++) { var x = -1.8 + k * 0.36; G.cyl(x, 0, 0.9, x + R.r(-0.1, 0.1), R.r(3.2, 4.4), -0.25, 0.035, 0.025, 4, 0); }
    G.push(); G.tr(3.4, 0, 0.6); G.ry(1.2); Pr.timber(G, 7, 3.6, R); G.pop();
  });
  K.shop(3740, 52, 7, 5, { front: 'open', side: 'open', inside: function (G, f) { K.tables(G, f, 3, { z: -1.1 }); K.tables(G, f, 3, { z: 1.2 }); K.man(G, 0.4, 0, E, 'tray', { role: 'worker', prop: 8, y: f.plat }); } });
  K.figs([[3757, 60, W, 'stand', { role: 'traveler', head: 3 }], [3960, 88, S, 'lookUp', { role: 'boatman' }], [3852, 84, S + 0.4, 'point', { role: 'towns' }], [3838, 88, N, 'talk', { role: 'worker' }]]);
  var bm = boat({ u: 3797, v: 160, heading: W - 0.03, type: 'cargo', L: 21, mast: 'up', load: 0.6, seed: 51 });
  K.crew(bm, [[0.42, 0.3, 0.2, 'point', { roof: 0 }], [0.55, -0.3, 0, 'lookUp', { roof: 0 }], [0.66, 0.1, 0.1, 'haul', { roof: 0 }], [0.92, 0.2, 0.3, 'pole', { prop: 7 }], [0.86, -0.4, -0.2, 'pole', { prop: 7 }], [0.82, 0.1, 0, 'wave'], [0.16, 0, 0, 'stand', { roof: 1 }], [0.2, 0.5, 0.5, 'haul', { roof: 1 }]]);
  var be = boat({ u: 3995, v: 128, heading: W + 0.04, type: 'cargo', L: 14, load: 0.85, seed: 52, sacks: 5 });
  K.crew(be, [[0.5, 0, 1.3, 'sit', { roof: 0 }], [0.9, 0.2, 1.8, 'squat'], [0.14, 0, 1.6, 'stand', { roof: 1 }]]);
  var bf = boat({ u: 3885, v: 109, heading: W, type: 'small', L: 9, seed: 53 }), bg = boat({ u: 3775, v: 110, heading: W, type: 'passenger', L: 10, seed: 54 });
  K.crew(bf, [[0.15, 0, 0.4, 'squat'], [0.82, 0, 1.2, 'haul']]); K.crew(bg, [[0.9, 0, 1.4, 'stand', { role: 'gent' }], [0.5, 0, 1.6, 'sit', { roof: 0 }], [0.03, 0, 0, 'squat']]);
  K.gangplank(be, 0.5, -1, 3992, 96, 0.7);
  /* 纤夫拉船：六个人弓着身子在北岸拉，纤绳系在桅顶 */
  var tu = 3462, tv = 52, th = Math.atan2(QM.ux(3412) - QM.ux(3458), QM.vz(30) - QM.vz(50)), tp = [];
  for (i = 0; i < 6; i++) { var fu = tu - i * 9.4, fv = tv - i * 4.1, m = K.fig(fu, fv, th, 'tracker', { role: 'boatman', prop: 10, ph: i * 0.17, garb: i % 3 === 1 ? 3 : 2, head: i % 2 ? 2 : 6 }); tp.push([m.x, m.y + 1.18, m.z]); }
  K.rope(bm.w(bm.info.apex), tp[0], 1.3); for (i = 0; i < 5; i++) K.rope(tp[i], tp[i + 1], 0.04);
  K.label(3438, 40, '纤夫', 3); K.label(3797, 150, '逆水拉纤的漕船', 12.5);
  K.blds([[3678, 52, 4.6, 4.4, { front: ['lattice', 'door'] }], [3572, 54, 4.6, 4.4, { front: ['door', 'wall'] }], [3524, 48, 5.4, 4.5, { front: ['wall', 'door', 'wall'], wallCol: 0xd6ccb2 }], [3310, 1, 6, 4, { front: ['open', 'half', 'open'] }], [3368, 0, 4.6, 4, { front: ['half', 'open'] }]]);
  K.shop(3628, 68, 5.2, 4.4, { plat: 0.7, front: 'rail', side: 'rail', back: 'lattice', roof: 'hip', inside: function (G, f) { K.tea(G, -1.2, 0.2, { n: 3, y: f.plat }); K.tea(G, 1.2, -0.3, { n: 2, y: f.plat, rot: PI / 2 }); K.man(G, 0.4, 1.75, S, 'lean', { y: f.plat, role: 'gent' }); } });
  K.fence([[3560, 80], [3596, 84]], 'wattle', { h: 1.1 }); K.willow(3480, 46, { h: 5.2, r: 0.6, crown: 7.5, lean: 0.25, dir: 2 });
  var ba = boat({ u: 3600, v: 120, heading: E, type: 'passenger', L: 16, seed: 55 });
  K.crew(ba, [[0.86, 0.2, 0.3, 'stand', { role: 'towns' }], [0.92, -0.3, 2.6, 'squat'], [0.55, 0.3, 1.4, 'sit', { roof: 0, role: 'gent' }], [0.4, -0.2, 0.3, 'stand', { roof: 0 }], [0.7, 0.1, -1.2, 'sit', { roof: 0, role: 'towns' }]]); K.scull(ba, { n: 2, sc: 1.3 });
  b = boat({ u: 3567, v: 170, heading: W - 0.2, type: 'sampan', seed: 56 }); K.crew(b, [[0.6, 0, 0, 'sit', { role: 'towns' }]]); K.scull(b, { n: 1, sc: 0.75, t: 0.06 });
  b = boat({ u: 3575, v: 252, heading: E + 0.25, type: 'small', L: 8, seed: 57 }); K.crew(b, [[0.2, 0, 0.3, 'squat'], [0.82, 0, 2.6, 'sit']]);
  b = boat({ u: 3325, v: 40, heading: W, type: 'cargo', L: 11, load: 0.4, seed: 58 }); K.crew(b, [[0.5, 0, 1.4, 'sit', { roof: 0 }], [0.9, 0, 1.5, 'squat']]);
  b = boat({ u: 3245, v: 63, heading: W + 0.08, type: 'passenger', L: 10, seed: 59 }); K.crew(b, [[0.9, 0.2, 0.5, 'stand', { role: 'gent' }], [0.86, -0.4, 2.2, 'talk', { role: 'towns' }], [0.5, 0, 1.4, 'sit', { roof: 0 }], [0.04, 0, 0.2, 'stand']]);
  /* 河心：六七个人合摇一支大橹的小船 */
  b = boat({ u: 3478, v: 150, heading: W - 0.35, type: 'small', L: 9.5, B: 2.5, awn: false, seed: 60 }); K.scull(b, { n: 6, sc: 1.7, t: 0.05 }); K.crew(b, [[0.86, 0, 0.2, 'pole', { prop: 7 }], [0.72, 0.3, 0.6, 'point']]);
  K.label(3478, 140, '合力摇橹', 3.4);
  b = boat({ u: 3495, v: 249, heading: E + 0.1, type: 'small', L: 9.5, seed: 61 }); K.crew(b, [[0.2, 0.2, 1.5, 'lean', { role: 'woman' }], [0.86, 0, 0.6, 'squat']]);
  K.fig(3437, 262, N, 'sit', { role: 'traveler', head: 3 });

  /* ================= 虹桥 ================= */
  Lm.rainbowBridge();
  var RB = Lm.RB, o0 = RB.pt(0, 0, 0), o1 = RB.pt(0, 1, 0), by = Math.atan2(o1[0] - o0[0], o1[2] - o0[2]);
  function bfig(x, z, rel, act, o) { var c = RB.pt(x, z, 0); o = o || {}; o.x = c[0]; o.z = c[2]; o.y = c[1]; o.hd = by + rel; o.act = act; o.rng = R; return A.man(o); }
  function bstall(x, z, o) { var near = z > 0, c = RB.pt(x, z, 0), sl = Math.atan((RB.dy(x + 0.3) - RB.dy(x - 0.3)) / 0.6); K.atW(c[0], c[1], c[2], by + (near ? PI : 0), function (G) { G.rz(near ? -sl : sl); K.vend(G, 0, 0, 0, o); }); }
  bstall(-8.3, -3.15, { kind: 'food', w: 1.3, umb: true, ur: 1.3 }); bstall(-5.2, -3.15, { kind: 'jars', w: 1.3 }); bstall(-1.6, -3.15, { kind: 'fruit', w: 1.4, umb: true, ur: 1.45 }); bstall(2.2, -3.15, { kind: 'mixed', w: 1.3 }); bstall(6.2, -3.15, { kind: 'food', w: 1.3, umb: true, ur: 1.3 });
  bstall(-9.2, 3.15, { kind: 'cloth', w: 1.3, umb: true, ur: 1.35, sq: true }); bstall(8.6, 3.15, { kind: 'fruit', w: 1.3, umb: true, ur: 1.3 });
  var LOOK = ['lean', 'lean', 'point', 'lean', 'wave', 'lean', 'point', 'lookUp'];
  for (i = 0; i < 21; i++) bfig(-6.6 + i * 0.66 + R.r(-0.12, 0.12), 3.62 + R.r(-0.05, 0.05), R.r(-0.3, 0.3), R.pick(LOOK), { role: A.pickRole(R) });         // 近栏：看船的人挤了一排
  for (i = 0; i < 8; i++) bfig(-5 + i * 1.3 + R.r(-0.3, 0.3), 2.85 + R.r(-0.1, 0.1), R.r(-0.4, 0.4), R.pick(['point', 'wave', 'stand', 'talk', 'point']), { role: A.pickRole(R) });
  bfig(2.4, 3.6, 0.1, 'haul', { role: 'worker' }); bfig(3.3, 3.55, -0.1, 'haul', { role: 'worker' }); bfig(0.4, 3.6, 0, 'wave', { role: 'towns' });
  for (i = 0; i < 7; i++) bfig(-3.4 + i * 1.1 + R.r(-0.2, 0.2), -3.62, PI + R.r(-0.3, 0.3), R.pick(['lean', 'lean', 'point']), { role: A.pickRole(R) });                 // 远栏
  var BC = [[-7.4, -2.3], [-4.6, -2.25], [-1.2, -2.3], [2.6, -2.3], [5.9, -2.25], [-8.8, 2.3], [8.1, 2.3]];
  for (i = 0; i < BC.length; i++) bfig(BC[i][0] + R.r(-0.3, 0.3), BC[i][1], BC[i][1] < 0 ? PI : 0, R.pick(['stand', 'talk', 'point', 'hold']), { role: A.pickRole(R) });
  K.label(3008, 78, '虹桥', 5.2, true);
  /* 桥下：放倒桅杆抢着过桥的大船，船工有的撑篙、有的喊叫、有的抛缆 */
  var bc = boat({ u: 3128, v: 96, heading: -1.05, type: 'cargo', L: 17, mast: 'tilt', mastAng: 0.95, load: 0.5, seed: 62 });
  K.crew(bc, [[0.36, 0.3, -0.6, 'pole', { roof: 0, prop: 7 }], [0.44, -0.4, 2.2, 'point', { roof: 0 }], [0.5, 0.2, 0.3, 'wave', { roof: 0 }], [0.56, -0.2, -1.2, 'haul', { roof: 0 }], [0.62, 0.4, 0.9, 'pole', { roof: 0, prop: 7 }], [0.68, -0.3, 0.2, 'point', { roof: 0 }], [0.72, 0.1, 2.8, 'haul', { roof: 0 }],
    [0.9, 0.3, 0.4, 'pole', { prop: 7 }], [0.94, -0.2, -0.3, 'pole', { prop: 7 }], [0.85, 0, 0.2, 'wave'], [0.81, 0.5, 1.2, 'haul'], [0.82, -0.5, -0.9, 'lookUp'],
    [0.14, 0.2, 0, 'haul', { roof: 1 }], [0.2, -0.3, 0.4, 'point', { roof: 1 }], [0.1, 0, -0.2, 'lookUp', { roof: 1 }]]);
  K.scull(bc, { n: 3, sc: 1.6, t: 0.03 });
  K.label(3128, 92, '放桅过桥', 5.5);
  b = boat({ u: 3036, v: 77, heading: W - 0.15, type: 'passenger', L: 11, seed: 63 }); K.crew(b, [[0.9, 0, 0.3, 'pole', { prop: 7 }], [0.5, 0.3, 1.2, 'point', { roof: 0 }], [0.4, -0.2, 0, 'lookUp', { roof: 0 }], [0.04, 0, 0, 'stand']]);
  b = boat({ u: 3305, v: 138, heading: W - 0.5, type: 'sampan', seed: 64 }); K.crew(b, [[0.6, 0, 0, 'sit']]); K.scull(b, { n: 1, sc: 0.75, t: 0.06 });
  b = boat({ u: 3296, v: 182, heading: E + 0.4, type: 'small', L: 8, seed: 65 }); K.crew(b, [[0.84, 0, 2.4, 'pole', { prop: 7 }], [0.2, 0, 0, 'squat']]);
  b = boat({ u: 3130, v: 169, heading: W + 0.05, type: 'cargo', L: 10, load: 0.4, seed: 66 }); K.crew(b, [[0.5, 0, -1.3, 'wave', { roof: 0 }], [0.9, 0, -1, 'point'], [0.14, 0, -1.2, 'lookUp', { roof: 1 }]]);
  /* 北桥头、北岸街 */
  K.blds([[3178, 4, 5.4, 4.4, { storeys: 2, balc: 0.6, front: ['lattice', 'open'], front2: 'rail' }], [3068, 8, 5, 4, { front: ['open', 'half'] }], [3005, 5, 5.2, 4, { inside: tbl(2) }], [2944, 4, 4.6, 4, { front: ['half', 'open'] }],
    [2800, 4, 5.4, 4, { front: ['open', 'half'] }], [2738, 6, 5, 4, { inside: tbl(2) }], [2632, 6, 5.6, 4, { front: ['lattice', 'door'] }]]);
  K.shop(2888, 46, 4.6, 3, { plat: 0.65, front: 'rail', side: 'rail', inside: function (G, f) { K.tea(G, -0.9, 0, { n: 2, y: f.plat }); K.tea(G, 1, 0.1, { n: 3, y: f.plat, rot: PI / 2 }); G.c(PAL.woodDark).t(T.WOOD, 1.5, 0.4, true); for (var k = -2; k <= 2; k += 2) G.cyl(k, -2.4, 1.6, k, f.plat, 1.6, 0.1, 0.09, 5, 0); } });
  K.trees('willow', [[2682, 30, 4.6, { r: 0.5, crown: 6.5 }], [3215, 34, 4.8, { r: 0.5, crown: 6.5 }], [3254, 18, 4.4, { r: 0.46, crown: 6 }], [2968, 40, 4, { r: 0.44, crown: 5.4 }]]);
  K.stallAt(3150, 40, S, { kind: 'food', umb: true, cust: 2 }); K.stallAt(3098, 14, S, { kind: 'mixed', cust: 1 }); A.group(3, { u: 3035, v: 30 }); A.group(2, { u: 2830, v: 26 }); K.stallAt(2772, 10, S, { kind: 'fruit', umb: true, cust: 1 });
  b = boat({ u: 2830, v: 46, heading: W, type: 'small', L: 8, seed: 67 }); K.crew(b, [[0.2, 0, 1.2, 'squat'], [0.8, 0, 1.6, 'haul']]);
  b = boat({ u: 2644, v: 48, heading: W, type: 'passenger', L: 11, seed: 68 }); K.crew(b, [[0.9, 0, 1.5, 'stand', { role: 'gent' }], [0.5, 0.2, 1.5, 'sit', { roof: 0 }], [0.6, -0.2, 1.6, 'sit', { roof: 0, role: 'towns' }]]);
  b = boat({ u: 2752, v: 46, heading: W + 0.1, type: 'small', L: 7.5, seed: 69 }); K.crew(b, [[0.85, 0, 1.2, 'squat']]);
  /* 南桥头：摊贩、凉棚食店、车马挤作一团 */
  K.stallAt(2835, 142, E, { kind: 'food', umb: true, ur: 1.7, cust: 2 }); K.stallAt(2948, 160, W, { kind: 'fruit', umb: true, ur: 1.6, cust: 2 }); K.stallAt(2904, 224, W, { kind: 'mixed', umb: true, cust: 2 }); K.umb(2892, 216, { r: 1.5 });
  K.at(2782, 160, E, function (G) { B.awning(G, { w: 3.2, dep: 2.3, y0: 2.5, y1: 2.05, kind: 'mat', poles: 2 }); G.push(); G.tr(-0.9, 0, 0.5); Pr.jar(G, 0.26, 0.6); G.tr(0.6, 0, 0.2); Pr.jar(G, 0.22, 0.5); G.tr(0.55, 0, -0.1); Pr.jar(G, 0.25, 0.56); G.pop(); K.vend(G, 0.3, 1.5, 0, { kind: 'jars', cust: 2 }); G.c(PAL.woodDark).t(T.WOOD, 1.5, 0.4, true); G.cyl(-1.5, 0, 0, -1.5, 2.5, 0, 0.06, 0.05, 5, 0); G.cyl(1.5, 0, 0, 1.5, 2.5, 0, 0.06, 0.05, 5, 0); });
  K.shed(3000, 192, 4.8, 3.2, { kind: 'mat', h: 2.3, inside: function (G, f) { K.tables(G, f, 2, { z: 0 }); K.man(G, 2, 1.2, W, 'tray', { role: 'worker', prop: 8 }); } });
  K.umb(3040, 184, { r: 1.6 }); K.stallAt(3044, 187, S, { kind: 'food', cust: 2 }); K.umb(3090, 192, { r: 1.5 }); K.stallAt(3092, 195, S, { kind: 'fruit', cust: 1 });
  A.group(2, { u: 2826, v: 176, roles: ['gent', 'towns'] }); A.group(3, { u: 2934, v: 184 }); A.group(3, { u: 2800, v: 238 }); A.group(4, { u: 2762, v: 268, roles: ['towns', 'gent', 'child', 'traveler'] }); K.fig(2842, 262, W, 'stand', { role: 'porter', prop: 13 });
  A.group(2, { u: 3312, v: 204, roles: ['gent', 'towns'] });
  K.blds([[2978, 222, 8, 5.5, { roof: 'xie', front: ['lattice', 'open', 'lattice'] }], [3110, 226, 11, 6, { back: 'open', front: ['lattice', 'door', 'door', 'lattice'], inside: function (G, f) { K.tables(G, f, 4, { z: -1.4 }); K.man(G, 1, -2.4, N, 'tray', { role: 'worker', prop: 8, y: f.plat }); } }],
    [3290, 232, 10, 6, { roof: 'xie' }], [2905, 268, 6, 5], [3040, 272, 7, 5], [3200, 274, 7, 5], [3378, 266, 6, 5, { yaw: PI + 0.3 }]], { yaw: PI });
  K.umb(3196, 242, { r: 1.6 }); K.stallAt(3198, 246, S, { kind: 'food', cust: 2 });
  K.willow(3338, 212, { h: 7, r: 0.95, crown: 10, lean: 0.18, dir: 3 }); K.willow(3402, 236, { h: 5, r: 0.6, crown: 7 });
  K.at(2748, 248, 0, function (G) { Lm.biaomu(G, 10.5); });

  /* ================= 十千脚店 ================= */
  K.shop(2648, 258, 6.4, 5, { yaw: 0.22, storeys: 2, balc: 0.7, h: 3.0, h2: 2.7, front: ['lattice', 'open', 'lattice'], front2: 'rail', roof: 'xie', inside: function (G, f) {
    var y2 = f.plat + f.h + 0.62; K.tea(G, -1.4, 0, { n: 3, y: y2 }); K.tea(G, 1.4, 0.2, { n: 2, y: y2 }); K.man(G, 0.2, 2.85, S, 'lean', { y: y2, role: 'gent' });
    G.push(); G.tr(0, 0, f.d / 2 + 0.9); Lm.cailou(G, { w: 6.6, h: 11.5, seed: 3 }); G.pop();
    G.push(); G.tr(1.2, 0, f.d / 2 + 2.1); Pr.lampBox(G, ['十千', '脚店']); G.pop();
    G.push(); G.tr(4.7, 0, f.d / 2 + 0.6); Pr.flag(G, { stripes: 3, col: 0x8fa0a8, h: 6.4, w: 0.9, len: 2.6 }); G.pop();
    K.man(G, -0.8, f.d / 2 + 1.9, S, 'bow', { role: 'worker' }); K.man(G, 2.2, f.d / 2 + 2.6, W, 'talk', { role: 'gent' });
  } });
  K.label(2652, 262, '十千脚店', 8.5, true);
  A.animal('horse', { u: 2697, v: 268, hd: N + 0.3, act: 'idle', load: 2, halter: true });
  K.shop(2496, 238, 11, 5.6, { storeys: 2, balc: 0.7, h: 3.0, roof: 'xie', wen: true, front: 'lattice', front2: 'open', side2: 'lattice', back2: 'lattice', inside: function (G, f) {
    var y2 = f.plat + f.h + 0.62; K.tea(G, -3.6, 0.6, { n: 3, y: y2 }); K.tea(G, -0.6, 0.4, { n: 4, y: y2 }); K.tea(G, 2.8, 0.7, { n: 2, y: y2 }); K.man(G, 1.2, 3.05, S, 'lean', { y: y2, role: 'gent' }); K.man(G, -4.6, 3.05, S, 'lean', { y: y2, role: 'towns' }); K.man(G, 4.4, 0.4, W, 'tray', { y: y2, role: 'worker', prop: 8 });
  } });
  K.shop(2578, 250, 5, 4.6, { yaw: 0.5 });
  K.umb(2712, 204, { r: 1.8 }); K.stallAt(2716, 208, E, { kind: 'food', cust: 2 });
  K.trees('willow', [[2545, 184, 5.2, { r: 0.6, crown: 7.5 }], [2602, 170, 5.6, { r: 0.62, crown: 8, lean: 0.25, dir: 2.6 }], [2468, 176, 4.6, { r: 0.5, crown: 6.5 }], [2700, 150, 4.2, { r: 0.46, crown: 6 }]]);
  K.shed(2445, 126, 2.6, 2.6, { kind: 'thatch', h: 2.1, inside: function (G) { K.man(G, 0, 0.2, S, 'sit', { role: 'gent' }); G.push(); G.tr(0, 0, 0.2); Pr.bench(G, { w: 1.2 }); G.pop(); } });
  b = boat({ u: 2822, v: 113, heading: W - 0.2, type: 'small', L: 9, awn: false, seed: 70 });
  K.crew(b, [[0.9, 0.2, 0.3, 'haul'], [0.84, -0.3, 0.1, 'haul'], [0.78, 0.2, 0.5, 'pole', { prop: 7 }], [0.7, -0.2, -0.4, 'point'], [0.62, 0.2, 0.2, 'wave'], [0.3, 0, 0, 'squat']]);

  /* ================= 河湾：上行的船、岸边泊船、茶坊 ================= */
  b = boat({ u: 2522, v: 20, heading: PI + 0.1, type: 'cargo', L: 10.5, mast: 'up', load: 0.5, seed: 71 }); K.crew(b, [[0.5, 0, 0, 'lookUp', { roof: 0 }], [0.14, 0, 0, 'stand', { roof: 1 }], [0.9, 0.2, 0, 'pole', { prop: 7 }]]);
  var th2 = Math.atan2(QM.ux(2572) - QM.ux(2590), QM.vz(-14) - QM.vz(12)), tq = [];
  for (i = 0; i < 4; i++) { m = K.fig(2590 - i * 4.6, 12 - i * 6.6, th2, 'tracker', { role: 'boatman', prop: 10, ph: i * 0.21, garb: 2 }); tq.push([m.x, m.y + 1.18, m.z]); }
  K.rope(b.w(b.info.apex), tq[0], 0.8); for (i = 0; i < 3; i++) K.rope(tq[i], tq[i + 1], 0.04);
  b = boat({ u: 2472, v: 68, heading: PI + 0.6, type: 'cargo', L: 9.5, load: 0.5, seed: 72 }); K.scull(b, { n: 5, sc: 1.6, t: 0.03 }); K.crew(b, [[0.9, 0, 0.2, 'pole', { prop: 7 }], [0.5, 0, 0.3, 'point', { roof: 0 }]]);
  b = boat({ u: 2404, v: 14, heading: W + 0.12, type: 'small', L: 7, seed: 73 }); K.crew(b, [[0.2, 0, 1.5, 'squat']]);
  b = boat({ u: 2374, v: 37, heading: W + 0.06, type: 'cargo', L: 9, load: 0.3, seed: 74 }); K.crew(b, [[0.5, 0, PI, 'sit', { roof: 0 }]]);
  b = boat({ u: 2372, v: 61, heading: W - 0.04, type: 'passenger', L: 9, seed: 75 }); K.crew(b, [[0.9, 0, 0.5, 'stand'], [0.5, 0, 1.6, 'sit', { roof: 0, role: 'gent' }]]);
  b = boat({ u: 2376, v: 87, heading: W - 0.08, type: 'cargo', L: 9, load: 0.6, seed: 76 }); K.crew(b, [[0.5, 0, 2, 'stand', { roof: 0 }], [0.88, 0, 1.2, 'squat']]);
  b = boat({ u: 2418, v: 115, heading: W - 0.06, type: 'cargo', L: 12.5, load: 0.8, seed: 77, sacks: 5 }); K.crew(b, [[0.9, 0.2, 1.4, 'haul'], [0.45, 0, -1.4, 'sit', { roof: 0 }], [0.15, 0, 1.5, 'stand', { roof: 1 }]]); K.scull(b, { n: 1, sc: 1.3 });
  K.label(2388, 70, '泊船', 5);
  K.blds([[2270, 44, 6.4, 4.4, { front: ['wall', 'door', 'wall'], wallCol: 0xd6ccb2 }], [2262, 150, 8, 5, { roof: 'hip', front: ['lattice', 'door', 'lattice'] }]]);
  K.shop(2292, 188, 12, 5.6, { front: 'open', side: 'open', inside: function (G, f) { K.tables(G, f, 4, { z: 0.9 }); K.tables(G, f, 3, { z: -1.2 }); K.man(G, 4.6, 0, W, 'tray', { role: 'worker', prop: 8, y: f.plat }); } });
  K.label(2292, 178, '茶坊', 5);
  K.fig(2362, 192, W, 'stand', { role: 'towns' }); A.group(2, { u: 2276, v: 60, roles: ['towns', 'porter'] });
  K.blds([[2300, 212, 13, 6, { roof: 'xie' }], [2420, 220, 6, 5], [2250, 262, 8, 5], [2380, 266, 9, 5, { roof: 'xie' }]], { yaw: PI });
  K.trees('bare', [[2372, 198, 6, { spread: 0.9 }], [2408, 192, 7, { spread: 0.85 }], [2438, 206, 6.5, { spread: 0.9 }], [2236, 108, 8.5, { spread: 0.8 }], [2224, 96, 7]]);
  for (i = 0; i < 10; i++) K.reeds(R.r(2330, 2600), R.r(137, 144), { h: R.r(0.6, 1.1), n: 9 });
  for (i = 0; i < 14; i++) K.reeds(R.r(3420, 4100), R.r(84, 96), { h: R.r(0.6, 1.1), n: 9 });

  /* ================= 路上的行人车马 ================= */
  A.crowd('main', 36, { urange: [2700, 3140] });
  A.crowd('farbank', 12); A.crowd('nearbank', 9); A.crowd('lane', 6);
  A.goAnimal('dog', {}, { route: 'main', urange: [2730, 2880, 245, 165], u: 2800, uv: 215, dir: -1, lat: -2.3, v: 0.95 });
  A.packTrain('donkey', 3, { route: 'main', u: 2880, uv: 182, dir: 1 }, { load: 1 });
  A.barrowTeam({ route: 'main', u: 2832, uv: 206, dir: 1 }, { load: 1, pull: true });
  A.cartTeam('cart', { route: 'main', u: 2762, uv: 232, dir: 1 }, { animal: 'ox', load: 3 });
  A.sedanTeam({ route: 'main', u: 2922, uv: 112, dir: -1 }); A.rideTeam('horse', { route: 'main', u: 2975, uv: 92, dir: 1 }, { role: 'gent', head: 4, servant: 3 });
  A.cartTeam('cart', { route: 'main', u: 3805, uv: 28, dir: 1 }, { animal: 'ox', load: 1 }); A.rideTeam('donkey', { route: 'main', u: 3838, uv: 20, dir: -1 }, { role: 'towns' });
  for (i = 0; i < 3; i++) A.walker({ route: 'main', u: 3810 - i * 14, uv: 60, dir: 1, role: 'porter', prop: 9, lat: 0.6 + i * 0.3 });
  A.rideTeam('horse', { route: 'main', u: 4005, uv: 14, dir: 1 }, { role: 'gent' });
  A.birds(7, { u: 3600, v: 150, y: 20, r: 22 }); A.birds(5, { u: 2700, v: 90, y: 18, r: 16 });
};
})();
