/* Qwen4-Max · view: manual camera rig + UI (section title, nav strip, panel, tags). */
(function () {
  'use strict';
  var W = window.W;
  W.DEFAULT_VIEW = { x: 520, z: 5, yaw: 0, pitch: 0.62, dist: 108 };
  W.CAM_LIMIT = { distMin: 12, distMax: 1300, pitchMin: 0.1, pitchMax: 1.45 };
  W.onUserAct = null;

  W.CameraRig = function (camera, dom) {
    this.camera = camera; this.dom = dom;
    this.t = Object.assign({}, W.DEFAULT_VIEW);
    this.keys = {}; this._drag = null; this._touch = null;
    var self = this;
    dom.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    dom.addEventListener('pointerdown', function (e) {
      dom.setPointerCapture(e.pointerId);
      self._drag = { x: e.clientX, y: e.clientY, rot: e.button === 2 || e.shiftKey };
      if (W.onUserAct) W.onUserAct();
    });
    dom.addEventListener('pointermove', function (e) {
      if (!self._drag) return;
      var dx = e.clientX - self._drag.x, dy = e.clientY - self._drag.y;
      self._drag.x = e.clientX; self._drag.y = e.clientY;
      if (self._drag.rot) {
        self.t.yaw -= dx * 0.005;
        self.t.pitch = W.clamp(self.t.pitch + dy * 0.004, W.CAM_LIMIT.pitchMin, W.CAM_LIMIT.pitchMax);
      } else self._panBy(dx, dy);
    });
    dom.addEventListener('pointerup', function () { self._drag = null; });
    dom.addEventListener('wheel', function (e) {
      e.preventDefault();
      self.t.dist = W.clamp(self.t.dist * (e.deltaY > 0 ? 1.12 : 0.89), W.CAM_LIMIT.distMin, W.CAM_LIMIT.distMax);
      if (W.onUserAct) W.onUserAct();
    }, { passive: false });
    /* touch pinch */
    dom.addEventListener('touchstart', function (e) { if (e.touches.length === 2) self._touch = self._pinch(e); }, { passive: true });
    dom.addEventListener('touchmove', function (e) {
      if (e.touches.length === 2 && self._touch) {
        var p = self._pinch(e);
        self.t.dist = W.clamp(self.t.dist * self._touch.d / p.d, W.CAM_LIMIT.distMin, W.CAM_LIMIT.distMax);
        self.t.yaw -= (p.a - self._touch.a);
        self._touch = p; e.preventDefault();
      }
    }, { passive: false });
    dom.addEventListener('touchend', function () { self._touch = null; });
    window.addEventListener('keydown', function (e) { self.keys[e.key] = true; if (W.onUserAct) W.onUserAct(); });
    window.addEventListener('keyup', function (e) { self.keys[e.key] = false; });
    this.apply();
  };
  W.CameraRig.prototype._pinch = function (e) {
    var a = e.touches[0], b = e.touches[1];
    return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), a: Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX) };
  };
  W.CameraRig.prototype._panBy = function (dx, dy) {
    var k = this.t.dist * 0.0016, y = this.t.yaw;
    var rx = Math.cos(y), rz = -Math.sin(y);
    var fx = Math.sin(y), fz = Math.cos(y);
    this.t.x += (-dx * rx + dy * fx) * k;
    this.t.z += (-dx * rz + dy * fz) * k;
    this.t.x = W.clamp(this.t.x, -40, W.L + 40);
    this.t.z = W.clamp(this.t.z, -160, 160);
  };
  W.CameraRig.prototype.updateKeys = function (dt) {
    var k = this.keys, sp = this.t.dist * dt * 0.9, y = this.t.yaw;
    var rx = Math.cos(y), rz = -Math.sin(y), fx = Math.sin(y), fz = Math.cos(y);
    if (k.ArrowLeft) { this.t.x -= rx * sp; this.t.z -= rz * sp; }
    if (k.ArrowRight) { this.t.x += rx * sp; this.t.z += rz * sp; }
    if (k.ArrowUp) { this.t.x -= fx * sp; this.t.z -= fz * sp; }
    if (k.ArrowDown) { this.t.x += fx * sp; this.t.z += fz * sp; }
    if (k['+'] || k['=']) this.t.dist = W.clamp(this.t.dist * (1 - dt * 1.5), W.CAM_LIMIT.distMin, W.CAM_LIMIT.distMax);
    if (k['-']) this.t.dist = W.clamp(this.t.dist * (1 + dt * 1.5), W.CAM_LIMIT.distMin, W.CAM_LIMIT.distMax);
    this.t.x = W.clamp(this.t.x, -40, W.L + 40); this.t.z = W.clamp(this.t.z, -160, 160);
  };
  W.CameraRig.prototype.apply = function () {
    var t = this.t, cp = Math.cos(t.pitch), sp = Math.sin(t.pitch);
    this.camera.position.set(t.x + Math.sin(t.yaw) * cp * t.dist, sp * t.dist + 2, t.z + Math.cos(t.yaw) * cp * t.dist);
    this.camera.lookAt(t.x, 2, t.z);
  };
  W.CameraRig.prototype.setView = function (o) { Object.assign(this.t, o); this.apply(); };
  Object.defineProperty(W.CameraRig.prototype, 'v', { get: function () { return this.t; } });
  W.CameraRig.prototype.reset = function () { this.t = Object.assign({}, W.DEFAULT_VIEW); this.apply(); };
  W.CameraRig.prototype.jumpTo = function (x) { this.t.x = x; this.apply(); };

  /* ---- UI ---- */
  W.UI = function (rig, camera, pois) {
    this.rig = rig; this.camera = camera; this.pois = pois;
    this.secTitle = document.getElementById('secTitle');
    this.secDesc = document.getElementById('secDesc');
    this.frame = document.getElementById('frame');
    this.navIn = document.getElementById('navIn');
    this.thumb = document.getElementById('thumb');
    this.labels = document.getElementById('labels');
    this.showTags = true; this._lastSec = -1;
    this.tags = pois.map(function (p) {
      var d = document.createElement('div'); d.className = 'tag'; d.textContent = p.name;
      document.getElementById('labels').appendChild(d); return d;
    });
    var self = this;
    /* nav click / drag */
    function navJump(e) {
      var rect = self.thumb.getBoundingClientRect();
      var fx = W.clamp((e.clientX - rect.left) / rect.width, 0, 1);
      rig.jumpTo(fx * W.L); if (W.onUserAct) W.onUserAct();
    }
    this.thumb.addEventListener('pointerdown', function (e) { navJump(e); self._navDrag = true; });
    window.addEventListener('pointermove', function (e) { if (self._navDrag) navJump(e); });
    window.addEventListener('pointerup', function () { self._navDrag = false; });
    /* sliders */
    this.rZoom = document.getElementById('rngZoom'); this.rPitch = document.getElementById('rngPitch'); this.rYaw = document.getElementById('rngYaw');
    this.rZoom.addEventListener('input', function () { rig.t.dist = W.CAM_LIMIT.distMin * Math.pow(W.CAM_LIMIT.distMax / W.CAM_LIMIT.distMin, 1 - self.rZoom.value / 100); rig.apply(); });
    this.rPitch.addEventListener('input', function () { rig.t.pitch = W.CAM_LIMIT.pitchMin + self.rPitch.value / 100 * (W.CAM_LIMIT.pitchMax - W.CAM_LIMIT.pitchMin); rig.apply(); });
    this.rYaw.addEventListener('input', function () { rig.t.yaw = (self.rYaw.value / 100 - 0.5) * Math.PI * 2; rig.apply(); });
    document.getElementById('btnTags').addEventListener('click', function () { self.showTags = !self.showTags; self.labels.classList.toggle('hide', !self.showTags); });
    document.getElementById('btnReset').addEventListener('click', function () { rig.reset(); });
    var panel = document.getElementById('panel');
    document.getElementById('panelToggle').addEventListener('click', function () { panel.classList.toggle('collapsed'); });
    if (window.innerWidth < 720) panel.classList.add('collapsed');
    W.onUserAct = function () { var h = document.getElementById('hint'); if (h) h.classList.add('fade'); };
  };
  W.UI.prototype.update = function () {
    var t = this.rig.t, i;
    /* section title */
    var si = 0;
    for (i = 0; i < W.SECTIONS.length; i++) if (t.x >= W.SECTIONS[i].x0 && t.x < W.SECTIONS[i].x1) si = i;
    if (si !== this._lastSec) {
      this._lastSec = si;
      this.secTitle.textContent = W.SECTIONS[si].name;
      this.secDesc.textContent = W.SECTIONS[si].desc;
    }
    /* nav frame */
    var aspect = this.camera.aspect, fov = this.camera.fov * Math.PI / 180;
    var span = 2 * t.dist * Math.tan(fov / 2) * aspect * 1.08;
    var w = this.thumb.clientWidth;
    var left = (t.x - span / 2) / W.L * w, fw = span / W.L * w;
    this.frame.style.left = W.clamp(left, 0, w) + 'px';
    this.frame.style.width = W.clamp(fw, 10, w) + 'px';
    /* sliders echo */
    this.rZoom.value = 100 * (1 - Math.log(t.dist / W.CAM_LIMIT.distMin) / Math.log(W.CAM_LIMIT.distMax / W.CAM_LIMIT.distMin));
    this.rPitch.value = 100 * (t.pitch - W.CAM_LIMIT.pitchMin) / (W.CAM_LIMIT.pitchMax - W.CAM_LIMIT.pitchMin);
    this.rYaw.value = 100 * (t.yaw / (Math.PI * 2) + 0.5);
    /* projected tags */
    if (this.showTags) {
      var v = new THREE.Vector3(), cw = window.innerWidth, ch = window.innerHeight;
      for (i = 0; i < this.pois.length; i++) {
        var p = this.pois[i];
        v.set(p.x, p.y, p.z).project(this.camera);
        var el = this.tags[i];
        if (v.z > 1 || v.x < -1.1 || v.x > 1.1 || v.y < -1.1 || v.y > 1.1) { el.style.display = 'none'; continue; }
        el.style.display = '';
        el.style.left = ((v.x + 1) / 2 * cw) + 'px';
        el.style.top = ((1 - v.y) / 2 * ch) + 'px';
      }
    }
  };
})();