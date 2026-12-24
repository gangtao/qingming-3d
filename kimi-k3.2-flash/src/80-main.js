// 80-main.js — 渲染器与灯光、启动装配、统一全景机位、URL 参数、主循环与 __QM 调试自查接口

function setupLightsAndSky(scene) {
  scene.background = new THREE.Color(0xd3c19e);
  const hemi = new THREE.HemisphereLight(0xf5ecda, 0x7d6f56, 0.58);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffefd4, 0.74);
  sun.position.set(-420, 780, 430);
  scene.add(sun);
  const amb = new THREE.AmbientLight(0xd8ccb4, 0.05);
  scene.add(amb);

  // 远处低淡山影（宋画平远山意，颜色贴近绢本底色）
  for (let layer = 0; layer < 2; layer++) {
    const z = -235 - layer * 75, pos = [], idx = [];
    for (let i = 0; i <= 90; i++) {
      const x = -600 + i * 34;
      const h = 16 + layer * 10 + Math.sin(x * 0.011 + layer * 2) * 11 + Math.sin(x * 0.029 - layer) * 6;
      pos.push(x, -2, z, x, h, z - 25);
    }
    for (let i = 0; i < 90; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: layer === 0 ? 0xc6b08a : 0xceb991, side: THREE.DoubleSide }));
    scene.add(m);
  }
  // 外围绢本底色大地盘，旋转到边缘也不露虚空
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(5200, 2600), new THREE.MeshLambertMaterial({ color: 0xb2a486, map: S.TEX.silk }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(900, -2.8, 0);
  scene.add(floor);
  scene.fog = new THREE.Fog(0xceba94, 820, 3900);
}

function computeStats() {
  const st = S.stats;
  st.people = S.peds.length;
  st.walkers = S.peds.filter(p => p.route && !p.attached && !p.leadAnimal).length;
  st.attached = S.peds.filter(p => p.attached).length;
  st.seated = S.peds.filter(p => ['sit', 'drink', 'fan'].includes(p.mode)).length;
  st.fixedStand = S.peds.filter(p => !p.attached && !p.route && !p.leadAnimal && !['sit', 'drink', 'fan'].includes(p.mode)).length;
  st.crew = S.boats.reduce((a, b) => a + b.crew.length, 0);
  st.trackers = S.boats.reduce((a, b) => a + b.trackers.length, 0);
  st.animals = S.animals.length;
  st.vehicles = S.vehicles.length;
  st.boats = S.boats.length;
  st.movingBoats = S.boats.filter(b => !b.moored).length;
  st.moored = S.boats.filter(b => b.moored).length;
}

