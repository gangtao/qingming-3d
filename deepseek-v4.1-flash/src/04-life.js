/* 04-life.js — 行人（实例化部件）、牲口（实例化部件）、车轿 */
(function () {
  'use strict';
  var Q = window.Q;

  /* ============ 行人 ============ */
  Q.People = function (scene, maxN) {
    this.max = maxN; this.peds = []; this.n = 0;
    function im(geo, count) {
      var m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xffffff }), count);
      m.frustumCulled = false; m.castShadow = true; scene.add(m); return m;
    }
    var N = maxN;
    this.mTorso = im(new THREE.CylinderGeometry(0.2, 0.3, 0.76, 6).translate(0, 0.38, 0), N);
    this.mHead = im(new THREE.SphereGeometry(0.135, 6, 5), N);
    this.mHat = im(new THREE.ConeGeometry(0.27, 0.17, 8).translate(0, 0.06, 0), N);
    this.mLegs = im(new THREE.BoxGeometry(0.14, 0.72, 0.16).translate(0, -0.36, 0), 2 * N);
    this.mArms = im(new THREE.BoxGeometry(0.1, 0.62, 0.12).translate(0, -0.31, 0), 2 * N);
    this.mPole = im(new THREE.BoxGeometry(0.05, 0.05, 1.78), N);
    this.mBask = im(new THREE.CylinderGeometry(0.22, 0.17, 0.44, 7), 2 * N);
    this._c = new THREE.Color();
  };
  Q.People.prototype.add = function (p) {
    var i = this.n++;
    this.peds.push(p);
    var c = this._c;
    p.index = i;
    p.phase = p.phase || Math.random() * 6.28;
    p.scale = p.scale || 1;
    p.bob = 0;
    p.slow = 1;
    this.mTorso.setColorAt(i, c.setHex(p.robe));
    this.mHead.setColorAt(i, c.setHex(p.skin || 0xd8b48c));
    this.mHat.setColorAt(i, c.setHex(p.hatColor || 0x2f2a24));
    this.mLegs.setColorAt(2 * i, c.setHex(p.pants || 0x4a443c));
    this.mLegs.setColorAt(2 * i + 1, c.setHex(p.pants || 0x4a443c));
    var ac = p.robe;
    this.mArms.setColorAt(2 * i, c.setHex(ac));
    this.mArms.setColorAt(2 * i + 1, c.setHex(ac));
    this.mPole.setColorAt(i, c.setHex(0x8a6a44));
    this.mBask.setColorAt(2 * i, c.setHex(0xb59b6a));
    this.mBask.setColorAt(2 * i + 1, c.setHex(0xb59b6a));
  };
  Q.People.prototype.finalize = function () {
    var n = this.n;
    this.mTorso.count = n; this.mHead.count = n; this.mHat.count = n;
    this.mLegs.count = 2 * n; this.mArms.count = 2 * n;
    this.mPole.count = n; this.mBask.count = 2 * n;
    var ms = [this.mTorso, this.mHead, this.mHat, this.mLegs, this.mArms, this.mPole, this.mBask];
    for (var k = 0; k < ms.length; k++) {
      if (ms[k].instanceColor) ms[k].instanceColor.needsUpdate = true;
      ms[k].instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    }
  };
  var _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  function setM(m, x, y, z, rx, ry, rz, sc) {
    _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sc, sc, sc); m.compose(_p, _q, _s);
  }
  var _base = new THREE.Matrix4(), _loc = new THREE.Matrix4(), _out = new THREE.Matrix4();
  Q.People.prototype.update = function (dt, t) {
    var peds = this.peds, n = this.n, i;
    for (i = 0; i < n; i++) {
      var p = peds[i];
      if (!p.attached) {
        p.phase += p.speed * p.slow * dt * 3.3;
        p.y = p.gy + 0.035 * Math.abs(Math.sin(p.phase));
      }
      var s = p.scale;
      setM(_base, p.x, p.y, p.z, 0, p.ry, 0, s);
      var sw = Math.sin(p.phase) * (p.amp || 0.5) * p.slow;
      var lean = p.pole ? -0.12 : 0.06;
      // 躯干
      setM(_loc, 0, 0.72, 0, lean, 0, 0, 1); _out.multiplyMatrices(_base, _loc); this.mTorso.setMatrixAt(i, _out);
      // 头
      setM(_loc, 0, 1.55, 0.03, 0, 0, 0, 1); _out.multiplyMatrices(_base, _loc); this.mHead.setMatrixAt(i, _out);
      // 帽
      var hs = p.hat === 0 ? 0 : (p.hat === 2 ? 1.35 : 1);
      setM(_loc, 0, 1.63, 0.02, 0, 0, 0, hs); _out.multiplyMatrices(_base, _loc); this.mHat.setMatrixAt(i, _out);
      // 腿
      setM(_loc, -0.11, 0.72, 0, sw, 0, 0, 1); _out.multiplyMatrices(_base, _loc); this.mLegs.setMatrixAt(2 * i, _out);
      setM(_loc, 0.11, 0.72, 0, -sw, 0, 0, 1); _out.multiplyMatrices(_base, _loc); this.mLegs.setMatrixAt(2 * i + 1, _out);
      // 臂
      var aa = p.pole ? 0.25 : 1;
      setM(_loc, -0.27, 1.34, 0, -sw * 0.8 * aa, 0, 0.06, 1); _out.multiplyMatrices(_base, _loc); this.mArms.setMatrixAt(2 * i, _out);
      setM(_loc, 0.27, 1.34, 0, sw * 0.8 * aa, 0, -0.06, 1); _out.multiplyMatrices(_base, _loc); this.mArms.setMatrixAt(2 * i + 1, _out);
      // 挑担
      if (p.pole) {
        setM(_loc, 0, 1.4, 0, 0, 0, 0, 1); _out.multiplyMatrices(_base, _loc); this.mPole.setMatrixAt(i, _out);
        setM(_loc, 0, 1.02 + 0.04 * Math.sin(p.phase * 2), 0.74, 0, 0, 0, 1); _out.multiplyMatrices(_base, _loc); this.mBask.setMatrixAt(2 * i, _out);
        setM(_loc, 0, 1.02 - 0.04 * Math.sin(p.phase * 2), -0.74, 0, 0, 0, 1); _out.multiplyMatrices(_base, _loc); this.mBask.setMatrixAt(2 * i + 1, _out);
      } else {
        setM(_loc, 0, 0, 0, 0, 0, 0, 0); _out.multiplyMatrices(_base, _loc); this.mPole.setMatrixAt(i, _out);
        this.mBask.setMatrixAt(2 * i, _out); this.mBask.setMatrixAt(2 * i + 1, _out);
      }
    }
    this.mTorso.instanceMatrix.needsUpdate = true; this.mHead.instanceMatrix.needsUpdate = true; this.mHat.instanceMatrix.needsUpdate = true;
    this.mLegs.instanceMatrix.needsUpdate = true; this.mArms.instanceMatrix.needsUpdate = true;
    this.mPole.instanceMatrix.needsUpdate = true; this.mBask.instanceMatrix.needsUpdate = true;
  };

  /* ============ 牲口 ============ */
  Q.SPECIES = {
    donkey: { legH: 0.52, H: 0.5, W: 0.36, L: 0.95, color: 0x7d6a55, legColor: 0x5f5040, ears: 0.26, load: true, loadScale: 0.8 },
    horse: { legH: 0.85, H: 0.62, W: 0.42, L: 1.4, color: 0x6b4a36, legColor: 0x4f3728, ears: 0.16, mane: true },
    ox: { legH: 0.72, H: 0.72, W: 0.52, L: 1.55, color: 0x5c4838, legColor: 0x46362a, ears: 0.14, horns: true },
    camel: { legH: 0.95, H: 0.72, W: 0.5, L: 1.55, color: 0xb08d5f, legColor: 0x8f7148, ears: 0.12, humps: true, load: true, loadScale: 1.0 },
    pig: { legH: 0.28, H: 0.42, W: 0.38, L: 0.8, color: 0x4f453c, legColor: 0x3a332c, ears: 0.1 },
    dog: { legH: 0.28, H: 0.26, W: 0.22, L: 0.55, color: 0x6a5a48, legColor: 0x4f4335, ears: 0.12 }
  };
  Q.bodyGeo = function (sp) {
    var b = new Q.Builder(), W = sp.W, H = sp.H, L = sp.L, by = sp.legH + H / 2, c = 0xffffff, c2 = 0xdedede;
    b.box(W, H, L, 0, by, 0, c);
    b.box(W * 0.52, H * 0.85, W * 0.55, 0, by + H * 0.28, L * 0.5 - 0.05, c, 0, -0.45, 0);
    b.box(W * 0.5, H * 0.5, W * 0.85, 0, by + H * 0.68, L * 0.5 + W * 0.42, c, 0, 0.35, 0);
    // 耳
    b.box(0.06, sp.ears || 0.16, 0.07, -W * 0.2, by + H * 0.98 + (sp.ears || 0.16) * 0.3, L * 0.5 + W * 0.2, c2, 0, 0, 0.22);
    b.box(0.06, sp.ears || 0.16, 0.07, W * 0.2, by + H * 0.98 + (sp.ears || 0.16) * 0.3, L * 0.5 + W * 0.2, c2, 0, 0, -0.22);
    // 尾
    b.box(0.07, 0.5, 0.07, 0, by + H * 0.2, -L * 0.5 - 0.06, c2, 0, 0.5, 0);
    if (sp.humps) {
      b.box(W * 0.62, H * 0.42, L * 0.2, 0, by + H * 0.62, L * 0.16, c, 0, 0, 0);
      b.box(W * 0.62, H * 0.42, L * 0.2, 0, by + H * 0.62, -L * 0.16, c, 0, 0, 0);
    }
    if (sp.horns) {
      b.box(0.07, 0.34, 0.07, -W * 0.3, by + H * 0.92, L * 0.5 + W * 0.15, 0xd8cfb8, 0, 0, 0.7);
      b.box(0.07, 0.34, 0.07, W * 0.3, by + H * 0.92, L * 0.5 + W * 0.15, 0xd8cfb8, 0, 0, -0.7);
    }
    if (sp.mane) b.box(0.1, 0.3, L * 0.3, 0, by + H * 0.62, L * 0.28, 0x3a2a1e);
    var m = b.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }));
    return m.geometry;
  };

  Q.Animals = function (scene, maxN) {
    this.max = maxN; this.list = []; this.n = 0; this._c = new THREE.Color();
    this.meshes = {};
    this.legMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 1, 0.1).translate(0, -0.5, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), 4 * maxN);
    this.legMesh.frustumCulled = false; this.legMesh.castShadow = true; scene.add(this.legMesh);
    this.loadMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.46, 0.56), new THREE.MeshLambertMaterial({ color: 0xffffff }), maxN);
    this.loadMesh.frustumCulled = false; this.loadMesh.castShadow = true; scene.add(this.loadMesh);
    this.scene = scene;
  };
  Q.Animals.prototype._meshFor = function (kind) {
    if (!this.meshes[kind]) {
      var m = new THREE.InstancedMesh(Q.bodyGeo(Q.SPECIES[kind]), new THREE.MeshLambertMaterial({ color: 0xffffff }), this.max);
      m.frustumCulled = false; m.castShadow = true; this.scene.add(m); this.meshes[kind] = m;
    }
    return this.meshes[kind];
  };
  Q.Animals.prototype.add = function (a) {
    var sp = Q.SPECIES[a.kind];
    var mesh = this._meshFor(a.kind);
    var idx = this.counts = (this.counts || {});
    idx[a.kind] = (idx[a.kind] || 0) + 1;
    var i = idx[a.kind] - 1;
    a.slot = i; a.mesh = mesh; a.sp = sp; a.index = this.n++;
    a.phase = a.phase || Math.random() * 6.28; a.scale = a.scale || 1; a.dist = a.dist || 0;
    mesh.setColorAt(i, this._c.setHex(a.color || sp.color));
    for (var k = 0; k < 4; k++) this.legMesh.setColorAt(4 * a.index + k, this._c.setHex(sp.legColor));
    var lc = (a.loadColor !== undefined) ? a.loadColor : Q.pick(Q.rng(this.n + 3), [0xb59b6a, 0x9a7f55, 0xc9b78e, 0x8a6f4a]);
    this.loadMesh.setColorAt(a.index, this._c.setHex(lc));
    this.list.push(a);
    return a;
  };
  Q.Animals.prototype.finalize = function () {
    var total = this.n;
    for (var k in this.meshes) {
      var m = this.meshes[k];
      m.count = (this.counts[k] || 0);
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    }
    this.legMesh.count = 4 * total; this.loadMesh.count = total;
    if (this.legMesh.instanceColor) this.legMesh.instanceColor.needsUpdate = true;
    if (this.loadMesh.instanceColor) this.loadMesh.instanceColor.needsUpdate = true;
    this.legMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.loadMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  };
  Q.Animals.prototype.update = function (dt, t) {
    var list = this.list, i, k;
    for (i = 0; i < list.length; i++) {
      var a = list[i], sp = a.sp, s = a.scale;
      if (!a.attached) a.phase += a.speed * dt * 2.6;
      var y = a.y + 0.025 * Math.abs(Math.sin(a.phase * 2)) * s;
      setM(_base, a.x, y, a.z, 0, a.ry, 0, s);
      a.mesh.setMatrixAt(a.slot, _base);
      // 四腿
      var sw = Math.sin(a.phase) * 0.55;
      var lx = sp.W * 0.32, lz = sp.L * 0.34, lh = sp.legH, lw = sp.W * 0.24;
      var offs = [[-lx, lz, sw], [lx, lz, -sw], [-lx, -lz, -sw], [lx, -lz, sw]];
      for (k = 0; k < 4; k++) {
        _e.set(offs[k][2], 0, 0, 'YXZ'); _q.setFromEuler(_e);
        _p.set(offs[k][0], lh, offs[k][1]); _s.set(lw, lh, lw);
        _loc.compose(_p, _q, _s);
        _out.multiplyMatrices(_base, _loc);
        this.legMesh.setMatrixAt(4 * a.index + k, _out);
      }
      // 驮包
      if (sp.load) {
        setM(_loc, 0, sp.legH + sp.H + 0.2 * sp.loadScale, 0, 0, 0, 0, sp.loadScale); _out.multiplyMatrices(_base, _loc);
        this.loadMesh.setMatrixAt(a.index, _out);
      } else {
        setM(_loc, 0, 0, 0, 0, 0, 0, 0); this.loadMesh.setMatrixAt(a.index, _loc);
      }
    }
    for (k in this.meshes) this.meshes[k].instanceMatrix.needsUpdate = true;
    this.legMesh.instanceMatrix.needsUpdate = true; this.loadMesh.instanceMatrix.needsUpdate = true;
  };

  /* ============ 车轿 ============ */
  Q.Vehicles = function (scene) { this.list = []; this.scene = scene; this.mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); };

  Q.Vehicles.prototype._wheel = function (r) {
    var b = new Q.Builder();
    b.add(Q.cyl(r, r, 0.14, 14), Q.mat(0, 0, 0, 0, 0, Math.PI / 2), 0x4a3a2a);
    b.add(Q.cyl(r * 0.78, r * 0.78, 0.16, 14), Q.mat(0, 0, 0, 0, 0, Math.PI / 2), 0x8a6a44);
    b.add(Q.cyl(r * 0.16, r * 0.16, 0.2, 8), Q.mat(0, 0, 0, 0, 0, Math.PI / 2), 0x3a2c1e);
    for (var k = 0; k < 3; k++) b.box(0.1, r * 1.9, 0.09, 0, 0, 0, 0x5a4630, 0, k * Math.PI / 3, 0);
    return b.mesh(this.mat).geometry;
  };

  Q.Vehicles.prototype.add = function (type, route, s0, dir, speed, opt) {
    opt = opt || {};
    var group = new THREE.Group(), b = new Q.Builder(), wheels = [], v = { type: type, route: route, s: s0, dir: dir, speed: speed, group: group, wheels: wheels, dist: 0, opt: opt };
    if (type === 'oxcart') {
      var aw = new THREE.CylinderGeometry(0.95, 0.95, 2.5, 10, 1, true, Math.PI / 2, Math.PI);
      aw.rotateX(Math.PI / 2);
      b.add(aw, Q.mat(0, 1.15, -0.25), 0xb39a60);
      aw.dispose();
      b.box(1.7, 0.18, 3.4, 0, 0.98, 0, 0x9a7a52);
      b.box(0.1, 0.4, 3.4, -0.84, 1.25, 0, 0x7a5a3c); b.box(0.1, 0.4, 3.4, 0.84, 1.25, 0, 0x7a5a3c);
      b.box(1.7, 0.4, 0.1, 0, 1.25, 1.68, 0x7a5a3c);
      b.box(1.9, 0.12, 0.12, 0, 1.0, 1.9, 0x6e5236);
      v.wheelR = 0.78;
      for (var s = -1; s <= 1; s += 2) {
        var wm = new THREE.Mesh(this._wheel(0.78), this.mat);
        wm.position.set(s * 0.98, 0.78, 0); wm.castShadow = true; group.add(wm); wheels.push({ mesh: wm, r: 0.78 });
      }
      v.hitch = { z: 2.55 };
    } else if (type === 'sedan') {
      b.box(0.95, 1.1, 1.05, 0, 1.32, 0, 0x7a3a2a);
      b.box(1.22, 0.14, 1.32, 0, 1.92, 0, 0x3f3028);
      b.box(0.8, 0.2, 0.9, 0, 2.08, 0, 0x4a382c);
      b.box(0.06, 0.2, 0.06, 0, 2.26, 0, 0xb08a3a);
      b.box(0.7, 0.6, 0.05, 0, 1.42, 0.54, 0xc9b78e);
      b.box(0.5, 0.08, 0.05, 0, 1.42, 0.56, 0x3a2a1c);
      b.box(0.09, 0.09, 3.5, -0.62, 1.42, 0, 0x6e4d33); b.box(0.09, 0.09, 3.5, 0.62, 1.42, 0, 0x6e4d33);
      v.bearers = [-1.25, 1.25];
    } else if (type === 'barrow') {
      b.box(0.9, 0.1, 1.7, 0, 0.62, 0, 0x9a7a52);
      b.box(0.08, 0.3, 1.7, -0.44, 0.8, 0, 0x7a5a3c); b.box(0.08, 0.3, 1.7, 0.44, 0.8, 0, 0x7a5a3c);
      b.box(0.07, 0.07, 1.5, -0.36, 0.7, -1.3, 0x6e5236, 0, -0.28, 0); b.box(0.07, 0.07, 1.5, 0.36, 0.7, -1.3, 0x6e5236, 0, -0.28, 0);
      b.box(0.5, 0.32, 0.6, 0, 0.85, 0.1, 0xb59b6a);
      b.box(0.5, 0.28, 0.5, 0, 0.83, -0.5, 0x8a6f4a);
      var wb = new THREE.Mesh(this._wheel(0.55), this.mat); wb.position.set(0, 0.55, 0.15); wb.castShadow = true; group.add(wb);
      wheels.push({ mesh: wb, r: 0.55 });
      v.pusher = { z: -2.0 };
    }
    var mesh = b.mesh(this.mat, true);
    group.add(mesh);
    this.scene.add(group);
    this.list.push(v);
    Q.counts.vehicles++;
    return v;
  };
  Q.Vehicles.prototype.update = function (dt) {
    var list = this.list, i;
    for (i = 0; i < list.length; i++) {
      var v = list[i];
      var ds = v.speed * dt;
      v.s += v.dir * ds;
      if (v.s > v.route.len) { v.s = v.route.len; v.dir = -1; }
      if (v.s < 0) { v.s = 0; v.dir = 1; }
      var p = v.route.at(v.s, {});
      v.x = p.x; v.z = p.z;
      v.y = Q.groundY(p.x, p.z);
      v.ry = Math.atan2(p.tx * v.dir, p.tz * v.dir);
      v.dist += ds;
      v.group.position.set(v.x, v.y, v.z);
      v.group.rotation.y = v.ry;
      for (var k = 0; k < v.wheels.length; k++) v.wheels[k].mesh.rotation.x = -v.dist / v.wheels[k].r;
    }
  };

  /* 静态坐姿人物（用于店铺内、柜台后），并入静态网格 */
  Q.buildSitter = function (sb, x, y, z, rot, robe, rnd) {
    var k = new Q.Kit(sb, Q.mat(x, y, z, 0, rot || 0, 0));
    k.box(0.42, 0.62, 0.32, 0, 0.32, 0, robe);
    k.box(0.13, 0.42, 0.5, -0.12, 0.2, 0.14, 0x4a443c);
    k.box(0.13, 0.42, 0.5, 0.12, 0.2, 0.14, 0x4a443c);
    k.box(0.09, 0.42, 0.11, -0.26, 0.5, 0.1, robe, 0, -0.7, 0);
    k.box(0.09, 0.42, 0.11, 0.26, 0.5, 0.1, robe, 0, -0.7, 0);
    k.box(0.25, 0.26, 0.25, 0, 0.76, 0, 0xd8b48c);
    k.box(0.29, 0.12, 0.29, 0, 0.92, 0, 0x2f2a24);
    Q.counts.people++;
  };
})();
