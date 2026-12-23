/* ============================================================
 * 13-boats  汴河上的船。船头朝 +Z，y=0 是水线。
 *   骨头：0 船身 1 人字桅 2 尾舵 3 尾橹 4 头橹
 * ============================================================ */
const BoatSpec = {
  ke: {
    L: 19.2,
    B: 4.5,
    fb: 1.02,
    dr: 0.75,
    bow: 1.15,
    st: 1.45,
    mast: { z: 1.6, y: 2.62, h: 7.4, x: 1.96 },
    cabin: [-5.4, 4.9],
    roofY: 3.02
  },
  cao: {
    L: 16.8,
    B: 4.3,
    fb: 0.95,
    dr: 0.7,
    bow: 1.05,
    st: 1.25,
    mast: { z: 1.2, y: 2.35, h: 6.8, x: 1.9 },
    cabin: [-4.2, 3.6],
    roofY: 2.7,
    dome: [1.86, 0.71, 1.97]
  },
  peng: { L: 9.2, B: 2.45, fb: 0.58, dr: 0.42, bow: 0.7, st: 0.72, cabin: [-2.3, 1.5], roofY: 1.84, dome: [1.02, 0.42, 1.42] },
  shan: { L: 6.8, B: 1.65, fb: 0.4, dr: 0.28, bow: 0.55, st: 0.45, cabin: null }
};
for (const k in BoatSpec) {
  const S = BoatSpec[k],
    l = S.L / 2;
  S.name = k;
  S.hb = z => {
    const t = clamp(z / l, -1, 1),
      a = Math.abs(t);
    return (S.B / 2) * (1 - (t > 0 ? 0.46 : 0.3) * Math.pow(a, 3.0));
  };
  S.gun = z => {
    const t = clamp(z / l, -1, 1),
      a = Math.abs(t);
    return S.fb + (t > 0 ? S.bow : S.st) * Math.pow(a, 3.4);
  };
  S.bot = z => {
    const a = Math.abs(clamp(z / l, -1, 1));
    return -S.dr + (a > 0.55 ? Math.pow((a - 0.55) / 0.45, 1.7) * (S.dr + S.fb * 0.62) : 0);
  };
  S.deck = z => S.gun(z) - (S.B > 3 ? 0.34 : 0.26);
  S.sh = z => (k === 'ke' ? 0.2 * Math.pow(z / 5.4, 2) : 0); // 舱檐两头微微翘起
  S.roof = (x, z) =>
    S.dome
      ? S.dome[1] + S.dome[2] * Math.pow(Math.max(0, 1 - (x * x) / (S.dome[0] * S.dome[0])), 0.36)
      : S.roofY + S.sh(z) - 0.52 * Math.pow(Math.abs(x) / (S.hb(z) - 0.1), 2);
  // 橹支在船尾（e=-1）或船头（e=1）的横梁上；r 为离支点多远处握橹
  S.piv = e => S.gun(e * l) + (S.B > 3 ? 0.22 : 0.14);
  S.scY = (e, r) => S.piv(e) + (S.B > 3 ? -0.1 : 0.12) * r;
}
// 桅顶支索系在哪里：客船系在顶栏的立柱上，漕船系在两舷
Object.assign(BoatSpec.ke, { stay: [-5.4, -4.2, -3.1, -0.6, 3.4, 4.9], tie: z => [1.84, 2.95 + BoatSpec.ke.sh(z)] });
Object.assign(BoatSpec.cao, {
  stay: [-7.0, -5.6, -4.3, -2.6, 4.2, 5.4],
  tie: z => [BoatSpec.cao.hb(z) - 0.06, BoatSpec.cao.gun(z) + 0.07]
});
// 同样的船身，另一套舱面
for (const [a, b] of [
  ['ke2', 'ke'],
  ['cao2', 'cao'],
  ['peng2', 'peng']
])
  BoatSpec[a] = Object.assign({}, BoatSpec[b]);

