/* 05-boats.js — 汴河漕船：船身放样、席篷、舵楼、人字桅（可放倒）、橹、纤绳 */
(function () {
  'use strict';
  var Q = window.Q;

  function hullGeometry(L, B, depth) {
    var n = 14, pos = [], idx = [], i, k;
    for (i = 0; i <= n; i++) {
      var t = i / n, z = -L / 2 + L * t;
      var taper = Math.pow(Math.abs(t - 0.5) * 2, 2.4);
      var hw = B / 2 * (1 - 0.8 * taper) + 0.06;
      var deck = 0.9 + 0.62 * taper;
      var bot = 0.9 - depth * (1 - 0.3 * taper);
      pos.push(-hw, deck, z, -hw * 0.74, bot + 0.14, z, 0, bot, z, hw * 0.74, bot + 0.14, z, hw, deck, z);
    }
    for (i = 0; i < n; i++) {
      for (k = 0; k < 4; k++) {
        var a = i * 5 + k, b = a + 1, c = a + 5, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    // 封住船尾与船头
    idx.push(0, 1, 2, 0, 2, 3, 0, 3, 4);
    var e = n * 5;
    idx.push(e, e + 1, e + 2, e, e + 2, e + 3, e, e + 3, e + 4);
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  Q.Boats = function (scene) {
    this.scene = scene; this.list = [];
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  };

  Q.Boats.prototype.add = function (o) {
    var L = o.L || 17, B = o.B || 4.8, depth = 0.95;
    var group = new THREE.Group();
    var b = new Q.Builder();
    var hull = hullGeometry(L, B, depth);
    b.add(hull, null, o.hull || 0x7a5a3c);
    hull.dispose();
    // 船板
    b.box(B * 0.78, 0.12, L * 0.8, 0, 0.92, 0, 0xa17f55);
    // 舷边护木
    for (var s = -1; s <= 1; s += 2) {
      b.box(0.16, 0.22, L * 0.72, s * B * 0.44, 1.02, 0, 0x5f452c);
    }
    // 拱形席篷（两段）
    var aw = new THREE.CylinderGeometry(B * 0.42, B * 0.42, 5.2, 10, 1, true, Math.PI / 2, Math.PI);
    aw.rotateX(Math.PI / 2);
    b.add(aw, Q.mat(0, 1.28, -0.2, 0, 0, 0, 1, 0.82, 1), 0xb59c66);
    aw.dispose();
    // 篷架横骨
    for (var i = 0; i < 5; i++) {
      b.box(B * 0.86, 0.1, 0.12, 0, 1.3, -2.5 + i * 1.15, 0x6b5438);
    }
    // 舵楼（船尾小屋）
    b.box(2.7, 1.55, 2.9, 0, 1.78, -L / 2 + 2.3, 0x8a6844);
    b.box(3.05, 0.16, 3.25, 0, 2.62, -L / 2 + 2.3, 0x4f4b45);
    b.box(2.6, 0.2, 0.22, 0, 2.78, -L / 2 + 2.3, 0x3b3833);
    b.box(1.5, 0.8, 0.08, 0, 1.9, -L / 2 + 3.78, 0x2f2318);
    // 船头绞盘与缆桩
    b.box(1.1, 0.5, 0.5, 0, 1.2, L / 2 - 2.6, 0x6b5438);
    b.box(0.22, 0.7, 0.22, -B * 0.3, 1.25, L / 2 - 1.2, 0x5f452c);
    b.box(0.22, 0.7, 0.22, B * 0.3, 1.25, L / 2 - 1.2, 0x5f452c);
    var body = b.mesh(this.mat, true);
    group.add(body);

    // 人字桅（可放倒）：绕底部枢轴旋转
    var mb = new Q.Builder(), mh = o.mastH || 8.8;
    mb.box(0.16, mh, 0.16, -0.34, mh / 2, 0, 0x6b5438, 0, 0, 0.035);
    mb.box(0.16, mh, 0.16, 0.34, mh / 2, 0, 0x6b5438, 0, 0, -0.035);
    mb.box(0.9, 0.12, 0.14, 0, mh * 0.92, 0, 0x5f452c);
    mb.box(1.1, 0.12, 0.14, 0, mh * 0.55, 0, 0x5f452c);
    mb.box(1.1, 0.12, 0.14, 0, mh * 0.28, 0, 0x5f452c);
    mb.box(0.2, 0.5, 0.2, 0, mh + 0.2, 0, 0x4f3a28);
    var mastMesh = mb.mesh(this.mat, true);
    var mast = new THREE.Group();
    mast.position.set(0, 1.05, 1.1);
    mast.add(mastMesh);
    group.add(mast);

    // 大舵
    var rb = new Q.Builder();
    rb.box(0.18, 2.3, 1.5, 0, 0.2, -0.45, 0x5f452c);
    rb.box(0.22, 2.0, 0.22, 0, 1.1, 0.1, 0x6b5438);
    rb.box(0.14, 0.14, 2.0, 0, 1.9, -0.6, 0x6b5438, 0, 0.25, 0);
    var rudder = new THREE.Group();
    rudder.position.set(0, 0.5, -L / 2 - 0.1);
    rudder.add(rb.mesh(this.mat, true));
    group.add(rudder);

    // 橹（船尾摇橹）
    var ob = new Q.Builder();
    ob.box(0.12, 0.12, 5.4, 0, 0, -2.2, 0x6b5438);
    ob.box(0.55, 0.07, 1.1, 0, -0.02, -4.9, 0x5f452c);
    var oar = new THREE.Group();
    oar.position.set(B * 0.2, 1.55, -L / 2 + 1.2);
    oar.rotation.x = 0.3;
    oar.add(ob.mesh(this.mat, true));
    group.add(oar);

    this.scene.add(group);
    var boat = {
      group: group, mast: mast, rudder: rudder, oar: oar, L: L, B: B,
      x: o.x, z: 0, y: 0, ry: 0, dir: o.dir || 1, speed: o.speed || 1.2,
      latFrac: o.latFrac || 0, xmin: o.xmin || 250, xmax: o.xmax || 850,
      moored: !!o.moored, mastAngle: 0, ph: o.ph || Math.random() * 6.28,
      trackers: [], rope: null, ropePost: o.ropePost || null, kind: o.kind || 'move'
    };
    if (o.moored) {
      boat.x = o.x; boat.z = Q.riverZ(o.x) + (o.side || 1) * (Q.riverW(o.x) / 2 - 3.4);
      boat.dir = o.side || 1;
    }
    if (o.tow) {
      // 纤绳
      var rg = new THREE.BufferGeometry();
      rg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3));
      boat.rope = new THREE.Line(rg, new THREE.LineBasicMaterial({ color: 0x3a3028 }));
      boat.rope.frustumCulled = false;
      this.scene.add(boat.rope);
    }
    this.list.push(boat);
    Q.counts.boats++;
    return boat;
  };

  var _v = new THREE.Vector3();
  Q.Boats.prototype.update = function (dt, t) {
    var list = this.list, i, k;
    for (i = 0; i < list.length; i++) {
      var b = list[i];
      if (!b.moored) {
        b.x += b.dir * b.speed * dt;
        if (b.x > b.xmax) { b.x = b.xmax; b.dir = -1; }
        if (b.x < b.xmin) { b.x = b.xmin; b.dir = 1; }
        var z0 = Q.riverZ(b.x), w0 = Q.riverW(b.x);
        b.z = z0 + b.latFrac * (w0 / 2 - 3.0);
        var dz = (Q.riverZ(b.x + 1) - Q.riverZ(b.x - 1)) / 2;
        b.ry = Math.atan2(b.dir, dz * b.dir);
        // 过桥前放倒桅杆，过桥后竖起
        var nearBridge = b.x > 566 && b.x < 652;
        var target = nearBridge ? 1.3 : 0.0;
        var d = target - b.mastAngle;
        b.mastAngle += Q.clamp(d, -dt * 0.85, dt * 0.85);
      } else {
        b.z = Q.riverZ(b.x) + b.dir * (Q.riverW(b.x) / 2 - 3.4);
        var dzm = (Q.riverZ(b.x + 1) - Q.riverZ(b.x - 1)) / 2;
        b.ry = Math.atan2(b.dir, dzm * b.dir);
      }
      var bob = 0.1 * Math.sin(t * 1.35 + b.ph);
      b.y = 0.02 + bob * 0.55;
      b.group.position.set(b.x, b.y, b.z);
      b.group.rotation.set(0, b.ry, 0);
      b.group.rotation.z = 0.035 * Math.sin(t * 1.05 + b.ph);
      b.group.rotation.x = 0.02 * Math.sin(t * 0.9 + b.ph * 1.7);
      b.mast.rotation.x = b.mastAngle;
      b.rudder.rotation.y = b.moored ? 0.1 * Math.sin(t * 0.5 + b.ph) : 0.18 * Math.sin(t * 0.7 + b.ph);
      b.oar.rotation.y = b.moored ? 0.08 * Math.sin(t * 0.8 + b.ph) : 0.36 * Math.sin(t * 1.7 + b.ph);
      b.oar.rotation.x = 0.3 + 0.06 * Math.sin(t * 1.7 + b.ph + 1);
      // 纤绳与纤夫
      if (b.rope) {
        var pos = b.rope.geometry.attributes.position;
        var topY = 1.05 + Math.cos(b.mastAngle) * 8.2;
        var topZ = 1.1 + Math.sin(b.mastAngle) * 8.2;
        var cosR = Math.cos(b.ry), sinR = Math.sin(b.ry);
        var wx = b.x + topZ * sinR, wz = b.z + topZ * cosR;
        var tx = b.x, tz = b.z, ty = 1.4;
        if (b.trackers.length) { tx = b.trackers[0].x; tz = b.trackers[0].z; ty = 1.35; }
        pos.setXYZ(0, wx, b.y + topY, wz);
        pos.setXYZ(1, tx, ty, tz);
        pos.needsUpdate = true;
        // 纤夫位置：在船前方河岸上排成一列
        var bankOff = 3.6;
        for (k = 0; k < b.trackers.length; k++) {
          var p = b.trackers[k];
          var px = b.x + b.dir * (9.5 + k * 1.7);
          var bz = Q.riverZ(px) + Q.riverW(px) / 2 + bankOff + k * 0.35;
          p.x = px; p.z = bz; p.gy = Q.groundY(px, bz); p.y = p.gy;
          p.ry = Math.atan2(b.dir, (Q.riverZ(px + 1) - Q.riverZ(px - 1)) / 2 * b.dir);
          p.phase += b.speed * dt * 2.6;
          p.speed = b.speed;
        }
      }
    }
  };
})();
