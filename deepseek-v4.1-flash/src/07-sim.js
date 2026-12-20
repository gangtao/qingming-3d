/* 07-sim.js — 行人避让与行进、牲口行进、车轿与纤夫挂接、船与人物更新 */
(function () {
  'use strict';
  var Q = window.Q;
  var _pt = {};

  Q.Sim = function (people, animals, vehicles, boats) {
    this.people = people; this.animals = animals; this.vehicles = vehicles; this.boats = boats;
    this.grid = new Map();
    this.steerCount = 0;
  };

  Q.Sim.prototype._attach = function (dt) {
    var peds = this.people.peds, i;
    for (i = 0; i < peds.length; i++) {
      var p = peds[i], a = p.attached;
      if (!a || a.type !== 'vehicle') continue;
      var v = a.v, c = Math.cos(v.ry), s = Math.sin(v.ry);
      p.x = v.x + a.dx * c + a.dz * s;
      p.z = v.z - a.dx * s + a.dz * c;
      p.gy = Q.groundY(p.x, p.z); p.y = p.gy;
      p.ry = v.ry; p.speed = v.speed;
      p.phase += v.speed * dt * 3.3;
    }
    var list = this.animals.list;
    for (i = 0; i < list.length; i++) {
      var an = list[i], at = an.attached;
      if (!at || at.type !== 'vehicle') continue;
      var vv = at.v, cc = Math.cos(vv.ry), ss = Math.sin(vv.ry);
      an.x = vv.x + at.dx * cc + at.dz * ss;
      an.z = vv.z - at.dx * ss + at.dz * cc;
      an.y = Q.groundY(an.x, an.z);
      an.ry = vv.ry;
      an.phase += vv.speed * dt * 2.6;
    }
  };

  Q.Sim.prototype._animals = function (dt) {
    var list = this.animals.list, i;
    for (i = 0; i < list.length; i++) {
      var a = list[i];
      if (a.attached || !a.route) continue;
      a.s += a.dir * a.speed * dt;
      if (a.s > a.route.len) { a.s = 2 * a.route.len - a.s; a.dir = -1; }
      else if (a.s < 0) { a.s = -a.s; a.dir = 1; }
      var pt = a.route.at(a.s, _pt);
      var hx = pt.tx * a.dir, hz = pt.tz * a.dir;
      var lat = a.lat || 0;
      a.x = pt.x + (-hz) * lat;
      a.z = pt.z + hx * lat;
      a.y = Q.groundY(a.x, a.z);
      a.ry = Math.atan2(hx, hz);
    }
  };

  Q.Sim.prototype._people = function (dt, t) {
    var peds = this.people.peds, n = peds.length, i, j;
    var cell = 3.2, grid = this.grid;
    grid.clear();
    // 1) 沿路径推进
    for (i = 0; i < n; i++) {
      var p = peds[i];
      if (p.attached) continue;
      p.s += p.dir * p.speed * p.slow * dt;
      if (p.s > p.route.len) { p.s = 2 * p.route.len - p.s; p.dir = -1; p.lat = -p.lat; }
      else if (p.s < 0) { p.s = -p.s; p.dir = 1; p.lat = -p.lat; }
      if (p.s < 0) p.s = 0; if (p.s > p.route.len) p.s = p.route.len;
      var pt = p.route.at(p.s, _pt);
      var hx = pt.tx * p.dir, hz = pt.tz * p.dir;
      p.hx = hx; p.hz = hz;
      p.x = pt.x + (-hz) * p.lat;
      p.z = pt.z + hx * p.lat;
      p.gy = Q.groundY(p.x, p.z);
      p.ry = Math.atan2(hx, hz);
      var key = ((Math.floor(p.x / cell) + 2000) * 4096) + (Math.floor(p.z / cell) + 2000);
      p.key = key;
      var arr = grid.get(key);
      if (!arr) { arr = []; grid.set(key, arr); }
      arr.push(p);
    }
    // 2) 避让：保持靠右，同向超越，对向侧让，过近减速
    var steerCount = 0;
    for (i = 0; i < n; i++) {
      var p = peds[i];
      if (p.attached) continue;
      var hx = p.hx, hz = p.hz, rx = -hz, rz = hx;
      var avoid = 0, slow = 1;
      var ix = Math.floor(p.x / cell), iz = Math.floor(p.z / cell);
      for (var ox = -1; ox <= 1; ox++) {
        for (var oz = -1; oz <= 1; oz++) {
          var list = grid.get(((ix + ox + 2000) * 4096) + (iz + oz + 2000));
          if (!list) continue;
          for (j = 0; j < list.length; j++) {
            var o = list[j];
            if (o === p) continue;
            var dx = o.x - p.x, dz = o.z - p.z, d2 = dx * dx + dz * dz;
            if (d2 > 10.5 || d2 < 1e-5) continue;
            var ahead = dx * hx + dz * hz;
            if (ahead < -0.2) continue;
            var side = dx * rx + dz * rz;
            var d = Math.sqrt(d2);
            if (ahead < 3.0 && Math.abs(side) < 1.15) {
              if (o.dir !== p.dir) {
                // 迎面：各自向右让，贴得太近再放慢
                avoid += (side > 0.1 ? -0.5 : 0.85) * (1 - ahead / 3.6);
                if (d < 0.7) slow = Math.min(slow, 0.45);
              } else if (ahead > 0.6 && Math.abs(side) > 0.3 && o.speed * Math.max(o.slow, 0.06) < p.speed * 0.86) {
                // 前方同向较慢且已经偏在一侧：从另一侧超过
                avoid += (side >= 0 ? -0.85 : 0.85);
              } else {
                // 跟行：与前人保持约 0.75 米间距，前人不走自己也不走
                var gap = ahead - 0.9;
                if (gap < 1.0) slow = Math.min(slow, Q.clamp(gap / 1.0, 0, 1));
              }
            }
            if (d < 0.85) {
              // 近身排斥：按两人横向偏移差决定往哪边让，避免来回抖动
              var dl = p.lat - o.lat;
              var sgn = Math.abs(dl) > 0.06 ? (dl > 0 ? 1 : -1) : ((p.index > o.index) ? 1 : -1);
              avoid += sgn * (0.85 - d) * 2.4;
              if (o.dir === p.dir) slow = Math.min(slow, Q.clamp((ahead - 0.7) / 0.5, 0, 1));
            }
          }
        }
      }
      var target = Q.clamp(0.85 + avoid, -p.latMax, p.latMax);
      p.lat += Q.clamp(target - p.lat, -dt * 3.2, dt * 3.2);
      if (slow < p.slow) p.slow = slow; else p.slow += (slow - p.slow) * Math.min(1, dt * 4);
      if (avoid !== 0) steerCount++;
    }
    this.steerCount = steerCount;
  };

  Q.Sim.prototype.update = function (dt, t) {
    this.vehicles.update(dt);
    this.boats.update(dt, t);
    this._attach(dt);
    this._animals(dt);
    this._people(dt, t);
    this.people.update(dt, t);
    this.animals.update(dt, t);
  };
})();
