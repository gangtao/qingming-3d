// 10-world.js — 世界坐标、汴河中心线与河道、地形水面、道路、虹桥、城门城楼与城墙、溪桥

// 以原画全卷横坐标 u∈[0.047,0.967] 映射到世界 X∈[0,1800]：左端为城内十字街，右端为卷首郊野。
// 原画阅读顺序自右向左（卷首郊野在右、卷尾城门街市在左），与 ref/overview.jpg 方向一致。
const WORLD_X0 = 0, WORLD_X1 = 1800;

// 汴河中心线 Zc(x) 与半宽 W(x)：在虹桥处斜穿，向东（画面右方）弯曲展开为漕运码头宽河面，再入郊野收窄。
const RIVER_TABLE = [
  [380, -92, 18], [460, -74, 22], [560, -56, 24], [660, -44, 25], [760, -38, 25],
  [830, -18, 25], [886, 1, 24], [950, 22, 26], [1030, 22, 38], [1110, 12, 56],
  [1210, 10, 60], [1300, 18, 52], [1380, 48, 34], [1470, 62, 30], [1580, 66, 28],
  [1690, 62, 28], [1800, 54, 26], [1860, 50, 24]
];
const RIVER_XMIN = 382, RIVER_XMAX = 1855;

function hermiteTable(table, idx, x) {
  const n = table.length;
  if (x <= table[0][0]) return table[0][idx];
  if (x >= table[n - 1][0]) return table[n - 1][idx];
  let i = 0;
  while (i < n - 2 && x > table[i + 1][0]) i++;
  const x0 = table[i][0], x1 = table[i + 1][0], h = x1 - x0, t = (x - x0) / h;
  const m0 = i === 0 ? (table[1][idx] - table[0][idx]) / (table[1][0] - table[0][0])
    : (table[i + 1][idx] - table[i - 1][idx]) / (table[i + 1][0] - table[i - 1][0]);
  const m1 = i + 1 === n - 1 ? (table[n - 1][idx] - table[n - 2][idx]) / (table[n - 1][0] - table[n - 2][0])
    : (table[i + 2][idx] - table[i][idx]) / (table[i + 2][0] - table[i][0]);
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * table[i][idx] + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * table[i + 1][idx] + (t3 - t2) * h * m1;
}
function riverZ(x) { return hermiteTable(RIVER_TABLE, 1, x); }
function riverW(x) { return hermiteTable(RIVER_TABLE, 2, x); }
function riverTangent(x) {
  const e = 0.8, dz = (riverZ(x + e) - riverZ(x - e)) / (2 * e), len = Math.hypot(1, dz);
  return [1 / len, dz / len]; // 沿 X 增大的方向（卷首郊野方向）
}
// 河道法向：n 指向 +Z 近岸一侧
function riverNormal(x) { const t = riverTangent(x); return [-t[1], t[0]]; }

function landNoise(x, z) {
  return Math.sin(x * 0.037 + 0.6) * Math.cos(z * 0.051 - 0.4) * 0.28 + Math.sin(x * 0.013 - z * 0.019) * 0.35;
}
function groundY(x, z) {
  const base = 0.85 + landNoise(x, z);
  if (x < RIVER_XMIN - 6 || x > RIVER_XMAX + 4) return base;
  const edge = Math.abs(z - riverZ(x)) - riverW(x); // 负值在水中，正值离岸
  const bank = smoothstep(-5.5, 7.5, edge);
  return lerp(-2.6, base, bank);
}

// 虹桥几何参数（斜跨河面，虹桥两端在两岸）
const BR_C = { x: 886, z: 1 };
const BR_ANG_DIR = -38.5 * Math.PI / 180;
const BX = Math.cos(BR_ANG_DIR), BZ = Math.sin(BR_ANG_DIR); // 沿桥从西南脚 A 到东北脚 B
const NVX = -BZ, NVZ = BX; // 桥的横向（指向近岸 +Z 一侧）
const BR_HALF = 41, BR_LEN = BR_HALF * 2, BR_W = 11.4, BR_RISE = 10.4, BR_BASE_Y = 0.95;
const BR_RY = Math.atan2(-BZ, BX);
function brWorld(u, v) { return [BR_C.x + u * BX + v * NVX, BR_C.z + u * BZ + v * NVZ]; }
function bridgeLocal(x, z) { const dx = x - BR_C.x, dz = z - BR_C.z; return [dx * BX + dz * BZ, dx * NVX + dz * NVZ]; }
function bridgeDeckY(u) { const t = clamp((u + BR_HALF) / BR_LEN, 0, 1); return BR_BASE_Y + BR_RISE * Math.sin(Math.PI * t); }
function bridgeSlope(u) { const t = (u + BR_HALF) / BR_LEN; return BR_RISE * Math.PI / BR_LEN * Math.cos(Math.PI * t); }
function isOnBridge(x, z, latLimit = 4.5) { const [u, v] = bridgeLocal(x, z); return Math.abs(u) <= BR_HALF + 1.5 && Math.abs(v) <= latLimit; }
// 行人、牲口、车轮共同的地表高度：虹桥桥面、桥头坡道过渡、溪桥桥面，其余为地形高度
function surfaceYAt(x, z) {
  const [u, v] = bridgeLocal(x, z);
  if (Math.abs(u) <= BR_HALF + 3.0 && Math.abs(v) <= BR_W / 2 - 0.2) {
    if (Math.abs(u) <= BR_HALF) return bridgeDeckY(u);
    const endY = u > 0 ? bridgeDeckY(BR_HALF) : bridgeDeckY(-BR_HALF);
    const blend = 1 - smoothstep(BR_HALF, BR_HALF + 3.0, Math.abs(u));
    return lerp(groundY(x, z), endY, blend);
  }
  const sb = S.streamBridge;
  if (sb && Math.abs(x - sb.x) < sb.hw && Math.abs(z - sb.z) < sb.hd) return Math.max(groundY(x, z), sb.y);
  return groundY(x, z);
}

