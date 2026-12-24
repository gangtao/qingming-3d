// 50-layout.js — 对照原画十六段布局：店铺坐标、街市与乡野布景、路线、人物牲口车轿与船队编排

// ---------- 道路距离索引（布景避让与行人可行走域） ----------
const ROAD_DOT_GRID = new Map(), RD_CELL = 12;
const TOW_DOTS = [], TOW_GRID = new Map();
function towDetourOff(x) { return riverW(x) + 4.8 + 24 * Math.exp(-Math.pow((x - 928) / 30, 2)); }
function towpathAtS(s) {
  const rp = riverAtS(clamp(s, 0, RARC.L));
  const off = towDetourOff(rp.x);
  // 北岸方向法向 (tz, -tx)
  return { x: rp.x + rp.tz * off, z: rp.z - rp.tx * off, tx: rp.tx, tz: rp.tz };
}
function initTowDots() {
  TOW_DOTS.length = 0; TOW_GRID.clear();
  for (let s = 0; s <= RARC.L; s += 2.5) {
    const p = towpathAtS(s); TOW_DOTS.push(p);
    const k = Math.floor(p.x / RD_CELL) + ',' + Math.floor(p.z / RD_CELL);
    let a = TOW_GRID.get(k); if (!a) { a = []; TOW_GRID.set(k, a); }
    a.push(p);
  }
}
function nearTowpath(x, z, extra = 0) {
  const r = 12 + extra;
  for (let ix = Math.floor((x - r) / RD_CELL); ix <= Math.floor((x + r) / RD_CELL); ix++)
    for (let iz = Math.floor((z - r) / RD_CELL); iz <= Math.floor((z + r) / RD_CELL); iz++) {
      const a = TOW_GRID.get(ix + ',' + iz);
      if (a) for (const p of a) if (Math.hypot(x - p.x, z - p.z) < 3.4 + extra) return true;
    }
  return false;
}
function initRoadDots() {
  initRiverArc();
  initTowDots();
  for (const rd of ROAD_DEFS) {
    const curve = new THREE.CatmullRomCurve3(rd.pts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal');
    const len = curve.getLength(), n = Math.ceil(len / 2.4);
    const pts = curve.getSpacedPoints(n);
    const r = rd.w / 2 + 1.2;
    for (const p of pts) {
      const k = Math.floor(p.x / RD_CELL) + ',' + Math.floor(p.z / RD_CELL);
      let a = ROAD_DOT_GRID.get(k); if (!a) { a = []; ROAD_DOT_GRID.set(k, a); }
      a.push({ x: p.x, z: p.z, r });
    }
  }
}
function nearRoad(x, z, extra = 0) {
  const r = 14 + extra;
  for (let ix = Math.floor((x - r) / RD_CELL); ix <= Math.floor((x + r) / RD_CELL); ix++)
    for (let iz = Math.floor((z - r) / RD_CELL); iz <= Math.floor((z + r) / RD_CELL); iz++) {
      const a = ROAD_DOT_GRID.get(ix + ',' + iz);
      if (a) for (const d of a) if (Math.hypot(x - d.x, z - d.z) < d.r + extra) return true;
    }
  return false;
}
function onBridgeAny(x, z, pad = 0) {
  const [u, v] = bridgeLocal(x, z);
  return Math.abs(u) < BR_HALF + 2 + pad && Math.abs(v) < BR_W / 2 + 2 + pad;
}
// OBB 碰撞（SAT 分离轴定理），带外扩 padding
function obbOverlap(ax, az, ahw, ahd, ary, bx, bz, bhw, bhd, bry, pad = 0) {
  const axC = Math.cos(ary), axS = Math.sin(ary), bxC = Math.cos(bry), bxS = Math.sin(bry);
  // 局部轴单位向量（与世界映射 wx=lx*c+lz*s, wz=-lx*s+lz*c 一致）
  const aX = [axC, -axS], aZ = [axS, axC], bX = [bxC, -bxS], bZ = [bxS, bxC];
  const dx = bx - ax, dz = bz - az;
  const axes = [aX, aZ, bX, bZ];
  for (const [ux, uz] of axes) {
    const dist = Math.abs(dx * ux + dz * uz);
    const ra = ahw * Math.abs(aX[0] * ux + aX[1] * uz) + ahd * Math.abs(aZ[0] * ux + aZ[1] * uz);
    const rb = bhw * Math.abs(bX[0] * ux + bX[1] * uz) + bhd * Math.abs(bZ[0] * ux + bZ[1] * uz);
    if (dist >= ra + rb + pad) return false;
  }
  return true;
}
function overlapsExisting(x, z, hw, hd, ry, pad = 1.2) {
  const rad = Math.hypot(hw, hd) + pad + 3;
  const list = queryObstacles(x, z, rad, []);
  for (const ob of list) {
    if (ob.type === 'circle') {
      // 圆与 OBB 最近点
      const dx = x - ob.x, dz = z - ob.z, c = Math.cos(ry), s = Math.sin(ry);
      const lx = dx * c - dz * s, lz = dx * s + dz * c;
      const qx = clamp(lx, -hw, hw), qz = clamp(lz, -hd, hd);
      if (Math.hypot(lx - qx, lz - qz) < ob.r + pad) return true;
    } else if (obbOverlap(x, z, hw, hd, ry, ob.x, ob.z, ob.hw, ob.hd, ob.yaw, pad)) return true;
  }
  return false;
}
function riverClear(x, z, margin) {
  if (x < RIVER_XMIN + 4 || x > RIVER_XMAX) return true;
  return Math.abs(z - riverZ(x)) > riverW(x) + margin;
}
function northTowpathClear(x, z, margin) {
  if (x < RIVER_XMIN || x > RIVER_XMAX) return true;
  if (z >= riverZ(x)) return true; // 只限制北岸纤道带
  return Math.abs(z - riverZ(x)) > riverW(x) + margin;
}

// 非沿街主干道的乡野牲口道、田埂小路与牧场环路走廊（建筑与树木布景一律预留走廊，防止随机种子把房树种到路线上）
const ROUTE_KEEP_CLEAR = [
  [[1510, -18], [1570, -22], [1635, -16], [1690, -20]],
  [[1580, -34], [1660, -30], [1740, -16]],
  [[318, 24], [365, 34], [415, 39], [485, 37]],
  [[1300, -42], [1330, -36], [1378, -12]],
  [[1545, -68], [1595, -78], [1640, -62], [1595, -52], [1545, -68]],
  [[1490, 19], [1575, 23], [1660, 22], [1755, 16]],
  [[1490, -12], [1540, -26], [1615, -34], [1700, -32], [1775, -20]],
  [[292, 52], [318, 62], [345, 66], [372, 62], [292, 52]],
  [[758, 60], [790, 60], [818, 52], [836, 44]],
  [[585, 39], [665, 49], [745, 59], [812, 58], [840, 43]],
  [[1005, -34], [1033, -38], [1063, -48]]
];
function distToKeepRoutes(x, z) {
  let best = 1e9;
  for (const pts of ROUTE_KEEP_CLEAR) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
      best = Math.min(best, Math.hypot(x - (ax + dx * t), z - (az + dz * t)));
    }
  }
  return best;
}
function buildingSpotOK(x, z, w, d, ry) {
  const hw = w / 2 + 0.8, hd = d / 2 + 0.8;
  const corners = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd], [0, 0]];
  for (const [lx, lz] of corners) {
    const [wx, wz] = rotXZ(x, z, ry, lx, lz);
    if (nearRoad(wx, wz, 1.4) || nearTowpath(wx, wz, 1.6)) return false;
    if (distToKeepRoutes(wx, wz) < 7.8) return false;
    if (!riverClear(wx, wz, 5.5)) return false;
    if (!northTowpathClear(wx, wz, 7.4)) return false;
    if (onBridgeAny(wx, wz, 6)) return false;
  }
  if (overlapsExisting(x, z, hw, hd, ry, 1.8)) return false;
  return true;
}
function treeSpotOK(x, z, r = 1.2) {
  for (const c of S.treeClearings) if (Math.hypot(x - c.x, z - c.z) < c.r) return false;
  if (nearRoad(x, z, 0.4) || nearTowpath(x, z, 1.0)) return false;
  if (distToKeepRoutes(x, z) < 4.6) return false;
  if (!riverClear(x, z, 3.2)) return false;
  if (!northTowpathClear(x, z, 6.8)) return false;
  if (onBridgeAny(x, z, 3)) return false;
  if (insideObstacle(x, z, r + 1.4)) return false;
  return true;
}

