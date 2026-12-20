/* 02-buildings.js — 房屋、屋顶、彩楼欢门、摊铺、伞、城楼 */
(function () {
  'use strict';
  var Q = window.Q;

  Q.Kit = function (b, M) { this.b = b; this.M = M; };
  Q.Kit.prototype.box = function (w, h, d, x, y, z, color, ry, rx, rz) {
    this.b.add(Q.UNIT_BOX, this.M.clone().multiply(Q.mat(x, y, z, rx || 0, ry || 0, rz || 0, w, h, d)), color);
  };
  Q.Kit.prototype.geo = function (geo, x, y, z, color, rx, ry, rz, sx, sy, sz) {
    this.b.add(geo, this.M.clone().multiply(Q.mat(x, y, z, rx || 0, ry || 0, rz || 0, sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz)), color);
  };

  /* 悬山式屋顶：两坡、瓦垄、正脊、脊端起翘、山墙三角 */
  Q.gableRoof = function (k, w, d, y0, roofH, color, ribC, ov, gableColor) {
    ov = ov === undefined ? 1.0 : ov;
    var span = w / 2 + ov, len = Math.sqrt(span * span + roofH * roofH), ang = Math.atan2(roofH, span), dep = d + ov * 1.7;
    for (var s = -1; s <= 1; s += 2) {
      k.box(len, 0.22, dep, s * span / 2, y0 + roofH / 2, 0, color, 0, 0, -s * ang);
      var n = Math.max(4, Math.round(dep / 0.62));
      for (var i = 0; i <= n; i++) {
        var z = -dep / 2 + dep * i / n;
        k.box(len * 0.97, 0.09, 0.11, s * span / 2, y0 + roofH / 2 + 0.14, z, ribC, 0, 0, -s * ang);
      }
    }
    k.box(0.46, 0.34, dep + 0.3, 0, y0 + roofH + 0.08, 0, ribC);
    k.box(0.36, 0.3, 1.1, 0, y0 + roofH + 0.26, dep / 2 + 0.4, ribC, 0, -0.5, 0);
    k.box(0.36, 0.3, 1.1, 0, y0 + roofH + 0.26, -dep / 2 - 0.4, ribC, 0, 0.5, 0);
    if (gableColor) {
      var shape = new THREE.Shape();
      shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(0, roofH); shape.closePath();
      var g = new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: false });
      g.translate(0, 0, -0.11);
      k.geo(g, 0, y0, d / 2 - 0.13, gableColor);
      k.geo(g, 0, y0, -d / 2 + 0.13, gableColor);
      g.dispose();
    }
  };

  /* 庑殿式屋顶：四坡攒尖（长脊） */
  Q.hipRoof = function (k, w, d, y0, roofH, color, ribC, ov) {
    ov = ov === undefined ? 1.2 : ov;
    var hw = w / 2 + ov, hd = d / 2 + ov;
    k.box(2 * hw, 0.28, 2 * hd, 0, y0 + 0.14, 0, color);
    k.geo(Q.HIP_GEO, 0, y0 + 0.28 + roofH / 2, 0, color, 0, 0, 0, hw, roofH, hd);
    var ridge = Math.max(0.5, hw - hd);
    k.box(ridge, 0.34, 0.46, 0, y0 + 0.28 + roofH + 0.04, 0, ribC);
    k.box(0.4, 0.34, 0.8, ridge / 2 + 0.2, y0 + 0.28 + roofH + 0.28, 0, ribC, 0, 0, 0.5);
    k.box(0.4, 0.34, 0.8, -ridge / 2 - 0.2, y0 + 0.28 + roofH + 0.28, 0, ribC, 0, 0, -0.5);
    // 四条垂脊
    var sx = hw, sz = hd, len = Math.sqrt((sx - ridge / 2) * (sx - ridge / 2) + sz * sz + roofH * roofH);
    for (var a = -1; a <= 1; a += 2) for (var b = -1; b <= 1; b += 2) {
      var mx = a * (sx + ridge / 2) / 2 * 0.9, mz = b * sz / 2, my = y0 + 0.28 + roofH / 2 + 0.12;
      k.box(0.2, 0.2, len * 0.92, mx, my, mz, ribC, Math.atan2(a * (sx - ridge / 2) * 0.9, b * sz), -Math.atan2(roofH, Math.hypot(sx - ridge / 2, sz)), 0);
    }
  };

  /* 通用房屋：rot=0 时正面朝 +z；rot=PI 时正面朝 -z */
  Q.buildHouse = function (sb, o) {
    var x = o.x, z = o.z, w = o.w || 9, d = o.d || 8, h = o.h || 4.0, rot = o.rot || 0, floors = o.floors || 1;
    var rnd = Q.rng((o.seed || 1) * 7919 + 13);
    var k = new Q.Kit(sb, Q.mat(x, 0, z, 0, rot, 0));
    var wall = o.wall || (rnd() > 0.5 ? 0xd0ba8f : 0xc4ad82);
    var isThatch = o.roof === 'thatch';
    var roofC = o.roofC || (isThatch ? 0xa88e55 : Q.pick(rnd, [0x47443e, 0x4e4a44, 0x52453a, 0x403d38]));
    var ribC = o.ribC || (isThatch ? 0x8a7444 : 0x35322e);
    var colC = o.colC || 0x6e4d33;
    var woodC = 0x8a6844;
    var plat = 0.42, fh = h, baseY = 0.58;
    var openW = o.openW || Math.min(w * 0.58, 6.2);
    var openH = Math.min(fh - 0.7, 2.7);
    var shop = o.shop !== false;

    k.box(w + 1.1, plat, d + 1.1, 0, plat / 2, 0, 0x9a8c76);
    k.box(w, 0.16, d, 0, plat + 0.08, 0, 0x9a7c56);
    k.box(w, fh, 0.22, 0, baseY + fh / 2, -d / 2 + 0.11, wall);
    k.box(0.22, fh, d, -(w / 2 - 0.11), baseY + fh / 2, 0, wall);
    k.box(0.22, fh, d, (w / 2 - 0.11), baseY + fh / 2, 0, wall);
    if (shop) {
      var pw = (w - openW) / 2;
      k.box(pw, fh, 0.22, -(w / 2 - pw / 2), baseY + fh / 2, d / 2 - 0.11, wall);
      k.box(pw, fh, 0.22, (w / 2 - pw / 2), baseY + fh / 2, d / 2 - 0.11, wall);
      k.box(openW, fh - openH, 0.22, 0, baseY + openH + (fh - openH) / 2, d / 2 - 0.11, wall);
      k.box(openW, openH, 0.12, 0, baseY + openH / 2, d / 2 - 0.42, 0x2b2016);
      k.box(openW * 0.86, 0.82, 0.55, 0, baseY + 0.41, d / 2 + 0.16, woodC);
      k.box(openW * 0.9, 0.1, 0.66, 0, baseY + 0.86, d / 2 + 0.16, 0x6a4c30);
      var goods = Math.floor(rnd() * 3) + 2;
      for (var g = 0; g < goods; g++) {
        var gw = 0.35 + rnd() * 0.5, gh = 0.2 + rnd() * 0.3;
        k.box(gw, gh, 0.4, (rnd() - 0.5) * openW * 0.72, baseY + 0.9 + gh / 2, d / 2 + 0.16, Q.pick(rnd, [0xb59b6a, 0x8a6f4a, 0xc9b78e, 0x7a5a3c, 0x9c8a6b]));
      }
    } else {
      k.box(w, fh, 0.22, 0, baseY + fh / 2, d / 2 - 0.11, wall);
      var dh = Math.min(2.3, fh - 0.4);
      k.box(1.5, dh, 0.12, 0, baseY + dh / 2, d / 2 - 0.02, 0x2b2016);
      for (var s = -1; s <= 1; s += 2) {
        var wx = s * w * 0.3;
        k.box(1.7, 1.3, 0.1, wx, baseY + fh * 0.62, d / 2, 0x33261a);
        for (var b = -1; b <= 1; b++) k.box(0.07, 1.3, 0.14, wx + b * 0.55, baseY + fh * 0.62, d / 2 + 0.03, 0x9a7c56);
        k.box(1.8, 0.08, 0.14, wx, baseY + fh * 0.62, d / 2 + 0.03, 0x9a7c56);
      }
    }
    var post = isThatch ? 0.22 : 0.26, px = w / 2 - 0.16, pz = d / 2 - 0.06;
    k.box(post, fh, post, -px, baseY + fh / 2, pz, colC);
    k.box(post, fh, post, px, baseY + fh / 2, pz, colC);
    if (w > 9.5) { k.box(post * 0.9, fh, post * 0.9, -w * 0.16, baseY + fh / 2, pz, colC); k.box(post * 0.9, fh, post * 0.9, w * 0.16, baseY + fh / 2, pz, colC); }
    k.box(w + 0.3, 0.28, 0.3, 0, baseY + fh - 0.14, pz, colC);
    if (o.sign) {
      k.box(2.9, 0.95, 0.14, 0, baseY + fh + 0.2, d / 2 + 0.16, 0x2a1d12);
      k.box(2.55, 0.62, 0.05, 0, baseY + fh + 0.2, d / 2 + 0.24, 0xb08a3a);
      k.box(2.36, 0.46, 0.05, 0, baseY + fh + 0.2, d / 2 + 0.26, 0x241810);
    }
    var yTop = baseY + fh;
    if (floors === 1) {
      var roofH = o.roofH || (isThatch ? Math.min(2.4, w * 0.3) : Math.min(2.3, w * 0.27));
      if (isThatch) {
        Q.gableRoof(k, w, d, yTop, roofH, roofC, ribC, 1.1, null);
        k.box(w * 0.9, 0.5, 1.0, 0, yTop + roofH - 0.12, 0, 0x957d4c);
      } else {
        Q.gableRoof(k, w, d, yTop, roofH, roofC, ribC, 1.0, wall);
      }
    } else {
      var h2 = o.h2 || 3.1, wu = w * 0.84, du = d * 0.84, zc = -0.35, y1 = yTop;
      k.box(wu + 2.2, 0.2, du + 2.2, 0, y1 + 0.12, zc, 0x9a7c56);
      k.box(wu + 2.2, 0.18, 0.2, 0, y1 + 0.02, zc + (du + 2.2) / 2, 0x6e4d33);
      var rx0 = (wu + 2.2) / 2, rz0 = (du + 2.2) / 2, i;
      for (i = -Math.floor(rx0 / 1.1); i <= Math.floor(rx0 / 1.1); i++) k.box(0.1, 0.9, 0.1, i * 1.1, y1 + 0.55, zc + rz0, 0x8a4a32);
      k.box(wu + 2.2, 0.1, 0.12, 0, y1 + 1.0, zc + rz0, 0x8a4a32);
      k.box(wu + 2.2, 0.07, 0.08, 0, y1 + 0.62, zc + rz0, 0x8a4a32);
      for (i = -Math.floor(rz0 / 1.1); i <= Math.floor(rz0 / 1.1); i++) {
        k.box(0.1, 0.9, 0.1, -rx0, y1 + 0.55, zc + i * 1.1, 0x8a4a32);
        k.box(0.1, 0.9, 0.1, rx0, y1 + 0.55, zc + i * 1.1, 0x8a4a32);
      }
      k.box(0.12, 0.1, du + 2.2, -rx0, y1 + 1.0, zc, 0x8a4a32);
      k.box(0.12, 0.1, du + 2.2, rx0, y1 + 1.0, zc, 0x8a4a32);
      var yb = y1 + 0.22;
      k.box(wu, h2, 0.2, 0, yb + h2 / 2, zc - du / 2 + 0.1, wall);
      k.box(0.2, h2, du, -(wu / 2 - 0.1), yb + h2 / 2, zc, wall);
      k.box(0.2, h2, du, (wu / 2 - 0.1), yb + h2 / 2, zc, wall);
      k.box(wu, h2, 0.2, 0, yb + h2 / 2, zc + du / 2 - 0.1, wall);
      for (i = -1; i <= 1; i++) {
        var wx2 = i * wu * 0.28;
        k.box(wu * 0.2, 1.5, 0.1, wx2, yb + h2 * 0.52, zc + du / 2 + 0.02, 0x33261a);
        for (var bb = -1; bb <= 1; bb++) k.box(0.06, 1.5, 0.12, wx2 + bb * wu * 0.05, yb + h2 * 0.52, zc + du / 2 + 0.05, 0x9a7c56);
        k.box(wu * 0.2 + 0.1, 0.07, 0.12, wx2, yb + h2 * 0.52, zc + du / 2 + 0.05, 0x9a7c56);
      }
      k.box(wu + 0.3, 0.26, 0.28, 0, yb + h2 - 0.13, zc + du / 2, colC);
      var roofH2 = o.roofH || Math.min(2.6, wu * 0.26);
      Q.gableRoof(k, wu, du, yb + h2, roofH2, roofC, ribC, 1.25, wall);
    }
    Q.counts.buildings++;
    return k;
  };

  /* 彩楼欢门：酒楼门前扎的彩棚门楼 */
  Q.caiLou = function (sb, x, z, rot, width, height) {
    var k = new Q.Kit(sb, Q.mat(x, 0, z, 0, rot, 0));
    var w = width || 7, H = height || 8.4, col = 0x7a3f2a, col2 = 0x9a5a3a, i;
    for (var s = -1; s <= 1; s += 2) {
      k.box(0.28, H, 0.28, s * w * 0.18, H / 2, 0, col);
      k.box(0.24, H * 0.72, 0.24, s * w * 0.5, H * 0.36, 0, col2);
      k.box(0.2, H * 0.5, 0.2, s * w * 0.68, H * 0.25, 0, col2);
    }
    var ys = [H * 0.34, H * 0.58, H * 0.78, H * 0.96];
    for (i = 0; i < ys.length; i++) k.box(w * (1 - i * 0.13), 0.2, 0.2, 0, ys[i], 0, col);
    for (var j = -3; j <= 3; j++) {
      if (!j) continue;
      k.box(0.1, H * 0.44, 0.1, j * w * 0.11, H * 0.46, 0.03, col2, 0, 0, j * 0.22);
      k.box(0.1, H * 0.44, 0.1, j * w * 0.11, H * 0.46, 0.03, col2, 0, 0, -j * 0.22);
    }
    k.box(w * 0.5, 0.18, 0.5, 0, H + 0.05, 0, col);
    Q.gableRoof(k, w * 0.46, 1.2, H + 0.12, 1.0, 0x4f4b45, 0x3d3a35, 0.5, null);
    var rnd = Q.rng(31), cols = [0xa8321f, 0x4f6b3a, 0xc79a3a, 0x8a3b5a, 0x3f6a7a];
    for (var r = 0; r < 10; r++) k.box(0.16, 0.9 + rnd() * 0.9, 0.06, (rnd() - 0.5) * w * 0.86, H * (0.45 + rnd() * 0.45), 0.18, cols[r % cols.length]);
    var lantern = new THREE.SphereGeometry(0.2, 6, 5);
    for (var l = 0; l < 6; l++) k.geo(lantern, (l - 2.5) * w * 0.15, H * 0.58 - 0.55, 0.24, 0xb03424);
    lantern.dispose();
  };

  /* 大伞 */
  Q.umbrella = function (sb, x, y, z, r, col) {
    var k = new Q.Kit(sb, Q.mat(x, y, z, 0, 0, 0));
    k.box(0.09, 2.9, 0.09, 0, 1.45, 0, 0x6e5236);
    k.geo(Q.cyl(0.06, r || 2.3, 0.85, 9), 0, 3.05, 0, col || 0xc9a76a);
    Q.counts.umbrellas++;
  };

  /* 摊铺：案桌、货物、大伞 */
  Q.stall = function (sb, x, y, z, rot, opt) {
    opt = opt || {};
    var k = new Q.Kit(sb, Q.mat(x, y, z, 0, rot || 0, 0));
    var rnd = Q.rng(opt.seed || 3);
    k.box(2.4, 0.12, 1.1, 0, 0.86, 0, 0x9a7a52);
    k.box(0.12, 0.86, 0.12, -1.0, 0.43, -0.4, 0x6e5236); k.box(0.12, 0.86, 0.12, 1.0, 0.43, -0.4, 0x6e5236);
    k.box(0.12, 0.86, 0.12, -1.0, 0.43, 0.4, 0x6e5236); k.box(0.12, 0.86, 0.12, 1.0, 0.43, 0.4, 0x6e5236);
    for (var i = 0; i < 5; i++) {
      var gw = 0.3 + rnd() * 0.4, gh = 0.16 + rnd() * 0.3;
      k.box(gw, gh, 0.35, -0.9 + rnd() * 1.8, 0.92 + gh / 2, (rnd() - 0.5) * 0.5, Q.pick(rnd, [0xb59b6a, 0x8a6f4a, 0xc9b78e, 0x7a5a3c, 0xa85a3a, 0x5f7a6a]));
    }
    if (opt.umbrella !== false) {
      k.box(0.08, 2.7, 0.08, 0.9, 1.35, -0.3, 0x6e5236);
      k.geo(Q.cyl(0.05, opt.r || 2.3, 0.8, 9), 0.9, 2.95, -0.3, opt.col || 0xc9a76a);
      Q.counts.umbrellas++;
    }
    Q.counts.stalls++;
  };

  /* 城楼：重檐歇山，骑在城门之上 */
  Q.buildGateTower = function (sb) {
    var k = new Q.Kit(sb, Q.mat(886, 9.0, 8, 0, Math.PI / 2, 0));
    var red = 0x8a3b2a, wall = 0xcbb890, wood = 0x8a6844, roofC = 0x4a4741, ribC = 0x33302c;
    // 城台压顶
    k.box(23, 1.0, 15, 0, 0.5, 0, 0x9d907a);
    k.box(21, 0.4, 13, 0, 1.2, 0, 0xa5967f);
    // 一层殿身
    var y1 = 1.4, h1 = 4.0, w1 = 17, d1 = 10;
    k.box(w1, h1, d1, 0, y1 + h1 / 2, 0, wall);
    for (var i = -2; i <= 2; i++) {
      k.box(0.34, h1, 0.34, i * w1 * 0.24, y1 + h1 / 2, d1 / 2 + 0.05, red);
      k.box(0.34, h1, 0.34, i * w1 * 0.24, y1 + h1 / 2, -d1 / 2 - 0.05, red);
    }
    for (i = -2; i <= 2; i++) {
      for (var s = -1; s <= 1; s += 2) {
        k.box(2.2, 1.7, 0.12, i * w1 * 0.2, y1 + h1 * 0.56, s * (d1 / 2 + 0.02), 0x2f2318);
        k.box(0.08, 1.7, 0.14, i * w1 * 0.2, y1 + h1 * 0.56, s * (d1 / 2 + 0.06), 0x9a7c56);
      }
    }
    k.box(w1 + 0.6, 0.34, d1 + 0.6, 0, y1 + h1 - 0.17, 0, red);
    k.box(w1 + 3.2, 0.24, d1 + 3.2, 0, y1 + h1 + 0.14, 0, wood);
    // 平座栏杆
    for (i = -7; i <= 7; i++) {
      k.box(0.1, 0.85, 0.1, i * 1.25, y1 + h1 + 0.65, d1 / 2 + 1.5, red);
      k.box(0.1, 0.85, 0.1, i * 1.25, y1 + h1 + 0.65, -d1 / 2 - 1.5, red);
    }
    k.box(w1 + 3.2, 0.1, 0.12, 0, y1 + h1 + 1.05, d1 / 2 + 1.5, red);
    k.box(w1 + 3.2, 0.1, 0.12, 0, y1 + h1 + 1.05, -d1 / 2 - 1.5, red);
    // 腰檐
    Q.hipRoof(k, w1 + 2.4, d1 + 2.4, y1 + h1 + 0.26, 1.35, roofC, ribC, 1.6);
    // 二层殿身
    var y2 = y1 + h1 + 1.05, h2 = 3.0, w2 = 12.5, d2 = 7.2;
    k.box(w2, h2, d2, 0, y2 + h2 / 2, 0, wall);
    for (i = -2; i <= 2; i++) {
      k.box(0.3, h2, 0.3, i * w2 * 0.24, y2 + h2 / 2, d2 / 2 + 0.04, red);
      k.box(0.3, h2, 0.3, i * w2 * 0.24, y2 + h2 / 2, -d2 / 2 - 0.04, red);
    }
    for (i = -1; i <= 1; i++) {
      k.box(2.0, 1.4, 0.1, i * w2 * 0.28, y2 + h2 * 0.55, d2 / 2 + 0.02, 0x2f2318);
      k.box(2.0, 1.4, 0.1, i * w2 * 0.28, y2 + h2 * 0.55, -d2 / 2 - 0.02, 0x2f2318);
    }
    k.box(w2 + 0.5, 0.3, d2 + 0.5, 0, y2 + h2 - 0.15, 0, red);
    // 顶部歇山（用庑殿近似）
    Q.hipRoof(k, w2 + 1.0, d2 + 1.0, y2 + h2, 2.7, roofC, ribC, 1.7);
    Q.counts.buildings++;
  };

  /* 牌坊 / 城门内木栅（简单的门楼，用于街口） */
  Q.buildArchway = function (sb, x, z, rot, w, h) {
    var k = new Q.Kit(sb, Q.mat(x, 0, z, 0, rot, 0));
    var col = 0x7a3f2a;
    for (var s = -1; s <= 1; s += 2) {
      k.box(0.4, h, 0.4, s * w / 2, h / 2, 0, col);
      k.box(0.7, 0.5, 0.7, s * w / 2, 0.25, 0, 0x9d907a);
    }
    k.box(w + 1.2, 0.45, 0.5, 0, h - 0.3, 0, col);
    k.box(w + 0.4, 0.3, 0.4, 0, h - 0.95, 0, col);
    Q.gableRoof(k, w + 0.8, 0.9, h + 0.1, 0.9, 0x4a4741, 0x33302c, 0.5, null);
  };

  /* 店前凉棚：从铺面伸出的草席棚，两根立柱撑住 */
  Q.awning = function (sb, x, y, z, rot, w, depth) {
    var k = new Q.Kit(sb, Q.mat(x, y, z, 0, rot || 0, 0));
    var d = depth || 2.9, ww = w || 6;
    k.box(ww, 0.1, d, 0, 3.0, d / 2, 0xb0975f, 0, 0.24, 0);
    k.box(0.11, 2.9, 0.11, -ww / 2 + 0.25, 1.45, d - 0.2, 0x6e5236);
    k.box(0.11, 2.9, 0.11, ww / 2 - 0.25, 1.45, d - 0.2, 0x6e5236);
    k.box(ww * 0.94, 0.09, 0.1, 0, 2.86, d - 0.2, 0x7a5a3c);
    Q.counts.stalls++;
  };
})();