// 道路定义（折线控制点，宽度）：城市道路、城外大道、沿河小路与乡路
const ROAD_DEFS = [
  { id: 'cityEW', w: 13, pts: [[-20, 24], [40, 24], [95, 24], [160, 23.5], [225, 24], [258, 24], [272, 24], [290, 24.5]] },
  { id: 'cityNS', w: 10.5, pts: [[95, -95], [95, -30], [95, 24], [95, 68], [95, 98]] },
  { id: 'cityNorth', w: 9, pts: [[0, -30], [60, -30], [130, -30], [200, -29], [262, -28]] },
  { id: 'citySouth', w: 9, pts: [[0, 68], [60, 68], [130, 68], [200, 69], [258, 70]] },
  { id: 'cityW', w: 8.5, pts: [[32, -88], [32, -30], [32, 24], [32, 68], [32, 92]] },
  { id: 'cityE', w: 8.5, pts: [[182, -88], [182, -30], [182, 24], [182, 68], [182, 94]] },
  { id: 'cityE2', w: 8, pts: [[228, -82], [228, -28], [228, 24], [228, 70], [228, 92]] },
  { id: 'gateOut', w: 12, pts: [[286, 24.5], [320, 32], [365, 42], [415, 47], [485, 42], [575, 34], [665, 44], [745, 54], [805, 53], [846, 38], [856, 26]] },
  { id: 'citySouthLink', w: 8, pts: [[182, 70], [240, 74], [290, 64], [325, 45]] },
  { id: 'southRoad', w: 7.5, pts: [[854, 30], [880, 44], [915, 58], [960, 70], [1060, 83], [1210, 89], [1290, 92], [1350, 99], [1410, 108], [1475, 113], [1570, 114], [1680, 112], [1770, 104]] },
  { id: 'northBankRoad', w: 7.5, pts: [[918, -25], [948, -18], [995, -25], [1050, -40], [1110, -58], [1190, -68], [1270, -64], [1330, -40], [1380, -14], [1412, 12], [1444.64, 12], [1478, 12], [1515, 17], [1580, 25], [1660, 24], [1740, 21], [1780, 18]] },
  { id: 'countryBack', w: 7, pts: [[1490, -12], [1540, -26], [1615, -34], [1700, -32], [1780, -20]] },
  { id: 'eastFootLink', w: 8, pts: [[918, -25], [950, -32], [1000, -28], [1050, -34], [1080, -48]] }
];
const ROAD_SAMPLED = {};

function buildRoadRibbon(batch, pts, width, closed = false, rut = false, color = PAL.road) {
  // Catmull-Rom 采样
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), closed, 'centripetal');
  const len = curve.getLength(), n = Math.max(8, Math.ceil(len / 2.2));
  const samples = curve.getSpacedPoints(n);
  ROAD_SAMPLED_LEN = len;
  const strips = rut ? [[-width / 2, width / 2, color], [-width * 0.28, -width * 0.18, PAL.roadEdge], [width * 0.18, width * 0.28, PAL.roadEdge]] : [[-width / 2, width / 2, color]];
  for (const [o0, o1, col] of strips) {
    const pos = [], idx = [], uv = [], colArr = [], nor = [];
    const c = new THREE.Color(col);
    for (let i = 0; i <= n; i++) {
      const p = samples[i];
      const t = curve.getTangent(i / n);
      const nx = -t.z, nz = t.x;
      for (const off of [o0, o1]) {
        const x = p.x + nx * off, z = p.z + nz * off;
        pos.push(x, groundY(x, z) + 0.10, z);
        nor.push(0, 1, 0); uv.push((off - o0) * 0.15, (i / n) * len * 0.12);
        colArr.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < n; i++) {
      const x0 = pos[i * 6], z0 = pos[i * 6 + 2], x1 = pos[(i + 1) * 6], z1 = pos[(i + 1) * 6 + 2];
      // 路面不铺进河里
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      if (mx > RIVER_XMIN && mx < RIVER_XMAX && Math.abs(mz - riverZ(mx)) < riverW(mx) - 1) continue;
      const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colArr, 3));
    g.setIndex(idx);
    // 直接并入 matte（不覆盖已有 uv 缩放）
    if (!batch.buckets.has('matte')) batch.buckets.set('matte', []);
    batch.buckets.get('matte').push(g.toNonIndexed());
  }
}
let ROAD_SAMPLED_LEN = 0;

