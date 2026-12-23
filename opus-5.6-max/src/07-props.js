/* ============================================================
 * 07-props  随身器物、衣装搭配，以及把一个人画出来
 *   器物也是骨骼模型：扁担、筐在 P0~P2 三根自由骨上，其余挂在手、胸、头上。
 * ============================================================ */
const CLOTH = {
  white: [0.9, 0.835, 0.7],
  cream: [0.83, 0.75, 0.59],
  grey: [0.63, 0.6, 0.53],
  blue: [0.52, 0.54, 0.52],
  slate: [0.44, 0.44, 0.42],
  ink: [0.34, 0.305, 0.265],
  brown: [0.59, 0.465, 0.335],
  tan: [0.71, 0.575, 0.415],
  red: [0.635, 0.415, 0.32],
  ochre: [0.71, 0.56, 0.37],
  green: [0.555, 0.55, 0.435],
  pale: [0.785, 0.74, 0.635]
};
const SKINS = [
  [0.855, 0.69, 0.545],
  [0.815, 0.64, 0.49],
  [0.885, 0.73, 0.59],
  [0.775, 0.595, 0.45]
];
const GOODS = [
  [0.62, 0.44, 0.26],
  [0.74, 0.6, 0.38],
  [0.5, 0.42, 0.27],
  [0.66, 0.36, 0.22],
  [0.8, 0.7, 0.52],
  [0.44, 0.36, 0.25]
];

