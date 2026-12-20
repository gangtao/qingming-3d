/* Qwen4-Max · motion: vehicle/boat advance, attached actors, pedestrian avoidance. */
(function () {
  'use strict';
  var W = window.W;

  W.Sim = function (people, animals, vehicles, boats) {
    this.people = people; this.animals = animals; this.vehicles = vehicles; this.boats = boats;
    this.grid = {}; this.cell = 3.2;
    this.overlaps = 0; this.minDist = 99; this.steerCount = 0;
  };

  W.Sim.prototype._key = function (x, z) { return ((x / this.cell) | 0) + ',' + ((z / this.cell) | 0); };

  W.Sim.prototype.update = function (dt, t) {
    var i, p, v;
    /* vehicles along routes */
    for (i = 0; i < this.vehicles.list.length; i++) {
      v = this.vehicles.list[i];
      v.s += v.dir * v.speed * dt;
      if (v.s > v.route.len) { v.s = v.route.len; v.dir = -1; }
      if (v.s < 0) { v.s = 0; v.dir = 1; }
      var vp = v.route.at(v.s);
      v.hx = vp.hx * v.dir; v.hz = vp.hz * v.dir;
      v.x = vp.x; v.z = vp.z; v.y = W.groundY(vp.x, vp.z);
    }
    this.boats.update(dt, t);

    /* attached actors */
    var all = this.people.peds;
    for (i = 0; i < all.length; i++) {
      p = all[i];
      if (!p.attached) continue;
      var a = p.attached;
      if (a.type === 'vehicle') {
        v = a.v;
        var fx = v.hx, fz = v.hz, sx = Math.cos(Math.atan2(fx, fz)), sz = -Math.sin(Math.atan2(fx, fz));
        p.x = v.x + fx * a.dx + sx * a.dz; p.z = v.z + fz * a.dx + sz * a.dz;
        p.hx = fx; p.hz = fz; p.y = v.y; p.s = v.s; p.slow = 1;
      } else if (a.type === 'tracker') {
        var b = a.b, base = b._trackerBase;
        if (base) {
          var px = b.x + b.dir * (b.L * 0.5 + 8 + a.k * 1.7);
          var pz = W.riverZ(px) + W.riverW(px) / 2 + 3.5 + a.k * 0.3;
          p.x = px; p.z = pz; p.hx = b.dir; p.hz = 0; p.y = 0; p.s = px * 0.1; p.slow = 1;
        }
      }
    }
    var an = this.animals.list;
    for (i = 0; i < an.length; i++) {
      var aa = an[i];
      if (!aa.attached) continue;
      v = aa.attached.v;
      aa.x = v.x + v.hx * aa.attached.dx; aa.z = v.z + v.hz * aa.attached.dx;
      aa.hx = v.hx; aa.hz = v.hz; aa.y = v.y; aa.s = v.s; aa.slow = 1;
    }

    /* free walkers: spatial hash + steering */
    this.grid = {};
    var walkers = [];
    for (i = 0; i < all.length; i++) {
      p = all[i];
      if (p.attached || p.moving === false) continue;
      walkers.push(p);
      var key = this._key(p.x, p.z);
      (this.grid[key] = this.grid[key] || []).push(p);
    }
    for (i = 0; i < an.length; i++) {
      aa = an[i];
      if (aa.attached) continue;
      walkers.push(aa);
      var k2 = this._key(aa.x, aa.z);
      (this.grid[k2] = this.grid[k2] || []).push(aa);
    }

    var overlaps = 0, minDist = 99;
    for (i = 0; i < walkers.length; i++) {
      p = walkers[i];
      var avoid = 0, slow = 1;
      var cx = (p.x / this.cell) | 0, cz = (p.z / this.cell) | 0;
      for (var gx = cx - 1; gx <= cx + 1; gx++) for (var gz = cz - 1; gz <= cz + 1; gz++) {
        var cellArr = this.grid[gx + ',' + gz];
        if (!cellArr) continue;
        for (var j = 0; j < cellArr.length; j++) {
          var o = cellArr[j];
          if (o === p) continue;
          var dx = o.x - p.x, dz = o.z - p.z;
          var d = Math.hypot(dx, dz);
          if (d > 3.6 || d < 0.0001) continue;
          if (d < 0.45) overlaps++;
          if (d < minDist) minDist = d;
          /* ahead/behind along heading */
          var ahead = dx * p.hx + dz * p.hz;
          var side = dx * (-p.hz) + dz * p.hx;
          var sameDir = (o.hx * p.hx + o.hz * p.hz) > 0;
          if (ahead > 0 && ahead < 3.6) {
            if (!sameDir) {
              avoid += (side > 0.1 ? -0.5 : 0.85) * (1 - ahead / 3.6);
              if (d < 0.7) slow = Math.min(slow, 0.45);
            } else if (Math.abs(side) > 0.3 && o.speed * Math.max(o.slow, 0.06) < p.speed * 0.86) {
              avoid += (side >= 0 ? -0.85 : 0.85);
            } else {
              var gap = ahead - 0.9;
              if (gap < 1.0) slow = Math.min(slow, W.clamp(gap / 1.0, 0, 1));
            }
          }
          if (d < 0.85) {
            var sgn = (p.lat - o.lat) >= 0 ? 1 : -1;
            avoid += sgn * (0.85 - d) * 2.4;
            if (sameDir) slow = Math.min(slow, W.clamp((ahead - 0.7) / 0.5, 0, 1));
          }
        }
      }
      var target = W.clamp(0.85 + (p.bias || 0) + avoid, -p.latMax, p.latMax);
      if (Math.abs(avoid) > 0.2) this.steerCount++;
      p.lat += (target - p.lat) * Math.min(1, dt * 3.2);
      if (slow < p.slow) p.slow = slow; else p.slow += (slow - p.slow) * Math.min(1, dt * 4);
      /* advance */
      p.s += p.dir * p.speed * p.slow * dt;
      var endAt = p.route.len - (p.endPad || 0);
      if (p.s > endAt) { p.s = endAt; p.dir = -1; p.lat = -p.lat; }
      if (p.s < 0) { p.s = 0; p.dir = 1; p.lat = -p.lat; }
      var pt = p.route.at(p.s);
      p.hx = pt.hx * p.dir; p.hz = pt.hz * p.dir;
      p.x = pt.x + (-pt.hz) * p.lat; p.z = pt.z + pt.hx * p.lat;
      p.y = W.groundY(p.x, p.z);
    }
    this.overlaps = overlaps / 2; this.minDist = minDist;

    this.people.update(dt, t);
    this.animals.update(dt, t);
    this.vehicles.update(dt, t);
  };
})();