function makeTerrain(scene) {
  // 地形网格
  const x0 = -50, x1 = 1870, z0 = -155, z1 = 155, sx = 4, sz = 4;
  const nx = Math.ceil((x1 - x0) / sx), nz = Math.ceil((z1 - z0) / sz);
  const pos = [], col = [], uv = [], idx = [];
  const cLand = new THREE.Color(PAL.ground), cWet = new THREE.Color(0x8c7d5d), cBed = new THREE.Color(0x6c6249), cMeadow = new THREE.Color(0x97986c);
  for (let iz = 0; iz <= nz; iz++) {
    for (let ix = 0; ix <= nx; ix++) {
      const x = x0 + ix * sx, z = z0 + iz * sz, y = groundY(x, z);
      pos.push(x, y, z); uv.push(x * 0.06, z * 0.06);
      let c = cLand.clone();
      const m = 0.5 + 0.5 * Math.sin(x * 0.021 + z * 0.043) * Math.cos(x * 0.009 - z * 0.031);
      c.lerp(cMeadow, m * (x > 1320 ? 0.55 : 0.22));
      if (x >= RIVER_XMIN && x <= RIVER_XMAX) {
        const edge = Math.abs(z - riverZ(x)) - riverW(x);
        if (edge < -1.5) c.lerp(cBed, 0.85);
        else if (edge < 6) c.lerp(cWet, 0.55 * (1 - edge / 6));
      }
      col.push(c.r, c.g, c.b);
    }
  }
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const a = iz * (nx + 1) + ix, b = a + 1, d = a + (nx + 1), e = d + 1;
    idx.push(a, d, b, b, d, e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: S.TEX.silk });
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'terrain'; scene.add(mesh);

  // 河面网格（沿中心线横断面，略微伸入两岸下方以免缝隙）
  const wPos = [], wUV = [], wIdx = [];
  const wSeg = 16;
  for (let ix = 0; ix <= 380; ix++) {
    const x = lerp(RIVER_XMIN - 3, RIVER_XMAX, ix / 380), zc = riverZ(x), w = riverW(x) + 4;
    for (let iz = 0; iz <= wSeg; iz++) {
      const t = iz / wSeg, z = zc + (t * 2 - 1) * w;
      wPos.push(x, -0.55, z); wUV.push(x * 0.022, t * 1.6);
    }
  }
  for (let ix = 0; ix < 380; ix++) for (let iz = 0; iz < wSeg; iz++) {
    const a = ix * (wSeg + 1) + iz, b = a + 1, d = a + wSeg + 1, e = d + 1;
    wIdx.push(a, b, d, b, e, d); // 面朝 +Y
  }
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wPos, 3));
  wg.setAttribute('uv', new THREE.Float32BufferAttribute(wUV, 2));
  wg.setIndex(wIdx); wg.computeVertexNormals();
  const water = new THREE.Mesh(wg, S.MAT.water); water.name = 'water'; scene.add(water);
}

// 虹桥：贯木拱梁交织、无桥墩、木板桥面、栏杆与桥头坡道
function buildRainbowBridge(batch) {
  const N = 76;
  // 木板桥面（每块桥板随拱度倾斜）
  for (let i = 0; i < N; i++) {
    const u = -BR_HALF + (i + 0.5) * BR_LEN / N, y = bridgeDeckY(u), sl = bridgeSlope(u);
    const [x, z] = brWorld(u, 0);
    batch.box('wood', x, y - 0.12, z, BR_LEN / N * 0.94, 0.26, BR_W, i % 3 === 0 ? PAL.woodLight : PAL.plank, BR_RY, 0, Math.atan(sl));
  }
  // 大横梁（拱上横木）
  for (let i = 0; i <= 20; i++) {
    const u = -BR_HALF + 2 + i * (BR_LEN - 4) / 20, y = bridgeDeckY(u), sl = bridgeSlope(u);
    const [x, z] = brWorld(u, 0);
    batch.box('wood', x, y - 0.55, z, 0.45, 0.55, BR_W + 0.5, PAL.timber, BR_RY, 0, Math.atan(sl));
  }
  // 三组交错圆木拱梁（两组系统错缝相交，是贯木拱桥的特征）
  const lanes = [-5.1, -4.2, -3.2, -1.6, 1.6, 3.2, 4.2, 5.1];
  for (const v of lanes) {
    for (let sys = 0; sys < 2; sys++) {
      const off = sys === 0 ? -1.5 : 1.5;
      for (let i = 0; i < 18; i++) {
        const u0 = -BR_HALF + 1 + i * (BR_LEN - 2) / 18 + off * 0.25, u1 = u0 + (BR_LEN - 2) / 18 * 1.08 + off * 0.12;
        const a0 = clamp(u0, -BR_HALF, BR_HALF), a1 = clamp(u1, -BR_HALF, BR_HALF);
        const [x0, z0] = brWorld(a0, v), [x1, z1] = brWorld(a1, v);
        const dy = sys * 0.55 - 0.6;
        batch.cyl('wood', x0, bridgeDeckY(a0) + dy, z0, x1, bridgeDeckY(a1) + dy, z1, 0.27, 0.27, sys ? PAL.timber : PAL.timberDark, 7);
      }
    }
  }
  // 两侧栏杆与望柱
  for (const side of [-1, 1]) {
    const v = side * (BR_W / 2 - 0.32);
    let prev = null;
    for (let i = 0; i <= 36; i++) {
      const u = -BR_HALF + i * BR_LEN / 36, y = bridgeDeckY(u), [x, z] = brWorld(u, v);
      batch.box('wood', x, y + 1.05, z, 0.24, 2.1, 0.24, PAL.timberDark, BR_RY);
      if (i % 4 === 0) batch.box('wood', x, y + 2.25, z, 0.32, 0.35, 0.32, PAL.timber, BR_RY);
      if (prev) {
        for (const h of [0.6, 1.25, 2.0]) batch.cyl('wood', prev[0], prev[1] + h, prev[2], x, y + h, z, 0.09, 0.09, PAL.wood, 5);
      }
      prev = [x, y, z];
    }
  }
  // 石砌桥台（收在桥面正下方，不外凸成灰色坡台）
  for (const end of [-1, 1]) {
    const u = end * (BR_HALF - 2.6), [x, z] = brWorld(u, 0);
    batch.box('brick', x, -0.45, z, 5.2, 2.3, BR_W - 0.5, PAL.brick, BR_RY);
  }
}