/* flat: 舱口有人扛货上下的船，横木铺平在甲板上，不绊脚 */
function boatHull(g, S, hi, flat = 0) {
  const l = S.L / 2,
    n = NF(24, 14, 8),
    T = i => {
      const u = -1 + (2 * i) / n;
      return l * Math.sign(u) * Math.pow(Math.abs(u), 0.82);
    };
  g.bone(0);
  for (const s of [1, -1]) {
    const rows = [],
      inn = [];
    for (let i = 0; i <= n; i++) {
      const z = T(i),
        b = S.hb(z),
        y1 = S.gun(z),
        y0 = S.bot(z),
        ch = b * lerp(0.8, 0.9, Math.abs(z) / l);
      rows.push([
        [s * ch, y0, z],
        [s * lerp(ch, b, 0.55), lerp(y0, y1, 0.42), z],
        [s * b, y1, z]
      ]);
      inn.push([
        [s * (b - 0.1), y1, z],
        [s * (b - 0.12), S.deck(z) - 0.02, z]
      ]);
    }
    g.slot(SL.TOP).tex(TX.hull).col([1, 1, 1]);
    g.loft(rows, false, 0, s < 0, (i, j, ul, vl, p) => [p[2], p[1]]);
    g.slot(SL.LIT).tex(TX.plank).col([0.52, 0.39, 0.26]);
    g.loft(inn, false, 0, s < 0, (i, j, ul, vl, p) => [p[2], p[1]]);
    g.slot(SL.TOP).tex(TX.wood).col([0.8, 0.76, 0.72]); // 舷边、护舷木
    const gu = [],
      r1 = [],
      r2 = [];
    for (let i = 0; i <= n; i++) {
      const z = T(i),
        b = S.hb(z),
        y1 = S.gun(z),
        y0 = S.bot(z);
      gu.push([s * (b - 0.03), y1 + 0.03, z]);
      r1.push([s * (b + 0.02), y1 - 0.24, z]);
      r2.push([s * (lerp(b * 0.88, b, 0.62) + 0.03), lerp(y0, y1, 0.52), z]);
    }
    const sq = (P, w, h) => {
      const R = P.map(p => [
        [p[0] - w, p[1] - h, p[2]],
        [p[0] + w, p[1] - h, p[2]],
        [p[0] + w, p[1] + h, p[2]],
        [p[0] - w, p[1] + h, p[2]]
      ]);
      g.loft(R, true, 3, true, (i, j, u, v, p) => [p[2], p[0] + p[1]]);
    };
    sq(gu, 0.085, 0.05);
    if (LV) {
      sq(r1, 0.045, 0.05);
      if (S.B > 2 && hi) sq(r2, 0.04, 0.045);
    }
  }
  {
    const rows = [];
    for (let i = 0; i <= n; i++) {
      const z = T(i),
        b = S.hb(z) * lerp(0.8, 0.9, Math.abs(z) / l),
        y = S.bot(z);
      rows.push([
        [b, y, z],
        [-b, y, z]
      ]);
    }
    g.slot(SL.TOP).tex(TX.hull).col([0.72, 0.68, 0.64]);
    g.loft(rows, false, 0, true, (i, j, u, v, p) => [p[2], p[0]]);
  }
  for (const e of [1, -1]) {
    const z = e * l,
      b = S.hb(z),
      y1 = S.gun(z),
      y0 = S.bot(z),
      ch = b * 0.9;
    g.slot(SL.TOP).tex(TX.plank).col([0.9, 0.86, 0.82]);
    const q = [
      [-ch, y0, z],
      [ch, y0, z],
      [b, y1, z],
      [-b, y1, z]
    ];
    e > 0 ? g.quad(...q) : g.quad(q[1], q[0], q[3], q[2]);
    {
      // 封头板朝里的一面
      const d = z - e * 0.09,
        yd = S.deck(d) - 0.03,
        w = [
          [-b, yd, d],
          [b, yd, d],
          [b, y1, d],
          [-b, y1, d]
        ];
      g.col([0.66, 0.62, 0.58]);
      e > 0 ? g.quad(w[1], w[0], w[3], w[2]) : g.quad(...w);
    }
    g.tex(TX.wood).col([0.78, 0.74, 0.7]);
    g.beam(-b - 0.12, y1 + 0.05, z, b + 0.12, y1 + 0.05, z, 0.2, 0.16);
    if (LV && S.B > 3) {
      g.beam(-b - 0.02, lerp(y0, y1, 0.55), z + e * 0.04, b + 0.02, lerp(y0, y1, 0.55), z + e * 0.04, 0.1, 0.12);
    }
  }
  {
    const rows = [];
    for (let i = 0; i <= n; i++) {
      const z = T(i) * 0.985,
        b = S.hb(z) - 0.1,
        y = S.deck(z);
      rows.push([
        [b, y, z],
        [-b, y, z]
      ]);
    }
    g.slot(SL.LIT).tex(TX.plank).col([0.76, 0.61, 0.425]);
    g.loft(rows, false, 0, false, (i, j, u, v, p) => [p[0], p[2]]);
  }
  if (LV && S.B > 2) {
    g.slot(SL.TOP).tex(TX.wood).col([0.74, 0.7, 0.66]);
    const m = NF(9, 5, 0);
    for (let i = 1; i < m; i++) {
      const z = lerp(-l * 0.82, l * 0.82, i / m),
        b = S.hb(z);
      for (const s of [1, -1]) g.box(s * (b + 0.02), S.gun(z) - 0.34, z, 0.16, 0.13, 0.16);
      if (z < (S.cabin ? S.cabin[0] : 0) - 0.3 || z > (S.cabin ? S.cabin[1] : 0) + 0.3)
        flat
          ? g.beam(-b + 0.1, S.deck(z), z, b - 0.1, S.deck(z), z, 0.15, 0.05)
          : g.beam(-b + 0.1, S.gun(z) + 0.02, z, b - 0.1, S.gun(z) + 0.02, z, 0.13, 0.1);
    }
  }
}
/* 拱形席篷一节 */
function matArch(g, hi, z0, z1, hw, y0, rise, tint = 1, ribs = 1) {
  const n = NF(12, 8, 5),
    F = (k, z, d = 0) => {
      const o = [];
      for (let i = 0; i <= n; i++) {
        const t = (PI * i) / n,
          c = Math.cos(t),
          s = Math.sin(t);
        o.push([c * (hw - d), y0 + Math.pow(s, 0.72) * (rise - d), z]);
      }
      return o;
    };
  const R = [z0, (z0 + z1) / 2, z1].map(z => F(1, z));
  g.slot(SL.BOT).tex(TX.mat).col([tint, tint, tint]);
  g.loft(R, false, 0, false, (i, j, u, v, p) => [p[2], u]);
  g.col([tint * 0.55, tint * 0.55, tint * 0.55]);
  g.loft(
    [z0, z1].map(z => F(1, z, 0.04)),
    false,
    0,
    true
  );
  if (LV && ribs) {
    g.slot(SL.LIT).tex(TX.wood).col([0.6, 0.46, 0.29]);
    const m = Math.max(1, Math.round((z1 - z0) / 1.1));
    for (let i = 0; i <= m; i++) g.tube(F(1, lerp(z0 + 0.05, z1 - 0.05, i / m), -0.018), 0.022, NF(5, 4, 3), 3);
    for (const t of [0.22, 0.5, 0.78]) {
      const a = PI * t;
      const x = Math.cos(a) * (hw + 0.02),
        y = y0 + Math.pow(Math.sin(a), 0.72) * (rise + 0.02);
      g.rod([x, y, z0], [x, y, z1], 0.022, 0.022, 4, 0);
    }
  }
}
/* ---- 舱面上的零件（z 都由小到大给，s=1 右舷、-1 左舷）---- */
const Rig = {
  /* 舷侧一片壁：离中线 x，底边 a0→a1、顶边 b0→b1；vert=1 时木板竖着拼 */
  wall(g, s, x, z0, z1, a0, a1, b0, b1, vert = 0, dx = 0) {
    const A = [s * (x + dx), a1, z1],
      B = [s * (x + dx), a0, z0],
      C = [s * x, b0, z0],
      D = [s * x, b1, z1],
      w = z1 - z0,
      h = (b0 + b1 - a0 - a1) / 2,
      uv = vert ? [0, 0, 0, w, h, w, h, 0] : null;
    s > 0 ? g.quad(A, B, C, D, !!dx, uv) : g.quad(B, A, D, C, !!dx, uv);
  },
  flat(g, x0, x1, y, z0, z1, up = 1) {
    const a = Math.min(x0, x1),
      b = Math.max(x0, x1);
    up > 0 ? g.quad([a, y, z1], [b, y, z1], [b, y, z0], [a, y, z0]) : g.quad([a, y, z0], [b, y, z0], [b, y, z1], [a, y, z1]);
  },
  /* 开着的窗里看进去的一间小舱 */
  nook(g, s, x, z0, z1, y0, y1, dp = 1.15) {
    const x0 = x - dp,
      a = Math.min(s * x0, s * x),
      b = Math.max(s * x0, s * x);
    g.slot(SL.LIT).tex(TX.plank).col([0.4, 0.3, 0.2]);
    this.wall(g, s, x0, z0, z1, y0, y0, y1, y1, 1);
    g.col([0.46, 0.35, 0.23]);
    this.flat(g, a, b, y0, z0, z1);
    g.col([0.24, 0.18, 0.12]);
    this.flat(g, a, b, y1, z0, z1, -1);
    g.col([0.35, 0.26, 0.17]);
    g.quad([a, y0, z0], [b, y0, z0], [b, y1, z0], [a, y1, z0]);
    g.quad([b, y0, z1], [a, y0, z1], [a, y1, z1], [b, y1, z1]);
  },
  /* 弧顶席棚：w 半宽、y 檐高（都按 0→1 给），h 拱高，post 立柱的 z，foot 柱脚高 */
  tilt(g, S, o) {
    const n = NF(10, 6, 3),
      m = NF(6, 3, 2),
      { z0, z1, h } = o,
      f = z => (z - z0) / (z1 - z0),
      row = (z, d = 0) => {
        const W = o.w(f(z)),
          Y = o.y(f(z)),
          R = [];
        for (let i = 0; i <= n; i++) {
          const u = -1 + (2 * i) / n;
          R.push([u * W, Y + h * (1 - u * u) - d, z]);
        }
        return R;
      },
      Z = [];
    for (let i = 0; i <= m; i++) Z.push(lerp(z0, z1, i / m));
    g.slot(o.slot || SL.LIT)
      .tex(o.tex || TX.mat)
      .col(o.col);
    g.loft(
      Z.map(z => row(z)),
      false,
      0,
      true,
      (i, j, u, v, p) => [p[0], p[2]]
    );
    g.col(o.col.map(c => c * 0.5));
    g.loft(
      Z.map(z => row(z, 0.05)),
      false,
      0,
      false,
      (i, j, u, v, p) => [p[0], p[2]]
    );
    g.slot(SL.LIT).tex(TX.wood).col([0.56, 0.43, 0.28]);
    const k = NF(5, 4, 3);
    for (const z of [z0, z1]) g.tube(row(z, 0.02), 0.04, k, 3);
    for (const s of [1, -1])
      g.tube(
        Z.map(z => [s * o.w(f(z)), o.y(f(z)), z]),
        0.036,
        k,
        3
      );
    if (LV === 2) {
      for (const u of [-0.5, 0, 0.5])
        g.tube(
          Z.map(z => [u * o.w(f(z)), o.y(f(z)) + h * (1 - u * u) + 0.015, z]),
          0.018,
          4,
          0
        );
      const q = Math.max(2, Math.round((z1 - z0) / 0.7));
      for (let i = 1; i < q; i++) g.tube(row(lerp(z0, z1, i / q), -0.015), 0.016, 4, 0);
    }
    g.col([0.5, 0.37, 0.235]);
    for (const z of o.post || []) {
      const W = o.w(f(z)) * 0.93,
        y = o.y(f(z)) + h * 0.135 - 0.03;
      for (const s of [1, -1]) g.beam(s * W, o.foot ? o.foot(W, z) : S.deck(z) - 0.02, z, s * W, y, z, 0.09, 0.09, 48);
      if (LV) g.beam(-W, y - 0.03, z, W, y - 0.03, z, 0.06, 0.08);
    }
  },
  /* 弧形的厚木板（舱口的卷棚边） */
  bow(g, z, w, y, h, th, d) {
    const n = NF(12, 8, 5),
      R = [];
    for (let i = 0; i <= n; i++) {
      const u = -1 + (2 * i) / n,
        Y = y + h * (1 - u * u),
        X = u * w;
      R.push([
        [X, Y, z - d],
        [X, Y, z + d],
        [X * (1 + th * 0.35), Y + th, z + d],
        [X * (1 + th * 0.35), Y + th, z - d]
      ]);
    }
    g.loft(R, true, 3, true, (i, j, u, v, p) => [p[0], p[1] + p[2]]);
  },
  roll(g, x, y, z0, z1, r, c = [0.52, 0.46, 0.35]) {
    g.slot(SL.LIT).tex(TX.mat).col(c);
    g.rod([x, y, z0], [x, y, z1], r, r, NF(10, 7, 5), 3);
    if (LV < 2) return;
    g.tex(TX.plain).col(ROPEC);
    for (const t of [0.12, 0.5, 0.88]) {
      const P = [];
      for (let i = 0; i <= 10; i++) {
        const a = (i / 10) * TAU;
        P.push([x + Math.cos(a) * (r + 0.01), y + Math.sin(a) * (r + 0.01), lerp(z0, z1, t)]);
      }
      g.tube(P, 0.018, 4, 0);
    }
    for (const [z, s] of [
      [z0 - 0.006, -1],
      [z1 + 0.006, 1]
    ])
      for (const q of [0.72, 0.4]) {
        const P = [];
        for (let i = 0; i <= 9; i++) {
          const a = (i / 9) * TAU;
          P.push([x + Math.cos(a) * r * q, y + Math.sin(a) * r * q, z + s * 0.004]);
        }
        g.col([0.3, 0.23, 0.15]).tube(P, 0.012, 3, 0);
      }
  },
  coil(g, x, y, z, r, k = 3) {
    if (!LV) return;
    g.slot(SL.LIT).tex(TX.straw).col([0.64, 0.52, 0.33]);
    if (LV < 2) {
      g.push().tr(x, y, z);
      g.lathe(
        [
          [r * 1.12, 0],
          [r * 1.12, 0.07 * k],
          [r * 0.7, 0.07 * k],
          [r * 0.62, 0]
        ],
        7
      );
      g.pop();
      return;
    }
    for (let i = 0; i < k; i++) {
      const P = [],
        q = r - i * 0.03;
      for (let j = 0; j <= 12; j++) {
        const a = (j / 12) * TAU;
        P.push([x + Math.cos(a) * q, y + 0.045 + i * 0.072, z + Math.sin(a) * q]);
      }
      g.tube(P, 0.043, 4, 0);
    }
  },
  basket(g, x, y, z, r, h, c = [0.66, 0.53, 0.34]) {
    if (!LV) return;
    g.slot(SL.LIT).tex(TX.basket).col(c);
    g.push().tr(x, y, z);
    g.lathe(
      [
        [r * 0.78, 0],
        [r, h * 0.5],
        [r * 0.92, h],
        [r * 0.6, h * 1.14],
        [0.02, h * 1.2]
      ],
      NF(9, 6, 4)
    );
    g.pop();
  },
  jar(g, x, y, z, r, h, c = [0.36, 0.27, 0.19]) {
    if (!LV) return;
    g.slot(SL.LIT).tex(TX.plain).col(c);
    g.push().tr(x, y, z);
    g.lathe(
      [
        [r * 0.62, 0],
        [r, h * 0.55],
        [r * 0.8, h * 0.86],
        [r * 0.5, h * 0.92],
        [r * 0.56, h],
        [0.02, h * 0.98]
      ],
      NF(9, 6, 4)
    );
    g.pop();
  },
  /* 行灶和茶瓶 */
  stove(g, x, y, z) {
    if (!LV) return;
    g.slot(SL.LIT).tex(TX.stone).col([0.6, 0.52, 0.42]);
    g.push().tr(x, y, z);
    g.lathe(
      [
        [0.2, 0],
        [0.22, 0.3],
        [0.17, 0.34],
        [0.02, 0.33]
      ],
      NF(8, 6, 4)
    );
    g.tex(TX.plain).col([0.34, 0.3, 0.26]);
    g.lathe(
      [
        [0.1, 0.34],
        [0.17, 0.44],
        [0.11, 0.54],
        [0.05, 0.58],
        [0.01, 0.6]
      ],
      NF(8, 6, 4)
    );
    if (LV === 2) g.rod([0.13, 0.44, 0], [0.27, 0.53, 0], 0.022, 0.014, 4, 2);
    g.pop();
  },
  ladder(g, x0, y0, x1, y1, z) {
    g.slot(SL.LIT).tex(TX.wood).col([0.62, 0.48, 0.3]);
    for (const d of [-0.18, 0.18]) g.rod([x0, y0, z + d], [x1, y1, z + d], 0.032, 0.028, NF(5, 3, 3), 3);
    if (LV === 2)
      for (let i = 1; i < 8; i++) {
        const t = i / 8;
        g.rod([lerp(x0, x1, t), lerp(y0, y1, t), z - 0.2], [lerp(x0, x1, t), lerp(y0, y1, t), z + 0.2], 0.02, 0.02, 4, 0);
      }
  },
  /* 短檐：自壁顶斜出去的一溜条板，up=1 时撑平 */
  awning(g, s, x, z0, z1, y0, y1, col, up = 0) {
    const w = up ? 0.6 : 0.46,
      d = up ? -0.03 : 0.27,
      q = y => [y[1] - d, y[0] - d, y[0], y[1]],
      b = q([y0, y1]),
      X0 = s * (x + 0.03),
      X1 = s * (x + w);
    const A = [X1, b[0], z1],
      B = [X1, b[1], z0],
      C = [X0, b[2], z0],
      D = [X0, b[3], z1],
      L = z1 - z0,
      uv = s > 0 ? [0, 0, L, 0, L, w, 0, w] : [L, 0, 0, 0, 0, w, L, w];
    g.slot(SL.LIT).tex(TX.reed).col(col);
    s > 0 ? g.quad(A, B, C, D, true, uv) : g.quad(B, A, D, C, true, uv);
    if (!LV) return;
    g.tex(TX.wood).col([0.5, 0.38, 0.25]);
    g.beam(X1, b[1], z0, X1, b[0], z1, 0.05, 0.05);
    if (LV < 2) return;
    const m = Math.max(2, Math.round(L / 0.42));
    for (let i = 0; i <= m; i++) {
      const t = i / m,
        z = lerp(z0 + 0.02, z1 - 0.02, t);
      g.beam(X0, lerp(b[2], b[3], t) + 0.02, z, X1, lerp(b[1], b[0], t) + 0.02, z, 0.035, 0.03);
    }
    if (up)
      for (const z of [z0 + 0.12, z1 - 0.12])
        g.rod([s * (x + 0.05), lerp(y0, y1, 0.5) - 0.75, z], [X1, lerp(b[1], b[0], 0.5) - 0.03, z], 0.018, 0.018, 4, 0);
  },
  /* 撑出来的窗板：上边不动，下边外张 */
  shutter(g, s, x, z0, z1, y0, y1, a) {
    const h = y1 - y0,
      dx = Math.sin(a) * h + 0.03,
      yb = y1 - Math.cos(a) * h;
    g.slot(SL.LIT).tex(TX.plank).col([0.8, 0.63, 0.43]);
    this.wall(g, s, x + 0.03, z0, z1, yb, yb, y1, y1, 1, dx);
    if (LV < 2) return;
    g.tex(TX.wood).col([0.5, 0.37, 0.24]);
    for (const t of [0.12, 0.86]) {
      const X = s * (x + 0.05 + dx * (1 - t)),
        y = lerp(yb, y1, t);
      g.beam(X, y, z0 + 0.03, X, y, z1 - 0.03, 0.03, 0.06);
    }
    if (a > 0.15) g.rod([s * (x + 0.02), yb + 0.05, (z0 + z1) / 2], [s * (x + 0.03 + dx), yb + 0.03, (z0 + z1) / 2], 0.016, 0.016, 4, 0);
  },
  /* 蓑衣：三层草披，挂起来像半把扇子 */
  cape(g, s, x, y, z, r) {
    const n = LV === 2 ? 14 : 7;
    g.slot(SL.LIT).tex(TX.straw);
    for (let i = 0; i < (LV === 2 ? 3 : 1); i++) {
      const q = r * (1 - 0.27 * i),
        X = s * (x + 0.02 * i);
      g.col([0.74 - 0.06 * i, 0.61 - 0.06 * i, 0.4 - 0.05 * i]);
      for (const f of [1, -1]) {
        const c = g.v(X, y, z, f, 0.2, 0, 0, 0);
        let p = -1;
        for (let k = 0; k <= n; k++) {
          const a = PI + (PI * k) / n,
            R = q * (k & 1 ? 0.92 : 1),
            v = g.v(X, y + Math.sin(a) * R, z + Math.cos(a) * R * 0.86, f, 0.2, 0, Math.cos(a) * R, Math.sin(a) * R);
          if (k) f > 0 ? g.t(c, v, p) : g.t(c, p, v);
          p = v;
        }
      }
    }
  },
  /* 龟背舱：木板顺长拼成拱顶 */
  hump(g, z0, z1, w, y0, rise, net) {
    const n = NF(14, 9, 5),
      m = NF(5, 3, 1),
      p = (t, z, d = 0) => [Math.cos(t) * (w + d), y0 + Math.pow(Math.max(0, Math.sin(t)), 0.72) * (rise + d), z],
      F = z => {
        const o = [];
        for (let i = 0; i <= n; i++) o.push(p((PI * i) / n, z));
        return o;
      },
      Z = [];
    for (let i = 0; i <= m; i++) Z.push(lerp(z0, z1, i / m));
    g.slot(SL.TOP).tex(TX.hull).col([1, 0.98, 0.95]);
    g.loft(Z.map(F), false, 0, false, (i, j, u, v, q) => [q[2], u * 0.8]);
    for (const [z, e] of [
      [z0, -1],
      [z1, 1]
    ]) {
      const R = F(z);
      g.col([0.74, 0.7, 0.66]);
      for (let i = 0; i < n; i++) {
        const a = [R[i][0], y0, z],
          b = [R[i + 1][0], y0, z];
        e > 0 ? g.quad(b, a, R[i], R[i + 1]) : g.quad(a, b, R[i + 1], R[i]);
      }
    }
    g.slot(SL.LIT).tex(TX.wood).col([0.56, 0.42, 0.27]);
    for (const z of [z0 + 0.03, z1 - 0.03]) g.tube(F(z), 0.05, NF(5, 4, 3), 3);
    if (LV === 2 && net) {
      // 罩在上面的绳网
      g.tex(TX.plain).col([0.46, 0.35, 0.21]);
      const q = Math.round((z1 - z0) / 0.62);
      for (const s of [1, -1])
        for (let i = -2; i <= q + 2; i++) {
          const P = [];
          for (let k = 0; k <= 12; k++) {
            const t = PI * lerp(0.07, 0.93, k / 12),
              z = z0 + i * 0.62 + (s > 0 ? k : 12 - k) * 0.12 - 0.72;
            if (z > z0 + 0.04 && z < z1 - 0.12) P.push(p(t, z, 0.014));
          }
          if (P.length > 2) g.tube(P, 0.013, 3, 0);
        }
    }
    return p;
  },
  /* 贴在拱背上的一块：开口、盖布 */
  patch(g, p, t0, t1, z0, z1, d, slot, tex, col) {
    const n = NF(5, 3, 2),
      R = z => {
        const o = [];
        for (let i = 0; i <= n; i++) o.push(p(PI * lerp(t0, t1, i / n), z, d));
        return o;
      };
    g.slot(slot).tex(tex).col(col);
    g.loft([R(z0), R(z1)], false, 0, false, (i, j, u, v, q) => [q[2], u]);
  }
};
const SLATE = [0.52, 0.51, 0.47],
  REEDC = [0.68, 0.57, 0.42];
