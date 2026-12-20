/* boats.js — upturned Bian River hulls, mat awnings, lowering masts, oars and tow ropes */
(function () {
  'use strict';
  var H = window.H;

  function hull(L, B, depth) {
    var pos = [], idx = [], i, n = 12;
    for (i = 0; i <= n; i++) {
      var t = i / n, x = -L / 2 + L * t;
      var w = B / 2 * Math.pow(Math.max(0, 1 - Math.pow(2 * t - 1, 2)), 0.55);
      var lift = 0.55 * Math.pow(Math.abs(2 * t - 1), 3);
      pos.push(x, -depth + lift, -w, x, 0.55 + lift, -w * 1.1, x, 0.55 + lift, w * 1.1, x, -depth + lift, w);
    }
    for (i = 0; i < n; i++) {
      var a = i * 4, b = (i + 1) * 4;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
      idx.push(a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
      idx.push(a + 2, b + 2, a + 3, a + 3, b + 2, b + 3);
      idx.push(a + 3, b + 3, a, a, b + 3, b);
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  H.Boats = function (scene, people) {
    this.scene = scene; this.people = people; this.list = [];
    this.mat = new THREE.MeshLambertMaterial({ color: 0x835f3d, side: THREE.DoubleSide });
  };
  H.Boats.prototype.add = function (o) {
    var g = new THREE.Group(), L = o.L || 12, B = o.B || 3.4;
    var body = new THREE.Mesh(hull(L, B, 0.95), this.mat);
    g.add(body);
    var deck = new THREE.Mesh(H.UNIT_BOX, new THREE.MeshLambertMaterial({ color: 0xa3855a }));
    deck.scale.set(L * 0.7, 0.12, B * 0.8); deck.position.y = 0.52; g.add(deck);
    /* arched mat awning */
    if (o.awning !== false) {
      var arch = new THREE.Mesh(new THREE.CylinderGeometry(B * 0.52, B * 0.52, L * 0.48, 10, 1, true, 0, Math.PI),
        new THREE.MeshLambertMaterial({ color: 0xc0ab7e, side: THREE.DoubleSide }));
      arch.rotation.z = Math.PI / 2; arch.rotation.y = Math.PI / 2;
      arch.position.set(-L * 0.09, 0.62, 0); g.add(arch);
      for (var k = -2; k <= 2; k++) {
        var rib = new THREE.Mesh(new THREE.TorusGeometry(B * 0.52, 0.045, 4, 9, Math.PI),
          new THREE.MeshLambertMaterial({ color: 0x7a6443 }));
        rib.rotation.y = Math.PI / 2; rib.position.set(-L * 0.09 + k * L * 0.1, 0.62, 0); g.add(rib);
      }
    }
    /* stern cabin */
    var cab = new THREE.Mesh(H.UNIT_BOX, new THREE.MeshLambertMaterial({ color: 0x7b6445 }));
    cab.scale.set(1.7, 1.3, B * 0.78); cab.position.set(L * 0.33, 1.18, 0); g.add(cab);
    /* mast pivot */
    var mast = new THREE.Group(); mast.position.set(-L * 0.24, 0.6, 0);
    var mA = new THREE.Mesh(H.UNIT_BOX, new THREE.MeshLambertMaterial({ color: 0x755838 }));
    mA.scale.set(0.13, 6.2, 0.13); mA.position.set(0, 3.1, 0.4); mA.rotation.z = -0.16; mast.add(mA);
    var mB = new THREE.Mesh(H.UNIT_BOX, new THREE.MeshLambertMaterial({ color: 0x755838 }));
    mB.scale.set(0.13, 6.2, 0.13); mB.position.set(0, 3.1, -0.4); mB.rotation.z = 0.16; mast.add(mB);
    g.add(mast);
    /* oar */
    var oar = new THREE.Group(); oar.position.set(L * 0.12, 0.85, B * 0.45);
    var om = new THREE.Mesh(H.UNIT_BOX, new THREE.MeshLambertMaterial({ color: 0x6f5638 }));
    om.scale.set(0.09, 0.09, 3.4); om.position.z = 1.6; oar.add(om); g.add(oar);
    this.scene.add(g);
    var b = {
      g: g, mast: mast, oar: oar, L: L, B: B, moored: !!o.moored,
      x: o.x || 300, dir: o.dir || 1, speed: o.speed || 2.6,
      xmin: o.xmin || 80, xmax: o.xmax || 1060,
      lat: o.lat === undefined ? 0.15 : o.lat, mastAngle: o.moored ? 1.35 : 0,
      bob: Math.random() * 6.28, towed: !!o.towed, trackers: [], oarOn: o.oarOn !== false,
      z: 0, hx: 1, hz: 0
    };
    if (b.towed) {
      for (var t = 0; t < 3; t++) {
        var td = { x: b.x, z: 0, y: 0, hx: 1, hz: 0, rate: 2.0, hatKind: 1, carry: false, attached: { boat: b, k: t } };
        this.people.add(td); b.trackers.push(td);
      }
      var geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
      b.rope = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xd7c49a }));
      this.scene.add(b.rope);
    }
    this.list.push(b);
    H.counts.boats++;
    return b;
  };
  H.Boats.prototype.finalize = function () { this.people.finalize(); };
  H.Boats.prototype.update = function (dt, t) {
    for (var i = 0; i < this.list.length; i++) {
      var b = this.list[i];
      if (!b.moored) {
        b.x += b.speed * b.dir * dt;
        if (b.x > b.xmax) { b.x = b.xmax; b.dir = -1; }
        if (b.x < b.xmin) { b.x = b.xmin; b.dir = 1; }
      }
      var z = H.riverZ(b.x) + b.lat * H.riverW(b.x) / 2;
      var ahead = H.riverZ(Math.min(b.x + 6, 1099)) - H.riverZ(Math.max(b.x - 6, 1));
      var ang = Math.atan2(ahead, 12);
      b.z = z; b.hx = Math.cos(ang) * b.dir; b.hz = Math.sin(ang) * b.dir;
      var bob = Math.sin(t * 1.5 + b.bob) * 0.07;
      b.g.position.set(b.x, H.RIVER.y + bob, z);
      b.g.rotation.y = Math.atan2(b.hx, b.hz);
      b.g.rotation.z = Math.sin(t * 1.1 + b.bob) * 0.012;
      /* lower mast near rainbow bridge */
      var target = (!b.moored && b.x > 440 && b.x < 600) ? 1.35 : (b.moored ? 1.35 : 0);
      b.mastAngle += (target - b.mastAngle) * Math.min(1, dt * 5);
      b.mast.rotation.z = b.mastAngle;
      b.oar.rotation.x = b.oarOn ? Math.sin(t * 3.4 + b.bob) * 0.45 : 0;
      if (b.towed) {
        var px, pz, k;
        for (k = 0; k < b.trackers.length; k++) {
          px = b.x + b.dir * (9 + k * 1.9);
          pz = H.nearBank(px) + 3.0 + k * 0.4;
          b.trackers[k].x = px; b.trackers[k].z = pz;
          b.trackers[k].hx = b.dir; b.trackers[k].hz = 0;
        }
        var p0 = b.trackers[0];
        var arr = b.rope.geometry.attributes.position.array;
        arr[0] = b.g.position.x + b.hx * b.L * 0.36; arr[1] = 1.5; arr[2] = b.g.position.z + b.hz * b.L * 0.36;
        arr[3] = p0.x; arr[4] = 1.4; arr[5] = p0.z;
        b.rope.geometry.attributes.position.needsUpdate = true;
      }
    }
  };
})();
