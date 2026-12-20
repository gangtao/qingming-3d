/* Qwen4-Max · layout: routes, roads, sections, POIs and full scene population. */
(function () {
  'use strict';
  var W = window.W;

  W.SECTIONS = [
    { name: '城门街市', x0: 0, x1: 205, desc: '砖砌城门与木构城楼，城内十字街店铺林立，孙羊正店、赵太丞家招牌相望。' },
    { name: '汴河虹桥', x0: 205, x1: 655, desc: '汴河横贯，斜跨河面的虹桥人流如织，漕船放桅过桥，纤夫沿岸拉纤。' },
    { name: '郊野春色', x0: 655, x1: 1100, desc: '卷首郊野，疏柳枯枝、田垄农舍，驮队与牛车沿大路向城门进发。' }
  ];
  W.POIS = [
    { name: '虹桥', x: 523, z: 2, y: 9 },
    { name: '汴河', x: 380, z: 6, y: 2 },
    { name: '十千脚店', x: 420, z: 42, y: 8 },
    { name: '孙羊正店', x: 55, z: -12, y: 9 },
    { name: '久住王员外家', x: 112, z: 32, y: 8 },
    { name: '赵太丞家', x: 92, z: -24, y: 7 },
    { name: '城门', x: 150, z: 8, y: 12 }
  ];

  function road(batch, route, width, col) {
    var pts = route.pts;
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i];
      var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      batch.box(len + 0.4, 0.08, width, (a[0] + b[0]) / 2, 0.04, (a[1] + b[1]) / 2, col || 0xb09a72, Math.atan2(b[1] - a[1], b[0] - a[0]));
    }
  }

  W.buildScene = function (scene, sb, people, animals, boats, vehicles) {
    var R = {}, i, k, r;
    /* ---- routes ---- */
    R.city = new W.Route([[18, 8], [60, 8], [100, 8], [148, 8]]);
    R.cross = new W.Route([[70, -42], [70, -10], [70, 8], [70, 30], [70, 58]]);
    R.approach = new W.Route([[154, 8], [220, 12], [300, 18], [380, 24], [450, 27], [496, 27]]);
    var bp = [];
    for (i = 0; i <= 12; i++) { var q = W.bridgePoint(i / 12, 0); bp.push([q.x, q.z]); }
    R.bridge = new W.Route(bp);
    R.far = new W.Route([[550, -25], [600, -30], [660, -34], [720, -40]]);
    R.country = new W.Route([[660, 40], [760, 46], [860, 52], [960, 60], [1060, 66]]);
    R.quay = new W.Route([[360, 30], [390, 36], [420, 42], [450, 46]]);
    W.ROUTES = R;
    road(sb, R.city, 7); road(sb, R.cross, 6); road(sb, R.approach, 6.5);
    road(sb, R.country, 6); road(sb, R.quay, 4, 0xa5926a);

    /* ---- city buildings ---- */
    function row(z, face, x0, x1, n, seed) {
      for (i = 0; i < n; i++) {
        var x = x0 + (i + 0.5) * (x1 - x0) / n;
        W.house(sb, x, z, face, { seed: seed + i, shop: (i % 3 !== 1), floors: (i % 4 === 0 ? 2 : 1) });
        if (i % 3 === 0) W.awning(sb, x, z + (face === 0 ? 4.5 : -4.5), face, 5);
      }
    }
    row(-13, 0, 20, 140, 7, 100);      /* north row faces +z street */
    row(31, Math.PI, 20, 140, 7, 200); /* south row faces -z street */
    row(-27, 0, 24, 138, 6, 150);      /* second north row */
    row(45, Math.PI, 24, 138, 6, 250); /* second south row */
    W.house(sb, 55, -13, 0, { seed: 501, shop: true, floors: 2, w: 11, d: 8 });
    W.caiLou(sb, 55, -3.5, 0, 11, 8);
    W.house(sb, 112, 32, Math.PI, { seed: 502, shop: false, floors: 2, w: 9, d: 7 });
    W.house(sb, 92, -24, 0, { seed: 503, shop: true, floors: 1, w: 8 });
    /* cross street */
    for (i = 0; i < 4; i++) {
      W.house(sb, 58, -30 + i * 18, Math.PI / 2, { seed: 300 + i, shop: i % 2 === 0 });
      W.house(sb, 82, -26 + i * 18, -Math.PI / 2, { seed: 320 + i, shop: i % 2 === 1 });
    }
    W.gateTower(sb, 150, 8);

    /* ---- approach + quay shops (near bank) ---- */
    for (i = 0; i < 8; i++) {
      var ax = 210 + i * 34;
      var az = W.riverZ(ax) + W.riverW(ax) / 2 + 9;
      W.house(sb, ax, az, Math.PI, { seed: 400 + i, shop: i % 2 === 0 });
      if (i % 2 === 1) W.awning(sb, ax, az - 4.5, Math.PI, 5);
    }
    W.house(sb, 420, 42, Math.PI, { seed: 510, shop: true, floors: 2, w: 10, d: 8 });
    W.caiLou(sb, 420, 33, Math.PI, 10, 7.5);
    /* far bank houses */
    for (i = 0; i < 8; i++) {
      var fx = 560 + i * 30, fz = W.riverZ(fx) - W.riverW(fx) / 2 - 9;
      W.house(sb, fx, fz, 0, { seed: 450 + i, shop: i % 3 === 0 });
      if (i % 2 === 0) W.house(sb, fx + 12, fz - 13, 0, { seed: 470 + i, shop: false });
    }

    /* ---- countryside farms + fields ---- */
    for (i = 0; i < 7; i++) {
      var cx = 700 + i * 50, cz = 70 + (i % 2) * 22;
      W.house(sb, cx, cz, Math.PI, { seed: 600 + i, thatch: true, shop: false, w: 7, d: 6 });
      W.field(sb, cx + 14, cz - 16, 16, 12, 610 + i);
    }
    W.fence(sb, 760, 58, 30, 0); W.fence(sb, 900, 72, 26, 0.1);

    /* ---- bridge stalls + umbrellas ---- */
    for (i = 0; i < 8; i++) {
      var t = 0.12 + i * 0.1, side = i % 2 ? 1 : -1;
      var sp = W.bridgePoint(t, side * (W.BRIDGE.halfW + 1.6));
      W.stall(sb, sp.x, sp.z, Math.atan2(W.bridgeHeading().hz, W.bridgeHeading().hx), { seed: 700 + i, umbrella: i % 2 === 0 });
    }
    /* road stalls */
    for (i = 0; i < 10; i++) {
      var rx = 180 + i * 30, rz = W.riverZ(rx) + W.riverW(rx) / 2 + 5;
      W.stall(sb, rx, rz, 0, { seed: 720 + i, umbrella: i % 3 === 0 });
    }
    for (i = 0; i < 8; i++) W.stall(sb, 30 + i * 14, 16, Math.PI, { seed: 740 + i, umbrella: i % 2 === 0 });

    /* ---- trees ---- */
    for (i = 0; i < 16; i++) {
      var wx = 180 + i * 55, wz = W.riverZ(wx) + W.riverW(wx) / 2 + 3;
      W.willow(sb, wx, wz, 0.9 + (i % 3) * 0.2, 800 + i);
    }
    for (i = 0; i < 12; i++) {
      var wx2 = 220 + i * 60, wz2 = W.riverZ(wx2) - W.riverW(wx2) / 2 - 3;
      W.willow(sb, wx2, wz2, 0.8 + (i % 2) * 0.25, 830 + i);
    }
    for (i = 0; i < 22; i++) {
      var bx = 680 + i * 19, bz = 30 + (i % 4) * 16;
      W.bareTree(sb, bx, bz, 0.8 + (i % 3) * 0.2, 860 + i);
    }
    /* distant tree lines */
    for (i = 0; i < 40; i++) W.farTree(sb, 10 + i * 28, -96 - (i % 3) * 8, 1 + (i % 3) * 0.3, 900 + i);
    for (i = 0; i < 24; i++) W.farTree(sb, 660 + i * 19, 96 + (i % 3) * 7, 1 + (i % 2) * 0.3, 950 + i);
    for (i = 0; i < 16; i++) W.farTree(sb, 20 + i * 9, 60 + (i % 3) * 8, 0.9, 980 + i);

    /* ---- crowds ---- */
    function spawn(route, n, seed, opt) {
      opt = opt || {};
      var rr = W.rng(seed);
      for (var j = 0; j < n; j++) {
        people.add({
          route: route, s: rr() * route.len, dir: rr() > 0.5 ? 1 : -1,
          speed: (opt.speed || 1.4) * (0.7 + rr() * 0.7),
          lat: (rr() - 0.5) * 2, latMax: opt.latMax || 2.6, bias: (rr() - 0.5) * 0.7, endPad: rr() * 6,
          hatType: opt.hat != null ? opt.hat : undefined
        });
      }
    }
    spawn(R.city, 160, 1000, { latMax: 3.0 });
    spawn(R.cross, 70, 1100);
    spawn(R.approach, 130, 1200);
    spawn(R.bridge, 95, 1300, { latMax: 2.4, speed: 1.1 });
    spawn(R.far, 90, 1400);
    spawn(R.country, 150, 1500, { hat: 2 });
    spawn(R.quay, 18, 1600, { hat: 2, speed: 1.0 });
    /* guards at gate */
    for (i = 0; i < 4; i++) people.add({ route: R.city, s: 130, dir: 1, speed: 0, lat: (i - 1.5) * 1.2, latMax: 0.1, moving: false, hatType: 1 });
    /* seated tea drinkers */
    for (i = 0; i < 14; i++) {
      var sx = 30 + i * 9, sz = i % 2 ? 24 : -6;
      people.add({ x: sx, z: sz, y: 0, hx: 0, hz: 1, moving: false, seated: true, hatType: 0 });
      W.buildSitter(sb, sx, sz, i % 2 ? 0 : Math.PI);
    }

    /* ---- animals ---- */
    function herd(route, kind, n, seed, load) {
      var rr = W.rng(seed);
      for (var j = 0; j < n; j++) animals.add({ route: route, kind: kind, s: rr() * route.len, dir: rr() > 0.5 ? 1 : -1, speed: W.SPECIES[kind].speed * (0.7 + rr() * 0.5), lat: (rr() - 0.5) * 2, latMax: 2.4, load: load && rr() > 0.4 });
    }
    herd(R.country, 'donkey', 14, 2000, true);
    herd(R.country, 'camel', 8, 2010, true);
    herd(R.country, 'ox', 6, 2020, true);
    herd(R.approach, 'donkey', 8, 2030, true);
    herd(R.approach, 'horse', 6, 2040, false);
    herd(R.city, 'horse', 5, 2050, false);
    herd(R.city, 'dog', 8, 2060, false);
    herd(R.country, 'pig', 6, 2070, false);
    herd(R.far, 'donkey', 6, 2080, true);
    herd(R.city, 'ox', 4, 2090, true);

    /* ---- vehicles ---- */
    function addV(type, route, seed, opt) {
      var rr = W.rng(seed);
      var v = vehicles.add({ type: type, route: route, s: rr() * route.len, dir: rr() > 0.5 ? 1 : -1, speed: opt.speed || 1.0, lat: 0, latMax: 0.4 });
      if (type === 'oxcart') {
        animals.add({ attached: { type: 'vehicle', v: v, dx: 2.2, dz: 0 }, kind: 'ox', speed: v.speed, hx: 1, hz: 0 });
        people.add({ attached: { type: 'vehicle', v: v, dx: 0.6, dz: 0.9 }, speed: v.speed, hatType: 2 });
      } else if (type === 'sedan') {
        people.add({ attached: { type: 'vehicle', v: v, dx: 1.6, dz: 0.5 }, speed: v.speed, hatType: 1 });
        people.add({ attached: { type: 'vehicle', v: v, dx: 1.6, dz: -0.5 }, speed: v.speed, hatType: 1 });
      } else {
        people.add({ attached: { type: 'vehicle', v: v, dx: -1.4, dz: 0 }, speed: v.speed, hatType: 2 });
      }
      return v;
    }
    addV('oxcart', R.country, 3000, { speed: 0.9 });
    addV('oxcart', R.country, 3001, { speed: 0.8 });
    addV('oxcart', R.approach, 3002, { speed: 0.9 });
    addV('sedan', R.city, 3010, { speed: 1.1 });
    addV('sedan', R.city, 3011, { speed: 1.0 });
    addV('sedan', R.approach, 3012, { speed: 1.1 });
    addV('sedan', R.city, 3013, { speed: 1.2 });
    addV('barrow', R.approach, 3020, { speed: 1.2 });
    addV('barrow', R.country, 3021, { speed: 1.1 });
    addV('barrow', R.city, 3022, { speed: 1.2 });

    /* ---- boats ---- */
    /* towed boats with bank trackers */
    for (i = 0; i < 2; i++) {
      var tb = boats.add({ x: 300 + i * 180, dir: 1, speed: 0.9, xmin: 200, xmax: 700, latFrac: 0.3, towed: true, L: 14, B: 3.4, trackers: 3 });
      for (k = 0; k < 3; k++) people.add({ attached: { type: 'tracker', b: tb, k: k }, speed: 0.9, hatType: 2, carry: null });
    }
    /* rowed boats with visible rowers */
    for (i = 0; i < 6; i++) {
      boats.add({ x: 220 + i * 120, dir: i % 2 ? 1 : -1, speed: 1.0 + (i % 3) * 0.2, xmin: 170, xmax: 900, latFrac: (i % 2 ? -0.35 : 0.1), rowed: true, L: 12, B: 3 });
    }
    /* moored boats */
    var moorX = [250, 280, 310, 340, 470, 520, 700];
    for (i = 0; i < moorX.length; i++) {
      boats.add({ x: moorX[i], moored: true, latFrac: i % 2 ? 0.75 : -0.75, rowed: false, L: 11, B: 2.8 });
    }
  };
})();