const BoatGeo = {
  /* 客船（分图 6、7）：长舱分间，方头立柱托着顶上的栏，檐下一溜短檐；尾上弧顶棚，头上卷棚。
   * v=0 格窗，开着的窗里摆着桌子；v=1 通身板壁，留一扇小窗 */
  ke(hi, v = 0) {
    const S = BoatSpec.ke,
      g = new Geo(9000);
    boatHull(g, S, hi);
    const [z0, z1] = S.cabin,
      hw = 1.78,
      y0 = S.deck(0) - 0.02,
      ys = y0 + 0.62,
      yt = z => 2.42 + S.sh(z),
      W = [0.75, 0.605, 0.42],
      F = [0.56, 0.415, 0.27],
      aw = v ? REEDC : SLATE;
    const P = [z0, -3.1, -0.6, 1.28, 1.92, z1],
      K = v ? ['plank', 'head', 'plank', 'plank', 'shut'] : ['bars', 'open', 'lat', 'plank', 'shut'];
    for (const s of [1, -1]) {
      if (!LV) {
        g.slot(SL.LIT).tex(TX.plank).col(W);
        Rig.wall(g, s, hw, z0, z1, y0, y0, ys, ys);
        g.tex(v ? TX.plank : TX.lattice).col(v ? W : [0.8, 0.68, 0.47]);
        Rig.wall(g, s, hw, z0, z1, ys, ys, yt(z0), yt(z1), v);
        Rig.awning(g, s, hw, z0, z1, yt(z0) - 0.02, yt(z1) - 0.02, aw);
        g.tex(TX.wood).col(F);
        g.beam(s * (hw + 0.06), yt(z0) + 0.44, z0 - 0.4, s * (hw + 0.06), yt(0) + 0.44, 0, 0.1, 0.12, 48);
        g.beam(s * (hw + 0.06), yt(0) + 0.44, 0, s * (hw + 0.06), yt(z1) + 0.44, z1 + 0.4, 0.1, 0.12, 48);
        for (const z of [z0, -0.6, z1]) g.beam(s * (hw + 0.05), y0, z, s * (hw + 0.05), yt(z) + 0.74, z, 0.16, 0.18, 16);
        continue;
      }
      for (let i = 0; i < 5; i++) {
        const a = P[i],
          b = P[i + 1],
          k = K[i],
          ya = yt(a),
          yb = yt(b),
          mid = (a + b) / 2;
        const low = (c, d) => {
          // 窗下的矮板，嵌一排小壸门
          g.slot(SL.LIT).tex(TX.plank).col(W);
          Rig.wall(g, s, hw, c, d, y0, y0, ys, ys);
          g.tex(TX.wood).col(F);
          g.beam(s * (hw + 0.03), ys, c, s * (hw + 0.03), ys, d, 0.09, 0.08, 48);
          if (LV < 2) return;
          g.beam(s * (hw + 0.02), y0 + 0.14, c, s * (hw + 0.02), y0 + 0.14, d, 0.04, 0.05, 48);
          const m = Math.max(2, Math.round((d - c) / 0.42));
          g.tex(TX.plain).col([0.3, 0.22, 0.145]);
          for (let q = 0; q < m; q++) {
            const z = lerp(c, d, (q + 0.5) / m),
              X = s * (hw + 0.012),
              R = [
                [X, y0 + 0.22, z + s * 0.13],
                [X, y0 + 0.22, z - s * 0.13],
                [X, y0 + 0.4, z - s * 0.13],
                [X, y0 + 0.52, z],
                [X, y0 + 0.4, z + s * 0.13]
              ];
            g.quad(R[0], R[1], R[2], R[4]);
            g.tri(R[4], R[2], R[3]);
          }
        };
        if (k === 'plank' || k === 'shut') {
          g.slot(SL.LIT)
            .tex(TX.plank)
            .col(k === 'shut' ? [0.3, 0.22, 0.15] : W);
          Rig.wall(g, s, hw, a, b, y0, y0, ya, yb, 1);
          if (k === 'shut') {
            const m = 3;
            for (let q = 0; q < m; q++)
              Rig.shutter(
                g,
                s,
                hw,
                lerp(a + 0.12, b - 0.06, q / m) + 0.02,
                lerp(a + 0.12, b - 0.06, (q + 1) / m) - 0.02,
                y0 + 0.08,
                lerp(ya, yb, (q + 0.5) / m) - 0.08,
                (v ? [0.05, 0.17, 0.09] : [0.15, 0.06, 0.18])[s > 0 ? q : 2 - q]
              );
          } else if (LV === 2) {
            g.tex(TX.wood).col(F);
            const m = Math.round((b - a) / 0.62);
            for (let q = 1; q < m; q++) {
              const z = lerp(a, b, q / m);
              g.beam(s * (hw + 0.02), y0, z, s * (hw + 0.02), lerp(ya, yb, q / m), z, 0.05, 0.05, 48);
            }
          }
        } else if (k === 'open') {
          low(a, b);
          Rig.nook(g, s, hw - 0.01, a, b, y0 - 0.25, Math.min(ya, yb) - 0.05);
          g.tex(TX.plank).col([0.62, 0.47, 0.31]);
          const x = s * (hw - 0.62),
            y = y0 - 0.25;
          g.box(x, y + 0.6, mid + 0.55, 0.62, 0.06, 0.9);
          for (const d of [0.18, 0.92]) g.box(x, y, mid + d, 0.5, 0.6, 0.06, 3);
          g.box(x, y + 0.38, mid - 0.32, 0.5, 0.05, 0.36);
          g.box(x, y, mid - 0.32, 0.36, 0.38, 0.05, 3);
          Rig.jar(g, x + 0.1, y + 0.66, mid + 0.5, 0.085, 0.2);
          g.slot(SL.LIT).tex(TX.wood).col(F);
          for (const z of [mid - 0.06, lerp(a, b, 0.76)])
            g.beam(s * (hw + 0.01), ys, z, s * (hw + 0.01), lerp(ya, yb, 0.5), z, 0.07, 0.07, 48);
        } else if (k === 'head') {
          // 板壁当中一扇小窗，窗板朝里支开
          const c = mid - 0.55,
            d = mid + 0.55,
            yh = y0 + 1.42;
          g.slot(SL.LIT).tex(TX.plank).col(W);
          Rig.wall(g, s, hw, a, c, y0, y0, ya, lerp(ya, yb, 0.3), 1);
          Rig.wall(g, s, hw, d, b, y0, y0, lerp(ya, yb, 0.7), yb, 1);
          Rig.wall(g, s, hw, c, d, y0, y0, y0 + 0.42, y0 + 0.42, 1);
          Rig.wall(g, s, hw, c, d, yh, yh, lerp(ya, yb, 0.3), lerp(ya, yb, 0.7), 1);
          Rig.nook(g, s, hw - 0.01, c, d, y0 - 0.25, yh);
          g.tex(TX.wood).col(F);
          for (const z of [c, d]) g.beam(s * (hw + 0.02), y0 + 0.4, z, s * (hw + 0.02), yh + 0.03, z, 0.07, 0.07, 48);
          for (const y of [y0 + 0.42, yh]) g.beam(s * (hw + 0.03), y, c - 0.04, s * (hw + 0.03), y, d + 0.04, 0.08, 0.07, 48);
        } else {
          low(a, b);
          g.slot(SL.LIT)
            .tex(k === 'bars' ? TX.mullion : TX.lattice)
            .col([0.8, 0.68, 0.47]);
          Rig.wall(g, s, hw, a, b, ys, ys, ya, yb);
          g.tex(TX.wood).col(F);
          for (const t of [1 / 3, 2 / 3]) {
            const z = lerp(a, b, t);
            g.beam(s * (hw + 0.01), ys, z, s * (hw + 0.01), lerp(ya, yb, t), z, 0.06, 0.07, 48);
          }
        }
        g.slot(SL.LIT).tex(TX.wood).col(F);
        g.beam(s * (hw + 0.02), ya - 0.04, a, s * (hw + 0.02), yb - 0.04, b, 0.09, 0.1, 48);
        // 顶上两道栏，中间垫着小木块
        const X = s * (hw + 0.06),
          e0 = i ? 0 : 0.38,
          e1 = i < 4 ? 0 : 0.38;
        g.beam(X, ya + 0.08, a - e0, X, yb + 0.08, b + e1, 0.1, 0.1);
        g.beam(X, ya + 0.44, a - e0, X, yb + 0.44, b + e1, 0.09, 0.1);
        if (LV === 2 && b - a > 1) {
          const m = Math.round((b - a) / 0.6);
          for (let q = 1; q < m; q++) g.box(X, lerp(ya, yb, q / m) + 0.13, lerp(a, b, q / m), 0.07, 0.27, 0.11, 3);
        }
        if (i !== 3) Rig.awning(g, s, hw, a + 0.1, b - 0.1, ya - 0.02, yb - 0.02, aw, k === 'lat' || (v && i === 2) ? 1 : 0);
      }
      g.slot(SL.LIT).tex(TX.wood).col([0.64, 0.49, 0.32]);
      for (const z of P) {
        const X = s * (hw + 0.06);
        g.beam(X, S.deck(z), z, X, yt(z) + 0.72, z, 0.15, 0.17, 16);
        if (LV === 2) g.box(X, yt(z) + 0.72, z, 0.22, 0.09, 0.25);
      }
    }
    g.slot(SL.LIT).tex(TX.plank).col([0.58, 0.44, 0.29]);
    for (const e of [1, -1]) {
      const z = e > 0 ? z1 : z0,
        y = yt(z),
        w = (y - y0) * 1,
        Q = [
          [-hw, y0, z],
          [hw, y0, z],
          [hw, y, z],
          [-hw, y, z]
        ],
        uv = [0, 0, 0, 2 * hw, w, 2 * hw, w, 0];
      e > 0 ? g.quad(...Q, false, uv) : g.quad(Q[1], Q[0], Q[3], Q[2], false, uv);
      const n = NF(8, 5, 3);
      for (let i = 0; i < n; i++) {
        const a = -1 + (2 * i) / n,
          b = -1 + (2 * (i + 1)) / n,
          q = [
            [a * hw, y, z],
            [b * hw, y, z],
            [b * hw, y + 0.6 * (1 - b * b), z],
            [a * hw, y + 0.6 * (1 - a * a), z]
          ];
        e > 0 ? g.quad(...q) : g.quad(q[1], q[0], q[3], q[2]);
      }
      if (LV) {
        g.tex(TX.cloth).col([0.4, 0.43, 0.43]);
        const d = z + e * 0.03,
          c = [
            [-0.55, y0 + 0.05, d],
            [0.55, y0 + 0.05, d],
            [0.55, 2.3, d],
            [-0.55, 2.3, d]
          ];
        e > 0 ? g.quad(...c) : g.quad(c[1], c[0], c[3], c[2]);
        g.tex(TX.wood).col(F);
        for (const s of [1, -1]) g.beam(s * 0.6, y0, d, s * 0.6, 2.36, d, 0.09, 0.07, 48);
        g.beam(-0.66, 2.36, d, 0.66, 2.36, d, 0.08, 0.1);
        g.tex(TX.plank).col([0.58, 0.44, 0.29]);
      }
    }
    // 舱顶：席子上压着竹竿，随船身两头微翘
    const n = NF(12, 7, 4),
      m = NF(6, 4, 2),
      zz = [];
    for (let i = 0; i <= m; i++) zz.push(lerp(z0 - 0.12, z1 + 0.12, i / m));
    const R = (z, d) => {
      const o = [];
      for (let i = 0; i <= n; i++) {
        const x = -1 + (2 * i) / n;
        o.push([x * (hw + 0.08), yt(z) + 0.6 * (1 - x * x) - d, z]);
      }
      return o;
    };
    g.slot(SL.BOT).tex(TX.mat).col([0.94, 0.92, 0.88]);
    g.loft(
      zz.map(z => R(z, 0)),
      false,
      0,
      true,
      (i, j, u, v, p) => [p[0], p[2]]
    );
    g.slot(SL.LIT).tex(TX.wood).col([0.58, 0.45, 0.29]);
    if (LV) {
      for (const x of [-0.62, -0.22, 0.22, 0.62])
        g.tube(
          zz.map(z => [x * (hw + 0.06), yt(z) + 0.02 + 0.6 * (1 - x * x), z]),
          0.026,
          4,
          0
        );
      const q = NF(8, 4, 0);
      for (let i = 0; i <= q; i++) g.tube(R(lerp(zz[0], zz[m], i / q), -0.02), i % q ? 0.02 : 0.04, 4, 3);
    }
    // 顶上的东西：放倒的桅要从当中落下来，所以都靠边堆
    const on = (x, z) => S.roof(x, z) - 0.05;
    Rig.roll(g, -1.3, on(-1.3, -3.8) + 0.2, -4.8, -2.7, 0.2);
    if (LV) {
      Rig.basket(g, 1.3, on(1.3, -3.3), -3.32, 0.25, 0.34);
      Rig.basket(g, 1.27, on(1.27, -2.7), -2.74, 0.22, 0.3, [0.58, 0.46, 0.3]);
      Rig.coil(g, -0.1, on(0, 2.75), 2.75, 0.3);
      g.slot(SL.LIT).tex(TX.plank).col([0.68, 0.54, 0.36]);
      for (let i = 0; i < 4; i++) {
        g.push()
          .tr(-1.2 + i * 0.05, on(-1.2, 3) + 0.05 * i, 3.0 + (i & 1) * 0.12)
          .ry(0.05 * (i - 1.5));
        g.box(0, 0, 0, 0.32, 0.045, 1.9 - i * 0.12);
        g.pop();
      }
    }
    if (v) {
      Rig.roll(g, 1.32, on(1.32, 3) + 0.19, 1.95, 4.3, 0.19, [0.46, 0.42, 0.34]);
      if (LV) {
        Rig.jar(g, -1.22, on(-1.22, -2.3), -2.35, 0.17, 0.36);
        Rig.basket(g, 0.35, on(0.35, 3.6), 3.6, 0.26, 0.26, [0.7, 0.58, 0.38]);
      }
    } else Rig.roll(g, 1.32, on(1.32, 3.2) + 0.15, 2.3, 3.9, 0.15, [0.62, 0.53, 0.37]);
    if (LV) Rig.ladder(g, 2.12, S.deck(1) + 0.01, 1.92, yt(1) + 0.72, 1.02);
    // 头上的卷棚
    Rig.tilt(g, S, {
      z0: z1 - 0.04,
      z1: 5.62,
      h: 0.6,
      w: f => 1.86 - 0.22 * f,
      y: f => yt(z1) + 0.02 - 0.1 * f,
      col: v ? [0.5, 0.45, 0.35] : [0.4, 0.42, 0.42],
      tex: v ? TX.mat : TX.cloth
    });
    g.slot(SL.LIT).tex(TX.wood).col([0.74, 0.6, 0.41]);
    Rig.bow(g, 5.62, 1.62, yt(z1) - 0.12, 0.6, 0.17, 0.045);
    if (LV === 2) {
      g.tex(TX.plain).col([0.3, 0.22, 0.14]);
      for (let i = 0; i < 9; i++) {
        const u = -0.88 + 0.22 * i;
        g.box(u * 1.66, yt(z1) - 0.07 + 0.6 * (1 - u * u), 5.67, 0.05, 0.05, 0.02);
      }
      // 棚下垂着的短帘
      g.tex(TX.cloth).col(v ? [0.46, 0.33, 0.24] : [0.36, 0.39, 0.4]);
      for (let i = 0; i < 6; i++) {
        const a = -1 + i / 3,
          b = a + 1 / 3,
          Y = u => yt(z1) - 0.12 + 0.6 * (1 - u * u);
        g.quad([a * 1.5, Y(a) - 0.24, 5.6], [b * 1.5, Y(b) - 0.24, 5.6], [b * 1.5, Y(b) + 0.02, 5.6], [a * 1.5, Y(a) + 0.02, 5.6], true);
      }
    }
    // 尾棚：越往船尾越翘
    Rig.tilt(g, S, {
      z0: -9.4,
      z1: v ? -5.75 : -6.05,
      h: 0.46,
      w: f => 1.6 - 0.42 * (1 - f) * (1 - f),
      y: f => 3.06 + 0.58 * Math.pow(1 - f, 1.6),
      col: v ? [0.5, 0.46, 0.38] : [0.46, 0.45, 0.42],
      post: v ? [-8.75, -7.3, -6.0] : [-8.75, -6.3]
    });
    Rig.coil(g, 0.15, 3.58, -7.6, 0.34);
    if (v && LV) {
      // 棚边挂着的蓑衣
      Rig.cape(g, 1, 1.55, 3.27, -8.05, 0.62);
      Rig.cape(g, -1, 1.58, 3.13, -6.75, 0.66);
      Rig.cape(g, -1, 1.53, 3.27, -8.0, 0.56);
      Rig.stove(g, -0.32, S.deck(-5.95), -5.95);
      Rig.jar(g, 1.1, S.deck(-7.9), -7.9, 0.2, 0.46);
    }
    this._gear(g, S, hi);
    this._mast(g, S, hi);
    this._rudder(g, S, hi);
    this._stern(g, S, 1);
    this._scull(g, S, hi, 3, -1);
    this._scull(g, S, hi, 4, 1);
    return g;
  },
  ke2(hi) {
    return this.ke(hi, 1);
  },
  /* 漕船（分图 5、6）：船身肥，货舱是木板拼的龟背，外罩绳网；席篷盖舱口，尾上一张弧棚。
   * v=1 舱背矮些，侧面开着货口，半腰架一张席棚 */
  cao(hi, v = 0) {
    const S = BoatSpec.cao,
      g = new Geo(9000);
    boatHull(g, S, hi, !v);
    const [dw, dy, dr] = S.dome;
    let p;
    if (!v) {
      p = Rig.hump(g, -4.2, 1.35, dw, dy, dr, 1);
      matArch(g, hi, 1.25, 3.75, dw + 0.06, dy, dr + 0.07, 1.02);
      if (LV) {
        // 舱口里堆着的货
        g.slot(SL.LIT).tex(TX.goods).col([0.66, 0.54, 0.38]);
        for (const [x, y, z] of [
          [-0.7, 0, 2.2],
          [0.75, 0, 2.3],
          [0.05, 0, 1.75],
          [-0.35, 0.34, 1.9],
          [0.45, 0.34, 1.95]
        ])
          g.ball(x, dy + 0.12 + y, z, 0.46, 0.24, 0.34, NF(8, 6, 4), NF(5, 4, 3));
        Rig.coil(g, 0.95, S.roof(0.95, 0.4) - 0.04, 0.4, 0.26, 2);
        Rig.roll(g, -0.95, S.roof(-0.95, 0) + 0.12, -0.6, 1.0, 0.16);
      }
    } else {
      const r2 = 1.24;
      p = Rig.hump(g, -4.0, 3.5, dw, dy - 0.05, r2, 0);
      const top = x => dy - 0.05 + r2 * Math.pow(1 - (x * x) / (dw * dw), 0.36);
      if (LV) {
        // 横勒的绳，一段一盘
        g.slot(SL.LIT).tex(TX.plain).col(ROPEC);
        for (const z of LV === 2 ? [-1.75, -1.5, 0.5, 0.75, 1.0, 1.25, 1.75] : [-1.6, 1.0]) {
          const P = [];
          for (let i = 0; i <= 12; i++) P.push(p(PI * lerp(0.02, 0.98, i / 12), z, 0.015));
          g.tube(P, 0.02, 4, 0);
        }
        for (const [a, b] of [
          [0.05, 0.3],
          [0.7, 0.95]
        ]) {
          Rig.patch(g, p, a, b, -3.6, -2.2, 0.012, SL.LIT, TX.plain, [0.24, 0.175, 0.12]);
          Rig.patch(g, p, a, b, 2.1, 3.2, 0.012, SL.LIT, TX.plain, [0.24, 0.175, 0.12]);
          const u = a < 0.5;
          Rig.patch(g, p, u ? 0.17 : 0.68, u ? 0.32 : 0.83, -3.66, -2.14, 0.05, SL.LIT, TX.cloth, [0.46, 0.31, 0.22]);
        }
        for (const s of [1, -1]) {
          // 支起来的舱口盖
          const q = p(PI * 0.32, 0, 0.03),
            X0 = q[0] * s,
            X1 = X0 + s * 0.78,
            y = q[1],
            A = [
              [X1, y + 0.02, 3.24],
              [X1, y + 0.02, 2.06],
              [X0, y + 0.16, 2.06],
              [X0, y + 0.16, 3.24]
            ],
            uv = [0, 0, 0, 1.18, 0.8, 1.18, 0.8, 0];
          g.slot(SL.LIT).tex(TX.plank).col([0.68, 0.53, 0.36]);
          s > 0 ? g.quad(...A, true, uv) : g.quad(A[1], A[0], A[3], A[2], true, uv);
          g.tex(TX.wood).col([0.52, 0.39, 0.25]);
          for (const z of [2.12, 3.18]) {
            g.rod([X1 - s * 0.05, S.deck(z), z], [X1 - s * 0.05, y + 0.02, z], 0.026, 0.026, NF(5, 4, 3), 0);
            g.beam(X0, y + 0.18, z, X1, y + 0.04, z, 0.05, 0.04);
          }
        }
      }
      Rig.tilt(g, S, {
        z0: -1.35,
        z1: 1.6,
        h: 0.42,
        w: () => 1.5,
        y: f => 2.06 + 0.1 * Math.pow(2 * f - 1, 2),
        slot: SL.BOT,
        col: [0.96, 0.94, 0.9],
        post: [-1.15, 0.1, 1.4],
        foot: (x, z) => top(x) - 0.05
      });
      if (LV) {
        g.slot(SL.LIT).tex(TX.goods).col([0.66, 0.54, 0.38]);
        for (const [x, z] of [
          [-0.55, -0.6],
          [0.5, -0.7],
          [0, 0.75]
        ])
          g.ball(x, top(x) + 0.1, z, 0.44, 0.22, 0.34, NF(8, 6, 4), NF(5, 4, 3));
        Rig.coil(g, 0.0, top(0) - 0.02, 2.55, 0.32);
        Rig.coil(g, -0.75, top(0.75) - 0.04, 1.95, 0.24, 2);
      }
      for (const s of [1, -1]) Rig.roll(g, s * 0.98, top(0.98) + 0.17, -3.9, -1.55, 0.19, s > 0 ? [0.5, 0.45, 0.36] : [0.6, 0.52, 0.38]);
    }
    Rig.tilt(g, S, {
      z0: -8.15,
      z1: -5.6,
      h: 0.46,
      w: f => 1.55 - 0.34 * (1 - f) * (1 - f),
      y: f => 2.86 + 0.44 * Math.pow(1 - f, 1.6),
      slot: v ? SL.LIT : SL.BOT,
      col: v ? [0.5, 0.47, 0.4] : [0.86, 0.84, 0.8],
      post: [-7.6, -5.8]
    });
    Rig.coil(g, -0.1, 3.36, -6.8, 0.3);
    if (v) {
      Rig.stove(g, -0.32, S.deck(-5.12), -5.12);
      Rig.jar(g, 1.05, S.deck(-6.9), -6.9, 0.2, 0.44);
      Rig.basket(g, 0.75, S.deck(-7.2), -7.2, 0.2, 0.3);
    }
    this._gear(g, S, hi);
    this._mast(g, S, hi, v ? 1.0 : 0);
    this._rudder(g, S, hi);
    this._stern(g, S, 0);
    this._scull(g, S, hi, 3, -1);
    this._scull(g, S, hi, 4, 1);
    return g;
  },
  cao2(hi) {
    return this.cao(hi, 1);
  },
  /* 小篷船（分图 7、8）：一领拱席，前后各伸出一截；v=1 篷边晾着衣裳 */
  peng(hi, v = 0) {
    const S = BoatSpec.peng,
      g = new Geo(5000),
      [dw, dy, dr] = S.dome;
    boatHull(g, S, hi, !v);
    g.slot(SL.LIT).tex(TX.plank).col([0.62, 0.47, 0.31]);
    for (const s of [1, -1]) Rig.wall(g, s, dw + 0.02, -2.3, 1.45, S.deck(0) - 0.02, S.deck(0) - 0.02, dy + 0.2, dy + 0.2);
    matArch(g, hi, -1.7, 1.0, dw, dy, dr, 0.98);
    matArch(g, hi, 0.85, 1.75, dw + 0.05, dy, dr + 0.06, 1.05);
    matArch(g, hi, -2.55, -1.55, dw + 0.05, dy, dr + 0.06, 0.88);
    if (LV) {
      g.slot(SL.LIT).tex(TX.wood).col([0.6, 0.46, 0.29]);
      g.rod([-0.52, S.roof(-0.52, 0) + 0.07, -3.0], [-0.44, S.roof(-0.44, 0) + 0.1, 2.9], 0.04, 0.03, NF(6, 4, 3), 3); // 搁在篷上的篙
      g.rod([-0.64, S.roof(-0.64, 0) + 0.07, -2.7], [-0.6, S.roof(-0.6, 0) + 0.1, 3.2], 0.032, 0.026, NF(6, 4, 3), 3);
      g.tex(TX.goods).col([0.6, 0.48, 0.33]);
      g.box(0.42, S.deck(2.0), 2.05, 0.46, 0.32, 0.4);
      Rig.jar(g, 0.62, S.deck(-2.8), -2.85, 0.15, 0.32);
      Rig.basket(g, -0.62, S.deck(2.1), 2.1, 0.19, 0.24);
      Rig.coil(g, 0.35, S.deck(3.7), 3.72, 0.2, 2);
      for (const e of [1, -1])
        for (const s of [1, -1]) {
          // 船头船尾横木上的小桩头
          g.slot(SL.LIT).tex(TX.wood).col([0.5, 0.37, 0.24]);
          g.rod([s * 0.42, S.gun(e * 4.6) + 0.1, e * 4.6], [s * 0.42, S.gun(e * 4.6) + 0.34, e * 4.6], 0.05, 0.06, NF(6, 4, 3), 3);
        }
    }
    if (v && LV) {
      g.slot(SL.LIT).tex(TX.wood).col([0.62, 0.48, 0.3]);
      const C = [
        [0.86, 0.8, 0.68],
        [0.55, 0.58, 0.56],
        [0.84, 0.76, 0.62],
        [0.66, 0.52, 0.42]
      ];
      for (const s of [1, -1]) {
        g.slot(SL.LIT).tex(TX.wood).col([0.62, 0.48, 0.3]);
        g.rod([s * (dw + 0.2), dy + 1.02, -1.9], [s * (dw + 0.2), dy + 1.08, 1.7], 0.022, 0.022, 4, 3);
        for (const z of [-1.8, 1.6]) g.rod([s * (dw - 0.1), dy + 1.0, z], [s * (dw + 0.24), dy + 1.05, z], 0.02, 0.02, 4, 0);
        for (let i = 0; i < 4; i++) {
          const a = -1.7 + i * 0.84,
            q = NF(5, 3, 2),
            h = 0.62 - 0.1 * (i & 1),
            R = [0, 1].map(k => {
              const o = [];
              for (let j = 0; j <= q; j++)
                o.push([s * (dw + 0.21 + Math.sin(j * 1.9 + i) * 0.04 * k), dy + 1.05 - k * h, a + (j / q) * 0.7]);
              return o;
            });
          g.slot(SL.LIT)
            .tex(TX.cloth)
            .col(C[s > 0 ? i : 3 - i]);
          g.loft(R, false, 0, true, (i, j, u, v, p) => [p[2], p[1]]);
          g.loft(R, false, 0, false, (i, j, u, v, p) => [p[2], p[1]]);
        }
      }
    }
    this._rudder(g, S, hi, 0.62);
    this._scull(g, S, hi, 3, -1, 0.62);
    return g;
  },
  peng2(hi) {
    return this.peng(hi, 1);
  },
  shan(hi) {
    const S = BoatSpec.shan,
      g = new Geo(2000);
    boatHull(g, S, hi);
    g.slot(SL.LIT).tex(TX.plank).col([0.62, 0.47, 0.31]);
    for (const z of [-1.4, 0.9]) g.box(0, S.deck(z) + 0.16, z, 1.2, 0.05, 0.28);
    this._scull(g, S, hi, 3, -1, 0.52);
    return g;
  },
  /* 船头：绞关、缆圈、碇石；四角系缆的桩 */
  _gear(g, S, hi) {
    const l = S.L / 2,
      z = l * 0.7,
      y = S.deck(z);
    g.bone(0).slot(SL.LIT).tex(TX.wood).col([0.5, 0.36, 0.23]);
    for (const s of [1, -1]) g.box(s * 0.75, y, z, 0.16, 0.72, 0.22);
    g.push()
      .tr(0, y + 0.52, z)
      .rz(PI / 2);
    g.lathe(
      [
        [0.12, -0.72],
        [0.14, 0],
        [0.12, 0.72]
      ],
      NF(9, 6, 4)
    );
    g.pop();
    if (LV) {
      for (const s of [1, -1])
        for (const a of LV === 2 ? [0.3, 0.3 + PI / 2] : [0.3]) {
          const c = Math.cos(a) * 0.36,
            q = Math.sin(a) * 0.36;
          g.beam(s * 0.92, y + 0.52 - c, z - q, s * 0.92, y + 0.52 + c, z + q, 0.055, 0.055);
        }
      if (LV === 2) {
        g.tex(TX.straw).col([0.6, 0.48, 0.3]);
        g.push()
          .tr(0, y + 0.52, z)
          .rz(PI / 2);
        g.lathe(
          [
            [0.13, -0.42],
            [0.19, -0.38],
            [0.2, 0],
            [0.19, 0.38],
            [0.13, 0.42]
          ],
          9
        );
        g.pop();
      }
      Rig.coil(g, 0, S.deck(z + 0.8), z + 0.8, 0.26);
      g.slot(SL.LIT).tex(TX.stone).col([0.62, 0.56, 0.47]);
      g.box(0, S.deck(z + 1.5), z + 1.5, 0.46, 0.24, 0.3);
    }
    for (const e of [1, -1])
      for (const s of [1, -1]) {
        const zz = e * l * 0.8;
        g.tex(TX.wood).col([0.46, 0.33, 0.21]);
        g.rod([s * (S.hb(zz) - 0.16), S.deck(zz), zz], [s * (S.hb(zz) - 0.16), S.gun(zz) + 0.42, zz], 0.07, 0.06, NF(6, 4, 4), 3);
      }
  },
  /* 船尾：两侧伸出的翼板，夹着舵；大船再立一根弯头的缆柱 */
  _stern(g, S, hook) {
    const l = S.L / 2,
      b = S.hb(-l),
      y = S.gun(-l);
    g.bone(0).slot(SL.TOP).tex(TX.hull).col([0.94, 0.9, 0.86]);
    for (const s of [1, -1]) {
      const A = [s * b, y - 1.35, -l],
        B = [s * b, y + 0.02, -l],
        C = [s * (b - 0.14), y + 0.2, -l - 0.85],
        D = [s * (b - 0.14), y - 0.42, -l - 0.62];
      g.quad(A, B, C, D, true, [0, 0, 0, 1.4, 0.9, 1.5, 0.7, 0.9]);
      if (LV)
        g.tex(TX.wood)
          .col([0.86, 0.8, 0.74])
          .beam(B[0], B[1] + 0.02, B[2], C[0], C[1] + 0.02, C[2], 0.12, 0.1)
          .tex(TX.hull)
          .col([0.94, 0.9, 0.86]);
    }
    g.slot(SL.LIT).tex(TX.wood).col([0.52, 0.39, 0.25]);
    g.beam(-b + 0.1, y - 0.02, -l - 0.62, b - 0.1, y - 0.02, -l - 0.62, 0.11, 0.13);
    if (!hook || !LV) return;
    const P = [
      [1.02, y - 0.2, -l - 0.1],
      [1.04, y + 0.32, -l - 0.42],
      [1.06, y + 0.8, -l - 0.62],
      [1.06, y + 1.22, -l - 0.62],
      [1.05, y + 1.42, -l - 0.42]
    ];
    g.tube(LV === 2 ? catmull(P, 2) : P, [0.085, 0.08, 0.075, 0.07, 0.065, 0.06, 0.06, 0.06, 0.06], NF(6, 4, 3), 3);
    if (LV < 2) return;
    g.tex(TX.straw).col([0.62, 0.5, 0.31]);
    for (let k = 0; k < 3; k++) {
      const R = [];
      for (let i = 0; i <= 10; i++) {
        const a = (i / 10) * TAU;
        R.push([1.06 + Math.cos(a) * 0.17, y + 1.04 + Math.sin(a) * 0.21 - 0.04 * k, -l - 0.6 - 0.05 * k + Math.cos(a) * 0.05]);
      }
      g.tube(R, 0.032, 4, 0);
    }
  },
  _mast(g, S, hi, low = 0) {
    const M = S.mast,
      zr = S.cabin[0] + 0.3;
    g.bone(0).slot(SL.LIT).tex(TX.wood).col([0.52, 0.38, 0.24]);
    for (const s of [1, -1]) {
      g.beam(s * M.x, S.deck(M.z), M.z - 0.16, s * M.x, M.y + 0.22, M.z - 0.13, 0.13, 0.11);
      g.beam(s * M.x, S.deck(M.z), M.z + 0.16, s * M.x, M.y + 0.22, M.z + 0.13, 0.13, 0.11);
      const y = (low ? low : S.roof(1.45, zr)) - 0.12;
      g.beam(s * 1.45, y, zr, s * 1.34, S.roofY + S.sh(zr) + 0.5, zr, 0.09, 0.09);
    }
    g.beam(-1.6, S.roofY + S.sh(zr) + 0.48, zr, 1.6, S.roofY + S.sh(zr) + 0.48, zr, 0.11, 0.11); // 搁桅的叉架
    g.bone(1).tex(TX.wood).col([0.62, 0.47, 0.3]);
    const T = [0, M.y + M.h, M.z];
    for (const s of [1, -1]) g.rod([s * M.x, M.y - 0.12, M.z], [s * 0.06, T[1] + 0.1, M.z], 0.105, 0.06, NF(8, 6, 4), 3);
    const m = NF(7, 4, 2);
    for (let i = 1; i <= m; i++) {
      const t = 0.22 + (0.7 * i) / m,
        x = M.x * (1 - t);
      g.rod([-x - 0.08, M.y + M.h * t, M.z], [x + 0.08, M.y + M.h * t, M.z], 0.032, 0.032, NF(5, 4, 3), 3);
    }
    g.tex(TX.plain).col(ROPEC);
    if (LV)
      for (const t of [0.9, 0.93, 0.96])
        g.lathe(
          [
            [0.17, M.y + M.h * t],
            [0.19, M.y + M.h * t + 0.03],
            [0.17, M.y + M.h * t + 0.06]
          ],
          8,
          0,
          M.z,
          1,
          0.7
        );
    g.bone(0);
  },
  _rudder(g, S, hi, k = 1) {
    const z = -S.L / 2,
      y1 = S.gun(z);
    g.bone(2).slot(SL.LIT).tex(TX.wood).col([0.5, 0.37, 0.24]);
    g.rod([0, -1.0 * k, z - 0.18], [0, y1 + 0.95 * k, z - 0.1], 0.1 * k + 0.02, 0.08 * k + 0.02, NF(7, 5, 4), 3);
    g.tex(TX.plank).col([0.6, 0.46, 0.31]);
    const Q = [
      [0, -0.95 * k, z - 1.75 * k],
      [0, -1.0 * k, z + 0.42 * k],
      [0, 1.05 * k, z + 0.1],
      [0, 1.25 * k, z - 1.55 * k]
    ];
    for (const s of [1, -1]) {
      const q = Q.map(p => [s * 0.045, p[1], p[2]]);
      s > 0 ? g.quad(q[1], q[0], q[3], q[2]) : g.quad(...q);
    }
    if (LV) {
      g.tex(TX.wood).col([0.46, 0.33, 0.21]);
      for (const y of LV === 2 ? [-0.4, 0, 0.4, 0.85] : [-0.4, 0.2, 0.85]) g.beam(0, y * k, z - 1.68 * k, 0, y * k, z + 0.18, 0.15, 0.11);
      g.beam(0, y1 + 0.85 * k, z - 0.1, 0, y1 + 0.95 * k, z + 1.7 * k, 0.08, 0.08);
    }
    g.bone(0);
  },
  /* 橹：支点在船尾(-1)或船头(+1)的横梁上，柄伸向舱面，外头一截弯下去入水 */
  _scull(g, S, hi, b, e, k = 1) {
    const z = e * (S.L / 2 + 0.05),
      y = S.piv(e),
      run = 5.3 * k,
      D = y + 0.7;
    g.bone(b).slot(SL.LIT).tex(TX.wood).col([0.6, 0.45, 0.28]);
    const A = [4.5 * k, 2.2 * k, 0].map(r => [0, S.scY(e, r), z - e * r]),
      B = [
        [0, 0],
        [0.33, 0.2],
        [0.66, 0.54],
        [1, 1]
      ].map(([a, d]) => [0, y - d * D, z + e * a * run]),
      w = 0.012;
    g.tube(A, [0.055 * k + w, 0.07 * k + w, 0.085 * k + w], NF(7, 5, 4), 1);
    g.tube(B, [0.085 * k + w, 0.1 * k + w, 0.09 * k + w, 0.08 * k], NF(7, 5, 4), 0);
    g.tex(TX.plank).col([0.62, 0.48, 0.31]);
    for (let i = 1; i < 3; i++) {
      const p = B[i],
        q = B[i + 1],
        d0 = [0, 0.11, 0.17][i] * k,
        d1 = [0, 0.17, 0.2][i] * k;
      for (const s of [1, -1]) {
        const Q = [
          [-d0, p[1], p[2]],
          [d0, p[1], p[2]],
          [d1, q[1], q[2]],
          [-d1, q[1], q[2]]
        ].map(r => [r[0], r[1] + s * 0.03, r[2]]);
        s * e > 0 ? g.quad(Q[0], Q[1], Q[2], Q[3]) : g.quad(Q[1], Q[0], Q[3], Q[2]);
      }
    }
    g.bone(0);
    if (LV) {
      g.tex(TX.wood).col([0.46, 0.33, 0.21]);
      for (const s of [1, -1]) g.box(s * (0.17 * k + 0.05), S.gun(z), z, 0.08, y - S.gun(z) + 0.14, 0.12);
    }
  }
};
/* 橹不用时收起：骨头缩到看不见 */
function defineBoatPools() {
  for (const k in BoatGeo)
    if (k[0] !== '_')
      Pools.def(
        's_' + k,
        lod3(hi => BoatGeo[k](hi)),
        8
      );
  for (const k in BoatSpec) BoatSpec[k].pool = Pools.map.get('s_' + k);
}
const HULLC = [
    [0.82, 0.685, 0.49],
    [0.755, 0.63, 0.455],
    [0.86, 0.72, 0.515],
    [0.71, 0.605, 0.455],
    [0.795, 0.65, 0.455]
  ],
  MATS = [
    [0.74, 0.63, 0.45],
    [0.7, 0.6, 0.44],
    [0.78, 0.68, 0.5],
    [0.66, 0.56, 0.41]
  ];
