/* ============================================================
 * 03-world  世界坐标与地形
 * 原画横向 1 个缩略像素 = 0.095 米，纵深 1 个缩略像素 = 0.19 米
 * （即以三十度俯角看下去，正好回到原画的构图）。
 * X 向右为卷首，Z 向前（朝观者）为画幅下缘；桥心在原点附近。
 * 分图第 k 张上的像素 (px, py) 换到缩略像素：u = TU + TK·px，v = TK·py，
 *   k = 2~15 时 TU = 5212 - 375(k-2)、TK = 0.2248；第 1 张 TU = 5588、第 16 张 TU = 0，TK = 0.2062。
 * 再换到世界：x = (u - 3000)·0.095，z = (v - 140)·0.19。
 * ============================================================ */
const X_ = u => (u - 3000) * 0.095;
const WORLD = { x0: -310, x1: 310, z0: -72, z1: 60, river: -1.9, moat: -1.7, brook: -0.75, scrollL: X_(126), scrollR: X_(5874) };

/* ---- 汴河：自下游（卷首一侧、画幅下缘）到上游的横断面 [对岸x,z, 近岸x,z] ---- */
const RIVER_CS = [
  [170, 80, 129, 80],
  [165, 58, 121.5, 57],
  [158.5, 43.5, 111.5, 47.5],
  [151, 32.5, 100, 40.5],
  [145.9, 24.7, 89, 37],
  [139.6, 12.6, 79, 34.6],
  [134, 8, 71, 33],
  [126, 3, 63.5, 31],
  [116.2, -0.4, 57, 29],
  [111.5, -5, 52.5, 27],
  [106.5, -8.4, 48.5, 25.2],
  [97, -8.9, 45, 22.8],
  [86, -10, 42.5, 20.2],
  [75, -11.3, 40.3, 17.6],
  [66, -12.1, 37.5, 15.6],
  [57.8, -11.8, 34, 15.2],
  [49.5, -11.4, 31, 15.6],
  [45, -13.4, 28.1, 14.4],
  [42.3, -17, 25.2, 12],
  [38, -20, 22.5, 10.4],
  [32, -21.3, 18, 9.6],
  [24.5, -21.8, 13.5, 9.5],
  [20.2, -18.7, 9.5, 9.4],
  [16.6, -14.7, 6, 9.2],
  [14.2, -10.25, 4, 8.7],
  [12.6, -7.3, 2.4, 7.9],
  [3.6, -12.5, -5.2, 3.9],
  [0, -14.3, -8.7, 1.3],
  [-7.6, -17.7, -12.7, -0.2],
  [-13.6, -18.8, -16, 1.6],
  [-19, -20.1, -20, 3.2],
  [-25, -20.2, -24, 7.2],
  [-30, -20, -28, 8],
  [-35, -19.8, -34, 4.5],
  [-38.6, -19.9, -42, 1.7],
  [-41, -21.6, -50, 0.2],
  [-42.3, -24.6, -57.8, -0.6],
  [-42.6, -28, -63, -1.6],
  [-42.7, -32, -66, -5],
  [-42.5, -37, -66.7, -10.5],
  [-42.2, -43, -65.6, -17.5],
  [-42, -50, -63.5, -26],
  [-41.5, -60, -61.5, -38],
  [-41, -78, -60.5, -56],
  [-41, -96, -60, -80]
];
/* 纤道（对岸水边），与上水方向一致 */
const TOWPATH = [
  [170, 82],
  [166.6, 57.5],
  [160, 42.8],
  [152.4, 31.8],
  [147, 24],
  [140.8, 11.8],
  [134.7, 6.8],
  [126.6, 1.7],
  [117.2, -1.5],
  [112.7, -5.9],
  [107, -9.7],
  [97, -10.2],
  [86, -11.3],
  [75, -12.6],
  [66, -13.4],
  [57.8, -13.1],
  [50, -12.7],
  [46, -14.4],
  [43.4, -17.8],
  [38.5, -21.2],
  [32, -22.6],
  [24.4, -22.7],
  [18.9, -20.2],
  [16.57, -17.17],
  [15.45, -15.5],
  [14.23, -13.32],
  [13.03, -11.13],
  [12.56, -10.24],
  [11.99, -9.64],
  [11.27, -9.56],
  [4.3, -13.27],
  [-0.4, -15.5],
  [-8, -18.9],
  [-13.8, -20],
  [-19, -21.4],
  [-25, -21.5],
  [-30, -21.3],
  [-35, -21.1],
  [-38.2, -21.2],
  [-39.9, -22.6],
  [-41, -25.2],
  [-41.3, -28.4],
  [-41.4, -32],
  [-41.2, -37],
  [-40.9, -43],
  [-40.7, -50],
  [-40.2, -60],
  [-39.7, -78],
  [-39.7, -96]
];

/* ---- 虹桥 ---- */
const RB = (() => {
  const a = (28 * PI) / 180,
    d = [Math.sin(a), -Math.cos(a)],
    p = [Math.cos(a), Math.sin(a)];
  return { cx: 3, cz: -2.3, d, p, half: 19, hw: 4.15, H: 5.0, arch: 11, yaw: Math.atan2(d[0], d[1]) };
})();
RB.local = (x, z) => {
  const dx = x - RB.cx,
    dz = z - RB.cz;
  return [dx * RB.d[0] + dz * RB.d[1], dx * RB.p[0] + dz * RB.p[1]];
}; // [沿桥, 横向]
RB.world = (a, b) => [RB.cx + RB.d[0] * a + RB.p[0] * b, RB.cz + RB.d[1] * a + RB.p[1] * b];
RB.deck = a => {
  const t = clamp(Math.abs(a) / RB.half, 0, 1);
  return RB.H * 0.5 * (Math.cos(PI * t) + 1);
};
/* ---- 平桥（护城河）与小木桥 ---- */
const FB = { x: -153.9, z: 14.2, hx: 8.1, hz: 5.6, y: 0.22 };
const SB = { x: 254.6, z: 4.4, hx: 4.6, hz: 1.65, y: 0.3 };
/* ---- 城门：w 沿城墙向远处，e 沿门道向城外；台身收分 bat，门墩半长 pier、比两翼凸出 step，城楼往远处偏 sx；
 * ramp 是近端上台的慢道：中线离门台中轴 a，半宽 hw，沿城墙方向自 b0（脚）到 b1（头） ---- */
