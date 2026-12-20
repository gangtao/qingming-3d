/* Qwen4-Max · nature: willows, bare trees, distant tree lines, fields, fences. */
(function () {
  'use strict';
  var W = window.W;
  var LEAF = [0x7f8a4e, 0x8b9656, 0x737f48, 0x98a263];

  W.willow = function (batch, x, z, scale, seed) {
    var r = W.rng(seed || 11), s = scale || 1;
    var lean = (r() - 0.5) * 0.5;
    /* two-segment leaning trunk */
    batch.cylinder(0.34 * s, 2.2 * s, x, 1.1 * s, z, 0x6b5a40, 6, 0, lean);
    var tx = x + Math.sin(lean) * 2.0 * s, tz = z;
    batch.cylinder(0.24 * s, 1.8 * s, tx, 3.0 * s, tz, 0x6b5a40, 6, 0, lean * 1.4);
    var cx = tx + Math.sin(lean * 1.4) * 1.6 * s, cy = 4.0 * s;
    var nb = 6 + (r() * 3 | 0);
    for (var i = 0; i < nb; i++) {
      var a = i / nb * Math.PI * 2 + r() * 0.5;
      var bl = (1.6 + r() * 1.4) * s;
      var bx = cx + Math.cos(a) * bl, bz = tz + Math.sin(a) * bl;
      var by = cy + (r() - 0.3) * 0.8 * s;
      batch.box(0.1 * s, 0.1 * s, bl, (cx + bx) / 2, (cy + by) / 2, (tz + bz) / 2, 0x6b5a40, Math.atan2(bz - tz, bx - cx));
      /* drooping strands */
      var ns = 3 + (r() * 3 | 0);
      for (var k = 0; k < ns; k++) {
        var sx = bx + (r() - 0.5) * 0.8 * s, sz = bz + (r() - 0.5) * 0.8 * s;
        var dl = (1.6 + r() * 1.8) * s;
        batch.box(0.06 * s, dl, 0.06 * s, sx, by - dl / 2, sz, W.pick(r, LEAF));
      }
    }
    W.counts.trees += 1;
  };

  W.bareTree = function (batch, x, z, scale, seed) {
    var r = W.rng(seed || 17), s = scale || 1;
    batch.cylinder(0.26 * s, 2.6 * s, x, 1.3 * s, z, 0x5f4e38, 6);
    var nb = 4 + (r() * 2 | 0);
    for (var i = 0; i < nb; i++) {
      var a = i / nb * Math.PI * 2 + r();
      var bl = (1.4 + r() * 1.2) * s, by = 2.6 * s + (r() - 0.2) * 0.6 * s;
      var bx = x + Math.cos(a) * bl, bz = z + Math.sin(a) * bl;
      batch.box(0.1 * s, 0.1 * s, bl, (x + bx) / 2, (2.6 * s + by) / 2, (z + bz) / 2, 0x5f4e38, Math.atan2(bz - z, bx - x));
      for (var k = 0; k < 3; k++) {
        var a2 = a + (r() - 0.5) * 1.2, tl = (0.7 + r() * 0.7) * s;
        var tx = bx + Math.cos(a2) * tl, tz = bz + Math.sin(a2) * tl;
        batch.box(0.06 * s, 0.06 * s, tl, (bx + tx) / 2, by + 0.3 * s, (bz + tz) / 2, 0x5f4e38, Math.atan2(tz - bz, tx - bx));
      }
    }
    W.counts.trees += 1;
  };

  W.farTree = function (batch, x, z, scale, seed) {
    var r = W.rng(seed || 23), s = scale || 1;
    batch.cylinder(0.18 * s, 1.8 * s, x, 0.9 * s, z, 0x5f4e38, 5);
    var col = W.pick(r, [0x64694a, 0x6e7050, 0x5c6244]);
    for (var i = 0; i < 4; i++) {
      var ox = (r() - 0.5) * 1.4 * s, oz = (r() - 0.5) * 1.4 * s, oy = 2.0 * s + r() * 0.8 * s;
      batch.blob((1.4 + r()) * s, (1.0 + r() * 0.6) * s, (1.4 + r()) * s, x + ox, oy, z + oz, col);
    }
    W.counts.trees += 1;
  };

  W.field = function (batch, x, z, w, d, seed) {
    var r = W.rng(seed || 31);
    batch.box(w, 0.12, d, x, 0.06, z, W.pick(r, [0x9c8a5e, 0x8f9159, 0xa5926a]));
    for (var i = 0; i < 5; i++) {
      var fz = z - d / 2 + (i + 0.5) * d / 5;
      batch.box(w * 0.9, 0.1, 0.3, x, 0.14, fz, 0x7d7a4e);
    }
  };

  W.fence = function (batch, x, z, len, ry) {
    var c = Math.cos(ry), sn = Math.sin(ry), n = Math.round(len / 1.6);
    for (var i = 0; i <= n; i++) {
      var t = i / n * len - len / 2;
      batch.box(0.12, 1.0, 0.12, x + t * c, 0.5, z - t * sn, 0x7a5c3c);
    }
    batch.box(len, 0.1, 0.1, x, 0.8, z, 0x7a5c3c, ry);
    batch.box(len, 0.1, 0.1, x, 0.45, z, 0x7a5c3c, ry);
  };
})();