/* 03-trees.js — 老柳、枯树 */
(function () {
  'use strict';
  var Q = window.Q;

  /* 老柳：粗矮歪斜的树干，放射状主枝，枝梢垂下成簇的细长柳条（早春，叶色淡青黄） */
  Q.buildWillow = function (sb, x, z, h, seed) {
    var rnd = Q.rng(seed * 131 + 7);
    var k = new Q.Kit(sb, Q.mat(x, 0, z, 0, 0, 0));
    var trunkC = 0x59452f, branchC = 0x64503a, strandC = [0x7f8a4e, 0x8b9656, 0x737f48, 0x98a263];
    var leanX = (rnd() - 0.5) * 0.9, leanZ = (rnd() - 0.5) * 0.9;
    var h1 = h * 0.3, h2 = h * 0.28;
    // 树干两段，下粗上细，略歪
    k.geo(Q.cyl(0.42, 0.62, h1, 7), leanX * 0.2, h1 / 2, leanZ * 0.2, trunkC, leanZ * 0.28, 0, -leanX * 0.28);
    var tx = leanX * 0.7, tz = leanZ * 0.7;
    k.geo(Q.cyl(0.3, 0.42, h2, 7), tx, h1 + h2 / 2 - 0.08, tz, trunkC, leanZ * 0.45, 0, -leanX * 0.45);
    var topY = h1 + h2 - 0.12;
    var nb = 5 + Math.floor(rnd() * 3), i, t, d;
    for (i = 0; i < nb; i++) {
      var ang = (i / nb) * Math.PI * 2 + rnd() * 0.7;
      var bl = h * (0.34 + rnd() * 0.26);
      var tilt = 0.55 + rnd() * 0.5;
      var sx = Math.sin(ang) * Math.sin(tilt), cz = Math.cos(ang) * Math.sin(tilt);
      var ex = tx + sx * bl, ey = topY + Math.cos(tilt) * bl, ez = tz + cz * bl;
      k.geo(Q.cyl(0.09, 0.19, bl, 6), tx + sx * bl / 2, topY + Math.cos(tilt) * bl / 2, tz + cz * bl / 2, branchC, tilt, ang, 0);
      // 主枝外半段再分出两根小枝
      for (t = 0; t < 2; t++) {
        var a2 = ang + (t ? 0.75 : -0.75) + (rnd() - 0.5) * 0.4, ti = 0.35 + rnd() * 0.4, tl = bl * (0.42 + rnd() * 0.2);
        var bx = tx + sx * bl * 0.62, by = topY + Math.cos(tilt) * bl * 0.62, bz = tz + cz * bl * 0.62;
        k.geo(Q.cyl(0.05, 0.1, tl, 5), bx + Math.sin(a2) * Math.sin(ti) * tl * 0.5, by + Math.cos(ti) * tl * 0.45, bz + Math.cos(a2) * Math.sin(ti) * tl * 0.5, branchC, ti, a2, 0);
        // 小枝梢的垂条
        for (d = 0; d < 3; d++) {
          var sl = 1.8 + rnd() * 1.8, ox = (rnd() - 0.5) * 0.9, oz = (rnd() - 0.5) * 0.9;
          var px = bx + Math.sin(a2) * Math.sin(ti) * tl * 0.85 + ox, py = by + Math.cos(ti) * tl * 0.85 + 0.2, pz = bz + Math.cos(a2) * Math.sin(ti) * tl * 0.85 + oz;
          k.box(0.07, sl, 0.07, px, py - sl / 2, pz, strandC[Math.floor(rnd() * strandC.length)], rnd() * 0.8, (rnd() - 0.5) * 0.16, (rnd() - 0.5) * 0.16);
        }
      }
      // 主枝梢的垂条与叶簇
      for (d = 0; d < 7; d++) {
        var sl2 = 2.0 + rnd() * 2.2, ox2 = (rnd() - 0.5) * 1.5, oz2 = (rnd() - 0.5) * 1.5;
        var qx = ex + ox2, qy = ey + 0.25, qz = ez + oz2;
        k.box(0.07, sl2, 0.07, qx, qy - sl2 / 2, qz, strandC[Math.floor(rnd() * strandC.length)], rnd() * 0.9, (rnd() - 0.5) * 0.18, (rnd() - 0.5) * 0.18);
      }
    }
    Q.counts.trees++;
  };

  /* 枯树：粗干、三四根主枝、细枝多而挺 */
  Q.buildBareTree = function (sb, x, z, h, seed) {
    var rnd = Q.rng(seed * 211 + 3);
    var k = new Q.Kit(sb, Q.mat(x, 0, z, 0, 0, 0));
    var c1 = 0x4a3a29, c2 = 0x56432f;
    var h1 = h * 0.42;
    k.geo(Q.cyl(0.26, 0.44, h1, 7), 0, h1 / 2, 0, c1);
    var nb = 4 + Math.floor(rnd() * 2), i, t;
    for (i = 0; i < nb; i++) {
      var ang = (i / nb) * Math.PI * 2 + rnd(), bl = h * (0.4 + rnd() * 0.3), tilt = 0.42 + rnd() * 0.55;
      var sx = Math.sin(ang) * Math.sin(tilt), cz = Math.cos(ang) * Math.sin(tilt);
      var ex = sx * bl, ey = h1 + Math.cos(tilt) * bl, ez = cz * bl;
      k.geo(Q.cyl(0.06, 0.15, bl, 5), sx * bl / 2, h1 + Math.cos(tilt) * bl / 2, cz * bl / 2, c2, tilt, ang, 0);
      for (t = 0; t < 4; t++) {
        var a2 = ang + (rnd() - 0.5) * 1.9, tl = 1.3 + rnd() * 1.8, ti = 0.4 + rnd() * 0.75;
        var bx = sx * bl * (0.55 + 0.45 * rnd()), by = h1 + Math.cos(tilt) * bl * (0.55 + 0.45 * rnd()), bz = cz * bl * (0.55 + 0.45 * rnd());
        k.geo(Q.cyl(0.025, 0.06, tl, 4), bx + Math.sin(a2) * Math.sin(ti) * tl * 0.5, by + Math.cos(ti) * tl * 0.45, bz + Math.cos(a2) * Math.sin(ti) * tl * 0.5, c2, ti, a2, 0);
      }
    }
    Q.counts.trees++;
  };

  /* 远景树：低模球团叠成的树冠轮廓，用于远岸与城后的天际线 */
  Q.buildFarTree = function (sb, x, z, h, seed) {
    var rnd = Q.rng(seed * 17 + 5), k = new Q.Kit(sb, Q.mat(x, 0, z, 0, 0, 0));
    var c = rnd() > 0.5 ? 0x64694a : 0x6e7050;
    k.box(0.4, h * 0.42, 0.4, 0, h * 0.21, 0, 0x52432e);
    for (var n = 0; n < 4; n++) {
      var s2 = h * (0.5 + rnd() * 0.3);
      k.geo(Q.BLOB, (rnd() - 0.5) * h * 0.45, h * (0.55 + rnd() * 0.25), (rnd() - 0.5) * h * 0.4, c, 0, rnd() * 3, 0, s2, s2 * 0.8, s2);
    }
  };
})();