const GT = (() => {
  const a = (16 * PI) / 180;
  return {
    x: -182.5,
    z: 10.5,
    w: [Math.sin(a), -Math.cos(a)],
    e: [Math.cos(a), Math.sin(a)],
    hl: 11.6,
    ht: 6.4,
    H: 6.6,
    door: 2.45,
    bat: 1.45,
    pier: 7.1,
    step: 0.7,
    sx: 0.5,
    ramp: { a: -1.2, hw: 1.3, b0: -22.4, b1: -10.15 },
    yaw: a
  };
})();
GT.local = (x, z) => {
  const dx = x - GT.x,
    dz = z - GT.z;
  return [dx * GT.e[0] + dz * GT.e[1], dx * GT.w[0] + dz * GT.w[1]];
};
GT.world = (a, b) => [GT.x + GT.e[0] * a + GT.w[0] * b, GT.z + GT.e[1] * a + GT.w[1] * b];
/* 土墙中线；后两数是墙顶半宽、墙脚半宽（不写就是 3、7）。近处一段贴着慢道外侧，过了慢道脚再放宽 */
const RAMPART = [
  [
    [-182.3, 22, 1.0, 4.3],
    [-184, 27.8, 1.0, 4.3],
    [-185.6, 33.5, 1.4, 4.6],
    [-188, 43, 2.7, 6.6],
    [-190, 70, 3, 7]
  ],
  [
    [-179.4, -0.6],
    [-177, -11],
    [-175.2, -26],
    [-174.4, -46],
    [-174.4, -80]
  ]
];
const MOAT = [
    [-152.6, 70],
    [-153, 44],
    [-153.9, 26.8],
    [-154.2, 14],
    [-155.6, 2],
    [-157.4, -12],
    [-158.4, -26],
    [-159, -46],
    [-159, -80]
  ],
  MOAT_HW = 5.7;
/* ---- 郊外小溪 [x,z,半宽] ---- */
const BROOK = [
  [
    [318, 13.5, 6],
    [290, 13, 5.6],
    [273, 12.6, 5.2],
    [264.5, 13.6, 4.8],
    [258, 18.6, 3.1],
    [250, 20.6, 2.6],
    [241, 19, 2.7],
    [231, 15.4, 2.5],
    [222, 14.2, 2.3],
    [215, 14.6, 1.7],
    [210.5, 14.6, 0.7]
  ],
  [
    [262, 11.5, 3],
    [257, 8, 2.6],
    [254.6, 4.4, 2.2],
    [252, 0.2, 1.5],
    [246, -3.4, 1.0],
    [242.2, -5.4, 0.5]
  ]
];
const MOUNDS = [
  [250, 12.8, 9, 4.2, 1.0],
  [236, -9, 14, 5, 0.5],
  [206, -4, 12, 6, 0.45],
  [276, -8, 14, 7, 0.7],
  [184, 3, 12, 4.5, 0.4],
  [160, 9.5, 7, 3, 0.45],
  [196, -20, 20, 9, 0.6],
  [240, -26, 26, 10, 0.8]
];

/* ---- 近处的坡（分图 2—4 下缘，一层压一层）：[脊中 x, z, 半长, 朝人这面的坡长, 高, 背面的坡长, 脊的两头往前弯多少] ---- */
const SLOPES = [
  [223, 21.8, 14, 7, 1.15, 2.6, 2.2],
  [192, 27.4, 19, 7.5, 1.0, 2.8, 1.8],
  [163, 26.6, 14, 6, 0.85, 2.6, 1.4],
  [262, 28.6, 19, 7, 1.0, 2.8, 2],
  [208, 35.5, 20, 8, 1.15, 3, 2.2],
  [241, 34.4, 20, 8, 1.05, 3, 2],
  [177, 37, 20, 8, 1.0, 3, 2],
  [282, 38, 18, 8, 1.0, 3, 2],
  [226, 45, 26, 9, 1.2, 3.2, 2.4],
  [192, 47, 23, 9, 1.1, 3.2, 2.2],
  [262, 47, 24, 9, 1.1, 3.2, 2.2]
];
const crestZ = (m, x) => m[1] + m[6] * ((x - m[0]) / m[2]) ** 2 + (noise2(x * 0.22 + m[0], 7) - 0.5) * 1.6;
/* ---- 道路中线（也用于行人路线） ---- */
const ROADS = {
  country: [
    [318, -1.5],
    [290, -0.8],
    [274, 0.6],
    [264.5, 2.4],
    [259.5, 4.4],
    [249.6, 4.4],
    [241, 3.6],
    [231.5, 2.9],
    [222, 3.1],
    [214.5, 5.6],
    [209.2, 10.6],
    [204.6, 16.2],
    [199, 19.6],
    [192, 20.7],
    [184.5, 21],
    [177, 21],
    [166, 19.3],
    [158.5, 18.4],
    [153.2, 14.6],
    [150, 7.6],
    [147.4, 1.6]
  ],
  donkey: [
    [277, -72],
    [271, -50],
    [264, -34],
    [256, -20],
    [252, -9],
    [253.6, -4.8],
    [258, -1.4],
    [262.5, 0.9],
    [264.5, 2.4]
  ],
  tomb: [
    [186, -72],
    [183, -56],
    [178.5, -40],
    [175, -24],
    [175, -16],
    [172, -9],
    [166.6, -4.8],
    [160, -1],
    [152, -0.2],
    [147.4, 1.6]
  ],
  wharf: [
    [147.4, 1.6],
    [141, -2.2],
    [134.5, -3.4],
    [130.6, -7.6],
    [124.7, -13.4],
    [118.3, -17.8],
    [111.5, -20.4],
    [103, -24.4],
    [91, -26.6],
    [80.5, -22.8],
    [72, -19.4],
    [64, -24.6],
    [53.5, -29.4],
    [40, -31],
    [28, -30],
    [18.5, -27.6],
    [14.4, -23.6],
    [11.9, -19.1]
  ],
  wnorth: [
    [91, -26.6],
    [91.6, -36],
    [92, -50],
    [92, -70]
  ],
  farw: [
    [14.4, -23.6],
    [8.4, -26],
    [-2, -27.2],
    [-14, -27.5],
    [-28.4, -27.6],
    [-34.4, -29.8],
    [-36.6, -36.4],
    [-36.4, -50],
    [-36, -70]
  ],
  bridge: [
    [11.9, -19.1],
    [3, -2.3],
    [-5.9, 14.5]
  ],
  near: [
    [-5.9, 14.5],
    [-9.6, 18.6],
    [-16.5, 21.2],
    [-23.5, 25.6],
    [-30, 30.6],
    [-40, 33],
    [-54, 33.6],
    [-68, 33],
    [-78.5, 30.4],
    [-84.6, 24.6],
    [-87.4, 17.6],
    [-92, 11.8],
    [-97.6, 8.4],
    [-104, 5.4],
    [-114, 3.2],
    [-124.8, 3.6],
    [-134, 7.6],
    [-141, 12],
    [-146, 14.8],
    [-161.8, 14.8],
    [-169, 14.3],
    [-175.9, 12.5],
    [-182.5, 10.5],
    [-189.1, 8.6]
  ],
  city: [
    [-189.1, 8.6],
    [-198, 9.2],
    [-212, 9.6],
    [-227, 8.6],
    [-238.5, 7.4],
    [-250, 7],
    [-260, 6.4],
    [-270, 6],
    [-290, 5.6],
    [-318, 5.4]
  ],
  tea: [
    [-88.4, 15.6],
    [-80, 13],
    [-70, 12.2],
    [-60, 13.4],
    [-55.4, 12.2]
  ],
  south: [
    [-18.6, 22.6],
    [-17.6, 31],
    [-17, 44],
    [-17, 60]
  ],
  temple: [
    [-126.4, 3.6],
    [-126.4, -4],
    [-125.6, -12],
    [-123.4, -22],
    [-122.4, -40],
    [-122, -70]
  ],
  north: [
    [-88.4, 15.6],
    [-87.2, 6],
    [-86, -9.5],
    [-83, -26.6],
    [-80, -46],
    [-79, -66]
  ],
  cross: [
    [-233.5, -66],
    [-234.2, -40],
    [-234.8, -24],
    [-236, -9.5],
    [-238.5, 7.4],
    [-244.5, 22],
    [-249, 38],
    [-251, 58]
  ],
  quay: [
    [-5.9, 14.5],
    [-2.4, 16.7],
    [3, 16.3],
    [12, 15.2],
    [21, 16.2],
    [28.5, 19.6],
    [36, 21.8],
    [41.4, 27],
    [46, 35],
    [48, 46],
    [48.5, 60]
  ]
};
const ROAD_HW = {
  country: 1.6,
  donkey: 1.2,
  tomb: 1.3,
  wharf: 2.6,
  bridge: 3.2,
  near: 4.2,
  tea: 3.0,
  city: 6.4,
  north: 3.6,
  cross: 4.6,
  quay: 1.8,
  wnorth: 1.8,
  farw: 1.5,
  south: 3.2,
  temple: 2.0
};

