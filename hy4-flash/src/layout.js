/* layout.js — the five scroll sections, routes, scenery and population */
(function () {
  'use strict';
  var H = window.H;

  H.road = H.curve([[0, -8], [60, -10], [110, -30], [180, -14], [260, -4], [350, 12], [450, 26], [500, 32], [560, 44], [700, 68], [850, 86], [980, 102], [1100, 116]]);
  H.SECTIONS = [
    { x0: -1e9, x1: 110, title: '城门街市', desc: '城门巍然，十字街店铺相连；孙羊正店彩楼高扎，轿马行人塞路。' },
    { x0: 110, x1: 380, title: '城郊河岸', desc: '出城沿汴河而行，驼队与车轿渐稀，纤路沿河伸向虹桥。' },
    { x0: 380, x1: 600, title: '汴河虹桥', desc: '木拱虹桥斜跨汴河，桥上摊伞如盖；漕船放倒桅杆穿桥而过。' },
    { x0: 600, x1: 860, title: '汴河码头', desc: '码头货栈相连，船泊岸卸粮，挑夫往来；十千脚店酒旗高悬。' },
    { x0: 860, x1: 1e9, title: '郊野春色', desc: '卷首疏林薄雾，村舍茅檐，柳枝初绿；驴队沿土路向汴河走去。' }
  ];
  H.POIS = [
    { name: '城门', x: 62, z: -10, y: 16, big: true },
    { name: '孙羊正店', x: 22, z: 16, y: 11, big: true },
    { name: '赵太丞家', x: 34, z: -34, y: 8 },
    { name: '久住王员外家', x: 44, z: 42, y: 8 },
    { name: '虹桥', x: 520, z: 0, y: 10.5, big: true },
    { name: '汴河', x: 760, z: 34, y: 2.4 },
    { name: '十千脚店', x: 700, z: 94, y: 8 }
  ];

  H.buildScene = function (scene, sb, people, animals, boats, vehicles) {
    var r = H.rng(20261220), i, j, x, z, p;
    var R = {};
    var bp = [];
    for (i = 0; i <= 10; i++) { var q = H.bridgePoint(i / 10, 0); bp.push([q.x, q.z]); }
    R.city = new H.Path([[5, -8], [30, -9], [62, -10], [90, -18], [130, -27], [180, -14], [260, -4], [350, 12], [430, 24], [490, 32]]);
    R.bridge = new H.Path(bp);
    R.far = new H.Path([[552, -35], [610, -30], [680, -18], [760, -4], [840, 16], [900, 30]]);
    R.country = new H.Path([[494, 34], [560, 44], [700, 68], [850, 86], [980, 102], [1095, 116]]);
    R.cross = new H.Path([[40, -46], [40, -10], [40, 56]]);
    R.quay = new H.Path([[280, -12], [310, 0], [340, 14], [370, 28], [400, 42]]);
    H.ROUTES = R;

    function spawn(route, n, opt) {
      opt = opt || {};
      for (var k = 0; k < n; k++) {
        var s0 = r() * route.total;
        var lat = (r() - 0.5) * (opt.spread || 5.2);
        p = {
          route: route, s: s0, dir: r() > 0.5 ? 1 : -1, lat: lat, latMax: opt.latMax || 2.8,
          speed: (opt.speed || 1.65) * (0.72 + r() * 0.55), rate: 1.8 + r() * 1.1,
          hatKind: opt.hat === undefined ? (r() > 0.68 ? 1 : 0) : opt.hat,
          carry: opt.carry !== undefined ? opt.carry : r() > 0.86,
          x: 0, z: 0, hx: 0, hz: 1, slow: 1
        };
        var pt = route.at(s0);
        p.x = pt.x - pt.hz * lat; p.z = pt.z + pt.hx * lat;
        people.add(p);
      }
    }
    function sit(x, z) {
      people.add({ x: x, z: z, y: 0, moving: false, hx: 1, hz: 0, hatKind: 0, carry: false, rate: 1 });
    }
    function house(x, z, opt) {
      opt = opt || {};
      opt.seed = (opt.seed || 1) + Math.floor(x * 13 + z * 7);
      H.house(sb, x, z, opt);
    }

    /* ------- city rows inside and beyond the gate ------- */
    for (i = 0; i < 12; i++) {
      x = 4 + i * 4.6;
      house(x, -20, { rot: Math.PI / 2, w: 8, d: 7, h: 4.2, seed: i + 11, sign: i % 3 === 0 });
      house(x, 20, { rot: -Math.PI / 2, w: 8, d: 7, h: 4.2, seed: i + 31, sign: i % 4 === 0 });
    }
    house(22, 18, { rot: -Math.PI / 2, w: 11, d: 9, h: 4.6, floors: 2, hip: true, sign: true, seed: 5 });
    H.caiLou(sb, 22, 12, -Math.PI / 2, 9, 10);
    house(30, -32, { rot: Math.PI / 2, w: 9, d: 8, h: 4, floors: 2, sign: true, seed: 8 });
    house(44, 40, { rot: -Math.PI / 2, w: 10, d: 8, h: 4.4, floors: 2, sign: true, seed: 9 });
    H.archway(sb, 40, 2, 0, 8, 6);
    for (i = 0; i < 8; i++) {
      x = 8 + i * 6;
      H.stall(sb, x, -4 + (i % 2) * 8, 0, { seed: i + 55, col: i % 2 ? 0xc3a56a : 0xb59560 });
      if (i % 2 === 0) sit(x + 0.4, -1 + (i % 2) * 8);
    }

    /* ------- near-bank shops and far-bank houses ------- */
    for (i = 0; i < 22; i++) {
      x = 145 + i * 15;
      z = H.nearBank(x) + 15 + (i % 3) * 3;
      if (x > 620 && x < 690) continue;
      house(x, z, { rot: -Math.PI / 2, w: 8.5 + r() * 2, d: 7.5, h: 3.8 + r() * 1, seed: i + 71 });
      if (r() > 0.55) H.awning(sb, x, z - 5, -Math.PI / 2, 6);
      if (r() > 0.72) { H.stall(sb, x + 4, z - 8, 0, { seed: i + 91 }); sit(x + 4.5, z - 7.5); }
    }
    for (i = 0; i < 26; i++) {
      x = 120 + i * 29;
      z = H.farBank(x) - 13 - (i % 3) * 4;
      house(x, z, { rot: Math.PI / 2, w: 8, d: 7, h: 3.8, seed: i + 133 });
    }
    house(700, 94, { rot: -Math.PI / 2, w: 11, d: 9, h: 4.4, floors: 2, sign: true, seed: 12 });
    H.caiLou(sb, 700, 88, -Math.PI / 2, 8, 9);

    /* ------- bridge stalls and umbrellas ------- */
    var bdx = 58, bdz = -62;
    for (i = 0; i < 9; i++) {
      var t = 0.12 + i * 0.095, q = H.bridgePoint(t, i % 2 ? 2.2 : -2.2);
      H.stall(sb, q.x, q.z, Math.atan2(bdz, bdx), { seed: i + 210, umbrella: true, col: i % 2 ? 0xb29260 : 0xc4a974 });
    }

    /* ------- countryside farms ------- */
    for (i = 0; i < 14; i++) {
      x = 880 + r() * 200;
      z = H.road(x) + 10 + r() * 34;
      house(x, z, { rot: r() * 0.6 - 0.3, w: 7 + r() * 2, d: 6, h: 3.2, roof: 0x9b8050, seed: i + 301 });
    }
    for (i = 0; i < 25; i++) {
      x = 900 + r() * 190; z = H.road(x) - 12 - r() * 22;
      H.bareTree(sb, x, z, 0.75 + r() * 0.5);
    }
    /* fields */
    for (i = 0; i < 46; i++) {
      x = 900 + i * 4.2; z = H.road(x) + 40 + r() * 20;
      sb.box(3.4, 0.06, 2.6, x, 0.05, z, i % 3 === 0 ? 0x8b9459 : 0x9d9a61);
    }
    /* fence */
    for (i = 0; i < 55; i++) {
      x = 900 + i * 3.6; z = H.road(x) + 26;
      sb.cyl(0.09, 1.0, x, 0.5, z, 0x8a7350);
    }

    /* ------- trees ------- */
    for (i = 0; i < 34; i++) {
      x = 140 + i * 27 + r() * 12;
      H.willow(sb, x, H.nearBank(x) + 3 + r() * 4, 0.8 + r() * 0.5);
    }
    for (i = 0; i < 26; i++) {
      x = 170 + i * 31 + r() * 10;
      H.bareTree(sb, x, H.farBank(x) - 7 - r() * 5, 0.8 + r() * 0.5);
    }
    for (i = 0; i < 48; i++) {
      x = 10 + i * 23;
      H.farTree(sb, x, H.farBank(x) - 60 - r() * 30, 0.9 + r() * 0.6);
    }
    for (i = 0; i < 32; i++) {
      x = 650 + i * 14;
      H.farTree(sb, x, H.road(x) + 55 + r() * 20, 0.85 + r() * 0.5);
    }

    /* ------- population ------- */
    spawn(R.city, 250, { spread: 6, speed: 1.5 });
    spawn(R.cross, 80, { spread: 5, speed: 1.5 });
    spawn(R.country, 150, { spread: 7, speed: 1.8, hat: 1 });
    spawn(R.bridge, 165, { spread: 4.6, speed: 1.25, latMax: 2.4 });
    spawn(R.far, 105, { spread: 5.5, speed: 1.5 });
    spawn(R.quay, 16, { spread: 3.5, speed: 1.3, carry: true });

    /* ------- animals ------- */
    var kinds = ['donkey', 'horse', 'ox', 'camel', 'dog', 'pig'];
    function animal(kind, route, s, dir, speed, opt) {
      opt = opt || {};
      var pt = route.at(s);
      animals.add({ kind: kind, route: route, s: s, dir: dir, speed: speed,
        lat: opt.lat || 0, x: pt.x, z: pt.z, hx: pt.hx * dir, hz: pt.hz * dir,
        rate: kind === 'dog' ? 4 : 2.2, load: !!opt.load });
    }
    for (i = 0; i < 26; i++) animal('donkey', R.country, r() * R.country.total, r() > 0.5 ? 1 : -1, 1.5 + r(), { load: true });
    for (i = 0; i < 10; i++) animal('camel', R.country, 120 + i * 22, r() > 0.5 ? 1 : -1, 1.3, { load: true });
    for (i = 0; i < 9; i++) animal('horse', R.city, r() * R.city.total, r() > 0.5 ? 1 : -1, 2.0);
    for (i = 0; i < 6; i++) animal('ox', R.bridge, r() * R.bridge.total, r() > 0.5 ? 1 : -1, 1.1);
    for (i = 0; i < 10; i++) animal('dog', R.cross, r() * R.cross.total, r() > 0.5 ? 1 : -1, 2.6);
    for (i = 0; i < 6; i++) animal('pig', R.cross, r() * R.cross.total, r() > 0.5 ? 1 : -1, 1.1);

    /* ------- vehicles and their crews ------- */
    for (i = 0; i < 3; i++) {
      var v = vehicles.add('oxcart', R.country, 90 + i * 250, i % 2 ? -1 : 1, 1.5);
      animals.add({ kind: 'ox', attached: { vehicle: v, dx: -3.6 }, x: v.x, z: v.z, hx: 1, hz: 0, rate: 2, load: false });
      people.add({ attached: { vehicle: v, dx: -5.2 }, x: v.x, z: v.z, hx: 1, hz: 0, hatKind: 1, carry: false, rate: 2 });
    }
    for (i = 0; i < 5; i++) {
      var v2 = vehicles.add('sedan', i < 3 ? R.city : R.country, 40 + i * 90, i % 2 ? -1 : 1, 1.9);
      for (var k = -1; k <= 1; k += 2) {
        people.add({ attached: { vehicle: v2, dx: k * 2.3 }, x: v2.x, z: v2.z, hx: 1, hz: 0, hatKind: 1, carry: false, rate: 2.2 });
      }
    }
    for (i = 0; i < 3; i++) {
      var v3 = vehicles.add('barrow', R.bridge, 12 + i * 22, i % 2 ? -1 : 1, 1.2);
      people.add({ attached: { vehicle: v3, dx: -1.8 }, x: v3.x, z: v3.z, hx: 1, hz: 0, hatKind: 1, carry: false, rate: 2 });
    }

    /* ------- boats ------- */
    for (i = 0; i < 4; i++) {
      boats.add({ x: 150 + i * 210, dir: i % 2 ? -1 : 1, speed: 2.0 + i * 0.2,
        xmin: 90, xmax: 1060, lat: -0.2, towed: i % 2 === 0, L: 13, B: 3.6, awning: true });
    }
    for (i = 0; i < 4; i++) {
      boats.add({ x: 260 + i * 200, dir: i % 2 ? -1 : 1, speed: 2.8,
        xmin: 110, xmax: 1050, lat: 0.18, L: 10.5, B: 3.0, awning: i !== 1 });
    }
    for (i = 0; i < 7; i++) {
      boats.add({ x: 210 + i * 95, lat: (i % 2 ? -0.55 : 0.55), moored: true, L: 11, B: 3.2, awning: i % 3 !== 0, oarOn: false });
    }

    /* guards at the gate */
    for (i = 0; i < 4; i++) {
      people.add({ x: 60 + (i % 2) * 3, z: -17 + i * 4.5, hx: 0, hz: 1, moving: false,
        hatKind: 2, carry: false, rate: 1, robe: 0x4c5a63 });
    }
    return R;
  };
})();
