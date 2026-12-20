/* Qwen4-Max · main: renderer, lights, assembly, hash params, frame loop, debug. */
(function () {
  'use strict';
  var W = window.W;
  var stage = document.getElementById('stage');
  var renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  stage.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd6c096);
  scene.fog = new THREE.Fog(0xd6c096, 160, 560);
  var camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.5, 3000);

  scene.add(new THREE.HemisphereLight(0xfff0d6, 0x6b5942, 0.6));
  var sun = new THREE.DirectionalLight(0xfff0d0, 0.85);
  sun.position.set(180, 260, 140); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -220; sun.shadow.camera.right = 220;
  sun.shadow.camera.top = 220; sun.shadow.camera.bottom = -220;
  sun.shadow.camera.far = 900; sun.shadow.bias = -0.0006;
  scene.add(sun); scene.add(sun.target);

  var sb = new W.Batch();
  var ground = W.buildGround(sb, W.silkTexture()); scene.add(ground);
  W.buildRiver(sb); W.buildBanks(sb); W.buildBridge(sb); W.buildCreek(sb); W.buildWall(sb);

  var people = new W.People(scene, 1500);
  var animals = new W.Animals(scene, 200);
  var vehicles = new W.Vehicles(scene, 24);
  var boats = new W.Boats(scene);
  W.buildScene(scene, sb, people, animals, boats, vehicles);
  people.finalize(); animals.finalize(); vehicles.finalize();

  var staticMesh = new THREE.Mesh(sb.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  staticMesh.castShadow = true; staticMesh.receiveShadow = true;
  scene.add(staticMesh);

  var rig = new W.CameraRig(camera, renderer.domElement);
  var ui = new W.UI(rig, camera, W.POIS);
  var sim = new W.Sim(people, animals, vehicles, boats);

  /* hash params for screenshots / tests */
  var hash = {};
  location.hash.replace(/^#/, '').split('&').forEach(function (kv) {
    var p = kv.split('='); if (p[0]) hash[p[0]] = p[1];
  });
  if (hash.x != null) rig.setView({ x: +hash.x, z: +(hash.z || 0), yaw: +(hash.yaw || 0), pitch: +(hash.pitch || W.DEFAULT_VIEW.pitch), dist: +(hash.dist || W.DEFAULT_VIEW.dist) });
  if (hash.labels === '0') { ui.showTags = false; ui.labels.classList.add('hide'); }
  if (hash.ui === '0') document.body.classList.add('clean');
  if (hash.fog === '0') scene.fog = null;
  var pre = +(hash.t || 0);
  for (var s = 0; s < pre; s += 1 / 30) sim.update(1 / 30, s);
  var simTime = pre;

  window.__QM = {
    renderer: renderer, scene: scene, staticMesh: staticMesh,
    stats: W.counts, rig: rig, sim: sim, people: people, animals: animals, boats: boats, vehicles: vehicles,
    simT: simTime,
    fps: function () { return fps; }, frameMs: function () { return frameMs; },
    advance: function (sec) { for (var i = 0; i < sec * 30; i++) { sim.update(1 / 30, simTime); simTime += 1 / 30; } window.__QM.simT = simTime; }
  };

  var clock = new THREE.Clock(), frames = 0, fpsT = 0, fps = 0, frameMs = 0;
  function loop() {
    requestAnimationFrame(loop);
    var dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    var t0 = performance.now();
    rig.updateKeys(dt); rig.apply();
    sim.update(dt, t); simTime += dt; window.__QM.simT = simTime;
    sun.position.set(rig.t.x + 180, 260, rig.t.z + 140);
    sun.target.position.set(rig.t.x, 0, rig.t.z);
    ui.update();
    renderer.render(scene, camera);
    frameMs = performance.now() - t0;
    frames++; fpsT += dt;
    if (fpsT >= 1) { fps = frames / fpsT; frames = 0; fpsT = 0; }
  }
  loop();
  document.getElementById('loading').style.display = 'none';

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
})();