// 城门城台（砖砌拱券门洞）、木构重檐城楼、城墙、登城马道、城外水关木桥
function buildCityGate(batch) {
  S.stats.buildings++;
  const gx = 272, gz = 24, H = 15.5;
  // 城台带拱券门洞：用 Shape 挖出拱洞后沿 X 挤出
  const halfZ = 23;
  const shape = new THREE.Shape();
  shape.moveTo(-halfZ, 0); shape.lineTo(halfZ, 0); shape.lineTo(halfZ, H); shape.lineTo(-halfZ, H); shape.closePath();
  const hole = new THREE.Path();
  const rw = 6.6, springY = 5.4, archR = rw;
  hole.moveTo(-rw, 0); hole.lineTo(-rw, springY);
  hole.absarc(0, springY, archR, Math.PI, 0, true);
  hole.lineTo(rw, 0); hole.closePath();
  shape.holes.push(hole);
  const eg = new THREE.ExtrudeGeometry(shape, { depth: 24, bevelEnabled: false, curveSegments: 18, steps: 1 });
  // shape(x,y) -> world(z, y)；extrude z -> world x
  const m = new THREE.Matrix4().set(
    0, 0, 1, gx - 12,
    0, 1, 0, 0,
    1, 0, 0, gz,
    0, 0, 0, 1
  );
  batch.add(eg, m, PAL.brick, 'brick', 0.16);
  // 城台顶部石条压面与雉堞女墙
  batch.box('brick', gx, H + 0.2, gz, 25.5, 0.4, halfZ * 2 + 0.5, PAL.stone, 0);
  for (const side of [-1, 1]) {
    batch.box('brick', gx + side * 11.6, H + 0.9, gz, 0.8, 1.4, halfZ * 2, PAL.brick, 0);
    for (let z = gz - halfZ + 1.5; z < gz + halfZ - 1; z += 3.4) batch.box('brick', gx + side * 11.6, H + 1.9, z, 0.85, 0.9, 1.8, PAL.brick, 0);
  }
  // 城门扇（向洞内开启的两扇厚木门，带门钉）
  for (const s of [-1, 1]) {
    batch.box('wood', gx - 5, 4.8, gz + s * 5.2, 0.35, 9.6, 5.4, PAL.timberDark, s * 1.35);
  }
  // 拱券以砖发券，不加横穿门洞的木梁

  // 城墙段（南北向延伸，带收分与垛口）
  const wallSegs = [[-112, 1], [47, 114]];
  for (const [za, zb] of wallSegs) {
    const len = zb - za, zc = (za + zb) / 2;
    // 梯形截面城墙（下宽 22、上宽 15、高 14.5）
    const pos = [
      // 西立面
      -11, 0, -len / 2, -7.5, 14.5, -len / 2, -7.5, 14.5, len / 2, -11, 0, len / 2,
      // 东立面
      11, 0, -len / 2, 11, 0, len / 2, 7.5, 14.5, len / 2, 7.5, 14.5, -len / 2,
      // 顶面
      -7.5, 14.5, -len / 2, 7.5, 14.5, -len / 2, 7.5, 14.5, len / 2, -7.5, 14.5, len / 2
    ];
    const idx = [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 8, 10, 9, 8, 11, 10];
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    wg.setIndex(idx); wg.computeVertexNormals();
    const wm = new THREE.Matrix4().makeTranslation(gx, 0.2, zc);
    batch.add(wg, wm, PAL.brick, 'brick', 0.16);
    batch.box('brick', gx, 14.9, zc, 15.6, 0.45, len, PAL.stone, 0);
    for (const side of [-1, 1]) {
      batch.box('brick', gx + side * 7.2, 15.6, zc, 0.65, 1.2, len, PAL.brick, 0);
      for (let z = za + 1.5; z < zb - 1; z += 3.6) batch.box('brick', gx + side * 7.2, 16.5, z, 0.7, 1.0, 1.9, PAL.brick, 0);
    }
    addObBox(gx, zc, 11, len / 2, 0, 'wall');
  }
  // 城台两翼碰撞（门洞处不阻挡）
  addObBox(gx, gz - 15, 12, 8, 0, 'gate');
  addObBox(gx, gz + 15, 12, 8, 0, 'gate');

  // 城楼：两层重檐歇山顶、平座栏杆、斗拱、格子窗
  buildTowerOnTop(batch, gx, gz, H + 0.4);

  // 登城马道（城台内侧斜坡砖道 + 木栏杆）
  const rx = gx - 18.5, z0 = gz + 23, z1 = gz + 62, L = z1 - z0;
  for (let i = 0; i < 28; i++) {
    const t = (i + 0.5) / 28, z = lerp(z0, z1, t), h = H * (1 - t);
    batch.box('brick', rx, h / 2, z, 7.2, Math.max(0.3, h), L / 28 + 0.08, PAL.brick, 0);
    for (const s of [-1, 1]) {
      if (i % 3 === 0) batch.box('wood', rx + s * 3.4, h + 1.0, z, 0.2, 2.0, 0.2, PAL.timberDark, 0);
    }
  }
  for (const s of [-1, 1]) batch.cyl('wood', rx + s * 3.4, H + 1.9, z0, rx + s * 3.4, 1.9, z1, 0.1, 0.1, PAL.wood, 5);

  // 城外南侧水关小渠与木栏板桥（呼应原画城门外木桥）
  const pondX = gx + 30, pondZ = 86;
  batch.box('matte', pondX, 0.35, pondZ, 20, 0.3, 24, 0x6f674e, 0);
  batch.box('matte', pondX, 0.52, pondZ, 17, 0.12, 21, 0x857c5e, 0);
  const bx = pondX, bz = pondZ;
  for (let i = 0; i < 22; i++) batch.box('wood', bx - 10 + i * 0.95, 1.7, bz, 0.88, 0.22, 5.2, PAL.plank, 0);
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 8; i++) batch.box('wood', bx - 10 + i * 2.5, 2.5, bz + side * 2.4, 0.22, 1.7, 0.22, PAL.timber, 0);
    batch.box('wood', bx, 3.2, bz + side * 2.4, 21, 0.16, 0.16, PAL.wood, 0);
    batch.cyl('wood', bx - 10, 1.2, bz + side * 1.8, bx + 10, 1.2, bz + side * 1.8, 0.22, 0.22, PAL.timber, 6);
  }

  S.labels.push({ id: 'gate', text: '城门楼', x: gx, y: H + 27, z: gz, major: false });
}

