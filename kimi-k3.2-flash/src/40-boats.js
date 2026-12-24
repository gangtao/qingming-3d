// 40-boats.js — 汴河漕船：两头起翘船身、拱形席篷、舵楼、大舵、可放倒人字桅、橹与篙、纤绳与缆绳

const RARC = { xs: [], zs: [], s: [], nxs: [], nzs: [], tx: [], tz: [], L: 0 };
function initRiverArc() {
  const x0 = RIVER_XMIN + 4, x1 = RIVER_XMAX - 4, step = 2;
  const n = Math.ceil((x1 - x0) / step);
  let s = 0, px = null, pz = null;
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * step, z = riverZ(x);
    if (px !== null) s += Math.hypot(x - px, z - pz);
    RARC.xs.push(x); RARC.zs.push(z); RARC.s.push(s); RARC.tx.push(0); RARC.tz.push(0); RARC.nxs.push(0); RARC.nzs.push(0);
    px = x; pz = z;
  }
  RARC.L = s;
  for (let i = 0; i <= n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n, i + 1);
    const dx = RARC.xs[b] - RARC.xs[a], dz = RARC.zs[b] - RARC.zs[a], l = Math.hypot(dx, dz) || 1;
    RARC.tx[i] = dx / l; RARC.tz[i] = dz / l;
    RARC.nxs[i] = -RARC.tz[i]; RARC.nzs[i] = RARC.tx[i]; // 指向近岸一侧（n.z 通常为正）
  }
}
function riverAtS(s) {
  s = clamp(s, 0, RARC.L);
  let lo = 0, hi = RARC.s.length - 1;
  while (lo + 1 < hi) { const mid = (lo + hi) >> 1; if (RARC.s[mid] <= s) lo = mid; else hi = mid; }
  const a = RARC.s[lo], b = RARC.s[hi], t = b > a ? (s - a) / (b - a) : 0;
  const x = lerp(RARC.xs[lo], RARC.xs[hi], t), z = lerp(RARC.zs[lo], RARC.zs[hi], t);
  let tx = lerp(RARC.tx[lo], RARC.tx[hi], t), tz = lerp(RARC.tz[lo], RARC.tz[hi], t);
  const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
  return { x, z, tx, tz, nx: -tz, nz: tx, w: riverW(x) };
}
function riverSAtX(x) {
  if (x <= RARC.xs[0]) return 0;
  if (x >= RARC.xs[RARC.xs.length - 1]) return RARC.L;
  let lo = 0, hi = RARC.xs.length - 1;
  while (lo + 1 < hi) { const mid = (lo + hi) >> 1; if (RARC.xs[mid] <= x) lo = mid; else hi = mid; }
  const t = (x - RARC.xs[lo]) / (RARC.xs[hi] - RARC.xs[lo] || 1);
  return lerp(RARC.s[lo], RARC.s[hi], t);
}
let S_BRIDGE_ARC = 0;

