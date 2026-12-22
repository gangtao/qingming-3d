// ───────── 世界坐标与地形 ─────────
// 一切位置都从原画分图上量：u,v 是全卷缩略图（6000×281）里的像素，画中横向 1 像素 = 0.08 米，
// 纵向因为是俯视斜投影，1 像素 = 0.2 米纵深。卷首在右（+x），画外近处为 +z。
const KX = .08, KZ = .2, X = u => (u - 3000) * KX, Z = v => (v - 140) * KZ, P = (u, v) => [X(u), Z(v)];
const U = x => x / KX + 3000, V = z => z / KZ + 140;
const WATER = -1.6;                                   // 水面标高（街面为 0）
const BX = 241, BZ0 = -44, BZ1 = 38;                   // 画幅边界，越过后隐入绢地
const GX0 = -256, GZ0 = -56, GRES = .25, GNX = 2048, GNZ = 424;   // 占用栅格

const RIVER_N = [[4600, 560], [4590, 420], [4562, 300], [4525, 262], [4425, 180], [4256, 163], [4223, 135], [4189, 112], [4095, 94], [3938, 84], [3848, 80], [3608, 74], [3500, 72], [3459, 62], [3401, 42], [3278, 30], [3188, 42], [3134, 54], [3040, 56], [2914, 47], [2858, 38], [2790, 31], [2655, 35], [2590, 34], [2562, 22], [2576, 4], [2566, -40], [2555, -300]].map(p => P(...p));
const RIVER_S = [[4310, 560], [4315, 430], [4300, 330], [4250, 292], [4100, 272], [3900, 264], [3720, 262], [3620, 258], [3540, 245], [3428, 231], [3345, 222], [3244, 202], [3075, 180], [2948, 166], [2835, 160], [2732, 174], [2595, 158], [2471, 141], [2348, 133], [2302, 108], [2305, 74], [2319, 40], [2366, 13], [2378, -30], [2372, -300]].map(p => P(...p));
const CREEK = [[6100, 226, 7], [5900, 216, 7], [5760, 205, 7.5], [5600, 205, 7], [5450, 218, 5.5], [5300, 226, 5], [5160, 246, 5], [5060, 272, 5], [5010, 320, 5.5], [4990, 560, 6]].map(p => [...P(p[0], p[1]), p[2]]);
const BROOK = [[5700, 205, 4], [5684, 182, 2.6], [5672, 160, 2.3], [5640, 138, 2.2], [5622, 108, 2], [5596, 60, 2], [5585, -10, 2], [5570, -300, 2]].map(p => [...P(p[0], p[1]), p[2]]);
const MOAT = [[1388, -300, 5.4], [1386, 0, 5.4], [1380, 100, 5.4], [1374, 205, 5.4], [1368, 300, 5.4], [1360, 560, 5.4]].map(p => [...P(p[0], p[1]), p[2]]);

// 虹桥：近端脚 (2948,166)，远端脚 (3134,54)
const BRIDGE = (() => { const a = P(2948, 166), b = P(3134, 54), L0 = hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L0, dz = (b[1] - a[1]) / L0;
  return { cx: (a[0] + b[0]) / 2, cz: (a[1] + b[1]) / 2, dx, dz, px: -dz, pz: dx, H: L0 / 2 + 3.2, W: 9.4, rise: 5.3, yaw: atan2(dx, dz) }; })();
const bridgeProfile = t => { t = min(1, abs(t)); const c = cos(PI * t / 2); return .5 * c * c + .5 * (1 - t * t); };
const bridgeLocal = (x, z) => { const X0 = x - BRIDGE.cx, Z0 = z - BRIDGE.cz; return [X0 * BRIDGE.dx + Z0 * BRIDGE.dz, X0 * BRIDGE.px + Z0 * BRIDGE.pz]; };
const bridgeWorld = (s, t) => [BRIDGE.cx + BRIDGE.dx * s + BRIDGE.px * t, BRIDGE.cz + BRIDGE.dz * s + BRIDGE.pz * t];
// 护城河平桥、郊野小木桥
const FLAT = { x0: X(1306), x1: X(1444), z0: Z(177), z1: Z(238), y: .32 };
const LITTLE = { a: P(5712, 157), b: P(5628, 158), w: 6.8, y: .13 };

const inPoly = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };

class Grid {     // 栅格 + 欧氏距离变换
  constructor() { this.a = new Uint8Array(GNX * GNZ); }
  poly(p, v = 1) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of p) { x0 = min(x0, q[0]); x1 = max(x1, q[0]); z0 = min(z0, q[1]); z1 = max(z1, q[1]); }
    const j0 = max(0, floor((z0 - GZ0) / GRES)), j1 = min(GNZ - 1, ceil((z1 - GZ0) / GRES));
    for (let j = j0; j <= j1; j++) { const z = GZ0 + (j + .5) * GRES, xs = []; for (let i = 0, k = p.length - 1; i < p.length; k = i++) if ((p[i][1] > z) !== (p[k][1] > z)) xs.push((p[k][0] - p[i][0]) * (z - p[i][1]) / (p[k][1] - p[i][1]) + p[i][0]);
      xs.sort((a, b) => a - b); for (let q = 0; q + 1 < xs.length; q += 2) { const a = max(0, ceil((xs[q] - GX0) / GRES - .5)), b = min(GNX - 1, floor((xs[q + 1] - GX0) / GRES - .5)); for (let i = a; i <= b; i++) this.a[j * GNX + i] = v; } } }
  disc(x, z, r, v = 1) { const i0 = max(0, floor((x - r - GX0) / GRES)), i1 = min(GNX - 1, ceil((x + r - GX0) / GRES)), j0 = max(0, floor((z - r - GZ0) / GRES)), j1 = min(GNZ - 1, ceil((z + r - GZ0) / GRES));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const a = GX0 + (i + .5) * GRES - x, b = GZ0 + (j + .5) * GRES - z; if (a * a + b * b <= r * r) this.a[j * GNX + i] = v; } }
  rect(x, z, w, d, rot, v = 1) { const c = cos(rot), s = sin(rot), q = (a, b) => [x + a * c + b * s, z - a * s + b * c]; this.poly([q(-w / 2, -d / 2), q(w / 2, -d / 2), q(w / 2, d / 2), q(-w / 2, d / 2)], v); }
  seg(a, b, w, v = 1) { const L = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * w / 2, nz = (b[0] - a[0]) / L * w / 2; this.poly([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], v); }
  dist(target) {   // 每格到最近的 target 值格的距离（米）
    const INF = 1e12, f = new Float32Array(GNX * GNZ), N = max(GNX, GNZ), v = new Int32Array(N), z = new Float64Array(N + 1), g = new Float64Array(N);
    const pass = (off, st, n) => { let k = 0; for (let q = 0; q < n; q++) g[q] = f[off + q * st]; v[0] = 0; z[0] = -INF; z[1] = INF;
      for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (g[q] + q * q - g[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
      k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const d = q - v[k]; f[off + q * st] = min(1e11, d * d + g[v[k]]); } };
    for (let i = 0; i < f.length; i++) f[i] = this.a[i] === target ? 0 : 1e11;
    for (let i = 0; i < GNX; i++) pass(i, GNX, GNZ); for (let j = 0; j < GNZ; j++) pass(j * GNX, 1, GNX);
    for (let i = 0; i < f.length; i++) f[i] = sqrt(f[i]) * GRES; return f; }
}
const sampleGrid = (f, x, z) => { const a = clamp((x - GX0) / GRES - .5, 0, GNX - 1.001), b = clamp((z - GZ0) / GRES - .5, 0, GNZ - 1.001), i = floor(a), j = floor(b), s = a - i, t = b - j, k = j * GNX + i;
  return (f[k] * (1 - s) + f[k + 1] * s) * (1 - t) + (f[k + GNX] * (1 - s) + f[k + GNX + 1] * s) * t; };

const bankN = new Curve(RIVER_N, .5), bankS = new Curve(RIVER_S, .5);
const curvePts = c => { const o = []; for (let i = 0; i <= c.n; i += 2) o.push([c.X[i], c.Z[i]]); return o; };
const stripPoly = pts => { const c = new Curve(pts, 1), l = [], r = []; for (let i = 0; i <= c.n; i++) { const s = i * c.step, d = c.dir(s); let best = 0, bd = 1e9; // 宽度沿程插值
      for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1], L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = clamp(((c.X[i] - a[0]) * (b[0] - a[0]) + (c.Z[i] - a[1]) * (b[1] - a[1])) / L2, 0, 1), e = hypot(a[0] + (b[0] - a[0]) * t - c.X[i], a[1] + (b[1] - a[1]) * t - c.Z[i]); if (e < bd) { bd = e; best = lerp(a[2], b[2], t); } }
      const w = best * (.93 + .14 * noise2(i * .13, 3)); l.push([c.X[i] - d[1] * w, c.Z[i] + d[0] * w]); r.push([c.X[i] + d[1] * w, c.Z[i] - d[0] * w]); } return { poly: l.concat(r.slice().reverse()), l, r, c }; };
const creekS = stripPoly(CREEK), brookS = stripPoly(BROOK), moatS = stripPoly(MOAT);
const riverPoly = curvePts(bankN).concat(curvePts(bankS).reverse());

const waterGrid = new Grid(); waterGrid.poly(riverPoly); waterGrid.poly(creekS.poly); waterGrid.poly(brookS.poly); waterGrid.poly(moatS.poly);
const dOut = waterGrid.dist(1), dIn = waterGrid.dist(0), waterD = new Float32Array(dOut.length); for (let i = 0; i < dOut.length; i++) waterD[i] = dOut[i] - dIn[i];
const waterDist = (x, z) => sampleGrid(waterD, x, z);      // 正：离水多远；负：在水里多深