// ---------- 路线几何（封闭跑道形双线环路：同路双向、靠右行驶、无端点掉头扎堆） ----------
function makeOutBackRoute(ctrlPts, halfSep, closedLoop = false) {
  let laneA, laneB, pts = [];
  if (closedLoop) {
    const curve = new THREE.CatmullRomCurve3(ctrlPts.map(p => new THREE.Vector3(p[0], 0, p[1])), true, 'centripetal');
    const n = Math.ceil(curve.getLength() / 1.2), sp = curve.getSpacedPoints(n);
    sp.pop();
    for (let i = 0; i < sp.length; i++) {
      const p = sp[i], q = sp[(i + 1) % sp.length], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1;
      pts.push({ x: p.x + (-dz / l) * halfSep, z: p.z + (dx / l) * halfSep });
    }
    // 沿环内侧再折返一周形成反向内圈（内圈半径缩小 halfSep*2，保证同向不交叉且双向都有）
    const outer = pts.slice();
    const inner = [];
    for (let i = 0; i < outer.length; i++) {
      const p = outer[i], q = outer[(i + 1) % outer.length], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1;
      // 外圈向内缩 halfSep*2 即内圈反向线（绕外圈逆时针内缩，方向反转得到逆时针/顺时针两套）
      inner.push({ x: p.x - (-dz / l) * halfSep * 2, z: p.z - (dx / l) * halfSep * 2 });
    }
    // 用外圈逆时针与内圈顺时针拼成环内带环外窄连廊容易自交，这里改用单一顺时针外环+独立内环两条路线由调用者处理
    pts = outer;
    laneA = pts;
  } else {
    const curve = new THREE.CatmullRomCurve3(ctrlPts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal');
    const len = curve.getLength(), n = Math.max(16, Math.ceil(len / 1.1)), sp = curve.getSpacedPoints(n);
    // sp 长度 n+1（首尾重合点不含，开放曲线含首尾）
    const norm = [];
    for (let i = 0; i < sp.length; i++) {
      const a = sp[Math.max(0, i - 1)], b = sp[Math.min(sp.length - 1, i + 1)];
      const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
      norm.push([-dz / l, dx / l]); // 右手法向 N
    }
    const outLane = sp.map((p, i) => ({ x: p.x + norm[i][0] * halfSep, z: p.z + norm[i][1] * halfSep }));
    const backLane = sp.map((p, i) => ({ x: p.x - norm[i][0] * halfSep, z: p.z - norm[i][1] * halfSep })).reverse();
    pts = outLane.slice();
    // 终点半圆连接 outLane 尾 -> backLane 首
    const e = sp[sp.length - 1], nE = norm[norm.length - 1], txE = -nE[1], tzE = nE[0];
    for (let k = 1; k < 8; k++) {
      const a = Math.PI * k / 8, c = Math.cos(a), s = Math.sin(a);
      // 从 +N 方向转到 -N 方向，绕外端半圆（向外凸出）
      const rx = nE[0] * c + txE * s, rz = nE[1] * c + tzE * s;
      pts.push({ x: e.x + rx * halfSep, z: e.z + rz * halfSep });
    }
    for (const p of backLane) pts.push(p);
    // 起点半圆从 backLane 尾 -> outLane 首
    const s0 = sp[0], nS = norm[0], txS = -nS[1], tzS = nS[0];
    for (let k = 1; k < 8; k++) {
      const a = Math.PI + Math.PI * k / 8, c = Math.cos(a), s = Math.sin(a);
      const rx = nS[0] * c + txS * s, rz = nS[1] * c + tzS * s;
      pts.push({ x: s0.x + rx * halfSep, z: s0.z + rz * halfSep });
    }
  }
  return finalizeRoute(pts);
}
function finalizeRoute(pts) {
  const cum = [0];
  let L = 0;
  for (let i = 1; i <= pts.length; i++) {
    const a = pts[i - 1], b = pts[i % pts.length];
    L += Math.hypot(b.x - a.x, b.z - a.z);
    cum.push(L);
  }
  const R = { pts, cum, L };
  (S.allRoutes || (S.allRoutes = [])).push(R);
  return R;
}
function sampleRoute(R, s, off = 0) {
  s = ((s % R.L) + R.L) % R.L;
  let lo = 0, hi = R.cum.length - 1;
  while (lo + 1 < hi) { const m = (lo + hi) >> 1; if (R.cum[m] <= s) lo = m; else hi = m; }
  const p0 = R.pts[lo % R.pts.length], p1 = R.pts[(lo + 1) % R.pts.length];
  const segL = (R.cum[lo + 1] - R.cum[lo]) || 1, t = clamp((s - R.cum[lo]) / segL, 0, 1);
  const dx = p1.x - p0.x, dz = p1.z - p0.z, l = Math.hypot(dx, dz) || 1;
  const tx = dx / l, tz = dz / l, nx = -tz, nz = tx; // 行进方向右侧法向（向右为正偏置）
  return { x: p0.x + (p1.x - p0.x) * t + nx * off, z: p0.z + (p1.z - p0.z) * t + nz * off, tx, tz };
}

// ---------- 布景摆放辅助 ----------
function placeTableSetWithGuests(batch, x, z, seedOff = 0) {
  addTableSet(batch, x, z, 3);
  const list = S.tables.slice(-3);
  for (let i = 0; i < list.length; i++) {
    if (rnd() < 0.78) S.pendingSeated.push(list[i]);
  }
}

// 人物生成工厂
const ROBES = [0x6d6555, 0x847862, 0x5d666b, 0x7a5b49, 0x8f7c5c, 0x4f5b56, 0x9a8b6d, 0x5e4b42, 0x746c63, 0xa39377, 0x59646e, 0x8a4f40, 0xb0a285, 0x64624f];
const PANTS = [0x4d463d, 0x5d564b, 0x3f4549, 0x635948, 0x46413b, 0x6e6250];
const SKINS = [0xcfa47d, 0xc49670, 0xd8b08a, 0xb98b64, 0xc99e78];
function addPerson(o) {
  const idx = S.peds.length;
  const p = Object.assign({
    index: idx, x: 0, z: 0, y: 0, yaw: rr(0, TAU), speed: 0, baseSpeed: rr(0.85, 1.55), phase: rr(0, TAU), seedPhase: rr(0, TAU),
    mode: 'walk', attached: null, hat: pick(['futou', 'futou', 'bun', 'bun', 'douli']),
    robe: pick(ROBES), pants: pick(PANTS), skin: pick(SKINS), robeDark: null,
    hasPack: rnd() < 0.16, hasPole: false, shortRobe: rnd() < 0.45, scale: rr(0.93, 1.06), packColor: 0xc2a670
  }, o || {});
  p.index = idx;
  if (p.robeDark === null) {
    const c = new THREE.Color(p.robe).multiplyScalar(0.84);
    p.robeDark = c.getHex();
  }
  S.peds.push(p); S.stats.people++;
  if (p.attached) S.stats.attached++;
  else if (p.mode === 'walk' || p.mode === 'carry') S.stats.walkers++;
  else if (p.mode === 'sit' || p.mode === 'drink' || p.mode === 'fan' || p.mode === 'stand') S.stats.seated++;
  return p;
}

function spawnRouteWalkers(R, count, laneSpread = 0.7, modeWeights = null) {
  for (let i = 0; i < count; i++) {
    const side = (i % 2 === 0) ? 1 : -1;
    // laneOff 由 60-motion 每帧叠加动态避让横移；routeS 为沿环路弧长
    const p = addPerson({
      mode: rnd() < 0.24 ? 'carry' : 'walk',
      route: R, routeS: (i / count) * R.L + rr(-1.8, 1.8),
      laneOff: side * rr(0.0, laneSpread), dynOff: 0, offVel: 0,
      baseSpeed: modeWeights && modeWeights.slow ? rr(0.75, 1.2) : rr(0.95, 1.65),
      shortRobe: rnd() < 0.55, hasPack: rnd() < 0.18
    });
    if (p.mode === 'carry') { p.hasPole = true; p.hasPack = false; p.hat = rnd() < 0.6 ? 'douli' : 'bun'; }
    if (p.mode === 'walk' && p.hat === 'douli') p.baseSpeed *= 1.05;
    const q = sampleRoute(R, p.routeS, 0);
    p.x = q.x; p.z = q.z; p.y = groundY(q.x, q.z); p.yaw = Math.atan2(q.tx, q.tz);
  }
}

// ---------- 车辆与拉车牲口、轿夫 ----------
function addVehicleWithCrew(kind, R, s0, laneOff) {
  const isSedan = kind === 'sedan';
  const len = isSedan ? 2.2 : (kind === 'barrow' ? 2.6 : 3.8);
  const wheels = [];
  if (kind === 'oxcart' || kind === 'cart') {
    wheels.push([-1.42, 0.95, -0.35, 0.95], [1.42, 0.95, -0.35, 0.95]);
  } else if (kind === 'barrow') {
    wheels.push([0, 0.62, 0.72, 0.62]);
  }
  const v = {
    kind, route: R, routeS: s0, laneOff, x: 0, z: 0, y: 0, yaw: 0, speed: 0,
    baseSpeed: isSedan ? rr(1.0, 1.35) : (kind === 'barrow' ? rr(0.75, 1.05) : rr(0.8, 1.2)),
    wheelAngle: 0, wheelR: kind === 'barrow' ? 0.62 : 0.95, wheels, len, animals: [], riders: [], bearers: []
  };
  S.vehicles.push(v); S.stats.vehicles++;
  const pt = sampleRoute(R, s0, laneOff); v.x = pt.x; v.z = pt.z; v.y = groundY(pt.x, pt.z); v.yaw = Math.atan2(pt.tx, pt.tz);

  if (kind === 'oxcart' || kind === 'cart') {
    const sp = kind === 'oxcart' ? 'ox' : 'donkey';
    const ox = { sp, scale: kind === 'oxcart' ? 1.05 : 1.0, color: kind === 'oxcart' ? pick([0x6d5340, 0x544536, 0x8a7155]) : 0x8b7d6c, x: 0, z: 0, y: 0, yaw: v.yaw, speed: 0, phase: rr(0, 6), seedPhase: rr(0, 6), packs: false, attachedTo: v };
    S.animals.push(ox); S.stats.animals++; v.animals.push({ a: ox, ox: 0, oz: len + 1.2 });
    // 车夫坐在车辕前端或随车走
    const drv = addPerson({ mode: 'ride', robe: pick(ROBES), hat: rnd() < 0.5 ? 'bun' : 'futou', attached: v });
    v.riders.push({ p: drv, ox: 0.0, oy: 0.95, oz: len * 0.36 });
  } else if (kind === 'barrow') {
    const pusher = addPerson({ mode: 'push', hat: 'douli', shortRobe: true, robe: pick(ROBES), attached: v });
    v.riders.push({ p: pusher, ox: 0, oy: 0, oz: -2.15, localSpeed: 0 });
  } else if (kind === 'sedan') {
    // 四名轿夫分站前后轿杆外侧，内侧手扶杆抬轿，步伐一致
    for (const [bx, bz] of [[-1.12, 2.55], [1.12, 2.55], [-1.12, -2.85], [1.12, -2.85]]) {
      const b = addPerson({ mode: 'walk', hat: rnd() < 0.4 ? 'bun' : 'futou', shortRobe: true, baseSpeed: v.baseSpeed, sedanPole: true, attached: v });
      v.bearers.push({ p: b, ox: bx, oz: bz });
    }
  }
  return v;
}

function addAnimalFree(sp, R, s0, laneOff, opts = {}) {
  const colors = {
    donkey: [0x8b7e6e, 0x776b5e, 0x9b8c7b, 0x685d52], horse: [0x7a5236, 0x9c7b58, 0x5b4332, 0xb5a288, 0x3f332b],
    ox: [0x5e4a39, 0x7b6048, 0x4e4033], camel: [0xc29e6b, 0xb28d5d, 0xcca878], pig: [0xb49b8c, 0x9b8477, 0xd0bfb2], dog: [0x8d795d, 0x5c4b3b, 0xb59f7d]
  };
  const a = Object.assign({
    sp, scale: opts.scale || rr(0.92, 1.06), color: opts.color || pick(colors[sp]),
    route: R, routeS: s0, laneOff, baseSpeed: opts.speed || (sp === 'camel' ? rr(1.05, 1.35) : sp === 'pig' || sp === 'dog' ? rr(0.7, 1.3) : rr(1.0, 1.45)),
    x: 0, z: 0, y: 0, yaw: 0, speed: 0, phase: rr(0, 6), seedPhase: rr(0, 6),
    packs: !!opts.packs, packTint: opts.packTint || 0xffffff, graze: 0, attachedTo: null
  }, opts.extra || {});
  S.animals.push(a); S.stats.animals++;
  const p = sampleRoute(R, s0, laneOff); a.x = p.x; a.z = p.z; a.y = groundY(a.x, a.z); a.yaw = Math.atan2(p.tx, p.tz);
  if (opts.rider) {
    const r = addPerson({ mode: 'ride', hat: opts.hat || (sp === 'horse' ? 'futou' : 'douli'), robe: pick(ROBES), attached: a });
    S.attachedRiders.push({ a, p: r });
  }
  return a;
}

// ---------- 主布景函数 ----------
function buildLayout(batch, scene) {
  S.pendingSeated = [];
  initRiverArc();
  S_BRIDGE_ARC = riverSAtX(886);
  initRoadDots();

  // 1) 铺设道路与长卷基础地形建筑骨架
  makeTerrain(scene);
  buildRainbowBridge(batch);
  buildCityGate(batch);
  buildCountryStream(batch);
  buildDocks(batch);
  for (const rd of ROAD_DEFS) buildRoadRibbon(batch, rd.pts, rd.w, false, rd.w >= 10, PAL.road);
  // 虹桥两端引道接河岸土路
  for (const e of [-1, 1]) {
    const pts = [42, 46, 52, 58].map(u => brWorld(e * u, 0));
    buildRoadRibbon(batch, pts, BR_W - 0.6, false, false, PAL.road);
  }
  // 广场硬土铺装（虹桥西脚广场、桥头街市、十字街口）
  const plazas = [[822, 48, 44, 34], [952, -30, 36, 26], [95, 24, 34, 30], [760, 58, 36, 24], [1170, riverZ(1170) - riverW(1170) - 7, 250, 14]];
  for (const [px, pz, pw, pd] of plazas) {
    const pos = [], idx = [];
    const nx = Math.round(pw / 4), nz = Math.round(pd / 4);
    for (let iz = 0; iz <= nz; iz++) for (let ix = 0; ix <= nx; ix++) {
      const x = px - pw / 2 + pw * ix / nx, z = pz - pd / 2 + pd * iz / nz;
      pos.push(x, groundY(x, z) + 0.07, z);
    }
    for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) { const a = iz * (nx + 1) + ix; idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    batch.add(g, null, PAL.road, 'matte', 0.15);
  }

  // 2) 原画著名铺面（按全卷 u 坐标定位）
  // 赵太丞家（卷尾内侧 u≈0.064）：院落门屋与正堂、竖招牌
  buildHouse(batch, { x: 34, z: -9, w: 17, d: 10, stories: 1, ry: 0, sign: 'zhao', shop: true });
  buildHouse(batch, { x: 33, z: 9, w: 7.5, d: 4.2, stories: 1, ry: 0, roof: 'tile', hip: false });
  addCourtyardWall(batch, 16, 11, 27, 11, 3.1); addCourtyardWall(batch, 40, 11, 52, 11, 3.1);
  addCourtyardWall(batch, 16, 11, 16, -16, 3.1); addCourtyardWall(batch, 52, 11, 52, -16, 3.1);
  S.labels.push({ id: 'zhao', text: '赵太丞家', x: 34, y: 13, z: -4, major: false });

  // 十字街口与久住王员外家、孙羊正店（u≈0.092–0.125）
  buildHouse(batch, { x: 73, z: 47, w: 19, d: 11, stories: 2, ry: Math.PI, sign: 'wang', shop: true, restaurant: true, huamen: true });
  S.labels.push({ id: 'wang', text: '久住王员外家', x: 73, y: 23, z: 44, major: true });
  buildHouse(batch, { x: 140, z: 1, w: 24, d: 12, stories: 2, ry: 0, sign: 'sunyang', shop: true, restaurant: true, huamen: true, redWood: true });
  addSignBoard(batch, ...(() => { const [px, pz] = rotXZ(140, 1, 0, 0, 6.55); return [px, 5.15, pz]; })(), 'hengZheng', 0, 1.42);
  addSignBoard(batch, ...(() => { const [px, pz] = rotXZ(140, 1, 0, -8.5, 6.55); return [px, 5.3, pz]; })(), 'zheng', 0, 0.75);
  buildHouse(batch, { x: 162, z: 3, w: 14, d: 11, stories: 2, ry: 0, sign: 'zheng', shop: true, restaurant: true });
  S.labels.push({ id: 'sun', text: '孙羊正店', x: 140, y: 26, z: 5, major: true });

  // 十字街四角酒楼茶坊药铺
  const namedCorners = [
    { x: 59, z: 2, w: 15, d: 10, stories: 2, ry: 0, sign: 'cha', restaurant: true, shop: true },
    { x: 121, z: 47, w: 17, d: 11, stories: 2, ry: Math.PI, sign: 'jiu', restaurant: true, shop: true, huamen: false },
    { x: 53, z: 46, w: 14, d: 10, stories: 1, ry: Math.PI, sign: 'xiang', shop: true },
    { x: 122, z: 1, w: 12, d: 9, stories: 1, ry: 0, sign: 'chou', shop: true }
  ];
  for (const o of namedCorners) buildHouse(batch, o);

  // 十千脚店（虹桥西首 u≈0.442，门前高大竹木彩楼欢门）
  buildHouse(batch, { x: 770, z: 78, w: 22, d: 12, stories: 2, ry: Math.PI, sign: 'shiqian', shop: true, restaurant: true, redWood: true });
  addHuaLou(batch, 772, groundY(772, 64), 64, 0, 0, 0, 22.5, 'shiqian');
  addHuaLou(batch, 764, groundY(764, 64), 64, 0, 0, 0, 17.5, 'jiao');
  addHangingSign(batch, 770, groundY(770, 78), 78, Math.PI, -8, 7.5, 11, 'jiao', 1.0);
  addSignBoard(batch, ...(() => { const [px, pz] = rotXZ(770, 78, Math.PI, 0, 6.55); return [px, 5.2, pz]; })(), 'hengShi', Math.PI, 1.35);
  S.labels.push({ id: 'shiqian', text: '十千脚店', x: 771, y: 32, z: 64, major: true });

  // 3) 城市街区院落填充（避开街巷与地标，朝向最近街道）
  const blockRanges = [
    [2, 28, -80, 14], [38, 88, -80, -34], [38, 88, -25, 13], [101, 176, -82, -35], [101, 176, -24, 12],
    [188, 222, -80, -33], [188, 222, -23, 13], [233, 254, -80, -33], [233, 254, -22, 12],
    [2, 28, 34, 62], [2, 28, 74, 92], [38, 88, 34, 61], [38, 88, 74, 94], [101, 176, 34, 61], [101, 176, 74, 94],
    [188, 222, 34, 62], [188, 222, 75, 94], [233, 254, 35, 62]
  ];
  for (const [x0, x1, z0, z1] of blockRanges) {
    for (let x = x0 + 7; x < x1 - 5; x += rr(15, 21)) {
      for (let z = z0 + 5; z < z1 - 3; z += rr(12, 17)) {
        const cx = x + rr(-2, 2), cz = z + rr(-2, 2);
        const w = rr(10.5, 17.5), d = rr(7.5, 11.5);
        // 朝向相邻街道
        const distEW = Math.min(Math.abs(cz - 24), Math.abs(cz + 30), Math.abs(cz - 68));
        const distNS = Math.min(Math.abs(cx - 32), Math.abs(cx - 95), Math.abs(cx - 182), Math.abs(cx - 228));
        let ry = 0;
        if (distNS < distEW) ry = cx < 95 ? Math.PI / 2 : -Math.PI / 2; else ry = cz > 24 ? Math.PI : 0;
        if (ry !== 0) { const t = w; } // w 仍沿局部 X，旋转后自动朝巷
        if (!buildingSpotOK(cx, cz, w, d, ry)) continue;
        const isShop = rnd() < 0.55;
        const signs = [null, 'cha', 'jiu', 'xiang', 'chou', 'mo', 'mi', 'tie', 'suan', 'ke', 'cao'];
        buildHouse(batch, {
          x: cx, z: cz, w, d, ry, stories: rnd() < 0.22 ? 2 : 1, roof: rnd() < 0.9 ? 'tile' : 'thatch',
          shop: isShop, sign: isShop ? pick(signs) : null, restaurant: rnd() < 0.14, hip: rnd() < 0.8
        });
      }
    }
  }

  // 4) 城外大街两侧店铺（城门—十里长街—虹桥西首，对应 tile-09/10/11/12）
  {
    const curve = new THREE.CatmullRomCurve3(ROAD_DEFS.find(r => r.id === 'gateOut').pts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal');
    const N = 46, sp = curve.getSpacedPoints(N);
    for (let i = 3; i < N - 2; i++) {
      const p = sp[i], t = curve.getTangent(i / N), nx = -t.z, nz = t.x;
      for (const side of [-1, 1]) {
        if (rnd() < 0.22) continue;
        const w = rr(11, 19), d = rr(8, 12);
        const off = side * (6.0 + 3.2 + d / 2);
        const cx = p.x + nx * off, cz = p.z + nz * off;
        // 建筑 front(+Z) 朝向道路 -> 局部 +Z 应对齐 -side*N
        const fdx = -nx * side, fdz = -nz * side, ry = Math.atan2(fdx, fdz);
        if (!buildingSpotOK(cx, cz, w, d, ry)) continue;
        const shopSigns = ['cha', 'jiu', 'zheng', 'xiang', 'mi', 'mo', 'cao', 'ke', 'suan'];
        buildHouse(batch, {
          x: cx, z: cz, w, d, ry, stories: rnd() < 0.25 ? 2 : 1, roof: rnd() < 0.86 ? 'tile' : 'thatch',
          shop: true, sign: rnd() < 0.65 ? pick(shopSigns) : null, restaurant: rnd() < 0.25
        });
      }
    }
  }

  // 5) 汴河北岸茶肆酒楼与码头邸店（tile-05/06/07/08/10 北岸房屋与泊船码头）
  for (let x = 960; x <= 1325; ) {
    const w = rr(12, 22), d = rr(8.5, 12);
    const zBank = riverZ(x) - riverW(x);
    const setback = x < 1040 ? 11.5 : 15.5;
    const cz = zBank - setback, t = riverTangent(x);
    // 朝河（+Z 偏河心法向），ry 使局部 +Z 指向河心
    const fx = -t[1] * -1, fz = t[0]; // river normal (nx,nz)=(-tz,tx)，河在 cz 的 +Z 一侧 -> 指向 +normal
    const nx = -t[1], nz = t[0], ry = Math.atan2(nx, nz);
    if (!buildingSpotOK(x, cz, w, d, ry)) { x += 8; continue; }
    buildHouse(batch, {
      x, z: cz, w, d, ry, stories: x < 1045 ? (rnd() < 0.55 ? 2 : 1) : (rnd() < 0.22 ? 2 : 1),
      shop: true, sign: x < 1045 ? pick(['cha', 'jiu', 'zheng', null]) : pick(['mi', 'cao', 'ke', null]), restaurant: rnd() < 0.35, hip: true
    });
    x += w * 0.5 + rr(5, 10);
  }
  // 近岸（南岸）临水茶棚、脚店屋顶与草席棚（tile-05/08 画幅下方临河房屋）
  const southBankSpots = [[610, 16], [642, 18], [682, 17], [725, 16], [762, 14], [802, 14], [948, 15], [985, 14], [1022, 16], [1350, 15]];
  for (const [x, backOff] of southBankSpots) {
    const w = rr(11, 17), d = rr(8, 10.5), cz = riverZ(x) + riverW(x) + backOff;
    const t = riverTangent(x), fx = t[1], fz = -t[0]; // 指向河心（-n）
    const ry = Math.atan2(fx, fz);
    if (!buildingSpotOK(x, cz, w, d, ry)) continue;
    buildHouse(batch, { x, z: cz, w, d, ry, stories: x > 935 && x < 1020 ? 2 : 1, roof: rnd() < 0.75 ? 'tile' : 'thatch', shop: true, sign: pick(['cha', 'jiu', 'mo', null]), restaurant: true });
  }

  // 6) 郊野村居（tile-01/02/04 草屋、场院、草垛、篱笆）
  const farmCenters = [[1355, 32], [1395, -22], [1435, -38], [1475, -30], [1535, -42], [1585, -22], [1630, -32], [1685, -16], [1735, -28], [1775, 4], [1665, 24], [1525, -2], [1385, 6], [1320, -10]];
  for (const [fx, fz] of farmCenters) {
    S.treeClearings.push({ x: fx, z: fz, r: 21 });
    for (let k = 0; k < 3; k++) {
      const x = fx + rr(-14, 14), z = fz + rr(-12, 12), w = rr(9, 14), d = rr(6.5, 9);
      const ry = pick([0, Math.PI, 0.4, -0.5, 1.2]);
      if (!buildingSpotOK(x, z, w, d, ry)) continue;
      buildHouse(batch, { x, z, w, d, ry, stories: 1, roof: 'thatch', hip: true, wallColor: 0xbeaa82 });
      // 草垛
      if (rnd() < 0.7) {
        const [hx, hz] = [x + w * 0.7 + 2.5, z + rr(-2, 2)];
        if (!insideObstacle(hx, hz, 1.8)) {
          batch.cyl('thatch', hx, groundY(hx, hz), hz, hx, groundY(hx, hz) + 3.6, hz, 1.9, 0.25, PAL.thatch, 9);
          addObCircle(hx, hz, 1.7, 'tree');
        }
      }
    }
    if (rnd() < 0.6) addField(batch, fx + rr(-18, 18), fz + rr(18, 28), rr(20, 34), rr(12, 18), rr(-0.2, 0.2));
  }

  // 7) 摊子、大伞与茶桌（虹桥桥面、桥头广场、十千脚店前、十字街与城门）
  // 虹桥桥面摊位与大伞（摆在桥侧不堵中间通道）
  for (const u of [-24, -8, 9, 25]) {
    for (const side of [-1, 1]) {
      if (rnd() < 0.25) continue;
      const v = side * 4.35, [wx, wz] = brWorld(u, v), y = bridgeDeckY(u);
      // 桥面小货摊（贴桥栏摆放，留出中央宽阔人流通廊，直接并入静态）
      batch.box('wood', wx, y + 0.55, wz, 2.3, 0.16, 1.2, PAL.woodLight, BR_RY);
      batch.box('wood', wx, y + 0.25, wz, 2.1, 0.5, 1.0, PAL.wood, BR_RY);
      for (let k = 0; k < 5; k++) batch.add(UNIT.sphere, matCompose(wx + rr(-0.8, 0.8), y + 0.82, wz + rr(-0.35, 0.35), 0, 0, 0, 0.2, 0.2, 0.2), pick([0x9c8349, 0x7d874c, 0xb06d3f]), 'matte');
      S.stats.stalls++;
      addObCircle(wx, wz, 0.85, 'stall');
    }
  }
  // 桥上大伞（伞杆贴桥栏杆，行人可从伞下穿行）
  for (const u of [-30, -15, 2, 17, 31]) {
    const v = (u % 2 === 0 ? -1 : 1) * 4.4, [wx, wz] = brWorld(u, v);
    addBridgeUmbrella(batch, u, v, 2.9);
  }
  // 西桥头、十千脚店前与东桥头摊子伞阵
  const marketClusters = [
    [812, 50, 20, 15, 16], [786, 56, 16, 12, 10], [956, -30, 14, 10, 11],
    [95, 24, 12, 9, 8], [145, 17, 18, 4, 10], [300, 34, 14, 10, 8], [452, 50, 18, 10, 9]
  ];
  for (const [mx, mz, sx, sz, nSt] of marketClusters) {
    for (let i = 0; i < nSt; i++) {
      const x = mx + rr(-sx, sx), z = mz + rr(-sz, sz);
      if (insideObstacle(x, z, 3.4) || nearRoad(x, z, 0.6) || nearTowpath(x, z, 1.5) || !riverClear(x, z, 4)) continue;
      if (isOnBridge(x, z, 4.6)) continue;
      addStall(batch, x, z, pick([0, Math.PI / 2, Math.PI, -Math.PI / 2]) + rr(-0.15, 0.15), i % 4);
      if (rnd() < 0.55) {
        const ux = x + rr(-4, 4), uz = z + rr(3.5, 5.5);
        if (!insideObstacle(ux, uz, 1.0) && riverClear(ux, uz, 3)) addUmbrella(batch, ux, uz, rr(2.4, 3.3));
      }
    }
  }
  // 茶桌座位（酒楼前、河岸边茶棚下、十字街口）
  const teaSpots = [[142, 13.5], [148, 13.5], [134, 13.5], [154, 13.5], [68, 42], [79, 41], [56, 13.5], [64, 13.5], [118, 14], [125, 13.5], [775, 72], [785, 73], [795, 71], [760, 72], [968, -16], [978, -15], [988, -14], [998, -13], [960, -22], [1008, -15], [1060, riverZ(1060) - riverW(1060) - 8], [1080, riverZ(1080) - riverW(1080) - 8], [1120, riverZ(1120) - riverW(1120) - 8], [1250, riverZ(1250) - riverW(1250) - 8], [1280, riverZ(1280) - riverW(1280) - 8], [130, 34], [84, 34], [105, 36], [50, 34], [35, 34], [168, 34], [198, 34]];
  for (const [tx, tz] of teaSpots) {
    if (!insideObstacle(tx, tz, 1.8) && riverClear(tx, tz, 3) && !onBridgeAny(tx, tz, 2) && !nearTowpath(tx, tz, 2) && !nearRoad(tx, tz, 0.3)) {
      placeTableSetWithGuests(batch, tx, tz);
      if (rnd() < 0.6) addUmbrella(batch, tx + rr(-1, 1), tz - 2.8, rr(2.7, 3.2));
    }
  }

  // 8) 树木（老柳群、枯枝杂树、城门松柏、河岸垂柳）
  // 原画卷首到郊野的大片老柳林（tile-03 核心柳林 u≈0.80–0.85 -> X≈1470–1580，河北岸陆地台地）
  const groveClumps = [[1498, 8, 24, 12, 15], [1550, 12, 22, 10, 12], [1458, 16, 16, 10, 9], [1375, 22, 20, 8, 8]];
  for (const [gx, gz, rx, rz, n] of groveClumps) {
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, r = Math.sqrt(rnd());
      const x = gx + Math.cos(a) * rx * r, z = gz + Math.sin(a) * rz * r;
      if (treeSpotOK(x, z, 1.2)) addWillow(batch, x, z, rr(0.85, 1.22));
    }
  }
  // 虹桥附近与老柳树标志（tile-08 右下方河湾老柳）
  const heroWillows = [[962, 56, 1.3], [944, 64, 1.15], [835, 58, 1.1], [814, 64, 1.0], [792, 10, 1.05], [748, -2, 1.0], [1015, -22, 1.1], [1035, -16, 0.95]];
  for (const [x, z, s] of heroWillows) if (treeSpotOK(x, z, 1.4)) addWillow(batch, x, z, s);
  // 北岸与南岸成排柳树（远离纤道带与码头栈桥）
  for (let x = 520; x < 1780; x += rr(9, 17)) {
    const zN = riverZ(x) - riverW(x) - rr(8.2, 14);
    if (treeSpotOK(x, zN, 1.2)) addWillow(batch, x, zN, rr(0.8, 1.15));
    if (x < 1050 || x > 1330) {
      const zS = riverZ(x) + riverW(x) + rr(7.5, 13);
      if (treeSpotOK(x, zS, 1.2) && rnd() < 0.7) addWillow(batch, x, zS, rr(0.75, 1.1));
    }
  }
  // 枯枝杂树与松（郊野 tile-01/02 疏林、城门与城内行道树）
  for (let i = 0; i < 460; i++) {
    const inCountry = i < 280;
    const x = inCountry ? rr(1330, 1790) : rr(-10, 1320), z = inCountry ? rr(-95, 30) : rr(-105, 105);
    if (inCountry && x < RIVER_XMAX) {
      // 郊野南岸较少、北岸村落间多
      if (Math.abs(z - riverZ(x)) < riverW(x) + 8) continue;
    }
    if (!treeSpotOK(x, z, 0.8)) continue;
    const nearGate = Math.hypot(x - 272, z - 24) < 85;
    if (nearGate && rnd() < 0.42) addBareTree(batch, x, z, rr(0.8, 1.15), 'pine');
    else addBareTree(batch, x, z, rr(0.75, 1.15), 'bare');
  }
  // 远景林带（画幅北缘与卷首卷尾外缘，柔化天际线）
  for (let x = -20; x < 1840; x += rr(7, 12)) {
    const z = -122 + rr(-10, 6);
    if (!treeSpotOK(x, z, 0.5)) continue;
    addBareTree(batch, x, z, rr(1.0, 1.45), rnd() < 0.18 ? 'pine' : 'bare');
    if (rnd() < 0.5) addBush(batch, x + rr(-3, 3), z + rr(4, 9), rr(1.5, 2.8));
  }
  // 岸边芦苇水草
  for (let x = 395; x < 1840; x += rr(4, 9)) {
    for (const side of [-1, 1]) {
      const z = riverZ(x) + side * (riverW(x) + rr(0.5, 2.2));
      if (groundY(x, z) > -0.3) addReeds(batch, x, z, 7);
    }
  }
  buildWindMesh(scene);
  buildTwigLines(scene);
  S.scene.userData.staticBuild = batch.build(scene);

  // 9) 人物、牲口、车轿、船队与船只航行路线（在静态网格合并之后生成，以便用完整障碍表校验路线）
  buildAgentsAndBoats();
}

// 桥面上的油纸伞（伞杆与伞面放在桥高之上）
function addBridgeUmbrella(batch, u, v, radius) {
  const [x, z] = brWorld(u, v), y0 = bridgeDeckY(u), hubY = y0 + 4.35, rimY = y0 + 3.35;
  S.stats.umbrellas++;
  batch.cyl('wood', x, y0, z, x, hubY + 0.25, z, 0.1, 0.09, PAL.timber, 6);
  const R = 12, pos = [], col = [], idx = [], c1 = new THREE.Color(0xe8dbbc), c2 = new THREE.Color(0xd8c59d);
  for (let i = 0; i < R; i++) {
    const a0 = i / R * TAU, a1 = (i + 1) / R * TAU, b0 = pos.length / 3;
    pos.push(x, hubY, z, x + Math.cos(a0) * radius, rimY, z + Math.sin(a0) * radius, x + Math.cos(a1) * radius, rimY, z + Math.sin(a1) * radius);
    const c = i % 2 ? c1 : c2; for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
    idx.push(b0, b0 + 1, b0 + 2);
    batch.cyl('wood', x, hubY - 0.08, z, x + Math.cos(a0) * radius, rimY - 0.05, z + Math.sin(a0) * radius, 0.035, 0.03, PAL.timberDark, 4);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (!batch.buckets.has('umbrella')) batch.buckets.set('umbrella', []);
  batch.buckets.get('umbrella').push(g.toNonIndexed());
  addObCircle(x, z, 0.32, 'pole');
}

// 纤道（北岸纤夫走的路，绕开虹桥东桥台向陆地外侧弯）
function towpathPointAtX(x) {
  const t = riverTangent(x); // 北岸法向为 (tz, -tx)
  const detour = 22 * Math.exp(-Math.pow((x - 926) / 28, 2));
  const off = riverW(x) + 4.8 + detour;
  return { x: x + t[1] * off, z: riverZ(x) - t[0] * off };
}

function buildAgentsAndBoats() {
  // ---- 行人双向环路（半宽 halfSep 是两条对向车道的中心间距的一半） ----
  const R_bridge = makeOutBackRoute([[816, 46], [842, 35], [854, 26.6], [886, 1], [918, -24.6], [940, -32], [990, -30]], 1.2);
  const R_inn = makeOutBackRoute([[758, 60], [790, 60], [818, 52], [836, 44]], 2.2);
  const R_gateBridge = makeOutBackRoute([[288, 25], [320, 33], [365, 43], [415, 48], [485, 43], [575, 35], [665, 45], [745, 54], [798, 54]], 2.5);
  const R_cityMain = makeOutBackRoute([[-8, 24], [40, 24], [95, 24], [160, 23.5], [225, 24], [256, 24]], 2.5);
  const R_cityNS = makeOutBackRoute([[95, -78], [95, -30], [95, 24], [95, 68], [95, 90]], 2.1);
  const R_cityNorth = makeOutBackRoute([[4, -30], [80, -30], [170, -30], [254, -28]], 1.9);
  const R_citySouth = makeOutBackRoute([[4, 68], [80, 68], [170, 68], [252, 70]], 1.9);
  const R_cityE = makeOutBackRoute([[182, -80], [182, -30], [182, 24], [182, 90]], 1.6);
  const R_cityE2 = makeOutBackRoute([[228, -76], [228, -28], [228, 24], [228, 88]], 1.5);
  const R_eastFoot = makeOutBackRoute([[1005, -34], [1033, -38], [1063, -48]], 1.4);
  // 北岸码头搬运步道（远离纤道带，向城内一侧偏移）
  const quayPts1 = [];
  for (let x = 1050; x <= 1300; x += 25) quayPts1.push([x, riverZ(x) - riverW(x) - 17.5]);
  const R_quay = makeOutBackRoute(quayPts1, 1.1);
  const R_farBankWalk = makeOutBackRoute(Array.from({ length: 16 }, (_, i) => { const x = 545 + i * 18; return [x, riverZ(x) - riverW(x) - 7.6]; }), 1.1);
  const R_southBankWalk = makeOutBackRoute([[585, 39], [665, 49], [745, 59], [812, 58], [840, 43]], 1.5);
  const R_village1 = makeOutBackRoute([[1050, -40], [1110, -58], [1190, -68], [1270, -64], [1330, -40], [1380, -14], [1412, 12], [1444.64, 12], [1478, 12], [1515, 17], [1580, 25], [1660, 24], [1740, 21]], 1.6);
  const R_village2 = makeOutBackRoute([[1490, 19], [1575, 23], [1660, 22], [1755, 16]], 1.6);
  const R_village3 = makeOutBackRoute([[1490, -12], [1540, -26], [1615, -34], [1700, -32], [1775, -20]], 1.5);
  const R_southRoad = makeOutBackRoute([[880, 44], [915, 58], [960, 70], [1060, 83], [1210, 89], [1315, 95]], 1.8);
  S.routes = [R_bridge, R_inn, R_gateBridge, R_cityMain, R_cityNS, R_cityNorth, R_citySouth, R_cityE, R_cityE2, R_quay, R_farBankWalk, R_village1, R_village2, R_village3];

  // 人群分配（共约 900 名路面/桥上/码头行走者，加坐定、船工、轿夫后约 1150 人）
  const walkPlan = [
    [R_bridge, 145, 0.45], [R_inn, 62, 0.8], [R_gateBridge, 125, 0.9], [R_cityMain, 108, 1.0], [R_cityNS, 72, 0.7],
    [R_cityNorth, 34, 0.6], [R_citySouth, 34, 0.6], [R_cityE, 24, 0.4], [R_cityE2, 20, 0.4],
    [R_eastFoot, 28, 0.5], [R_quay, 42, 0.45], [R_farBankWalk, 24, 0.4], [R_southBankWalk, 26, 0.4],
    [R_village1, 48, 0.6], [R_village2, 32, 0.5], [R_village3, 30, 0.5], [R_southRoad, 34, 0.5]
  ];
  for (const [R, n, spread] of walkPlan) spawnRouteWalkers(R, n, spread);

  // 桥上凭栏看热闹的人（站在栏杆旁静态占位，纳入避让圆使行人绕行不叠身）
  S.staticAgents = [];
  for (let i = 0; i < 26; i++) {
    const u = -32 + i * 2.5 + rr(-0.4, 0.4), side = i % 2 ? 1 : -1, v = side * 4.55;
    if (Math.abs(u) < 3) continue;
    const [x, z] = brWorld(u, v), y = bridgeDeckY(u);
    if (insideObstacle(x, z, 0.45)) continue;
    const outX = NVX * side, outZ = NVZ * side;
    const p = addPerson({ mode: 'stand', x, y, z, yaw: Math.atan2(outX, outZ), lookDown: true, gestures: rnd() < 0.35, hat: pick(['futou', 'bun']) });
    S.staticAgents.push({ x, z, r: 0.42, p });
  }
  // 摊主与店员（站在摊后或门口）
  for (const ob of S.obstacles.filter(o => o.tag === 'stall')) {
    if (rnd() < 0.68) {
      // 摊子后方站位
      const off = ob.type === 'circle' ? 1.6 : (ob.hd + 1.0);
      const sx = ob.x + Math.sin(ob.yaw || 0) * off, sz = ob.z + Math.cos(ob.yaw || 0) * off;
      const nearOther = S.staticAgents.some(sa => Math.hypot(sa.x - sx, sa.z - sz) < 1.4) || S.pendingSeated.some(st => Math.hypot(st.x - sx, st.z - sz) < 1.2);
      if (!insideObstacle(sx, sz, 0.3) && riverClear(sx, sz, 2) && !nearOther) {
        const p = addPerson({ mode: 'stand', x: sx, y: groundY(sx, sz), z: sz, yaw: Math.atan2(-Math.sin(ob.yaw || 0), -Math.cos(ob.yaw || 0)), gestures: true, hat: 'bun' });
        S.staticAgents.push({ x: sx, z: sz, r: 0.38, p });
      }
    }
  }
  // 装卸粮袋脚夫（码头粮袋堆旁做搬运劳作，沿小范围折返走）
  const nearStatic = (x, z, minD) => {
    for (const sa of S.staticAgents) if (Math.hypot(sa.x - x, sa.z - z) < minD) return true;
    for (const st of S.pendingSeated) if (Math.hypot(st.x - x, st.z - z) < minD) return true;
    return false;
  };
  for (let i = 0; i < 34; i++) {
    let px = 0, pz = 0, found = false;
    for (let tries = 0; tries < 24 && !found; tries++) {
      px = 1045 + (i % 17) * 14 + rr(-5, 5) + (tries > 12 ? 7 : 0);
      const zb = riverZ(px) - riverW(px);
      pz = zb - rr(4.0, 8.5);
      if (!insideObstacle(px, pz, 0.55) && !nearStatic(px, pz, 1.7) && riverClear(px, pz, 2.5) && groundY(px, pz) > 0.1) found = true;
    }
    if (!found) continue;
    const p = addPerson({ mode: 'work', x: px, y: groundY(px, pz), z: pz, yaw: rr(0, TAU), hat: rnd() < 0.6 ? 'douli' : 'bun', shortRobe: true, hasPack: false, robe: pick([0x8d7c60, 0x756752, 0x9d8b6c]) });
    S.staticAgents.push({ x: px, z: pz, r: 0.4, p });
  }
  // 坐在店里喝茶、摇扇、闲谈的人
  for (const st of S.pendingSeated) {
    if (insideObstacle(st.x, st.z, 0.1)) {
      // 座位中心落在桌边障碍外扩内属正常（凳子紧挨桌），不剔除桌子遮挡座位
    }
    addPerson({ mode: pick(['drink', 'sit', 'drink', 'fan', 'sit']), x: st.x, z: st.z, y: groundY(st.x, st.z), yaw: st.yaw, hat: rnd() < 0.7 ? 'futou' : 'bun', scale: rr(0.94, 1.04) });
  }

  // ---- 牲口（驴队、骑马、牛、骆驼队、猪狗）与车轿路线 ----
  S.attachedRiders = [];
  // 城门驼队环路：往返两车道均沿 Z≈24 穿过城门洞（门洞净空 Z∈[17,31]），在城外与城内安全折返
  const R_camRing = makeOutBackRoute([[112, 24], [175, 24], [235, 24], [272, 24], [302, 24.5], [332, 33], [355, 43]], 1.4);
  for (let i = 0; i < 6; i++) {
    const c = addAnimalFree('camel', R_camRing, (i / 6) * R_camRing.L * 0.5 + i * 4.5, (i % 2 ? 0.35 : -0.35), { packs: i > 0, speed: 1.15 });
    if (i === 0 || i === 5) {
      const r = addPerson({ mode: 'walk', hat: 'bun', shortRobe: true, robe: 0x7b5c44, leadAnimal: c, leadSide: i === 0 ? 1 : -1 });
      S.stats.walkers--; S.stats.attached++;
    }
  }
  // 第二支城外骆驼队（画卷城外空地）
  const R_cam2 = makeOutBackRoute([[292, 52], [318, 62], [345, 66], [372, 62]], 2.2);
  for (let i = 0; i < 4; i++) addAnimalFree('camel', R_cam2, i * R_cam2.L / 4, (i % 2) * 0.8, { packs: true, speed: 1.0 });

  // 驮货驴队（郊野与城门口，成队小跑、背驮包）
  const donkeyRoutes = [
    makeOutBackRoute([[1510, -18], [1570, -22], [1635, -16], [1690, -20]], 1.2),
    makeOutBackRoute([[1580, -34], [1660, -30], [1740, -16]], 1.3),
    makeOutBackRoute([[318, 24], [365, 34], [415, 39], [485, 37]], 1.2),
    makeOutBackRoute([[1300, -42], [1330, -36], [1378, -12]], 1.1)
  ];
  for (const R of donkeyRoutes) {
    for (let k = 0; k < 5; k++) addAnimalFree('donkey', R, (k / 5) * R.L + rr(-1, 1), rr(-0.5, 0.5), { packs: k % 3 !== 0, speed: rr(1.1, 1.45) });
  }
  // 散走与骑乘的驴、马（城内外街道）
  for (let i = 0; i < 16; i++) {
    const R = pick([R_cityMain, R_gateBridge, R_cityNorth, R_southRoad]);
    addAnimalFree('donkey', R, rnd() * R.L, rr(-0.8, 0.8), { rider: i < 9, packs: i >= 9 && rnd() < 0.5 });
  }
  for (let i = 0; i < 14; i++) {
    const R = pick([R_cityMain, R_gateBridge, R_citySouth, R_cityNorth]);
    addAnimalFree('horse', R, rnd() * R.L, rr(-0.8, 0.8), { rider: i < 11, packs: false });
  }
  // 闲散牛、猪、狗
  const R_pasture = makeOutBackRoute([[1545, -68], [1595, -78], [1640, -62], [1595, -52]], 2.0);
  for (let i = 0; i < 7; i++) addAnimalFree('ox', R_pasture, rnd() * R_pasture.L, rr(-2, 2), { speed: 0.6 });
  for (let i = 0; i < 6; i++) {
    const R = pick([R_village1, R_village2, R_pasture]);
    addAnimalFree('pig', R, rnd() * R.L, rr(-1.5, 1.5), { speed: 0.65, scale: rr(0.85, 1.0) });
  }
  for (let i = 0; i < 12; i++) {
    const R = pick([R_cityMain, R_cityNS, R_gateBridge, R_village1, R_bridge]);
    addAnimalFree('dog', R, rnd() * R.L, rr(-1.2, 1.2), { speed: rr(1.3, 2.0), scale: rr(0.85, 1.05) });
  }

  // 车辆（牛车席篷大车、敞车、独轮车、轿子）沿闭合环路行进
  const cartRouteA = makeOutBackRoute([[288, 25.5], [320, 32], [365, 42], [415, 47], [485, 42], [575, 34], [665, 44], [745, 54], [795, 53]], 2.4);
  const cartRouteB = makeOutBackRoute([[25, 22], [95, 22], [165, 22], [220, 22]], 2.2);
  const cartRouteC = makeOutBackRoute([[95, -70], [95, -30], [95, 24], [95, 64], [95, 86]], 2.0);
  for (let i = 0; i < 7; i++) addVehicleWithCrew('oxcart', cartRouteA, (i / 7) * cartRouteA.L, 0.4);
  for (let i = 0; i < 3; i++) addVehicleWithCrew('oxcart', cartRouteB, (i / 3) * cartRouteB.L, 0.3);
  for (let i = 0; i < 5; i++) addVehicleWithCrew('cart', i < 3 ? cartRouteC : cartRouteA, rnd() * (i < 3 ? cartRouteC.L : cartRouteA.L), -0.3);
  const sedanRoutes = [R_cityMain, cartRouteA, cartRouteB, R_citySouth, R_village1, R_cityNorth, cartRouteC];
  for (let i = 0; i < 9; i++) addVehicleWithCrew('sedan', sedanRoutes[i % sedanRoutes.length], rnd() * sedanRoutes[i % sedanRoutes.length].L, 0);
  const barrowRoutes = [R_gateBridge, cartRouteA, cartRouteB, R_citySouth, R_quay, R_cityNorth];
  for (let i = 0; i < 8; i++) addVehicleWithCrew('barrow', barrowRoutes[i % barrowRoutes.length], rnd() * barrowRoutes[i % barrowRoutes.length].L, 0);

  // ---- 船只：12 艘航行（顺流摇橹、逆流拉纤与撑篙，全部过虹桥前放倒人字桅）+ 11 艘系泊 ----
  const L = RARC.L;
  // 上行（dir=+1 向卷首郊野）走靠北/远岸纤道一侧车道 laneOff=-9.5；下行（dir=-1 向城门）走南侧车道 laneOff=+10
  const navSpec = [
    { kind: 'tow', dir: 1, lane: -8.8, frac: 0.08, nTrack: 4 },
    { kind: 'scull', dir: -1, lane: 8.8, frac: 0.15 },
    { kind: 'tow', dir: 1, lane: -8.8, frac: 0.22, nTrack: 4 },
    { kind: 'scull', dir: -1, lane: 8.8, frac: 0.29 },
    { kind: 'punt', dir: 1, lane: -8.8, frac: 0.36 },
    { kind: 'scull', dir: -1, lane: 8.8, frac: 0.43 },
    { kind: 'tow', dir: 1, lane: -8.8, frac: 0.50, nTrack: 4 },
    { kind: 'scull', dir: -1, lane: 8.8, frac: 0.57 },
    { kind: 'tow', dir: 1, lane: -8.8, frac: 0.65, nTrack: 3 },
    { kind: 'scull', dir: -1, lane: 8.8, frac: 0.73 },
    { kind: 'punt', dir: 1, lane: -8.8, frac: 0.82 },
    { kind: 'scull', dir: -1, lane: 8.8, frac: 0.91 }
  ];
  for (const ns of navSpec) {
    const b = createBoat({ moored: false, kind: ns.kind, dir: ns.dir, laneOff: ns.lane, s: ns.frac * L, baseSpeed: ns.kind === 'tow' ? rr(2.8, 3.3) : rr(4.6, 5.8), len: ns.kind === 'tow' ? rr(31, 35) : rr(28, 34), sacks: false, canopy: ri(0, 2), mastH: rr(21, 23), trackSide: -1 });
    // 船工：每艘摇橹船在船尾配 2 名可见摇橹船工（另有 1 名把舵/撑篙），拉纤船船头有撑篙船工
    const nScull = ns.kind === 'scull' ? 2 : 1;
    for (let k = 0; k < nScull; k++) {
      const p = addPerson({ mode: 'row', hat: rnd() < 0.5 ? 'douli' : 'bun', shortRobe: true, robe: pick([0x8a795d, 0x6f6554, 0x5f6768, 0x9b8969]), attached: b, phase: b.oarPhase });
      b.crew.push({ p, lx: (k === 0 ? -1 : 1) * b.beam * 0.24, lz: -b.len * 0.42 + k * 1.5, role: 'scull', oarIdx: k });
      S.stats.crew++;
    }
    if (ns.kind === 'punt') {
      for (let k = 0; k < 3; k++) {
        const p = addPerson({ mode: 'pole', hat: 'douli', shortRobe: true, attached: b, phase: rr(0, 3) });
        b.crew.push({ p, lx: (k % 2 ? 1 : -1) * b.beam * 0.30, lz: b.len * (0.18 + k * 0.08), role: 'pole' });
        S.stats.crew++;
      }
    } else {
      // 船头瞭望/撑篙水手与舱口理货水手各一
      const p = addPerson({ mode: ns.kind === 'tow' ? 'pole' : 'stand', hat: 'bun', shortRobe: true, attached: b });
      b.crew.push({ p, lx: 0.6, lz: b.len * 0.34, role: 'bow' });
      S.stats.crew++;
    }
    // 纤夫：岸上排成一列，步速与船一致，纤绳绷紧
    if (ns.kind === 'tow') {
      for (let k = 0; k < ns.nTrack; k++) {
        const p = addPerson({ mode: 'tow', hat: k % 2 ? 'bun' : 'douli', shortRobe: true, attached: b, robe: pick([0x8d7b5e, 0x9c8a6b, 0x776952, 0xa5916f]) });
        b.trackers.push(p); S.stats.trackers++;
      }
    }
  }
  // 系泊船：紧贴北岸码头与南岸茶棚岸线，系着缆绳只晃不走
  const moorSpecs = [
    [1068, -1], [1095, -1], [1125, -1], [1154, -1], [1182, -1], [1215, -1], [1244, -1], [1276, -1],
    [742, 1], [770, 1], [796, 1], [1012, 1], [1718, 1]
  ];
  S.labels.push({ id: 'dock', text: '汴河码头', x: 1175, y: 19, z: riverZ(1175) - riverW(1175) - 4, major: false });
  S.labels.push({ id: 'willow', text: '柳林', x: 1505, y: 27, z: -4, major: false });
  S.labels.push({ id: 'bridge', text: '虹桥', x: 886, y: 23, z: 1, major: true });

  for (const [mx, side] of moorSpecs) {
    const t = riverTangent(mx), w = riverW(mx), bLen = rr(28, 34), bBeam = bLen * 0.26;
    // 船中心距岸水线内缩半个船宽左右，贴岸停泊；横向偏移沿法向 n=(-tz, tx)
    const lat = side * (w - bBeam * 0.52);
    const cx = mx - t[1] * lat, cz = riverZ(mx) + t[0] * lat;
    // 船向沿河岸切线
    const yaw = Math.atan2(t[0], t[1]);
    // 指向岸的方向 = 中心线向外法线（side 为 +1 表示南岸 -> shore 沿 +n，-1 北岸 -> -n）
    const shoreVec = side === 1 ? [-t[1], t[0]] : [t[1], -t[0]];
    createBoat({ moored: true, kind: 'moored', x: cx, z: cz, yaw, len: bLen, beam: bBeam, canopy: ri(0, 2), sacks: side === -1, shoreVec, mastH: rr(21, 25) });
  }
  // 系泊船上的船夫（船上整理缆绳/坐卧，随船摇晃）
  for (const b of S.mooredBoats) {
    const p1 = addPerson({ mode: 'stand', hat: 'bun', shortRobe: true, attached: b });
    b.crew.push({ p: p1, lx: b.beam * 0.2, lz: b.len * 0.28, role: 'stand' }); S.stats.crew++;
    if (rnd() < 0.6) {
      const p2 = addPerson({ mode: 'work', hat: 'bun', shortRobe: true, attached: b });
      b.crew.push({ p: p2, lx: -b.beam * 0.15, lz: -b.len * 0.12, role: 'sit' }); S.stats.crew++;
    }
  }
  // 骆驼与马车绳（驼队前后相连的绳索、拉车牲口缰绳在 motion 更新时一并画）
  buildAmbientFX(S.scene);
}

// ---------- 炊烟与飞鸟（实例化单次绘制，飞鸟在顶点着色器扑翼） ----------
function buildAmbientFX(scene) {
  // 炊烟来源：农舍与酒楼茶肆后厨烟囱
  const smokeAnchors = [[772, 78], [770, 86], [770, 78], [140, -4], [60, 2], [74, 50], [121, 50], [1008, riverZ(1008) - riverW(1008) - 15], [1535, -42], [1630, -32], [1395, -22], [1735, -28]];
  S.smokeSources = [];
  for (const [x, z] of smokeAnchors) S.smokeSources.push([x + rr(-3, 3), groundY(x, z) + rr(15, 20), z + rr(-2, 2)]);
  const puffsPer = 9, total = S.smokeSources.length * puffsPer;
  const geo = new THREE.SphereGeometry(1, 6, 5);
  const mat = new THREE.MeshBasicMaterial({ color: 0xd8cfb8, transparent: true, opacity: 0.15, depthWrite: false });
  const inst = new THREE.InstancedMesh(geo, mat, total);
  inst.frustumCulled = false; scene.add(inst);
  S.smokeMesh = inst; S.smokePer = puffsPer;
  // 初始填矩阵
  for (let i = 0; i < total; i++) inst.setMatrixAt(i, new THREE.Matrix4().makeScale(0.01, 0.01, 0.01));

  // 飞鸟（V 形双翼，aWing 标识翼尖，GPU 扑翼）
  const pos = [], wing = [], col = [];
  const bc = new THREE.Color(0x3b342b);
  // 左翼三角形与右翼三角形
  const verts = [[0, 0, 0.28], [-0.75, 0, -0.05], [0, 0, -0.18], [0, 0, 0.28], [0.75, 0, -0.05], [0, 0, -0.18]];
  for (const v of verts) { pos.push(...v); wing.push(Math.abs(v[0]) > 0.5 ? 1 : 0); col.push(bc.r, bc.g, bc.b); }
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  bg.setAttribute('aWing', new THREE.Float32BufferAttribute(wing, 1));
  bg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  bg.computeVertexNormals();
  const bmat = new THREE.MeshBasicMaterial({ color: 0x4a4034, side: THREE.DoubleSide });
  bmat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = S.timeUniform;
    sh.vertexShader = 'attribute float aWing;\nuniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       float ph = instanceMatrix[3][0] * 0.13 + instanceMatrix[3][2] * 0.21;
       transformed.y += aWing * sin(uTime * 10.0 + ph) * 0.52;`);
  };
  const bInst = new THREE.InstancedMesh(bg, bmat, 56);
  bInst.frustumCulled = false; scene.add(bInst);
  S.birdMesh = bInst;
  S.birds = [];
  for (let i = 0; i < 56; i++) {
    const flock = i < 30 ? 0 : (i < 44 ? 1 : 2);
    S.birds.push({ flock, cx: flock === 0 ? 980 : (flock === 1 ? 1520 : 620), cz: flock === 0 ? 5 : (flock === 1 ? -10 : -42), cy: rr(42, 72), r: rr(18, 62), a: rr(0, TAU), sp: rr(0.16, 0.3), offY: rr(-6, 6) });
  }
  updateAmbientFX();
}

function updateAmbientFX() {
  const t = S.simT, m = _m4, q = _q, v = _v3, sc = _s3;
  if (S.smokeMesh) {
    let k = 0;
    for (let s = 0; s < S.smokeSources.length; s++) {
      const [sx, sy, sz] = S.smokeSources[s];
      for (let p = 0; p < S.smokePer; p++) {
        const life = ((t * 0.16 + p / S.smokePer + s * 0.17) % 1);
        const h = life * 26, drift = life * life * 15;
        const r = (0.55 + life * 2.3) * (1 - smoothstep(0.78, 1, life) * 0.65);
        v.set(sx + drift * 0.7 + Math.sin(life * 9 + s) * 0.8, sy + h, sz + drift * 0.25 + Math.cos(life * 7 + s) * 0.6);
        sc.set(r, r * 0.85, r); q.identity();
        m.compose(v, q, sc); S.smokeMesh.setMatrixAt(k++, m);
      }
    }
    S.smokeMesh.instanceMatrix.needsUpdate = true;
  }
  if (S.birdMesh) {
    for (let i = 0; i < S.birds.length; i++) {
      const b = S.birds[i], a = b.a + t * b.sp;
      v.set(b.cx + Math.cos(a) * b.r, b.cy + b.offY + Math.sin(t * 0.7 + i) * 2.2, b.cz + Math.sin(a) * b.r * 0.6);
      _e.set(0, -a, Math.sin(a) * 0.2, 'YXZ'); q.setFromEuler(_e); sc.setScalar(1.25);
      m.compose(v, q, sc); S.birdMesh.setMatrixAt(i, m);
    }
    S.birdMesh.instanceMatrix.needsUpdate = true;
  }
}