// 局部几何构建器（合并成一份带顶点色的船体几何）
function buildHullGeo(L, B, canopyStyle, hasSacks, seedIdx) {
  const pos = [], col = [];
  const c = new THREE.Color();
  function tri(ax, ay, az, bx, by, bz, cx, cy, cz, color) {
    c.set(color);
    pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
  }
  function quad(a, b, d, e, color) { tri(...a, ...b, ...d, color); tri(...b, ...e, ...d, color); }
  function boxC(cx, cy, cz, sx, sy, sz, color) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    quad([x0, y0, z1], [x1, y0, z1], [x0, y1, z1], [x1, y1, z1], color);
    quad([x1, y0, z0], [x0, y0, z0], [x1, y1, z0], [x0, y1, z0], color);
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z1], [x1, y1, z0], color);
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z0], [x0, y1, z1], color);
    quad([x0, y1, z1], [x1, y1, z1], [x0, y1, z0], [x1, y1, z0], color);
    quad([x0, y0, z0], [x1, y0, z0], [x0, y0, z1], [x1, y0, z1], color);
  }
  // 船壳横剖面放样（平底、舷侧斜收、首尾上翘）
  const NS = 24, halfL = L / 2;
  function prof(z) {
    const t = z / halfL, at = Math.abs(t);
    const hb = (B / 2) * Math.pow(Math.max(0.018, 1 - Math.pow(at, 3.4)), 0.48);
    const yDeck = 2.35 + 2.55 * Math.pow(at, 2.8); // 船舷首尾上翘
    const yBot = -0.85 + 1.55 * Math.pow(at, 4.2);
    return { hb, yDeck, yBot };
  }
  const rings = [];
  for (let i = 0; i <= NS; i++) {
    const z = -halfL + L * i / NS, p = prof(z);
    rings.push([
      [-p.hb, p.yDeck, z], [-p.hb * 0.94, 0.4, z], [-p.hb * 0.58, p.yBot, z],
      [p.hb * 0.58, p.yBot, z], [p.hb * 0.94, 0.4, z], [p.hb, p.yDeck, z]
    ]);
  }
  const hullCols = [0x8d6d48, 0x997952, 0x7f6141, 0xa38258];
  const hullCol = hullCols[seedIdx % hullCols.length];
  for (let i = 0; i < NS; i++) {
    const r0 = rings[i], r1 = rings[i + 1];
    for (let k = 0; k < 5; k++) {
      // 外板：注意绕序使法线朝外
      quad(r0[k + 1], r1[k + 1], r0[k], r1[k], k === 0 || k === 4 ? hullCol : (k === 2 ? 0x5d4630 : 0x7a5d3e));
    }
    // 甲板面
    quad(r0[5], r0[0], r1[5], r1[0], 0x9d8058);
  }
  // 首尾封口横板（沿六边形横剖面扇形封口，带船首柱/船尾柱木棱）
  for (const [riCap, sgn] of [[0, -1], [NS, 1]]) {
    const R = rings[riCap], zEnd = R[0][2], cy = (R[0][1] + R[3][1]) * 0.5;
    for (let k = 0; k < 6; k++) {
      const pA = R[k], pB = R[(k + 1) % 6];
      if (sgn < 0) tri(0, cy, zEnd, pB[0], pB[1], pB[2], pA[0], pA[1], pA[2], hullCol);
      else tri(0, cy, zEnd, pA[0], pA[1], pA[2], pB[0], pB[1], pB[2], hullCol);
    }
    addLocalRodToArrays(pos, col, [0, R[2][1] + 0.2, zEnd - sgn * 0.15], [0, R[0][1] + 1.5, zEnd + sgn * 0.35], 0.22, 0x5d452e);
  }
  // 舷侧护木与船板接缝线、舱口围板
  for (const s of [-1, 1]) {
    for (let i = 0; i < NS; i++) {
      const z0 = -halfL + L * i / NS, z1 = -halfL + L * (i + 1) / NS;
      const p0 = prof(z0), p1 = prof(z1);
      // 用细长盒贴舷（近似护舷木与两道板缝）
      const dy0 = p0.yDeck, dy1 = p1.yDeck;
      addLocalRodToArrays(pos, col, [s * p0.hb, dy0 - 0.12, z0], [s * p1.hb, dy1 - 0.12, z1], 0.14, 0x4f3b27);
      addLocalRodToArrays(pos, col, [s * p0.hb * 0.98, dy0 * 0.55, z0], [s * p1.hb * 0.98, dy1 * 0.55, z1], 0.08, 0x604730);
    }
  }
  // 舱面口框（货舱方形舱口）
  for (const zc of [-L * 0.12, L * 0.17]) {
    boxC(0, 2.65, zc, B * 0.52, 0.35, 3.4, 0x654b32);
    boxC(0, 2.86, zc, B * 0.42, 0.08, 2.8, 0x463422);
  }
  // 拱形席篷（两段或三段席篷，竹弓肋清晰）
  const canCol = canopyStyle === 0 ? 0xb7a071 : 0xa99265;
  const spans = canopyStyle === 2 ? [[-L * 0.24, -L * 0.03], [L * 0.04, L * 0.26]] : [[-L * 0.20, L * 0.17]];
  for (const [za, zb] of spans) {
    const cw = B * 0.40, ch = 2.9, segA = 12, nZ = Math.max(4, Math.round((zb - za) / 1.4));
    for (let iz = 0; iz < nZ; iz++) {
      const z0 = lerp(za, zb, iz / nZ), z1 = lerp(za, zb, (iz + 1) / nZ);
      for (let ia = 0; ia < segA; ia++) {
        const a0 = ia / segA * Math.PI, a1 = (ia + 1) / segA * Math.PI;
        const p00 = [-Math.cos(a0) * cw, 2.65 + Math.sin(a0) * ch, z0], p01 = [-Math.cos(a1) * cw, 2.65 + Math.sin(a1) * ch, z0];
        const p10 = [-Math.cos(a0) * cw, 2.65 + Math.sin(a0) * ch, z1], p11 = [-Math.cos(a1) * cw, 2.65 + Math.sin(a1) * ch, z1];
        quad(p01, p00, p11, p10, (iz + ia) % 2 ? canCol : 0xae976a);
      }
    }
    // 竹弓肋与纵向竹篾压条
    const nRibs = Math.round((zb - za) / 1.5);
    for (let r = 0; r <= nRibs; r++) {
      const z = lerp(za, zb, r / nRibs);
      for (let ia = 0; ia < segA; ia++) {
        const a0 = ia / segA * Math.PI, a1 = (ia + 1) / segA * Math.PI;
        addLocalRodToArrays(pos, col, [-Math.cos(a0) * (cw + 0.06), 2.66 + Math.sin(a0) * (ch + 0.06), z], [-Math.cos(a1) * (cw + 0.06), 2.66 + Math.sin(a1) * (ch + 0.06), z], 0.075, 0x6c5636);
      }
    }
    // 前后篷门暗面
    for (const zEnd of [za, zb]) {
      boxC(0, 3.8, zEnd, cw * 1.3, 2.3, 0.12, 0x3a2d1f);
      boxC(0, 5.35, zEnd, cw * 0.85, 0.65, 0.14, 0x8b744d);
    }
  }
  // 舵楼（船尾小木楼，歇山小瓦顶，低于放倒的桅杆）
  const zc = -L * 0.335;
  boxC(0, 3.55, zc, B * 0.52, 1.95, 3.8, 0x8e6f4b);
  // 舵楼格子窗
  for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) boxC(s * B * 0.265, 3.8, zc + k * 1.0, 0.08, 1.1, 0.5, 0x3a2c20);
  boxC(0, 4.75, zc, B * 0.64, 0.28, 4.5, 0x524a40);
  boxC(0, 5.02, zc, B * 0.48, 0.28, 3.4, 0x62584b);
  // 船尾翘起的舵柄台与桅座台（抬升桅座使放桅后越过篷顶）
  boxC(0, 2.72, L * 0.175, 2.8, 0.5, 2.4, 0x6e5336); // 桅座台（位于席篷前缘之外，倒桅不压篷）
  // 粮袋货堆（满载粮船）
  if (hasSacks) {
    for (let k = 0; k < 18; k++) {
      const row = k % 3, colIdx = Math.floor(k / 3);
      boxC((row - 1) * 1.35, 3.35 + (colIdx % 2) * 0.2, L * 0.22 + colIdx * 1.35, 1.15, 0.85, 1.15, k % 2 ? 0xc2ab7d : 0xb49b6e);
    }
  }
  // 桅杆顶上的旗帜在桅杆组里另做；船尾系缆桩
  for (const s of [-1, 1]) {
    const zA = halfL * 0.74, zB = -halfL * 0.78;
    boxC(s * prof(zA).hb * 0.78, prof(zA).yDeck + 0.32, zA, 0.28, 0.65, 0.28, 0x4b3623);
    boxC(s * prof(zB).hb * 0.78, prof(zB).yDeck + 0.32, zB, 0.28, 0.65, 0.28, 0x4b3623);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function addLocalRodToArrays(pos, col, p1, p2, r, color) {
  // 用三维正交四棱柱近似细杆，并入非索引三角形数组
  const dx = p2[0] - p1[0], dy = p2[1] - p1[1], dz = p2[2] - p1[2], len = Math.hypot(dx, dy, dz) || 1;
  const ux0 = dx / len, uy0 = dy / len, uz0 = dz / len;
  // 水平法向 u 与方向垂直；竖直法向 v = u0 x u
  let ux = -uz0, uy = 0, uz = ux0;
  const ul = Math.hypot(ux, uy, uz);
  if (ul < 1e-4) { ux = 1; uy = 0; uz = 0; } else { ux /= ul; uz /= ul; }
  const vx0 = uy0 * uz - uz0 * uy, vy0 = uz0 * ux - ux0 * uz, vz0 = ux0 * uy - uy0 * ux;
  const vl0 = Math.hypot(vx0, vy0, vz0) || 1;
  const vx = vx0 / vl0 * r, vy = vy0 / vl0 * r, vz = vz0 / vl0 * r;
  const uxr = ux * r, uyr = uy * r, uzr = uz * r;
  const c = new THREE.Color(color);
  const corners = [[uxr + vx, uyr + vy, uzr + vz], [-uxr + vx, -uyr + vy, -uzr + vz], [-uxr - vx, -uyr - vy, -uzr - vz], [uxr - vx, uyr - vy, uzr - vz]];
  function P(cn, p) { return [p[0] + cn[0], p[1] + cn[1], p[2] + cn[2]]; }
  function T(a, b, d) { pos.push(...a, ...b, ...d); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); }
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const a = P(corners[i], p1), b = P(corners[j], p1), d = P(corners[i], p2), e = P(corners[j], p2);
    T(a, b, d); T(b, e, d);
  }
}