const Prop = {
  /* 筐：编纹、口沿、里面的货 */
  _basket(g, hi, x, y, z, r, h, load) {
    const n = NF(14, 8, 6);
    g.tex(TX.basket).col([0.7, 0.55, 0.34]);
    g.lathe(
      [
        [r * 0.8, y],
        [r * 0.96, y + h * 0.35],
        [r, y + h]
      ],
      n,
      x,
      z
    );
    if (LV) {
      g.col([0.58, 0.44, 0.27]);
      g.lathe(
        [
          [r * 0.99, y + h - 0.025],
          [r * 1.06, y + h - 0.012],
          [r * 1.05, y + h + 0.012],
          [r * 0.96, y + h + 0.014]
        ],
        n,
        x,
        z
      );
    }
    g.tex(TX.goods).col(load || GOODS[0]);
    g.lathe(
      [
        [r * 0.97, y + h - 0.03],
        [r * 0.7, y + h + 0.05],
        [r * 0.35, y + h + 0.085],
        [0.004, y + h + 0.095]
      ],
      n,
      x,
      z
    );
    if (hi && load) {
      const R = new RNG(7 + r * 100);
      for (let i = 0; i < 9; i++) {
        const a = R.f() * TAU,
          q = R.f() * r * 0.7;
        g.tex(TX.plain).col(load, R.r(0.8, 1.15));
        g.ball(x + Math.cos(a) * q, y + h + 0.075 - q * 0.22, z + Math.sin(a) * q, 0.042, 0.036, 0.042, 7, 5);
      }
    }
  },
  _pole(g, half = 0.8) {
    g.bone(B_P0).slot(SL.LIT).tex(TX.wood).col([0.62, 0.46, 0.28]);
    const P = [];
    for (let i = -4; i <= 4; i++) {
      const t = i / 4;
      P.push([0, 0.018 - 0.05 * t * t, t * half]);
    }
    g.tube(LV ? P : [P[0], P[4], P[8]], 0.019, NF(7, 5, 3), 3, 0.62);
  },
  _slings(g, b, r, yTop) {
    g.bone(b).slot(SL.LIT).tex(TX.plain).col(ROPEC);
    const n = NF(4, 3, 2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.4;
      g.rod([0, 0, 0], [Math.cos(a) * r, yTop, Math.sin(a) * r], 0.0075, 0.0075, NF(4, 3, 3), 0);
    }
  },
  poleBasket(hi) {
    const g = new Geo(900);
    this._pole(g);
    [
      [B_P1, GOODS[2]],
      [B_P2, GOODS[4]]
    ].forEach(([b, c]) => {
      this._slings(g, b, 0.195, -0.62);
      g.bone(b);
      this._basket(g, hi, 0, -0.86, 0, 0.205, 0.25, c);
    });
    return g;
  },
  poleBucket(hi) {
    const g = new Geo(900),
      n = NF(14, 8, 6);
    this._pole(g);
    for (const b of [B_P1, B_P2]) {
      g.bone(b).slot(SL.LIT).tex(TX.plain).col(ROPEC);
      g.rod([0, 0, 0], [0, -0.38, 0], 0.009, 0.009, 4, 0);
      g.tex(TX.wood).col([0.55, 0.4, 0.24]);
      g.tube(
        [
          [-0.16, -0.62, 0],
          [-0.15, -0.44, 0],
          [0, -0.38, 0],
          [0.15, -0.44, 0],
          [0.16, -0.62, 0]
        ],
        0.011,
        NF(5, 4, 3),
        0
      );
      g.tex(TX.plank).col([0.66, 0.5, 0.31]);
      g.lathe(
        [
          [0.135, -0.95],
          [0.165, -0.6]
        ],
        n
      );
      g.col([0.4, 0.29, 0.18]).tex(TX.plain);
      if (LV)
        for (const y of [-0.88, -0.68])
          g.lathe(
            [
              [0.143, y],
              [0.163, y + 0.012],
              [0.153, y + 0.03]
            ],
            n
          );
      g.col([0.5, 0.43, 0.31]);
      g.disc(0, -0.635, 0, 0.158, n, 1);
    }
    return g;
  },
  poleBox(hi) {
    const g = new Geo(900);
    this._pole(g);
    for (const b of [B_P1, B_P2]) {
      this._slings(g, b, 0.19, -0.46);
      g.bone(b).tex(TX.plank).col([0.56, 0.4, 0.24]);
      g.box(0, -0.92, 0, 0.32, 0.44, 0.3);
      if (LV) {
        g.tex(TX.plain).col([0.36, 0.25, 0.15]);
        for (const y of [-0.92, -0.78, -0.64, -0.5]) {
          g.box(0, y, 0, 0.335, 0.018, 0.315, 0);
        }
      }
      if (hi) {
        g.col([0.72, 0.6, 0.42]);
        g.box(0, -0.48, 0, 0.2, 0.05, 0.18);
      }
    }
    return g;
  },
  poleWood(hi) {
    const g = new Geo(1200),
      R = new RNG(5);
    this._pole(g);
    for (const b of [B_P1, B_P2]) {
      g.bone(b).slot(SL.LIT).tex(TX.bark);
      const n = NF(22, 9, 3);
      for (let i = 0; i < n; i++) {
        const a = R.f() * TAU,
          q = Math.sqrt(R.f()) * (LV ? 0.135 : 0.06),
          w = LV ? 0.024 : 0.09;
        g.col([0.46, 0.35, 0.23], R.r(0.75, 1.2));
        g.rod(
          [Math.cos(a) * q, -0.55 + Math.sin(a) * q, -0.4 + R.r(-0.05, 0.05)],
          [Math.cos(a) * q * 0.9, -0.55 + Math.sin(a) * q * 0.9, 0.4 + R.r(-0.05, 0.05)],
          w,
          w * 0.8,
          NF(5, 4, 4),
          3
        );
      }
      g.tex(TX.plain).col(ROPEC);
      if (LV)
        for (const z of [-0.2, 0.2])
          g.tube(
            [
              [0.16, -0.55, z],
              [0.11, -0.43, z],
              [0, -0.385, z],
              [-0.11, -0.43, z],
              [-0.16, -0.55, z],
              [-0.11, -0.67, z],
              [0, -0.71, z],
              [0.11, -0.67, z],
              [0.16, -0.55, z]
            ],
            0.009,
            4,
            0
          );
      g.rod([0, 0, 0], [0, -0.39, -0.2], 0.008, 0.008, 3, 0);
      g.rod([0, 0, 0], [0, -0.39, 0.2], 0.008, 0.008, 3, 0);
    }
    return g;
  },
  poleBundle(hi) {
    const g = new Geo(700);
    this._pole(g);
    [
      [B_P1, [0.7, 0.62, 0.47]],
      [B_P2, [0.52, 0.42, 0.3]]
    ].forEach(([b, c]) => {
      this._slings(g, b, 0.1, -0.42);
      g.bone(b).tex(TX.cloth).col(c);
      g.ball(0, -0.66, 0, 0.215, 0.235, 0.2, NF(12, 8, 6), NF(8, 5, 4));
      g.ball(0, -0.42, 0, 0.055, 0.05, 0.05, NF(7, 5, 4), NF(4, 3, 2));
    });
    return g;
  },
  /* 挑担货郎的高架担 */
  poleRack(hi) {
    const g = new Geo(1200),
      R = new RNG(11);
    this._pole(g);
    for (const b of [B_P1, B_P2]) {
      g.bone(b).slot(SL.LIT).tex(TX.wood).col([0.5, 0.36, 0.22]);
      for (const [x, z] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1]
      ])
        g.beam(x * 0.15, -0.96, z * 0.15, x * 0.09, -0.06, z * 0.09, 0.018, 0.018);
      g.tex(TX.plank).col([0.6, 0.45, 0.28]);
      g.box(0, -0.97, 0, 0.33, 0.035, 0.33);
      g.box(0, -0.6, 0, 0.28, 0.025, 0.28);
      if (LV)
        for (let i = 0; i < (hi ? 11 : 5); i++) {
          g.tex(TX.goods).col(R.pick(GOODS), R.r(0.85, 1.15));
          const y = i % 2 ? -0.93 : -0.575;
          g.box(R.r(-0.1, 0.1), y, R.r(-0.1, 0.1), R.r(0.06, 0.12), R.r(0.07, 0.16), R.r(0.06, 0.12));
        }
    }
    return g;
  },
  sack(hi) {
    const g = new Geo(400),
      n = NF(14, 9, 6),
      a = 0.1, // 袋身顺着弓起的背，上头略往前
      ca = Math.cos(a),
      sa = Math.sin(a);
    g.bone(B_CH).slot(SL.LIT).tex(TX.cloth).col([0.76, 0.665, 0.5]);
    const rg = (s, rx, rz, d = 0) => {
      const o = [];
      for (let i = 0; i < n; i++) {
        const t = (i / n) * TAU,
          q = Math.sin(t) * rz + d;
        o.push([Math.cos(t) * rx * (1 + 0.05 * Math.sin(3 * t + s * 9)), 1.33 + s * ca - q * sa, -0.264 + s * sa + q * ca]);
      }
      return o;
    };
    g.loft(
      [
        rg(-0.41, 0.09, 0.06, 0.01),
        rg(-0.375, 0.175, 0.115, 0.005),
        rg(-0.25, 0.22, 0.158, -0.01),
        rg(-0.02, 0.215, 0.155, -0.005),
        rg(0.18, 0.2, 0.138),
        rg(0.285, 0.165, 0.1),
        rg(0.34, 0.075, 0.05),
        rg(0.372, 0.1, 0.04),
        rg(0.405, 0.115, 0.018, 0.012),
        rg(0.422, 0.07, 0.008, 0.016)
      ],
      true,
      3,
      true
    );
    if (hi) {
      g.tex(TX.plain).col(ROPEC);
      g.loft([rg(0.33, 0.092, 0.062), rg(0.342, 0.086, 0.06), rg(0.354, 0.092, 0.062)], true, 0, true);
    }
    return g;
  },
  /* 货郎背架：竹架、层层小盒、顶上一片席篷 */
  frame(hi) {
    const g = new Geo(900),
      R = new RNG(3);
    g.bone(B_CH).slot(SL.LIT).tex(TX.wood).col([0.55, 0.4, 0.24]);
    for (const s of [-1, 1]) {
      g.tube(
        [
          [s * 0.15, 0.78, -0.17],
          [s * 0.16, 1.3, -0.17],
          [s * 0.15, 1.86, -0.15],
          [s * 0.13, 1.98, 0.02],
          [s * 0.11, 1.99, 0.22]
        ],
        0.013,
        NF(5, 4, 3),
        3
      );
      g.rod([s * 0.15, 0.8, -0.4], [s * 0.15, 1.55, -0.38], 0.011, 0.011, 4);
    }
    g.tex(TX.plank).col([0.62, 0.46, 0.28]);
    for (const y of [0.8, 1.04, 1.28, 1.52]) g.box(0, y, -0.285, 0.33, 0.02, 0.25);
    g.tex(TX.goods);
    if (LV)
      for (let i = 0; i < (hi ? 16 : 7); i++) {
        const y = [0.82, 1.06, 1.3, 1.54][i & 3];
        g.col(R.pick(GOODS), R.r(0.8, 1.2));
        g.box(R.r(-0.1, 0.1), y, -0.285 + R.r(-0.06, 0.06), R.r(0.07, 0.13), R.r(0.09, 0.19), R.r(0.07, 0.13));
      }
    else {
      g.col(GOODS[0]);
      g.box(0, 0.82, -0.285, 0.28, 0.85, 0.2);
    }
    g.tex(TX.mat).col([0.74, 0.62, 0.42]);
    g.surf(3, 3, (u, v) => [(u - 0.5) * 0.52, 2.0 + 0.035 * Math.sin(v * PI) - 0.02 * v, lerp(-0.42, 0.36, v)], true, [0.5, 0.8]);
    if (hi) {
      g.tex(TX.plain).col([0.58, 0.3, 0.2]);
      for (const x of [-0.18, 0, 0.18]) {
        g.rod([x, 1.995, 0.3], [x, 1.86, 0.31], 0.003, 0.003, 3);
        g.ball(x, 1.85, 0.31, 0.018, 0.022, 0.018, 6, 4);
      }
      g.tex(TX.cloth).col([0.48, 0.38, 0.27]);
      for (const s of [-1, 1])
        g.tube(
          [
            [s * 0.1, 1.38, 0.04],
            [s * 0.115, 1.3, 0.125],
            [s * 0.12, 1.15, 0.11],
            [s * 0.15, 1.04, -0.1]
          ],
          0.016,
          5,
          0,
          0.5
        );
    }
    return g;
  },
  pack(hi) {
    const g = new Geo(300);
    g.bone(B_CH).slot(SL.LIT).tex(TX.cloth).col([0.62, 0.54, 0.42]);
    g.ball(0, 1.2, -0.2, 0.185, 0.15, 0.125, NF(12, 8, 6), NF(8, 5, 4));
    if (hi) {
      g.col([0.5, 0.43, 0.33]);
      g.tube(
        [
          [-0.13, 1.36, -0.03],
          [-0.1, 1.38, 0.06],
          [-0.02, 1.25, 0.13],
          [0.1, 1.1, 0.115],
          [0.17, 1.05, -0.02],
          [0.12, 1.1, -0.12]
        ],
        0.02,
        6,
        0,
        0.55
      );
      g.ball(-0.02, 1.245, 0.135, 0.026, 0.022, 0.018, 7, 4);
    }
    return g;
  },
  stick(hi) {
    const g = new Geo(300);
    g.bone(B_CH).slot(SL.LIT).tex(TX.wood).col([0.55, 0.41, 0.25]);
    g.rod([-0.13, 1.2, 0.3], [-0.1, 1.62, -0.62], 0.012, 0.011, NF(6, 4, 3));
    g.tex(TX.cloth).col([0.66, 0.57, 0.43]);
    g.ball(-0.1, 1.42, -0.58, 0.125, 0.135, 0.125, NF(10, 7, 5), NF(7, 5, 3));
    g.ball(-0.1, 1.56, -0.585, 0.035, 0.04, 0.035, NF(6, 4, 4), 3);
    return g;
  },
  tray(hi) {
    const g = new Geo(500),
      R = new RNG(9);
    g.bone(B_HD).slot(SL.LIT).tex(TX.cloth).col([0.7, 0.62, 0.5]);
    g.lathe(
      [
        [0.06, 1.665],
        [0.075, 1.685],
        [0.06, 1.705]
      ],
      NF(10, 6, 5)
    );
    g.tex(TX.wood).col([0.58, 0.42, 0.26]);
    g.lathe(
      [
        [0.005, 1.708],
        [0.245, 1.708],
        [0.265, 1.745],
        [0.25, 1.747],
        [0.235, 1.722],
        [0.005, 1.72]
      ],
      NF(18, 9, 7)
    );
    if (LV)
      for (let i = 0; i < (hi ? 13 : 6); i++) {
        const a = i * 2.4,
          q = 0.045 * Math.sqrt(i) * (hi ? 1 : 1.4);
        g.tex(TX.plain).col(
          R.pick([
            [0.82, 0.72, 0.53],
            [0.72, 0.52, 0.32],
            [0.64, 0.37, 0.24]
          ])
        );
        g.ball(Math.cos(a) * q * 1.25, 1.745, Math.sin(a) * q * 1.25, 0.036, 0.03, 0.036, NF(7, 5, 4), 4);
      }
    return g;
  },
  /* 送外卖的伙计：左手托着一方小盘，盘里两只碗（分图 9） */
  meal(hi) {
    const g = new Geo(400);
    g.bone(B_CH).slot(SL.LIT).tex(TX.wood).col([0.5, 0.35, 0.21]);
    g.push().tr(0.13, 1.18, 0.37); // 挂在胸骨上，走动时才端得平
    g.box(0, -0.012, 0, 0.36, 0.016, 0.2);
    g.tex(TX.plain).col([0.82, 0.78, 0.68]);
    for (const x of [-0.088, 0.088])
      g.lathe(
        [
          [0.03, 0.004],
          [0.034, 0.014],
          [0.066, 0.036],
          [0.08, 0.075],
          [0.074, 0.075],
          [0.06, 0.05],
          [0.004, 0.045]
        ],
        NF(11, 7, 5),
        x,
        0
      );
    g.pop();
    return g;
  },
  /* 货郎手里挑着的一串小物件，一条条垂着（分图 9 戴笠的货郎） */
  wares(hi) {
    const g = new Geo(500),
      R = new RNG(31);
    g.bone(B_RF).slot(SL.LIT).tex(TX.wood).col([0.52, 0.38, 0.24]);
    g.rod([-0.205, 0.84, 0.0], [-0.205, 0.14, 0.02], 0.008, 0.007, NF(5, 4, 3));
    for (let i = 0, n = NF(11, 7, 4); i < n; i++) {
      const y = lerp(0.68, 0.16, i / (n - 1)),
        L = R.r(0.26, 0.34),
        w = NF(0.022, 0.03, 0.05);
      g.tex(TX.cloth).col(R.pick([CLOTH.brown, CLOTH.ink, CLOTH.red, CLOTH.tan]), R.r(0.9, 1.1));
      g.surf(1, NF(4, 2, 1), (u, v) => [-0.205 + 0.012 * Math.sin(v * 4 + i), y + (u - 0.5) * w, 0.01 - v * L], true);
    }
    return g;
  },
  fan(hi) {
    const g = new Geo(200);
    g.bone(B_RF).slot(SL.LIT).tex(TX.wood).col([0.45, 0.32, 0.2]);
    g.rod([-0.205, 0.785, -0.03], [-0.205, 0.785, 0.14], 0.007, 0.006, 4);
    g.tex(TX.cloth).col([0.84, 0.77, 0.62]);
    const n = NF(16, 9, 6),
      c = [-0.205, 0.785, 0.24];
    for (const s of [1, -1]) g.disc(c[0], c[1] + s * 0.002, c[2], 0.098, n, s, 0.112);
    if (hi) {
      g.tex(TX.plain).col([0.35, 0.25, 0.16]);
      const P = [];
      for (let i = 0; i <= 16; i++) {
        const t = (i / 16) * TAU;
        P.push([c[0] + Math.cos(t) * 0.099, c[1], c[2] + Math.sin(t) * 0.113]);
      }
      g.tube(P, 0.004, 4, 0);
    }
    return g;
  },
  cane(hi) {
    const g = new Geo(120);
    g.bone(B_P0).slot(SL.LIT).tex(TX.wood).col([0.46, 0.33, 0.2]);
    g.tube(
      [
        [0, 0, 0],
        [0.006, 0.5, 0.004],
        [0, 1.16, 0],
        [0.012, 1.21, 0.02]
      ],
      [0.012, 0.013, 0.015, 0.017],
      NF(6, 4, 3)
    );
    return g;
  },
  whip(hi) {
    // 鞭杆朝外斜着靠在肩后，让开斗笠；d 是杆的方向，w 是举着手时的竖直往下（都在小臂垂着的坐标里）
    const g = new Geo(120),
      d = [-0.72, 0.24, 0.65],
      w = [0.53, 0.43, -0.74],
      at = (a, b) => [0, 1, 2].map(i => [-0.205, 0.79, 0][i] + d[i] * a + w[i] * b);
    g.bone(B_RF).slot(SL.LIT).tex(TX.wood).col([0.48, 0.34, 0.2]);
    g.tube([at(-0.12, 0), at(0.36, 0), at(0.76, 0.02)], [0.009, 0.007, 0.004], NF(5, 4, 3));
    g.tex(TX.plain).col(ROPEC);
    g.tube([at(0.76, 0.02), at(0.9, 0.1), at(0.93, 0.26), at(0.87, 0.44), at(0.88, 0.54)], 0.0045, 3, 0);
    return g;
  },
  broom(hi) {
    const g = new Geo(300);
    g.bone(B_P0).slot(SL.LIT).tex(TX.wood).col([0.52, 0.38, 0.23]);
    g.rod([0, 0.35, 0], [0, 1.45, 0], 0.012, 0.011, 5);
    g.tex(TX.straw).col([0.62, 0.48, 0.28]);
    g.push().tr(0, 0, 0);
    g.loft(
      [
        [
          [0.1, 0, 0.05],
          [-0.1, 0, 0.05],
          [-0.1, 0, -0.05],
          [0.1, 0, -0.05]
        ],
        [
          [0.02, 0.42, 0.02],
          [-0.02, 0.42, 0.02],
          [-0.02, 0.42, -0.02],
          [0.02, 0.42, -0.02]
        ]
      ],
      true,
      3,
      true
    );
    g.pop();
    return g;
  },
  /* 碗挂在 B_P1、筷子挂在 B_P0，位置由吃饭的动作给 */
  bowl(hi) {
    const g = new Geo(260);
    g.bone(B_P1).slot(SL.LIT).tex(TX.plain).col([0.8, 0.76, 0.66]);
    g.lathe(
      [
        [0.018, -0.03],
        [0.024, -0.022],
        [0.046, 0.0],
        [0.058, 0.035]
      ],
      NF(12, 7, 5)
    );
    g.col([0.62, 0.52, 0.38]);
    g.disc(0, 0.02, 0, 0.052, NF(12, 7, 5), 1);
    if (LV) {
      g.bone(B_P0).col([0.42, 0.28, 0.18]);
      for (const e of [1, -1]) g.rod([e * 0.007, -0.085, 0], [e * 0.0025, 0.138, 0], 0.0034, 0.0022, NF(4, 3, 3));
    }
    return g;
  },
  cup(hi) {
    const g = new Geo(120);
    g.bone(B_P0).slot(SL.LIT).tex(TX.plain).col([0.78, 0.73, 0.62]);
    g.lathe(
      [
        [0.012, -0.02],
        [0.026, -0.004],
        [0.034, 0.022]
      ],
      NF(10, 6, 5)
    );
    return g;
  },
  chops(hi) {
    const g = new Geo(60);
    g.bone(B_RF).slot(SL.LIT).tex(TX.plain).col([0.42, 0.28, 0.18]);
    g.rod([-0.205, 0.8, 0.03], [-0.198, 0.67, 0.06], 0.003, 0.002, 3);
    g.rod([-0.212, 0.8, 0.03], [-0.216, 0.67, 0.06], 0.003, 0.002, 3);
    return g;
  },
  brush(hi) {
    const g = new Geo(60);
    g.bone(B_RF).slot(SL.LIT).tex(TX.plain).col([0.6, 0.45, 0.28]);
    g.rod([-0.205, 0.72, 0.02], [-0.2, 0.75, 0.16], 0.0045, 0.0045, 4);
    return g;
  },
  knife(hi) {
    const g = new Geo(80);
    g.bone(B_RF).slot(SL.LIT).tex(TX.wood).col([0.4, 0.28, 0.18]);
    g.rod([-0.205, 0.785, -0.05], [-0.205, 0.785, 0.06], 0.013, 0.012, 5);
    g.tex(TX.plain).col([0.62, 0.58, 0.5]);
    g.box(-0.205, 0.7, 0.15, 0.006, 0.1, 0.2);
    return g;
  },
  /* 剃刀 */
  razor(hi) {
    const g = new Geo(80);
    g.bone(B_RF).slot(SL.LIT).tex(TX.wood).col([0.36, 0.25, 0.16]);
    g.rod([-0.205, 0.77, -0.02], [-0.2, 0.76, 0.1], 0.009, 0.008, 4);
    g.tex(TX.plain).col([0.74, 0.7, 0.62]);
    g.box(-0.2, 0.735, 0.15, 0.005, 0.035, 0.1);
    return g;
  },
  /* 托在左手里的账本 */
  book(hi) {
    const g = new Geo(80);
    g.bone(B_LF).slot(SL.LIT).tex(TX.cloth).col([0.4, 0.44, 0.42]);
    g.box(0.2, 0.625, 0.036, 0.236, 0.176, 0.008);
    g.tex(TX.plain).col([0.88, 0.82, 0.67]);
    for (const s of [1, -1]) g.box(0.2 + s * 0.057, 0.632, 0.046, 0.108, 0.162, 0.014);
    if (hi) {
      g.col([0.42, 0.35, 0.27]);
      for (const s of [1, -1]) for (let i = 0; i < 4; i++) g.box(0.2 + s * (0.022 + i * 0.022), 0.65, 0.0535, 0.004, 0.12, 0.002);
    }
    return g;
  },
  /* 垫在身下坐的一只货包，横着放 */
  perch(hi) {
    const g = new Geo(300),
      m = NF(10, 8, 6);
    g.bone(B_P0).slot(SL.LIT).tex(TX.cloth).col([0.74, 0.64, 0.47]).edge(1);
    const rg = (x, k) => {
      const o = [];
      for (let j = 0; j < m; j++) {
        const t = (j / m) * TAU,
          c = Math.cos(t),
          q = Math.sin(t);
        o.push([x, 0.15 + Math.sign(q) * Math.pow(Math.abs(q), 0.6) * 0.15 * k, -Math.sign(c) * Math.pow(Math.abs(c), 0.6) * 0.25 * k]);
      }
      return o;
    };
    g.loft([rg(-0.41, 0.5), rg(-0.35, 0.94), rg(0, 1.03), rg(0.35, 0.94), rg(0.41, 0.5)], true, 3, true);
    return g;
  },
  hammer(hi) {
    const g = new Geo(80);
    g.bone(B_RF).slot(SL.LIT).tex(TX.wood).col([0.52, 0.38, 0.23]);
    g.rod([-0.205, 0.785, -0.08], [-0.205, 0.785, 0.26], 0.012, 0.011, 5);
    g.tex(TX.plain).col([0.34, 0.29, 0.24]);
    g.box(-0.205, 0.72, 0.25, 0.05, 0.13, 0.055);
    return g;
  },
  ladle(hi) {
    const g = new Geo(80);
    g.bone(B_RF).slot(SL.LIT).tex(TX.wood).col([0.52, 0.38, 0.23]);
    g.rod([-0.205, 0.8, 0.05], [-0.205, 0.5, 0.2], 0.009, 0.008, 4);
    g.ball(-0.205, 0.48, 0.21, 0.04, 0.03, 0.04, 7, 4);
    return g;
  },
  paper(hi) {
    const g = new Geo(80);
    g.bone(B_RF).slot(SL.LIT).tex(TX.plain).col([0.87, 0.8, 0.65]);
    g.surf(4, 1, (u, v) => [-0.205 + (u - 0.5) * 0.02, 0.775 + (v - 0.5) * 0.2, 0.05 + u * 0.25 + 0.02 * Math.sin(u * 5)], true);
    return g;
  },
  armBasket(hi) {
    const g = new Geo(400);
    g.bone(B_LF).slot(SL.LIT);
    g.push().tr(0.235, 0.7, 0.03).rz(0);
    g.tex(TX.wood).col([0.55, 0.4, 0.25]);
    g.tube(
      [
        [0, -0.02, -0.12],
        [0, 0.17, -0.1],
        [0, 0.22, 0],
        [0, 0.17, 0.1],
        [0, -0.02, 0.12]
      ],
      0.009,
      NF(5, 4, 3),
      0
    );
    this._basket(g, false, 0, -0.17, 0, 0.125, 0.15, GOODS[4]);
    g.pop();
    return g;
  },
  umbrella(hi) {
    const g = new Geo(400),
      n = NF(18, 10, 7);
    g.bone(B_P0).slot(SL.LIT).tex(TX.wood).col([0.45, 0.32, 0.2]);
    g.rod([0, 0.0, 0], [0, 1.02, 0], 0.011, 0.011, 5);
    g.tex(TX.cloth).col([0.66, 0.52, 0.34]);
    const A = [
      [0.56, 0.83],
      [0.38, 0.91],
      [0.18, 0.985],
      [0.012, 1.03]
    ];
    g.lathe(A, n);
    g.col([0.42, 0.32, 0.21]);
    g.lathe(
      A.slice()
        .reverse()
        .map(p => [p[0] * 0.985, p[1] - 0.006]),
      n
    );
    return g;
  },
  babe(hi) {
    const g = new Geo(500);
    g.bone(B_CH).slot(SL.ACC).tex(TX.cloth).col([0.95, 0.95, 0.95]);
    g.push().tr(0.02, 1.12, 0.2);
    g.loft(
      [
        [0.05, -0.1],
        [0.075, -0.02],
        [0.072, 0.1],
        [0.045, 0.18]
      ].map(p => Body.ring(p[1], p[0] * 1.1, p[0], p[0] * 0.9, NF(9, 6, 4), 0)),
      true,
      3,
      true
    );
    g.slot(SL.SKIN).tex(TX.plain).col([1, 1, 1]);
    g.ball(0.01, 0.24, 0.01, 0.062, 0.066, 0.062, NF(10, 6, 5), NF(7, 4, 3));
    g.slot(SL.LIT).col(HAIR);
    g.ball(0.01, 0.285, -0.004, 0.05, 0.035, 0.052, NF(8, 5, 4), 3);
    if (hi) {
      for (const s of [-1, 1]) g.ball(0.01 + s * 0.024, 0.245, 0.066, 0.006, 0.006, 0.005, 5, 3);
    }
    g.pop();
    return g;
  },
  /* 弓：握把在 P0 原点，弦向身后 */
  bow(hi) {
    const g = new Geo(200);
    g.bone(B_P0).slot(SL.LIT).tex(TX.wood).col([0.44, 0.28, 0.17]);
    const P = [];
    for (let i = -6; i <= 6; i++) {
      const t = i / 6;
      P.push([0, t * 0.66, 0.04 - 0.2 * t * t + 0.1 * Math.pow(Math.abs(t), 5)]);
    }
    g.tube(P, NF(6, 4, 3) > 3 ? P.map((_, i) => 0.017 - Math.abs(i - 6) * 0.0014) : 0.014, NF(6, 4, 3));
    // 弦：两头拴在弓梢，中点跟着扣弦的手（B_P1）
    g.tex(TX.plain).col([0.75, 0.68, 0.54]);
    const ring = (y, z) => [0, 1, 2].map(i => [0.0042 * Math.cos((i / 3) * TAU), y, z + 0.0042 * Math.sin((i / 3) * TAU)]);
    g.loft([ring(-0.645, -0.052), ring(0, 0), ring(0.645, -0.052)], true, 0, true, null, i => g.bone(i === 1 ? B_P1 : B_P0));
    return g;
  },
  /* 井绳：井里一头 → 下手 → 上手 → 搭下来落到脚边 */
  wellrope(hi) {
    const g = new Geo(300),
      n = NF(5, 4, 3),
      ring = (x, y, z) => {
        const o = [];
        for (let i = 0; i < n; i++) o.push([x + 0.0125 * Math.cos((i / n) * TAU), y, z + 0.0125 * Math.sin((i / n) * TAU)]);
        return o;
      };
    g.slot(SL.LIT).tex(TX.plain).col([0.6, 0.48, 0.31]);
    g.loft(
      [ring(0, 0, 0), ring(0, 0, 0), ring(0, 0, 0), ring(0.07, 0.06, -0.01), ring(0.2, 0.78, -0.04), ring(0.27, 0.36, -0.1)],
      true,
      0,
      true,
      null,
      i => g.bone([B_P0, B_P1, B_P2, B_P2, B_P0, B_P0][i])
    );
    return g;
  },
  /* 跑堂的双手端着的木托盘：两只碗、一把壶 */
  dishes(hi) {
    const g = new Geo(500);
    g.bone(B_CH).slot(SL.LIT).tex(TX.wood).col([0.5, 0.35, 0.21]);
    g.push().tr(0, 1.168, 0.35);
    g.box(0, -0.016, 0, 0.36, 0.016, 0.22);
    if (LV)
      for (const e of [1, -1]) {
        g.box(0, 0, e * 0.104, 0.36, 0.022, 0.012, 1);
        g.box(e * 0.174, 0, 0, 0.012, 0.022, 0.196, 1);
      }
    g.tex(TX.plain).col([0.82, 0.78, 0.68]);
    for (const [x, z] of [
      [-0.1, 0.03],
      [0.015, -0.035]
    ])
      g.lathe(
        [
          [0.02, 0.002],
          [0.024, 0.01],
          [0.046, 0.03],
          [0.057, 0.058],
          [0.051, 0.058],
          [0.035, 0.036],
          [0.003, 0.032]
        ],
        NF(11, 7, 5),
        x,
        z
      );
    g.lathe(
      [
        [0.026, 0.002],
        [0.043, 0.03],
        [0.04, 0.065],
        [0.018, 0.098],
        [0.016, 0.118],
        [0.023, 0.13]
      ],
      NF(9, 6, 5),
      0.112,
      0.025
    );
    g.pop();
    return g;
  },
  punt(hi) {
    const g = new Geo(120);
    g.bone(B_P0).slot(SL.LIT).tex(TX.wood).col([0.66, 0.52, 0.32]);
    g.tube(
      [
        [0, 0, 0],
        [0, 2.6, 0],
        [0, 5.3, 0]
      ],
      [0.022, 0.024, 0.017],
      NF(6, 5, 4)
    );
    return g;
  },
  /* 纤板：斜挎胸前的一条布带 */
  strap(hi) {
    const g = new Geo(200);
    g.bone(B_CH).slot(SL.LIT).tex(TX.cloth).col([0.72, 0.63, 0.47]);
    g.tube(
      [
        [-0.14, 1.375, -0.05],
        [-0.13, 1.385, 0.03],
        [-0.05, 1.27, 0.125],
        [0.06, 1.14, 0.125],
        [0.155, 1.1, 0.03],
        [0.13, 1.13, -0.09],
        [0.0, 1.2, -0.16],
        [-0.1, 1.3, -0.12],
        [-0.14, 1.375, -0.05]
      ],
      0.026,
      NF(6, 4, 3),
      0,
      0.45
    );
    return g;
  },
  bundleArm(hi) {
    const g = new Geo(200);
    g.bone(B_CH).slot(SL.LIT).tex(TX.cloth).col([0.68, 0.58, 0.43]);
    g.ball(0, 1.06, 0.235, 0.17, 0.11, 0.11, NF(11, 7, 5), NF(7, 5, 3));
    return g;
  },
  /* 一抱钱串，两头从胳膊上耷拉下来 */
  coins(hi) {
    const g = new Geo(900);
    g.bone(B_CH).slot(SL.LIT).tex(TX.mullion, 0.2).ringed(1);
    const n = NF(8, 5, 3);
    for (let i = 0; i < n; i++) {
      const z = 0.195 + (i % 4) * NF(0.04, 0.05, 0.07),
        y = 1.05 + Math.floor(i / 4) * 0.045,
        k = 0.16 + 0.015 * (i % 3),
        d = 0.24 + 0.05 * ((i * 5) % 4),
        q = [];
      for (let j = 0; j <= NF(10, 6, 4); j++) {
        const t = (j / NF(10, 6, 4)) * 2 - 1,
          a = Math.abs(t);
        q.push([
          Math.sign(t) * (a < 0.5 ? a * 2 * k : k + 0.05 * Math.sin((a - 0.5) * PI)),
          y - d * Math.pow(Math.max(0, a - 0.34) / 0.66, 1.5),
          z + 0.02 * a
        ]);
      }
      g.col([0.5, 0.41, 0.28], 0.86 + 0.09 * (i % 4));
      g.tube(q, NF(0.02, 0.026, 0.034), NF(6, 4, 3), 3);
    }
    return g;
  },
  scrollBack(hi) {
    const g = new Geo(200);
    g.bone(B_CH).slot(SL.LIT).tex(TX.mat).col([0.7, 0.58, 0.4]);
    g.rod([-0.24, 0.98, -0.17], [0.2, 1.42, -0.17], 0.045, 0.045, NF(8, 6, 4));
    return g;
  },
  qin(hi) {
    const g = new Geo(120);
    g.bone(B_CH).slot(SL.LIT).tex(TX.cloth).col([0.46, 0.37, 0.28]);
    g.push().tr(-0.02, 1.12, -0.18).rz(0.7);
    g.box(0, -0.55, 0, 0.16, 1.1, 0.055);
    g.pop();
    return g;
  }
};
/* 三级都造一遍 */
function lod3(fn) {
  const o = [];
  for (const l of [2, 1, 0]) {
    LV = l;
    o.push(fn(l === 2));
  }
  LV = 2;
  return o;
}
function definePeoplePools() {
  for (const k of ['robe', 'gown', 'coat', 'bare', 'lady'])
    Pools.def(
      'b_' + k,
      lod3(hi => Body[k](hi)),
      40
    );
  for (const k of ['bun', 'wrap', 'futou', 'tall', 'douli', 'brim', 'cap', 'chignon', 'hood', 'tuft', 'bald'])
    Pools.def(
      'h_' + k,
      lod3(hi => Hat[k](hi)),
      40
    );
  for (const k of ['beard', 'goatee', 'whiskers']) Pools.def('h_' + k, lod3(hi => Hat[k](hi)).slice(0, 2), 24);
  for (const k of Object.keys(Prop))
    if (k[0] !== '_')
      Pools.def(
        'p_' + k,
        lod3(hi => Prop[k](hi)),
        12
      );
}

