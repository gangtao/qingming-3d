/* arch.js — timber houses, tiled roofs, shop fronts, gates, stalls and awnings */
(function () {
  'use strict';
  var H = window.H;
  var WALL = [0xcdb98f, 0xc3ac81, 0xd6c29a, 0xb9a57e];
  var ROOF = [0x504c44, 0x47443e, 0x5b554a, 0x666052];

  function roof(batch, x, y, z, w, d, h, ry, col, rib, hip) {
    var eave = 1.4, c = Math.cos(ry), sn = Math.sin(ry);
    function P(lx, ly, lz) { return [x + lx * c + lz * sn, y + ly, z - lx * sn + lz * c]; }
    var run = d / 2 + eave - 0.35;
    var slope = Math.hypot(run, h);
    var ang = Math.atan2(h, run);
    for (var side = -1; side <= 1; side += 2) {
      var mid = P(0, h / 2, side * (d / 4 + eave / 2));
      batch.box(w + eave * 2, 0.3, slope, mid[0], mid[1], mid[2], col, ry, side * ang);
      for (var i = 0; i <= 10; i++) {
        var lx = -w / 2 - eave + i * (w + eave * 2) / 10;
        var p0 = P(lx, h + 0.12, side * 0.35);
        var p1 = P(lx, -0.05, side * (d / 2 + eave));
        batch.box(0.13, 0.12, slope, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2,
          rib, ry, side * ang);
      }
    }
    var r0 = P(-w / 2 - 0.5, h + 0.2, 0), r1 = P(w / 2 + 0.5, h + 0.2, 0);
    batch.box(Math.hypot(r1[0] - r0[0], r1[2] - r0[2]) + 0.5, 0.34, 0.5,
      (r0[0] + r1[0]) / 2, r0[1], (r0[2] + r1[2]) / 2, rib, Math.atan2(r1[2] - r0[2], r1[0] - r0[0]));
  }

  H.house = function (batch, x, z, opt) {
    opt = opt || {};
    var r = H.rng(opt.seed || 1234);
    var w = opt.w || 9, d = opt.d || 8, h = opt.h || 4.2;
    var ry = opt.rot || 0, floors = opt.floors || 1;
    var wall = opt.wall || H.pick(r, WALL), rc = opt.roof || H.pick(r, ROOF);
    var rib = 0x34312c, c = Math.cos(ry), s = Math.sin(ry);
    function P(lx, ly, lz) { return [x + lx * c + lz * s, ly, z - lx * s + lz * c]; }
    /* stone plinth */
    batch.box(w + 1, 0.45, d + 1, x, 0.22, z, 0x9b8b6d, ry);
    for (var f = 0; f < floors; f++) {
      var y0 = f * (h + 0.35);
      batch.box(w, h, d, x, y0 + h / 2 + 0.4, z, wall, ry);
      /* timber posts */
      for (var px = -1; px <= 1; px += 2) for (var pz = -1; pz <= 1; pz += 2) {
        var pp = P(px * (w / 2 - 0.3), y0 + h / 2 + 0.4, pz * (d / 2 - 0.3));
        batch.box(0.34, h, 0.34, pp[0], pp[1], pp[2], 0x6d4b32);
      }
      /* lattice windows on front */
      for (var wx = -1; wx <= 1; wx += 2) {
        var wp = P(wx * w * 0.28, y0 + h * 0.62, d / 2 + 0.03);
        batch.box(w * 0.24, h * 0.34, 0.14, wp[0], wp[1], wp[2], 0x3c3128, ry);
        for (var q = -1; q <= 1; q++) {
          var lp = P(wx * w * 0.28 + q * w * 0.07, y0 + h * 0.62, d / 2 + 0.13);
          batch.box(0.08, h * 0.32, 0.08, lp[0], lp[1], lp[2], 0xa58c62);
        }
      }
      if (f === 0 && opt.shop !== false) {
        var cp = P(0, 1.0, d / 2 + 0.6);
        batch.box(w * 0.72, 0.18, 1.3, cp[0], cp[1], cp[2], 0x8a6b45, ry);
        for (var g = 0; g < 4; g++) {
          var gp = P(-w * 0.28 + g * w * 0.19, 1.25, d / 2 + 0.6);
          batch.box(0.5, 0.3, 0.45, gp[0], gp[1], gp[2], H.pick(r, [0xb39a6d, 0x8e7550, 0xa76b4a, 0x6f825f]));
        }
        var dp = P(0, 1.6, d / 2 + 0.08);
        batch.box(w * 0.78, 2.2, 0.1, dp[0], dp[1], dp[2], 0x584431, ry);
      }
      if (f === 1) {
        /* second-floor balcony */
        var bp = P(0, y0 + 0.5, d / 2 + 1.0);
        batch.box(w + 1.6, 0.2, 2.0, bp[0], bp[1], bp[2], 0x92734c, ry);
        for (var b = -3; b <= 3; b++) {
          var rp = P(b * w / 7, y0 + 1.2, d / 2 + 1.9);
          batch.box(0.13, 1.4, 0.13, rp[0], rp[1], rp[2], 0x6d4b32);
        }
      }
      roof(batch, x, y0 + h + 0.4, z, w, d, floors === 1 ? 1.9 : 1.5, ry, rc, rib, opt.hip);
    }
    if (opt.sign) {
      var sp = P(0, floors > 1 ? h + 4.2 : h + 1.5, d / 2 + 0.5);
      batch.box(2.8, 1.0, 0.16, sp[0], sp[1], sp[2], 0x7b3a26, ry);
      batch.box(2.45, 0.72, 0.08, sp[0], sp[1], sp[2] + (ry === 0 ? 0.12 : 0), 0xe0c897, ry);
    }
    H.counts.buildings++;
  };

  H.caiLou = function (batch, x, z, ry, w, hgt) {
    w = w || 8; hgt = hgt || 9;
    var c = Math.cos(ry), s = Math.sin(ry), i;
    function P(lx, ly, lz) { return [x + lx * c + lz * s, ly, z - lx * s + lz * c]; }
    for (var side = -1; side <= 1; side += 2) {
      var p = P(side * w * 0.42, hgt / 2, 0);
      batch.box(0.42, hgt, 0.42, p[0], p[1], p[2], 0x8e3f2a);
      for (i = 1; i < 5; i++) {
        var bp = P(side * w * 0.42, i * hgt / 5, 0);
        batch.box(0.9, 0.16, 0.9, bp[0], bp[1], bp[2], 0xb0753d);
      }
    }
    for (i = 0; i < 5; i++) {
      var a = P(-w * 0.42, hgt - 0.6 - i * 0.1, 0), b = P(w * 0.42, hgt - 0.6 - i * 0.1, 0);
      batch.box(w * 0.92, 0.2, 0.18, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, i % 2 ? 0xc89a55 : 0x9c4a31, ry);
    }
    for (i = -2; i <= 2; i++) {
      var lp = P(i * w * 0.17, hgt * 0.62, 0.6);
      batch.blob(lp[0], lp[1], lp[2], 0.3, 0.38, 0.3, 0xb13a27);
    }
    H.counts.stalls++;
  };

  H.umbrella = function (batch, x, z, col) {
    batch.box(0.11, 2.9, 0.11, x, 1.55, z, 0x6b5034);
    batch.cyl(2.3, 0.72, x, 3.1, z, col || 0xc0a066);
    H.counts.umbrellas++;
  };

  H.stall = function (batch, x, z, ry, opt) {
    opt = opt || {};
    var r = H.rng(opt.seed || 7), c = Math.cos(ry), s = Math.sin(ry);
    function P(lx, ly, lz) { return [x + lx * c + lz * s, ly, z - lx * s + lz * c]; }
    var t = P(0, 0.9, 0);
    batch.box(2.6, 0.16, 1.2, t[0], t[1], t[2], 0x9c7b51, ry);
    for (var i = 0; i < 5; i++) {
      var g = P(-1 + r() * 2, 1.1, 0);
      batch.box(0.3 + r() * 0.4, 0.24, 0.4, g[0], g[1], g[2], H.pick(r, [0xa98d61, 0x85714d, 0xb15f42, 0x74825e]));
    }
    if (opt.umbrella !== false) H.umbrella(batch, x + 0.9, z - 0.4, opt.col);
    H.counts.stalls++;
  };

  H.awning = function (batch, x, z, ry, w) {
    w = w || 6.5;
    var c = Math.cos(ry), s = Math.sin(ry);
    function P(lx, ly, lz) { return [x + lx * c + lz * s, ly, z - lx * s + lz * c]; }
    var a = P(0, 3.0, 1.6), b = P(0, 2.5, -0.3);
    batch.box(w, 0.14, 2.2, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 0xb29a63, ry, -0.22);
    for (var e = -1; e <= 1; e += 2) {
      var p = P(e * w * 0.45, 1.5, 2.4);
      batch.box(0.14, 2.9, 0.14, p[0], p[1], p[2], 0x6b5034);
    }
    H.counts.stalls++;
  };

  H.archway = function (batch, x, z, ry, w, hgt) {
    var c = Math.cos(ry), s = Math.sin(ry), i;
    function P(lx, ly, lz) { return [x + lx * c + lz * s, ly, z - lx * s + lz * c]; }
    for (i = -1; i <= 1; i += 2) {
      var p = P(i * w / 2, hgt / 2, 0);
      batch.box(0.6, hgt, 0.6, p[0], p[1], p[2], 0x8d5637);
    }
    var top = P(0, hgt, 0);
    batch.box(w + 2, 0.5, 0.7, top[0], top[1], top[2], 0x8d5637, ry);
    roof(batch, x, hgt + 0.3, z, w + 1, 1.2, 1.0, ry, 0x4a4741, 0x333029, true);
  };
})();
