/* 16-scene-city.js — 第三段：城门街市（原画 u 128–2380）。
 * 自右向左：城外街市（车坊、算命摊、官署门前歇晌的兵卒）→ 护城河平桥 → 城门与出城的驼队 →
 * 城内税务所、孙羊正店彩楼欢门 → 十字街口（说书摊、沉檀香铺、久住王员外家）→ 赵太丞家、水井，卷尾。 */
(function () {
'use strict';
var QM = window.QM;
QM.sceneCity = function () {
  var K = QM.K, A = QM.A, Pr = QM.Pr, Lm = QM.Lm, B = QM.B, PAL = QM.PAL, T = QM.T, R = K.rng, S = K.S, E = K.E, W = K.W, N = K.N, PI = Math.PI, TAU = QM.TAU, i, k, m;
  function tbl(n, o) { return function (G, f) { K.tables(G, f, n, o); }; }
  function seat(G, x, z, hd, act, o) { o = o || {}; var y = o.y || 0; G.push(); G.tr(x, y, z); G.ry(hd); G.c(PAL.wood).t(T.WOOD, 1, 1); G.box(-0.24, 0.4, -0.2, 0.24, 0.45, 0.2); G.box(-0.2, 0, -0.16, -0.15, 0.4, -0.11, 51); G.box(0.15, 0, -0.16, 0.2, 0.4, -0.11, 51); G.box(-0.2, 0, 0.11, -0.15, 0.4, 0.16, 51); G.box(0.15, 0, 0.11, 0.2, 0.4, 0.16, 51); G.pop(); o.y = y; return K.man(G, x, z, hd, act || 'sit', o); }
  /* 围着中心一圈听讲/看热闹的人 */
  function ring(u, v, r, n, o) { o = o || {}; var x = QM.ux(u), z = QM.vz(v), a0 = R.r(0, TAU), j, arc = o.arc || TAU, mid = o.mid || 0; for (j = 0; j < n; j++) { var an = mid + (n === 1 ? 0 : (j / (arc >= TAU ? n : n - 1) - (arc >= TAU ? 0 : 0.5)) * arc) + (arc >= TAU ? a0 : 0) + R.r(-0.1, 0.1), rr = r * R.r(0.85, 1.2); A.man({ x: x + Math.sin(an) * rr, z: z + Math.cos(an) * rr, hd: an + PI + R.r(-0.25, 0.25), act: R.pick(o.acts || ['stand', 'sleeves', 'stand', 'talk', 'lookUp', 'hold', 'sleeves']), role: o.roles ? R.pick(o.roles) : A.pickRole(R), rng: R }); } }

  /* ================= 卷尾：赵太丞家、水井（u 128–412） ================= */
  K.shop(246, 146, 7.2, 5.2, { h: 3.0, plat: 0.3, bays: 3, inside: function (G, f) {
    var y = f.plat;
    G.c(PAL.woodDark).t(T.WOOD, 1, 1); G.box(-3.0, y, -2.3, 3.0, y + 1.05, -1.8); G.c(PAL.woodLight); G.box(-3.0, y + 1.05, -2.35, 3.0, y + 1.1, -1.75);
    for (var q = 0; q < 6; q++) { G.push(); G.tr(-2.5 + q, y + 1.1, -2.05); Pr.jar(G, 0.12, 0.3, R.pick([0x6b5d4c, 0x8a7a5c, 0x4f4a44])); G.pop(); }
    seat(G, -1.2, 0.5, E - 0.2, 'sit', { y: y, role: 'woman' }); K.man(G, -0.75, 0.75, E, 'stand', { y: y, role: 'child' });
    seat(G, 0.4, 0.4, W + 0.2, 'sit', { y: y, role: 'gent', head: 1 }); K.man(G, 1.9, -0.6, W, 'stand', { y: y, role: 'towns' });
    G.push(); G.tr(2.5, y, 0.8); Pr.bench(G, { w: 1.2 }); G.pop();
    G.push(); G.tr(0, y + f.h - 0.8, f.d / 2 + 0.1); Pr.board(G, '赵太丞家', { vert: false, cs: 0.44 }); G.pop();
    G.push(); G.tr(-2.1, 0, f.d / 2 + 0.9); Pr.signPost(G, '治酒所伤真方集香丸', { cs: 0.25, ph: 0.45 }); G.pop();
    G.push(); G.tr(2.75, 0, f.d / 2 + 0.9); Pr.signPost(G, '大理中丸医肠胃冷', { cs: 0.25, ph: 0.45 }); G.pop();
  } });
  K.label(246, 142, '赵太丞家', 5.6, true);
  K.shop(240, 62, 9.6, 5, { roof: 'xie', front: ['lattice', 'door', 'lattice'], wen: true });
  K.shop(190, 146, 3.0, 3.2, { front: 'gate', h: 2.7 }); K.shop(184, 62, 4.4, 4, { front: ['wall', 'door'] });
  K.fence([[170, 70], [204, 70]], 'wall', { h: 1.7 }); K.fence([[140, 132], [173, 132]], 'rail', {});
  K.at(165, 137, E, function (G) { Pr.bench(G, { w: 1.3 }); K.man(G, -0.3, 0, S, 'sit', { role: 'towns' }); K.man(G, 0.35, 0, S, 'doze', { role: 'worker' }); });
  K.shop(382, 44, 5.4, 4, { front: ['lattice', 'door'] }); K.shop(328, 102, 3.4, 3, { front: ['wall', 'door'] });
  K.fence([[300, 120], [348, 120]], 'wall', { h: 1.8 });
  K.at(322, 140, 0, function (G) { Pr.well(G); G.push(); G.tr(-1.3, 0, 0.2); Pr.barrel(G, 0.2, 0.34); G.tr(0.42, 0, 0.25); Pr.barrel(G, 0.2, 0.34); G.pop(); });
  K.fig(318, 130, S, 'stand', { role: 'worker', prop: 1 }); K.fig(343, 136, W, 'draw', { role: 'worker', garb: 2 }); K.fig(296, 147, E, 'stand', { role: 'worker', prop: 4 });
  K.label(322, 138, '水井', 3.2);
  K.at(322, 22, 0, function (G) {                                           // 后园：湖石、丛竹
    G.c(0x7d776a).t(T.STONE, 0.6, 0.6); G.sphere(0, 0.5, 0, 0.7, 0.9, 0.5, 6, 4); G.sphere(0.6, 0.35, 0.3, 0.45, 0.6, 0.4, 5, 3); G.sphere(-0.55, 0.3, 0.2, 0.4, 0.5, 0.35, 5, 3); });
  for (i = 0; i < 7; i++) K.reeds(R.r(300, 350), R.r(8, 34), { h: R.r(1.8, 2.8), n: 9 });
  K.willow(352, 110, { h: 7.6, r: 1.0, crown: 11, lean: 0.12 }); K.willow(150, 104, { h: 5.6, r: 0.6, crown: 8 }); K.willow(162, 242, { h: 5.6, r: 0.6, crown: 8 }); K.willow(196, 264, { h: 5, r: 0.5, crown: 7 });
  K.bare(150, 200, { h: 6.5, spread: 0.9 });
  K.blds([[211, 198, 3.0, 3.0, { front: 'gate', h: 2.7 }], [274, 216, 8.4, 6, { roof: 'xie' }], [232, 262, 7, 5], [400, 262, 7, 5]], { yaw: N });
  /* “解”字招牌的铺子前，席棚底下围着一圈人听讲 */
  K.shed(338, 242, 6.2, 5, { kind: 'mat', h: 2.7, inside: function (G) {
    G.push(); G.tr(0, 0, -0.3); Pr.table(G, { w: 1.5, d: 0.8, ware: 2, rng: R }); G.pop(); seat(G, 0, -1.0, S, 'story', { role: 'gent' });
    for (var j = 0; j < 12; j++) { var an = -1.25 + 2.5 * j / 11, rr = R.r(1.3, 2.4); K.man(G, Math.sin(an) * rr, -0.3 + Math.cos(an) * rr, an + PI, R.pick(['stand', 'sleeves', 'stand', 'talk', 'hold']), { role: A.pickRole(R) }); }
  } });
  K.at(322, 246, 0, function (G) { Pr.signPost(G, '解', { cs: 0.55, style: 'dark', ph: 1.5 }); });
  K.at(320, 264, 0, function (G) { G.c(0xa58d5e).t(T.MAT, 1.4, 1.4); G.cyl(0, 0, 0, 0, 2.4, 0, 0.75, 0.75, 12, 2); });
  K.label(338, 236, '“解”字铺前听讲', 4.2);
  A.animal('horse', { u: 357, v: 262, hd: N, act: 'idle', load: 2, halter: true }); K.fig(349, 258, N, 'stand', { role: 'gent' });
  /* 街上：货郎的高架子、戴大帽的官人、问路的 */
  K.at(324, 181, 0.2, function (G) {
    G.c(PAL.woodDark).t(T.WOOD, 1.5, 0.4, true); G.cyl(0, 0, 0, 0, 2.3, 0, 0.035, 0.03, 5, 0); for (var q = 0; q < 4; q++) { G.beam(-0.5, 1.0 + q * 0.4, 0, 0.5, 1.0 + q * 0.4, 0, 0.03, 0.03, 0); for (var w = -2; w <= 2; w++) { G.push(); G.tr(w * 0.22, 0.86 + q * 0.4, 0); G.c(R.pick([0x9a4a3a, 0x5f7580, 0xcfc3a2, 0x979d84])).t(T.PLAIN); G.sphere(0, 0, 0, 0.06, 0.08, 0.06, 4, 3); G.pop(); } G.c(PAL.woodDark).t(T.WOOD, 1.5, 0.4, true); }
    K.man(G, 0.75, 0.1, W, 'vendor', { role: 'towns' }); K.man(G, -0.6, 0.9, 2.4, 'squat', { role: 'child' }); K.man(G, 0.9, 1.1, -2.4, 'point', { role: 'towns' });
  });
  K.label(324, 178, '货郎', 3.4);
  K.fig(256, 176, W, 'sleeves', { role: 'official', head: 4 }); K.fig(236, 178, W, 'hold', { role: 'worker' }); K.fig(268, 188, E, 'talk', { role: 'towns' }); K.fig(294, 188, W, 'talk', { role: 'towns' });
  K.fig(347, 168, 0.6, 'stand', { role: 'towns' }); K.fig(357, 172, -0.5, 'sleeves', { role: 'gent' }); A.group(2, { u: 376, v: 162, roles: ['gent'] }); A.group(2, { u: 204, v: 150, roles: ['porter', 'towns'] });

  /* ================= 十字街口（u 337–700） ================= */
  K.umb(372, 126, { r: 1.9 }); K.umb(404, 123, { r: 1.9 }); K.umb(434, 126, { r: 1.8 });
  K.stallAt(380, 136, S, { kind: 'mixed', w: 2, cust: 2 }); K.stallAt(416, 136, S, { kind: 'fruit', w: 2, cust: 2 }); K.stallAt(440, 136, S, { kind: 'food', cust: 1 });
  K.shop(395, 104, 8, 4.4, { front: ['open', 'half', 'open'], inside: tbl(2) }); K.shop(408, 48, 7, 5, { roof: 'xie' });
  /* 刘家上色沉檀拣香 */
  K.shop(466, 102, 5, 5, { roof: 'xie', h: 3.0, front: 'open', side: 'lattice', inside: function (G, f) {
    G.c(PAL.woodDark).t(T.WOOD, 1, 1); G.box(-2.1, f.plat, -1.9, 2.1, f.plat + 0.95, -1.4); K.man(G, 0.4, -0.9, S, 'vendor', { y: f.plat, role: 'towns' }); K.man(G, -0.9, 0.9, N + 0.3, 'stand', { y: f.plat, role: 'gent' });
    G.push(); G.tr(0, 0, f.d / 2 + 1.5); Lm.cailou(G, { w: 4.4, h: 5.6, n: 4, d: 1.1, y1: 2.7, seed: 12 }); G.pop();
    G.push(); G.tr(2.35, 0, f.d / 2 + 0.5); Pr.signPost(G, '刘家上色沉檀拣香', { cs: 0.26, ph: 0.5 }); G.pop();
  } });
  K.label(470, 100, '刘家上色沉檀拣香', 6);
  /* 久住王员外家：楼上有人伏案读书 */
  K.shop(480, 44, 6, 5, { storeys: 2, h: 2.9, h2: 2.6, balc: 0.5, front: ['lattice', 'door', 'lattice'], front2: 'open', side2: 'lattice', inside: function (G, f) {
    var y2 = f.plat + f.h + 0.62; G.push(); G.tr(0.6, y2, 0.6); Pr.table(G, { w: 1.1, d: 0.7, ware: 1, rng: R }); G.pop(); seat(G, 0.6, -0.1, S, 'sit', { y: y2, role: 'gent' });
  } });
  K.at(538, 26, 0, function (G) { Pr.signPost(G, '久住王员外家', { cs: 0.27, ph: 0.6 }); });
  K.label(505, 30, '久住王员外家', 6.4);
  K.stallAt(562, 20, S, { kind: 'cloth', cust: 1 }); K.at(614, 50, 0, function (G) { Pr.flag(G, { text: '新酒', h: 5.2, len: 1.9, w: 0.66 }); });
  /* 街心说书的，里外围了两三层 */
  K.fig(598, 133, S, 'story', { role: 'gent', head: 1 }); ring(598, 133, 1.9, 10); ring(598, 133, 2.9, 13);
  K.label(598, 130, '说书', 3.6);
  K.umb(672, 130, { r: 2.0 }); K.stallAt(652, 152, S, { kind: 'food', w: 2.1, cust: 2 }); K.stallAt(688, 154, S, { kind: 'fruit', w: 1.8, cust: 2 });
  A.group(5, { u: 425, v: 152 }); A.group(4, { u: 456, v: 150 }); K.fig(461, 140, S, 'stand', { role: 'woman' }); K.fig(468, 143, S, 'stand', { role: 'child' }); K.fig(455, 144, E, 'wave', { role: 'child' });
  K.at(481, 150, 0.3, function (G) { G.c(PAL.wood).t(T.WOOD, 1, 1); G.beam(-0.35, 0, -0.25, 0.35, 0.8, 0.25, 0.04, 0.04, 0); G.beam(0.35, 0, -0.25, -0.35, 0.8, 0.25, 0.04, 0.04, 0); G.box(-0.45, 0.8, -0.32, 0.45, 0.84, 0.32); G.push(); G.tr(0, 0.84, 0); Pr.basket(G, 0.22, 0.12, 0xb8a070); G.pop(); K.man(G, 0, -0.7, 0, 'vendor', { role: 'towns' }); });
  A.group(3, { u: 468, v: 182, roles: ['monk', 'gent', 'towns'] }); K.fig(503, 168, E, 'sleeves', { role: 'gent' }); K.stallAt(566, 198, W, { kind: 'mixed', cust: 3 });
  K.fig(435, 184, E, 'wave', { role: 'child' }); A.group(3, { u: 386, v: 238 }); K.fig(410, 236, E, 'bow', { role: 'towns' }); K.fig(417, 238, W, 'stand', { role: 'child' });
  K.umb(470, 252, { r: 1.7 }); K.umb(494, 246, { r: 1.6 }); K.stallAt(474, 256, W, { kind: 'food', cust: 2 }); K.stallAt(498, 250, W, { kind: 'jars', cust: 1 });
  K.at(343, 212, 0, function (G) { B.awning(G, { w: 3, dep: 2.2, y0: 2.5, y1: 2.1, kind: 'mat', poles: 2 }); }); ring(350, 248, 1.6, 7);
  /* 王家罗明匹帛铺 */
  K.shop(600, 216, 9, 5.4, { yaw: N, roof: 'xie', front: ['open', 'open', 'lattice'], inside: function (G, f) {
    G.c(PAL.woodDark).t(T.WOOD, 1, 1); G.box(-4, f.plat, -2.2, 1.5, f.plat + 0.9, -1.7); for (var q = 0; q < 7; q++) { G.c(R.pick([0x8fa0a8, 0xb98a7a, 0xcfc3a6, 0x9fa88a, 0xd8cfb8])).t(T.CLOTH, 1, 1); G.cyl(-3.6 + q * 0.7, f.plat + 1.0, -2.15, -3.6 + q * 0.7, f.plat + 1.0, -1.75, 0.1, 0.1, 6, 3); }
    K.man(G, -1, -1.0, S, 'vendor', { y: f.plat, role: 'towns' }); K.man(G, -2, 1.0, N, 'hold', { y: f.plat, role: 'woman' }); K.man(G, 0, 1.2, N + 0.3, 'talk', { y: f.plat, role: 'gent' });
  } });
  K.at(533, 232, 0, function (G) { Pr.signPost(G, '王家罗明匹帛铺', { cs: 0.27, ph: 0.6 }); });
  K.label(560, 226, '王家罗明匹帛铺', 5.2);
  K.shop(640, 258, 11, 5, { yaw: N, front: ['open', 'lattice', 'open', 'lattice'], inside: tbl(3) }); K.umb(654, 208, { r: 1.6 }); K.stallAt(656, 205, N, { kind: 'food', cust: 1 });
  K.trees('bare', [[712, 268, 4.2], [806, 270, 3.8]]);

  /* ================= 孙羊正店（u 600–910） ================= */
  K.shop(650, 106, 7.6, 5, { roof: 'xie', front: ['open', 'lattice', 'open'], inside: tbl(2) });
  K.shop(640, 54, 6, 6, { yaw: W, storeys: 2, h: 3.0, front: 'lattice', front2: 'lattice', roof: 'xie' });
  K.shop(778, 148, 12.4, 8, { storeys: 2, h: 3.5, h2: 3.0, balc: 0.85, roof: 'xie', wen: true, plat: 0.3, bays: 5, front: ['lattice', 'lattice', 'open', 'lattice', 'lattice'], front2: 'rail', side2: 'lattice', back2: 'wall', inside: function (G, f) {
    var y2 = f.plat + f.h + 0.62, zf = f.d / 2;
    K.tea(G, -4.6, 2.0, { n: 4, y: y2 }); K.tea(G, -1.6, 2.2, { n: 3, y: y2, rot: PI / 2 }); K.tea(G, 1.6, 2.0, { n: 4, y: y2 }); K.tea(G, 4.6, 2.2, { n: 3, y: y2, rot: PI / 2 }); K.tea(G, -3.2, -1.4, { n: 3, y: y2 }); K.tea(G, 3.2, -1.4, { n: 2, y: y2 });
    K.man(G, 0.3, zf + 0.45, S, 'lean', { y: y2, role: 'gent' }); K.man(G, -3.3, zf + 0.45, S + 0.3, 'lean', { y: y2, role: 'towns' }); K.man(G, 2.7, zf + 0.4, S - 0.2, 'point', { y: y2, role: 'gent' }); K.man(G, 0, 0.6, E, 'tray', { y: y2, role: 'worker', prop: 8 });
    K.tea(G, -4.3, 0.6, { n: 3, y: f.plat }); K.tea(G, 4.3, 0.4, { n: 3, y: f.plat }); K.man(G, 0.3, 1.2, S, 'bow', { y: f.plat, role: 'worker' });
    G.push(); G.tr(0, 0, zf + 1.7); Lm.cailou(G, { w: 12.4, h: 10.4, n: 10, seed: 5, prof: function (t) { var a = Math.abs(t); return a < 0.34 ? 1 - 0.25 * a / 0.34 : 0.62 + 0.13 * (1 - (a - 0.34) / 0.66); } }); G.pop();
    G.push(); G.tr(-5.8, 0, zf + 2.6); Pr.lampBox(G, ['正店', '正店']); G.pop(); G.push(); G.tr(2.2, 0, zf + 2.6); Pr.lampBox(G, ['香醪', '香醪']); G.pop();
    G.push(); G.tr(-4.3, 0, zf + 2.5); Pr.signPost(G, '孙羊店', { cs: 0.3, ph: 1.0 }); G.pop();
    G.push(); G.tr(-0.4, 0, zf + 3.4); Pr.basket(G, 0.75, 0.6, 0xa58a4a); G.pop();
  } });
  K.label(778, 146, '孙羊正店', 9.4, true);
  ring(748, 166, 1.3, 5); ring(772, 172, 1.2, 4); A.group(4, { u: 730, v: 163 }); A.group(3, { u: 800, v: 166, roles: ['gent', 'towns'] }); K.fig(777, 197, 0.4, 'wave', { role: 'child' });
  /* 肉铺 */
  K.shop(884, 136, 4.2, 3.8, { front: ['counter', 'open'], inside: function (G, f) {
    G.c(0x8a5e50).t(T.PLAIN); for (var q = 0; q < 4; q++) G.box(-1.6 + q * 0.5, f.plat + 1.5, 1.6, -1.45 + q * 0.5, f.plat + 2.3, 1.7);
    K.man(G, -0.9, 0.9, S, 'hammer', { y: f.plat, role: 'worker', garb: 2, prop: 0 }); K.man(G, 1.0, 0.2, W, 'stand', { y: f.plat, role: 'towns' });
    G.push(); G.tr(-1.2, 0, f.d / 2 + 0.6); Pr.barrel(G, 0.32, 0.62); G.tr(0.75, 0, 0.05); Pr.barrel(G, 0.32, 0.62); G.tr(0.75, 0, -0.05); Pr.barrel(G, 0.3, 0.6); G.pop();
  } });
  K.label(884, 134, '肉铺', 4.2);
  A.animal('dog', { u: 899, v: 157, hd: N - 0.5, act: 'idle' });
  K.fig(902, 148, W + 0.4, 'talk', { role: 'towns' }); K.fig(908, 143, W, 'point', { role: 'gent' });
  A.animal('donkey', { u: 872, v: 150, hd: W, act: 'idle', load: 1, halter: true }); A.animal('donkey', { u: 886, v: 153, hd: W + 0.3, act: 'idle', load: 1, halter: true });
  K.willow(914, 134, { h: 6, r: 0.62, crown: 8 }); K.willow(940, 62, { h: 5, r: 0.5, crown: 7 }); K.willow(1012, 72, { h: 5.2, r: 0.5, crown: 7 });
  K.fence([[804, 224], [902, 224]], 'wall', { h: 1.3 }); K.blds([[852, 238, 9, 5.4, { roof: 'xie' }], [926, 242, 4, 4]], { yaw: N });
  K.at(775, 222, 0, function (G) { G.c(PAL.wood).t(T.WOOD, 1.5, 0.4, true); for (var q = -2; q <= 2; q++) { G.cyl(q * 0.6 - 0.2, 0, 0, q * 0.6, 1.5, 0, 0.03, 0.025, 5, 0); G.cyl(q * 0.6 + 0.2, 0, 0, q * 0.6, 1.5, 0, 0.03, 0.025, 5, 0); } G.beam(-1.5, 1.45, 0, 1.5, 1.45, 0, 0.04, 0.04, 0); });
  K.fig(890, 210, W, 'stand', { role: 'worker', prop: 4 }); K.fig(922, 218, E, 'sleeves', { role: 'traveler', head: 4 }); K.fig(940, 248, S, 'stand', { role: 'towns' });
  K.at(920, 30, 0, function (G) { G.c(PAL.stone).t(T.STONE, 1, 1); G.box(-1.6, -0.2, -1.1, 1.6, 0.4, 1.1, 55); G.push(); G.tr(0, 0.4, 0); Pr.sackPile(G, 3, 2, 2, R); G.pop(); });

  /* ================= 城门内：税务所（u 938–1060） ================= */
  K.shop(968, 138, 5.4, 4.4, { front: 'open', inside: function (G, f) {
    var y = f.plat; G.push(); G.tr(-0.6, y, 0.3); Pr.table(G, { w: 1.5, d: 0.8, ware: 1, rng: R }); G.pop();
    seat(G, -0.6, -0.5, S, 'sit', { y: y, role: 'official' }); seat(G, 1.4, 0.2, W, 'sit', { y: y, role: 'official' }); K.man(G, -0.5, 1.3, N, 'bow', { y: y, role: 'porter', prop: 0 }); K.man(G, 0.8, 1.5, N - 0.4, 'point', { y: y, role: 'towns' });
  } });
  K.label(968, 136, '税务所', 4.4);
  K.at(996, 152, 0.2, function (G) { Pr.sackPile(G, 2, 2, 2, R, 0xb8a888); G.push(); G.tr(1.5, 0, 0.3); Pr.crate(G, 0.8, 0.5, 0.6); G.tr(0.1, 0.5, 0); Pr.crate(G, 0.7, 0.45, 0.55); G.pop(); K.man(G, -1.2, 0.6, E, 'point', { role: 'official' }); K.man(G, 0.4, 1.4, N, 'bow', { role: 'worker' }); K.man(G, 2.4, 0.9, W, 'talk', { role: 'traveler' }); K.man(G, 1.2, -0.9, S, 'lift', { role: 'worker', garb: 2 }); });
  K.shop(966, 98, 5.6, 4.4, { front: ['lattice', 'door'] });
  K.shop(978, 224, 4.6, 4, { yaw: N }); K.at(958, 236, N, function (G) { B.awning(G, { w: 3, dep: 2.2, y0: 2.4, y1: 2.0, kind: 'mat', poles: 2 }); }); A.group(3, { u: 962, v: 262 });
  K.fig(958, 204, E, 'stand', { role: 'traveler' }); K.fig(984, 216, E + 0.5, 'talk', { role: 'towns' });

  /* ================= 城门、护城河桥（u 1040–1540） ================= */
  Lm.gate();
  K.label(1095, 120, '城门', 15, true);
  K.trees('bare', [[1102, 204, 7.5, { spread: 0.85 }], [1076, 238, 8, { spread: 0.9 }], [1118, 250, 6.2], [1052, 196, 6.2], [1122, 224, 5], [1040, 258, 7], [1010, 236, 5.6]]);
  K.trees('willow', [[1226, 157, 6.2, { r: 0.7, crown: 8 }], [1263, 155, 5.8, { r: 0.65, crown: 7.5 }], [1212, 112, 5.4, { r: 0.55, crown: 8 }], [1282, 104, 5.6, { r: 0.55, crown: 8 }], [1244, 62, 5, { r: 0.5, crown: 7 }],
    [1292, 150, 5.6, { r: 0.6, crown: 8 }], [1486, 156, 5.8, { r: 0.65, crown: 8.5 }], [1468, 112, 5.4, { r: 0.55, crown: 8 }], [1450, 60, 5, { r: 0.5, crown: 7 }], [1506, 62, 5.2, { r: 0.5, crown: 7.5 }],
    [1490, 256, 5, { r: 0.55, crown: 7 }], [1516, 268, 4.6, { r: 0.5, crown: 6.5 }], [1276, 272, 4.2, { r: 0.45, crown: 6 }], [1128, 274, 3.8, { r: 0.42, crown: 5.5 }]]);
  Lm.moatBridge();
  var MB = Lm.MB, pa = MB.pt(-3.4, -MB.hw + 0.42), pb = MB.pt(5.4, -MB.hw + 0.42);
  A.line(9, { x0: pa[0], z0: pa[2], x1: pb[0], z1: pb[2], hd: N, acts: ['lean', 'lean', 'point', 'lean', 'talk', 'lean'], jit: 0.06 });
  pa = MB.pt(-5.4, MB.hw - 0.42); pb = MB.pt(1.4, MB.hw - 0.42);
  A.line(6, { x0: pa[0], z0: pa[2], x1: pb[0], z1: pb[2], hd: S, acts: ['lean', 'lean', 'lean', 'point'], jit: 0.06 });
  K.label(1385, 200, '护城河平桥', 5);
  ring(1216, 186, 1.5, 6, { acts: ['stand', 'talk', 'point', 'sleeves', 'bow'] }); K.fig(1214, 186, S, 'squat', { role: 'worker' }); K.fig(1220, 190, W, 'squat', { role: 'traveler' });
  A.group(3, { u: 1240, v: 176 }); K.fig(1196, 176, E, 'stand', { role: 'porter', prop: 1 });
  K.shop(1420, 254, 3.4, 3, { yaw: N }); K.shop(1492, 26, 7, 4, { front: ['lattice', 'door', 'lattice'] });
  A.animal('donkey', { u: 1396, v: 14, hd: W, act: 'idle', load: 1, halter: true }); K.fig(1388, 16, W, 'stand', { role: 'porter', prop: 1 });
  for (i = 0; i < 12; i++) K.reeds(R.r(1300, 1470), R.r(238, 246), { h: R.r(0.6, 1.1), n: 8 });

  /* ================= 城外街市西段：寺观、官署、十字路口的牛车（u 1462–1912） ================= */
  K.shop(1550, 28, 9.4, 5, { roof: 'xie', plat: 0.5, h: 3.1, front: ['lattice', 'lattice', 'door', 'lattice', 'lattice'], wen: true, wallCol: 0xb89a82 }); K.fig(1596, 34, S, 'sleeves', { role: 'monk' });
  K.label(1550, 26, '寺院', 6);
  K.shop(1630, 52, 4.6, 4, { front: ['open', 'half'], inside: function (G, f) { G.push(); G.tr(-0.8, f.plat, 0.4); Pr.sackPile(G, 2, 1, 2, R); G.pop(); K.man(G, 0.9, 0.3, S, 'stand', { y: f.plat, role: 'towns' }); } });
  K.trees('willow', [[1502, 132, 6.4, { r: 0.75, crown: 9.5 }], [1562, 104, 5.8, { r: 0.6, crown: 8.5 }], [1482, 76, 5.4, { r: 0.55, crown: 8 }], [1742, 112, 6.4, { r: 0.8, crown: 9.5, lean: 0.15 }], [1772, 108, 6, { r: 0.7, crown: 9 }], [1690, 60, 5, { r: 0.5, crown: 7 }]]);
  K.fig(1628, 68, W, 'stand', { role: 'towns' }); K.fig(1634, 70, W, 'stand', { role: 'child' });
  K.at(1648, 72, E, function (G) { Pr.stall(G, { kind: 'mixed', w: 1.8, rng: R }); K.man(G, 0, -0.8, 0, 'vendor', { role: 'towns' }); });
  A.animal('donkey', { u: 1640, v: 84, hd: E + 0.3, act: 'idle', load: 1, halter: true }); A.animal('donkey', { u: 1656, v: 86, hd: E, act: 'idle', load: 0, halter: true });
  A.animal('horse', { u: 1622, v: 118, hd: S + 0.3, act: 'idle', load: 2, halter: true }); K.fig(1612, 120, E, 'hold', { role: 'worker' });
  K.shed(1546, 128, 2.8, 2.4, { kind: 'thatch', h: 2.1, inside: function (G) { K.man(G, 0, 0.2, S, 'squat', { role: 'worker' }); } });
  K.umb(1562, 142, { r: 1.9 }); K.stallAt(1560, 146, S, { kind: 'mixed', w: 2, cust: 2 }); A.animal('donkey', { u: 1588, v: 122, hd: N, act: 'idle', load: 1, halter: true });
  K.fig(1534, 258, E, 'stand', { role: 'gent', prop: 4, head: 6 }); K.fig(1541, 260, E, 'stand', { role: 'child' });
  K.shop(1626, 226, 10, 6, { yaw: N, roof: 'xie' }); K.shop(1560, 270, 6, 5, { yaw: N });
  /* 官署：带刺的院墙、钉门，门前兵卒坐卧歇晌 */
  K.shop(1830, 92, 3.6, 3.2, { front: 'gate', h: 2.9 }); K.shop(1832, 44, 6.4, 4.4, { front: ['lattice', 'door', 'lattice'] });
  K.fence([[1772, 66], [1814, 64]], 'wall', { h: 2.2 }); K.fence([[1848, 64], [1876, 62]], 'wall', { h: 2.2 });
  K.at(1795, 68, 0, function (G) { G.c(PAL.woodDark).t(T.WOOD, 1.5, 0.4, true); for (var q = 0; q < 5; q++) { G.cyl(-1.2 + q * 0.5, 0, 0.3, -1.1 + q * 0.5, 2.5, -0.1, 0.022, 0.018, 4, 0); G.c(0x55504a).t(T.PLAIN); G.cyl(-1.1 + q * 0.5, 2.5, -0.1, -1.08 + q * 0.5, 2.8, -0.18, 0.03, 0.004, 4, 0); G.c(PAL.woodDark).t(T.WOOD, 1.5, 0.4, true); } });
  K.figs([[1790, 86, S, 'doze', { role: 'worker' }], [1800, 92, E, 'squat', { role: 'worker' }], [1808, 88, S + 0.4, 'sit', { role: 'worker' }], [1816, 98, W, 'doze', { role: 'worker' }], [1842, 98, S, 'lean', { role: 'worker' }], [1850, 92, W + 0.5, 'squat', { role: 'worker' }], [1826, 100, S, 'sleeves', { role: 'worker' }]]);
  K.at(1808, 88, S + 0.4, function (G) { G.c(PAL.wood).t(T.WOOD, 1, 1); G.box(-0.3, 0, -0.2, 0.3, 0.44, 0.2); });
  A.animal('horse', { u: 1886, v: 106, hd: W, act: 'idle', load: 2, halter: true });
  K.label(1822, 88, '官署门前', 4.6);
  Lm.plankBridge([1806, 106], [1806, 127], 2.4);
  K.blds([[1846, 188, 10, 6, { roof: 'xie', wen: true }], [1778, 238, 5.4, 4, { front: 'open', inside: tbl(2) }], [1700, 256, 6, 5]], { yaw: N });
  K.trees('bare', [[1716, 214, 6], [1742, 226, 5.5], [1690, 204, 5]], { spread: 0.9 });

  /* ================= 城外街市东段：算命摊、饭铺、车坊（u 1838–2290） ================= */
  K.shop(1850, 102, 3.2, 3, { front: 'curtain' });
  K.shed(1905, 124, 3.4, 2.6, { kind: 'thatch', h: 2.2, inside: function (G) {
    G.push(); G.tr(0, 0, 0.2); Pr.table(G, { w: 1.4, d: 0.7, ware: 1, rng: R }); G.pop(); seat(G, 0, -0.5, S, 'sit', { role: 'gent', head: 6 });
    var tx = ['神课', '看命', '决疑']; for (var q = 0; q < 3; q++) { G.push(); G.tr(-0.9 + q * 0.9, 2.15, 1.5); Pr.signHang(G, tx[q], { cs: 0.3 }); G.pop(); }
  } });
  ring(1894, 134, 1.5, 5, { arc: 2.2, mid: 0.2 }); K.label(1905, 120, '算命摊', 4);
  K.willow(1936, 160, { h: 8.2, r: 0.92, crown: 11.5, lean: 0.1 });
  K.at(1866, 172, 0, function (G) { Pr.flag(G, { stripes: 3, col: 0x8fa0a8, h: 3.6, w: 1.0, len: 2.4 }); G.c(PAL.woodDark).t(T.WOOD, 1, 1); G.box(-0.4, 0, -0.4, 0.4, 0.12, 0.4); });
  K.fig(1898, 176, E, 'stand', { role: 'traveler', prop: 4 }); K.umb(1958, 176, { r: 1.9, col: 0x6f6a5c }); K.stallAt(1956, 180, S, { kind: 'jars', cust: 1 });
  K.shop(2015, 152, 8.6, 5.4, { front: 'open', side: 'open', h: 3.0, inside: function (G, f) { K.tables(G, f, 4, { z: 0.6 }); K.tables(G, f, 3, { z: -1.5 }); K.man(G, 3.6, 1.6, W, 'tray', { y: f.plat, role: 'worker', prop: 8 }); } });
  K.label(2015, 148, '饭铺', 4.6);
  /* 停在饭铺前的棕盖牛车 */
  m = A.vehicle('wagon', { u: 2012, v: 163, hd: E, load: 0 }); A.animal('ox', { u: 2048, v: 164, hd: E, act: 'idle', load: 4, halter: true }); A.animal('ox', { u: 2050, v: 170, hd: E - 0.1, act: 'lie', load: 0 }); K.fig(2036, 172, W, 'stand', { role: 'worker', prop: 6 });
  A.animal('horse', { u: 2002, v: 262, hd: W, act: 'idle', coat: 0x8f8a80, load: 2, halter: true }); K.fig(1990, 264, E, 'hold', { role: 'worker' });
  K.blds([[1930, 196, 14, 6, { roof: 'xie' }], [2180, 232, 9, 6, { roof: 'xie', storeys: 2, front2: 'rail', balc: 0.6 }], [2060, 268, 5, 4]], { yaw: N });
  /* 车坊：做车轮的木匠 */
  K.shop(2152, 108, 5.2, 3.6, { yaw: W, front: 'open', inside: function (G, f) { G.push(); G.tr(0.6, f.plat, -0.6); Pr.timber(G, 6, 2.2, R); G.pop(); } });
  K.at(2132, 121, 0.3, function (G) {
    G.c(0x8b7550).t(T.WOOD, 1, 1); G.push(); G.tr(0, 0.12, 0); G.lathe([[0.72, -0.05], [0.8, 0], [0.72, 0.05]], 14, 0); for (var q = 0; q < 7; q++) { var an = q / 7 * PI; G.beam(Math.cos(an) * 0.74, 0, Math.sin(an) * 0.74, -Math.cos(an) * 0.74, 0, -Math.sin(an) * 0.74, 0.05, 0.04, 0); } G.cyl(0, -0.08, 0, 0, 0.1, 0, 0.12, 0.12, 8, 3); G.pop();
    K.man(G, -0.2, -1.0, 0.2, 'hammer', { role: 'worker', prop: 14, garb: 2 }); K.man(G, 1.05, 0.2, W, 'squat', { role: 'worker' });
    G.push(); G.tr(1.9, 0, 0.9); G.ry(0.5); Pr.timber(G, 5, 1.8, R); G.pop(); G.push(); G.tr(1.3, 0, -0.9); Pr.bench(G, { w: 1.3 }); G.pop();
  });
  K.label(2136, 116, '车坊', 3.6);
  K.at(2142, 90, 0, function (G) { G.c(PAL.wood).t(T.WOOD, 1.5, 0.4, true); for (var q = 0; q < 3; q++) { var an = q / 3 * TAU; G.cyl(Math.sin(an) * 0.7, 0, Math.cos(an) * 0.7, 0, 2.6, 0, 0.035, 0.03, 5, 0); } G.c(PAL.dark).t(T.PLAIN); G.box(-0.01, 1.5, -0.01, 0.01, 2.6, 0.01, 51); G.push(); G.tr(0, 1.2, 0); Pr.basket(G, 0.36, 0.3, 0x9a8a5c); G.pop(); });
  ring(2080, 84, 1.7, 9, { arc: 3.6, mid: 1.3 }); K.fig(2062, 84, E, 'story', { role: 'gent' });
  A.animal('horse', { u: 2104, v: 160, hd: W + 0.2, act: 'idle', load: 2, halter: true }); K.fig(2118, 164, W, 'squat', { role: 'worker' }); K.fig(2092, 166, E, 'hold', { role: 'worker' });
  K.blds([[2130, 44, 5, 4, { inside: tbl(2) }], [2190, 42, 5.4, 4, { front: ['open', 'half'] }], [2064, 40, 5, 4, { front: ['lattice', 'door'] }]]);
  K.trees('bare', [[2184, 172, 8, { spread: 0.85 }], [2160, 96, 7.5, { spread: 0.9 }], [2082, 48, 6.5], [2098, 20, 6]]);

  /* ================= 街上往来的人、车、轿、驼队 ================= */
  A.packTrain('camel', 5, { route: 'main', u: 1165, uv: 193, dir: -1, lat: 0 }, { load: 1, leaderRole: 'traveler' });
  K.label(1150, 192, '出城的驼队', 4.6);
  A.barrowTeam({ route: 'main', u: 1300, uv: 186, dir: -1, lat: -1.6 }, { load: 3, pull: true });
  A.rideTeam('horse', { route: 'main', u: 1265, uv: 182, dir: 1, lat: 1.8 }, { role: 'gent', head: 4, servant: 3 });
  A.walker({ route: 'main', u: 1250, uv: 212, dir: -1, role: 'porter', prop: 1, lat: 1.6 }); A.walker({ route: 'main', u: 1288, uv: 214, dir: -1, role: 'porter', prop: 1, lat: 1.9 }); A.walker({ route: 'main', u: 1310, uv: 208, dir: 1, role: 'porter', prop: 1, lat: -0.8 });
  A.rideTeam('donkey', { route: 'main', u: 1422, uv: 204, dir: 1, lat: -0.4 }, { role: 'woman' }); A.packTrain('donkey', 2, { route: 'main', u: 1372, uv: 190, dir: -1, lat: -1.6 }, { load: 1, leader: false });
  A.cartTeam('wagon', { route: 'main', u: 1492, uv: 196, dir: 1, lat: 0.6 }, { n: 2 }); A.cartTeam('wagon', { route: 'main', u: 1640, uv: 176, dir: 1, lat: -1.4 }, { n: 3 });
  A.rideTeam('horse', { route: 'main', u: 1568, uv: 168, dir: 1, lat: 1.3, v: 0.9 }, { role: 'official', head: 3 });
  A.walker({ route: 'main', u: 1542, uv: 186, dir: 1, v: 0.9, act: 'run', role: 'worker', prop: 0, lat: 0.4 }); A.walker({ route: 'main', u: 1592, uv: 160, dir: 1, v: 0.9, role: 'worker', prop: 4, lat: 2.2 }); A.walker({ route: 'main', u: 1600, uv: 170, dir: 1, v: 0.9, role: 'porter', prop: 3, lat: 1.0 });
  K.label(1570, 166, '骑马的官人', 4.2);
  A.sedanTeam({ route: 'main', u: 1694, uv: 120, dir: 1, lat: 2.4 }); A.sedanTeam({ route: 'main', u: 1650, uv: 126, dir: 1, lat: 2.6 }); A.walker({ route: 'main', u: 1742, uv: 132, dir: 1, v: 0.9, role: 'porter', prop: 3, lat: 2.0 }); A.walker({ route: 'main', u: 1719, uv: 150, dir: 1, role: 'gent', head: 5, prop: 4, lat: -0.6 });
  for (i = 0; i < 5; i++) A.goAnimal('pig', {}, { route: 'upper', u: 1606 - i * 9, uv: 64, dir: 1, lat: (i % 2 ? 0.7 : -0.5) + R.r(-0.2, 0.2), v: 0.55 + R.r(-0.03, 0.03) });
  A.goAnimal('dog', {}, { route: 'main', urange: [300, 700, 174, 184], u: 566, uv: 178, dir: 1, lat: 2.4, v: 1.0 });
  K.label(1592, 62, '街上的猪', 2.6);
  A.walker({ route: 'upper', u: 1616, uv: 88, dir: -1, role: 'porter', prop: 1 }); A.crowd('upper', 5);
  A.cartTeam('wagon', { route: 'main', u: 2085, uv: 226, dir: -1, lat: 0.9 }, { n: 2 }); A.cartTeam('wagon', { route: 'main', u: 2040, uv: 222, dir: 1, lat: 1.0 }, { n: 2 });
  A.packTrain('donkey', 1, { route: 'lane', u: 2130, uv: 60, dir: 1 }, { load: 1, driver: false, leaderRole: 'child' }); A.walker({ route: 'lane', u: 2092, uv: 118, dir: 1, role: 'monk', prop: 2 }); A.walker({ route: 'lane', u: 2116, uv: 92, dir: -1, role: 'porter', prop: 1 });
  A.crowd('lane', 9);
  /* 城内大街 */
  A.cartTeam('cart', { route: 'main', u: 872, uv: 166, dir: 1, lat: 1.6 }, { animal: 'donkey', n: 2, load: 2 }); A.walker({ route: 'main', u: 890, uv: 170, dir: 1, v: 0.75, act: 'push', role: 'worker', prop: 0, lat: 1.6 });
  A.sedanTeam({ route: 'main', u: 745, uv: 192, dir: 1, lat: -1.4 }); A.sedanTeam({ route: 'main', u: 680, uv: 190, dir: -1, lat: 1.2 });
  A.rideTeam('horse', { route: 'main', u: 827, uv: 206, dir: 1, lat: -2.6 }, { role: 'gent' }); A.rideTeam('horse', { route: 'main', u: 622, uv: 178, dir: 1, lat: 0.4 }, { role: 'gent', prop: 5, servant: 1 });
  A.walker({ route: 'main', u: 912, uv: 182, dir: -1, role: 'porter', prop: 1 }); A.walker({ route: 'main', u: 590, uv: 192, dir: -1, role: 'porter', prop: 1 }); A.walker({ route: 'main', u: 400, uv: 196, dir: 1, role: 'porter', prop: 1 }); A.walker({ route: 'main', u: 196, uv: 180, dir: 1, role: 'porter', prop: 1 });
  A.cartTeam('cart', { route: 'cross', u: 577, uv: 56, dir: 1 }, { animal: 'horse', n: 2, load: 2 }); A.packTrain('donkey', 3, { route: 'cross', u: 552, uv: 96, dir: 1 }, { load: 1 });
  A.cartTeam('cart', { route: 'cross', u: 452, uv: 246, dir: -1 }, { animal: 'donkey', n: 2, load: 2 }); A.rideTeam('horse', { route: 'cross', u: 528, uv: 146, dir: -1 }, { role: 'gent', groom: false });
  A.walker({ route: 'cross', u: 536, uv: 72, dir: 1, role: 'porter', prop: 1 }); A.walker({ route: 'cross', u: 503, uv: 128, dir: -1, role: 'porter', prop: 9 });
  A.crowd('cross', 34);
  A.crowd('main', 70, { urange: [-90, 1060] }); A.crowd('main', 46, { urange: [128, 720] }); A.crowd('main', 44, { urange: [1060, 1700] }); A.crowd('main', 38, { urange: [1470, 2140] });
  A.birds(6, { u: 1100, v: 60, y: 24, r: 18 }); A.birds(5, { u: 600, v: 80, y: 20, r: 16 }); A.birds(4, { u: 1900, v: 90, y: 19, r: 14 });
};
})();