// 人群与船只自查指标（供 selftest 与调试接口调用）
function crowdDiagnostics() {
  const peds = S.peds.filter(p => !p.attached && !p.leadAnimal && p.mode !== 'tow');
  const cell = 1.5, grid = new Map();
  for (let i = 0; i < peds.length; i++) {
    const p = peds[i], k = Math.floor(p.x / cell) + ',' + Math.floor(p.z / cell);
    let a = grid.get(k); if (!a) { a = []; grid.set(k, a); }
    a.push(i);
  }
  let under045 = 0, under070 = 0, minD = 99;
  for (let i = 0; i < peds.length; i++) {
    const p = peds[i], ix = Math.floor(p.x / cell), iz = Math.floor(p.z / cell);
    for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
      const a = grid.get((ix + ox) + ',' + (iz + oz)); if (!a) continue;
      for (const j of a) {
        if (j <= i) continue;
        const o = peds[j], d = Math.hypot(o.x - p.x, o.z - p.z);
        if (d < minD) minD = d;
        if (d < 0.45) under045++;
        if (d < 0.70) under070++;
      }
    }
  }
  let insideBldg = 0, inWater = 0, offBridge = 0;
  for (const p of peds) {
    if (!['sit', 'drink', 'fan'].includes(p.mode) && insideObstacle(p.x, p.z, -0.05)) insideBldg++;
    const [u, v] = bridgeLocal(p.x, p.z);
    const onDeck = Math.abs(u) < BR_HALF + 1 && Math.abs(v) < BR_W / 2 + 0.5;
    const sb = S.streamBridge, onSb = sb && Math.abs(p.x - sb.x) < sb.hw && Math.abs(p.z - sb.z) < sb.hd + 0.4;
    if (!onDeck && !onSb && p.x > RIVER_XMIN && p.x < RIVER_XMAX && groundY(p.x, p.z) < -0.2) inWater++;
    if (Math.abs(u) < BR_HALF - 0.5 && Math.abs(v) > BR_W / 2 - 0.6 && Math.abs(v) < BR_W / 2 + 3) offBridge++;
  }
  // 船只碰撞检测（每艘船沿船身 3 个圆近似）
  const hullCircles = [];
  for (const b of S.boats) {
    const cs = Math.cos(b.yaw), sn = Math.sin(b.yaw);
    for (const f of [-0.26, 0, 0.26]) {
      const lz = f * b.len;
      hullCircles.push({ b, x: b.x + lz * sn, z: b.z + lz * cs, r: b.beam * 0.46 * (Math.abs(f) > 0.2 ? 0.82 : 1) });
    }
  }
  let boatOverlaps = 0, minBoatGap = 99;
  for (let i = 0; i < hullCircles.length; i++) for (let j = i + 1; j < hullCircles.length; j++) {
    const a = hullCircles[i], c = hullCircles[j];
    if (a.b === c.b) continue;
    const gap = Math.hypot(a.x - c.x, a.z - c.z) - (a.r + c.r);
    if (gap < minBoatGap) minBoatGap = gap;
    if (gap < -0.5) boatOverlaps++;
  }
  // 桥洞净空与落桅检查：位于桥体正下方的船必须已放倒桅杆，且桅顶低于桥面下缘
  let boatsUnderBridge = 0, mastNotDown = 0, mastHitBridge = 0;
  for (const b of S.boats.filter(b => !b.moored)) {
    const [u] = bridgeLocal(b.x, b.z);
    if (Math.abs(u) < BR_HALF - 3) {
      // 船心水平投影是否在桥体横向宽度内（桥斜跨河，船穿行时横坐标投影随航向变化）
      const v = bridgeLocal(b.x, b.z)[1];
      if (Math.abs(v) < 26) {
        boatsUnderBridge++;
        if (b.mastAngle < 1.15) mastNotDown++;
      }
    }
    // 直接检测放倒后桅顶与整段桅杆是否穿过桥面
    const mTip = new THREE.Vector3(0, b.mastH, -0.15).applyMatrix4(b.mastPivot.matrixWorld);
    const [mu, mv] = bridgeLocal(mTip.x, mTip.z);
    if (Math.abs(mu) < BR_HALF && Math.abs(mv) < BR_W / 2) {
      if (mTip.y > bridgeDeckY(mu) - 0.9) mastHitBridge++;
    }
  }
  let vehInWater = 0;
  for (const v of S.vehicles) { const [vu, vv] = bridgeLocal(v.x, v.z); const onB = Math.abs(vu) < BR_HALF + 2 && Math.abs(vv) < BR_W; if (!onB && groundY(v.x, v.z) < -0.4) vehInWater++; }
  return { vehInWater, peds: peds.length, under045, under070, minD: +minD.toFixed(3), insideBldg, inWater, offBridge, boatOverlaps, minBoatGap: +minBoatGap.toFixed(2), boatsUnderBridge, mastNotDown, mastHitBridge, simT: +S.simT.toFixed(2) };
}