const BOAT_MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
let UNIT_ROPE_GEO = null;

function makeBoatMesh(len, beam, seedIdx, opts = {}) {
  const group = new THREE.Group();
  const hullGeo = buildHullGeo(len, beam, opts.canopy || 0, !!opts.sacks, seedIdx);
  const hull = new THREE.Mesh(hullGeo, BOAT_MAT);
  group.add(hull);

  // 人字桅（两根斜木成“人”字相交于顶 + 横档 + 后侧支索），铰点在桅座台顶
  const mastPivot = new THREE.Group();
  const mastH = opts.mastH || 23.5;
  {
    const b = new GeoBuilder();
    // 人字形两主桅杆（底部分开 ±1.9，顶交于 0）与横撑
    b.cyl(-1.9, 0, 0, -0.06, mastH, -0.15, 0.22, 0.13, 0x7c5e3b, 7);
    b.cyl(1.9, 0, 0, 0.06, mastH, -0.15, 0.22, 0.13, 0x7c5e3b, 7);
    b.cyl(-1.35, mastH * 0.3, -0.05, 1.35, mastH * 0.3, -0.05, 0.10, 0.10, 0x5d452c, 6);
    b.cyl(-0.85, mastH * 0.58, -0.08, 0.85, mastH * 0.58, -0.08, 0.08, 0.08, 0x5d452c, 6);
    b.cyl(0, 0, -2.2, 0, mastH * 0.62, -0.1, 0.13, 0.10, 0x6e5234, 6); // 后撑杆
    b.box(0, 0.1, 0, 4.6, 0.24, 0.5, 0x5a422b); // 桅脚横枕
    // 纤绳拽板与小旗
    b.box(0.45, mastH - 1.4, -0.1, 1.2, 0.75, 0.04, 0x9c3c2d);
    const mMesh = new THREE.Mesh(b.build(), BOAT_MAT);
    mastPivot.add(mMesh);
  }
  mastPivot.position.set(0, 2.95, len * 0.175);
  group.add(mastPivot);

  // 大舵（舵杆斜伸入水，舵面宽梯形板）铰点绕 Y 转舵
  const rudderPivot = new THREE.Group();
  {
    const b = new GeoBuilder();
    b.cyl(0, 2.8, 0.3, 0, -2.0, -1.4, 0.18, 0.16, 0x5a422c, 7);
    b.box(0, -0.9, -1.55, 0.18, 3.4, 1.65, 0x7a5d3d);
    b.cyl(0, 2.7, 0.3, 0, 3.0, 4.4, 0.12, 0.09, 0x6d5033, 6); // 舵柄伸向舵楼
    rudderPivot.add(new THREE.Mesh(b.build(), BOAT_MAT));
  }
  rudderPivot.position.set(0, 0.5, -len / 2 - 0.2);
  group.add(rudderPivot);

  // 橹（长橹伸出船尾侧后，叶板入水，作 8 字摇橹运动；撑篙船不配大橹）
  const oarPivots = [];
  for (const side of (opts.punt ? [] : [-1, 1])) {
    const pivot = new THREE.Group();
    const b = new GeoBuilder();
    b.cyl(0, 0.3, 1.8, 0, -1.4, -8.6, 0.12, 0.10, 0x6d5134, 6);
    b.box(0, -1.7, -9.2, 0.12, 1.1, 2.6, 0x8b6b45);
    pivot.add(new THREE.Mesh(b.build(), BOAT_MAT));
    pivot.position.set(side * (beam * 0.36), 2.7, -len * 0.37);
    pivot.userData.side = side;
    group.add(pivot); oarPivots.push(pivot);
  }
  // 撑篙用的长竹篙
  const polePivots = [];
  if (opts.punt) {
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      const b = new GeoBuilder();
      b.cyl(0, 3.2, 0, 0, -5.5, 0, 0.08, 0.07, 0xb59d6b, 5);
      pivot.add(new THREE.Mesh(b.build(), BOAT_MAT));
      pivot.position.set(side * (beam * 0.40), 3.0, len * 0.24);
      group.add(pivot); polePivots.push(pivot);
    }
  }

  S.scene.add(group);
  return { group, hull, mastPivot, rudderPivot, oarPivots, polePivots, mastH };
}

