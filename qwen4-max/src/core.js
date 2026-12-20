/* Qwen4-Max · core: math helpers, geometry batch, procedural textures.
 * Namespace W. Static scenery is merged into one vertex-coloured BufferGeometry.
 * Indexed source geometries are expanded by index so boxes never render as shards. */
(function () {
  'use strict';
  var W = window.W = {};
  W.counts = { people: 0, animals: 0, boats: 0, buildings: 0, trees: 0, vehicles: 0, stalls: 0, umbrellas: 0 };

  W.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  W.lerp = function (a, b, t) { return a + (b - a) * t; };
  W.smooth = function (t) { return t * t * (3 - 2 * t); };
  W.rng = function (seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  };
  W.pick = function (r, arr) { return arr[(r() * arr.length) | 0]; };

  /* 1-D Hermite curve through [x, value] control points. */
  W.curve1D = function (pts) {
    return function (x) {
      var n = pts.length;
      if (x <= pts[0][0]) return pts[0][1];
      if (x >= pts[n - 1][0]) return pts[n - 1][1];
      var i = 0;
      while (i < n - 2 && x > pts[i + 1][0]) i++;
      var p0 = pts[i], p1 = pts[i + 1];
      var t = (x - p0[0]) / (p1[0] - p0[0]);
      var m0 = i > 0 ? (p1[1] - pts[i - 1][1]) / (p1[0] - pts[i - 1][0]) : (p1[1] - p0[1]) / (p1[0] - p0[0]);
      var m1 = i < n - 2 ? (pts[i + 2][1] - p0[1]) / (pts[i + 2][0] - p0[0]) : (p1[1] - p0[1]) / (p1[0] - p0[0]);
      var dx = p1[0] - p0[0], t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * p0[1] + (t3 - 2 * t2 + t) * dx * m0 +
        (-2 * t3 + 3 * t2) * p1[1] + (t3 - t2) * dx * m1;
    };
  };

  /* Arc-length polyline route. at(s) -> {x,z,hx,hz} with unit heading. */
  W.Route = function (points) {
    this.pts = points; this.cum = [0]; this.len = 0;
    for (var i = 1; i < points.length; i++) {
      this.len += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
      this.cum.push(this.len);
    }
  };
  W.Route.prototype.at = function (s) {
    s = W.clamp(s, 0, this.len);
    var i = 1;
    while (i < this.cum.length - 1 && this.cum[i] < s) i++;
    var a = this.pts[i - 1], b = this.pts[i];
    var seg = this.cum[i] - this.cum[i - 1] || 1;
    var t = (s - this.cum[i - 1]) / seg;
    var hx = (b[0] - a[0]) / seg, hz = (b[1] - a[1]) / seg;
    return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, hx: hx, hz: hz };
  };

  W.mat = function (x, y, z, ry, sx, sy, sz, rx, rz) {
    var m = new THREE.Matrix4(), q = new THREE.Quaternion();
    var e = new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ');
    q.setFromEuler(e);
    m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz));
    return m;
  };

  W.UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
  W.BLOB = new THREE.SphereGeometry(0.5, 7, 5);
  W.HIP_GEO = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
  var cylCache = {};
  W.cyl = function (seg) {
    if (!cylCache[seg]) cylCache[seg] = new THREE.CylinderGeometry(0.5, 0.5, 1, seg);
    return cylCache[seg];
  };

  /* Merge transformed, vertex-coloured geometry into flat arrays. */
  W.Batch = function () { this.p = []; this.n = []; this.c = []; this._m = new THREE.Matrix4(); this._nm = new THREE.Matrix3(); this._v = new THREE.Vector3(); };
  W.Batch.prototype.add = function (geo, matrix, color) {
    var pos = geo.attributes.position, nor = geo.attributes.normal, idx = geo.index;
    var col = new THREE.Color(color);
    this._nm.getNormalMatrix(matrix);
    var count = idx ? idx.count : pos.count;
    for (var i = 0; i < count; i++) {
      var vi = idx ? idx.getX(i) : i;
      this._v.fromBufferAttribute(pos, vi).applyMatrix4(matrix);
      this.p.push(this._v.x, this._v.y, this._v.z);
      this._v.fromBufferAttribute(nor, vi).applyMatrix3(this._nm).normalize();
      this.n.push(this._v.x, this._v.y, this._v.z);
      this.c.push(col.r, col.g, col.b);
    }
  };
  W.Batch.prototype.box = function (w, h, d, x, y, z, color, ry, rx, rz) {
    this.add(W.UNIT_BOX, W.mat(x, y, z, ry, w, h, d, rx, rz), color);
  };
  W.Batch.prototype.blob = function (sx, sy, sz, x, y, z, color) {
    this.add(W.BLOB, W.mat(x, y, z, 0, sx, sy, sz), color);
  };
  W.Batch.prototype.cylinder = function (r, h, x, y, z, color, seg, rx, rz) {
    this.add(W.cyl(seg || 6), W.mat(x, y, z, 0, r * 2, h, r * 2, rx, rz), color);
  };
  W.Batch.prototype.tri = function (a, b, c, color) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    var vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    var l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    var col = new THREE.Color(color), pts = [a, b, c];
    for (var i = 0; i < 3; i++) { this.p.push(pts[i][0], pts[i][1], pts[i][2]); this.n.push(nx, ny, nz); this.c.push(col.r, col.g, col.b); }
  };
  W.Batch.prototype.geometry = function () {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  };

  W.makeCanvas = function (w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  /* Warm silk ground with faint fibre noise. */
  W.silkTexture = function () {
    var c = W.makeCanvas(256, 256), g = c.getContext('2d'), r = W.rng(7);
    g.fillStyle = '#c9b088'; g.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 900; i++) {
      g.fillStyle = 'rgba(96,72,44,' + (0.012 + r() * 0.03) + ')';
      g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 2);
    }
    for (i = 0; i < 60; i++) {
      g.strokeStyle = 'rgba(120,96,60,' + (0.02 + r() * 0.03) + ')';
      g.beginPath(); var y = r() * 256; g.moveTo(0, y); g.lineTo(256, y + (r() - 0.5) * 8); g.stroke();
    }
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  };

  /* River water: muted green-grey with horizontal ripple strokes. */
  W.waterTexture = function () {
    var c = W.makeCanvas(256, 128), g = c.getContext('2d'), r = W.rng(21);
    g.fillStyle = '#7c9284'; g.fillRect(0, 0, 256, 128);
    for (var i = 0; i < 130; i++) {
      g.strokeStyle = 'rgba(210,224,206,' + (0.04 + r() * 0.07) + ')';
      g.lineWidth = 0.6 + r();
      var y = r() * 128, x = r() * 256, len = 12 + r() * 40;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + len / 2, y + (r() - 0.5) * 3, x + len, y); g.stroke();
    }
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  };
})();