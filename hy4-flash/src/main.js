/* main.js — renderer, lights, assembly, URL parameters and animation loop */
(function () {
  'use strict';
  var H = window.H;
  var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.getElementById('stage').appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd9c8a5);
  scene.fog = new THREE.Fog(0xd9c8a5, 170, 610);
  var camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.5, 2600);

  var hemi = new THREE.HemisphereLight(0xfff2d8, 0x6b5942, 0.62); scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xfff0d2, 0.86);
  sun.position.set(380, 260, 280); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -220; sun.shadow.camera.right = 220;
  sun.shadow.camera.top = 220; sun.shadow.camera.bottom = -220;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 900;
  sun.shadow.bias = -0.0008;
  scene.add(sun); scene.add(sun.target);

  var silk = H.silk(), water = H.water();
  scene.add(H.buildGround(silk));
  var sb = new H.Batch();
  H.buildRiver(sb);
  H.buildBridge(sb);
  H.buildWall(sb);
  H.buildCreek(sb);
  H.buildRoads(sb, H.road);
  scene.add(H.buildWater(water));

  var people = new H.People(scene, 1400);
  var animals = new H.Animals(scene, 190);
  var boats = new H.Boats(scene, people);
  var vehicles = new H.Vehicles(scene);
  H.buildScene(scene, sb, people, animals, boats, vehicles);
  var staticMesh = new THREE.Mesh(sb.build(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  staticMesh.receiveShadow = true;
  scene.add(staticMesh);
  people.finalize(); animals.finalize(); boats.finalize();

  var rig = new H.CameraRig(camera, renderer.domElement);
  var ui = new H.UI(rig, camera, H.POIS);
  var sim = new H.Sim(people, animals, vehicles, boats);

  var params = {};
  location.hash.replace(/^#/, '').split('&').forEach(function (kv) {
    var p = kv.split('='); if (p[0]) params[p[0]] = decodeURIComponent(p[1] || '');
  });
  if (params.x !== undefined || params.yaw !== undefined || params.dist !== undefined) {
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

  var simT = 0, pre = params.t !== undefined ? +params.t : 0;
  if (pre > 0) {
    var steps = Math.min(1800, Math.round(pre * 30)), h = 1 / 30;
    for (var s = 0; s < steps; s++) { simT += h; sim.update(h, simT); }
  }
  function resize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', resize);

  var clock = new THREE.Clock(), frames = 0, acc = 0, fps = 0, frameMs = 0;
  function frame() {
    requestAnimationFrame(frame);
    var t0 = performance.now();
    var dt = Math.min(clock.getDelta(), 0.06);
    simT += dt;
    rig.updateKeys(dt);
    sim.update(dt, simT);
    sun.position.set(rig.v.x + 380, 260, rig.v.z + 280);
    sun.target.position.set(rig.v.x, 0, rig.v.z);
    sun.target.updateMatrixWorld();
    ui.update();
    renderer.render(scene, camera);
    frameMs = performance.now() - t0;
    frames++; acc += dt;
    if (acc > 1) { fps = frames / acc; frames = 0; acc = 0; }
  }
  frame();
  var load = document.getElementById('loading');
  if (load) { load.classList.add('off'); setTimeout(function () { load.style.display = 'none'; }, 600); }

  window.__QM = {
    renderer: renderer, scene: scene, staticMesh: staticMesh,
    stats: H.counts, rig: rig, sim: sim, people: people, animals: animals, boats: boats,
    vehicles: vehicles, get fps() { return fps; }, get frameMs() { return frameMs; },
    get simT() { return simT; },
    advance: function (sec) {
      var n = Math.round(sec * 30), h = 1 / 30;
      for (var i = 0; i < n; i++) { simT += h; sim.update(h, simT); }
    }
  };
})();
