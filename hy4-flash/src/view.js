/* view.js — manual camera rig and the Chinese interface */
(function () {
  'use strict';
  var H = window.H;
  H.DEFAULT_VIEW = { x: 520, z: 12, yaw: 0, pitch: 0.62, dist: 108 };
  H.CAM_LIMIT = { distMin: 12, distMax: 1300, pitchMin: 0.08, pitchMax: 1.46 };

  H.CameraRig = function (camera, dom) {
    this.cam = camera; this.dom = dom;
    this.v = {};
    this.reset();
    this._drag = null; this._lastPinch = 0; this._keys = {};
    var self = this;
    function pos(e) { return { x: e.clientX, y: e.clientY }; }
    dom.addEventListener('pointerdown', function (e) {
      if (e.button === 1) return;
      dom.setPointerCapture(e.pointerId);
      self._drag = { mode: (e.button === 2 || e.shiftKey) ? 'rotate' : 'pan', x: e.clientX, y: e.clientY, id: e.pointerId };
      dom.classList.add('drag');
      H.onUserAct(); e.preventDefault();
    });
    dom.addEventListener('pointermove', function (e) {
      var d = self._drag;
      if (!d || d.id !== e.pointerId) return;
      var dx = e.clientX - d.x, dy = e.clientY - d.y;
      d.x = e.clientX; d.y = e.clientY;
      if (d.mode === 'rotate') {
        self.v.yaw -= dx * 0.006;
        self.v.pitch = H.clamp(self.v.pitch + dy * 0.004, H.CAM_LIMIT.pitchMin, H.CAM_LIMIT.pitchMax);
      } else self._panBy(dx, dy);
      self.apply();
    });
    function up(e) { if (self._drag && self._drag.id === e.pointerId) { self._drag = null; dom.classList.remove('drag'); } }
    dom.addEventListener('pointerup', up); dom.addEventListener('pointercancel', up);
    dom.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    dom.addEventListener('wheel', function (e) {
      var L = H.CAM_LIMIT;
      self.v.dist = H.clamp(self.v.dist * Math.exp(e.deltaY * 0.0011), L.distMin, L.distMax);
      self.apply(); H.onUserAct(); e.preventDefault();
    }, { passive: false });
    dom.addEventListener('touchstart', function (e) {
      if (e.touches.length === 2) {
        self._lastPinch = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      }
    }, { passive: true });
    dom.addEventListener('touchmove', function (e) {
      if (e.touches.length === 2) {
        var d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        if (self._lastPinch) {
          var L = H.CAM_LIMIT;
          self.v.dist = H.clamp(self.v.dist * self._lastPinch / d, L.distMin, L.distMax);
          self.apply();
        }
        self._lastPinch = d; e.preventDefault();
      }
    }, { passive: false });
    window.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown' ||
        e.key === '+' || e.key === '=' || e.key === '-' || e.key === '_') {
        self._keys[e.key] = true; H.onUserAct(); e.preventDefault();
      }
    });
    window.addEventListener('keyup', function (e) { self._keys[e.key] = false; });
  };
  H.CameraRig.prototype._touch = function () { H.onUserAct && H.onUserAct(); };
  H.CameraRig.prototype._panBy = function (dx, dy) {
    var k = this.v.dist * 0.00155;
    this.v.x = H.clamp(this.v.x - dx * k, -60, H.W + 60);
    this.v.z = H.clamp(this.v.z - dy * k, -260, 280);
  };
  H.CameraRig.prototype.setView = function (o) {
    for (var k in o) if (o[k] !== undefined) this.v[k] = o[k];
    var L = H.CAM_LIMIT;
    this.v.dist = H.clamp(this.v.dist, L.distMin, L.distMax);
    this.v.pitch = H.clamp(this.v.pitch, L.pitchMin, L.pitchMax);
    this.apply();
  };
  H.CameraRig.prototype.reset = function () { this.setView(H.DEFAULT_VIEW); };
  H.CameraRig.prototype.jumpTo = function (f) {
    this.v.x = H.clamp(f * H.W, 0, H.W); this.apply();
  };
  H.CameraRig.prototype.apply = function () {
    var v = this.v, cp = Math.cos(v.pitch), sp = Math.sin(v.pitch);
    this.cam.position.set(v.x + Math.sin(v.yaw) * v.dist * cp, 2.6 + v.dist * sp, v.z + Math.cos(v.yaw) * v.dist * cp);
    this.cam.lookAt(v.x, 2.6, v.z);
  };
  H.CameraRig.prototype.updateKeys = function (dt) {
    var k = this._keys, v = this.v, s = v.dist * 0.0009 * dt * 60;
    if (k.ArrowLeft) v.x -= s;
    if (k.ArrowRight) v.x += s;
    if (k.ArrowUp) v.z -= s;
    if (k.ArrowDown) v.z += s;
    if (k['+'] || k['=']) v.dist *= Math.pow(0.94, dt * 60);
    if (k['-'] || k._) v.dist *= Math.pow(1.06, dt * 60);
    var L = H.CAM_LIMIT;
    v.dist = H.clamp(v.dist, L.distMin, L.distMax);
    v.x = H.clamp(v.x, -60, H.W + 60); v.z = H.clamp(v.z, -260, 280);
    if (k.ArrowLeft || k.ArrowRight || k.ArrowUp || k.ArrowDown || k['+'] || k['='] || k['-'] || k._) this.apply();
  };

  H.UI = function (rig, camera, pois) {
    this.rig = rig; this.cam = camera; this.pois = pois;
    this.labelsOn = true; this.cur = -1; this.drag = false;
    var self = this;
    this.el = {};
    ['secTitle', 'secDesc', 'frame', 'thumb', 'nav', 'panel', 'panelHead', 'panelToggle',
      'rngZoom', 'rngPitch', 'rngYaw', 'btnTags', 'btnReset', 'hint', 'labels'].forEach(function (id) {
      self.el[id] = document.getElementById(id);
    });
    this.tags = pois.map(function (p) {
      var d = document.createElement('div');
      d.className = 'tag' + (p.big ? ' big' : '');
      d.textContent = p.name; self.el.labels.appendChild(d); return d;
    });
    if (window.innerWidth < 720) this.el.panel.classList.add('collapsed');
    this.el.panelHead.addEventListener('click', function () {
      var c = self.el.panel.classList.toggle('collapsed');
      self.el.panelToggle.textContent = c ? '▸' : '▾';
    });
    this.el.rngZoom.addEventListener('input', function () {
      var L = H.CAM_LIMIT, f = +this.value / 100;
      rig.setView({ dist: L.distMax * Math.pow(L.distMin / L.distMax, f) }); rig._touch();
    });
    this.el.rngPitch.addEventListener('input', function () {
      var L = H.CAM_LIMIT;
      rig.setView({ pitch: L.pitchMin + (L.pitchMax - L.pitchMin) * (+this.value / 100) }); rig._touch();
    });
    this.el.rngYaw.addEventListener('input', function () {
      rig.setView({ yaw: (+this.value / 100) * Math.PI * 2 - Math.PI }); rig._touch();
    });
    this.el.btnTags.addEventListener('click', function () {
      self.labelsOn = !self.labelsOn;
      self.el.btnTags.classList.toggle('on', self.labelsOn);
    });
    this.el.btnReset.addEventListener('click', function () { rig.reset(); rig._touch(); });
    function nav(e) {
      var r = self.el.thumb.getBoundingClientRect();
      rig.jumpTo(H.clamp((e.clientX - r.left) / r.width, 0, 1)); rig._touch();
    }
    this.el.nav.addEventListener('pointerdown', function (e) {
      self.drag = true; try { self.el.nav.setPointerCapture(e.pointerId); } catch (err) { }
      nav(e); e.preventDefault();
    });
    this.el.nav.addEventListener('pointermove', function (e) { if (self.drag) nav(e); });
    this.el.nav.addEventListener('pointerup', function () { self.drag = false; });
    this.el.nav.addEventListener('pointercancel', function () { self.drag = false; });
    H.onUserAct = function () { self.el.hint.classList.add('off'); };
  };

  var _v = new THREE.Vector3();
  H.UI.prototype.update = function () {
    var v = this.rig.v, cam = this.cam, el = this.el, i;
    var sec = 0;
    for (i = 0; i < H.SECTIONS.length; i++) {
      if (v.x >= H.SECTIONS[i].x0 && v.x < H.SECTIONS[i].x1) { sec = i; break; }
    }
    if (sec !== this.cur) {
      this.cur = sec;
      el.secTitle.textContent = H.SECTIONS[sec].title;
      el.secDesc.textContent = H.SECTIONS[sec].desc;
    }
    var fov = cam.fov * Math.PI / 180;
    var span = 2 * v.dist * Math.tan(fov / 2) * cam.aspect * 1.06;
    var wp = H.clamp(span / H.W * 100, 2.5, 100);
    el.frame.style.left = H.clamp((v.x - span / 2) / H.W * 100, 0, 100 - wp) + '%';
    el.frame.style.width = wp + '%';
    var L = H.CAM_LIMIT;
    if (document.activeElement !== el.rngZoom) el.rngZoom.value = Math.round(100 * Math.log(v.dist / L.distMax) / Math.log(L.distMin / L.distMax));
    if (document.activeElement !== el.rngPitch) el.rngPitch.value = Math.round(100 * (v.pitch - L.pitchMin) / (L.pitchMax - L.pitchMin));
    if (document.activeElement !== el.rngYaw) {
      var y = v.yaw % (Math.PI * 2); if (y > Math.PI) y -= Math.PI * 2; if (y < -Math.PI) y += Math.PI * 2;
      el.rngYaw.value = Math.round(100 * (y + Math.PI) / (Math.PI * 2));
    }
    var W = window.innerWidth, Hh = window.innerHeight;
    var show = this.labelsOn && !document.body.classList.contains('clean');
    for (i = 0; i < this.pois.length; i++) {
      var p = this.pois[i], tag = this.tags[i];
      if (!show) { tag.style.display = 'none'; continue; }
      _v.set(p.x, p.y, p.z).project(cam);
      if (_v.z > 1 || _v.z < -1 || Math.abs(_v.x) > 1.05 || Math.abs(_v.y) > 1.05) { tag.style.display = 'none'; continue; }
      tag.style.display = 'block';
      tag.style.left = ((_v.x * 0.5 + 0.5) * W).toFixed(1) + 'px';
      tag.style.top = ((-_v.y * 0.5 + 0.5) * Hh).toFixed(1) + 'px';
    }
  };
})();