/* 点到折线距离 */
function polyDist(P, x, z, info) {
  let bd = 1e18,
    bi = 0,
    bt = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const ax = P[i][0],
      az = P[i][1],
      dx = P[i + 1][0] - ax,
      dz = P[i + 1][1] - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1),
      ex = x - ax - dx * t,
      ez = z - az - dz * t,
      d = ex * ex + ez * ez;
    if (d < bd) {
      bd = d;
      bi = i;
      bt = t;
    }
  }
  if (info) {
    info.i = bi;
    info.t = bt;
  }
  return Math.sqrt(bd);
}
function inPoly(P, x, z) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[i],
      b = P[j];
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
const BANK_F = RIVER_CS.map(c => [c[0], c[1]]),
  BANK_N = RIVER_CS.map(c => [c[2], c[3]]),
  RIVER_POLY = BANK_F.concat(BANK_N.slice().reverse());
/* 到汴河水边的有符号距离：陆地为正；far 表示最近的是对岸 */
function riverSD(x, z, info) {
  const a = polyDist(BANK_F, x, z),
    b = polyDist(BANK_N, x, z);
  if (info) info.far = a < b;
  return inPoly(RIVER_POLY, x, z) ? -Math.min(a, b) : Math.min(a, b);
}
const moatSD = (x, z) => polyDist(MOAT, x, z) - MOAT_HW;
const BROOK_D = BROOK.map(b => catmull(b, 5));
function brookSD(x, z) {
  let m = 1e9;
  for (const B of BROOK_D) {
    const q = {};
    const d = polyDist(B, x, z, q);
    const w = lerp(B[q.i][2], B[q.i + 1][2], q.t);
    m = Math.min(m, d - w);
  }
  return m;
}

/* 官署门前的浅沟（分图 12）：[x, z, 半宽]，两段之间是土路 */
const DITCH = [
  [
    [-122.2, -3.2, 0.4],
    [-120.4, -3.35, 0.8],
    [-117.8, -3.55, 0.85],
    [-116.0, -3.7, 0.7],
    [-115.1, -3.85, 0.25]
  ],
  [
    [-111.4, -4.0, 0.25],
    [-110.4, -3.8, 0.65],
    [-108.5, -3.55, 0.7],
    [-107.3, -3.45, 0.3]
  ]
];
function ditchSD(x, z) {
  let m = 1e9;
  for (const B of DITCH) {
    const q = {},
      d = polyDist(B, x, z, q);
    m = Math.min(m, d - lerp(B[q.i][2], B[q.i + 1][2], q.t));
  }
  return m;
}