function mkBoat(R, type, o = {}) {
  const S = BoatSpec[type];
  return Object.assign(
    {
      id: PID++,
      kind: 'boat',
      type,
      S,
      x: 0,
      y: WORLD.river,
      z: 0,
      yaw: 0,
      sp: 0,
      roll: 0,
      pitch: 0,
      mast: 1,
      rud: 0,
      sc1: null,
      sc2: null,
      t: R.f() * 60,
      sd: R.f(),
      r: S.L / 2,
      crew: [],
      M: new Float64Array(12),
      c0: c8(varyc(R.pick(HULLC), R, 0.08)),
      c1: c8(varyc(R.pick(MATS), R, 0.06))
    },
    o
  );
}
/* 客舱里的人：从开着的窗里看得见。自带随机数，不搅动别处的次序 */
const CabinFolk = {
  ke: [
    ['scholar', 'drink', 1.16, -2.17, 0, 0.42],
    ['woman', 'eat', -1.16, -2.17, 0, 0.42]
  ],
  ke2: [
    ['woman', 'sit', 1.18, -2.08, PI / 2, 0.26],
    ['child', 'sit', 1.24, -1.62, PI / 2 + 0.3, 0.42],
    ['merchant', 'sit', -1.18, -1.9, -PI / 2, 0.2]
  ]
};
function cabinFolk(b, seed) {
  const R = new RNG(seed);
  for (const [role, act, lx, lz, lyaw, seat] of CabinFolk[b.type] || []) {
    const p = mkMan(R, { role, act, seat, props: act === 'eat' ? ['bowl'] : act === 'drink' ? ['cup'] : [] });
    b.crew.push(Object.assign(p, { M: b.M, lx, lz, lyaw, ly: b.S.deck(0) - 0.27, boat: b, fix: 1 }));
  }
}
/* 船的世界矩阵（带起伏）；船上的人都乘这个矩阵 */
function boatMatrix(b) {
  const M = b.M,
    cy = Math.cos(b.yaw),
    sy = Math.sin(b.yaw),
    cp = Math.cos(b.pitch),
    sp = Math.sin(b.pitch),
    cr = Math.cos(b.roll),
    sr = Math.sin(b.roll); // Ry*Rx*Rz
  M[0] = cy * cr + sy * sp * sr;
  M[1] = -cy * sr + sy * sp * cr;
  M[2] = sy * cp;
  M[3] = b.x;
  M[4] = cp * sr;
  M[5] = cp * cr;
  M[6] = -sp;
  M[7] = b.y + (b.heave || 0);
  M[8] = -sy * cr + cy * sp * sr;
  M[9] = sy * sr + cy * sp * cr;
  M[10] = cy * cp;
  M[11] = b.z;
  return M;
}
const mulPt = (M, x, y, z, o) => {
  o[0] = M[0] * x + M[1] * y + M[2] * z + M[3];
  o[1] = M[4] * x + M[5] * y + M[6] * z + M[7];
  o[2] = M[8] * x + M[9] * y + M[10] * z + M[11];
  return o;
};
function drawBoat(b, lod, fade = 1) {
  const S = b.S,
    m = PM,
    l = S.L / 2;
  m.fill(0, 0, 60);
  for (let i = 0; i < 5; i++) {
    m[i * 12] = m[i * 12 + 5] = m[i * 12 + 10] = 1;
  }
  if (S.mast) {
    eul(-(1 - b.mast) * 1.395, 0, 0);
    pivot(1, 0, 0, S.mast.y, S.mast.z);
    if (b.nomast) for (let k = 12; k < 24; k++) m[k] = 0;
  }
  eul(0, b.rud || 0, 0);
  pivot(2, 0, 0, 0, -l - 0.1);
  for (const [i, a, e] of [
    [3, b.sc1, -1],
    [4, b.sc2, 1]
  ]) {
    if (a === null || (e > 0 && !S.mast)) {
      for (let k = 0; k < 12; k++) m[i * 12 + k] = 0;
      m[i * 12 + 7] = -50;
    } else {
      eul(0, a, 0);
      pivot(i, 0, 0, 0, e * (l + 0.05));
    }
  }
  const base = Bones.alloc(5);
  if (base < 0) return -1;
  emitBones(b.M, base, 5);
  Pools.add(S.pool, lod, base, fade, b.c0, b.c1, WHITE8, WHITE8);
  return base;
}
/* 桅顶的船内坐标（随放倒角度） */
function mastTop(b, o) {
  const M = b.S.mast,
    a = -(1 - b.mast) * 1.395;
  o[0] = 0;
  o[1] = M.y + Math.cos(a) * M.h;
  o[2] = M.z + Math.sin(a) * M.h;
  return o;
}
