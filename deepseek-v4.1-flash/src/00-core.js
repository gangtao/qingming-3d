/* 00-core.js — 基础工具：随机数、曲线、路径、几何合并器、程序贴图 */
(function () {
  'use strict';
  var Q = window.Q = {};

  Q.counts = { people: 0, animals: 0, boats: 0, buildings: 0, trees: 0, vehicles: 0, stalls: 0, umbrellas: 0 };
  Q.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  Q.lerp = function (a, b, t) { return a + (b - a) * t; };
  Q.smooth = function (t) { t = t < 0 ? 0 : (t > 1 ? 1 : t); return t * t * (3 - 2 * t); };
  Q.rng = function (seed) {
    var s = (seed >>> 0) || 1;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  };
  Q.pick = function (rnd, arr) { return arr[Math.floor(rnd() * arr.length) % arr.length]; };
  Q.TAU = Math.PI * 2;

  /* 以 x 为参数的单调三次插值（Catmull-Rom / Hermite），用于河道中心线、宽度等 */
  Q.curve1D = function (pts) {
    var n = pts.length, xs = [], vs = [], ms = [], i;
    for (i = 0; i < n; i++) { xs.push(pts[i][0]); vs.push(pts[i][1]); }
    for (i = 0; i < n; i++) {
      if (i === 0) ms.push((vs[1] - vs[0]) / (xs[1] - xs[0]));
      else if (i === n - 1) ms.push((vs[n - 1] - vs[n - 2]) / (xs[n - 1] - xs[n - 2]));
      else ms.push((vs[i + 1] - vs[i - 1]) / (xs[i + 1] - xs[i - 1]));
    }
    return function (x) {
      if (x <= xs[0]) return vs[0];
      if (x >= xs[n - 1]) return vs[n - 1];
      var k = 0;
      while (k < n - 2 && x > xs[k + 1]) k++;
      var h = xs[k + 1] - xs[k], t = (x - xs[k]) / h, t2 = t * t, t3 = t2 * t;
      var h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
      return h00 * vs[k] + h10 * h * ms[k] + h01 * vs[k + 1] + h11 * h * ms[k + 1];
    };
  };

  /* 折线路径，按弧长取样 */
  Q.Route = function (pts) {
    this.pts = pts.map(function (p) { return [p[0], p[1]]; });
    this.cum = [0];
    for (var i = 1; i < pts.length; i++) {
      var dx = pts[i][0] - pts[i - 1][0], dz = pts[i][1] - pts[i - 1][1];
      this.cum.push(this.cum[i - 1] + Math.sqrt(dx * dx + dz * dz));
    }
    this.len = this.cum[this.cum.length - 1];
  };
  Q.Route.prototype.at = function (s, out) {
    out = out || {};
    if (s < 0) s = 0; if (s > this.len) s = this.len;
    var c = this.cum, i = 0;
    while (i < c.length - 2 && s > c[i + 1]) i++;
    var a = this.pts[i], b = this.pts[i + 1], seg = c[i + 1] - c[i] || 1, t = (s - c[i]) / seg;
    out.x = a[0] + (b[0] - a[0]) * t;
    out.z = a[1] + (b[1] - a[1]) * t;
    out.tx = (b[0] - a[0]) / seg;
    out.tz = (b[1] - a[1]) / seg;
    return out;
  };

  /* 矩阵工具：T * R(YXZ) * S */
  var _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  Q.mat = function (x, y, z, rx, ry, rz, sx, sy, sz) {
    _e.set(rx || 0, ry || 0, rz || 0, 'YXZ');
    _q.setFromEuler(_e);
    _p.set(x || 0, y || 0, z || 0);
    _s.set(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz);
    return new THREE.Matrix4().compose(_p, _q, _s);
  };

  Q.UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
  Q.HIP_GEO = (function () {
    var g = new THREE.ConeGeometry(Math.SQRT2, 1, 4, 1);
    g.rotateY(Math.PI / 4);
    return g;
  })();
  Q.BLOB = new THREE.SphereGeometry(0.5, 6, 4);
  Q.CYL_CACHE = {};
  Q.cyl = function (rt, rb, h, seg) {
    var key = [rt, rb, h, seg || 6].join('_');
    if (!Q.CYL_CACHE[key]) Q.CYL_CACHE[key] = new THREE.CylinderGeometry(rt, rb, h, seg || 6);
    return Q.CYL_CACHE[key];
  };

  /* 几何合并器：把许多带顶点色的几何体并成一个 BufferGeometry，减少绘制调用 */
  Q.Builder = function () { this.pos = []; this.nor = []; this.col = []; };
  Q.Builder.prototype.add = function (geo, matrix, color) {
    var g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (matrix) g.applyMatrix4(matrix);
    var p = g.attributes.position.array, n = g.attributes.normal.array;
    var c = (color && color.isColor) ? color : new THREE.Color(color === undefined ? 0xffffff : color);
    var P = this.pos, N = this.nor, C = this.col, cnt = p.length / 3;
    for (var i = 0; i < cnt; i++) {
      P.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
      N.push(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]);
      C.push(c.r, c.g, c.b);
    }
    g.dispose();
  };
  Q.Builder.prototype.box = function (w, h, d, x, y, z, color, ry, rx, rz) {
    this.add(Q.UNIT_BOX, Q.mat(x, y, z, rx || 0, ry || 0, rz || 0, w, h, d), color);
  };
  Q.Builder.prototype.tri = function (w, h, thick, x, y, z, color, ry) {
    var shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(0, h); shape.closePath();
    var g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
    g.translate(0, 0, -thick / 2);
    this.add(g, Q.mat(x, y, z, 0, ry || 0, 0), color);
    g.dispose();
  };
  Q.Builder.prototype.mesh = function (mat, shadow) {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    var m = new THREE.Mesh(g, mat);
    if (shadow) { m.castShadow = true; m.receiveShadow = true; }
    return m;
  };

  /* 程序贴图：绢本底纹、河水、瓦面 */
  Q.makeCanvas = function (w, h, draw) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  Q.silkTexture = function () {
    return Q.makeCanvas(256, 256, function (ctx, w, h) {
      ctx.fillStyle = '#cbb181'; ctx.fillRect(0, 0, w, h);
      var rnd = Q.rng(7);
      for (var i = 0; i < 2600; i++) {
        var a = 0.02 + rnd() * 0.05;
        ctx.fillStyle = rnd() > 0.45 ? 'rgba(104,78,44,' + (a * 1.4) + ')' : 'rgba(236,220,182,' + a + ')';
        ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
      }
      ctx.strokeStyle = 'rgba(110,84,50,0.05)'; ctx.lineWidth = 1;
      for (var y = 0; y < h; y += 4) { ctx.beginPath(); ctx.moveTo(0, y + rnd()); ctx.lineTo(w, y + rnd()); ctx.stroke(); }
      for (var x = 0; x < w; x += 9) { ctx.beginPath(); ctx.moveTo(x + rnd(), 0); ctx.lineTo(x + rnd(), h); ctx.stroke(); }
    });
  };
  Q.waterTexture = function () {
    return Q.makeCanvas(256, 128, function (ctx, w, h) {
      ctx.fillStyle = '#7d9383'; ctx.fillRect(0, 0, w, h);
      var rnd = Q.rng(21);
      for (var i = 0; i < 90; i++) {
        var y = rnd() * h, x = rnd() * w, len = 14 + rnd() * 46;
        ctx.strokeStyle = rnd() > 0.45 ? 'rgba(214,226,204,' + (0.16 + rnd() * 0.22) + ')' : 'rgba(62,80,68,' + (0.14 + rnd() * 0.2) + ')';
        ctx.lineWidth = 1 + rnd() * 1.4;
        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + len * 0.3, y - 2, x + len * 0.6, y + 2, x + len, y);
        ctx.stroke();
      }
    });
  };
})();