/* 解析地形高度 */
function terrainY(x, z) {
  let y = 0;
  for (const m of MOUNDS) {
    const d = ((x - m[0]) / m[2]) ** 2 + ((z - m[1]) / m[3]) ** 2;
    if (d < 1) y += m[4] * (1 - d) * (1 - d);
  }
  if (x > 145 && z > 16) {
    let h = 0;
    for (const m of SLOPES) {
      const s = ((x - m[0]) / m[2]) ** 2;
      if (s >= 1) continue;
      const v = z - crestZ(m, x),
        d = s + (v / (v < 0 ? m[5] : m[3])) ** 2;
      if (d < 1) h = Math.max(h, m[4] * (1 - d) * (1 - d));
    }
    y += h;
  }
  const cn = sstep(118, 170, x);
  if (cn > 0) y += (fbm2(x * 0.09, z * 0.16, 3) - 0.5) * 0.5 * cn;
  y += (noise2(x * 0.5, z * 0.7) - 0.5) * 0.05;
  if (x < -165 && x > -200)
    for (const R of RAMPART) {
      const q = {},
        d = polyDist(R, x, z, q),
        A = R[q.i],
        B = R[q.i + 1],
        wd = (k, v) => (A[k] === undefined ? v : lerp(A[k], B[k], q.t)),
        e = d + (noise2(x * 0.4, z * 0.33) - 0.5) * 1.6;
      let h = 5.7 * (1 - sstep(wd(2, 3), wd(3, 7), e));
      if (h <= 0) continue;
      const [a0, b0] = GT.local(x, z),
        a = Math.abs(a0),
        b = Math.abs(b0),
        M = GT.ramp;
      // 慢道占着的一条挖低，外侧切出一道土坎，脚下留一块平地
      if (b0 < 2 - GT.hl && b0 > M.b0 - 6) {
        const ry = GT.H * clamp((b0 - M.b0) / (M.b1 - M.b0), 0, 1),
          far = hypot(Math.max(0, Math.abs(a0 - M.a) - M.hw - 0.15), Math.max(0, M.b0 - 1.6 - b0));
        h = Math.min(h, Math.max(0, ry - 0.6) + far * 1.5);
      }
      // 夯土伸进砖台里头再收坡，外面看是土贴着砖；台前台后绕过墙角收住
      if (a < GT.ht + 6) h *= lerp(sstep(GT.hl - 3.5, GT.hl - 0.8, b), sstep(GT.hl - 1.4, GT.hl + 0.8, b), sstep(GT.ht - 2.5, GT.ht, a));
      y = Math.max(y, h);
    }
  if (x < 185 && x > -75) {
    const q = {};
    const d = riverSD(x, z, q),
      w = WORLD.river;
    if (d < 5) {
      let h;
      if (d < 0) h = w - 0.12 - 1.7 * sstep(0, 3.2, -d);
      else if (q.far) h = d < 0.5 ? lerp(w - 0.12, -0.95, sstep(0, 0.5, d)) : d < 2.2 ? -0.95 : lerp(-0.95, y, sstep(2.2, 4.6, d));
      else h = lerp(w - 0.12, y, Math.pow(sstep(0, 3.4, d), 0.8));
      y = Math.min(y, h);
    }
  }
  if (x < -140 && x > -172) {
    const d = moatSD(x, z);
    if (d < 2.4) y = Math.min(y, d < 0 ? WORLD.moat - 0.1 - 1.3 * sstep(0, 2.4, -d) : lerp(WORLD.moat - 0.1, y, sstep(0, 2.4, d)));
  }
  if (x < -106 && x > -124 && z > -6 && z < -1.5) {
    const d = ditchSD(x, z);
    if (d < 0.5) y = Math.min(y, lerp(-0.45, y, sstep(-0.4, 0.5, d)));
  }
  if (x > 200) {
    const d = brookSD(x, z);
    if (d < 1.8) y = Math.min(y, d < 0 ? WORLD.brook - 0.08 - 0.5 * sstep(0, 1.5, -d) : lerp(WORLD.brook - 0.08, y, sstep(0, 1.8, d)));
  }
  return y;
}
/* 预先算好的高度格网：行人、器物都从这里取，和画出来的地面完全一致 */
const HG = { s: 0.75, nx: 0, nz: 0, a: null };
function bakeHeights() {
  HG.nx = Math.round((WORLD.x1 - WORLD.x0) / HG.s) + 1;
  HG.nz = Math.round((WORLD.z1 - WORLD.z0) / HG.s) + 1;
  HG.a = new Float32Array(HG.nx * HG.nz);
  for (let j = 0; j < HG.nz; j++) for (let i = 0; i < HG.nx; i++) HG.a[j * HG.nx + i] = terrainY(WORLD.x0 + i * HG.s, WORLD.z0 + j * HG.s);
}
function groundY(x, z) {
  const fx = clamp((x - WORLD.x0) / HG.s, 0, HG.nx - 1.001),
    fz = clamp((z - WORLD.z0) / HG.s, 0, HG.nz - 1.001),
    i = Math.floor(fx),
    j = Math.floor(fz),
    u = fx - i,
    v = fz - j,
    k = j * HG.nx + i,
    a = HG.a;
  const h00 = a[k],
    h10 = a[k + 1],
    h01 = a[k + HG.nx],
    h11 = a[k + HG.nx + 1];
  return u + v < 1 ? h00 + (h10 - h00) * u + (h01 - h00) * v : h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v);
}
/* 行人脚下的高度：桥面优先；low=true 表示走桥下纤道 */
const TOWSLAB = -0.91;
function walkY(x, z, low = false) {
  if (low) {
    const [a, b] = RB.local(x, z);
    return a > 9.3 && a < 11.4 && Math.abs(b) < RB.hw + 2.5 ? Math.max(groundY(x, z), TOWSLAB) : groundY(x, z);
  }
  if (!low) {
    if (x > -14 && x < 20 && z > -24 && z < 20) {
      const [a, b] = RB.local(x, z);
      if (Math.abs(a) < RB.half && Math.abs(b) < RB.hw + 0.5) return Math.max(RB.deck(a) + 0.02, groundY(x, z));
    }
    if (Math.abs(x - FB.x) < FB.hx + 1.2 && Math.abs(z - FB.z) < FB.hz + 0.4)
      return FB.y * sstep(FB.hx + 1.2, FB.hx - 0.3, Math.abs(x - FB.x));
    if (Math.abs(x - SB.x) < SB.hx + 1 && Math.abs(z - SB.z) < SB.hz + 0.6) {
      const t = Math.abs(x - SB.x) / (SB.hx + 1);
      return Math.max(groundY(x, z), SB.y + 0.35 * (1 - t * t) - 0.3 * sstep(0.75, 1, t));
    }
  }
  return groundY(x, z);
}

/* ---- 障碍登记：行人避让和自动检查共用一份 ---- */
const Obst = {
  list: [],
  circle(x, z, r, name, y = null) {
    this.list.push({ t: 'c', x, z, r, name, y });
  },
  box(x, z, hx, hz, yaw, name, y = null) {
    this.list.push({ t: 'b', x, z, hx, hz, yaw, c: Math.cos(yaw), s: Math.sin(yaw), r: hypot(hx, hz), name, y });
  },
  seg(x1, z1, x2, z2, r, name, y = null) {
    this.list.push({ t: 's', x: (x1 + x2) / 2, z: (z1 + z2) / 2, x1, z1, x2, z2, w: r, r: hypot(x2 - x1, z2 - z1) / 2 + r, name, y });
  },
  /* 房屋、树干、摊子、栏杆、井、桥头等不可穿过的东西，照实报出来；level 为 'deck' 的只在虹桥桥面上 */
  report() {
    return this.list.map(o =>
      Object.assign(
        o.t === 'c'
          ? { type: 'circle', x: o.x, z: o.z, r: o.r }
          : o.t === 'b'
            ? { type: 'box', x: o.x, z: o.z, hx: o.hx, hz: o.hz, yaw: o.yaw }
            : { type: 'segment', x1: o.x1, z1: o.z1, x2: o.x2, z2: o.z2, r: o.w },
        { name: o.name, level: o.y === 'hi' ? 'deck' : 'ground' }
      )
    );
  }
};
/* 点到障碍表面的有符号距离，n 为指向外侧的方向 */
function obstDist(o, x, z, n) {
  let dx = x - o.x,
    dz = z - o.z;
  if (o.t === 'c') {
    const d = Math.sqrt(dx * dx + dz * dz) || 1e-6;
    n[0] = dx / d;
    n[1] = dz / d;
    return d - o.r;
  }
  if (o.t === 's') {
    const ex = o.x2 - o.x1,
      ez = o.z2 - o.z1,
      t = clamp(((x - o.x1) * ex + (z - o.z1) * ez) / (ex * ex + ez * ez || 1), 0, 1);
    dx = x - o.x1 - ex * t;
    dz = z - o.z1 - ez * t;
    const d = Math.sqrt(dx * dx + dz * dz) || 1e-6;
    n[0] = dx / d;
    n[1] = dz / d;
    return d - o.w;
  }
  const lx = dx * o.c - dz * o.s,
    lz = dx * o.s + dz * o.c,
    qx = Math.abs(lx) - o.hx,
    qz = Math.abs(lz) - o.hz;
  let nx, nz, d;
  const sx = lx < 0 ? -1 : 1,
    sz = lz < 0 ? -1 : 1;
  if (qx > 0 && qz > 0) {
    d = Math.sqrt(qx * qx + qz * qz);
    nx = (sx * qx) / d;
    nz = (sz * qz) / d;
  } else if (qx > qz) {
    d = qx;
    nx = sx;
    nz = 0;
  } else {
    d = qz;
    nx = 0;
    nz = sz;
  }
  n[0] = nx * o.c + nz * o.s;
  n[1] = -nx * o.s + nz * o.c;
  return d;
}