// 路线几何静态巡检：所有闭合路线（含 ±0.8m 侧向余量）不得落水、不得绕开溪桥过溪、不得穿房过墙
function routeAudit() {
  const routes = S.allRoutes || [], sb = S.streamBridge;
  const creekEndZ = riverZ(1442) - riverW(1442) + 1;
  const list = routes.map((R, ri) => {
    let water = 0, creek = 0, bldg = 0, wallGate = 0, stall = 0, tree = 0, minGy = 99;
    const ex = { bldg: null, wallGate: null, stall: null, tree: null };
    const used = S.peds.filter(p => p.route === R).length + S.vehicles.filter(v => v.route === R).length + S.animals.filter(a => a.route === R).length;
    const samples = [];
    for (let i = 0; i < R.pts.length; i++) {
      const a = R.pts[i], b = R.pts[(i + 1) % R.pts.length];
      const dx = b.x - a.x, dz = b.z - a.z, segL = Math.hypot(dx, dz);
      const n = Math.max(1, Math.ceil(segL / 0.75)), nx = -dz / (segL || 1), nz = dx / (segL || 1);
      for (let k = 0; k < n; k++) {
        for (const off of [-0.8, 0, 0.8]) samples.push([a.x + dx * k / n + nx * off, a.z + dz * k / n + nz * off]);
      }
    }
    for (const [x, z] of samples) {
      const [u, v] = bridgeLocal(x, z);
      const onBr = Math.abs(u) < BR_HALF + 1 && Math.abs(v) < BR_W / 2;
      const onSb = sb && Math.abs(x - sb.x) < sb.hw && Math.abs(z - sb.z) < sb.hd;
      const gy = groundY(x, z);
      if (gy < minGy) minGy = gy;
      if (!onBr && !onSb && gy < 0.2) water++;
      if (!onSb && z < creekEndZ + 1) {
        const cx = 1442 + Math.sin(z * 0.06) * 4;
        if (Math.abs(x - cx) < 5.3) creek++;
      }
      const near = queryObstacles(x, z, 0.5, []);
      for (const ob of near) {
        const hit = ob.type === 'circle' ? Math.hypot(x - ob.x, z - ob.z) < ob.r : (() => { const [lx, lz] = toLocalBox(ob, x, z); return Math.abs(lx) < ob.hw && Math.abs(lz) < ob.hd; })();
        if (!hit) continue;
        if (ob.tag === 'bldg') { bldg++; if (!ex.bldg) ex.bldg = [Math.round(x), Math.round(z)]; }
        else if (ob.tag === 'wall' || ob.tag === 'gate') { wallGate++; if (!ex.wallGate) ex.wallGate = [ob.tag, Math.round(x), Math.round(z), Math.round(ob.x), Math.round(ob.z)]; }
        else if (ob.tag === 'stall' || ob.tag === 'table') { stall++; if (!ex.stall) ex.stall = [ob.tag, Math.round(x), Math.round(z), Math.round(ob.x), Math.round(ob.z)]; }
        else if (ob.tag === 'tree') { tree++; if (!ex.tree) ex.tree = [Math.round(x), Math.round(z)]; }
      }
    }
    return { ri, used, L: Math.round(R.L), start: [Math.round(R.pts[0].x), Math.round(R.pts[0].z)], water, creek, bldg, wallGate, stall, tree, minGy: +minGy.toFixed(2), ex };
  });
  // 车辆（含 laneOff 与车宽半宽 1.4m）刚性沿路线行驶，单独核查车辙不碰房、墙、摊、树
  const seenV = new Set(), vehHits = { bldg: 0, wallGate: 0, stall: 0, tree: 0, details: [] };
  for (const v of S.vehicles) {
    const key = (S.allRoutes || []).indexOf(v.route) + ':' + v.laneOff;
    if (seenV.has(key)) continue;
    seenV.add(key);
    const R = v.route, cnt = { bldg: 0, wallGate: 0, stall: 0, tree: 0 };
    for (let s = 0; s < R.L; s += 0.8) {
      const q = sampleRoute(R, s, v.laneOff);
      const [u, uv] = bridgeLocal(q.x, q.z);
      if (Math.abs(u) < BR_HALF && Math.abs(uv) < BR_W / 2) continue; // 桥面栏内已另测
      const near = queryObstacles(q.x, q.z, 3, []);
      for (const ob of near) {
        let hit = false;
        if (ob.type === 'circle') hit = Math.hypot(q.x - ob.x, q.z - ob.z) < ob.r + 1.4;
        else { const [lx, lz] = toLocalBox(ob, q.x, q.z); hit = Math.abs(lx) < ob.hw + 1.4 && Math.abs(lz) < ob.hd + 1.4; }
        if (!hit) continue;
        if (ob.tag === 'bldg') cnt.bldg++;
        else if (ob.tag === 'wall' || ob.tag === 'gate') cnt.wallGate++;
        else if (ob.tag === 'stall' || ob.tag === 'table') cnt.stall++;
        else if (ob.tag === 'tree') cnt.tree++;
      }
    }
    for (const k of ['bldg', 'wallGate', 'stall', 'tree']) vehHits[k] += cnt[k];
    if (cnt.bldg || cnt.wallGate || cnt.stall || cnt.tree) vehHits.details.push({ key, ...cnt });
  }
  return { routes: list, vehHits };
}

