/* Qwen4-Max · world: river centreline, banks, diagonal arch bridge, city wall.
 * Faithful scroll reading order: city gate at LEFT (small x), countryside at RIGHT. */
(function () {
  'use strict';
  var W = window.W;
  W.L = 1100;

  W.riverZ = W.curve1D([[140, -34], [260, -12], [400, 8], [520, 14], [640, 4], [760, -24], [880, -66], [1000, -116], [1080, -150]]);
  W.riverW = W.curve1D([[140, 30], [300, 40], [520, 46], [700, 44], [880, 40], [1080, 34]]);
  W.RIVER = { x0: 140, x1: 1080, y: 0.09 };

  /* Diagonal rainbow bridge: near-bank end A, far-bank end B. */
  W.BRIDGE = { ax: 500, az: 27, bx: 546, bz: -23, arch: 7.4, halfW: 3.4 };
  W.bridgeAt = function (t) {
    var b = W.BRIDGE;
    return { x: W.lerp(b.ax, b.bx, t), z: W.lerp(b.az, b.bz, t), y: Math.sin(Math.PI * t) * b.arch };
  };
  W.bridgePoint = function (t, lat) {
    var b = W.BRIDGE, dx = b.bx - b.ax, dz = b.bz - b.az, l = Math.hypot(dx, dz);
    var hx = dx / l, hz = dz / l, p = W.bridgeAt(t);
    return { x: p.x + (-hz) * lat, z: p.z + hx * lat, y: p.y };
  };
  W.bridgeHeading = function () {
    var b = W.BRIDGE, dx = b.bx - b.ax, dz = b.bz - b.az, l = Math.hypot(dx, dz);
    return { hx: dx / l, hz: dz / l };
  };

  /* Small creek + plank bridge in the countryside. */
  W.CREEK = { x: 880, z0: 30, z1: 96, w: 7 };
  W.groundY = function (x, z) {
    var b = W.BRIDGE;
    var dx = b.bx - b.ax, dz = b.bz - b.az, l2 = dx * dx + dz * dz;
    var t = ((x - b.ax) * dx + (z - b.az) * dz) / l2;
    if (t > -0.02 && t < 1.02) {
      var px = b.ax + dx * t, pz = b.az + dz * t;
      if (Math.hypot(x - px, z - pz) < b.halfW + 0.6) return Math.sin(Math.PI * W.clamp(t, 0, 1)) * b.arch + 0.3;
    }
    var c = W.CREEK;
    if (Math.abs(x - c.x) < 4.5 && z > c.z0 && z < c.z1) return 0.7;
    return 0;
  };

  W.buildGround = function (sb, tex) {
    var geo = new THREE.PlaneGeometry(2600, 1000, 1, 1);
    geo.rotateX(-Math.PI / 2);
    var m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, color: 0xcbb28a }));
    m.position.set(550, -0.02, -20); m.receiveShadow = true;
    tex.repeat.set(70, 26);
    return m;
  };

  W.buildRiver = function (sb) {
    var x, step = 5;
    for (x = W.RIVER.x0; x < W.RIVER.x1; x += step) {
      var xe = Math.min(x + step, W.RIVER.x1);
      var z1 = W.riverZ(x), z2 = W.riverZ(xe), w1 = W.riverW(x), w2 = W.riverW(xe);
      var len = Math.hypot(xe - x, z2 - z1);
      sb.box(len + 0.6, 0.05, (w1 + w2) / 2, (x + xe) / 2, W.RIVER.y, (z1 + z2) / 2, 0x5f7a6c, Math.atan2(z2 - z1, xe - x));
    }
  };

  W.buildBanks = function (sb) {
    var x, step = 6;
    for (x = W.RIVER.x0; x < W.RIVER.x1; x += step) {
      var xe = Math.min(x + step, W.RIVER.x1);
      var z1 = W.riverZ(x), z2 = W.riverZ(xe), w1 = W.riverW(x) / 2, w2 = W.riverW(xe) / 2;
      var ang = Math.atan2(z2 - z1, xe - x), len = Math.hypot(xe - x, z2 - z1);
      var cx = (x + xe) / 2, cz = (z1 + z2) / 2, nx = -Math.sin(ang), nz = Math.cos(ang);
      for (var s = -1; s <= 1; s += 2) {
        var off = (w1 + w2) / 2;
        sb.box(len + 0.5, 0.5, 3.2, cx + nx * s * (off + 1.2), 0.18, cz + nz * s * (off + 1.2), 0x9d8357, ang);
        sb.box(len + 0.5, 0.34, 4.5, cx + nx * s * (off + 4.4), 0.1, cz + nz * s * (off + 4.4), 0x6e5a3d, ang);
      }
    }
  };

  W.buildBridge = function (sb) {
    var b = W.BRIDGE, N = 22, i;
    var hd = W.bridgeHeading();
    for (i = 0; i < N; i++) {
      var t0 = i / N, t1 = (i + 1) / N;
      var p0 = W.bridgeAt(t0), p1 = W.bridgeAt(t1);
      var mx = (p0.x + p1.x) / 2, mz = (p0.z + p1.z) / 2, my = (p0.y + p1.y) / 2;
      var seg = Math.hypot(p1.x - p0.x, p1.z - p0.z, p1.y - p0.y);
      var slope = Math.atan2(p1.y - p0.y, Math.hypot(p1.x - p0.x, p1.z - p0.z));
      var ry = Math.atan2(hd.hz, hd.hx);
      sb.box(seg + 0.1, 0.4, b.halfW * 2, mx, my + 0.1, mz, 0x8a6f4a, ry, 0, -slope);
      /* railings both sides */
      for (var s = -1; s <= 1; s += 2) {
        var rp = W.bridgePoint((t0 + t1) / 2, s * (b.halfW - 0.2));
        sb.box(seg + 0.1, 0.16, 0.16, rp.x, rp.y + 1.0, rp.z, 0x6b4f33, ry, 0, -slope);
        if (i % 2 === 0) {
          var pp = W.bridgePoint(t0, s * (b.halfW - 0.2));
          sb.box(0.16, 1.0, 0.16, pp.x, pp.y + 0.5, pp.z, 0x6b4f33);
        }
      }
    }
    /* arch ribs under deck */
    for (var k = -1; k <= 1; k++) {
      var lat = k * (b.halfW - 0.7);
      for (i = 0; i < N; i++) {
        var q0 = W.bridgePoint(i / N, lat), q1 = W.bridgePoint((i + 1) / N, lat);
        var ax = (q0.x + q1.x) / 2, az = (q0.z + q1.z) / 2;
        var ay = (q0.y + q1.y) / 2 - 0.55;
        var sl = Math.hypot(q1.x - q0.x, q1.z - q0.z, q1.y - q0.y);
        var an = Math.atan2(q1.y - q0.y, Math.hypot(q1.x - q0.x, q1.z - q0.z));
        sb.box(sl + 0.05, 0.5, 0.4, ax, ay, az, 0x7a5c3c, Math.atan2(hd.hz, hd.hx), 0, -an);
      }
    }
    /* abutments + 表木 finials */
    for (var e = 0; e < 2; e++) {
      var p = W.bridgeAt(e);
      sb.box(5, 1.6, b.halfW * 2 + 1.5, p.x, 0.5, p.z, 0x8d7350, Math.atan2(hd.hz, hd.hx));
      for (s = -1; s <= 1; s += 2) {
        var fp = W.bridgePoint(e, s * (b.halfW + 0.6));
        sb.cylinder(0.16, 3.2, fp.x, 1.8, fp.z, 0x5f4630, 6);
        sb.box(0.9, 0.2, 0.2, fp.x, 3.3, fp.z, 0x5f4630);
      }
    }
    W.counts.buildings += 1;
  };

  W.buildCreek = function (sb) {
    var c = W.CREEK, z;
    for (z = c.z0; z < c.z1; z += 5) {
      sb.box(c.w, 0.05, 5.4, c.x, 0.06, z + 2.5, 0x7c9284);
    }
    /* plank bridge */
    sb.box(9, 0.3, 3.2, c.x, 0.7, (c.z0 + c.z1) / 2, 0x8a6f4a);
    for (var s = -1; s <= 1; s += 2) sb.box(9, 0.14, 0.14, c.x, 1.4, (c.z0 + c.z1) / 2 + s * 1.4, 0x6b4f33);
  };

  W.buildWall = function (sb) {
    var x = 150, i;
    /* brick wall along z, gate gap z in [0,16] */
    for (var z = -70; z < 90; z += 4) {
      if (z > -2 && z < 18) continue;
      sb.box(5, 6.5, 4.2, x, 3.25, z + 2, 0x9a8a72);
      sb.box(5.4, 0.5, 4.4, x, 6.7, z + 2, 0x87775f);
      if ((z / 4) % 2 === 0) sb.box(5.2, 0.9, 1.2, x, 7.3, z + 2, 0x87775f);
    }
    /* gate frame */
    sb.box(6, 7.5, 2.4, x, 3.75, -1, 0x8d7c64);
    sb.box(6, 7.5, 2.4, x, 3.75, 17, 0x8d7c64);
    sb.box(6, 2.2, 20, x, 7.4, 8, 0x8d7c64);
    /* door leaves */
    sb.box(0.5, 5.4, 7.4, x - 1.6, 2.7, 4, 0x5f4630);
    sb.box(0.5, 5.4, 7.4, x - 1.6, 2.7, 12, 0x5f4630);
    W.counts.buildings += 1;
  };
})();