/* ---- 地面底图：路、田、草、湿岸都画在一张大图上（alpha 存皴笔浓淡） ---- */
function buildGroundMap(W, H) {
  const x0 = WORLD.x0,
    z0 = WORLD.z0,
    w = WORLD.x1 - x0,
    h = WORLD.z1 - z0;
  U.uGRect.value.set(x0, z0, w, h);
  const sx = W / w,
    sz = H / h;
  const R = new RNG(31);
  const c = mkCanvas(W, H),
    g = c.getContext('2d', { willReadFrequently: true }),
    k = mkCanvas(W >> 1, H >> 1),
    q = k.getContext('2d', { willReadFrequently: true });
  const P = (x, z) => [(x - x0) * sx, (z - z0) * sz];
  g.fillStyle = 'rgb(181,151,105)';
  g.fillRect(0, 0, W, H);
  q.fillStyle = 'rgb(70,70,70)';
  q.fillRect(0, 0, k.width, k.height);
  const blot = (x, z, rx, rz, col, a) => {
    const [px, py] = P(x, z);
    g.save();
    g.translate(px, py);
    g.scale(rx * sx, rz * sz);
    const e = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    e.addColorStop(0, `rgba(${col},${a})`);
    e.addColorStop(0.55, `rgba(${col},${a * 0.6})`);
    e.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = e;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  const kblot = (x, z, rx, rz, v, a) => {
    const px = ((x - x0) * sx) / 2,
      py = ((z - z0) * sz) / 2;
    q.save();
    q.translate(px, py);
    q.scale((rx * sx) / 2, (rz * sz) / 2);
    const e = q.createRadialGradient(0, 0, 0, 0, 0, 1);
    e.addColorStop(0, `rgba(${v},${v},${v},${a})`);
    e.addColorStop(1, `rgba(${v},${v},${v},0)`);
    q.fillStyle = e;
    q.fillRect(-1, -1, 2, 2);
    q.restore();
  };
  // 大块水墨晕染
  for (let i = 0; i < 520; i++) {
    const x = R.r(x0, WORLD.x1),
      z = R.r(z0, WORLD.z1);
    blot(x, z, R.r(4, 18), R.r(2, 7), R.f() < 0.5 ? '150,122,78' : '203,175,128', R.r(0.1, 0.28));
  }
  // 郊野：青黄草色与横皴
  for (let i = 0; i < 900; i++) {
    const x = R.r(100, WORLD.x1),
      z = R.r(z0, WORLD.z1);
    blot(
      x,
      z,
      R.r(2, 11),
      R.r(0.7, 2.6),
      R.pick(['138,120,76', '126,108,68', '150,132,86', '120,98,62']),
      R.r(0.1, 0.34) * sstep(95, 150, x)
    );
  }
  for (let i = 0; i < 160; i++) {
    const x = R.r(105, 310);
    kblot(x, R.r(z0, WORLD.z1), R.r(8, 24), R.r(3, 9), 190, 0.5);
  }
  for (const m of MOUNDS) {
    for (let i = 0; i < 26; i++) {
      const a = R.f() * TAU,
        r = Math.sqrt(R.f());
      blot(m[0] + Math.cos(a) * r * m[2], m[1] + Math.sin(a) * r * m[3], R.r(1.5, 6), R.r(0.4, 1.3), '104,82,52', R.r(0.12, 0.34));
    }
    kblot(m[0], m[1], m[2] * 1.1, m[3] * 1.2, 250, 0.8);
  }
  const line = (ctx, pts, wd, col, half = 1) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = wd * sx * half;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.beginPath();
    pts.forEach((p, i) => {
      const px = (p[0] - x0) * sx * half,
        py = (p[1] - z0) * sz * half;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    });
    ctx.stroke();
  };
  // 田畦：卷首至村镇上缘一片，阡陌成格；近处下缘原画是坡岸，不画田
  const field = (cx, cz, nx, nz, pw, pd, ang, skew) => {
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const f = (u, v) => {
          const lx = (i + u - nx / 2) * pw + (j + v) * skew,
            lz = (j + v - nz / 2) * pd;
          return P(cx + lx * Math.cos(ang) - lz * Math.sin(ang), cz + lx * Math.sin(ang) + lz * Math.cos(ang));
        };
        const A = f(0.03, 0.05),
          B = f(0.97, 0.05),
          C = f(0.97, 0.95),
          D = f(0.03, 0.95);
        g.fillStyle = `rgba(${R.pick(['132,118,70', '146,126,78', '122,106,64', '156,134,86'])},${R.r(0.35, 0.6)})`;
        g.beginPath();
        g.moveTo(...A);
        g.lineTo(...B);
        g.lineTo(...C);
        g.lineTo(...D);
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(84,64,38,.55)';
        g.lineWidth = Math.max(1, 0.16 * sx);
        g.stroke();
        const n = 7;
        g.strokeStyle = 'rgba(92,72,42,.34)';
        g.lineWidth = Math.max(0.8, 0.09 * sx);
        for (let r = 1; r < n; r++) {
          const a = f(0.06, r / n),
            b = f(0.94, r / n);
          g.beginPath();
          g.moveTo(...a);
          g.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + R.r(-1.5, 1.5), ...b);
          g.stroke();
        }
      }
  };
  field(170, -30, 5, 5, 8, 4.4, 0.04, 1.6);
  field(150, -24.5, 4, 3, 7.4, 4.2, 0.03, 1.5);
  field(203, -30, 4, 4, 9, 5, -0.05, -1.4);
  field(240, -38, 5, 3, 9, 5, 0, 1);
  field(138, -34, 4, 3, 8, 5, 0.02, 1.4);
  // 河岸湿痕、坡面皴笔
  for (const B of [BANK_F, BANK_N]) {
    line(g, B, 6.4, 'rgba(120,96,62,.20)');
    line(g, B, 4.2, 'rgba(104,82,52,.26)');
    line(g, B, 2.0, 'rgba(78,60,38,.38)');
    line(q, B, 6, 'rgba(255,255,255,.7)', 0.5);
  }
  line(g, MOAT, MOAT_HW * 2 + 5, 'rgba(112,90,58,.30)');
  line(g, MOAT, MOAT_HW * 2 + 2.4, 'rgba(88,68,42,.36)');
  line(q, MOAT, MOAT_HW * 2 + 6, 'rgba(255,255,255,.6)', 0.5);
  // 溪岸湿痕：先在小画布上用不透明的笔画满，再整片淡淡罩上去，转弯和岔口才不会叠出深一道浅一道的弧
  {
    const bx = 200,
      T = mkCanvas(Math.ceil((WORLD.x1 - bx) * sx), H),
      t = T.getContext('2d'),
      ox = Math.round((bx - x0) * sx);
    t.setTransform(1, 0, 0, 1, -ox, 0);
    for (const [grow, col, a] of [
      [3.4, 'rgb(112,90,58)', 0.22],
      [2.0, 'rgb(96,76,48)', 0.24],
      [0.8, 'rgb(78,60,38)', 0.24]
    ]) {
      t.clearRect(ox, 0, T.width, H);
      for (const B of BROOK_D) for (let i = 0; i < B.length - 1; i++) line(t, [B[i], B[i + 1]], B[i][2] + B[i + 1][2] + grow, col);
      g.globalAlpha = a;
      g.drawImage(T, ox, 0);
    }
    g.globalAlpha = 1;
  }
  for (const B of DITCH)
    for (const [grow, col] of [
      [0.9, 'rgba(116,94,60,.35)'],
      [0.3, 'rgba(92,74,46,.45)'],
      [-0.5, 'rgba(70,58,38,.5)']
    ])
      for (let i = 0; i < B.length - 1; i++) line(g, [B[i], B[i + 1]], Math.max(0.2, B[i][2] + B[i + 1][2] + grow), col);
  for (const B of DITCH) {
    // 沟沿断断续续勾两道墨
    const S = new RNG(83);
    for (const e of [1, -1]) {
      const v = [];
      for (let i = 0; i < B.length - 1; i++)
        for (let k = 0; k < 6; k++) {
          const t = k / 6;
          v.push([
            lerp(B[i][0], B[i + 1][0], t),
            lerp(B[i][1], B[i + 1][1], t) + e * (lerp(B[i][2], B[i + 1][2], t) + 0.3) + S.r(-0.05, 0.05)
          ]);
        }
      line(g, v, 0.09, 'rgba(58,42,24,.34)');
      for (let i = 2; i < v.length - 3; i++) if (S.f() < 0.55) line(g, v.slice(i - 1, i + 2), S.r(0.07, 0.14), 'rgba(50,36,20,.5)');
    }
  }
  for (const B of RAMPART) {
    const wd = B[0][3] ? 10.5 : 15;
    line(g, B, wd, 'rgba(118,92,58,.55)');
    line(g, B, wd * 0.54, 'rgba(140,112,72,.5)');
    line(q, B, wd, 'rgba(255,255,255,.9)', 0.5);
  }
  // 土墙坡面：从墙顶往墙脚扫的淡墨皴笔，深一道浅一道
  {
    const S = new RNG(37);
    for (const B of RAMPART) {
      const p = new Path(B, 0.5);
      for (let i = 0; i < p.len * 24; i++) {
        const s = S.r(0, p.len),
          c0 = p.at(s),
          e = {};
        polyDist(B, c0[0], c0[1], e);
        const wd = (k, v) => (B[e.i][k] === undefined ? v : lerp(B[e.i][k], B[e.i + 1][k], e.t)),
          side = S.f() < 0.5 ? -1 : 1,
          a = wd(2, 3) * S.r(0.4, 1.1),
          b = lerp(wd(2, 3), wd(3, 7), S.r(0.4, 1.1)),
          s1 = s + S.r(-0.8, 0.8),
          A = P(...p.at(s, side * a)),
          M = P(...p.at((s + s1) / 2 + S.r(-0.3, 0.3), (side * (a + b)) / 2)),
          C = P(...p.at(s1, side * b));
        g.strokeStyle = S.f() < 0.62 ? `rgba(66,52,34,${S.r(0.05, 0.2)})` : `rgba(204,178,134,${S.r(0.08, 0.22)})`;
        g.lineWidth = S.r(0.6, 1.7);
        g.beginPath();
        g.moveTo(A[0], A[1]);
        g.quadraticCurveTo(M[0], M[1], C[0], C[1]);
        g.stroke();
      }
    }
  }
  // 草坡短笔
  for (let i = 0; i < 5200; i++) {
    const x = R.r(100, WORLD.x1),
      z = R.r(z0, WORLD.z1),
      l = R.r(0.5, 3.4);
    const [a, b] = P(x, z);
    g.strokeStyle = `rgba(78,58,34,${R.r(0.08, 0.3) * sstep(100, 140, x)})`;
    g.lineWidth = R.r(0.5, 1.5);
    g.beginPath();
    g.moveTo(a, b);
    g.quadraticCurveTo(a + l * sx * 0.5, b + R.r(-2, 2), a + l * sx, b + R.r(-1.5, 1.5));
    g.stroke();
  }
  // 近处的坡：坡面留亮，坡背洼处扫横皴，坡脊断断续续勾一道墨
  {
    const S = new RNG(59),
      dash = (x, z, l, w, col) => {
        const A = P(x - l / 2, z),
          B = P(x + l / 2, z + S.r(-0.12, 0.12));
        g.strokeStyle = col;
        g.lineWidth = w * sz;
        g.beginPath();
        g.moveTo(...A);
        g.quadraticCurveTo((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + S.r(-0.1, 0.1) * sz, ...B);
        g.stroke();
      };
    for (const m of SLOPES) {
      const L = m[2] * 2,
        fade = t => Math.sqrt(Math.max(0, 1 - t * t));
      for (let i = 0; i < L * 9; i++) {
        const t = S.r(-0.95, 0.95),
          x = m[0] + t * m[2],
          d = S.r(0.3, m[3] * 0.62) * fade(t);
        dash(x, crestZ(m, x) + d, S.r(1.6, 5.5), S.r(0.15, 0.5), `rgba(212,186,140,${S.r(0.05, 0.15)})`);
      }
      for (let i = 0; i < L * 19; i++) {
        const t = S.r(-0.98, 0.98),
          x = m[0] + t * m[2],
          d = Math.pow(S.f(), 1.6);
        dash(
          x,
          crestZ(m, x) - 0.35 - d * 4.4 * fade(t),
          S.r(0.9, 5),
          S.r(0.05, 0.18),
          `rgba(74,54,32,${S.r(0.1, 0.32) * (1 - 0.75 * d) * fade(t)})`
        );
      }
      for (let i = 0; i < L / 2; i++) {
        const t = S.r(-0.9, 0.9),
          l = S.r(1.5, 5),
          q = [];
        for (let k = 0; k <= 6; k++) {
          const x = m[0] + t * m[2] + (k / 6 - 0.5) * l;
          q.push([x, crestZ(m, x) - 0.3]);
        }
        line(g, q, S.r(0.06, 0.15), `rgba(58,41,24,${S.r(0.16, 0.4) * fade(t)})`);
      }
    }
  }
  // 道路：比四周亮、干净
  const wob = P0 => {
    const s = catmull(P0, 6),
      o = [];
    for (let i = 0; i < s.length; i++) o.push([s[i][0] + (noise2(i * 0.4, 3) - 0.5) * 0.8, s[i][1] + (noise2(i * 0.4, 9) - 0.5) * 0.8]);
    return o;
  };
  for (const nm in ROADS) {
    if (nm === 'bridge') continue;
    const pts = wob(ROADS[nm]),
      hw = ROAD_HW[nm];
    line(g, pts, hw * 2 + 3.2, 'rgba(196,167,119,.22)');
    line(g, pts, hw * 2 + 1.4, 'rgba(202,173,125,.30)');
    line(g, pts, hw * 2, 'rgba(208,180,133,.42)');
    line(g, pts, hw * 1.2, 'rgba(214,187,141,.34)');
    line(q, pts, hw * 2 + 1, 'rgba(30,30,30,.62)', 0.5);
  }
  // 城内与桥市：大片干净街面
  for (const [x, z, a, b] of [
    [-228, 8, 44, 13],
    [-262, 6, 30, 12],
    [-205, 9, 18, 9],
    [-88, 14, 20, 14],
    [-112, 4, 24, 9],
    [-62, 12, 20, 6],
    [-55, 34, 34, 5],
    [-22, 19, 22, 11],
    [8, 16, 18, 7],
    [128, -8, 22, 9],
    [78, -20, 24, 8],
    [16, -26, 20, 8]
  ]) {
    blot(x, z, a, b, '212,185,139', 0.5);
    kblot(x, z, a, b, 20, 0.7);
  }
  // 车辙
  for (const nm of ['near', 'city', 'wharf', 'cross', 'north'])
    for (const o of [-1.5, -0.7, 0.8, 1.6]) {
      const p = new Path(catmull(ROADS[nm], 8)),
        pts = [];
      for (let s = 0; s < p.len; s += 1.5) {
        const a = p.at(s, o + (noise2(s * 0.12, o) - 0.5) * 1.6);
        pts.push([a[0], a[1]]);
      }
      g.setLineDash([R.r(20, 60), R.r(8, 60)]);
      line(g, pts, 0.1, 'rgba(120,94,58,.20)');
      g.setLineDash([]);
    }
  for (let i = 0; i < 9000; i++) {
    const [a, b] = P(R.r(x0, WORLD.x1), R.r(z0, WORLD.z1));
    g.fillStyle = `rgba(84,62,36,${R.r(0.05, 0.22)})`;
    g.fillRect(a, b, R.r(0.6, 2.2), R.r(0.5, 1.2));
  }
  const A = g.getImageData(0, 0, W, H).data,
    B = q.getImageData(0, 0, k.width, k.height).data,
    D = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4,
        p = ((y >> 1) * k.width + (x >> 1)) * 4;
      D[o] = A[o];
      D[o + 1] = A[o + 1];
      D[o + 2] = A[o + 2];
      D[o + 3] = B[p];
    }
  const t = new THREE.DataTexture(D, W, H, THREE.RGBAFormat);
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}
/* 地面网格：分块，便于视锥剔除 */
function buildTerrain(scene, mat) {
  const s = HG.s,
    step = 41,
    out = [];
  for (let i0 = 0; i0 < HG.nx - 1; i0 += step) {
    const i1 = Math.min(HG.nx - 1, i0 + step),
      nx = i1 - i0 + 1,
      nz = HG.nz,
      P = new Float32Array(nx * nz * 3),
      N = new Int8Array(nx * nz * 4),
      I = new Uint32Array((nx - 1) * (nz - 1) * 6);
    let q = 0;
    const H = (i, j) => HG.a[clamp(j, 0, HG.nz - 1) * HG.nx + clamp(i, 0, HG.nx - 1)];
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i,
          gi = i0 + i;
        P[k * 3] = WORLD.x0 + gi * s;
        P[k * 3 + 1] = H(gi, j);
        P[k * 3 + 2] = WORLD.z0 + j * s;
        let a = H(gi - 1, j) - H(gi + 1, j),
          b = H(gi, j - 1) - H(gi, j + 1),
          c = 2 * s;
        const l = 127 / Math.hypot(a, b, c);
        N[k * 4] = a * l;
        N[k * 4 + 1] = c * l;
        N[k * 4 + 2] = b * l;
        if (i < nx - 1 && j < nz - 1) {
          const p = k,
            r = k + 1,
            u = k + nx,
            v = u + 1;
          I[q++] = p;
          I[q++] = u;
          I[q++] = r;
          I[q++] = r;
          I[q++] = u;
          I[q++] = v;
        }
      }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.BufferAttribute(P, 3));
    G.setAttribute('aN', new THREE.BufferAttribute(N, 4, true));
    G.setIndex(new THREE.BufferAttribute(I, 1));
    G.computeBoundingSphere();
    const m = new THREE.Mesh(G, mat);
    m.matrixAutoUpdate = false;
    m.userData.kind = 'terrain';
    scene.add(m);
    out.push(m);
  }
  return out;
}
/* 河岸、壕岸的边坡：沿岸线放样一条细带，盖住格网和水面相交处的锯齿 */
function buildBanks(scene, mat) {
  const F = [
      [-0.95, -0.45],
      [-0.55, -0.02],
      [-0.3, 0.24],
      [0, 0.54],
      [0.3, 0.8],
      [0.7, 0.97],
      [1.6, 0.97]
    ],
    N = [
      [-0.8, -0.3],
      [-0.35, -0.03],
      [0, 0.12],
      [0.3, 0.3],
      [0.6, 0.52],
      [1.0, 0.85],
      [1.5, 1.22],
      [2.0, 1.58],
      [3.0, 1.9],
      [3.7, 1.92]
    ],
    M = [
      [-0.7, -0.35],
      [-0.3, -0.03],
      [0, 0.14],
      [0.35, 0.36],
      [0.8, 0.74],
      [1.3, 1.16],
      [1.8, 1.5],
      [2.4, 1.7],
      [2.8, 1.72]
    ];
  const mk = (pts, prof, wy, sd, own, pr = 1.5) => {
    const P = new Path(catmull(pts, 6), 0.4),
      n = Math.ceil(P.len / 0.5),
      m = prof.length,
      V = [],
      A = [],
      I = [];
    for (let i = 0; i <= n; i++) {
      const c = P.at((i / n) * P.len);
      let nx = -c[3],
        nz = c[2];
      if (sd(c[0] + nx * pr, c[1] + nz * pr) < sd(c[0] - nx * pr, c[1] - nz * pr)) {
        nx = -nx;
        nz = -nz;
      }
      const w = (noise2(c[0] * 0.35, c[1] * 0.35) - 0.5) * 0.22,
        dive = pr < 1 ? 0.8 * (1 - sstep(0, 2, Math.min(i, n - i) * 0.5)) : 0;
      for (let j = 0; j < m; j++) {
        const u = prof[j][0] + (j && j < m - 1 ? w : 0),
          x = c[0] + nx * u,
          z = c[1] + nz * u;
        V.push(x, (j > m - 3 && !own ? Math.max(wy + prof[j][1], groundY(x, z) + 0.015) : wy + prof[j][1]) - dive, z);
        const a = prof[Math.max(0, j - 1)],
          b = prof[Math.min(m - 1, j + 1)],
          dy = b[1] - a[1],
          du = b[0] - a[0],
          l = 127 / Math.hypot(dy, du);
        A.push(-nx * dy * l, du * l, -nz * dy * l, 0);
        if (i && j) {
          const q = (i - 1) * m + j - 1;
          I.push(q, q + 1, q + m, q + 1, q + m + 1, q + m);
          I.push(q, q + m, q + 1, q + 1, q + m, q + m + 1);
        }
      }
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(V, 3));
    G.setAttribute('aN', new THREE.BufferAttribute(new Int8Array(A), 4, true));
    G.setIndex(I);
    G.computeBoundingSphere();
    const q = new THREE.Mesh(G, mat);
    q.matrixAutoUpdate = false;
    q.userData.kind = 'bank';
    scene.add(q);
  };
  mk(BANK_F, F, WORLD.river, riverSD, 1);
  mk(BANK_N, N, WORLD.river, riverSD);
  const S = moatEdges();
  mk(S[0], M, WORLD.moat, moatSD);
  mk(S[1], M, WORLD.moat, moatSD);
  // 小溪两支：只沿合在一起后的外缘做岸
  const B = [
    [-0.7, -0.3],
    [-0.3, -0.03],
    [0, 0.1],
    [0.4, 0.26],
    [0.9, 0.52],
    [1.5, 0.74],
    [2.0, 0.78]
  ];
  for (const b of BROOK) {
    // 细的一头是溪尾：两边的岸绕过去连成一条，收成圆头
    const [L, R] = stripEdges(b, 1, 5),
      e = b[b.length - 1],
      f = L[L.length - 1],
      ux = f[0] - e[0],
      uz = f[1] - e[1];
    for (let i = 1; i < 6; i++) {
      const c = Math.cos((i * PI) / 6),
        s = Math.sin((i * PI) / 6);
      L.push([e[0] + ux * c + uz * s, e[1] + uz * c - ux * s]);
    }
    let run = [];
    const end = () => {
      if (run.length > 3) mk(run, B, WORLD.brook, brookSD, 0, 0.3);
      run = [];
    };
    for (const q of L.concat(R.reverse())) brookSD(q[0], q[1]) > -0.12 ? run.push(q) : end();
    end();
  }
}
/* 中线加半宽 → 左右两条边线 */
function stripEdges(A, w, k) {
  const p = catmull(A, k),
    F = [],
    N = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[Math.max(0, i - 1)],
      b = p[Math.min(p.length - 1, i + 1)];
    let dx = b[0] - a[0],
      dz = b[1] - a[1];
    const l = hypot(dx, dz) || 1,
      hw = p[i].length > 2 ? p[i][2] : w;
    dx /= l;
    dz /= l;
    F.push([p[i][0] - dz * hw, p[i][1] + dx * hw]);
    N.push([p[i][0] + dz * hw, p[i][1] - dx * hw]);
  }
  return [F, N];
}
function moatEdges() {
  return stripEdges(MOAT, MOAT_HW, 5);
}
/* 水面：沿河条带，aS = (沿程, 横向, 流速, 离岸) */
function buildWater(scene, mat) {
  const mk = (F, N, wy, sp, nt, sdf) => {
    const n = F.length,
      P = [],
      S = [],
      I = [];
    let acc = 0;
    const L0 = F.map((f, i) => hypot(N[i][0] - f[0], N[i][1] - f[1])),
      LL = L0.map((_, i) => {
        let t = 0,
          w = 0;
        for (let k = -26; k <= 26; k++) {
          const j = i + k;
          if (j < 0 || j >= n) continue;
          const e = 27 - Math.abs(k);
          t += L0[j] * e;
          w += e;
        }
        return t / w;
      });
    for (let i = 0; i < n; i++) {
      const mx = (F[i][0] + N[i][0]) / 2,
        mz = (F[i][1] + N[i][1]) / 2;
      if (i) acc -= hypot(mx - (F[i - 1][0] + N[i - 1][0]) / 2, mz - (F[i - 1][1] + N[i - 1][1]) / 2);
      const dx = N[i][0] - F[i][0],
        dz = N[i][1] - F[i][1],
        L = hypot(dx, dz),
        ex = 1.2 / L,
        LS = LL[i];
      for (let j = 0; j <= nt; j++) {
        const t = lerp(-ex, 1 + ex, j / nt);
        P.push(F[i][0] + dx * t, wy, F[i][1] + dz * t);
        S.push(acc, t * LS, sp, sdf ? -sdf(F[i][0] + dx * t, F[i][1] + dz * t) : Math.min(t, 1 - t) * L);
        if (i && j) {
          const a = (i - 1) * (nt + 1) + j - 1,
            b = a + 1,
            c = a + nt + 1,
            d = c + 1;
          I.push(a, b, c, b, d, c, a, c, b, b, c, d);
        }
      }
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    G.setAttribute('aS', new THREE.Float32BufferAttribute(S, 4));
    G.setIndex(I);
    G.computeBoundingSphere();
    const m = new THREE.Mesh(G, mat);
    m.matrixAutoUpdate = false;
    m.userData.kind = 'water';
    scene.add(m);
    return m;
  };
  const cs = catmull(RIVER_CS, 5);
  const out = [
    mk(
      cs.map(c => [c[0], c[1]]),
      cs.map(c => [c[2], c[3]]),
      WORLD.river,
      0.55,
      18
    )
  ];
  {
    const [F, N] = stripEdges(MOAT, MOAT_HW, 5);
    out.push(mk(F, N, WORLD.moat, 0.12, 6));
  }
  BROOK.forEach((b, i) => {
    const [F, N] = stripEdges(b, 1, 5),
      f = F[F.length - 1],
      n = N[N.length - 1],
      k = 1.3 / hypot(f[0] - n[0], f[1] - n[1]),
      dx = (f[1] - n[1]) * k,
      dz = (n[0] - f[0]) * k;
    // 水面往溪尾外多铺一截，压在岸坡底下
    F.push([f[0] + dx, f[1] + dz]);
    N.push([n[0] + dx, n[1] + dz]);
    out.push(mk(F, N, WORLD.brook - (i ? 0.012 : 0), 0.35, 8, brookSD));
  });
  return out;
}
