/* 19-main.js — 启动与主循环 */
(function () {
'use strict';
var QM = window.QM, renderer, scene, camera, clock = { t: 0, last: 0 }, Q = {};
location.search.replace(/[?&]([^=&]+)=([^&]*)/g, function (m, k, v) { Q[k] = decodeURIComponent(v); });
QM.Q = Q;
function step(name, fn) { return { name: name, fn: fn }; }
function init() {
  var cv = document.getElementById('qm');
  try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!Q.dbg }); }
  catch (e) { fail('这台设备没有打开 WebGL，画卷无法展开。'); return; }
  QM.renderer = renderer; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Q.dpr ? +Q.dpr : 2));
  scene = QM.scene = new THREE.Scene(); scene.background = new THREE.Color(QM.PAL.silk);
  scene.fog = new THREE.Fog(QM.PAL.fog, 120, 520);
  camera = QM.camera = new THREE.PerspectiveCamera(32, 1, 0.3, 2000);
  scene.add(new THREE.AmbientLight(0xfff6ea, 0.37));
  scene.add(new THREE.HemisphereLight(0xfff8ee, 0x8f7a60, 0.30));
  var sun = new THREE.DirectionalLight(0xfff4e2, 0.47); sun.position.set(-0.45, 0.72, 0.62); scene.add(sun); QM.sun = sun;
  var steps = [
    step('调色铺绢', function () { QM.buildTextures(renderer); }),
    step('开河筑岸', function () { QM.buildTerrain(); QM.initGroundPaint(); }),
    step('立骨架', function () { if (QM.initRig) QM.initRig(); }),
    step('郊野春色', function () { if (Q.test) QM.tests[Q.test](); else if (QM.sceneCountry) QM.sceneCountry(); }),
    step('汴河虹桥', function () { if (!Q.test && QM.sceneRiver) QM.sceneRiver(); }),
    step('城门街市', function () { if (!Q.test && QM.sceneCity) QM.sceneCity(); }),
    step('合并网格', function () { if (QM.Pr) QM.Pr.finishSigns(); QM.finishStatic(scene, QM.H); QM.buildGround(scene); QM.buildWater(scene); }),
    step('人物登场', function () { if (QM.finishActors) QM.finishActors(scene); if (QM.initFx) QM.initFx(scene); }),
    step('展卷', function () { QM.cam.init(camera, cv); if (QM.initUI) QM.initUI(); resize(); startView(); })
  ];
  var i = 0, bar = document.getElementById('ldbar'), txt = document.getElementById('ldtxt'), t0 = performance.now();
  function next() {
    if (i >= steps.length) { QM.loadMs = Math.round(performance.now() - t0); done(); return; }
    var s = steps[i++]; if (txt) txt.textContent = s.name; if (bar) bar.style.width = Math.round(i / steps.length * 100) + '%';
    setTimeout(function () { try { s.fn(); } catch (e) { console.error('[' + s.name + ']', e && e.stack || e); fail('展卷时出了差错：' + s.name); window.QM_FAILED = true; return; } next(); }, 16);
  }
  /* 招牌上的字要用内嵌的楷体写，先等字体就绪（等不到就用系统楷体） */
  var started = false, go = function () { if (!started) { started = true; next(); } };
  if (document.fonts && document.fonts.load) { document.fonts.load('40px "QMKai"', '清明上河图十千脚店').then(go, go); setTimeout(go, 2500); } else go();
}
function fail(msg) { var t = document.getElementById('ldtxt'); if (t) t.textContent = msg; window.QM_FAILED = true; }
function startView() {
  var c = QM.cam;
  c.set({ u: Q.u !== undefined ? +Q.u : 5440, v: Q.v !== undefined ? +Q.v : 150, dist: Q.d !== undefined ? +Q.d : 82, yaw: Q.y !== undefined ? +Q.y : 0 }, true);
  if (Q.p !== undefined) c.set({ pitch: +Q.p }, true);
  QM.home = { x: c.gx, z: c.gz, dist: c.gd, yaw: 0, po: 0 };
}
function resize() {
  var w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); QM.cam.resize(w, h); if (QM.onResize) QM.onResize(w, h);
}
function done() {
  var ld = document.getElementById('loader'); if (ld) { ld.classList.add('gone'); if (Q.dbg) ld.style.display = 'none'; else setTimeout(function () { ld.style.display = 'none'; }, 900); }
  window.addEventListener('resize', resize);
  clock.last = performance.now(); requestAnimationFrame(frame);
  // 等一帧画出来再宣布就绪（截图工具用）
  requestAnimationFrame(function () { requestAnimationFrame(function () { window.QM_READY = true; }); });
}
QM.timeScale = 1;
function frame(now) {
  requestAnimationFrame(frame);
  if (QM.frozen) return;
  var dt = Math.min(0.1, (now - clock.last) / 1000); clock.last = now; dt *= QM.timeScale; clock.t += dt; QM.time = clock.t; QM.uTime.value = clock.t;
  render(dt);
}
function render(dt) {
  var c = QM.cam; c.update(dt);
  if (QM.dbgCam) QM.dbgCam();
  var d = c.dist; scene.fog.near = 60 + d * 1.5; scene.fog.far = 420 + d * 4.5;
  if (QM.matWater) QM.matWater.uniforms.uTime.value = clock.t;
  QM.uThin.value = 0.6 * QM.smooth(55, 300, d);
  QM.updateChunks(c.tx, d);
  if (QM.updateActors) QM.updateActors(dt, camera);
  if (QM.updateFx) QM.updateFx(dt, camera);
  renderer.render(scene, camera);
  if (QM.updateUI) QM.updateUI(dt);
}
/* 调试/截图：冻结时间推进若干秒后立刻画一帧 */
QM.dbgStep = function (sec) { var n = Math.max(1, Math.round(sec / 0.05)), i; for (i = 0; i < n; i++) { clock.t += 0.05; QM.time = clock.t; QM.uTime.value = clock.t; if (QM.updateActors) QM.updateActors(0.05, camera); if (QM.updateFx) QM.updateFx(0.05, camera); } render(0); };
/* 调试：按原画的斜投影（俯角 30° 的正交相机）画出 u0..u1 这一段，用来和参考图逐段对位 */
QM.dbgOrtho = function (u0, u1, th) {
  QM.frozen = true;
  th = (th || 30) * Math.PI / 180;
  var w = (u1 - u0) * 0.08, hh = 281 * 0.08 / 2, oc = new THREE.OrthographicCamera(-w / 2, w / 2, hh, -hh, 1, 900), cx = QM.ux((u0 + u1) / 2);
  oc.position.set(cx, Math.sin(th) * 300, Math.cos(th) * 300); oc.lookAt(cx, 0, 0); oc.updateMatrixWorld();
  scene.fog.near = 5000; scene.fog.far = 6000; QM.uBand.value.set(900, 901, -900, -901); QM.uEnd.value.set(900, 901);
  var ms = QM.chunks.meshes, i; for (i = 0; i < ms.length; i++) if (ms[i].detail) ms[i].detail.visible = true;
  if (QM.updateActors) QM.updateActors(0, oc, true);
  renderer.render(scene, oc);
};
/* 调试：对照用的全卷全景机位——斜俯 pit 度、视场 fov 度，正对卷心，拉远到刚好装下整卷宽度；关掉远景雾，保留画幅边缘的淡出 */
QM.dbgPano = function (pit, fov, margin) {
  QM.frozen = true; pit = (pit || 20) * Math.PI / 180; fov = fov || 30;
  var w = renderer.domElement.width, h = renderer.domElement.height, pc = new THREE.PerspectiveCamera(fov, w / h, 5, 4000);
  var half = (QM.ux(QM.UMAX) - QM.ux(QM.UMIN)) / 2 * (margin || 1.02), cx = (QM.ux(QM.UMAX) + QM.ux(QM.UMIN)) / 2, d = half / (Math.tan(fov * Math.PI / 360) * w / h) + 24 * Math.cos(pit);
  pc.position.set(cx, Math.sin(pit) * d, Math.cos(pit) * d); pc.lookAt(cx, 0, 0); pc.updateMatrixWorld(); pc.updateProjectionMatrix();
  scene.fog.near = 50000; scene.fog.far = 60000; QM.uThin.value = 0.6;
  var ms = QM.chunks.meshes, i; for (i = 0; i < ms.length; i++) if (ms[i].detail) ms[i].detail.visible = true;
  if (QM.updateActors) { pc.isOrthographicCamera = true; QM.updateActors(0, pc, true); delete pc.isOrthographicCamera; }
  if (QM.updateFx) QM.updateFx(0, pc);
  renderer.render(scene, pc); return { dist: Math.round(d), w: w, h: h };
};
QM.info = function () { var r = renderer.info; return { calls: r.render.calls, tris: r.render.triangles, lines: r.render.lines, geoms: r.memory.geometries, tex: r.memory.textures, stat: QM.staticStats, loadMs: QM.loadMs, counts: QM.counts || null }; };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