/* ---------------- 衣装搭配 ---------------- */
let PID = 1;
const FACIAL = { h_beard: 1, h_goatee: 1, h_whiskers: 1 };
function mkMan(R, o = {}) {
  const p = {
    id: PID++,
    kind: 'man',
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    sp: 0,
    ph: R.f() * TAU,
    t: R.f() * 60,
    sd: R.f(),
    act: 'stand',
    seat: 0.44,
    sc: R.r(0.955, 1.035),
    r: 0.27,
    hw: 0.235,
    nb: 13,
    props: [],
    role: o.role || 'man'
  };
  const role = p.role;
  let body = 'robe',
    hat = 'futou',
    beard = null,
    a = 'white',
    b = 'cream',
    c = 'ink';
  const pk = (...x) => R.pick(x);
  if (role === 'porter' || role === 'worker') {
    body = R.chance(0.12) ? 'bare' : 'coat';
    hat = pk('wrap', 'wrap', 'bun', 'bun', 'cap', 'douli');
    a = pk('white', 'pale', 'grey', 'tan', 'brown', 'blue', 'ochre');
    b = pk('white', 'cream', 'grey', 'brown', 'pale');
    c = pk('ink', 'brown', 'slate', 'blue', 'red');
    if (R.chance(0.22)) beard = pk('goatee', 'beard');
  } else if (role === 'scholar') {
    body = 'robe';
    hat = pk('tall', 'futou', 'futou');
    a = pk('white', 'white', 'pale', 'cream', 'blue', 'grey');
    b = 'cream';
    c = pk('ink', 'slate', 'brown');
    if (R.chance(0.6)) beard = pk('goatee', 'beard', 'whiskers');
  } else if (role === 'merchant') {
    body = pk('robe', 'gown');
    hat = pk('futou', 'futou', 'bun', 'tall');
    a = pk('grey', 'blue', 'brown', 'slate', 'tan', 'green', 'red', 'ochre', 'white');
    b = pk('cream', 'pale');
    c = pk('ink', 'slate', 'brown');
    if (R.chance(0.5)) beard = pk('goatee', 'beard');
  } else if (role === 'farmer') {
    body = 'coat';
    hat = pk('douli', 'douli', 'wrap', 'bun');
    a = pk('tan', 'grey', 'pale', 'brown', 'green');
    b = pk('cream', 'grey', 'tan');
    c = pk('brown', 'ink');
    if (R.chance(0.35)) beard = pk('goatee', 'whiskers');
  } else if (role === 'boatman') {
    body = R.chance(0.22) ? 'bare' : 'coat';
    hat = pk('wrap', 'bun', 'bun', 'douli', 'cap');
    a = pk('white', 'white', 'pale', 'grey', 'tan', 'blue');
    b = pk('white', 'cream', 'pale', 'grey');
    c = pk('ink', 'slate', 'brown');
    if (R.chance(0.2)) beard = 'goatee';
  } else if (role === 'monk') {
    body = 'robe';
    hat = 'bald';
    a = pk('ochre', 'tan', 'grey', 'slate');
    b = 'grey';
    c = pk('brown', 'ink');
  } else if (role === 'soldier') {
    body = 'gown';
    hat = 'cap';
    a = pk('pale', 'grey', 'cream', 'tan');
    b = 'cream';
    c = pk('ink', 'red', 'brown');
    if (R.chance(0.35)) beard = 'beard';
  } else if (role === 'official') {
    body = 'gown';
    hat = 'futou';
    a = pk('slate', 'red', 'green', 'white', 'blue');
    b = 'cream';
    c = 'ink';
    if (R.chance(0.7)) beard = pk('goatee', 'beard');
  } else if (role === 'woman') {
    body = 'lady';
    hat = 'chignon';
    a = pk('pale', 'tan', 'red', 'green', 'blue', 'cream', 'ochre');
    b = pk('white', 'cream', 'red', 'grey', 'pale');
    c = pk('red', 'brown', 'slate', 'ochre');
    p.sc *= 0.945;
  } else if (role === 'child') {
    body = 'coat';
    hat = 'tuft';
    a = pk('white', 'red', 'pale', 'ochre', 'green');
    b = pk('white', 'cream');
    c = pk('red', 'brown', 'blue');
    p.sc = R.r(0.6, 0.72);
    p.r = 0.21;
    p.hw = 0.17;
  } else {
    body = pk('robe', 'coat', 'coat', 'gown');
    hat = pk('futou', 'bun', 'wrap', 'futou', 'cap');
    a = pk('white', 'pale', 'cream', 'grey', 'blue', 'brown', 'tan', 'slate', 'green');
    b = pk('cream', 'pale', 'grey');
    c = pk('ink', 'slate', 'brown');
    if (R.chance(0.35)) beard = pk('goatee', 'beard');
  }
  if (o.body) body = o.body;
  if (o.hat) hat = o.hat;
  if (hat === 'douli' && o.props && /sack|frame/.test(o.props)) hat = 'wrap'; // 背后有包有架子，斗笠戴不下
  if (o.beard !== undefined) beard = o.beard;
  if (o.a) a = o.a;
  if (o.b) b = o.b;
  if (o.c) c = o.c;
  const C = n => (typeof n === 'string' ? CLOTH[n] : n);
  p.body = body;
  p.c0 = c8(varyc(C(a), R, 0.09));
  p.c1 = c8(varyc(C(b), R, 0.09));
  p.c2 = c8(varyc(C(c), R, 0.1));
  p.c3 = c8(varyc(R.pick(SKINS), R, 0.05));
  p.pools = [Pools.map.get('b_' + body), Pools.map.get('h_' + hat)];
  if (beard) p.pools.push(Pools.map.get('h_' + beard));
  for (const k in o) if (!'role body hat beard a b c props'.includes(k) || k === 'act') p[k] = o[k];
  const ps = o.props || TOOL[p.act];
  if (ps) for (const q of [].concat(ps)) addProp(p, q);
  return p;
}
/* 没另外指定手里拿什么时，这几种动作自带的家什 */
const TOOL = { serve: 'dishes', write: 'brush' };
const NEEDP = {
  poleBasket: 3,
  poleBucket: 3,
  poleBox: 3,
  poleWood: 3,
  poleBundle: 3,
  poleRack: 3,
  cane: 1,
  broom: 1,
  umbrella: 1,
  bow: 2,
  wellrope: 3,
  punt: 1,
  perch: 1,
  cup: 1,
  bowl: 2
};
function addProp(p, k) {
  const q = Pools.map.get('p_' + k);
  if (!q) throw new Error('no prop ' + k);
  p.pools.push(q);
  p.props.push(k);
  if (NEEDP[k]) p.nb = Math.max(p.nb, 13 + NEEDP[k]);
  if (k === 'perch') p.perch = 1;
  return p;
}