function groundH(x, z) {
  const u = U(x), v = V(z), d = waterDist(x, z);
  // 郊野起伏；村口往西渐平成街面
  const c = sstep(4640, 5000, u); let h = 0;
  if (c > 0) { h = (fbm(x * .035 + 3, z * .05) - .42) * 3.2 * c * sstep(0, 9, d); h += (noise2(x * .23, z * .3) - .5) * .35 * c * sstep(0, 3, d);
    const road = roadDist ? roadDist(x, z) : 9; h = lerp(h, clamp(h, 0, .5) * .6, 1 - sstep(1.5, 7, road)); }
  // 画外近处的土坡
  if (u > 4560) h += sstep(262, 300, v) * 1.0 * sstep(0, 5, d);
  // 城墙两侧的土岗
  h += .04 * noise2(x * .5, z * .5);
  const bank = u > 4600 ? 1.9 : 1.15;                         // 郊野岸缓，城里岸陡
  if (d < bank) { const t = sstep(-2.2, bank, d); h = lerp(-3.1, h, t); }
  return h;
}
let roadDist = null;
const onBridge = (x, z, m = 0) => { const [s, t] = bridgeLocal(x, z); return abs(s) < BRIDGE.H && abs(t) < BRIDGE.W / 2 + m; };
function little(x, z) { const { a, b, w } = LITTLE, L = hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, s = (x - a[0]) * dx + (z - a[1]) * dz, t = -(x - a[0]) * dz + (z - a[1]) * dx; return [s / L, t, L, dx, dz]; }
// 人能踩到的高度：地面、虹桥桥面、平桥、小木桥
function walkH(x, z) {
  if (onBridge(x, z)) { const [s] = bridgeLocal(x, z), y = BRIDGE.rise * bridgeProfile(s / BRIDGE.H) + .1; return max(y, abs(s) > BRIDGE.H - 1 ? groundH(x, z) : -9); }
  const e = .9; if (x > FLAT.x0 - e && x < FLAT.x1 + e && z > FLAT.z0 && z < FLAT.z1) { const k = min(sstep(FLAT.x0 - e, FLAT.x0 + .4, x), 1 - sstep(FLAT.x1 - .4, FLAT.x1 + e, x)); return lerp(max(0, groundH(x, z)), FLAT.y, k); }
  const [q, t, L] = little(x, z); if (q > -.12 && q < 1.12 && abs(t) < LITTLE.w / 2) { const k = min(sstep(-.12, .02, q), 1 - sstep(.98, 1.12, q)); return lerp(groundH(x, z), LITTLE.y + .5 * sin(clamp(q, 0, 1) * PI), k); }
  return groundH(x, z);
}

// 大路与支路（画中量得）
const ROAD = {
  main: [[6090, 122], [5870, 126], [5770, 146], [5745, 152], [5712, 157], [5628, 158], [5598, 156], [5580, 156], [5535, 151], [5480, 154], [5420, 163], [5300, 166], [5200, 172], [5090, 178], [4990, 176], [4930, 162], [4850, 141], [4720, 130], [4598, 134], [4520, 120], [4430, 108], [4369, 88], [4318, 64], [4245, 42], [4110, 28], [3983, 24], [3870, 26], [3790, 34], [3745, 24], [3705, 2], [3620, -12], [3500, -16], [3400, -16], [3300, -13], [3224, -9], [3176, 10], [3150, 40], [3134, 54], [3041, 110], [2948, 166], [2924, 182], [2890, 202], [2840, 212], [2770, 212], [2700, 206], [2600, 194], [2500, 184], [2420, 186], [2340, 203], [2260, 208], [2190, 200], [2119, 180], [2050, 172], [1960, 170], [1860, 160], [1760, 152], [1665, 160], [1598, 182], [1520, 202], [1444, 207], [1306, 207], [1210, 201], [1080, 197], [960, 190], [850, 187], [738, 186], [640, 181], [560, 178], [470, 178], [380, 178], [290, 175], [206, 173], [100, 172], [-90, 172]],
  n8: [[3170, 28], [3160, 4], [3140, -30], [3130, -78]],
  n11: [[2119, 180], [2126, 140], [2130, 112], [2130, 79], [2148, 49], [2205, 18], [2236, -20], [2240, -78]],
  s11: [[2119, 180], [2080, 205], [2062, 235], [2050, 270], [2045, 312], [2045, 345]],
  s9: [[2820, 214], [2800, 245], [2790, 280], [2788, 345]],
  nc: [[560, 178], [548, 125], [541, 90], [540, 50], [526, 10], [518, -78]],
  sc: [[540, 180], [478, 210], [462, 240], [460, 280], [460, 345]],
  n4: [[4760, 128], [4806, 104], [4838, 78], [4842, 30], [4846, -78]],
  low: [[4690, 345], [4688, 290], [4708, 252], [4760, 236], [4840, 236], [4900, 250], [4925, 290], [4930, 345]],
  river10: [[2345, 200], [2352, 172], [2322, 140], [2282, 112], [2268, 84], [2240, 66], [2180, 38]],
};
const mainC = new Curve(ROAD.main.map(p => P(...p)), .5);
{ const N = 1024, mem = {}; roadDist = (x, z) => { const k = (round(x) + 400) * 1000 + round(z) + 200; return mem[k] ?? (mem[k] = mainC.near(x, z)[1]); }; }