function buildTowerOnTop(batch, cx, cz, y0) {
  // 一层平座栏杆
  batch.box('wood', cx, y0 + 0.3, cz, 19, 0.6, 31, PAL.timber, 0);
  addBalustradeRect(batch, cx, y0 + 0.6, cz, 18.4, 30.4, 1.6);
  // 一层柱网与格扇墙（城楼面宽沿城墙 Z 向展开）
  const wX = 13.5, wZ = 23, storyH = 6.4;
  for (let ix = -2; ix <= 2; ix++) for (const sz of [-1, 1]) {
    const x = cx + ix * (wX / 4), z = cz + sz * wZ / 2;
    batch.cyl('wood', x, y0 + 0.6, z, x, y0 + 0.6 + storyH, z, 0.34, 0.3, PAL.redDark, 8);
    addBracketSet(batch, x, y0 + storyH + 0.5, z);
  }
  for (let iz = -3; iz <= 3; iz++) for (const sx of [-1, 1]) {
    const z = cz + iz * (wZ / 6), x = cx + sx * wX / 2;
    if (Math.abs(iz) === 3) batch.cyl('wood', x, y0 + 0.6, z, x, y0 + 0.6 + storyH, z, 0.32, 0.3, PAL.redDark, 8);
  }
  // 格扇门窗（2 侧长边 + 2 端面）
  for (const sx of [-1, 1]) addLatticeWall(batch, cx + sx * (wX / 2 - 0.1), y0 + 0.6, cz, wZ - 1.2, storyH - 0.8, Math.PI / 2);
  for (const sz of [-1, 1]) addLatticeWall(batch, cx, y0 + 0.6, cz + sz * (wZ / 2 - 0.1), wX - 1.2, storyH - 0.8, 0);
  // 下檐（腰檐）
  addCurvedRoof(batch, cx, y0 + storyH + 0.9, cz, wX, wZ, 2.6, 2.4, true, false);
  // 二层平座与柱网
  const y1 = y0 + storyH + 2.3;
  batch.box('wood', cx, y1, cz, wX + 3.2, 0.45, wZ + 3.2, PAL.timber, 0);
  addBalustradeRect(batch, cx, y1 + 0.2, cz, wX + 2.8, wZ + 2.8, 1.35);
  const uH = 5.4, uW = wX - 2, uZ = wZ - 4;
  for (let ix = -1; ix <= 1; ix++) for (const sz of [-1, 1]) {
    const x = cx + ix * (uW / 2), z = cz + sz * uZ / 2;
    batch.cyl('wood', x, y1 + 0.2, z, x, y1 + uH, z, 0.28, 0.25, PAL.redDark, 8);
    addBracketSet(batch, x, y1 + uH, z);
  }
  for (const sx of [-1, 1]) addLatticeWall(batch, cx + sx * uW / 2, y1 + 0.2, cz, uZ - 0.4, uH - 0.6, Math.PI / 2);
  for (const sz of [-1, 1]) addLatticeWall(batch, cx, y1 + 0.2, cz + sz * uZ / 2, uW - 0.4, uH - 0.6, 0);
  addCurvedRoof(batch, cx, y1 + uH + 0.5, cz, uW, uZ, 6.8, 3.0, true, true);
}

