/* 06-scenes.js — 布景：郊野、汴河两岸、虹桥、城郊、城门街市；人物、牲口、船、车轿的分布 */
(function () {
  'use strict';
  var Q = window.Q;

  var ROBES = [0x6b7d8f, 0x8a6f52, 0x9c8a6b, 0x5f6f5a, 0x7a5a4a, 0xb0a48a, 0x4f5560, 0x8c5a3c, 0x6e5b6a, 0xa56a5a, 0x7f8a6a, 0x95806a];
  var PANTS = [0x4a443c, 0x5a5045, 0x6a6258, 0x3f3a34];
  var SKINS = [0xd8b48c, 0xd2ab80, 0xdcb994];

  Q.SECTIONS = [
    { x0: -1e9, x1: 205, title: '郊野春色', desc: '卷首疏林薄雾，村舍茅檐，柳枝初绿；驴队驮着货物，沿土路向汴河走去。' },
    { x0: 205, x1: 560, title: '汴河码头', desc: '汴河漕运繁忙，货船或泊或行，纤夫沿河拉纤；岸边店铺、货栈与摊贩连成一片。' },
    { x0: 560, x1: 655, title: '汴河虹桥', desc: '木拱虹桥斜跨汴河，桥上摊伞如盖、行人摩肩；漕船在桥前放倒桅杆，穿桥而过。' },
    { x0: 655, x1: 878, title: '城郊河岸', desc: '过桥沿河向城而行，驼队、车轿与行人渐多，前方城楼已经遥遥在望。' },
    { x0: 878, x1: 1e9, title: '城门街市', desc: '城门巍然，街市纵横；孙羊正店彩楼高扎，赵太丞家、久住王员外家诸铺林立。' }
  ];
  Q.POIS = [
    { name: '虹桥', x: 610, z: -9, y: 10.2, big: true },
    { name: '汴河', x: 425, z: -24, y: 2.2 },
    { name: '十千脚店', x: 478, z: 30, y: 8.8 },
    { name: '孙羊正店', x: 1036, z: -4.2, y: 12.8, big: true },
    { name: '久住王员外家', x: 1160, z: -5.2, y: 10.6 },
    { name: '赵太丞家', x: 1138, z: 25.8, y: 7.4 },
    { name: '城门', x: 886, z: 8, y: 17.0, big: true }
  ];

  function farBankZ(x) { return Q.riverZ(x) - Q.riverW(x) / 2 - 11; }
  function nearBankZ(x) { return Q.riverZ(x) + Q.riverW(x) / 2; }

  Q.buildScene = function (scene, sb, people, animals, boats, vehicles) {
    var rnd = Q.rng(20261220), i, j, k;
    var R = {};

    /* ---------------- 路径 ---------------- */
    R.country = new Q.Route([[-10, 10], [55, 7], [110, 10], [150, 12], [205, 16]]);
    R.near = new Q.Route([[205, 16], [255, 20], [310, 24], [370, 26], [430, 26], [490, 22], [540, 20], [566, 20], [578, 19]]);
    var bpts = [[588, 19], [590, 15]];
    for (i = 0; i <= 10; i++) { var bp = Q.bridgePoint(i / 10, 0); bpts.push([bp.x, bp.z]); }
    bpts.push([636, -38]);
    R.bridge = new Q.Route(bpts);
    R.far = new Q.Route([[646, -41], [662, -41], [700, -46], [740, -54], [770, -62], [800, -80]]);
    R.approach = new Q.Route([[597, 18], [612, 22], [640, 24], [680, 22], [720, 18], [760, 14], [800, 10], [840, 7], [876, 8]]);
    R.city = new Q.Route([[876, 8], [900, 8], [980, 8], [1040, 8], [1100, 8], [1198, 8]]);
    R.cross = new Q.Route([[1092, -52], [1092, 8], [1092, 78]]);
    R.quay = new Q.Route([[346, -2], [354, 8], [360, 20], [368, 32], [380, 40]]);
    Q.ROUTES = R;

    /* ---------------- 道路 ---------------- */
    var roadC = 0xd2bd92, roadE = 0xbca67a;
    Q.ribbon(sb, R.country.pts, 5, 0.03, roadC, roadE);
    Q.ribbon(sb, R.near.pts, 8, 0.032, roadC, roadE);
    Q.ribbon(sb, R.far.pts, 5, 0.032, 0xcab489, 0xb69f75);
    Q.ribbon(sb, R.approach.pts, 8, 0.034, roadC, roadE);
    Q.ribbon(sb, R.city.pts, 13, 0.036, 0xd4c096, roadE);
    Q.ribbon(sb, R.cross.pts, 9, 0.034, roadC, roadE);

    /* ---------------- 郊野 ---------------- */
    // 田块
    var fields = [[15, -52, 70, -34, 0xc9b586], [95, -56, 160, -36, 0xc2ae7e], [20, 30, 80, 50, 0xc5b083], [110, 34, 180, 54, 0xbfa97a]];
    for (i = 0; i < fields.length; i++) {
      var f = fields[i];
      Q.quad(sb, f[0], f[1], f[0], f[3], f[2], f[3], f[2], f[1], 0.022, f[4]);
    }
    // 村舍（茅顶）
    var farms = [[45, -20, 8, 6.5, 3.2, 0.2], [78, -27, 9, 7, 3.4, -0.15], [112, -17, 7.5, 6, 3.0, 0.1], [152, -25, 8.5, 7, 3.3, 0.05], [58, 31, 8, 6.5, 3.1, 3.14], [96, 35, 9, 7, 3.3, 3.3], [168, 28, 7.5, 6, 3.0, 3.05]];
    for (i = 0; i < farms.length; i++) {
      var fm = farms[i];
      Q.buildHouse(sb, { x: fm[0], z: fm[1], w: fm[2], d: fm[3], h: fm[4], rot: fm[5], roof: 'thatch', shop: false, seed: 10 + i, wall: 0xcdb890 });
    }
    // 篱笆
    for (i = 0; i < 14; i++) {
      sb.add(Q.UNIT_BOX, Q.mat(32 + i * 1.6, 0.55, 26 + Math.sin(i * 0.5) * 0.4, 0, 0.1, 0, 0.1, 1.1, 0.1), 0x8a7250);
      if (i < 13) sb.add(Q.UNIT_BOX, Q.mat(32.8 + i * 1.6, 0.72, 26, 0, 0, 0, 1.6, 0.08, 0.08), 0x8a7250);
    }
    // 柳树与枯树
    var willows = [
      [14, 20, 9], [30, 2, 10], [42, 18, 8.5], [68, 1, 9.5], [86, 16, 10], [104, 2, 8.5], [122, 20, 9.5], [140, 4, 9], [158, 18, 10], [178, 4, 8.5], [192, 18, 9.5],
      [24, -12, 9], [70, -12, 8.5], [128, -6, 9.5], [160, -10, 8.5]
    ];
    for (i = 0; i < willows.length; i++) Q.buildWillow(sb, willows[i][0], willows[i][1], willows[i][2], 100 + i);
    var bares = [[8, -28, 7], [36, -34, 8], [60, -40, 7.5], [92, -12, 7], [120, -34, 8], [146, -8, 7], [172, -16, 7.5], [188, -32, 8], [50, 44, 7], [130, 44, 7.5]];
    for (i = 0; i < bares.length; i++) Q.buildBareTree(sb, bares[i][0], bares[i][1], bares[i][2], 200 + i);

    /* ---------------- 汴河两岸 ---------------- */
    // 近岸柳树（河岸与道路之间）
    for (i = 0; i < 16; i++) {
      var wx = 228 + i * 22 + (rnd() - 0.5) * 6;
      Q.buildWillow(sb, wx, nearBankZ(wx) + 2.2, 8.5 + rnd() * 2, 300 + i);
    }
    // 远岸柳树
    for (i = 0; i < 18; i++) {
      var fx = 232 + i * 27 + (rnd() - 0.5) * 8;
      Q.buildWillow(sb, fx, farBankZ(fx) + 1.5, 8.5 + rnd() * 2, 400 + i);
    }
    // 远岸村舍（两排）
    var farXs = [248, 276, 304, 336, 368, 400, 434, 468, 502, 536, 572, 606, 642, 678, 710];
    for (i = 0; i < farXs.length; i++) {
      var hx = farXs[i], hz = farBankZ(hx) - 5 - rnd() * 3;
      Q.buildHouse(sb, {
        x: hx, z: hz, w: 8 + rnd() * 3.5, d: 7 + rnd() * 2, h: 3.4 + rnd() * 0.8, rot: 0,
        roof: rnd() > 0.5 ? 'thatch' : 'gable', shop: rnd() > 0.45, seed: 500 + i, sign: rnd() > 0.7
      });
    }
    for (i = 0; i < 8; i++) {
      var bx2 = 262 + i * 56 + rnd() * 10;
      Q.buildHouse(sb, { x: bx2, z: farBankZ(bx2) - 20 - rnd() * 4, w: 8 + rnd() * 2, d: 6.5, h: 3.2, rot: 0, roof: 'thatch', shop: false, seed: 560 + i });
    }
    // 远岸枯树
    for (i = 0; i < 12; i++) {
      var tx2 = 240 + i * 40 + rnd() * 12;
      Q.buildBareTree(sb, tx2, farBankZ(tx2) - 14 - rnd() * 6, 6.5 + rnd() * 1.5, 600 + i);
    }
    // 近岸：河岸与路之间的货栈、店铺（x 330..450），再往东是临河店面的背面
    var quayShops = [[336, 14, 11, 8, 4.0], [352, 13.5, 11, 8, 4.2], [368, 14, 11, 8, 3.9], [385, 13.5, 11, 8, 4.3], [402, 14, 11, 8, 4.0], [419, 13.5, 11, 8, 4.1]];
    for (i = 0; i < quayShops.length; i++) {
      var q = quayShops[i];
      Q.buildHouse(sb, { x: q[0], z: q[1], w: q[2], d: q[3], h: q[4], rot: 0, shop: true, seed: 700 + i, sign: i % 2 === 0 });
      if (i % 2 === 0) Q.awning(sb, q[0], 0, q[1] + q[3] / 2 + 0.2, 0, q[2] * 0.7, 2.8);
    }
    // 路南侧店铺（x 250..560）
    var southXs = [255, 272, 290, 308, 326, 344, 362, 380, 398, 416, 436, 456, 500, 518, 536, 554];
    for (i = 0; i < southXs.length; i++) {
      var sx = southXs[i], sw = 11 + rnd() * 4;
      if (sx > 460 && sx < 498) continue;
      var sd2 = 9 + rnd() * 2, sz2 = 38 + rnd() * 2;
      Q.buildHouse(sb, { x: sx, z: sz2, w: sw, d: sd2, h: 3.8 + rnd() * 0.9, rot: Math.PI, shop: true, seed: 800 + i, sign: i % 3 === 0 });
      if (rnd() > 0.35) Q.awning(sb, sx, 0, sz2 - sd2 / 2 - 0.2, Math.PI, sw * 0.7, 2.8);
    }
    // 十千脚店：两层酒楼 + 彩楼欢门
    Q.buildHouse(sb, { x: 478, z: 37, w: 17, d: 11, h: 4.5, h2: 3.3, floors: 2, rot: Math.PI, shop: true, sign: true, seed: 880, roofC: 0x4a463f });
    Q.caiLou(sb, 478, 28.2, 0, 8.2, 8.6);
    // 码头石台与缆桩
    for (i = 0; i < 4; i++) {
      var qx = 344 + i * 26;
      sb.add(Q.UNIT_BOX, Q.mat(qx, 0.32, nearBankZ(qx) - 1.2, 0, 0, 0, 26, 0.7, 4.2), 0xa5967f);
      sb.add(Q.UNIT_BOX, Q.mat(qx - 10, 0.9, nearBankZ(qx) - 2.2, 0, 0, 0, 0.3, 1.0, 0.3), 0x6b5438);
      sb.add(Q.UNIT_BOX, Q.mat(qx + 10, 0.9, nearBankZ(qx) - 2.2, 0, 0, 0, 0.3, 1.0, 0.3), 0x6b5438);
    }
    // 路南第二排房（远一点的屋顶，增加层次）
    for (i = 0; i < 8; i++) {
      Q.buildHouse(sb, { x: 270 + i * 36 + rnd() * 6, z: 58 + rnd() * 4, w: 10 + rnd() * 3, d: 8, h: 3.6, rot: Math.PI, shop: false, seed: 900 + i });
    }
    // 近岸枯树
    for (i = 0; i < 8; i++) {
      var nbx = 240 + i * 40 + rnd() * 10;
      Q.buildBareTree(sb, nbx, 52 + rnd() * 6, 6.5 + rnd() * 1.5, 950 + i);
    }

    /* ---------------- 虹桥上的摊伞 ---------------- */
    var stallTs = [0.34, 0.44, 0.54, 0.64];
    for (i = 0; i < stallTs.length; i++) {
      for (var sd = -1; sd <= 1; sd += 2) {
        var sp2 = Q.bridgePoint(stallTs[i], sd * 3.1);
        var yaw = Math.atan2(sp2.tx, sp2.tz) + (sd > 0 ? -Math.PI / 2 : Math.PI / 2);
        Q.stall(sb, sp2.x, sp2.y, sp2.z, yaw, { seed: 1000 + i * 2 + sd, r: 2.0, umbrella: i % 2 === 0 });
      }
    }
    // 桥头伞
    Q.umbrella(sb, 596, 0, 20, 2.4); Q.umbrella(sb, 640, 0, -41, 2.4);
    // 沿路摊铺
    var roadStalls = [[250, 19, 0], [268, 21, 0], [300, 26, 0], [332, 28, 0], [452, 25, 3.1], [505, 25, 3.1], [524, 23, 3.1], [548, 22, 3.1], [462, 21, 0], [430, 21, 0]];
    for (i = 0; i < roadStalls.length; i++) {
      var rs = roadStalls[i];
      Q.stall(sb, rs[0], 0, rs[1], rs[2], { seed: 1100 + i, umbrella: i % 3 !== 1 });
    }

    /* ---------------- 城郊（桥至城门） ---------------- */
    var appS = [[668, 33], [700, 31], [735, 28], [770, 24], [805, 20], [836, 16]];
    for (i = 0; i < appS.length; i++) {
      Q.buildHouse(sb, { x: appS[i][0], z: appS[i][1], w: 10 + rnd() * 3, d: 8 + rnd(), h: 3.7 + rnd() * 0.7, rot: Math.PI, shop: true, seed: 1200 + i, sign: i % 2 === 0 });
    }
    var appN = [[792, 1], [822, -2], [850, 0]];
    for (i = 0; i < appN.length; i++) {
      Q.buildHouse(sb, { x: appN[i][0], z: appN[i][1], w: 11, d: 8, h: 4.0, rot: 0, shop: true, seed: 1250 + i, sign: i === 0 });
    }
    for (i = 0; i < 9; i++) {
      var ax = 650 + i * 24 + rnd() * 6;
      Q.buildWillow(sb, ax, i % 2 ? 9 : 44, 8 + rnd() * 2, 1300 + i);
    }
    for (i = 0; i < 6; i++) Q.buildBareTree(sb, 660 + i * 36, -8 - rnd() * 6, 7 + rnd(), 1350 + i);
    // 城门外摊铺
    Q.stall(sb, 868, 0, -10, 0.4, { seed: 1380 }); Q.stall(sb, 870, 0, 24, -0.3, { seed: 1381 });
    Q.stall(sb, 856, 0, 28, 3.0, { seed: 1382 }); Q.umbrella(sb, 872, 0, 2, 2.4); Q.umbrella(sb, 866, 0, 16, 2.3);

    /* ---------------- 城门街市 ---------------- */
    var north = [
      [910, 11, 9, 4.2, 1, 0], [926, 10, 8, 3.8, 1, 0], [942, 10, 9, 4.4, 1, 1], [959, 11, 9, 4.0, 1, 0],
      [977, 11, 10, 4.6, 1, 0], [996, 12, 9, 4.2, 1, 1], [1014, 10, 9, 3.9, 1, 0],
      [1036, 22, 13, 4.6, 2, 1], [1064, 12, 10, 4.3, 1, 0], [1080, 8, 9, 3.8, 1, 0],
      [1108, 10, 9, 4.0, 1, 0], [1124, 11, 9, 4.4, 1, 1], [1140, 10, 9, 4.0, 1, 0],
      [1160, 14, 11, 4.5, 2, 1], [1180, 11, 9, 4.0, 1, 0]
    ];
    var south = [
      [906, 10, 9, 4.0, 1, 0], [922, 11, 9, 4.4, 1, 1], [940, 11, 10, 4.2, 1, 0], [958, 10, 9, 3.8, 1, 0],
      [975, 11, 9, 4.4, 1, 1], [993, 11, 9, 4.0, 1, 0], [1011, 11, 10, 4.6, 1, 0], [1029, 11, 9, 4.1, 1, 0],
      [1047, 11, 9, 4.3, 1, 1], [1065, 11, 9, 3.9, 1, 0], [1082, 7, 9, 3.8, 1, 0],
      [1120, 11, 9, 4.0, 1, 0], [1138, 13, 10, 4.6, 1, 1], [1157, 11, 9, 4.2, 1, 0], [1175, 12, 9, 4.0, 1, 0], [1191, 9, 8, 3.6, 1, 0]
    ];
    var sitters = [];
    function placeRow(list, z, rot, seedBase) {
      for (var n = 0; n < list.length; n++) {
        var e = list[n];
        var h = e[3], fl = e[4], sg = e[5];
        Q.buildHouse(sb, { x: e[0], z: z, w: e[1], d: e[2], h: h, h2: fl === 2 ? 3.2 : 0, floors: fl, rot: rot, shop: true, sign: !!sg, seed: seedBase + n, roofC: fl === 2 ? 0x4a463f : undefined });
        if (rnd() > 0.32) Q.awning(sb, e[0], 0, z + (rot === 0 ? 1 : -1) * (e[2] / 2 + 0.2), rot === 0 ? 0 : Math.PI, e[1] * 0.7, 2.9);
        // 柜台后坐一个掌柜
        var fz = z + (rot === 0 ? 1 : -1) * (e[2] / 2 - 0.9);
        sitters.push([e[0] + (rnd() - 0.5) * 2, fz, rot === 0 ? 0 : Math.PI]);
        if (rnd() > 0.55) sitters.push([e[0] + 2 + (rnd() - 0.5) * 1.5, fz, rot === 0 ? 0 : Math.PI]);
      }
    }
    placeRow(north, -11, 0, 1500);
    placeRow(south, 31, Math.PI, 1600);
    // 孙羊正店彩楼欢门
    Q.caiLou(sb, 1036, -1.6, 0, 11, 10.2);
    // 十字街两侧
    var crossW = [-46, -33, -20, 36, 50, 64], crossE = [-46, -33, -20, 36, 50, 64];
    for (i = 0; i < crossW.length; i++) {
      Q.buildHouse(sb, { x: 1066, z: crossW[i], w: 11, d: 8, h: 3.8 + rnd() * 0.7, rot: Math.PI / 2, shop: true, sign: i % 2 === 0, seed: 1700 + i });
      Q.buildHouse(sb, { x: 1118, z: crossE[i], w: 11, d: 8, h: 3.8 + rnd() * 0.7, rot: -Math.PI / 2, shop: true, sign: i % 2 === 1, seed: 1720 + i });
    }
    // 街后第二排
    for (i = 0; i < 9; i++) {
      Q.buildHouse(sb, { x: 930 + i * 30 + rnd() * 5, z: -32 - rnd() * 3, w: 11 + rnd() * 3, d: 8, h: 3.6, rot: 0, shop: false, seed: 1800 + i });
      Q.buildHouse(sb, { x: 930 + i * 30 + rnd() * 5, z: 52 + rnd() * 3, w: 11 + rnd() * 3, d: 8, h: 3.6, rot: Math.PI, shop: false, seed: 1830 + i });
    }
    // 街市摊铺与伞
    for (i = 0; i < 9; i++) {
      var stx = 916 + i * 31 + rnd() * 6;
      Q.stall(sb, stx, 0, 1.6, 0.1, { seed: 1900 + i, umbrella: i % 2 === 0 });
      if (i % 2 === 0) Q.stall(sb, stx + 12, 0, 15.6, Math.PI, { seed: 1920 + i, umbrella: true });
    }
    Q.umbrella(sb, 940, 0, 14.5, 2.4); Q.umbrella(sb, 1010, 0, 1.5, 2.3); Q.umbrella(sb, 1150, 0, 14.5, 2.4);
    var extraStalls = [[930, 13.5, 3.1], [962, 2.0, 0], [990, 14.0, 3.1], [1024, 2.0, 0], [1052, 14.2, 3.1], [1074, 2.2, 0], [1112, 14.0, 3.1], [1136, 2.0, 0], [1168, 14.2, 3.1]];
    for (i = 0; i < extraStalls.length; i++) Q.stall(sb, extraStalls[i][0], 0, extraStalls[i][1], extraStalls[i][2], { seed: 1960 + i, umbrella: i % 2 === 0 });
    // 城后与远岸远处的树线
    for (i = 0; i < 46; i++) {
      var dx2 = 8 + i * 26 + rnd() * 10;
      Q.buildFarTree(sb, dx2, -100 - rnd() * 24, 5.5 + rnd() * 2.5, 2200 + i);
    }
    for (i = 0; i < 26; i++) Q.buildFarTree(sb, 900 + i * 12 + rnd() * 5, 82 + rnd() * 14, 5.5 + rnd() * 2.5, 2300 + i);
    for (i = 0; i < 14; i++) Q.buildFarTree(sb, 200 + i * 36 + rnd() * 10, 80 + rnd() * 12, 5 + rnd() * 2.5, 2350 + i);
    // 城内树木
    var cityTrees = [[938, -27, 8.5], [1002, -25, 9], [1070, -27, 8.5], [1130, -25, 9], [1178, -25, 8.5], [948, 49, 8.5], [1020, 51, 9], [1096, 55, 8.5], [1160, 48, 9]];
    for (i = 0; i < cityTrees.length; i++) Q.buildWillow(sb, cityTrees[i][0], cityTrees[i][1], cityTrees[i][2], 2000 + i);
    for (i = 0; i < 6; i++) Q.buildBareTree(sb, 925 + i * 46, i % 2 ? 44 : -40, 7 + rnd(), 2050 + i);
    // 坐着的掌柜
    for (i = 0; i < sitters.length; i++) {
      Q.buildSitter(sb, sitters[i][0], 0.58, sitters[i][1], sitters[i][2], ROBES[Math.floor(rnd() * ROBES.length)], rnd);
    }

    /* ---------------- 人物 ---------------- */
    var standers = [];
    function makePed(opt) {
      opt = opt || {};
      var hat = rnd() < 0.45 ? 1 : (rnd() < 0.35 ? 2 : 0);
      return {
        robe: opt.robe || ROBES[Math.floor(rnd() * ROBES.length)],
        pants: PANTS[Math.floor(rnd() * PANTS.length)],
        skin: SKINS[Math.floor(rnd() * SKINS.length)],
        hat: hat, hatColor: hat === 2 ? 0xc2a86a : 0x2f2a24,
        scale: 0.92 + rnd() * 0.14, amp: 0.42 + rnd() * 0.16,
        speed: 0, pole: false, gy: 0, y: 0, x: 0, z: 0, ry: 0, slow: 1, latMax: opt.latMax || 2.4,
        s: 0, dir: 1, route: null, attached: null, lat: 0, avoid: 0
      };
    }
    function scatter(route, count, opt) {
      opt = opt || {};
      for (var n = 0; n < count; n++) {
        var p = makePed(opt);
        p.route = route; p.s = rnd() * route.len; p.dir = rnd() < 0.5 ? 1 : -1;
        p.speed = (opt.speed || 1.15) * (0.82 + rnd() * 0.4);
        p.pole = opt.porter ? rnd() < 0.75 : (rnd() < 0.1);
        p.latMax = opt.latMax || 2.4;
        people.add(p);
      }
    }
    scatter(R.country, 74, { speed: 1.05, latMax: 1.9 });
    scatter(R.near, 205, { speed: 1.2, latMax: 2.8 });
    scatter(R.bridge, 150, { speed: 0.85, latMax: 3.1 });
    scatter(R.far, 88, { speed: 1.05, latMax: 1.8 });
    scatter(R.approach, 128, { speed: 1.2, latMax: 2.8 });
    scatter(R.city, 245, { speed: 1.15, latMax: 4.2 });
    scatter(R.cross, 78, { speed: 1.05, latMax: 2.6 });
    scatter(R.quay, 10, { speed: 0.8, latMax: 1.6, porter: true });
    // 城门守卫（站立）
    var guards = [[879, -1, -0.6], [879, 17, 0.6], [893, -1, 2.5], [893, 17, 3.7]];
    for (i = 0; i < guards.length; i++) {
      var g = makePed({ robe: 0x5a4a3a, hat: 1 });
      g.x = guards[i][0]; g.z = guards[i][1]; g.ry = guards[i][2]; g.gy = 0; g.y = 0;
      g.attached = { type: 'stand' }; g.speed = 0; g.amp = 0.1;
      people.add(g); standers.push(g);
    }

    /* ---------------- 牲口 ---------------- */
    function addAnimal(kind, route, s0, dir, speed, opt) {
      opt = opt || {};
      var a = animals.add({ kind: kind, route: route, s: s0, dir: dir, speed: speed, scale: opt.scale || (0.9 + rnd() * 0.2), latMax: opt.latMax || 1.2, attached: null });
      return a;
    }
    // 郊野驴队
    for (i = 0; i < 5; i++) addAnimal('donkey', R.country, 96 + i * 3.4, 1, 1.05, { latMax: 1.4 });
    for (i = 0; i < 4; i++) addAnimal('donkey', R.country, 40 + i * 8, -1, 0.95, { latMax: 1.4 });
    // 近岸路上
    for (i = 0; i < 6; i++) addAnimal('donkey', R.near, 30 + i * 38, i % 2 ? 1 : -1, 1.1, { latMax: 1.6 });
    for (i = 0; i < 3; i++) addAnimal('ox', R.near, 80 + i * 70, -1, 0.8, { latMax: 1.4 });
    for (i = 0; i < 3; i++) addAnimal('horse', R.near, 120 + i * 60, 1, 1.5, { latMax: 1.4 });
    for (i = 0; i < 3; i++) addAnimal('dog', R.near, 50 + i * 80, i % 2 ? 1 : -1, 1.6, { latMax: 2.0, scale: 1 });
    // 远岸
    for (i = 0; i < 4; i++) addAnimal('donkey', R.far, 20 + i * 14, 1, 0.95, { latMax: 1.0 });
    for (i = 0; i < 2; i++) addAnimal('ox', R.far, 30 + i * 22, -1, 0.75, { latMax: 1.0 });
    for (i = 0; i < 3; i++) addAnimal('pig', R.far, 12 + i * 8, 1, 0.7, { latMax: 1.2, scale: 0.9 });
    for (i = 0; i < 2; i++) addAnimal('dog', R.far, 40 + i * 18, -1, 1.4, { latMax: 1.4 });
    // 城郊驼队（向城门）
    for (i = 0; i < 5; i++) addAnimal('camel', R.approach, 236 + i * 4.2, 1, 0.82, { latMax: 1.6, scale: 1.0 });
    for (i = 0; i < 4; i++) addAnimal('donkey', R.approach, 40 + i * 42, i % 2 ? 1 : -1, 1.05, { latMax: 1.6 });
    for (i = 0; i < 2; i++) addAnimal('horse', R.approach, 150 + i * 30, 1, 1.4, { latMax: 1.6 });
    for (i = 0; i < 2; i++) addAnimal('ox', R.approach, 90 + i * 55, -1, 0.75, { latMax: 1.4 });
    // 城内
    for (i = 0; i < 6; i++) addAnimal('camel', R.city, 10 + i * 5, 1, 0.85, { latMax: 2.2, scale: 1.0 });
    for (i = 0; i < 7; i++) addAnimal('donkey', R.city, 30 + i * 26, i % 2 ? 1 : -1, 1.05, { latMax: 2.2 });
    for (i = 0; i < 4; i++) addAnimal('horse', R.city, 50 + i * 34, 1, 1.35, { latMax: 2.2 });
    for (i = 0; i < 3; i++) addAnimal('ox', R.city, 40 + i * 60, -1, 0.72, { latMax: 2.2 });
    for (i = 0; i < 4; i++) addAnimal('dog', R.city, 20 + i * 52, i % 2 ? 1 : -1, 1.5, { latMax: 3.0 });
    for (i = 0; i < 2; i++) addAnimal('pig', R.city, 70 + i * 30, 1, 0.65, { latMax: 2.4, scale: 0.85 });
    for (i = 0; i < 2; i++) addAnimal('donkey', R.cross, 30 + i * 40, i % 2 ? 1 : -1, 1.0, { latMax: 1.6 });

    /* ---------------- 车轿 ---------------- */
    function pedAttached(v, dx, dz, opt) {
      opt = opt || {};
      var p = makePed(opt);
      p.route = null; p.attached = { type: 'vehicle', v: v, dx: dx, dz: dz };
      p.pole = !!opt.pole;
      people.add(p);
      return p;
    }
    // 牛车（城内、城郊）
    var carts = [[R.city, 60, 1, 0.85], [R.city, 210, -1, 0.85], [R.approach, 180, 1, 0.8]];
    for (i = 0; i < carts.length; i++) {
      var v = vehicles.add('oxcart', carts[i][0], carts[i][1], carts[i][2], carts[i][3]);
      var ox = addAnimal('ox', null, 0, 1, carts[i][3], { scale: 1.0 });
      ox.route = null; ox.attached = { type: 'vehicle', v: v, dx: 0, dz: 2.55 };
      pedAttached(v, 1.35, 0.9, {});
    }
    // 轿子
    var sedans = [[R.near, 140, 1, 1.0], [R.approach, 150, -1, 1.0], [R.city, 120, 1, 1.0], [R.city, 300, -1, 1.0], [R.cross, 40, 1, 0.95]];
    for (i = 0; i < sedans.length; i++) {
      var sv = vehicles.add('sedan', sedans[i][0], sedans[i][1], sedans[i][2], sedans[i][3]);
      pedAttached(sv, 0, -1.25, { robe: 0x7a5a4a });
      pedAttached(sv, 0, 1.25, { robe: 0x7a5a4a });
    }
    // 独轮车
    var barrows = [[R.near, 60, 1, 0.95], [R.city, 180, 1, 0.95], [R.quay, 6, -1, 0.8]];
    for (i = 0; i < barrows.length; i++) {
      var bv = vehicles.add('barrow', barrows[i][0], barrows[i][1], barrows[i][2], barrows[i][3]);
      pedAttached(bv, 0, -2.05, {});
    }

    /* ---------------- 船 ---------------- */
    var movers = [
      { x: 236, dir: 1, speed: 1.35, latFrac: 0.35, xmin: 232, xmax: 556, tow: true, kind: 'tow' },
      { x: 300, dir: 1, speed: 1.15, latFrac: -0.45, xmin: 232, xmax: 556, tow: true, kind: 'tow' },
      { x: 400, dir: 1, speed: 1.2, latFrac: 0.05, xmin: 232, xmax: 556, tow: true, kind: 'tow' },
      { x: 500, dir: -1, speed: 1.5, latFrac: -0.2, xmin: 232, xmax: 556 },
      { x: 470, dir: -1, speed: 1.25, latFrac: 0.5, xmin: 232, xmax: 556 },
      { x: 540, dir: -1, speed: 1.1, latFrac: -0.55, xmin: 232, xmax: 556 },
      { x: 600, dir: -1, speed: 1.3, latFrac: -0.1, xmin: 566, xmax: 700 },
      { x: 760, dir: -1, speed: 1.15, latFrac: 0.25, xmin: 690, xmax: 862 },
      { x: 840, dir: -1, speed: 1.0, latFrac: -0.3, xmin: 690, xmax: 862 }
    ];
    for (i = 0; i < movers.length; i++) {
      var m = movers[i];
      var bt = boats.add({ x: m.x, dir: m.dir, speed: m.speed, latFrac: m.latFrac, xmin: m.xmin, xmax: m.xmax, tow: !!m.tow, kind: m.kind, ph: i * 1.7 });
      if (m.tow) {
        for (k = 0; k < 3; k++) {
          var tp = makePed({ robe: 0x8a6f52, hat: 2, pants: 0x5a5045 });
          tp.route = null; tp.pole = false; tp.amp = 0.52;
          tp.attached = { type: 'tow', boat: bt };
          tp.speed = m.speed;
          people.add(tp); bt.trackers.push(tp);
        }
      }
    }
    var moored = [[352, 1], [374, 1], [396, 1], [418, 1], [300, -1], [486, -1], [702, -1]];
    for (i = 0; i < moored.length; i++) {
      boats.add({ moored: true, x: moored[i][0], side: moored[i][1], ph: i * 1.3 });
    }

    people.finalize();
    animals.finalize();
    Q.counts.people += people.n;
    Q.counts.animals += animals.n;

    return { routes: R };
  };
})();