function advanceSimulation(sec) {
  const dt = 1 / 30, n = Math.min(9000, Math.round(sec / dt));
  for (let i = 0; i < n; i++) stepSimulation(dt);
  renderDynamicActors();
  S.timeUniform.value = S.simT;
}

// 统一全景机位：斜俯 20 度、视场 30 度、正对卷心，自动刚好装下整幅长卷
function setPanoramaView(keepFog = false) {
  VIEW.v.x = 910; VIEW.v.z = 5; VIEW.v.yaw = 0; VIEW.v.pitch = 20 * Math.PI / 180; VIEW.v.fov = 30;
  S.camera.fov = 30; S.camera.updateProjectionMatrix();
  const corners = [];
  for (const x of [-30, 1845]) for (const z of [-84, 94]) for (const y of [0, 26]) corners.push(new THREE.Vector3(x, y, z));
  const fits = (dist) => {
    VIEW.v.dist = dist; applyCamera();
    let mx = 0, my = 0;
    for (const c of corners) { const p = c.clone().project(S.camera); mx = Math.max(mx, Math.abs(p.x)); my = Math.max(my, Math.abs(p.y)); }
    return { ok: mx <= 0.985 && my <= 0.90, mx, my };
  };
  let lo = 80, hi = 6000;
  for (let i = 0; i < 28; i++) { const mid = (lo + hi) / 2; if (fits(mid).ok) hi = mid; else lo = mid; }
  // 宽度优先刚好铺满（不超过纵向边界）
  fits(hi);
  if (!keepFog) S.scene.fog = null;
  applyCamera();
}

function parseHashParams() {
  const raw = location.hash ? location.hash.slice(1) : '';
  const out = {};
  if (!raw) return out;
  if (raw.includes('=')) {
    for (const part of raw.split(/[,&;]/)) {
      if (!part) continue;
      const [k, v] = part.split('=');
      out[k.trim()] = v === undefined ? '1' : decodeURIComponent(v);
    }
  } else {
    const names = ['x', 'z', 'yaw', 'pitch', 'dist', 'fov'];
    raw.split(',').forEach((v, i) => { if (i < names.length) out[names[i]] = v; });
  }
  return out;
}