function addBracketSet(batch, x, y, z) {
  batch.box('wood', x, y, z, 1.1, 0.35, 1.1, PAL.woodLight, 0);
  batch.box('wood', x, y + 0.35, z, 1.9, 0.28, 0.55, PAL.wood, 0);
  batch.box('wood', x, y + 0.35, z, 0.55, 0.28, 1.9, PAL.wood, 0);
}

function addBalustradeRect(batch, cx, y, cz, sx, sz, h, yaw = 0) {
  // 在局部坐标添加再变换：简化为四边栏杆（支持 yaw）
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  const P = (lx, lz) => [cx + lx * cos + lz * sin, cz - lx * sin + lz * cos];
  for (const side of [-1, 1]) {
    const [x0, z0] = P(-sx / 2, side * sz / 2), [x1, z1] = P(sx / 2, side * sz / 2);
    batch.cyl('wood', x0, y + h, z0, x1, y + h, z1, 0.08, 0.08, PAL.woodLight, 5);
    batch.cyl('wood', x0, y + h * 0.5, z0, x1, y + h * 0.5, z1, 0.06, 0.06, PAL.wood, 5);
    const nx = Math.max(2, Math.round(sx / 2.2));
    for (let i = 0; i <= nx; i++) {
      const [px, pz] = P(-sx / 2 + sx * i / nx, side * sz / 2);
      batch.box('wood', px, y + h / 2, pz, 0.14, h, 0.14, PAL.timberDark, yaw);
    }
  }
  for (const side of [-1, 1]) {
    const [x0, z0] = P(side * sx / 2, -sz / 2), [x1, z1] = P(side * sx / 2, sz / 2);
    batch.cyl('wood', x0, y + h, z0, x1, y + h, z1, 0.08, 0.08, PAL.woodLight, 5);
    const nz = Math.max(2, Math.round(sz / 2.2));
    for (let i = 0; i <= nz; i++) {
      const [px, pz] = P(side * sx / 2, -sz / 2 + sz * i / nz);
      batch.box('wood', px, y + h / 2, pz, 0.14, h, 0.14, PAL.timberDark, yaw);
    }
  }
}

// 格子门窗：背板暖纸色 + 竖横棂条 + 边框（局部沿 X 展开，法线沿 Z）
function addLatticeWall(batch, cx, y0, cz, width, height, ry = 0) {
  const cos = Math.cos(ry), sin = Math.sin(ry);
  const P = (lx, lz) => [cx + lx * cos + lz * sin, cz - lx * sin + lz * cos];
  const [bx, bz] = P(0, 0);
  batch.box('matte', bx, y0 + height / 2, bz, width, height, 0.18, PAL.paper, ry);
  const [fx, fz] = P(0, 0.12);
  batch.box('wood', fx, y0 + 0.15, fz, width, 0.3, 0.12, PAL.timberDark, ry);
  batch.box('wood', fx, y0 + height - 0.15, fz, width, 0.3, 0.12, PAL.timberDark, ry);
  const panels = Math.max(2, Math.round(width / 2.4));
  for (let p = 0; p <= panels; p++) {
    const lx = -width / 2 + width * p / panels, [x, z] = P(lx, 0.12);
    batch.box('wood', x, y0 + height / 2, z, 0.16, height, 0.12, PAL.timberDark, ry);
  }
  for (let p = 0; p < panels; p++) {
    const lx0 = -width / 2 + width * p / panels, lx1 = lx0 + width / panels;
    for (let k = 1; k < 5; k++) {
      const [x, z] = P(lerp(lx0, lx1, k / 5), 0.12);
      batch.box('wood', x, y0 + height * 0.62, z, 0.055, height * 0.7, 0.06, PAL.timber, ry);
    }
    for (let k = 1; k < 5; k++) {
      const [x, z] = P((lx0 + lx1) / 2, 0.12);
      batch.box('wood', x, y0 + height * (0.32 + k * 0.13), z, lx1 - lx0, 0.055, 0.06, PAL.timber, ry);
    }
  }
}

