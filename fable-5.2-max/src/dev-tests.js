/* dev-tests.js — 仅开发时用的零件检查场景（不进入成品页面）。用法：page.html?test=b&u=..&v=..&d=.. */
(function () {
'use strict';
var QM = window.QM, B = QM.B;
QM.tests = {
  lm: function () {
    var Lm = QM.Lm, Pr = QM.Pr, A = QM.A, G, p;
    Lm.rainbowBridge(); Lm.moatBridge(); Lm.gate(); Lm.plankBridge([5716, 151], [5654, 166], 1.8);
    p = QM.P(2667, 200); G = QM.S(p[0]); G.push(); G.tr(p[0], p[1], p[2]); G.ry(-0.5); Lm.cailou(G, { w: 6, h: 9.5, seed: 3 }); G.pop();
    p = QM.P(775, 135); G = QM.S(p[0]); G.push(); G.tr(p[0], p[1], p[2]); Lm.cailou(G, { w: 12, h: 9.5, n: 10, seed: 5, prof: function (t) { var a = Math.abs(t); return a < 0.34 ? 1 - 0.25 * a / 0.34 : 0.62 + 0.13 * (1 - (a - 0.34) / 0.66); } }); G.pop();
    p = QM.P(2650, 240); G = QM.S(p[0]); G.push(); G.tr(p[0], p[1], p[2]); Pr.lampBox(G, ['十千', '脚店']); G.tr(2, 0, 0); Pr.signPost(G, '孙羊店'); G.tr(1.5, 0, 0); Pr.flag(G, { text: '新酒', h: 5 }); G.tr(1.5, 0, 0); Pr.flag(G, { stripes: 3, col: 0x8fa0a8 });
    G.tr(2.5, 0, 0); Pr.umbrella(G, {}); G.tr(3, 0, 0); Pr.stall(G, { kind: 'food' }); G.tr(2.5, 0, 0); Pr.stall(G, { kind: 'fruit' }); G.tr(2.5, 0, 0); Pr.table(G, { ware: 4 }); G.tr(0, 0, 0.8); Pr.bench(G); G.tr(2, 0, -0.8); Pr.well(G); G.tr(2.5, 0, 0); Pr.sackPile(G, 3, 2, 3); G.tr(2.5, 0, 0); Pr.barrel(G, 0.3, 0.7); G.tr(1, 0, 0); Pr.jar(G, 0.25, 0.6); G.tr(1, 0, 0); Pr.basket(G, 0.3, 0.3, 0x9a6a4a);
    G.tr(1.5, 0, 0); Pr.board(G, '赵太丞家', { vert: false, cs: 0.4 }); G.tr(2.5, 0, 0); Pr.signPost(G, '久住王员外家', { cs: 0.26 }); G.tr(1.5, 0, 0); Pr.signPost(G, '解', { cs: 0.5, style: 'dark' }); G.pop();
    A.crowd('main', 160, { urange: [3400, 2500] }); A.crowd('main', 120, { urange: [1700, 800] });
    A.packTrain('camel', 4, { route: 'main', u: 1120, dir: -1, v: 0.9 }, {});
  },
  f: function () {
    var A = QM.A, x0 = QM.ux(700), z0 = QM.vz(40), acts = Object.keys(QM.Fig.poses), i, PR = { walkPole: 1, walkBack: 2, walkStaff: 4, pole: 7, hoe: 11, hammer: 14, sitDrink: 12, tray: 8, walkSack: 9, tracker: 10, drive: 6 };
    for (i = 0; i < acts.length; i++) A.man({ x: x0 - 9 + (i % 10) * 2, z: z0 - 7 + Math.floor(i / 10) * 2.6, act: acts[i], hd: 0.5, role: ['gent', 'worker', 'towns', 'porter', 'traveler'][i % 5], prop: PR[acts[i]] || 0 });
    for (i = 1; i <= 10; i++) A.man({ x: x0 - 11 + i * 2, z: z0 + 4, hd: 0.3, head: i, garb: 1 + (i % 3), act: 'stand', role: 'towns', prop: 0 });
    for (i = 1; i <= 14; i++) A.man({ x: x0 - 15 + i * 2, z: z0 + 6.6, hd: 0.3, prop: i, act: 'stand', role: 'towns' });
    var ks = ['donkey', 'horse', 'ox', 'camel', 'pig', 'dog'];
    for (i = 0; i < ks.length; i++) {
      A.animal(ks[i], { x: x0 - 13 + i * 4.2, z: z0 + 10, hd: 1.2, act: 'idle', load: i < 2 ? 1 : i === 2 ? 4 : i === 3 ? 1 : 0, halter: true });
      A.animal(ks[i], { x: x0 - 13 + i * 4.2, z: z0 + 13, hd: 1.2, act: 'walk', load: i === 0 ? 3 : i === 1 ? 2 : 0 });
      if (i === 0 || i === 1) { var m = A.animal(ks[i], { x: x0 - 13 + i * 4.2, z: z0 + 16.5, hd: 1.2, act: 'walk', load: 2, halter: true }); A.rider(m, {}); }
      else A.animal(ks[i], { x: x0 - 13 + i * 4.2, z: z0 + 16.5, hd: 1.2, act: i === 2 || i === 3 ? 'lie' : 'graze' });
    }
    A.vehicle('barrow', { x: x0 + 13, z: z0 + 4, hd: 1.2, load: 1 }); A.vehicle('barrow', { x: x0 + 16, z: z0 + 4, hd: 1.2, load: 3 });
    A.vehicle('cart', { x: x0 + 14, z: z0 + 8, hd: 1.2, load: 2 }); A.vehicle('wagon', { x: x0 + 14, z: z0 + 13, hd: 1.2 }); A.vehicle('sedan', { x: x0 + 14, z: z0 + 17, hd: 1.2, carried: false });
    A.crowd('main', 30, { urange: [900, 500] });
    A.sedanTeam({ route: 'main', s: A.route('main').sU(720, 182), dir: 1, lat: 1.2 });
    A.barrowTeam({ route: 'main', s: A.route('main').sU(660, 182), dir: -1, lat: 1.5 }, { pull: 'donkey', load: 1 });
    A.cartTeam('wagon', { route: 'main', s: A.route('main').sU(780, 182), dir: -1, lat: 2.2 }, { n: 2 });
    A.rideTeam('horse', { route: 'main', s: A.route('main').sU(620, 182), dir: 1, lat: 2.4 }, { servant: true });
    A.packTrain('camel', 3, { route: 'main', s: A.route('main').sU(840, 182), dir: 1, lat: 3 }, {});
    A.birds(8, { u: 700, v: 150, y: 8, r: 9 });
  },
  boat: function () {
    QM.placeBoat({ u: 3800, v: 150, heading: Math.PI / 2 + 0.15, type: 'cargo', mast: 'up', seed: 3, sacks: 8 });
    QM.placeBoat({ u: 3560, v: 190, heading: -Math.PI / 2 - 0.1, type: 'passenger', seed: 4 });
    QM.placeBoat({ u: 4050, v: 190, heading: Math.PI / 2 - 0.3, type: 'cargo', mast: 'tilt', seed: 5, load: 0.9 });
    QM.placeBoat({ u: 3700, v: 225, heading: 1.2, type: 'small', seed: 6 });
    QM.placeBoat({ u: 3830, v: 235, heading: 2.0, type: 'sampan', seed: 7 });
    QM.placeBoat({ u: 3950, v: 120, heading: Math.PI / 2, type: 'cargo', mast: 'down', seed: 8, L: 18 });
  },
  t: function () {
    var x0 = QM.ux(700), z0 = QM.vz(150), G = QM.S(x0), i, Tr = QM.Tr;
    function at(dx, dz, fn) { G.push(); G.tr(x0 + dx, 0, z0 + dz); fn(); G.pop(); QM.paint.blob(x0 + dx, z0 + dz, 1.6, 1.1, 0, 0x5a4a3a, 0.35, 0.8); }
    for (i = 0; i < 5; i++) (function (i) { at(-20 + i * 10, 0, function () { Tr.willow(G, { seed: 11 + i * 7 }); }); })(i);
    for (i = 0; i < 5; i++) (function (i) { at(-20 + i * 10, 10, function () { Tr.bare(G, { seed: 21 + i * 5, buds: i % 2 === 1 }); }); })(i);
    for (i = 0; i < 5; i++) (function (i) { at(-20 + i * 4, 16, function () { if (i < 2) Tr.shrub(G, { seed: 30 + i }); else if (i < 4) Tr.reeds(G, { seed: 40 + i }); else Tr.stump(G, { seed: 50 }); }); })(i);
    at(0, -9, function () { B.house(G, { w: 8, d: 5, front: ['lattice', 'door', 'lattice'], seed: 1 }); });
  },
  b: function () {
    var x0 = QM.ux(700), z0 = QM.vz(150), G = QM.S(x0), i = 0;
    function at(dx, dz, yaw, fn) { G.push(); G.tr(x0 + dx, 0, z0 + dz); if (yaw) G.ry(yaw); fn(); G.pop(); QM.paint.shadow(x0 + dx, z0 + dz, 9, 7, yaw || 0, 0.35, 0.9); }
    at(-22, 0, 0, function () { B.house(G, { w: 8, d: 5, front: ['lattice', 'door', 'lattice'], seed: 1 }); });
    at(-11, 0, 0, function () { B.house(G, { w: 9, d: 5.5, front: ['curtain', 'open', 'half'], side: 'plank', seed: 2 }); G.push(); G.tr(0, 0.22, 2.75); B.awning(G, { w: 8.6, dep: 2.2, y0: 2.5, y1: 2.0, kind: 'mat' }); G.pop(); });
    at(0, 0, 0, function () { B.house(G, { w: 7, d: 5, roof: 'thatch', front: ['earth', 'door', 'bars'], back: 'earth', side: 'earth', plat: 0.05, h: 2.6, seed: 3 }); });
    at(11, 0, 0.4, function () { B.house(G, { w: 10, d: 7, roof: 'hip', front: ['bars', 'door', 'door', 'bars'], seed: 4, wen: true, h: 3.6 }); });
    at(24, 0, -0.3, function () { B.house(G, { w: 10, d: 7, roof: 'xie', storeys: 2, front: ['open', 'curtain', 'open', 'open'], seed: 5, h: 3.4 }); });
    at(-22, 13, 0, function () { B.shed(G, { w: 4, d: 3, kind: 'thatch', seed: 6 }); });
    at(-15, 13, 0, function () { B.shed(G, { w: 4, d: 3, kind: 'mat', seed: 7 }); });
    at(-8, 13, 0, function () { B.shed(G, { w: 5, d: 3.4, kind: 'tile', seed: 8 }); });
    at(0, 13, 0, function () { B.house(G, { w: 6, d: 4.4, roof: 'thatchgable', front: ['wall', 'door'], h: 2.5, plat: 0.05, seed: 9 }); });
    at(10, 13, 3.14, function () { B.house(G, { w: 8, d: 5, front: ['lattice', 'door', 'lattice'], seed: 10 }); });
    at(20, 12, 0, function () { B.fence(G, [[-4, 0], [0, 0.5], [4, 0]], 'wattle'); B.fence(G, [[-4, 2], [4, 2]], 'rail'); B.fence(G, [[-4, 4], [4, 4.4]], 'wall'); B.fence(G, [[-4, 6], [4, 6]], 'pale'); });
    void i;
  }
};
})();
/* 调试：?nan=1 时，一旦有 NaN 顶点就报出调用栈 */
(function () { if (!/[?&]nan=1/.test(location.search)) return; var P = QM.Geo.prototype, v0 = P.v, n = 0; P.v = function (x, y, z) { if ((x !== x || y !== y || z !== z) && n++ < 3) console.error('NaN vertex', new Error().stack.split('\n').slice(2, 9).join(' | ')); return v0.apply(this, arguments); }; })();