async function initApp() {
  makeTextures();
  // 先等内嵌字体就绪再画店招文字图集
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('32px "LXGW WenKai"'), document.fonts.load('bold 32px "LXGW WenKai"')
      ]),
      new Promise(res => setTimeout(res, 5000))
    ]);
  } catch (e) { }
  makeSignAtlas();
  initMaterials();

  const scene = new THREE.Scene();
  S.scene = scene;
  setupLightsAndSky(scene);
  const W = window.innerWidth, H = window.innerHeight;
  const camera = new THREE.PerspectiveCamera(VIEW_DEFAULT.fov, W / H, 0.4, 8000);
  S.camera = camera;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(W, H);
  S.renderer = renderer; S.canvas = renderer.domElement;
  document.getElementById('stage').appendChild(renderer.domElement);

  const batch = new Batcher();
  buildLayout(batch, scene);
  initActorPools(scene);
  initMotion();
  computeStats();

  // 启动预模拟让初始人群与船队进入自然间距
  advanceSimulation(5);

  initViewUI();

  // URL 参数（截图与验收）
  const hp = parseHashParams();
  if (hp.fog === '0') scene.fog = null;
  if (hp.ui === '0') {
    for (const id of ['secCard', 'vTitle', 'hint', 'viewPanel', 'navBar', 'labels']) {
      const el = document.getElementById(id); if (el) el.style.display = 'none';
    }
  }
  if (hp.labels === '0') { VIEW.labelsOn = false; document.getElementById('btnTags').classList.remove('active'); }
  const viewPatch = {};
  for (const k of ['x', 'z', 'yaw', 'pitch', 'dist', 'fov']) if (hp[k] !== undefined) viewPatch[k] = +hp[k];
  if (Object.keys(viewPatch).length) VIEW.rig.setView(viewPatch);
  if (hp.t !== undefined) advanceSimulation(Math.max(0, +hp.t || 0));
  if (hp.pano === '1') setPanoramaView(hp.fog === '1');
  applyCamera();
  renderDynamicActors();
  renderer.render(scene, camera);
  S.stats.drawCalls = renderer.info.render.calls;
  S.stats.triangles = renderer.info.render.triangles;
  S.stats.geometries = renderer.info.memory.geometries;

  // 暴露调试与验收接口
  const QM = {
    stats: S.stats, rig: VIEW.rig, people: { peds: S.peds }, animals: { list: S.animals }, boats: { list: S.boats }, vehicles: S.vehicles,
    sim: { stepSimulation, crowdDiagnostics, mastClearance: () => crowdDiagnostics(), boatList: S.boats },
    advance: advanceSimulation,
    routeAudit,
    pano: () => setPanoramaView(false),
    view: VIEW,
    get simT() { return S.simT; },
    scene, renderer, camera, labels: S.labels,
    groundInfo(x, z) { const [u, v] = bridgeLocal(x, z); return { u, v, gy: groundY(x, z), inside: insideObstacle(x, z, 0.15) }; },
    get allRoutes() { return S.allRoutes || []; },
    get obstacles() { return S.obstacles; },
    get streamBridge() { return S.streamBridge; },
    pick(px, py) {
      const rc = new THREE.Raycaster();
      rc.setFromCamera(new THREE.Vector2((px / window.innerWidth) * 2 - 1, -(py / window.innerHeight) * 2 + 1), S.camera);
      return rc.intersectObjects(S.scene.children, true).slice(0, 4).map(h => {
        let boatId = -1, par = h.object; while (par) { const f = S.boats.find(b => b.group === par); if (f) { boatId = f.id; break; } par = par.parent; }
        return { name: h.object.name || h.object.parent && h.object.parent.name || '', boatId, instId: h.instanceId, pt: h.point.toArray().map(v => +v.toFixed(2)), dist: +h.distance.toFixed(1) };
      });
    }
  };
  Object.defineProperty(QM, 'simT', { get: () => S.simT });
  window.__QM = QM;

  const loading = document.getElementById('loading');
  if (loading) { loading.style.opacity = '0'; setTimeout(() => loading.remove(), 650); }

  // 主循环：模拟固定步长推进；镜头完全由用户控制，绝不自动移动
  let last = performance.now(), acc = 0, frames = 0, fpsT = last;
  function frame(now) {
    const realDt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now; acc += realDt;
    const fixedDt = 1 / 30;
    let steps = 0;
    while (acc >= fixedDt && steps < 4) { stepSimulation(fixedDt); acc -= fixedDt; steps++; }
    if (steps === 0) { acc = Math.min(acc, fixedDt); }
    tickViewInput(realDt);
    renderDynamicActors();
    S.TEX.water.offset.x -= realDt * 0.022;
    renderer.render(scene, camera);
    frames++;
    if (now - fpsT >= 1000) {
      S.fps = frames * 1000 / (now - fpsT);
      QM.fps = +S.fps.toFixed(1);
      S.stats.drawCalls = renderer.info.render.calls;
      S.stats.triangles = renderer.info.render.triangles;
      frames = 0; fpsT = now;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

window.addEventListener('error', (e) => { console.error('APPERR', e.message); });
initApp().catch(err => {
  console.error(err);
  const l = document.getElementById('loading');
  if (l) l.innerHTML = '加载失败：' + (err && err.message ? err.message : String(err));
});