function createBoat(o) {
  // o: {moored, s, dir, laneOff, len, beam, kind: 'scull'|'tow'|'punt'|'moored', x, z, yaw, shoreSide}
  const len = o.len || rr(29, 36), beam = o.beam || len * rr(0.25, 0.28);
  const parts = makeBoatMesh(len, beam, S.boats.length, { canopy: o.canopy || 0, sacks: o.sacks, mastH: o.mastH || rr(22, 25), punt: o.kind === 'punt' });
  const b = Object.assign({
    id: S.boats.length, len, beam, moored: !!o.moored, kind: o.kind || 'scull',
    s: o.s || 0, dir: o.dir || 1, laneBase: o.laneOff || 0, laneCur: o.laneOff || 0, laneTarget: o.laneOff || 0,
    baseSpeed: o.baseSpeed || rr(4.2, 6.0), speed: 0, oarPhase: rr(0, TAU),
    mastAngle: 0, mastTarget: 0, x: 0, z: 0, y: -0.55, yaw: 0, pitch: 0, roll: 0,
    crew: [], trackers: [], moorRopes: [], trackSide: o.trackSide || -1, towRope: null, anchorPos: o.anchor || null, yaw0: o.yaw || 0
  }, parts);
  if (!UNIT_ROPE_GEO) UNIT_ROPE_GEO = new THREE.CylinderGeometry(1, 1, 1, 5);

  if (b.moored) {
    b.x = o.x; b.z = o.z; b.yaw = o.yaw; b.anchorPos = { x: o.x, z: o.z, yaw: o.yaw };
    // 系缆：船首尾桩到岸上木桩的两根缆绳（岸上桩位沿离岸方向找到干岸）
    const shoreDir = o.shoreVec || [0, -1];
    for (const endSign of [-1, 1]) {
      const lz = endSign * b.len * 0.38;
      const ax0 = b.x + lz * Math.sin(b.yaw), az0 = b.z + lz * Math.cos(b.yaw);
      let sx = ax0, sz = az0;
      for (let d = 1; d < 45; d += 0.8) {
        sx = ax0 + shoreDir[0] * d; sz = az0 + shoreDir[1] * d;
        if (sz > riverZ(sx) - riverW(sx) - 2.4 && sz < riverZ(sx) + riverW(sx) + 2.4) continue;
        if (Math.abs(sz - riverZ(sx)) > riverW(sx) + 2.2) break;
      }
      const sy = groundY(sx, sz) + 0.9;
      const stakeG = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 2.2, 6), BOAT_STAKE_MAT);
      stakeG.position.set(sx, sy, sz); S.scene.add(stakeG);
      const rope = new THREE.Mesh(UNIT_ROPE_GEO, ROPE_MAT);
      rope.frustumCulled = false; S.scene.add(rope);
      const lzB = endSign > 0 ? b.len * 0.37 : -b.len * 0.39, bxB = (endSign > 0 ? 1 : -1) * (b.beam / 2) * Math.pow(Math.max(0.018, 1 - Math.pow(Math.abs(lzB / (b.len / 2)), 3.4)), 0.48) * 0.78; b.moorRopes.push({ mesh: rope, lx: bxB, ly: 2.35 + 2.55 * Math.pow(Math.abs(lzB / (b.len / 2)), 2.8) + 0.5, lz: lzB, sx, sy: sy + 0.6, sz });
    }
    S.mooredBoats.push(b);
    S.stats.moored++;
  } else {
    S.stats.movingBoats++;
    if (b.kind === 'tow') {
      const rope = new THREE.Mesh(UNIT_ROPE_GEO, ROPE_MAT);
      rope.frustumCulled = false; S.scene.add(rope); b.towRope = rope;
    }
  }
  S.boats.push(b); S.stats.boats++;
  placeBoatTransform(b, 0);
  return b;
}
const BOAT_STAKE_MAT = new THREE.MeshLambertMaterial({ color: 0x5a422d });
const ROPE_MAT = new THREE.MeshBasicMaterial({ color: 0x5b4a33 });
const _upV = new THREE.Vector3(0, 1, 0);
function setRodBetween(mesh, ax, ay, az, bx, by, bz, radius) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz);
  mesh.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
  mesh.scale.set(radius, Math.max(0.01, len), radius);
  if (len > 1e-5) mesh.quaternion.setFromUnitVectors(_upV, new THREE.Vector3(dx / len, dy / len, dz / len));
}

