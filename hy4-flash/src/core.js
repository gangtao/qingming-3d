/* core.js — namespace, math, curves, paths, geometry batching, procedural textures */
(function () {
  'use strict';
  var H = window.H = {
    W: 1100,
    counts: { people: 0, animals: 0, boats: 0, buildings: 0, trees: 0, vehicles: 0, stalls: 0, umbrellas: 0 }
  };

  H.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  H.lerp = function (a, b, t) { return a + (b - a) * t; };
  H.smooth = function (t) { return t * t * (3 - 2 * t); };
  H.rng = function (seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  H.pick = function (r, a) { return a[Math.floor(r() * a.length) % a.length]; };

  /* monotonic cubic interpolation over x-sorted control points */
  H.curve = function (pts) {
    var n = pts.length, m = [], i;
    for (i = 0; i < n - 1; i++) m.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
    var d = [m[0]];
    for (i = 1; i < n - 1; i++) d.push((m[i - 1] * m[i] <= 0) ? 0 : (m[i - 1] + m[i]) / 2);
    d.push(m[n - 2]);
    return function (x) {
      if (x <= pts[0][0]) return pts[0][1];
      if (x >= pts[n - 1][0]) return pts[n - 1][1];
      var k = 0;
      while (k < n - 2 && x > pts[k + 1][0]) k++;
      var h = pts[k + 1][0] - pts[k][0], t = (x - pts[k][0]) / h;
      var t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * pts[k][1] + (t3 - 2 * t2 + t) * h * d[k]
        + (-2 * t3 + 3 * t2) * pts[k + 1][1] + (t3 - t2) * h * d[k + 1];
    };
  };

  /* arc-length polyline with tangent */
  H.Path = function (pts) {
    this.pts = pts.map(function (p) { return { x: p[0], z: p[1] }; });
    this.len = [0];
    for (var i = 1; i < pts.length; i++) {
      var dx = pts[i][0] - pts[i - 1][0], dz = pts[i][1] - pts[i - 1][1];
      this.len.push(this.len[i - 1] + Math.sqrt(dx * dx + dz * dz));
    }
    this.total = this.len[this.len.length - 1];
  };
  H.Path.prototype.at = function (s) {
    var L = this.total;
    s = ((s % L) + L) % L;
    var i = 0;
    while (i < this.len.length - 2 && this.len[i + 1] < s) i++;
    var a = this.pts[i], b = this.pts[i + 1], seg = this.len[i + 1] - this.len[i] || 1;
    var t = (s - this.len[i]) / seg;
    var dx = (b.x - a.x) / seg, dz = (b.z - a.z) / seg;
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, hx: dx, hz: dz };
  };

  H.mat = function (x, y, z, ry, sx, sy, sz) {
    var m = new THREE.Matrix4();
    m.makeRotationY(ry || 0);
    m.scale(new THREE.Vector3(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz));
    m.setPosition(x || 0, y || 0, z || 0);
    return m;
  };

  H.UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
  H.BLOB = new THREE.SphereGeometry(0.5, 7, 5);
  H.CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 9);
  var _c = {};
  H.cyl = function (r, seg) {
    var key = seg || 9;
    if (!_c[key]) _c[key] = new THREE.CylinderGeometry(0.5, 0.5, 1, key);
    return _c[key];
  };

  /* static geometry batch: one BufferGeometry, vertex colours, one material */
  H.Batch = function () {
    this.p = []; this.n = []; this.c = [];
    this._v = new THREE.Vector3(); this._nm = new THREE.Matrix3();
  };
  H.Batch.prototype.add = function (geo, matrix, color) {
    var pos = geo.attributes.position, nor = geo.attributes.normal;
    if (!pos || !nor) return;
    var col = new THREE.Color(color);
    this._nm.getNormalMatrix(matrix);
    var idx = geo.index, count = idx ? idx.count : pos.count, i, vi;
    for (i = 0; i < count; i++) {
      vi = idx ? idx.getX(i) : i;
      this._v.fromBufferAttribute(pos, vi).applyMatrix4(matrix);
      this.p.push(this._v.x, this._v.y, this._v.z);
      this._v.fromBufferAttribute(nor, vi).applyMatrix3(this._nm).normalize();
      this.n.push(this._v.x, this._v.y, this._v.z);
      this.c.push(col.r, col.g, col.b);
    }
    return this;
  };
  H.Batch.prototype.box = function (w, h, d, x, y, z, color, ry, tilt) {
    var m = H.mat(x, y, z, ry || 0, w, h, d);
    if (tilt) m.multiply(new THREE.Matrix4().makeRotationX(tilt));
    return this.add(H.UNIT_BOX, m, color);
  };
  H.Batch.prototype.cyl = function (r, h, x, y, z, color, rot) {
    var m = H.mat(x, y, z, 0, r * 2, h, r * 2);
    if (rot) m.multiply(rot);
    return this.add(H.cyl(), m, color);
  };
  H.Batch.prototype.blob = function (x, y, z, rx, ry, rz, color) {
    return this.add(H.BLOB, H.mat(x, y, z, 0, rx * 2, ry * 2, rz * 2), color);
  };
  H.Batch.prototype.tri = function (a, b, c, color) {
    var n = new THREE.Vector3().subVectors(new THREE.Vector3().fromArray(b), new THREE.Vector3().fromArray(a))
      .cross(new THREE.Vector3().subVectors(new THREE.Vector3().fromArray(c), new THREE.Vector3().fromArray(a))).normalize();
    var col = new THREE.Color(color);
    for (var i = 0; i < 3; i++) {
      var v = i === 0 ? a : i === 1 ? b : c;
      this.p.push(v[0], v[1], v[2]); this.n.push(n.x, n.y, n.z); this.c.push(col.r, col.g, col.b);
    }
    return this;
  };
  H.Batch.prototype.mesh = function () { return this; };
  H.Batch.prototype.build = function () {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    return g;
  };

  H.canvas = function (w, h, paint) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    paint(cv.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  H.silk = function () {
    return H.canvas(256, 256, function (g, w, h) {
      g.fillStyle = '#cdb894'; g.fillRect(0, 0, w, h);
      var r = H.rng(41), i;
      for (i = 0; i < 900; i++) {
        var y = r() * h;
        g.strokeStyle = 'rgba(90,68,42,' + (0.012 + r() * 0.025) + ')';
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (r() - 0.5) * 2); g.stroke();
      }
      for (i = 0; i < 240; i++) {
        var x = r() * w;
        g.strokeStyle = 'rgba(255,244,218,' + (0.02 + r() * 0.03) + ')';
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 2, h); g.stroke();
      }
    });
  };
  H.water = function () {
    return H.canvas(256, 256, function (g, w, h) {
      g.fillStyle = '#7b9082'; g.fillRect(0, 0, w, h);
      var r = H.rng(77), i;
      for (i = 0; i < 260; i++) {
        var x = r() * w, y = r() * h, len = 8 + r() * 34;
        g.strokeStyle = 'rgba(226,236,216,' + (0.05 + r() * 0.13) + ')';
        g.lineWidth = 0.6 + r() * 0.8;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + len / 2, y - 2, x + len, y); g.stroke();
      }
      for (i = 0; i < 140; i++) {
        var x2 = r() * w, y2 = r() * h;
        g.strokeStyle = 'rgba(48,64,56,' + (0.04 + r() * 0.09) + ')';
        g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 + 10 + r() * 24, y2 + 1); g.stroke();
      }
    });
  };
})();