// 曲面举折屋顶：屋面下凹曲线、四角起翘、屋脊吻兽、瓦垄肋条与檐口椽头
// 屋脊沿局部 X（长度沿 ridgeLen），前后坡朝 ±Z；hip=true 时四坡（庑殿/歇山感）
function addCurvedRoof(batch, cx, y0, cz, w, d, h, overhang = 2.0, hip = true, ribs = true, ry = 0, thatch = false) {
  const halfW = w / 2 + overhang, halfD = d / 2 + overhang;
  const ridgeHalf = hip ? Math.max(0.6, halfW - halfD * 0.92) : halfW * 0.98;
  const cos = Math.cos(ry), sin = Math.sin(ry);
  const P = (lx, lz) => [cx + lx * cos + lz * sin, cz - lx * sin + lz * cos];
  const profile = (t) => h * Math.pow(1 - t, 1.28); // 举折：上陡下缓
  const liftAt = (lx, t) => 0.65 * Math.pow(Math.abs(lx) / halfW, 5) * Math.pow(t, 2.2); // 角部起翘

  const bucket = thatch ? 'thatch' : 'roof';
  const col = thatch ? PAL.thatch : PAL.tile;
  // 生成前后两坡（庑殿再加左右两坡）的曲面网格
  const faces = [{ side: 1, back: false }, { side: -1, back: false }];
  if (hip) faces.push({ hipEnd: 1 }, { hipEnd: -1 });

  function makePatch(fn, nu, nv) {
    const pos = [], idx = [], uvs = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const [lx, ly, lz, tu, tv] = fn(i / nu, j / nv);
      const [wx, wz] = P(lx, lz);
      pos.push(wx, y0 + ly, wz); uvs.push(tu, tv);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, e = c + 1;
      idx.push(a, c, b, b, c, e);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx); g.computeVertexNormals();
    // 检查法线朝上
    if (g.attributes.normal.getY(0) < 0) {
      const arr = g.index.array;
      for (let k = 0; k < arr.length; k += 3) { const t = arr[k + 1]; arr[k + 1] = arr[k + 2]; arr[k + 2] = t; }
      g.computeVertexNormals();
    }
    batch.add(g, null, col, bucket, thatch ? 0.32 : 0.28, true);
  }
  for (const f of faces) {
    if (f.side) {
      const s = f.side;
      makePatch((u, t) => {
        const xr = lerp(-ridgeHalf, ridgeHalf, u);
        const xe = lerp(-halfW, halfW, u);
        const lx = lerp(xr, xe, t), lz = s * halfD * t;
        return [lx, profile(t) + liftAt(lx, t), lz, lx * 0.16, t * halfD * 0.25];
      }, 16, 8);
    } else {
      const s = f.hipEnd;
      makePatch((u, t) => {
        // u 沿山面横向，t 从屋脊端向檐口
        const ze = lerp(-halfD, halfD, u), zt = ze * 0.12;
        const lx = s * lerp(ridgeHalf, halfW, t), lz = lerp(zt, ze, t);
        return [lx, profile(t) + liftAt(lx, t) * 0.8, lz, ze * 0.16, t * halfW * 0.25];
      }, 12, 8);
    }
  }
  // 正脊（两端起翘 + 鸱吻）
  const [r0x, r0z] = P(-ridgeHalf - 0.4, 0), [r1x, r1z] = P(ridgeHalf + 0.4, 0);
  batch.cyl('matte', r0x, y0 + h + 0.25, r0z, r1x, y0 + h + 0.25, r1z, 0.32, 0.32, thatch ? PAL.thatchDark : PAL.ridge, 6);
  for (const s of [-1, 1]) {
    const [ox, oz] = P(s * (ridgeHalf + 0.25), 0);
    batch.box('matte', ox, y0 + h + 0.65, oz, 0.45, 1.2, 0.5, thatch ? PAL.thatchDark : PAL.ridge, ry, 0, s * -0.28);
  }
  // 四条垂脊与屋面瓦垄细肋
  for (const s of [-1, 1]) {
    for (const tEnd of [-1, 1]) {
      const [x0, z0] = P(s * ridgeHalf, 0), [x1, z1] = P(s * halfW, tEnd * halfD);
      if (hip || s === -1) {
        // 山面垂脊沿斜脊
      }
      const pts = [];
      for (let k = 0; k <= 6; k++) {
        const t = k / 6, lx = lerp(s * ridgeHalf, s * halfW, t), lz = lerp(tEnd * ridgeHalf * 0.05, tEnd * halfD, t);
        const [wx, wz] = P(lx, lz);
        pts.push([wx, y0 + profile(t) + liftAt(lx, t) + 0.12, wz]);
      }
      for (let k = 0; k < pts.length - 1; k++) batch.cyl('matte', ...pts[k], ...pts[k + 1], thatch ? 0.2 : 0.18, thatch ? 0.2 : 0.18, thatch ? PAL.thatchDark : PAL.ridge, 5);
    }
    // 前后坡瓦垄（靠近观者的重要建筑加密）
    if (ribs && !thatch) {
      const nRibs = Math.floor((w + overhang * 2) / 0.95);
      for (let r = 0; r <= nRibs; r++) {
        const u = r / Math.max(1, nRibs);
        const lx = lerp(-halfW * 0.97, halfW * 0.97, u);
        const lim = Math.abs(lx) <= ridgeHalf ? 1 : (halfW - Math.abs(lx)) / Math.max(0.1, halfW - ridgeHalf);
        const tMax = clamp(lim, 0.12, 1);
        let prev = null;
        for (let k = 0; k <= 4; k++) {
          const t = (k / 4) * tMax, lz = s * halfD * t;
          const [wx, wz] = P(lx, lz);
          const pt = [wx, y0 + profile(t) + liftAt(lx, t) + 0.06, wz];
          if (prev) batch.cyl('roof', prev[0], prev[1], prev[2], pt[0], pt[1], pt[2], 0.075, 0.075, PAL.tileLight, 4);
          prev = pt;
        }
      }
    }
  }
  // 檐口封檐板与椽头
  for (const side of [-1, 1]) {
    const [x0, z0] = P(-halfW * 0.92, side * halfD), [x1, z1] = P(halfW * 0.92, side * halfD);
    batch.cyl('wood', x0, y0 + liftAt(halfW * 0.9, 1) - 0.12, z0, x1, y0 + liftAt(halfW * 0.9, 1) - 0.12, z1, 0.14, 0.14, PAL.timberDark, 4);
  }
}

