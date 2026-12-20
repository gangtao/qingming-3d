/* 08-camera.js — 镜头：手动平移、转视角、俯仰、缩放；鼠标 / 触屏 / 键盘 */
(function () {
  'use strict';
  var Q = window.Q;

  Q.DEFAULT_VIEW = { x: 612, z: -10, yaw: 0, pitch: 0.66, dist: 105 };
  Q.CAM_LIMIT = { xmin: -25, xmax: 1225, zmin: -125, zmax: 115, pitchMin: 0.1, pitchMax: 1.45, distMin: 12, distMax: 470 };

  Q.CameraRig = function (camera, dom) {
    this.cam = camera;
    this.dom = dom;
    this.v = { x: Q.DEFAULT_VIEW.x, z: Q.DEFAULT_VIEW.z, yaw: Q.DEFAULT_VIEW.yaw, pitch: Q.DEFAULT_VIEW.pitch, dist: Q.DEFAULT_VIEW.dist };
    this.pointers = new Map();
    this.mode = null;
    this.last = { x: 0, y: 0 };
    this.pinch = null;
    this.userActed = false;
    this.keys = {};
    this._bind();
    this.apply();
  };
  Q.CameraRig.prototype._touch = function () { if (!this.userActed) { this.userActed = true; if (Q.onUserAct) Q.onUserAct(); } };
  Q.CameraRig.prototype._bind = function () {
    var self = this, dom = this.dom;
    dom.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    dom.addEventListener('pointerdown', function (e) {
      dom.focus && dom.focus();
      try { dom.setPointerCapture(e.pointerId); } catch (err) { }
      self.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      self._touch();
      if (self.pointers.size === 1) {
        self.mode = (e.button === 2 || e.shiftKey) ? 'rotate' : 'pan';
        self.last.x = e.clientX; self.last.y = e.clientY;
      } else if (self.pointers.size === 2) {
        self.mode = 'pinch';
        var pts = Array.from(self.pointers.values());
        self.pinch = {
          d: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
          a: Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x),
          mx: (pts[0].x + pts[1].x) / 2, my: (pts[0].y + pts[1].y) / 2
        };
      }
      dom.classList.add('drag');
    });
    dom.addEventListener('pointermove', function (e) {
      if (!self.pointers.has(e.pointerId)) return;
      self.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      var v = self.v, L = Q.CAM_LIMIT;
      if (self.mode === 'pinch' && self.pointers.size >= 2) {
        var pts = Array.from(self.pointers.values());
        var d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        var a = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
        var mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2;
        if (self.pinch && d > 10) {
          v.dist = Q.clamp(v.dist * (self.pinch.d / d), L.distMin, L.distMax);
          var da = a - self.pinch.a;
          if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
          v.yaw -= da;
          v.pitch = Q.clamp(v.pitch + (my - self.pinch.my) * 0.004, L.pitchMin, L.pitchMax);
          self._panBy((mx - self.pinch.mx) * 0.9, (my - self.pinch.my) * 0.9);
        }
        self.pinch = { d: d, a: a, mx: mx, my: my };
        self.apply();
      } else if (self.mode === 'pan') {
        var dx = e.clientX - self.last.x, dy = e.clientY - self.last.y;
        self.last.x = e.clientX; self.last.y = e.clientY;
        self._panBy(dx, dy);
        self.apply();
      } else if (self.mode === 'rotate') {
        var dx2 = e.clientX - self.last.x, dy2 = e.clientY - self.last.y;
        self.last.x = e.clientX; self.last.y = e.clientY;
        v.yaw -= dx2 * 0.005;
        v.pitch = Q.clamp(v.pitch + dy2 * 0.004, L.pitchMin, L.pitchMax);
        self.apply();
      }
    });
    function up(e) {
      self.pointers.delete(e.pointerId);
      if (self.pointers.size < 2) self.pinch = null;
      if (self.pointers.size === 1) {
        var only = Array.from(self.pointers.values())[0];
        self.last.x = only.x; self.last.y = only.y; self.mode = 'pan';
      } else if (self.pointers.size === 0) { self.mode = null; dom.classList.remove('drag'); }
    }
    dom.addEventListener('pointerup', up);
    dom.addEventListener('pointercancel', up);
    dom.addEventListener('wheel', function (e) {
      e.preventDefault();
      self._touch();
      self.v.dist = Q.clamp(self.v.dist * Math.exp(e.deltaY * 0.0012), Q.CAM_LIMIT.distMin, Q.CAM_LIMIT.distMax);
      self.apply();
    }, { passive: false });
    window.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown' || k === '+' || k === '=' || k === '-' || k === '_') {
        if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
        self.keys[k] = true; e.preventDefault(); self._touch();
      }
    });
    window.addEventListener('keyup', function (e) { self.keys[e.key] = false; });
  };
  Q.CameraRig.prototype._panBy = function (dx, dy) {
    var v = this.v, L = Q.CAM_LIMIT;
    var k = v.dist * 0.0017;
    var sy = Math.sin(v.yaw), cy = Math.cos(v.yaw);
    // 屏幕右方向与前方（地面投影）
    var rx = cy, rz = -sy, fx = -sy, fz = -cy;
    v.x += (-rx * dx + fx * dy) * k;
    v.z += (-rz * dx + fz * dy) * k;
    v.x = Q.clamp(v.x, L.xmin, L.xmax); v.z = Q.clamp(v.z, L.zmin, L.zmax);
  };
  Q.CameraRig.prototype.apply = function () {
    var v = this.v, c = this.cam;
    var cp = Math.cos(v.pitch), sp = Math.sin(v.pitch);
    c.position.set(v.x + v.dist * cp * Math.sin(v.yaw), 1.0 + v.dist * sp, v.z + v.dist * cp * Math.cos(v.yaw));
    c.lookAt(v.x, 1.2, v.z);
  };
  Q.CameraRig.prototype.setView = function (o) {
    var v = this.v, L = Q.CAM_LIMIT;
    if (o.x !== undefined) v.x = Q.clamp(o.x, L.xmin, L.xmax);
    if (o.z !== undefined) v.z = Q.clamp(o.z, L.zmin, L.zmax);
    if (o.yaw !== undefined) v.yaw = o.yaw;
    if (o.pitch !== undefined) v.pitch = Q.clamp(o.pitch, L.pitchMin, L.pitchMax);
    if (o.dist !== undefined) v.dist = Q.clamp(o.dist, L.distMin, L.distMax);
    this.apply();
  };
  Q.CameraRig.prototype.reset = function () { this.setView(Q.DEFAULT_VIEW); };
  Q.CameraRig.prototype.jumpTo = function (frac) { this.setView({ x: Q.clamp(frac, 0, 1) * Q.L }); };
  Q.CameraRig.prototype.updateKeys = function (dt) {
    var k = this.keys, v = this.v, sp = 60 * dt * (0.4 + v.dist / 200);
    if (k.ArrowLeft) this._panBy(sp * 8, 0);
    if (k.ArrowRight) this._panBy(-sp * 8, 0);
    if (k.ArrowUp) this._panBy(0, sp * 8);
    if (k.ArrowDown) this._panBy(0, -sp * 8);
    if (k['+'] || k['=']) v.dist = Q.clamp(v.dist * Math.exp(-dt * 1.6), Q.CAM_LIMIT.distMin, Q.CAM_LIMIT.distMax);
    if (k['-'] || k['_']) v.dist = Q.clamp(v.dist * Math.exp(dt * 1.6), Q.CAM_LIMIT.distMin, Q.CAM_LIMIT.distMax);
    this.apply();
  };
})();