function placeBoatTransform(b, t) {
  // 船在水上只摇不走时位置由 anchorPos 决定；航行船位置由 s 与 laneCur 决定
  if (b.moored) {
    b.y = -0.55 + Math.sin(t * 1.3 + b.id) * 0.12;
    b.pitch = Math.sin(t * 0.9 + b.id * 1.7) * 0.018;
    b.roll = Math.sin(t * 1.4 + b.id * 2.3) * 0.035;
  } else {
    const rp = riverAtS(b.s);
    b.x = rp.x + rp.nx * b.laneCur;
    b.z = rp.z + rp.nz * b.laneCur;
    // 船首朝向行进方向（局部 +Z 对齐切线方向）
    b.yaw = Math.atan2(rp.tx * b.dir, rp.tz * b.dir);
    const strokeBob = b.kind === 'scull' ? Math.sin(b.oarPhase) * 0.014 : 0;
    b.y = -0.55 + Math.sin(t * 1.5 + b.id) * 0.08;
    b.pitch = Math.sin(t * 1.2 + b.id) * 0.014 + strokeBob;
    b.roll = Math.sin(t * 1.05 + b.id * 2.1) * 0.028 + Math.sin(b.oarPhase) * 0.012;
  }
  b.group.position.set(b.x, b.y, b.z);
  b.group.rotation.order = 'YXZ';
  b.group.rotation.set(b.pitch, b.yaw, b.roll);
  // 桅杆放倒：向船首方向倒（rotation.x 正值使顶端倒向局部 +Z 船首，越过空阔前甲板、不压席篷）
  b.mastPivot.rotation.x = b.mastAngle;
  b.rudderPivot.rotation.y = Math.sin(t * 0.7 + b.id) * 0.22;
  if (!b.moored) {
    for (let i = 0; i < b.oarPivots.length; i++) {
      const p = b.oarPivots[i];
      p.rotation.set(Math.sin(b.oarPhase) * 0.28 - 0.08, Math.cos(b.oarPhase) * 0.30 * b.dir, p.userData.side * 0.18);
    }
    for (const p of b.polePivots) p.rotation.x = 0.35 + Math.sin(b.oarPhase) * 0.42;
  } else {
    for (const p of b.oarPivots) p.rotation.set(0.1, 0, p.userData.side * 0.12);
  }
  b.group.updateMatrixWorld(true);
  // 更新缆绳与纤绳
  const cos = Math.cos(b.yaw), sin = Math.sin(b.yaw);
  for (const mr of b.moorRopes) {
    const ax = b.x + mr.lx * cos + mr.lz * sin, az = b.z - mr.lx * sin + mr.lz * cos;
    setRodBetween(mr.mesh, ax, b.y + mr.ly, az, mr.sx, mr.sy, mr.sz, 0.045);
  }
  if (b.towRope && b.trackers.length) {
    // 船头缆桩位置 -> 领头纤夫手部位置
    const lx = 0, lz = b.len * 0.45;
    const ax = b.x + lx * cos + lz * sin, az = b.z - lx * sin + lz * cos, ay = b.y + 3.0;
    const lead = b.trackers[0];
    const hx = lead.x + Math.sin(lead.yaw) * 0.55, hz = lead.z + Math.cos(lead.yaw) * 0.55, hy = lead.y + 1.85;
    setRodBetween(b.towRope, ax, ay, az, hx, hy, hz, 0.055);
  }
}
