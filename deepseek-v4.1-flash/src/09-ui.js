/* 09-ui.js — 标题、缩略图导航条、视角面板、题签、操作提示 */
(function () {
  'use strict';
  var Q = window.Q;
  var _v = new THREE.Vector3();

  Q.UI = function (rig, camera, pois) {
    var self = this;
    this.rig = rig; this.cam = camera; this.pois = pois;
    this.labelsOn = true;
    this.curSection = -1;
    this.navDrag = false;
    this.el = {
      secTitle: document.getElementById('secTitle'),
      secDesc: document.getElementById('secDesc'),
      frame: document.getElementById('frame'),
      thumb: document.getElementById('thumb'),
      navIn: document.getElementById('navIn'),
      panel: document.getElementById('panel'),
      panelHead: document.getElementById('panelHead'),
      panelToggle: document.getElementById('panelToggle'),
      rngZoom: document.getElementById('rngZoom'),
      rngPitch: document.getElementById('rngPitch'),
      rngYaw: document.getElementById('rngYaw'),
      btnTags: document.getElementById('btnTags'),
      btnReset: document.getElementById('btnReset'),
      hint: document.getElementById('hint'),
      labels: document.getElementById('labels')
    };
    // 题签
    this.tags = pois.map(function (p) {
      var d = document.createElement('div');
      d.className = 'tag' + (p.big ? ' big' : '');
      d.textContent = p.name;
      self.el.labels.appendChild(d);
      return d;
    });
    // 视角面板
    if (window.innerWidth < 720) this.el.panel.classList.add('collapsed');
    this.el.panelHead.addEventListener('click', function () {
      var c = self.el.panel.classList.toggle('collapsed');
      self.el.panelToggle.textContent = c ? '▸' : '▾';
    });
    this.el.rngZoom.addEventListener('input', function () {
      var L = Q.CAM_LIMIT, v = +this.value / 100;
      self.rig.setView({ dist: L.distMax * Math.pow(L.distMin / L.distMax, v) });
      self.rig._touch();
    });
    this.el.rngPitch.addEventListener('input', function () {
      var L = Q.CAM_LIMIT, v = +this.value / 100;
      self.rig.setView({ pitch: L.pitchMin + (L.pitchMax - L.pitchMin) * v });
      self.rig._touch();
    });
    this.el.rngYaw.addEventListener('input', function () {
      self.rig.setView({ yaw: (+this.value / 100) * Math.PI * 2 - Math.PI });
      self.rig._touch();
    });
    this.el.btnTags.addEventListener('click', function () {
      self.labelsOn = !self.labelsOn;
      self.el.btnTags.classList.toggle('on', self.labelsOn);
    });
    this.el.btnReset.addEventListener('click', function () { self.rig.reset(); });
    // 缩略图导航条
    function navTo(e) {
      var r = self.el.thumb.getBoundingClientRect();
      var f = Q.clamp((e.clientX - r.left) / r.width, 0, 1);
      self.rig.jumpTo(f);
    }
    this.el.navIn.addEventListener('pointerdown', function (e) {
      self.navDrag = true;
      try { self.el.navIn.setPointerCapture(e.pointerId); } catch (err) { }
      navTo(e); self.rig._touch(); e.preventDefault();
    });
    this.el.navIn.addEventListener('pointermove', function (e) { if (self.navDrag) navTo(e); });
    this.el.navIn.addEventListener('pointerup', function () { self.navDrag = false; });
    this.el.navIn.addEventListener('pointercancel', function () { self.navDrag = false; });
    Q.onUserAct = function () { self.el.hint.classList.add('off'); };
  };

  Q.UI.prototype.update = function () {
    var v = this.rig.v, cam = this.cam, el = this.el, L = Q.CAM_LIMIT, i;
    // 段落标题
    var sec = 0;
    for (i = 0; i < Q.SECTIONS.length; i++) { if (v.x >= Q.SECTIONS[i].x0 && v.x < Q.SECTIONS[i].x1) { sec = i; break; } }
    if (sec !== this.curSection) {
      this.curSection = sec;
      el.secTitle.textContent = Q.SECTIONS[sec].title;
      el.secDesc.textContent = Q.SECTIONS[sec].desc;
    }
    // 导航条视野框
    var fov = cam.fov * Math.PI / 180;
    var span = 2 * v.dist * Math.tan(fov / 2) * cam.aspect * 1.08;
    var wPct = Q.clamp(span / Q.L * 100, 2.5, 100);
    var lPct = Q.clamp((v.x - span / 2) / Q.L * 100, 0, 100 - wPct);
    el.frame.style.left = lPct + '%';
    el.frame.style.width = wPct + '%';
    // 滑杆回显（不在拖动时）
    if (document.activeElement !== el.rngZoom) {
      el.rngZoom.value = Math.round(100 * Math.log(v.dist / L.distMax) / Math.log(L.distMin / L.distMax));
    }
    if (document.activeElement !== el.rngPitch) {
      el.rngPitch.value = Math.round(100 * (v.pitch - L.pitchMin) / (L.pitchMax - L.pitchMin));
    }
    if (document.activeElement !== el.rngYaw) {
      var y = v.yaw % (Math.PI * 2); if (y > Math.PI) y -= Math.PI * 2; if (y < -Math.PI) y += Math.PI * 2;
      el.rngYaw.value = Math.round(100 * (y + Math.PI) / (Math.PI * 2));
    }
    // 题签
    var W = window.innerWidth, H = window.innerHeight;
    var show = this.labelsOn && !document.body.classList.contains('clean');
    for (i = 0; i < this.pois.length; i++) {
      var p = this.pois[i], tag = this.tags[i];
      if (!show) { tag.style.display = 'none'; continue; }
      _v.set(p.x, p.y, p.z).project(cam);
      if (_v.z > 1 || _v.z < -1 || _v.x < -1.05 || _v.x > 1.05 || _v.y < -1.05 || _v.y > 1.05) { tag.style.display = 'none'; continue; }
      tag.style.display = 'block';
      tag.style.left = ((_v.x * 0.5 + 0.5) * W).toFixed(1) + 'px';
      tag.style.top = ((-_v.y * 0.5 + 0.5) * H).toFixed(1) + 'px';
    }
  };
})();
