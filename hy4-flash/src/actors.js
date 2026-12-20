/* actors.js — instanced people and animals, plus carts, sedans and barrows */
(function () {
  'use strict';
  var H = window.H;
  var _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(),
    _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();

  function instanced(geo, cap, scene) {
    var m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: false }), cap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    scene.add(m);
    return m;
  }
  function put(mesh, i, x, y, z, sx, sy, sz, ry, rx, rz, color) {
    _e.set(rx || 0, ry || 0, rz || 0);
    _q.setFromEuler(_e);
    _p.set(x, y, z); _s.set(sx, sy, sz);
    _m.compose(_p, _q, _s);
    mesh.setMatrixAt(i, _m);
    if (color !== undefined) mesh.setColorAt(i, _c.set(color));
  }

  var ROBE = [0x6c7d8c, 0x8a7054, 0x9d8a6b, 0x60705b, 0x7a5a4c, 0xb0a48a, 0x505662, 0x8c5a3c, 0x6e5b6a, 0x9a6a5a, 0x7f8a6a];
  var SKIN = [0xd8b48c, 0xd1aa80, 0xdcb994];
  var HAT = [0x574b39, 0x6e5c42, 0x8b7b58];

  H.People = function (scene, cap) {
    this.cap = cap;
    this.peds = [];
    this.torso = instanced(H.UNIT_BOX, cap, scene);
    this.head = instanced(H.BLOB, cap, scene);
    this.hat = instanced(H.cyl(10), cap, scene);
    this.legA = instanced(H.UNIT_BOX, cap, scene);
    this.legB = instanced(H.UNIT_BOX, cap, scene);
    this.armA = instanced(H.UNIT_BOX, cap, scene);
    this.armB = instanced(H.UNIT_BOX, cap, scene);
    this.pole = instanced(H.UNIT_BOX, cap, scene);
    this.load = instanced(H.UNIT_BOX, cap, scene);
    this.parts = [this.torso, this.head, this.hat, this.legA, this.legB, this.armA, this.armB, this.pole, this.load];
  };
  H.People.prototype.add = function (p) {
    if (this.peds.length >= this.cap) return;
    p.index = this.peds.length;
    p.phase = Math.random() * 6.28;
    p.robe = ROBE[Math.floor(Math.random() * ROBE.length)];
    p.skin = SKIN[Math.floor(Math.random() * SKIN.length)];
    p.hatCol = HAT[Math.floor(Math.random() * HAT.length)];
    this.peds.push(p);
    H.counts.people++;
  };
  H.People.prototype.finalize = function () {
    for (var i = 0; i < this.parts.length; i++) this.parts[i].count = this.peds.length;
  };
  H.People.prototype.update = function (dt, t) {
    var peds = this.peds, i, p, ry, sw, a, b;
    for (i = 0; i < peds.length; i++) {
      p = peds[i];
      ry = Math.atan2(p.hx || 0, p.hz === undefined ? 1 : p.hz);
      var moving = p.moving === false ? 0 : 1;
      sw = Math.sin(t * p.rate * 2 + p.phase) * 0.55 * moving;
      var bob = Math.abs(Math.sin(t * p.rate * 2 + p.phase)) * 0.045 * moving;
      var x = p.x, y0 = p.y || 0, z = p.z;
      put(this.torso, i, x, y0 + 1.28 + bob, z, 0.64, 0.94, 0.38, ry, 0, 0, p.robe);
      put(this.head, i, x, y0 + 1.94 + bob, z, 0.42, 0.44, 0.42, ry, 0, 0, p.skin);
      put(this.hat, i, x, y0 + 2.12 + bob, z, p.hatKind === 0 ? 0.001 : 0.72,
        p.hatKind === 2 ? 0.34 : 0.18, p.hatKind === 0 ? 0.001 : 0.72, ry, 0, 0, p.hatCol);
      a = Math.sin(ry); b = Math.cos(ry);
      put(this.legA, i, x - b * 0.16 + a * 0, y0 + 0.56, z + a * 0.16 + b * 0, 0.16, 0.82, 0.18, ry, sw, 0, 0x4a443c);
      put(this.legB, i, x + b * 0.16, y0 + 0.56, z - a * 0.16, 0.16, 0.82, 0.18, ry, -sw, 0, 0x4a443c);
      put(this.armA, i, x - b * 0.4, y0 + 1.5 + bob, z + a * 0.4, 0.14, 0.68, 0.15, ry, -sw * 0.8, 0, p.robe);
      put(this.armB, i, x + b * 0.4, y0 + 1.5 + bob, z - a * 0.4, 0.14, 0.68, 0.15, ry, sw * 0.8, 0, p.robe);
      if (p.carry) {
        put(this.pole, i, x, y0 + 1.85, z, 0.09, 2.3, 0.09, ry, 0, Math.PI / 2, 0x6b5136);
        put(this.load, i, x - b * 1.0, y0 + 1.05, z + a * 1.0, 0.5, 0.5, 0.5, ry, 0, 0, 0xa88759);
        put(this.load, i, x + b * 1.0, y0 + 1.05, z - a * 1.0, 0.5, 0.5, 0.5, ry, 0, 0, 0xa88759);
      } else {
        put(this.pole, i, x, y0 - 20, z, 0.001, 0.001, 0.001, ry, 0, 0, 0);
        put(this.load, i, x, y0 - 20, z, 0.001, 0.001, 0.001, ry, 0, 0, 0);
      }
    }
    for (i = 0; i < this.parts.length; i++) this.parts[i].instanceMatrix.needsUpdate = true;
  };

  var KIND = {
    donkey: { len: 1.5, h: 0.7, w: 0.55, leg: 0.7, col: 0x8a7a68 },
    horse: { len: 1.8, h: 0.85, w: 0.6, leg: 0.95, col: 0x6d5541 },
    ox: { len: 2.1, h: 1.0, w: 0.8, leg: 0.85, col: 0x9a8870 },
    camel: { len: 2.2, h: 1.25, w: 0.8, leg: 1.5, col: 0xb09a72 },
    dog: { len: 0.75, h: 0.38, w: 0.3, leg: 0.4, col: 0x8a7862 },
    pig: { len: 0.95, h: 0.5, w: 0.45, leg: 0.38, col: 0xb08d7a }
  };
  H.SPECIES = KIND;

  H.Animals = function (scene, cap) {
    this.list = [];
    this.body = instanced(H.BLOB, cap, scene);
    this.head = instanced(H.BLOB, cap, scene);
    this.legs = instanced(H.UNIT_BOX, cap * 4, scene);
    this.load = instanced(H.UNIT_BOX, cap, scene);
    this.parts = [this.body, this.head, this.legs, this.load];
  };
  H.Animals.prototype.add = function (a) {
    a.index = this.list.length;
    a.phase = Math.random() * 6.28;
    a.rate = a.rate || 2.2;
    this.list.push(a);
    H.counts.animals++;
  };
  H.Animals.prototype.finalize = function () {
    this.body.count = this.list.length; this.head.count = this.list.length;
    this.legs.count = this.list.length * 4; this.load.count = this.list.length;
  };
  H.Animals.prototype.update = function (dt, t) {
    var list = this.list, i, k, a, sp, ry, sw, bx, bz;
    for (i = 0; i < list.length; i++) {
      a = list[i]; sp = KIND[a.kind] || KIND.donkey;
      ry = Math.atan2(a.hx || 0, a.hz === undefined ? 1 : a.hz);
      bx = Math.sin(ry); bz = Math.cos(ry);
      var y = a.y || 0;
      put(this.body, i, a.x, y + sp.leg + sp.h * 0.4, a.z, sp.w, sp.h, sp.len, ry, 0, 0, sp.col);
      put(this.head, i, a.x + bz * sp.len * 0.52, y + sp.leg + sp.h * 0.85, a.z + bx * sp.len * 0.52,
        sp.w * 0.65, sp.h * 0.62, sp.w * 0.75, ry, 0, 0, sp.col);
      sw = Math.sin(t * a.rate + a.phase) * 0.45;
      for (k = 0; k < 4; k++) {
        var side = k % 2 ? 1 : -1, front = k < 2 ? 1 : -1;
        var lx = a.x + side * bx * sp.w * 0.32 + front * bz * sp.len * 0.33;
        var lz = a.z - side * bz * sp.w * 0.32 + front * bx * sp.len * 0.33;
        put(this.legs, i * 4 + k, lx, y + sp.leg * 0.5, lz, 0.13, sp.leg, 0.13, ry,
          (front ? sw : -sw) * (side > 0 ? 1 : -1), 0, 0x514335);
      }
      if (a.load) {
        put(this.load, i, a.x, y + sp.leg + sp.h * 0.95, a.z, sp.w * 0.9, 0.5, sp.len * 0.55, ry, 0, 0, 0xa5885c);
      } else put(this.load, i, a.x, y - 20, a.z, 0.001, 0.001, 0.001, ry, 0, 0, 0);
    }
    for (i = 0; i < this.parts.length; i++) this.parts[i].instanceMatrix.needsUpdate = true;
  };

  function wheel(r, spoke) {
    var g = new THREE.Group();
    var rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.09, 5, 14), new THREE.MeshLambertMaterial({ color: 0x6b4d31 }));
    rim.rotation.y = Math.PI / 2; g.add(rim);
    for (var i = 0; i < spoke; i++) {
      var a = i / spoke * Math.PI * 2;
      var s = new THREE.Mesh(H.UNIT_BOX, new THREE.MeshLambertMaterial({ color: 0x7d5c3a }));
      s.scale.set(0.08, r * 2, 0.08); s.rotation.z = -a; g.add(s);
    }
    return g;
  }

  H.Vehicles = function (scene) {
    this.list = []; this.scene = scene;
  };
  H.Vehicles.prototype.add = function (type, route, s0, dir, speed, opt) {
    opt = opt || {};
    var g = new THREE.Group(), wheels = [], mat = new THREE.MeshLambertMaterial({ color: 0x8b7049 });
    function box(w, h, d, x, y, z, col) {
      var m = new THREE.Mesh(H.UNIT_BOX, new THREE.MeshLambertMaterial({ color: col || 0x8b7049 }));
      m.scale.set(w, h, d); m.position.set(x, y, z); g.add(m); return m;
    }
    if (type === 'oxcart') {
      box(2.6, 0.25, 3.8, 0, 1.05, 0, 0x8a6b43);
      box(2.5, 1.5, 2.2, 0, 1.9, -0.4, 0xb7a070);
      box(2.9, 0.22, 2.6, 0, 2.75, -0.4, 0x5c5447);
      for (var s = -1; s <= 1; s += 2) {
        var w = wheel(0.95, 8); w.position.set(s * 1.45, 0.95, 0.5); g.add(w); wheels.push(w);
      }
    } else if (type === 'sedan') {
      box(1.7, 2.1, 1.5, 0, 1.4, 0, 0x9d6a4a);
      box(1.9, 0.25, 1.7, 0, 2.55, 0, 0x5d4a38);
      box(0.15, 0.15, 4.6, -0.85, 1.95, 0, 0x6e5134);
      box(0.15, 0.15, 4.6, 0.85, 1.95, 0, 0x6e5134);
    } else {
      box(2.0, 0.18, 1.4, 0, 1.05, 0, 0x8a6b43);
      var w2 = wheel(1.05, 10); w2.position.set(0, 1.05, 0); g.add(w2); wheels.push(w2);
      box(0.5, 0.45, 0.6, -0.75, 1.35, 0, 0xa98a60);
      box(0.5, 0.45, 0.6, 0.75, 1.35, 0, 0xa98a60);
    }
    this.scene.add(g);
    var v = { type: type, route: route, s: s0, dir: dir, speed: speed, g: g, wheels: wheels, x: 0, z: 0, hx: 0, hz: 1 };
    this.list.push(v);
    H.counts.vehicles++;
    return v;
  };
  H.Vehicles.prototype.update = function (dt, t) {
    for (var i = 0; i < this.list.length; i++) {
      var v = this.list[i], pt = v.route.at(v.s);
      v.s += v.speed * v.dir * dt;
      if (v.s > v.route.total || v.s < 0) v.dir *= -1;
      v.x = pt.x; v.z = pt.z; v.hx = pt.hx * v.dir; v.hz = pt.hz * v.dir;
      v.g.position.set(v.x, H.groundY(v.x, v.z), v.z);
      v.g.rotation.y = Math.atan2(v.hx, v.hz);
      for (var k = 0; k < v.wheels.length; k++) v.wheels[k].rotation.x -= dt * v.speed * v.dir * 1.1;
    }
  };
})();
