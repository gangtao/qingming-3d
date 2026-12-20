/* 01-world.js — 世界坐标、汴河、地形、道路、虹桥、城墙 */
(function () {
  'use strict';
  var Q = window.Q;
  Q.L = 1200;

  /* 汴河中心线 z(x) 与河宽 w(x)（x 从卷首 0 到卷尾 1200；z 负值为远岸，正值为近岸） */
  Q.riverZ = Q.curve1D([
    [120, 4], [160, 0], [200, -6], [280, -20], [380, -26], [480, -24], [560, -16],
    [610, -9], [660, -1], [720, 10], [780, 14], [830, -2], [880, -48], [940, -115], [1040, -190], [1120, -250]
  ]);
  Q.riverW = Q.curve1D([
    [120, 0.5], [160, 3], [200, 12], [280, 34], [380, 42], [480, 44], [560, 42],
    [610, 40], [660, 40], [720, 42], [780, 42], [830, 44], [880, 46], [940, 50], [1040, 54], [1120, 58]
  ]);
  Q.RIVER = { x0: 150, x1: 1115, y: 0.09 };

  /* 虹桥：斜跨汴河的木拱桥。A 近岸桥脚，B 远岸桥脚 */
  Q.BRIDGE = { ax: 590, az: 15, bx: 630, bz: -33, halfW: 4.6, arch: 7.3 };
  Q.bridgeAt = function (x, z, out) {
    var B = Q.BRIDGE, dx = B.bx - B.ax, dz = B.bz - B.az, l2 = dx * dx + dz * dz;
    var t = ((x - B.ax) * dx + (z - B.az) * dz) / l2;
    var lat = ((x - B.ax) * (-dz) + (z - B.az) * dx) / Math.sqrt(l2);
    out = out || {};
    out.t = t; out.lat = lat;
    out.y = (t > 0 && t < 1) ? B.arch * Math.pow(Math.sin(Math.PI * t), 0.82) : 0;
    return out;
  };
  /* 桥面某点的世界坐标：t 沿桥长，lat 横向（正为面向远岸时的左侧） */
  Q.bridgePoint = function (t, lat, out) {
    var B = Q.BRIDGE, dx = B.bx - B.ax, dz = B.bz - B.az, l = Math.sqrt(dx * dx + dz * dz);
    out = out || {};
    out.x = B.ax + dx * t + (-dz / l) * lat;
    out.z = B.az + dz * t + (dx / l) * lat;
    out.y = B.arch * Math.pow(Math.sin(Math.PI * Q.clamp(t, 0, 1)), 0.82);
    out.tx = dx / l; out.tz = dz / l;
    return out;
  };
  Q.groundY = function (x, z) {
    if (x > 570 && x < 652 && z > -44 && z < 24) {
      var b = Q.bridgeAt(x, z);
      if (b.t > -0.02 && b.t < 1.02 && Math.abs(b.lat) < Q.BRIDGE.halfW + 0.6) return b.y + 0.12;
    }
    if (Math.abs(x - 125) < 2.6 && Math.abs(z - 10) < 3.6) return 0.36;
    return 0;
  };

  /* 道路条带（顶点色，并入静态合并网格） */
  Q.ribbon = function (sb, pts, width, y, color, edge) {
    var samples = [], i, k;
    for (i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1], seg = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(seg / 4));
      for (k = 0; k < n; k++) samples.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    }
    samples.push(pts[pts.length - 1]);
    function strip(w, yy, col, off) {
      for (var j = 0; j < samples.length - 1; j++) {
        var p = samples[j], q = samples[j + 1];
        var tx = q[0] - p[0], tz = q[1] - p[1], l = Math.hypot(tx, tz) || 1;
        var nx = -tz / l, nz = tx / l, hw = w / 2 + (off || 0);
        var ax = p[0] - nx * hw, az = p[1] - nz * hw, bx = p[0] + nx * hw, bz = p[1] + nz * hw;
        var cx = q[0] - nx * hw, cz = q[1] - nz * hw, dx = q[0] + nx * hw, dz = q[1] + nz * hw;
        sb.pos.push(ax, yy, az, bx, yy, bz, cx, yy, cz, bx, yy, bz, dx, yy, dz, cx, yy, cz);
        var c = new THREE.Color(col);
        for (var v = 0; v < 6; v++) { sb.nor.push(0, 1, 0); sb.col.push(c.r, c.g, c.b); }
      }
    }
    if (edge) { strip(width + 1.6, y - 0.005, edge, 0); }
    strip(width, y, color, 0);
  };

  /* 河水条带（带 UV，单独网格） */
  Q.buildRiver = function (scene, waterTex) {
    var pos = [], uv = [], idx = [], i;
    var x0 = Q.RIVER.x0, x1 = Q.RIVER.x1, step = 5, cols = Math.floor((x1 - x0) / step) + 1;
    for (i = 0; i < cols; i++) {
      var x = x0 + i * step, z = Q.riverZ(x), hw = Math.max(0.6, Q.riverW(x) / 2);
      pos.push(x, Q.RIVER.y, z - hw, x, Q.RIVER.y, z + hw);
      uv.push(x / 22, 0, x / 22, Math.max(0.4, hw / 9));
      if (i > 0) {
        var a = (i - 1) * 2, b = a + 1, c = a + 2, d = a + 3;
        idx.push(a, b, c, b, d, c);
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    var mat = new THREE.MeshLambertMaterial({ map: waterTex, color: 0xffffff, side: THREE.DoubleSide });
    var m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };

  /* 河岸、浅滩与河堤 */
  Q.buildBanks = function (sb) {
    var x0 = Q.RIVER.x0 - 10, x1 = Q.RIVER.x1, step = 5;
    for (var x = x0; x < x1; x += step) {
      var xa = x, xb = x + step;
      var za = Q.riverZ(xa), zb = Q.riverZ(xb), wa = Math.max(1, Q.riverW(xa) / 2), wb = Math.max(1, Q.riverW(xb) / 2);
      for (var s = -1; s <= 1; s += 2) {
        // s=-1 远岸，s=+1 近岸
        var e0 = za + s * wa, e1 = zb + s * wb;
        Q.quad(sb, xa, e0, xa, e0 + s * 3.6, xb, e1 + s * 3.6, xb, e1, 0.035, 0x9d8357);
        Q.quad(sb, xa, e0, xa, e0 + s * 0.9, xb, e1 + s * 0.9, xb, e1, 0.045, 0x6e5a3d);
      }
    }
  };
  Q.quad = function (sb, ax, az, bx, bz, cx, cz, dx, dz, y, color) {
    // a,b,c,d 顺序绕行（在 xz 平面），y 为高度
    sb.pos.push(ax, y, az, bx, y, bz, cx, y, cz, ax, y, az, cx, y, cz, dx, y, dz);
    var c = new THREE.Color(color);
    for (var v = 0; v < 6; v++) { sb.nor.push(0, 1, 0); sb.col.push(c.r, c.g, c.b); }
  };

  /* 虹桥本体（并入静态网格） */
  Q.buildBridge = function (sb) {
    var B = Q.BRIDGE, N = 28, i;
    var wood = 0xa47d52, woodD = 0x7a5836, rail = 0x8a4a30, deckC = 0xb08a5c;
    var p0 = {}, p1 = {};
    for (i = 0; i < N; i++) {
      var t0 = i / N, t1 = (i + 1) / N, tm = (t0 + t1) / 2;
      Q.bridgePoint(t0, 0, p0); Q.bridgePoint(t1, 0, p1);
      var len = Math.hypot(p1.x - p0.x, p1.z - p0.z, p1.y - p0.y) + 0.12;
      var slope = Math.atan2(p1.y - p0.y, Math.hypot(p1.x - p0.x, p1.z - p0.z));
      var yaw = Math.atan2(p1.x - p0.x, p1.z - p0.z);
      var mx = (p0.x + p1.x) / 2, my = (p0.y + p1.y) / 2, mz = (p0.z + p1.z) / 2;
      // 桥面板：沿桥向长 len，横向宽 2*halfW
      sb.add(Q.UNIT_BOX, Q.mat(mx, my - 0.02, mz, -slope, yaw, 0, 2 * B.halfW, 0.26, len), i % 2 ? deckC : 0xac8659);
      // 桥面下两道拱骨
      for (var s = -1; s <= 1; s += 2) {
        var q0 = Q.bridgePoint(t0, s * (B.halfW - 0.6)), q1 = Q.bridgePoint(t1, s * (B.halfW - 0.6));
        var qm = { x: (q0.x + q1.x) / 2, y: (q0.y + q1.y) / 2, z: (q0.z + q1.z) / 2 };
        var qyaw = Math.atan2(q1.x - q0.x, q1.z - q0.z);
        var qs = Math.atan2(q1.y - q0.y, Math.hypot(q1.x - q0.x, q1.z - q0.z));
        var ql = Math.hypot(q1.x - q0.x, q1.z - q0.z, q1.y - q0.y) + 0.2;
        sb.add(Q.UNIT_BOX, Q.mat(qm.x, qm.y - 0.95, qm.z, -qs, qyaw, 0, 0.42, 0.5, ql), woodD);
        sb.add(Q.UNIT_BOX, Q.mat(qm.x, qm.y - 1.85, qm.z, -qs, qyaw, 0, 0.34, 0.4, ql), wood);
      }
    }
    // 栏杆立柱与扶手
    for (var k = 0; k <= 34; k++) {
      var t = k / 34;
      for (var side = -1; side <= 1; side += 2) {
        var a = Q.bridgePoint(t, side * (B.halfW - 0.18)), b = Q.bridgePoint(Math.min(1, t + 1 / 34), side * (B.halfW - 0.18));
        sb.add(Q.UNIT_BOX, Q.mat(a.x, a.y + 0.62, a.z, 0, Math.atan2(a.tx, a.tz), 0, 0.17, 1.25, 0.17), rail);
        var seg = Math.hypot(b.x - a.x, b.z - a.z, b.y - a.y) + 0.05;
        var ry = Math.atan2(b.x - a.x, b.z - a.z), rs = Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z));
        sb.add(Q.UNIT_BOX, Q.mat((a.x + b.x) / 2, (a.y + b.y) / 2 + 1.18, (a.z + b.z) / 2, -rs, ry, 0, 0.15, 0.13, seg), rail);
        sb.add(Q.UNIT_BOX, Q.mat((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.62, (a.z + b.z) / 2, -rs, ry, 0, 0.09, 0.09, seg), 0x7a4028);
      }
    }
    // 桥台（石砌）
    var a0 = Q.bridgePoint(0, 0), b0 = Q.bridgePoint(1, 0);
    sb.add(Q.UNIT_BOX, Q.mat(a0.x - 1.5, 0.4, a0.z + 1.5, 0, 0, 0, 12, 1.0, 5.5), 0x9c8d75);
    sb.add(Q.UNIT_BOX, Q.mat(b0.x + 1.5, 0.4, b0.z - 1.5, 0, 0, 0, 12, 1.0, 5.5), 0x9c8d75);
    // 桥头四根表木（华表）
    var hx = [[585, 20], [637, -38], [585, -40], [637, 22]];
    for (i = 0; i < hx.length; i++) {
      sb.add(Q.cyl(0.14, 0.18, 8.5, 6), Q.mat(hx[i][0], 4.25, hx[i][1]), 0x6b4a33);
      sb.add(Q.UNIT_BOX, Q.mat(hx[i][0], 8.1, hx[i][1], 0, 0.5, 0, 2.2, 0.16, 0.16), 0x6b4a33);
      sb.add(Q.UNIT_BOX, Q.mat(hx[i][0], 8.0, hx[i][1], 0, -0.5, 0, 2.2, 0.16, 0.16), 0x6b4a33);
    }
  };

  /* 卷首小溪与小板桥 */
  Q.buildCreek = function (scene, sb, waterTex) {
    var pos = [], uv = [], idx = [], i, n = 30;
    for (i = 0; i <= n; i++) {
      var z = -75 + i * 5, x = 125 + 2.2 * Math.sin(z * 0.07), hw = 1.35 + 0.3 * Math.sin(z * 0.11 + 1);
      pos.push(x - hw, 0.07, z, x + hw, 0.07, z);
      uv.push(z / 14, 0, z / 14, 0.4);
      if (i > 0) { var a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    var m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: waterTex, side: THREE.DoubleSide }));
    scene.add(m);
    // 小木板桥
    sb.add(Q.UNIT_BOX, Q.mat(125, 0.28, 10, 0, 0, 0, 5.2, 0.22, 6.4), 0x9b7a52);
    for (var s = -1; s <= 1; s += 2) {
      sb.add(Q.UNIT_BOX, Q.mat(125 + s * 2.4, 0.72, 10, 0, 0, 0, 0.14, 0.14, 6.4), 0x7a5836);
      sb.add(Q.UNIT_BOX, Q.mat(125 + s * 2.4, 0.3, 6.9, 0, 0, 0, 0.2, 0.9, 0.2), 0x7a5836);
      sb.add(Q.UNIT_BOX, Q.mat(125 + s * 2.4, 0.3, 13.1, 0, 0, 0, 0.2, 0.9, 0.2), 0x7a5836);
    }
  };

  /* 城墙（含垛口与门洞），城楼在 buildings.js 里搭 */
  Q.buildWall = function (sb) {
    var wx = 886, th = 10, h = 9, z0 = -26, z1 = 102, gz0 = 2, gz1 = 14, gh = 6.4;
    var brick = 0x9a8f7c, brickD = 0x7f7563, cap = 0x6f6656;
    // 门洞两侧墙体
    sb.add(Q.UNIT_BOX, Q.mat(wx, h / 2, (z0 + gz0) / 2, 0, 0, 0, th, h, gz0 - z0), brick);
    sb.add(Q.UNIT_BOX, Q.mat(wx, h / 2, (gz1 + z1) / 2, 0, 0, 0, th, h, z1 - gz1), brick);
    // 门洞上方墙
    sb.add(Q.UNIT_BOX, Q.mat(wx, gh + (h - gh) / 2, (gz0 + gz1) / 2, 0, 0, 0, th, h - gh, gz1 - gz0), brick);
    // 墙基
    sb.add(Q.UNIT_BOX, Q.mat(wx, 0.6, (z0 + z1) / 2, 0, 0, 0, th + 1.4, 1.2, z1 - z0 + 1.4), brickD);
    // 墙面横向砖缝
    for (var y = 1.6; y < h; y += 1.1) {
      sb.add(Q.UNIT_BOX, Q.mat(wx, y, (z0 + z1) / 2, 0, 0, 0, th + 0.08, 0.07, z1 - z0), 0x857b69);
    }
    // 垛口：墙顶两侧
    for (var z = z0 + 1; z < z1; z += 2.4) {
      if (z > gz0 - 2 && z < gz1 + 2) continue;
      sb.add(Q.UNIT_BOX, Q.mat(wx - th / 2 + 0.5, h + 0.6, z, 0, 0, 0, 1.0, 1.2, 1.4), brick);
      sb.add(Q.UNIT_BOX, Q.mat(wx + th / 2 - 0.5, h + 0.6, z, 0, 0, 0, 1.0, 1.2, 1.4), brick);
    }
    sb.add(Q.UNIT_BOX, Q.mat(wx, h + 0.12, (z0 + z1) / 2, 0, 0, 0, th, 0.24, z1 - z0), cap);
    // 门洞门框（条石）与门额
    var frame = 0x8a8172;
    sb.add(Q.UNIT_BOX, Q.mat(wx + th / 2 + 0.25, gh / 2, gz0 - 0.4, 0, 0, 0, 0.7, gh, 0.8), frame);
    sb.add(Q.UNIT_BOX, Q.mat(wx + th / 2 + 0.25, gh / 2, gz1 + 0.4, 0, 0, 0, 0.7, gh, 0.8), frame);
    sb.add(Q.UNIT_BOX, Q.mat(wx + th / 2 + 0.25, gh + 0.3, (gz0 + gz1) / 2, 0, 0, 0, 0.7, 0.9, gz1 - gz0 + 1.6), frame);
    sb.add(Q.UNIT_BOX, Q.mat(wx - th / 2 - 0.25, gh / 2, gz0 - 0.4, 0, 0, 0, 0.7, gh, 0.8), frame);
    sb.add(Q.UNIT_BOX, Q.mat(wx - th / 2 - 0.25, gh / 2, gz1 + 0.4, 0, 0, 0, 0.7, gh, 0.8), frame);
    sb.add(Q.UNIT_BOX, Q.mat(wx - th / 2 - 0.25, gh + 0.3, (gz0 + gz1) / 2, 0, 0, 0, 0.7, 0.9, gz1 - gz0 + 1.6), frame);
    // 门扇（向内敞开）
    sb.add(Q.UNIT_BOX, Q.mat(wx - 2.5, gh / 2 - 0.1, gz0 + 0.5, 0, 0.5, 0, 0.26, gh - 0.3, 3.2), 0x6e3a28);
    sb.add(Q.UNIT_BOX, Q.mat(wx + 2.5, gh / 2 - 0.1, gz0 + 0.5, 0, -0.5, 0, 0.26, gh - 0.3, 3.2), 0x6e3a28);
    // 门洞顶部木过梁
    sb.add(Q.UNIT_BOX, Q.mat(wx, gh - 0.2, (gz0 + gz1) / 2, 0, 0, 0, th - 0.6, 0.4, gz1 - gz0), 0x5f4a35);
  };
})();
