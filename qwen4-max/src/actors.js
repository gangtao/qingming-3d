/* Qwen4-Max · actors: instanced pedestrians, animals, vehicles. */
(function () {
  'use strict';
  var W = window.W;
  var dummy = new THREE.Object3D();
  var ROBE = [0x8a7350, 0x9c8256, 0x6b5a40, 0x7a6a4e, 0x5f6b52, 0x8f7a5a, 0x6e5a3d, 0xa5926a];
  var SKIN = 0xc9a877;

  function imesh(geo, mat, n, scene) {
    var m = new THREE.InstancedMesh(geo, mat, n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.castShadow = true; m.frustumCulled = false;
    scene.add(m); return m;
  }

  W.People = function (scene, cap) {
    this.cap = cap; this.peds = [];
    var lamb = new THREE.MeshLambertMaterial({ vertexColors: false });
    this.torso = imesh(new THREE.BoxGeometry(0.42, 0.62, 0.26), new THREE.MeshLambertMaterial(), cap, scene);
    this.head = imesh(new THREE.SphereGeometry(0.16, 6, 5), new THREE.MeshLambertMaterial(), cap, scene);
    this.hat = imesh(new THREE.ConeGeometry(0.26, 0.18, 7), new THREE.MeshLambertMaterial(), cap, scene);
    this.legL = imesh(new THREE.BoxGeometry(0.13, 0.5, 0.15), new THREE.MeshLambertMaterial(), cap, scene);
    this.legR = imesh(new THREE.BoxGeometry(0.13, 0.5, 0.15), new THREE.MeshLambertMaterial(), cap, scene);
    this.armL = imesh(new THREE.BoxGeometry(0.11, 0.44, 0.13), new THREE.MeshLambertMaterial(), cap, scene);
    this.armR = imesh(new THREE.BoxGeometry(0.11, 0.44, 0.13), new THREE.MeshLambertMaterial(), cap, scene);
    this.pole = imesh(new THREE.BoxGeometry(1.5, 0.06, 0.06), new THREE.MeshLambertMaterial(), cap, scene);
    this.basket = imesh(new THREE.CylinderGeometry(0.16, 0.13, 0.22, 6), new THREE.MeshLambertMaterial(), cap * 2, scene);
    this.parts = [this.torso, this.head, this.hat, this.legL, this.legR, this.armL, this.armR, this.pole];
    this._c = new THREE.Color();
  };
  W.People.prototype.add = function (p) {
    p.idx = this.peds.length; p.index = p.idx; this.peds.push(p);
    p.phase = Math.random() * 6.28; p.slow = 1; p.lat = p.lat || 0;
    var r = W.rng((p.idx * 31 + 7) >>> 0);
    p.robe = W.pick(r, ROBE); p.hatType = p.hatType != null ? p.hatType : (r() > 0.55 ? 1 : (r() > 0.5 ? 2 : 0));
    p.carry = p.carry || (r() > 0.82 ? 'pole' : (r() > 0.7 ? 'basket' : null));
    W.counts.people += 1;
    return p;
  };
  W.People.prototype.finalize = function () {
    var n = this.peds.length;
    this.parts.forEach(function (m) { m.count = n; });
    this.basket.count = n * 2;
    for (var i = 0; i < n; i++) {
      var p = this.peds[i];
      this._c.setHex(p.robe);
      this.torso.setColorAt(i, this._c);
      this.armL.setColorAt(i, this._c); this.armR.setColorAt(i, this._c);
      this._c.setHex(0x4a3f30); this.legL.setColorAt(i, this._c); this.legR.setColorAt(i, this._c);
      this._c.setHex(SKIN); this.head.setColorAt(i, this._c);
      this._c.setHex(p.hatType === 2 ? 0xb29260 : 0x3a3226); this.hat.setColorAt(i, this._c);
      this._c.setHex(0x7a5c3c); this.pole.setColorAt(i, this._c);
      this._c.setHex(0x9c8256); this.basket.setColorAt(i * 2, this._c); this.basket.setColorAt(i * 2 + 1, this._c);
    }
    this.parts.forEach(function (m) { if (m.instanceColor) m.instanceColor.needsUpdate = true; });
    if (this.basket.instanceColor) this.basket.instanceColor.needsUpdate = true;
  };
  W.People.prototype.update = function (dt, t) {
    var n = this.peds.length;
    for (var i = 0; i < n; i++) {
      var p = this.peds[i];
      var yaw = Math.atan2(p.hx, p.hz);
      var moving = p.moving !== false && !p.seated;
      var swing = moving ? Math.sin(p.phase + p.s * 3.2) * 0.5 * (p.slow > 0.05 ? 1 : 0.1) : 0;
      var bob = moving ? Math.abs(Math.cos(p.phase + p.s * 3.2)) * 0.05 : 0;
      var gy = p.y || 0;
      /* torso */
      dummy.position.set(p.x, gy + 0.95 + bob, p.z); dummy.rotation.set(0, yaw, 0); dummy.scale.set(1, 1, 1);
      dummy.updateMatrix(); this.torso.setMatrixAt(i, dummy.matrix);
      /* head */
      dummy.position.set(p.x, gy + 1.42 + bob, p.z); dummy.updateMatrix(); this.head.setMatrixAt(i, dummy.matrix);
      /* hat */
      var hs = p.hatType === 0 ? 0.001 : (p.hatType === 2 ? 1.35 : 1);
      dummy.position.set(p.x, gy + 1.56 + bob, p.z); dummy.scale.set(hs, hs, hs); dummy.updateMatrix(); this.hat.setMatrixAt(i, dummy.matrix);
      dummy.scale.set(1, 1, 1);
      /* legs */
      var fx = Math.sin(yaw), fz = Math.cos(yaw), sx = Math.cos(yaw), sz = -Math.sin(yaw);
      dummy.rotation.set(swing, yaw, 0);
      dummy.position.set(p.x + sx * 0.1 + fx * swing * 0.2, gy + 0.5, p.z + sz * 0.1 + fz * swing * 0.2);
      dummy.updateMatrix(); this.legL.setMatrixAt(i, dummy.matrix);
      dummy.rotation.set(-swing, yaw, 0);
      dummy.position.set(p.x - sx * 0.1 - fx * swing * 0.2, gy + 0.5, p.z - sz * 0.1 - fz * swing * 0.2);
      dummy.updateMatrix(); this.legR.setMatrixAt(i, dummy.matrix);
      /* arms */
      var aswing = p.carry === 'pole' ? 0.15 : -swing * 0.7;
      dummy.rotation.set(aswing, yaw, 0);
      dummy.position.set(p.x + sx * 0.27, gy + 1.05 + bob, p.z + sz * 0.27); dummy.updateMatrix(); this.armL.setMatrixAt(i, dummy.matrix);
      dummy.rotation.set(p.carry === 'pole' ? 0.15 : swing * 0.7, yaw, 0);
      dummy.position.set(p.x - sx * 0.27, gy + 1.05 + bob, p.z - sz * 0.27); dummy.updateMatrix(); this.armR.setMatrixAt(i, dummy.matrix);
      /* pole + baskets */
      if (p.carry === 'pole') {
        dummy.rotation.set(0, yaw, 0); dummy.position.set(p.x, gy + 1.32 + bob, p.z); dummy.scale.set(1, 1, 1);
        dummy.updateMatrix(); this.pole.setMatrixAt(i, dummy.matrix);
        dummy.position.set(p.x + fx * 0.7, gy + 1.1 + bob, p.z + fz * 0.7); dummy.updateMatrix(); this.basket.setMatrixAt(i * 2, dummy.matrix);
        dummy.position.set(p.x - fx * 0.7, gy + 1.1 + bob, p.z - fz * 0.7); dummy.updateMatrix(); this.basket.setMatrixAt(i * 2 + 1, dummy.matrix);
      } else {
        dummy.scale.set(0.001, 0.001, 0.001); dummy.position.set(p.x, gy, p.z); dummy.updateMatrix();
        this.pole.setMatrixAt(i, dummy.matrix);
        if (p.carry === 'basket') {
          dummy.scale.set(1, 1, 1); dummy.position.set(p.x - fx * 0.3, gy + 0.9, p.z - fz * 0.3); dummy.updateMatrix();
          this.basket.setMatrixAt(i * 2, dummy.matrix);
          dummy.scale.set(0.001, 0.001, 0.001); dummy.updateMatrix(); this.basket.setMatrixAt(i * 2 + 1, dummy.matrix);
        } else {
          dummy.updateMatrix(); this.basket.setMatrixAt(i * 2, dummy.matrix); this.basket.setMatrixAt(i * 2 + 1, dummy.matrix);
        }
      }
    }
    this.parts.forEach(function (m) { m.instanceMatrix.needsUpdate = true; });
    this.basket.instanceMatrix.needsUpdate = true;
  };

  /* ---- animals ---- */
  W.SPECIES = {
    donkey: { body: [0.9, 0.5, 0.36], col: 0x7a6a4e, h: 0.85, speed: 1.5 },
    horse: { body: [1.1, 0.6, 0.4], col: 0x6b5a40, h: 1.0, speed: 2.0 },
    ox: { body: [1.2, 0.65, 0.46], col: 0x5f4e38, h: 0.9, speed: 1.0 },
    camel: { body: [1.3, 0.7, 0.44], col: 0xa5926a, h: 1.3, speed: 1.3 },
    pig: { body: [0.6, 0.36, 0.3], col: 0x9c8256, h: 0.4, speed: 0.9 },
    dog: { body: [0.5, 0.28, 0.22], col: 0x8a7350, h: 0.35, speed: 1.8 }
  };
  W.Animals = function (scene, cap) {
    this.list = []; this.meshes = {}; this.cap = cap;
    var self = this;
    Object.keys(W.SPECIES).forEach(function (k) {
      var sp = W.SPECIES[k];
      self.meshes[k] = {
        body: imesh(new THREE.BoxGeometry(sp.body[0], sp.body[1], sp.body[2]), new THREE.MeshLambertMaterial({ color: sp.col }), cap, scene),
        head: imesh(new THREE.BoxGeometry(0.3, 0.3, 0.26), new THREE.MeshLambertMaterial({ color: sp.col }), cap, scene),
        leg: imesh(new THREE.BoxGeometry(0.1, sp.h, 0.1), new THREE.MeshLambertMaterial({ color: 0x4a3f30 }), cap * 4, scene),
        load: imesh(new THREE.BoxGeometry(0.5, 0.35, 0.4), new THREE.MeshLambertMaterial({ color: 0x9c8256 }), cap, scene)
      };
    });
  };
  W.Animals.prototype.add = function (a) {
    a.idx = this.list.length; this.list.push(a);
    a.phase = Math.random() * 6.28; a.slow = 1; a.lat = a.lat || 0;
    W.counts.animals += 1; return a;
  };
  W.Animals.prototype.finalize = function () {
    var byKind = {};
    this.list.forEach(function (a) { (byKind[a.kind] = byKind[a.kind] || []).push(a); });
    var self = this;
    Object.keys(this.meshes).forEach(function (k) {
      var arr = byKind[k] || [], mm = self.meshes[k];
      mm.body.count = arr.length; mm.head.count = arr.length; mm.load.count = arr.length; mm.leg.count = arr.length * 4;
      arr.forEach(function (a, i) { a._li = i; });
    });
    this._byKind = byKind;
  };
  W.Animals.prototype.update = function (dt, t) {
    var self = this;
    Object.keys(this._byKind).forEach(function (k) {
      var arr = self._byKind[k], mm = self.meshes[k], sp = W.SPECIES[k];
      for (var i = 0; i < arr.length; i++) {
        var a = arr[i], yaw = Math.atan2(a.hx, a.hz);
        var swing = Math.sin(a.phase + a.s * 2.6) * 0.4 * (a.slow > 0.05 ? 1 : 0.1);
        var gy = a.y || 0, bob = Math.abs(Math.cos(a.phase + a.s * 2.6)) * 0.03;
        dummy.rotation.set(0, yaw, 0); dummy.scale.set(1, 1, 1);
        dummy.position.set(a.x, gy + sp.h + sp.body[1] / 2 + bob, a.z); dummy.updateMatrix(); mm.body.setMatrixAt(i, dummy.matrix);
        var fx = Math.sin(yaw), fz = Math.cos(yaw);
        dummy.position.set(a.x + fx * (sp.body[0] / 2 + 0.15), gy + sp.h + sp.body[1] * 0.7, a.z + fz * (sp.body[0] / 2 + 0.15));
        dummy.updateMatrix(); mm.head.setMatrixAt(i, dummy.matrix);
        var sx = Math.cos(yaw), sz = -Math.sin(yaw);
        for (var l = 0; l < 4; l++) {
          var lx = (l < 2 ? 1 : -1) * sp.body[0] * 0.35, lz = (l % 2 ? 1 : -1) * sp.body[2] * 0.4;
          var sw = (l % 2 ? swing : -swing);
          dummy.rotation.set(sw, yaw, 0);
          dummy.position.set(a.x + fx * lx + sx * lz, gy + sp.h / 2, a.z + fz * lx + sz * lz);
          dummy.updateMatrix(); mm.leg.setMatrixAt(i * 4 + l, dummy.matrix);
        }
        dummy.rotation.set(0, yaw, 0);
        if (a.load) { dummy.scale.set(1, 1, 1); dummy.position.set(a.x, gy + sp.h + sp.body[1] + 0.2, a.z); }
        else dummy.scale.set(0.001, 0.001, 0.001);
        dummy.updateMatrix(); mm.load.setMatrixAt(i, dummy.matrix);
      }
      mm.body.instanceMatrix.needsUpdate = true; mm.head.instanceMatrix.needsUpdate = true;
      mm.leg.instanceMatrix.needsUpdate = true; mm.load.instanceMatrix.needsUpdate = true;
    });
  };

  /* ---- vehicles ---- */
  W.Vehicles = function (scene, cap) {
    this.list = []; this.cap = cap;
    this.body = imesh(new THREE.BoxGeometry(1.8, 1.0, 1.1), new THREE.MeshLambertMaterial({ color: 0x8a6f4a }), cap, scene);
    this.canopy = imesh(new THREE.BoxGeometry(2.0, 0.15, 1.3), new THREE.MeshLambertMaterial({ color: 0xc4a974 }), cap, scene);
    this.wheel = imesh(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 10), new THREE.MeshLambertMaterial({ color: 0x5f4630 }), cap * 2, scene);
    this.pole = imesh(new THREE.BoxGeometry(2.4, 0.08, 0.08), new THREE.MeshLambertMaterial({ color: 0x6b4f33 }), cap * 2, scene);
  };
  W.Vehicles.prototype.add = function (v) {
    v.idx = this.list.length; this.list.push(v); v.phase = 0; W.counts.vehicles += 1; return v;
  };
  W.Vehicles.prototype.finalize = function () {
    var n = this.list.length;
    this.body.count = n; this.canopy.count = n; this.wheel.count = n * 2; this.pole.count = n * 2;
  };
  W.Vehicles.prototype.update = function (dt, t) {
    for (var i = 0; i < this.list.length; i++) {
      var v = this.list[i], yaw = Math.atan2(v.hx, v.hz);
      var fx = Math.sin(yaw), fz = Math.cos(yaw), sx = Math.cos(yaw), sz = -Math.sin(yaw);
      var gy = v.y || 0;
      v.phase += v.speed * dt * 2.2;
      var isSedan = v.type === 'sedan', isBarrow = v.type === 'barrow';
      dummy.rotation.set(0, yaw, 0); dummy.scale.set(1, 1, 1);
      dummy.position.set(v.x, gy + (isSedan ? 1.0 : 0.9), v.z); dummy.updateMatrix(); this.body.setMatrixAt(i, dummy.matrix);
      if (isSedan) { dummy.position.set(v.x, gy + 1.75, v.z); dummy.scale.set(0.8, 1, 0.8); }
      else if (isBarrow) dummy.scale.set(0.001, 0.001, 0.001);
      else { dummy.position.set(v.x, gy + 1.7, v.z); dummy.scale.set(1, 1, 1); }
      dummy.updateMatrix(); this.canopy.setMatrixAt(i, dummy.matrix); dummy.scale.set(1, 1, 1);
      /* wheels */
      var wr = isBarrow ? 0.6 : 0.5;
      for (var w = 0; w < 2; w++) {
        var off = isBarrow ? 0 : (w ? 0.6 : -0.6);
        dummy.rotation.set(0, yaw, Math.PI / 2);
        dummy.rotateX(v.phase);
        dummy.position.set(v.x + sx * off, gy + wr, v.z + sz * off);
        dummy.scale.set(isBarrow ? 1.2 : 1, 1, isBarrow ? 1.2 : 1);
        dummy.updateMatrix(); this.wheel.setMatrixAt(i * 2 + w, dummy.matrix);
        if (isBarrow && w === 1) { dummy.scale.set(0.001, 0.001, 0.001); dummy.updateMatrix(); this.wheel.setMatrixAt(i * 2 + 1, dummy.matrix); }
      }
      dummy.scale.set(1, 1, 1);
      /* shafts / sedan poles */
      for (var p = 0; p < 2; p++) {
        var po = (p ? 0.4 : -0.4);
        dummy.rotation.set(0, yaw, 0);
        dummy.position.set(v.x + fx * 1.4 + sx * po, gy + 0.8, v.z + fz * 1.4 + sz * po);
        dummy.updateMatrix(); this.pole.setMatrixAt(i * 2 + p, dummy.matrix);
      }
    }
    this.body.instanceMatrix.needsUpdate = true; this.canopy.instanceMatrix.needsUpdate = true;
    this.wheel.instanceMatrix.needsUpdate = true; this.pole.instanceMatrix.needsUpdate = true;
  };

  W.buildSitter = function (batch, x, z, ry) {
    var c = Math.cos(ry), sn = Math.sin(ry);
    batch.box(0.4, 0.5, 0.3, x, 0.55, z, 0x8a7350, ry);
    batch.blob(0.3, 0.3, 0.3, x, 0.95, z, SKIN);
    batch.box(0.5, 0.12, 0.5, x, 0.25, z, 0x6b4f33, ry);
  };
})();