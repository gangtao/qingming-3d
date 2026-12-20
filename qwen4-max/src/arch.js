/* Qwen4-Max · arch: houses, roofs, 彩楼欢门, gate tower, stalls, umbrellas, awnings. */
(function () {
  'use strict';
  var W = window.W;
  var WALL = [0xd2bc92, 0xc6af84, 0xbfa678];
  var ROOF = [0x4a463f, 0x544f46, 0x403c36];
  var THATCH = 0xa88e55;
  var WOOD = 0x6b4f33;

  /* Gable roof: two solid sloped panels + ribs + ridge. Ridge along local X. */
  function roof(batch, x, y, z, w, d, h, ry, col, rib) {
    var eave = 1.3, c = Math.cos(ry), sn = Math.sin(ry);
    function P(lx, ly, lz) { return [x + lx * c + lz * sn, y + ly, z - lx * sn + lz * c]; }
    var run = d / 2 + eave, slope = Math.hypot(run, h), ang = Math.atan2(h, run);
    for (var s = -1; s <= 1; s += 2) {
      var mid = P(0, h / 2, s * (d / 4 + eave / 2));
      batch.box(w + eave * 2, 0.3, slope, mid[0], mid[1], mid[2], col, ry, s * ang, 0);
      for (var i = 0; i <= 9; i++) {
        var lx = -w / 2 - eave + i * (w + eave * 2) / 9;
        var p0 = P(lx, h + 0.1, s * 0.3), p1 = P(lx, -0.04, s * run);
        batch.box(0.12, 0.12, slope, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2, rib, ry, s * ang, 0);
      }
    }
    var r0 = P(-w / 2 - 0.5, h + 0.18, 0), r1 = P(w / 2 + 0.5, h + 0.18, 0);
    batch.box(w + 1.2, 0.34, 0.5, (r0[0] + r1[0]) / 2, r0[1], (r0[2] + r1[2]) / 2, rib, ry);
    /* upturned ridge ends */
    batch.box(0.5, 0.6, 0.5, r0[0], r0[1] + 0.25, r0[2], rib, ry);
    batch.box(0.5, 0.6, 0.5, r1[0], r1[1] + 0.25, r1[2], rib, ry);
  }
  W.roof = roof;

  /* House: floors 1-2, shop front or door+windows, posts, sign board. */
  W.house = function (batch, x, z, ry, opt) {
    opt = opt || {};
    var r = W.rng(opt.seed || 1);
    var w = opt.w || (7 + r() * 5), d = opt.d || (6 + r() * 3);
    var floors = opt.floors || (r() > 0.62 ? 2 : 1);
    var fh = 3.1, wall = W.pick(r, WALL), roofCol = W.pick(r, ROOF);
    var thatch = opt.thatch || r() > 0.8;
    var c = Math.cos(ry), sn = Math.sin(ry);
    function P(lx, ly, lz) { return [x + lx * c + lz * sn, ly, z - lx * sn + lz * c]; }
    /* stone base */
    var b0 = P(0, 0.3, 0);
    batch.box(w + 0.6, 0.6, d + 0.6, b0[0], 0.3, b0[2], 0x9a8a72, ry);
    for (var f = 0; f < floors; f++) {
      var yb = 0.6 + f * fh;
      var body = P(0, yb + fh / 2, 0);
      batch.box(w, fh, d, body[0], body[1], body[2], wall, ry);
      /* corner posts */
      for (var px = -1; px <= 1; px += 2) for (var pz = -1; pz <= 1; pz += 2) {
        var pp = P(px * w / 2, yb + fh / 2, pz * d / 2);
        batch.box(0.3, fh, 0.3, pp[0], pp[1], pp[2], WOOD, ry);
      }
      if (f === 0) {
        if (opt.shop) {
          /* open shop front: counter + goods */
          var cf = P(0, yb + 1.0, d / 2 + 0.5);
          batch.box(w * 0.7, 1.0, 1.0, cf[0], cf[1], cf[2], 0x8a6f4a, ry);
          for (var g = 0; g < 3; g++) {
            var gp = P((g - 1) * w * 0.22, yb + 1.7, d / 2 + 0.5);
            batch.box(0.8, 0.5, 0.6, gp[0], gp[1], gp[2], W.pick(r, [0xb29260, 0x9c8256, 0xc4a974]), ry);
          }
        } else {
          var dr = P(0, yb + 1.2, d / 2 + 0.05);
          batch.box(1.6, 2.4, 0.15, dr[0], dr[1], dr[2], 0x5f4630, ry);
          for (var wx = -1; wx <= 1; wx += 2) {
            var wp = P(wx * w * 0.3, yb + 1.7, d / 2 + 0.05);
            batch.box(1.4, 1.3, 0.12, wp[0], wp[1], wp[2], 0x8a7350, ry);
            batch.box(1.5, 0.1, 0.16, wp[0], wp[1], wp[2], WOOD, ry);
            batch.box(0.1, 1.4, 0.16, wp[0], wp[1], wp[2], WOOD, ry);
          }
        }
      } else {
        /* upper floor: 平座 railing + lattice windows */
        var rail = P(0, yb + 0.5, d / 2 + 0.7);
        batch.box(w + 0.8, 0.14, 0.14, rail[0], rail[1], rail[2], WOOD, ry);
        for (var rp = -1; rp <= 1; rp += 2) {
          var rpp = P(rp * (w / 2 + 0.3), yb + 0.25, d / 2 + 0.7);
          batch.box(0.14, 0.6, 0.14, rpp[0], rpp[1], rpp[2], WOOD, ry);
        }
        for (var uw = -1; uw <= 1; uw++) {
          var uwp = P(uw * w * 0.28, yb + 1.7, d / 2 + 0.05);
          batch.box(1.3, 1.2, 0.12, uwp[0], uwp[1], uwp[2], 0x8a7350, ry);
        }
      }
    }
    var topY = 0.6 + floors * fh;
    var rc = thatch ? THATCH : roofCol, rib = thatch ? 0x93794a : 0x33302a;
    roof(batch, x, topY, z, w, d, thatch ? 1.6 : 2.2, ry, rc, rib);
    /* sign board */
    if (opt.shop || opt.sign) {
      var sg = P(w * 0.32, 0.6 + fh - 0.4, d / 2 + 0.3);
      batch.box(1.0, 1.6, 0.16, sg[0], sg[1], sg[2], 0x3a2f22, ry);
    }
    W.counts.buildings += 1;
    return { w: w, d: d, floors: floors };
  };

  /* 彩楼欢门: festive archway facade with streamers and lanterns. */
  W.caiLou = function (batch, x, z, ry, w, h) {
    var c = Math.cos(ry), sn = Math.sin(ry);
    function P(lx, ly, lz) { return [x + lx * c + lz * sn, ly, z - lx * sn + lz * c]; }
    for (var px = -1; px <= 1; px += 2) {
      var p = P(px * w / 2, h / 2, 0);
      batch.box(0.5, h, 0.5, p[0], p[1], p[2], 0x8a5a3c, ry);
    }
    var top = P(0, h, 0);
    batch.box(w + 1.2, 0.6, 1.0, top[0], top[1], top[2], 0x8a5a3c, ry);
    roof(batch, x, h + 0.3, z, w + 0.6, 1.6, 1.2, ry, 0x4a463f, 0x33302a);
    var r = W.rng((x * 13 + z * 7) | 0);
    for (var i = 0; i < 6; i++) {
      var lx = -w / 2 + (i + 0.5) * w / 6;
      var sp = P(lx, h - 0.8, 0.4);
      batch.box(0.28, 1.4, 0.06, sp[0], sp[1], sp[2], W.pick(r, [0xa8321f, 0xc4a974, 0x6b8f5a]), ry);
      var lp = P(lx, h - 1.8, 0.5);
      batch.blob(0.5, 0.6, 0.5, lp[0], lp[1], lp[2], 0xa8321f);
    }
    W.counts.buildings += 1;
  };

  W.gateTower = function (batch, x, z) {
    /* wooden tower atop the wall gate */
    batch.box(9, 0.6, 18, x, 8.6, 8, 0x8d7c64);
    var body = 0x9c8256;
    batch.box(7, 3.4, 15, x, 10.6, 8, body);
    for (var px = -1; px <= 1; px += 2) for (var pz = -1; pz <= 1; pz += 2)
      batch.box(0.35, 3.4, 0.35, x + px * 3.4, 10.6, 8 + pz * 7.2, WOOD);
    roof(batch, x, 12.3, 8, 7.6, 15.6, 2.6, 0, 0x4a463f, 0x33302a);
    batch.box(5, 2.4, 11, x, 15.4, 8, body);
    roof(batch, x, 16.6, 8, 5.6, 11.6, 2.2, 0, 0x4a463f, 0x33302a);
    W.counts.buildings += 1;
  };

  W.stall = function (batch, x, z, ry, opt) {
    opt = opt || {};
    var r = W.rng(opt.seed || 5);
    batch.box(2.6, 0.9, 1.6, x, 0.45, z, 0x8a6f4a, ry);
    for (var g = 0; g < 3; g++) {
      var lx = (g - 1) * 0.8, c = Math.cos(ry), sn = Math.sin(ry);
      batch.box(0.6, 0.4, 0.5, x + lx * c, 1.1, z - lx * sn, W.pick(r, [0xb29260, 0x9c8256, 0xc4a974, 0x6b8f5a]), ry);
    }
    if (opt.umbrella) W.umbrella(batch, x, z, r);
    else {
      var c2 = Math.cos(ry), s2 = Math.sin(ry);
      for (var p = -1; p <= 1; p += 2) batch.box(0.12, 2.2, 0.12, x + p * 1.2 * c2, 1.1, z - p * 1.2 * s2, WOOD);
      batch.box(3.0, 0.12, 2.0, x, 2.3, z, opt.col || 0xc4a974, ry, 0.12, 0);
    }
    W.counts.stalls += 1;
  };

  W.umbrella = function (batch, x, z, r) {
    batch.cylinder(0.08, 2.6, x, 1.3, z, WOOD, 5);
    var col = W.pick(r || W.rng(3), [0xb29260, 0xc4a974, 0x9c8256]);
    batch.add(new THREE.ConeGeometry(1.7, 0.7, 8), W.mat(x, 2.7, z, 0, 1, 1, 1), col);
    W.counts.umbrellas += 1;
  };

  W.awning = function (batch, x, z, ry, w) {
    var c = Math.cos(ry), sn = Math.sin(ry);
    for (var p = -1; p <= 1; p += 2) batch.box(0.12, 2.4, 0.12, x + p * w / 2 * c, 1.2, z - p * w / 2 * sn, WOOD);
    batch.box(w + 0.4, 0.1, 2.2, x, 2.5, z + 0.8, 0xc4a974, ry, 0.2, 0);
  };
})();