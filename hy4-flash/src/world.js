/* world.js — ground, Bian River, rainbow bridge, city wall, creek and roads */
(function () {
  'use strict';
  var H = window.H;

  H.riverZ = H.curve([[0, -74], [120, -63], [260, -43], [400, -18], [520, 0], [640, 19], [780, 38], [920, 53], [1100, 73]]);
  H.riverW = H.curve([[0, 30], [250, 34], [520, 40], [790, 44], [1100, 46]]);
  H.RIVER = { x0: 35, x1: 1090, y: 0.12 };
  H.nearBank = function (x) { return H.riverZ(x) + H.riverW(x) / 2; };
  H.farBank = function (x) { return H.riverZ(x) - H.riverW(x) / 2; };

  /* Rainbow bridge: near-bank A -> far-bank B, arched deck */
  H.BRIDGE = { ax: 492, az: 31, bx: 550, bz: -31, rise: 7.1 };
  var BA = H.BRIDGE;
  var bdx = BA.bx - BA.ax, bdz = BA.bz - BA.az;
  var blen = Math.sqrt(bdx * bdx + bdz * bdz), bhx = bdx / blen, bhz = bdz / blen;
  H.bridgePoint = function (t, lat) {
    return {
      x: BA.ax + bdx * t - bhz * (lat || 0),
      z: BA.az + bdz * t + bhx * (lat || 0),
      y: 0.9 + BA.rise * Math.sin(Math.PI * t)
    };
  };
  H.bridgeTrace = function (x, z) {
    var px = x - BA.ax, pz = z - BA.az;
    var t = (px * bdx + pz * bdz) / (blen * blen);
    var lat = -px * bhz + pz * bhx;
    return { t: t, lat: lat };
  };
  H.groundY = function (x, z) {
    var b = H.bridgeTrace(x, z);
    if (b.t >= 0 && b.t <= 1 && Math.abs(b.lat) < 3.9) {
      return 0.9 + BA.rise * Math.sin(Math.PI * b.t);
    }
    if (Math.abs(x - 980) < 3.4 && z > H.riverZ(980) + 24 && z < 96) return 0.7;
    return 0;
  };

  function ribbon(sb, fn, from, to, width, y, color, step) {
    step = step || 6;
    for (var x = from; x < to; x += step) {
      var x2 = Math.min(x + step, to), z1 = fn(x), z2 = fn(x2);
      sb.box(x2 - x, 0.07, Math.sqrt((x2 - x) * (x2 - x) + (z2 - z1) * (z2 - z1)) + width,
        (x + x2) / 2, y, (z1 + z2) / 2, color, Math.atan2(z2 - z1, x2 - x));
    }
  }

  H.buildGround = function (texture) {
    var mat = new THREE.MeshLambertMaterial({ map: texture, color: 0xffffff });
    var g = new THREE.PlaneGeometry(2600, 1000);
    var ground = new THREE.Mesh(g, mat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(550, -0.08, 10);
    texture.repeat.set(84, 30);
    return ground;
  };

  H.buildWater = function (tex) {
    var pos = [], uv = [], idx = [], x, step = 5, n = 0;
    for (x = H.RIVER.x0; x < H.RIVER.x1; x += step) {
      var xe = Math.min(x + step, H.RIVER.x1);
      var z1 = H.riverZ(x), z2 = H.riverZ(xe);
      var w1 = H.riverW(x) / 2, w2 = H.riverW(xe) / 2;
      pos.push(x, H.RIVER.y, z1 - w1, x, H.RIVER.y, z1 + w1,
        xe, H.RIVER.y, z2 - w2, xe, H.RIVER.y, z2 + w2);
      uv.push(0, n / 12, 1, n / 12, 0, (n + 1) / 12, 1, (n + 1) / 12);
      if (n > 0) {
        var a = (n - 1) * 4;
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
      n++;
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    var m = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide, color: 0xdde4d8 });
    var mesh = new THREE.Mesh(g, m);
    mesh.receiveShadow = true;
    return mesh;
  };

  H.buildRiver = function (sb) {
    var x, step = 5;
    for (x = H.RIVER.x0; x < H.RIVER.x1; x += step) {
      var xb = Math.min(x + step, H.RIVER.x1);
      var za = H.nearBank(x), zb = H.nearBank(xb);
      var la = Math.sqrt((xb - x) * (xb - x) + (zb - za) * (zb - za));
      var ang = Math.atan2(zb - za, xb - x);
      sb.box(la, 0.09, 3.6, (x + xb) / 2, 0.04, (za + zb) / 2 + 1.6, 0xa48a5b, ang);
      sb.box(la, 0.06, 7.0, (x + xb) / 2, 0.02, (za + zb) / 2 + 5.8, 0x947a51, ang);
      var fa = H.farBank(x), fb = H.farBank(xb);
      var lf = Math.sqrt((xb - x) * (xb - x) + (fb - fa) * (fb - fa));
      var af = Math.atan2(fb - fa, xb - x);
      sb.box(lf, 0.09, 3.2, (x + xb) / 2, 0.04, (fa + fb) / 2 - 1.5, 0x9c8359, af);
      sb.box(lf, 0.06, 6.0, (x + xb) / 2, 0.02, (fa + fb) / 2 - 5.6, 0x876f4a, af);
    }
  };

  H.buildBridge = function (sb) {
    var i, p, q, seg = 26;
    for (i = 0; i < seg; i++) {
      p = H.bridgePoint(i / seg, 0); q = H.bridgePoint((i + 1) / seg, 0);
      var len = Math.hypot(q.x - p.x, q.z - p.z);
      var ang = Math.atan2(q.z - p.z, q.x - p.x);
      sb.box(len + 0.2, 0.35, 7.8, (p.x + q.x) / 2, (p.y + q.y) / 2 - 0.22, (p.z + q.z) / 2, 0x8d6b43, ang);
      /* under-arch rib */
      var ay = 0.6 + 6.2 * Math.sin(Math.PI * (i + 0.5) / seg);
      sb.box(len + 0.2, 0.28, 0.4, (p.x + q.x) / 2, ay - 1.0, (p.z + q.z) / 2, 0x59402b, ang);
      /* railings */
      for (var s = -1; s <= 1; s += 2) {
        var lat = s * 3.7;
        var pp = H.bridgePoint(i / seg, lat), qq = H.bridgePoint((i + 1) / seg, lat);
        sb.box(0.22, 1.05, 0.22, pp.x, pp.y + 0.6, pp.z, 0x6d4c31);
        sb.box(Math.hypot(qq.x - pp.x, qq.z - pp.z) + 0.1, 0.12, 0.16,
          (pp.x + qq.x) / 2, (pp.y + qq.y) / 2 + 1.08, (pp.z + qq.z) / 2, 0x8d6b43, ang);
      }
    }
    /* abutments and four 表木 */
    for (s = -1; s <= 1; s += 2) {
      var e = H.bridgePoint(s < 0 ? 0 : 1, 0);
      sb.box(8, 2.4, 11, e.x, 0.9, e.z, 0x8a7350, Math.atan2(bdz, bdx));
      for (var k = -1; k <= 1; k += 2) {
        sb.cyl(0.28, 5.4, e.x + k * 2.2, 4.4, e.z + k * 1.6, 0x6b4a30);
        sb.box(1.1, 0.25, 1.1, e.x + k * 2.2, 7.1, e.z + k * 1.6, 0x9a7950);
      }
    }
  };

  H.buildWall = function (sb) {
    var z, x = 62, h = 9.4;
    var gateZ0 = -18, gateZ1 = -2;
    for (z = -46; z < 78; z += 2.4) {
      if (z > gateZ0 && z < gateZ1) {
        sb.box(7, h - 6.4, 2.5, x, 6.4 + (h - 6.4) / 2, z, 0xa28d70);
      } else {
        sb.box(7, h, 2.5, x, h / 2, z, 0xa28d70);
        sb.box(7.4, 0.75, 2.9, x, h + 0.3, z, 0x8d785e);
      }
    }
    /* gate frame and doors */
    sb.box(8.6, 1.2, 20, x, 6.6, (gateZ0 + gateZ1) / 2, 0x7d6349);
    for (var s = -1; s <= 1; s += 2) {
      sb.box(1.0, 6.6, 1.2, x + 3.5, 3.3, s < 0 ? gateZ0 : gateZ1, 0x765e44);
      sb.box(0.35, 5.6, 7.2, x + 3.9, 2.9, (gateZ0 + gateZ1) / 2 + s * 3.8, 0x4b3827);
    }
    /* gate tower */
    var tz = (gateZ0 + gateZ1) / 2;
    sb.box(10.5, 0.5, 21, x, 9.9, tz, 0x8b6f50);
    sb.box(9.2, 3.1, 17, x, 11.7, tz, 0xc0a87f);
    for (var k = -3; k <= 3; k++) {
      sb.box(0.35, 3.2, 0.35, x + 3.9, 11.7, tz + k * 2.3, 0x7d3124);
      sb.box(0.1, 1.5, 1.5, x + 4.65, 12.2, tz + k * 2.3, 0x332b25);
    }
    for (var r = -2; r <= 2; r++) {
      var yy = 13.3 + (2 - Math.abs(r)) * 0.55;
      sb.box(12.2 - Math.abs(r) * 1.4, 0.28, 20 - Math.abs(r) * 2.2, x, yy, tz, 0x45423c);
    }
    sb.box(13.2, 0.32, 21.5, x, 13.1, tz, 0x7d3124);
  };

  H.buildCreek = function (sb) {
    var z;
    for (z = H.riverZ(980) + 24; z < 100; z += 4) {
      sb.box(6.6, 0.05, 4.2, 980, 0.1, z + 2, 0x839486);
    }
    for (var i = 0; i < 14; i++) {
      var xx = 974 + i * 0.9;
      sb.box(1.0, 0.22, 26, xx, 0.72, H.riverZ(980) + 60, 0x9d7b4e);
    }
    sb.box(15, 0.16, 0.28, 980, 1.22, H.riverZ(980) + 47, 0x755436);
    sb.box(15, 0.16, 0.28, 980, 1.22, H.riverZ(980) + 73, 0x755436);
  };

  H.buildRoads = function (sb, path) {
    ribbon(sb, path, 20, 1090, 11, 0.06, 0xb39d72, 7);
    ribbon(sb, function (x) { return H.farBank(x) - 7; }, 110, 900, 8, 0.05, 0xa89266, 8);
    /* city cross street */
    sb.box(9, 0.06, 126, 30, 0.06, 8, 0xb49e72);
    /* bridge approaches */
    sb.box(30, 0.06, 9, 493, 0.06, 34, 0xb39d72, -0.45);
    sb.box(30, 0.06, 9, 551, 0.06, -34, 0xb39d72, -0.45);
  };
})();