// 小溪与木平桥（乡野两段）
function buildCountryStream(batch) {
  // 溪流自北侧远坡汇入汴河，位置在 X≈1442，Z 从 -95 到河北岸
  const cx = 1442;
  const pts = [];
  for (let z = -100; z <= 38; z += 2) {
    const x = cx + Math.sin(z * 0.06) * 4;
    if (z > riverZ(x) - riverW(x) + 2) break;
    pts.push([x, z]);
  }
  const pos = [], idx = [];
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i], w = 4.5;
    pos.push(x - w, Math.max(-0.4, groundY(x - w, z) + 0.05), z, x + w, Math.max(-0.4, groundY(x + w, z) + 0.05), z);
  }
  for (let i = 0; i < pts.length - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x7f765b }));
  S.scene.add(mesh);
  // 乡路跨溪小木桥（单车道木板桥带矮栏）
  const bx = cx + Math.sin(12 * 0.06) * 4, bz = 12, by = groundY(bx, bz) + 0.6;
  for (let i = 0; i < 20; i++) batch.box('wood', bx - 7 + i * 0.74, by, bz, 0.68, 0.22, 6.2, PAL.plank, 0);
  for (const s of [-1, 1]) {
    batch.cyl('wood', bx - 7.5, by - 0.2, bz + s * 2.2, bx + 7.5, by - 0.2, bz + s * 2.2, 0.22, 0.22, PAL.timber, 6);
    for (let i = 0; i <= 6; i++) batch.box('wood', bx - 7 + i * 2.33, by + 0.8, bz + s * 2.9, 0.18, 1.6, 0.18, PAL.timber, 0);
    batch.cyl('wood', bx - 7.2, by + 1.55, bz + s * 2.9, bx + 7.2, by + 1.55, bz + s * 2.9, 0.08, 0.08, PAL.wood, 5);
  }
  S.streamBridge = { x: bx, z: bz, hw: 7.5, hd: 3.0, y: by + 0.12 };
}

// 港口栈桥码头（远岸粮铺仓库前的木栈桥、系缆桩、粮袋堆）
function buildDocks(batch) {
  S.dockPosts = [];
  for (let x = 1055; x <= 1285; x += 23) {
    const zBank = riverZ(x) - riverW(x), zJetty = zBank + 9;
    for (let i = 0; i < 12; i++) {
      batch.box('wood', x, 1.45, zBank - 2 + i * 1.05, 5.6, 0.2, 0.98, i % 2 ? PAL.plank : PAL.wood, 0);
    }
    for (const ox of [-2.5, 2.5]) for (let k = 0; k < 4; k++) {
      const z = zBank - 1 + k * 3.4;
      batch.cyl('wood', x + ox, -2.2, z, x + ox, 1.9, z, 0.2, 0.18, PAL.timberDark, 6);
    }
    for (const ox of [-2.4, 2.4]) {
      batch.cyl('wood', x + ox, 1.5, zJetty, x + ox, 2.8, zJetty, 0.22, 0.2, PAL.timber, 6);
      S.dockPosts.push([x + ox, 2.4, zJetty]);
    }
    // 码头堆粮袋与席囤
    for (let k = 0; k < 5; k++) {
      batch.add(new THREE.SphereGeometry(0.62, 6, 4), matCompose(x - 1.5 + (k % 3) * 1.4, 2.0 + Math.floor(k / 3) * 0.85, zBank - 4.5, 0, rr(0, 3), 0, 1.1, 0.65, 0.8), 0xb7a074, 'matte', 0.3);
    }
  }
}
