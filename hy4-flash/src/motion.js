/* motion.js — pedestrian lane keeping, yielding, overtaking and animal travel */
(function () {
  'use strict';
  var H = window.H;
  var CELL = 3.2;

  H.Sim = function (people, animals, vehicles, boats) {
    this.people = people; this.animals = animals;
    this.vehicles = vehicles; this.boats = boats;
    this.steerCount = 0;
    this._grid = new Map();
  };

  H.Sim.prototype.update = function (dt, t) {
    var peds = this.people.peds, i, j, p, o, pt, grid = this._grid;
    grid.clear();
    for (i = 0; i < peds.length; i++) {
      p = peds[i];
      if (p.attached || p.moving === false) continue;
      var key = Math.floor(p.x / CELL) + ',' + Math.floor(p.z / CELL);
      var cell = grid.get(key);
      if (!cell) { cell = []; grid.set(key, cell); }
      cell.push(p);
    }
    for (i = 0; i < peds.length; i++) {
      p = peds[i];
      if (p.attached || p.moving === false) continue;
      pt = p.route.at(p.s);
      var hx = pt.hx * p.dir, hz = pt.hz * p.dir;
      var avoid = 0, slow = 1, steered = false, ix = Math.floor(p.x / CELL), iz = Math.floor(p.z / CELL);
      for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) {
        var list = grid.get((ix + a) + ',' + (iz + b));
        if (!list) continue;
        for (j = 0; j < list.length; j++) {
          o = list[j];
          if (o === p) continue;
          var dx = o.x - p.x, dz = o.z - p.z;
          var d2 = dx * dx + dz * dz;
          if (d2 > 16 || d2 < 1e-6) continue;
          var d = Math.sqrt(d2);
          var dot = (dx * hx + dz * hz) / d;
          var side = (-dx * hz + dz * hx);
          if (dot > 0.25 && d < 3.8) {
            var ospeed = o.speed * (o.slow === undefined ? 1 : o.slow);
            if (dot < 0.85 && Math.abs(side) > 0.25 && ospeed < p.speed * 0.88) {
              avoid += (side >= 0 ? -0.95 : 0.95) * (1 - d / 4.5);
              steered = true;
            } else {
              var gap = d - 1.05;
              if (gap < 1.2) {
                var f = H.clamp(gap / 1.2, 0, 1);
                if (f < slow) slow = f;
              }
            }
          } else if (dot < -0.15 && d < 3.6) {
            avoid += (side > 0 ? -0.55 : 0.85) * (1 - d / 4.3);
            if (d < 1.0 && slow > 0.5) slow = 0.5;
            steered = true;
          }
          if (d < 0.95) {
            var sgn = (p.lat - o.lat) > 0 ? 1 : (p.lat - o.lat) < 0 ? -1 : (p.index < o.index ? 1 : -1);
            avoid += sgn * (0.95 - d) * 2.2;
            if (dot > 0.4 && slow > H.clamp((d - 0.55) / 0.5, 0, 1)) slow = H.clamp((d - 0.55) / 0.5, 0, 1);
          }
        }
      }
      if (Math.abs(avoid) > 0.2) { this.steerCount++; }
      var target = H.clamp(0.85 + avoid, -p.latMax, p.latMax);
      p.lat += (target - p.lat) * Math.min(1, dt * 3.0);
      if (slow < p.slow) p.slow = slow;
      else p.slow += (slow - p.slow) * Math.min(1, dt * 3.5);
      p.s = p.s + p.speed * p.dir * p.slow * dt;
      if (p.s > p.route.total) { p.s = p.route.total; p.dir = -1; p.lat = -p.lat; }
      if (p.s < 0) { p.s = 0; p.dir = 1; p.lat = -p.lat; }
      pt = p.route.at(p.s);
      p.hx = pt.hx * p.dir; p.hz = pt.hz * p.dir;
      p.x = pt.x - pt.hz * p.lat;
      p.z = pt.z + pt.hx * p.lat;
      p.y = H.groundY(p.x, p.z);
    }
    /* attached walkers and riders */
    for (i = 0; i < peds.length; i++) {
      p = peds[i];
      if (!p.attached) continue;
      if (p.attached.vehicle) {
        var v = p.attached.vehicle;
        p.x = v.x + v.hx * p.attached.dx; p.z = v.z + v.hz * p.attached.dx;
        p.hx = v.hx; p.hz = v.hz;
      }
    }
    /* animals */
    var list = this.animals.list;
    for (i = 0; i < list.length; i++) {
      var a = list[i];
      if (a.attached) {
        var av = a.attached.vehicle;
        a.x = av.x + av.hx * a.attached.dx; a.z = av.z + av.hz * a.attached.dx;
        a.hx = av.hx; a.hz = av.hz; continue;
      }
      a.s += a.speed * a.dir * dt;
      if (a.s > a.route.total) { a.s = a.route.total; a.dir = -1; }
      if (a.s < 0) { a.s = 0; a.dir = 1; }
      var ap = a.route.at(a.s);
      a.x = ap.x - ap.hz * a.lat; a.z = ap.z + ap.hx * a.lat;
      a.hx = ap.hx * a.dir; a.hz = ap.hz * a.dir;
      a.y = H.groundY(a.x, a.z);
    }
    this.people.update(dt, t);
    this.animals.update(dt, t);
    this.vehicles.update(dt, t);
    this.boats.update(dt, t);
  };
})();
