/* 10-main.js — 初始化、光照、场景装配、渲染循环、调试接口 */
(function () {
  'use strict';
  var Q = window.Q;
  var stage = document.getElementById('stage');
  var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);
  renderer.domElement.tabIndex = 0;

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd6c096);
  scene.fog = new THREE.Fog(0xd6c096, 150, 520);

  var camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.5, 2800);

  var hemi = new THREE.HemisphereLight(0xfff0d6, 0x6b5942, 0.58);
  scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xfff0d0, 0.82);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -115; sun.shadow.camera.right = 115;
  sun.shadow.camera.top = 115; sun.shadow.camera.bottom = -115;
  sun.shadow.camera.near = 20; sun.shadow.camera.far = 340;
  sun.shadow.bias = -0.0008;
  scene.add(sun); scene.add(sun.target);

  /* 地面（绢本底纹） */
  var silk = Q.silkTexture();
  silk.repeat.set(80, 26);
  var ground = new THREE.Mesh(new THREE.PlaneGeometry(2800, 900), new THREE.MeshLambertMaterial({ map: silk }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(600, 0, -60);
  ground.receiveShadow = true;
  scene.add(ground);

  /* 河水与静态合并网格 */
  var waterTex = Q.waterTexture();
  Q.buildRiver(scene, waterTex);
  var sb = new Q.Builder();
  Q.buildCreek(scene, sb, waterTex);
  Q.buildBanks(sb);
  Q.buildBridge(sb);
  Q.buildWall(sb);
  Q.buildGateTower(sb);

  var people = new Q.People(scene, 1500);
  var animals = new Q.Animals(scene, 180);
  var boats = new Q.Boats(scene);
  var vehicles = new Q.Vehicles(scene);

  Q.buildScene(scene, sb, people, animals, boats, vehicles);

  var staticMesh = sb.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }), true);
  scene.add(staticMesh);

  var rig = new Q.CameraRig(camera, renderer.domElement);
  var ui = new Q.UI(rig, camera, Q.POIS);
  var sim = new Q.Sim(people, animals, vehicles, boats);

  /* URL hash 参数（供截图与测试）：#x=..&z=..&yaw=..&pitch=..&dist=..&labels=0&ui=0&fog=0&t=.. */
  var params = {};
  location.hash.replace(/^#/, '').split('&').forEach(function (kv) {
    var p = kv.split('=');
    if (p[0]) params[p[0]] = decodeURIComponent(p[1] || '');
  });
  if (params.x !== undefined || params.dist !== undefined || params.yaw !== undefined) {
    rig.setView({
      x: params.x !== undefined ? +params.x : undefined,
      z: params.z !== undefined ? +params.z : undefined,
      yaw: params.yaw !== undefined ? +params.yaw : undefined,
      pitch: params.pitch !== undefined ? +params.pitch : undefined,
      dist: params.dist !== undefined ? +params.dist : undefined
    });
  }
  if (params.labels === '0') { ui.labelsOn = false; ui.el.btnTags.classList.remove('on'); }
  if (params.ui === '0') document.body.classList.add('clean');
  if (params.fog === '0') scene.fog = null;

  var simT = 0;
  var preT = params.t !== undefined ? +params.t : 0;
  if (preT > 0) {
    var steps = Math.min(1800, Math.round(preT * 30)), h = 1 / 30;
    for (var s = 0; s < steps; s++) { simT += h; sim.update(h, simT); }
  }

  function resize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', resize);

  var clock = new THREE.Clock();
  var frames = 0, acc = 0, fps = 0, frameMs = 0;
  function frame() {
    requestAnimationFrame(frame);
    var t0 = performance.now();
    var dt = Math.min(clock.getDelta(), 0.05);
    simT += dt;
    rig.updateKeys(dt);
    sim.update(dt, simT);
    waterTex.offset.x -= dt * 0.018;
    sun.position.set(rig.v.x - 70, 110, rig.v.z + 80);
    sun.target.position.set(rig.v.x, 0, rig.v.z);
    ui.update();
    renderer.render(scene, camera);
    frameMs = frameMs * 0.9 + (performance.now() - t0) * 0.1;
    frames++; acc += dt;
    if (acc > 1) { fps = frames / acc; frames = 0; acc = 0; }
  }
  ui.update();
  renderer.render(scene, camera);
  var loading = document.getElementById('loading');
  loading.classList.add('off');
  setTimeout(function () { if (loading.parentNode) loading.parentNode.removeChild(loading); }, 700);
  requestAnimationFrame(frame);

  window.__QM = {
    Q: Q, renderer: renderer, scene: scene, camera: camera, rig: rig, ui: ui, sim: sim,
    people: people, animals: animals, boats: boats, vehicles: vehicles,
    stats: Q.counts,
    get fps() { return fps; },
    get frameMs() { return frameMs; },
    get simT() { return simT; },
    advance: function (sec) { var h = 1 / 30, n = Math.round(sec * 30); for (var i = 0; i < n; i++) { simT += h; sim.update(h, simT); } }
  };
})();
