/* 17-camera.js — 镜头：全手动。拖动平移（抓住地面），右键/Shift 拖动转视角和俯仰，滚轮缩放；
 * 触屏单指平移、双指捏合缩放/旋转/上下推俯仰；方向键平移，加减号缩放。 */
(function () {
'use strict';
var QM = window.QM, PI = Math.PI, D2R = PI / 180, clamp = QM.clamp;
var C = QM.cam = {
  tx: 0, tz: 0, dist: 90, yaw: 0, po: 0,            // 当前值（po 为相对“随缩放自动俯仰”的偏移）
  gx: 0, gz: 0, gd: 90, gyaw: 0, gpo: 0,            // 目标值（惯性追随）
  minD: 5, maxD: 460, fov: 32, ortho: null, onInteract: null, moved: true
};
/* 随缩放自动变化的俯仰：贴近街面时平视，拉远时俯瞰 */
function autoPitch(d) { var t = Math.log(d / 5) / Math.log(330 / 5); return (9 + 37 * Math.pow(clamp(t, 0, 1), 0.85)) * D2R; }
C.autoPitch = autoPitch;
C.pitchOf = function (d, po) { return clamp(autoPitch(d) + po, 3.5 * D2R, 88 * D2R); };
C.pitch = function () { return C.pitchOf(C.dist, C.po); };
var XMIN, XMAX, ZMIN = -25, ZMAX = 27, camera, dom;
function limit() {
  C.gx = clamp(C.gx, XMIN, XMAX); C.gz = clamp(C.gz, ZMIN, ZMAX); C.gd = clamp(C.gd, C.minD, C.maxD);
  var p = clamp(autoPitch(C.gd) + C.gpo, 3.5 * D2R, 88 * D2R); C.gpo = p - autoPitch(C.gd);
}
C.init = function (cam, el) {
  camera = cam; dom = el; XMIN = QM.ux(QM.UMIN) - 2; XMAX = QM.ux(QM.UMAX) + 2;
  bind();
};
C.set = function (o, now) {
  if (o.u !== undefined) C.gx = QM.ux(o.u); if (o.v !== undefined) C.gz = QM.vz(o.v); if (o.x !== undefined) C.gx = o.x; if (o.z !== undefined) C.gz = o.z;
  if (o.dist !== undefined) C.gd = o.dist; if (o.yaw !== undefined) C.gyaw = o.yaw * D2R;
  if (o.pitch !== undefined) C.gpo = o.pitch * D2R - autoPitch(C.gd); else if (o.po !== undefined) C.gpo = o.po;
  limit(); if (now) { C.tx = C.gx; C.tz = C.gz; C.dist = C.gd; C.yaw = C.gyaw; C.po = C.gpo; } C.moved = true;
};
function place() {
  var p = C.pitch(), d = C.dist, lift = 1.35 * (1 - QM.smooth(7, 55, d)), ty = QM.surf(C.tx, C.tz) + lift;
  var cx = C.tx + Math.sin(C.yaw) * Math.cos(p) * d, cz = C.tz + Math.cos(C.yaw) * Math.cos(p) * d, cy = ty + Math.sin(p) * d;
  var g = QM.surf(cx, cz) + 0.45; if (cy < g) cy = g;
  camera.position.set(cx, cy, cz); camera.lookAt(C.tx, ty, C.tz); C.ty = ty;
  camera.near = Math.max(0.25, d * 0.02); camera.far = d * 6 + 900; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
}
C.update = function (dt) {
  // 键盘连续移动
  var k = keys, sp = C.gd * 0.9 * dt, moved = false;
  if (k.ArrowLeft || k.ArrowRight || k.ArrowUp || k.ArrowDown) {
    var rx = Math.cos(C.yaw), rz = -Math.sin(C.yaw), fx = -Math.sin(C.yaw), fz = -Math.cos(C.yaw), mx = (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0), mz = (k.ArrowUp ? 1 : 0) - (k.ArrowDown ? 1 : 0);
    if (k.Shift) { C.gyaw += mx * dt * 0.9; C.gpo += mz * dt * 0.6; } else { C.gx += (rx * mx + fx * mz) * sp; C.gz += (rz * mx + fz * mz) * sp; }
    moved = true;
  }
  if (k.zin) { C.gd *= Math.exp(-dt * 1.4); moved = true; } if (k.zout) { C.gd *= Math.exp(dt * 1.4); moved = true; }
  if (moved) { limit(); touchUI(); }
  var a = 1 - Math.exp(-dt * 11), e = Math.abs(C.gx - C.tx) + Math.abs(C.gz - C.tz) + Math.abs(C.gd - C.dist) / C.dist + Math.abs(C.gyaw - C.yaw) + Math.abs(C.gpo - C.po);
  if (e > 1e-5 || C.moved) {
    C.tx += (C.gx - C.tx) * a; C.tz += (C.gz - C.tz) * a; C.dist *= Math.pow(C.gd / C.dist, a); C.yaw += (C.gyaw - C.yaw) * a; C.po += (C.gpo - C.po) * a;
    place(); C.moved = false; return true;
  }
  place(); return false;
};
C.resize = function (w, h) {
  var asp = w / h; camera.aspect = asp; camera.fov = asp >= 1 ? C.fov : clamp(C.fov + (1 - asp) * 30, C.fov, 50); camera.updateProjectionMatrix(); C.vw = w; C.vh = h; C.moved = true;
};
/* 屏幕点（像素）射到 y = h 的水平面上，返回 [x, z]；射线近乎水平时返回 null */
var ray = null, ndc = null;
C.ground = function (px, py, h) {
  if (!ray) { ray = new THREE.Raycaster(); ndc = new THREE.Vector2(); }
  ndc.set(px / C.vw * 2 - 1, -(py / C.vh) * 2 + 1); ray.setFromCamera(ndc, camera);
  var o = ray.ray.origin, d = ray.ray.direction; if (d.y > -0.02) return null;
  var t = (h - o.y) / d.y; if (t < 0 || t > 3000) return null; return [o.x + d.x * t, o.z + d.z * t];
};
/* 当前视野落在地面上的范围（原画坐标），给导航条画框用 */
C.footprint = function () {
  var pts = [[0, 0], [0.5, 0], [1, 0], [0, 0.5], [1, 0.5], [0, 1], [0.5, 1], [1, 1]], u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9, i, cap = Math.max(26, C.dist * 2.5 + 10);   // 镜头压得很平时视线会伸到极远处，框只算到看得清的距离
  for (i = 0; i < pts.length; i++) {
    var g = C.ground(pts[i][0] * C.vw, pts[i][1] * C.vh, 0), x, z;
    if (g) { x = g[0]; z = g[1]; var dx = x - camera.position.x, dz = z - camera.position.z, l = Math.sqrt(dx * dx + dz * dz); if (l > cap) { x = camera.position.x + dx / l * cap; z = camera.position.z + dz / l * cap; } }
    else { ndc.set(pts[i][0] * 2 - 1, -(pts[i][1] * 2 - 1)); ray.setFromCamera(ndc, camera); var d = ray.ray.direction, hl = Math.sqrt(d.x * d.x + d.z * d.z) || 1; x = camera.position.x + d.x / hl * cap; z = camera.position.z + d.z / hl * cap; }
    var u = QM.xu(x), v = QM.zv(z); if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v;
  }
  return { u0: u0, u1: u1, v0: v0, v1: v1 };
};
function touchUI() { if (C.onInteract) C.onInteract(); }

/* ---------- 输入 ---------- */
var keys = {}, drag = null, touches = {}, tstate = null;
function bind() {
  dom.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  dom.addEventListener('mousedown', function (e) {
    e.preventDefault(); var rot = e.button === 2 || e.shiftKey || e.button === 1;
    drag = { rot: rot, x: e.clientX, y: e.clientY, g: rot ? null : C.ground(e.clientX, e.clientY, C.ty || 0) }; dom.classList.add('grabbing');
  });
  window.addEventListener('mousemove', function (e) {
    if (!drag) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    if (drag.rot) { C.gyaw -= dx * 0.0052; C.gpo += dy * 0.0042; } else panBy(drag, e.clientX, e.clientY, dx, dy);
    limit(); touchUI();
  });
  window.addEventListener('mouseup', function () { drag = null; dom.classList.remove('grabbing'); });
  dom.addEventListener('wheel', function (e) {
    e.preventDefault(); var dy = e.deltaY * (e.deltaMode === 1 ? 32 : 1), f = Math.exp(clamp(dy, -240, 240) * 0.0014), od = C.gd, nd = clamp(od * f, C.minD, C.maxD);
    var g = C.ground(e.clientX, e.clientY, C.ty || 0);
    if (g) { var k = 1 - nd / od, lx = g[0] - C.tx, lz = g[1] - C.tz, ll = Math.sqrt(lx * lx + lz * lz), cap = od * 1.2; if (ll > cap) { lx *= cap / ll; lz *= cap / ll; } C.gx += lx * k; C.gz += lz * k; }
    C.gd = nd; limit(); touchUI();
  }, { passive: false });
  window.addEventListener('keydown', function (e) {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range') return;
    var k = e.key; if (k === '+' || k === '=' || k === 'Add') { keys.zin = true; e.preventDefault(); } else if (k === '-' || k === '_' || k === 'Subtract') { keys.zout = true; e.preventDefault(); }
    else if (k.indexOf('Arrow') === 0) { keys[k] = true; e.preventDefault(); } else if (k === 'Shift') keys.Shift = true;
  });
  window.addEventListener('keyup', function (e) { var k = e.key; if (k === '+' || k === '=' || k === 'Add') keys.zin = false; else if (k === '-' || k === '_' || k === 'Subtract') keys.zout = false; else keys[k] = false; });
  window.addEventListener('blur', function () { keys = {}; drag = null; });
  dom.addEventListener('touchstart', onTouch, { passive: false }); dom.addEventListener('touchmove', onTouch, { passive: false });
  dom.addEventListener('touchend', onTouchEnd, { passive: false }); dom.addEventListener('touchcancel', onTouchEnd, { passive: false });
}
function panBy(st, x, y, dx, dy) {
  var g = C.ground(x, y, C.ty || 0);
  if (st.g && g) {
    var mx = st.g[0] - g[0], mz = st.g[1] - g[1], l = Math.sqrt(mx * mx + mz * mz), cap = C.dist * 0.35; if (l > cap) { mx *= cap / l; mz *= cap / l; }
    C.gx += mx; C.gz += mz; C.tx += mx; C.tz += mz; limit(); C.tx = clamp(C.tx, XMIN, XMAX); C.tz = clamp(C.tz, ZMIN, ZMAX); place();
  } else {
    var k = 2 * C.dist * Math.tan(camera.fov * D2R / 2) / C.vh, sp = Math.max(0.3, Math.sin(C.pitch()));
    C.gx += (-Math.cos(C.yaw) * dx - Math.sin(C.yaw) * dy / sp) * k; C.gz += (Math.sin(C.yaw) * dx - Math.cos(C.yaw) * dy / sp) * k;
  }
}
function onTouch(e) {
  e.preventDefault(); var ts = e.touches, n = ts.length;
  if (n === 1) {
    var t = ts[0];
    if (!tstate || tstate.n !== 1) { tstate = { n: 1, x: t.clientX, y: t.clientY, g: C.ground(t.clientX, t.clientY, C.ty || 0) }; return; }
    var dx = t.clientX - tstate.x, dy = t.clientY - tstate.y; tstate.x = t.clientX; tstate.y = t.clientY; panBy(tstate, t.clientX, t.clientY, dx, dy); limit(); touchUI();
  } else if (n >= 2) {
    var a = ts[0], b = ts[1], cx = (a.clientX + b.clientX) / 2, cy = (a.clientY + b.clientY) / 2, ddx = b.clientX - a.clientX, ddy = b.clientY - a.clientY, sep = Math.sqrt(ddx * ddx + ddy * ddy) || 1, ang = Math.atan2(ddy, ddx);
    if (!tstate || tstate.n !== 2) { tstate = { n: 2, cx: cx, cy: cy, sep: sep, ang: ang }; return; }
    var f = tstate.sep / sep, da = QM.wrapPi(ang - tstate.ang), my = cy - tstate.cy, mxp = cx - tstate.cx;
    C.gd = clamp(C.gd * f, C.minD, C.maxD); C.gyaw -= da; C.gpo += my * 0.005;
    var k2 = 2 * C.dist * Math.tan(camera.fov * D2R / 2) / C.vh; C.gx += -Math.cos(C.yaw) * mxp * k2; C.gz += Math.sin(C.yaw) * mxp * k2;
    tstate.cx = cx; tstate.cy = cy; tstate.sep = sep; tstate.ang = ang; limit(); touchUI();
  }
}
function onTouchEnd(e) { e.preventDefault(); tstate = null; if (e.touches.length) onTouch(e); }
})();
