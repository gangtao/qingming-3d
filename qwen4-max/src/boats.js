/* Qwen4-Max · boats: 汴河漕船 with upturned hull, mat awning, 舵楼, lowering 人字桅,
 * sculling oar with visible rowers, tow ropes + bank trackers, moored boats. */
(function () {
  'use strict';
  var W = window.W;

  function hullMesh(L, B) {
    var b = new W.Batch();
    /* main hull */
    b.box(L * 0.72, 0.7, B, 0, 0.45, 0, 0x6b4f33);
    /* upturned bow & stern */
    b.box(L * 0.2, 0.5, B * 0.8, L * 0.42, 0.75, 0, 0x7a5c3c, 0, 0, -0.4);
    b.box(L * 0.2, 0.5, B * 0.8, -L * 0.42, 0.75, 0, 0x7a5c3c, 0, 0, 0.4);
    /* deck */
    b.box(L * 0.7, 0.12, B * 0.9, 0, 0.85, 0, 0x8a6f4a);
    /* arched mat awning */
    var aw = new THREE.CylinderGeometry(B * 0.5, B * 0.5, L * 0.4, 8, 1, false, 0, Math.PI);
    aw.rotateZ(Math.PI / 2); aw.rotateY(Math.PI / 2);
    b.add(aw, W.mat(0, 0.95, 0, 0, 1, 0.7, 1), 0x9c8256);
    /* 舵楼 stern cabin */
    b.box(L * 0.16, 0.8, B * 0.7, -L * 0.3, 1.3, 0, 0x8a7350);
    b.box(L * 0.18, 0.12, B * 0.8, -L * 0.3, 1.75, 0, 0x4a463f);
    var g = b.geometry();
    return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
  }

  function rowerMesh() {
    var b = new W.Batch();
    b.box(0.36, 0.55, 0.24, 0, 0.75, 0, 0x6e5a3d);
    b.blob(0.28, 0.28, 0.28, 0, 1.15, 0, 0xc9a877);
    b.box(0.5, 0.1, 0.5, 0, 1.28, 0, 0xb29260);
    b.box(0.1, 0.4, 0.1, 0.2, 0.85, 0.1, 0x6e5a3d, 0, 0.5, 0);
    return new THREE.Mesh(b.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  }

  W.Boats = function (scene) {
    this.list = []; this.scene = scene;
    this._ropeMat = new THREE.LineBasicMaterial({ color: 0x5f4630 });
  };
  W.Boats.prototype.add = function (o) {
    var b = {
      x: o.x, z: o.z, dir: o.dir || 1, speed: o.speed || 1.2,
      xmin: o.xmin, xmax: o.xmax, latFrac: o.latFrac || 0,
      towed: !!o.towed, moored: !!o.moored, rowed: o.rowed !== false && !o.towed, trackers: [],
      mastAngle: 0, phase: Math.random() * 6.28, bob: Math.random() * 6.28,
      L: o.L || 12, B: o.B || 3
    };
    var grp = new THREE.Group();
    var hull = hullMesh(b.L, b.B); hull.castShadow = true; grp.add(hull);
    /* mast pivot (人字桅) */
    var mast = new THREE.Group(); mast.position.set(b.L * 0.1, 0.9, 0);
    var mb = new W.Batch();
    mb.box(0.16, 5.2, 0.16, -0.5, 2.6, 0, 0x5f4630, 0, 0, 0.18);
    mb.box(0.16, 5.2, 0.16, 0.5, 2.6, 0, 0x5f4630, 0, 0, -0.18);
    mb.box(0.12, 0.12, 3.4, 0, 4.6, 0, 0x5f4630);
    var mastMesh = new THREE.Mesh(mb.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
    mast.add(mastMesh); grp.add(mast); b.mast = mast;
    /* rudder */
    var rud = new THREE.Group(); rud.position.set(-b.L * 0.45, 0.4, 0);
    var rb = new W.Batch(); rb.box(0.14, 1.6, 0.7, 0, -0.4, 0, 0x5f4630);
    rud.add(new THREE.Mesh(rb.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true })));
    grp.add(rud); b.rudder = rud;
    /* sculling oar + rowers */
    if (b.rowed) {
      var oarG = new THREE.Group(); oarG.position.set(-b.L * 0.34, 1.0, 0);
      var ob = new W.Batch(); ob.box(3.4, 0.1, 0.2, -1.4, 0, 0, 0x7a5c3c);
      oarG.add(new THREE.Mesh(ob.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true })));
      var r1 = rowerMesh(); r1.position.set(0.3, 0, 0.5); oarG.add(r1);
      var r2 = rowerMesh(); r2.position.set(0.3, 0, -0.5); oarG.add(r2);
      grp.add(oarG); b.oar = oarG;
      W.counts.people += 2;
    }
    if (b.towed) {
      var geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
      b.rope = new THREE.Line(geo, this._ropeMat); this.scene.add(b.rope);
      b.trackers = Array.from({ length: o.trackers || 3 });
    }
    if (b.moored) {
      var mg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
      b.mooring = new THREE.Line(mg, this._ropeMat); this.scene.add(b.mooring);
    }
    grp.position.set(b.x, W.RIVER.y, b.z);
    this.scene.add(grp); b.grp = grp;
    this.list.push(b); W.counts.boats += 1;
    return b;
  };
  W.Boats.prototype.update = function (dt, t) {
    for (var i = 0; i < this.list.length; i++) {
      var b = this.list[i];
      if (!b.moored) {
        /* rowing pulses: speed modulated by oar phase so each stroke pushes the boat */
        var stroke = b.rowed ? (0.65 + 0.5 * Math.max(0, Math.sin(b.phase))) : 1;
        b.x += b.dir * b.speed * stroke * dt;
        if (b.x > b.xmax) { b.x = b.xmax; b.dir = -1; }
        if (b.x < b.xmin) { b.x = b.xmin; b.dir = 1; }
        b.phase += dt * (b.rowed ? 2.4 : 1.2);
      }
      var rz = W.riverZ(b.x), rw = W.riverW(b.x);
      b.z = rz + b.latFrac * rw * 0.32;
      var dzdx = (W.riverZ(b.x + 2) - W.riverZ(b.x - 2)) / 4;
      var yaw = Math.atan2(dzdx, 1) + (b.dir < 0 ? Math.PI : 0);
      var bobY = Math.sin(t * 1.3 + b.bob) * 0.08;
      var roll = Math.sin(t * 0.9 + b.bob) * 0.03;
      b.grp.position.set(b.x, W.RIVER.y + bobY, b.z);
      b.grp.rotation.set(roll, yaw, Math.sin(t * 1.1 + b.bob) * 0.02);
      /* mast lowers before the bridge, rises after */
      var nearBridge = b.x > 440 && b.x < 600;
      var target = nearBridge ? 1.35 : 0;
      b.mastAngle += (target - b.mastAngle) * Math.min(1, dt * 3);
      b.mast.rotation.z = b.mastAngle * (b.dir < 0 ? -1 : 1);
      b.rudder.rotation.y = Math.sin(t * 0.7 + b.bob) * 0.2;
      if (b.oar) b.oar.rotation.y = Math.sin(b.phase) * 0.45;
      if (b.rope) {
        var pos = b.rope.geometry.attributes.position;
        var bowX = b.x + b.dir * b.L * 0.45;
        pos.setXYZ(0, bowX, W.RIVER.y + 0.8, b.z);
        var tx = b.x + b.dir * (b.L * 0.5 + 8);
        var tz = W.riverZ(tx) + W.riverW(tx) / 2 + 3.5;
        pos.setXYZ(1, tx, 1.2, tz);
        pos.needsUpdate = true;
        b._trackerBase = { x: tx, z: tz, dir: b.dir };
      }
      if (b.mooring) {
        var mp = b.mooring.geometry.attributes.position;
        mp.setXYZ(0, b.x, W.RIVER.y + 0.7, b.z);
        var bankZ = W.riverZ(b.x) + (b.latFrac >= 0 ? 1 : -1) * (W.riverW(b.x) / 2 + 2);
        mp.setXYZ(1, b.x + 2, 0.6, bankZ);
        mp.needsUpdate = true;
      }
    }
  };
})();