/* ---------------- 画一个人 ---------------- */
const ROOT = new Float64Array(12);
function rootAt(x, y, z, yaw, s) {
  const c = Math.cos(yaw) * s,
    n = Math.sin(yaw) * s,
    r = ROOT;
  r[0] = c;
  r[1] = 0;
  r[2] = n;
  r[3] = x;
  r[4] = 0;
  r[5] = s;
  r[6] = 0;
  r[7] = y;
  r[8] = -n;
  r[9] = 0;
  r[10] = c;
  r[11] = z;
  return r;
}
/* 站在会动的东西（船、车、牲口）上：父矩阵 × 局部位姿 */
function rootOn(M, x, y, z, yaw, s) {
  const c = Math.cos(yaw) * s,
    n = Math.sin(yaw) * s,
    r = ROOT;
  for (let k = 0; k < 12; k += 4) {
    const a = M[k],
      b = M[k + 1],
      d = M[k + 2];
    r[k] = a * c - d * n;
    r[k + 1] = b * s;
    r[k + 2] = a * n + d * c;
    r[k + 3] = a * x + b * y + d * z + M[k + 3];
  }
  return r;
}
function drawMan(p, lod, fade = 1) {
  posePerson(p);
  const base = Bones.alloc(p.nb);
  if (base < 0) return -1;
  const r = p.M ? rootOn(p.M, p.lx, p.ly, p.lz, p.lyaw, p.sc) : rootAt(p.x, p.y, p.z, p.yaw, p.sc);
  emitBones(r, base, p.nb);
  const P0 = p.pools;
  for (let i = 0; i < P0.length; i++) {
    if (lod === 2 && FACIAL[P0[i].name]) continue;
    Pools.add(P0[i], lod, base, fade, p.c0, p.c1, p.c2, p.c3);
  }
  return base;
}
/* 取某根骨头上一点的世界坐标（须紧跟在 drawMan/posePerson 之后调用） */
function bonePt(i, x, y, z, out) {
  const a = ap(i, x, y, z, 0),
    b = ap(i, x, y, z, 1),
    c = ap(i, x, y, z, 2),
    r = ROOT;
  out[0] = r[0] * a + r[1] * b + r[2] * c + r[3];
  out[1] = r[4] * a + r[5] * b + r[6] * c + r[7];
  out[2] = r[8] * a + r[9] * b + r[10] * c + r[11];
  return out;
}
