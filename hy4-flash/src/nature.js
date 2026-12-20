/* nature.js — early-spring willows, bare trees and distant tree lines */
(function () {
  'use strict';
  var H = window.H;

  H.willow = function (batch, x, z, scale) {
    scale = scale || 1;
    var r = H.rng(Math.floor(x * 71 + z * 13) + 900);
    var lean = (r() - 0.5) * 1.2, h = (5.2 + r() * 2.4) * scale;
    batch.cyl(0.55 * scale, h * 0.62, x + lean * 0.6, h * 0.31, z, 0x6a5136);
    var tx = x + lean * 1.3, tz = z + (r() - 0.5) * 1.0;
    batch.cyl(0.4 * scale, h * 0.5, (x + lean * 0.6 + tx) / 2, h * 0.76, (z + tz) / 2, 0x70573b);
    var arms = 8, i;
    for (i = 0; i < arms; i++) {
      var a = i / arms * Math.PI * 2 + r() * 0.3;
      var len = (2.6 + r() * 2.4) * scale;
      var ex = tx + Math.cos(a) * len, ez = tz + Math.sin(a) * len;
      var ey = h + 0.4 - r() * 0.8;
      batch.box(len, 0.16 * scale, 0.16 * scale, (tx + ex) / 2, (h * 0.96 + ey) / 2, (tz + ez) / 2,
        0x77603d, -a);
      /* drooping strands */
      var strands = 3 + Math.floor(r() * 3);
      for (var k = 0; k < strands; k++) {
        var t = 0.35 + 0.65 * k / strands;
        var sx = tx + (ex - tx) * t, sz = tz + (ez - tz) * t;
        var drop = (1.6 + r() * 2.0) * scale;
        var col = [0x7d8a4e, 0x8b9656, 0x748049, 0x99a464][Math.floor(r() * 4)];
        batch.box(0.1, drop, 0.1, sx, ey - drop / 2, sz, col, 0, (r() - 0.5) * 0.25);
      }
    }
    H.counts.trees++;
  };

  H.bareTree = function (batch, x, z, scale) {
    scale = scale || 1;
    var r = H.rng(Math.floor(x * 37 + z * 29) + 330);
    var h = (6 + r() * 4) * scale;
    batch.cyl(0.42 * scale, h, x, h / 2, z, 0x5f4b33);
    var branches = 4 + Math.floor(r() * 2), i;
    for (i = 0; i < branches; i++) {
      var a = i / branches * Math.PI * 2 + r() * 0.4;
      var len = (2.2 + r() * 2.6) * scale;
      var ex = x + Math.cos(a) * len, ez = z + Math.sin(a) * len;
      var ey = h * (0.65 + r() * 0.3);
      batch.box(len, 0.2 * scale, 0.2 * scale, (x + ex) / 2, (h * 0.7 + ey) / 2, (z + ez) / 2, 0x62503a, -a);
      for (var k = 0; k < 4; k++) {
        var t = 0.4 + 0.6 * k / 4;
        var sx = x + (ex - x) * t, sz = z + (ez - z) * t;
        var a2 = a + (r() - 0.5) * 1.4, l2 = (0.8 + r()) * scale;
        batch.box(l2, 0.11 * scale, 0.11 * scale, sx + Math.cos(a2) * l2 / 2, ey + 0.4 + r() * 0.4,
          sz + Math.sin(a2) * l2 / 2, 0x6b5940, -a2);
      }
    }
    H.counts.trees++;
  };

  H.farTree = function (batch, x, z, scale) {
    scale = scale || 1;
    var r = H.rng(Math.floor(x * 17 + z) + 61);
    var h = (4 + r() * 3) * scale;
    batch.cyl(0.3 * scale, h, x, h / 2, z, 0x5b5541);
    var c1 = r() > 0.5 ? 0x666b4c : 0x707052;
    batch.blob(x, h + 0.5 * scale, z, 2.3 * scale, 1.5 * scale, 2.0 * scale, c1);
    batch.blob(x - 1.4 * scale, h + 0.1 * scale, z + 0.5 * scale, 1.7 * scale, 1.2 * scale, 1.5 * scale, 0x5f6549);
    batch.blob(x + 1.5 * scale, h + 0.2 * scale, z - 0.4 * scale, 1.8 * scale, 1.3 * scale, 1.6 * scale, 0x747452);
    H.counts.trees++;
  };
})();
