/* 14-scene-country.js — 第一段：郊野春色（卷首，原画 u 4420–5874）。
 * 自右向左：薄雾疏林里的驮炭驴队和小板桥 → 农舍、打麦场 → 老柳林 → 扫墓归来的轿马、惊马 → 路边茶棚、菜畦。 */
(function () {
'use strict';
var QM = window.QM;
QM.sceneCountry = function () {
  var K = QM.K, A = QM.A, Pr = QM.Pr, Lm = QM.Lm, PAL = QM.PAL, T = QM.T, R = K.rng, S = K.S, E = K.E, W = K.W, N = K.N, i;

  /* ---- 卷首：小溪、板桥、驴队 ---- */
  Lm.plankBridge([5716, 151], [5654, 166], 1.9);
  K.trees('bare', [[5815, 138, 9], [5838, 131, 8.2], [5858, 122, 7.5], [5796, 128, 7], [5866, 104, 6.2], [5772, 96, 6.5, { spread: 0.6 }], [5745, 84, 5.5], [5700, 72, 5], [5668, 80, 5.5], [5630, 70, 4.8], [5850, 76, 5.2], [5808, 62, 4.6]]);
  A.packTrain('donkey', 5, { route: 'main', u: 5705, uv: 150, dir: 1, lat: 0.25 }, { load: 3, leaderRole: 'worker' });
  QM.placeBoat({ u: 5672, v: 187, heading: 1.25, type: 'sampan', amp: 0.2, dy: 0.12, seed: 31 }); QM.count.boats++;
  K.label(5705, 128, '驮炭驴队', 3.2);

  /* ---- 农舍、疏林 ---- */
  K.trees('bare', [[5556, 121, 9.5, { spread: 0.5 }], [5567, 123, 9], [5578, 119, 9.8, { spread: 0.5 }], [5541, 116, 8], [5592, 126, 8.6], [5607, 184, 10, { lean: 0.3, dir: 4.6 }], [5641, 180, 11, { lean: 0.12, dir: 1.2 }], [5657, 152, 8.2], [5624, 160, 8.5, { lean: 0.2, dir: 5 }]]);
  K.willow(5503, 121, { h: 3.4, r: 0.42, crown: 4.6 });
  K.hut(5440, 121, 4.8, 3.6, { gable: true, yaw: -0.1, smoke: [0.9, 0] });
  K.hut(5447, 141, 4.4, 3.4, { yaw: 0.2 });
  K.shed(5486, 135, 2.8, 2.4, { kind: 'thatch', h: 2.1, inside: function (G) { G.push(); G.tr(0, 0, 0.2); Pr.bench(G, { w: 1.4 }); G.pop(); K.man(G, -0.2, 0.2, S, 'sit', { role: 'worker' }); } });
  K.fence([[5424, 147], [5446, 149], [5466, 147]], 'pale', { h: 1.0 });
  K.hut(5230, 141, 3.6, 3.2, { yaw: 0.15 }); K.hut(5260, 142, 3.5, 3.2, { gable: true, yaw: -0.12 }); K.hut(5306, 142, 4.6, 3.4, { smoke: [-0.8, 0] }); K.hut(5404, 141, 4.0, 3.4, { yaw: -0.2 });
  K.fence([[5214, 149], [5248, 150], [5284, 148], [5332, 149]], 'pale', { h: 1.0 }); K.fence([[5384, 148], [5424, 149]], 'pale', { h: 1.0 });
  QM.paint.patch([[5318, 108], [5382, 106], [5386, 137], [5322, 139]], 0xc6b388, 0.5, 1.4);
  K.at(5335, 116, 0.5, function (G) { Pr.roller(G); });
  K.fig(5346, 131, W, 'hoe', { role: 'worker' }); K.fig(5383, 122, S, 'stand', { role: 'woman' });
  A.animal('dog', { u: 5368, v: 131, hd: E + 0.5, act: 'lie' });
  K.trees('bare', [[5225, 146, 10.5], [5250, 147, 11], [5276, 149, 10.2], [5291, 147, 11.5], [5301, 149, 9.5], [5331, 147, 9.2], [5346, 146, 8.6], [5376, 149, 10.4], [5396, 147, 9.4], [5411, 145, 10.8], [5322, 102, 6.2], [5362, 100, 6.8], [5422, 112, 7.5]]);
  K.hut(5222, 136, 3.8, 3.2, { yaw: 0.1 });
  K.trees('bare', [[5080, 100, 4.6], [5106, 96, 4.2], [5131, 98, 4.4], [5151, 101, 5], [5167, 99, 4.6], [5196, 126, 8.6], [5268, 140, 9.6]]);
  A.birds(6, { u: 5310, v: 70, y: 14, r: 12 });
  for (i = 0; i < 16; i++) K.reeds(R.r(5180, 5640), R.r(153, 176), { h: R.r(0.6, 1.1), n: 9 });
  for (i = 0; i < 10; i++) K.reeds(R.r(5650, 5860), R.r(186, 200), { h: R.r(0.6, 1.1), n: 9 });
  K.label(5330, 118, '农舍·打麦场', 4.2);

  /* ---- 老柳林 ---- */
  K.willow(5130, 214, { h: 6.4, r: 0.72, lean: 0.34, dir: 4.4, crown: 9.5 }); K.willow(5090, 249, { h: 8.2, r: 0.95, lean: 0.14, crown: 10.5 }); K.willow(5064, 243, { h: 7.8, r: 0.8, lean: 0.2, dir: 4.2, crown: 10 });
  K.willow(5004, 234, { h: 8.0, r: 1.1, lean: 0.1, crown: 11 }); K.willow(4958, 210, { h: 6.2, r: 0.7, lean: 0.22, dir: 1.3, crown: 8.5 }); K.willow(4933, 212, { h: 6.4, r: 0.72, lean: 0.18, dir: 4.8, crown: 8.6 });
  K.willow(4915, 76, { h: 3.6, r: 0.44, crown: 5 }); K.willow(4868, 43, { h: 3.2, r: 0.4, crown: 4.4 }); K.willow(4889, 46, { h: 3.2, r: 0.4, crown: 4.4 });
  K.label(5020, 200, '老柳', 9);
  A.birds(5, { u: 4990, v: 130, y: 17, r: 13 });

  /* ---- 柳下人家 ---- */
  K.willow(4828, 214, { h: 6.8, r: 0.9, lean: 0.12, crown: 9.6 });
  K.hut(4842, 198, 5.2, 3.8, { yaw: 0.05, smoke: [1, 0] });
  K.shed(4886, 195, 3.2, 2.4, { kind: 'thatch', h: 2.1, inside: function (G) { Pr.table(G, { w: 0.9, d: 0.7, h: 0.6 }); G.push(); G.tr(-0.75, 0, 0); G.ry(Math.PI / 2); Pr.bench(G, { w: 0.9 }); G.pop(); K.man(G, -0.75, 0, E, 'sit', { role: 'towns' }); } });
  K.fence([[4800, 207], [4838, 209], [4878, 207], [4897, 198]], 'wattle', { h: 1.2 });
  K.willow(4872, 236, { h: 3.8, r: 0.5, crown: 5.2 });

  /* ---- 扫墓归来：轿子、骑马的主人、挑担的仆人，从北面土路下来上大路 ---- */
  var tw = QM.ROUTES.tomb.map(function (p) { return [QM.ux(p[0]), QM.vz(p[1]), p[2]]; });
  tw.unshift([QM.ux(4895), QM.vz(-210), 1.2]); tw = tw.concat(A.seg('main', 4544, -999)); tw.push([QM.ux(-230), QM.vz(166), 2.5]);
  var TW = A.addRoute('tombway', tw, { h0: true, h1: true }), s0 = TW.sU(4828, 80), go = { route: 'tombway', s: s0, dir: 1, v: 0.88, lat: 0.3 };
  A.sedanTeam(A.sub(go, 0, 0.3), { col: 0x5a4a3a, loadCol: 0x9fa88a });
  A.rideTeam('horse', A.sub(go, -5.5, 0.3), { role: 'gent', head: 4, groom: true });
  A.walker(A.sub(go, -9.5, 0.2, { role: 'porter', prop: 1 })); A.walker(A.sub(go, -11.5, 0.5, { role: 'porter', prop: 1 })); A.walker(A.sub(go, -8, 0.7, { role: 'worker', prop: 3 }));
  A.walker(A.sub(go, 3.6, 0.5, { role: 'worker', prop: 4 })); A.walker(A.sub(go, 5, 0.1, { role: 'child', prop: 0, act: 'walk' }));
  K.fence([[4735, 58], [4775, 57]], 'wall', { h: 1.1 });
  K.willow(4735, 42, { h: 3.0, r: 0.4, crown: 4.4 }); K.willow(4792, 86, { h: 3.8, r: 0.46, lean: 0.35, dir: 4.5, crown: 5.4 });
  K.label(4838, 62, '踏青扫墓归来', 3.6);

  /* ---- 惊马：一匹马脱缰狂奔，几个人在后面追 ---- */
  var rw = [[4770, -210, 1.5], [4782, -20, 1.5], [4796, 60, 1.5], [4790, 92, 1.5], [4745, 112, 1.5], [4690, 122, 1.5], [4640, 118, 1.2], [4612, 80, 0.8], [4600, 42, 0.8], [4640, 20, 0.8], [4700, -20, 0.8], [4720, -210, 0.8]].map(function (p) { return [QM.ux(p[0]), QM.vz(p[1]), p[2]]; });
  var RW = A.addRoute('runaway', rw, { h0: true, h1: true }), sr = RW.sU(4722, 118), gr = { route: 'runaway', s: sr, dir: 1, v: 3.3, lat: 0 };
  A.goAnimal('horse', { load: 0, halter: true, coat: 0x6b5140 }, A.sub(gr, 0, 0));
  A.walker(A.sub(gr, -4.5, 0.3, { act: 'run', role: 'worker', prop: 0 })); A.walker(A.sub(gr, -7.5, -0.4, { act: 'run', role: 'worker', prop: 0 })); A.walker(A.sub(gr, -11, 0.2, { act: 'run', role: 'towns', prop: 0 }));
  K.label(4725, 112, '惊马', 3);

  /* ---- 瓦屋、路上的行旅 ---- */
  K.shop(4712, 188, 5.0, 4.2, { roof: 'gable', yaw: -0.3, front: ['open', 'lattice'], side: 'wall', plat: 0.3, h: 2.7 });
  A.rideTeam('donkey', { route: 'main', u: 4765, uv: 230, dir: -1, lat: 0.6 }, { role: 'woman', head: 10, groom: true, servant: 1 });
  A.rideTeam('donkey', { route: 'main', u: 4716, uv: 222, dir: -1, lat: 0.6 }, { role: 'gent', head: 4, groom: false });
  var sw = A.route('main').sU(4690, 216);
  A.walker({ route: 'main', s: sw, dir: -1, v: 1.0, lat: 0.4, role: 'traveler', prop: 3 }); A.walker({ route: 'main', s: sw + 1.3, dir: -1, v: 1.0, lat: 1.0, role: 'traveler', prop: 4 });

  /* ---- 路边茶棚、歇着的牛、菜畦 ---- */
  K.shed(4478, 98, 7.2, 3.6, { kind: 'thatch', h: 2.3, inside: function (G) { K.tea(G, -2.4, 0.2, { n: 2 }); K.tea(G, 0, 0.3, { n: 3 }); K.tea(G, 2.3, 0.1, { n: 2 }); K.man(G, 1.2, 1.3, W, 'tray', { role: 'worker', prop: 8 }); } });
  K.shed(4610, 92, 7.6, 3.0, { kind: 'thatch', h: 2.3, inside: function (G) { K.tea(G, 1.6, 0.2, { n: 2 }); K.man(G, -2.2, 0.6, E, 'stand', { role: 'towns' }); K.man(G, -1.4, 0.4, W, 'talk', { role: 'worker' }); } });
  K.willow(4559, 104, { h: 3.6, r: 0.46, crown: 5 }); K.willow(4573, 106, { h: 3.4, r: 0.42, lean: 0.3, dir: 1.2, crown: 4.6 });
  A.animal('ox', { u: 4592, v: 116, hd: E + 0.4, act: 'lie', load: 0 }); A.animal('ox', { u: 4616, v: 108, hd: W + 0.3, act: 'graze', load: 0 });
  A.vehicle('barrow', { u: 4646, v: 104, hd: W + 0.3, load: 0 });
  A.goAnimal('dog', {}, { route: 'main', urange: [4480, 4700, 120, 218], u: 4600, uv: 160, dir: 1, lat: 1.2, v: 1.0 });
  K.at(4560, 164, 0, function (G) { G.c(PAL.stone).t(T.STONE, 1, 1); G.sphere(0, 0.2, -0.08, 0.36, 0.25, 0.3, 6, 4); K.man(G, 0, 0, E + 0.3, 'sit', { role: 'traveler', prop: 4, head: 3 }); });
  K.fig(4633, 162, W + 0.4, 'point', { role: 'child' }); K.fig(4656, 173, W, 'stand', { role: 'porter', prop: 1 });
  K.willow(4545, 249, { h: 7.8, r: 1.1, lean: 0.12, crown: 10.5 });
  K.scatter('bare', 4618, 4682, 180, 214, 8, { h: 3 });
  for (i = 0; i < 15; i++) QM.paint.line([[4505 + i * 12, 30], [4522 + i * 12, 60]], 0.3, 0x6f6a48, 0.3);
  for (i = 0; i < 6; i++) QM.paint.line([[4500, 30 + i * 6], [4690, 26 + i * 6]], 0.18, 0x7d7450, 0.22);
  K.fig(4572, 22, E, 'hoe', { role: 'worker', head: 3 }); K.fig(4604, 20, W, 'hoe', { role: 'worker' });
  A.crowd('veg', 2, { mix: [['porter', 1], ['worker', 1]] });
  K.label(4560, 96, '路边茶棚', 4.2); K.label(4590, 40, '菜畦', 2.4);
};
})();
