/* ============================================================
 * 05-people  人物：16 根骨头的骨架、五种衣身、十来种冠帽、随身物件、动作
 *   面朝 +Z，左手在 +X。上臂/前臂/手可用角度摆，也可用 IK 指定手的落点。
 * ============================================================ */
const JT = {
  spine: 0.98,
  neck: 1.385,
  shX: 0.172,
  shY: 1.335,
  elX: 0.19,
  elY: 1.078,
  haX: 0.2,
  haY: 0.795,
  hipX: 0.085,
  hipY: 0.885,
  knY: 0.478,
  ankY: 0.085,
  UA: 0.258,
  FA: 0.284,
  TH: 0.407,
  SH: 0.393
};
const B_HIP = 0,
  B_CH = 1,
  B_HD = 2,
  B_LU = 3,
  B_LF = 4,
  B_RU = 5,
  B_RF = 6,
  B_LT = 7,
  B_LS = 8,
  B_RT = 9,
  B_RS = 10,
  B_MT = 11,
  B_MS = 12,
  B_P0 = 13,
  B_P1 = 14,
  B_P2 = 15;
const SL = { TOP: 1, BOT: 2, ACC: 3, SKIN: 4, LIT: 5 };
const HAIR = [0.17, 0.125, 0.09],
  INKB = [0.13, 0.1, 0.075],
  STRAW = [0.72, 0.58, 0.36],
  WOODC = [0.56, 0.41, 0.26],
  ROPEC = [0.5, 0.38, 0.22];

/* 细节级：2 近看，1 中景，0 远景（每级由同一套造型函数按环数增减生成） */
let LV = 2;
const NF = (h, l, f) => (LV === 2 ? h : LV === 1 ? l : f);

/* ---------------- 造型 ---------------- */
const Body = {
  ring(y, rx, zf, zb, n, cx = 0) {
    const o = [];
    for (let i = 0; i < n; i++) {
      const t = -PI / 2 + (i / n) * TAU + PI / 2,
        c = Math.cos(t),
        s = Math.sin(t);
      o.push([cx + c * rx, y, s > 0 ? s * zf : s * zb]);
    }
    return o;
  },
  /* 头：下颌收窄、后脑饱满，五官用小几何贴出 */
  head(g, hi) {
    const n = NF(14, 7, 5);
    g.bone(B_HD).slot(SL.SKIN).tex(TX.plain).col([1, 1, 1]);
    const prof = hi
      ? [
          [1.392, 0.03, 0.05, 0.012],
          [1.404, 0.05, 0.07, 0.03],
          [1.425, 0.064, 0.08, 0.048],
          [1.455, 0.073, 0.0835, 0.064],
          [1.49, 0.0795, 0.0835, 0.078],
          [1.525, 0.082, 0.081, 0.087],
          [1.56, 0.0815, 0.0815, 0.09],
          [1.595, 0.077, 0.074, 0.086],
          [1.628, 0.058, 0.054, 0.066],
          [1.648, 0.028, 0.026, 0.032]
        ]
      : LV
        ? [
            [1.395, 0.045, 0.066, 0.02],
            [1.44, 0.072, 0.083, 0.055],
            [1.51, 0.083, 0.083, 0.084],
            [1.585, 0.078, 0.076, 0.088],
            [1.645, 0.03, 0.03, 0.035]
          ]
        : [
            [1.395, 0.055, 0.072, 0.03],
            [1.51, 0.085, 0.085, 0.086],
            [1.63, 0.05, 0.05, 0.055]
          ];
    g.loft(
      prof.map(p => this.ring(p[0], p[1], p[2], p[3], n)),
      true,
      LV ? 3 : 0,
      true
    );
    if (!LV) return;
    g.bone(B_HD, B_CH, 0.5);
    g.cyl(0, 1.33, -0.008, 0.05, 1.425, 0.046, hi ? 9 : 5, 0);
    if (!hi) {
      g.slot(SL.LIT).col(HAIR);
      g.quad([-0.045, 1.518, 0.0845], [0.045, 1.518, 0.0845], [0.045, 1.534, 0.0835], [-0.045, 1.534, 0.0835]);
      return;
    }
    g.bone(B_HD).col([0.97, 0.93, 0.9]); // 鼻
    g.tri([-0.0135, 1.487, 0.0825], [0, 1.4845, 0.1035], [0, 1.532, 0.0835]);
    g.tri([0, 1.4845, 0.1035], [0.0135, 1.487, 0.0825], [0, 1.532, 0.0835]);
    g.tri([-0.0135, 1.487, 0.0825], [0.0135, 1.487, 0.0825], [0, 1.4845, 0.1035]);
    for (const s of [-1, 1]) {
      g.slot(SL.SKIN)
        .col([0.96, 0.9, 0.86])
        .ball(s * 0.083, 1.512, -0.006, 0.011, 0.024, 0.015, 7, 5); // 耳
      g.slot(SL.LIT)
        .col([0.9, 0.84, 0.74])
        .ball(s * 0.0315, 1.5235, 0.0745, 0.0145, 0.0062, 0.0075, 8, 4);
      g.col([0.09, 0.06, 0.045]).ball(s * 0.0305, 1.5232, 0.079, 0.0062, 0.006, 0.0048, 6, 4); // 眼
      g.col([0.13, 0.09, 0.065]);
      g.quad([s * 0.0475, 1.5275, 0.0735], [s * 0.0155, 1.5275, 0.0838], [s * 0.0165, 1.5312, 0.0838], [s * 0.047, 1.5312, 0.0735], true); // 上睑
      g.quad([s * 0.05, 1.5425, 0.073], [s * 0.015, 1.5465, 0.0843], [s * 0.0155, 1.55, 0.0838], [s * 0.048, 1.5465, 0.0722], true);
    } // 眉
    g.col([0.55, 0.3, 0.235]);
    g.quad([-0.0175, 1.4565, 0.0838], [0.0175, 1.4565, 0.0838], [0.0125, 1.4615, 0.085], [-0.0125, 1.4615, 0.085], true);
    g.col([0.38, 0.2, 0.15]);
    g.quad([-0.0195, 1.4556, 0.0838], [0.0195, 1.4556, 0.0838], [0.0175, 1.4574, 0.0845], [-0.0175, 1.4574, 0.0845], true);
  },
  /* 躯干：腰→肩→颈根 */
  torso(g, hi, o) {
    const n = NF(14, 7, 6),
      w = o.w || 1,
      sl = o.slot || SL.TOP;
    g.slot(sl)
      .tex(o.tex === undefined ? TX.cloth : o.tex)
      .col([1, 1, 1]);
    const R = hi
      ? [
          [0.945, 0.138, 0.104, 0.1],
          [0.99, 0.135, 0.102, 0.098],
          [1.06, 0.142, 0.11, 0.102],
          [1.15, 0.156, 0.121, 0.108],
          [1.24, 0.168, 0.122, 0.108],
          [1.295, 0.17, 0.11, 0.099],
          [1.335, 0.146, 0.088, 0.084],
          [1.366, 0.1, 0.07, 0.069],
          [1.398, 0.058, 0.055, 0.054]
        ]
      : LV
        ? [
            [0.945, 0.138, 0.104, 0.1],
            [1.06, 0.142, 0.11, 0.102],
            [1.24, 0.17, 0.122, 0.108],
            [1.335, 0.16, 0.092, 0.088],
            [1.395, 0.062, 0.058, 0.056]
          ]
        : [
            [0.945, 0.138, 0.104, 0.1],
            [1.24, 0.172, 0.122, 0.108],
            [1.385, 0.075, 0.064, 0.062]
          ];
    g.loft(
      R.map(p => this.ring(p[0], p[1] * w, p[2] * w, p[3] * w, n)),
      true,
      0,
      true,
      null,
      i => g.bone(i === 0 ? B_HIP : B_CH, i <= 1 ? B_HIP : B_CH, i === 1 && LV ? 0.5 : 1)
    );
    g.bone(B_CH);
  },
  /* 交领右衽：两条斜襟 + 里衣白领；圆领：一圈领沿 */
  collar(g, hi, kind) {
    g.bone(B_CH).tex(TX.plain);
    if (!LV) {
      g.slot(SL.LIT).col([0.9, 0.84, 0.72]);
      g.tri([-0.044, 1.4, 0.04], [0.044, 1.4, 0.04], [0, 1.28, 0.1255], true);
      return;
    }
    if (kind === 'round') {
      g.slot(SL.ACC).col([1, 1, 1]);
      g.lathe(
        [
          [0.06, 1.392],
          [0.068, 1.398],
          [0.064, 1.408],
          [0.054, 1.404]
        ],
        hi ? 12 : 6,
        0,
        0,
        1,
        0.95
      );
      if (hi) {
        g.slot(SL.LIT).col([0.2, 0.15, 0.11]);
        g.ball(-0.062, 1.375, 0.058, 0.008, 0.008, 0.008, 5, 3);
      }
      return;
    }
    const band = (pts, wd, off) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i],
          b = pts[i + 1];
        let dx = b[0] - a[0],
          dy = b[1] - a[1];
        const l = hypot(dx, dy);
        const nx = (-dy / l) * wd,
          ny = (dx / l) * wd;
        g.quad(
          [a[0] - nx, a[1] - ny, a[2] + off],
          [a[0] + nx, a[1] + ny, a[2] + off],
          [b[0] + nx, b[1] + ny, b[2] + off],
          [b[0] - nx, b[1] - ny, b[2] + off],
          true
        );
      }
    };
    g.slot(SL.LIT).col([0.9, 0.84, 0.72]);
    g.tri([-0.044, 1.4, 0.04], [0.044, 1.4, 0.04], [0, 1.3, 0.1235], true); // 里衣
    g.slot(SL.ACC).col([1, 1, 1]);
    band(
      [
        [-0.052, 1.408, 0.018],
        [-0.04, 1.355, 0.082],
        [0.002, 1.272, 0.1245]
      ],
      0.0135,
      0.004
    );
    band(
      [
        [0.052, 1.408, 0.018],
        [0.04, 1.355, 0.084],
        [-0.018, 1.25, 0.13],
        [-0.066, 1.13, 0.1185],
        [-0.09, 1.0, 0.092]
      ],
      0.0145,
      0.009
    );
    if (hi) {
      g.lathe(
        [
          [0.056, 1.395],
          [0.062, 1.41],
          [0.057, 1.418]
        ],
        10,
        0,
        -0.004,
        1,
        0.92,
        PI * 1.05,
        PI * 1.95
      );
    }
  },
  belt(g, hi, y = 0.975, r = 1, knot = 1) {
    if (!LV) return;
    const n = NF(14, 7, 5);
    g.bone(B_HIP, B_CH, 0.6).slot(SL.ACC).tex(TX.plain).col([0.92, 0.92, 0.92]);
    g.loft(
      [
        this.ring(y - 0.024, 0.15 * r, 0.119 * r, 0.115 * r, n), // 下沿放宽一点，压住裙腰
        this.ring(y - 0.021, 0.155 * r, 0.124 * r, 0.12 * r, n),
        this.ring(y + 0.02, 0.149 * r, 0.116 * r, 0.112 * r, n),
        this.ring(y + 0.022, 0.142 * r, 0.109 * r, 0.105 * r, n)
      ],
      true,
      0,
      true
    );
    if (hi && knot) {
      g.bone(B_HIP).ball(0.03, y - 0.002, 0.119 * r, 0.016, 0.013, 0.01, 6, 4);
      g.quad([0.018, y - 0.17, 0.15 * r], [0.038, y - 0.165, 0.15 * r], [0.04, y, 0.122 * r], [0.024, y, 0.122 * r], true);
      g.quad([0.04, y - 0.13, 0.146 * r], [0.058, y - 0.125, 0.143 * r], [0.046, y, 0.12 * r], [0.032, y, 0.122 * r], true);
    }
  },
  /* 裙/袍摆：每圈顶点按左右与高低分配骨头，走路坐下都跟腿 */
  skirt(g, hi, rings, slot, tex, col = [1, 1, 1], pleat = 0) {
    if (!LV && rings.length > 3) rings = [rings[0], rings[rings.length >> 1], rings[rings.length - 1]];
    const n = NF(18, 8, 6);
    g.slot(slot).tex(tex).col(col);
    const RR = rings.map((p, i) => {
      const o = [];
      for (let j = 0; j < n; j++) {
        const t = (j / n) * TAU,
          c = Math.cos(t),
          s = Math.sin(t),
          f = 1 + pleat * (p[4] || 0) * Math.sin(t * 6 + 1) + (hi ? 0.035 * (p[4] || 0) * Math.sin(t * 3.0 + i) : 0);
        o.push([c * p[1] * f, p[0], (s > 0 ? s * p[2] : s * p[3]) * f]);
      }
      return o;
    });
    const fn = (i, j, p) => {
      const y = rings[i][0],
        side = clamp(Math.abs(p[0]) / (rings[i][1] * 0.62), 0, 1),
        L = p[0] >= 0;
      if (i === 0) {
        g.bone(B_HIP);
        return;
      }
      const low = y < JT.knY - 0.02,
        a = low ? (L ? B_LS : B_RS) : L ? B_LT : B_RT,
        b = low ? B_MS : B_MT;
      if (y > 0.8) g.bone(b, B_HIP, 0.5);
      else g.bone(a, b, side);
    };
    g.loft(RR, true, 0, true, null, fn);
    if (hi) {
      const m = RR.map(r => r.map(p => [p[0] * 0.965, p[1], p[2] * 0.965]));
      g.col([col[0] * 0.5, col[1] * 0.5, col[2] * 0.5]);
      g.loft(m, true, 0, false, null, fn);
    }
  },
  arm(g, hi, s, o) {
    // s=+1 左 -1 右
    const n = NF(9, 5, 4),
      U = s > 0 ? B_LU : B_RU,
      F = s > 0 ? B_LF : B_RF,
      sx = JT.shX * s,
      ex = JT.elX * s,
      hx = JT.haX * s;
    const sl = o.bare ? SL.SKIN : SL.TOP,
      tx = o.bare ? TX.plain : TX.cloth;
    g.slot(sl).tex(tx).col([1, 1, 1]);
    const R = (x, y, z, rx, rz) => {
      const q = [];
      for (let i = 0; i < n; i++) {
        const t = (i / n) * TAU;
        q.push([x + Math.cos(t) * rx, y, z + Math.sin(t) * rz]);
      }
      return q;
    };
    const k = o.bare ? 0.82 : 1,
      W = o.wide || 0;
    const up = [
      R(sx * 0.78, 1.346, 0, 0.026 * k, 0.04 * k),
      R(sx * 0.92, 1.334, 0, 0.046 * k, 0.056 * k),
      R(sx * 1.0, 1.288, 0, 0.056 * k, 0.061 * k),
      R(lerp(sx, ex, 0.55), 1.19, 0, 0.05 * k + W * 0.01, 0.055 * k + W * 0.012),
      R(ex, JT.elY, -0.002, 0.047 * k + W * 0.014, 0.052 * k + W * 0.018)
    ];
    g.loft(hi ? up : [up[0], up[2], up[4]], true, 0, true, null, i => {
      const m = hi ? 4 : 2;
      g.bone(U, i === m ? F : B_CH, i === m ? 0.5 : i === 0 ? 0.55 : 1);
    });
    const cuff = o.short ? 0.97 : 0.87; // 袖口高度
    const lo = [
      R(ex, JT.elY, -0.002, 0.047 * k + W * 0.014, 0.052 * k + W * 0.018),
      R(lerp(ex, hx, 0.35), lerp(JT.elY, cuff, 0.5), 0.002 - W * 0.018, 0.043 * k + W * 0.014, 0.046 * k + W * 0.042),
      R(lerp(ex, hx, 0.8), cuff, 0.006 - W * 0.056, 0.04 * k + W * 0.02, 0.043 * k + W * 0.098)
    ];
    if (o.bare) {
      lo[2] = R(hx, 0.862, 0.008, 0.024, 0.021);
      lo[1] = R(lerp(ex, hx, 0.4), 0.985, 0.002, 0.038, 0.038);
    }
    if (!LV) {
      g.loft([lo[0], lo[2]], true, 0, true, null, () => g.bone(F));
      g.bone(F).slot(SL.SKIN).tex(TX.plain).col([1, 1, 1]);
      g.ball(hx, 0.815, 0.01, 0.024, 0.06, 0.034, 4, 2);
      return;
    }
    g.loft(lo, true, 0, true, null, i => (i ? g.bone(F) : g.bone(U, F, 0.5))); // 肘上那圈与上臂同一写法，两截才严丝合缝
    if (!o.bare) {
      g.bone(F).col([0.42, 0.38, 0.36]);
      const c = lo[2];
      g.loft([c, c.map(p => [lerp(p[0], hx, 0.5), p[1] + 0.012, lerp(p[2], 0.008, 0.5)])], true, 0, false);
      if (hi && o.trim) {
        g.slot(SL.ACC).col([1, 1, 1]);
        g.loft(
          [
            c.map(p => [p[0] * 1.0 + (p[0] - hx) * 0.04, p[1] + 0.022, p[2] * 1.04]),
            c.map(p => [p[0] + (p[0] - hx) * 0.05, p[1] - 0.002, p[2] * 1.05])
          ],
          true,
          0,
          true
        );
      }
    }
    // 腕与手
    g.bone(F).slot(SL.SKIN).tex(TX.plain).col([1, 1, 1]);
    const top = o.short ? 1.0 : 0.9;
    if (!o.bare) g.cyl(hx, 0.845, 0.008, 0.021, top, 0.027, hi ? 7 : 4, 0);
    if (hi) {
      g.loft(
        [
          R(hx, 0.858, 0.008, 0.019, 0.021),
          R(hx - s * 0.002, 0.825, 0.01, 0.021, 0.034),
          R(hx - s * 0.004, 0.795, 0.012, 0.0185, 0.039),
          R(hx - s * 0.007, 0.77, 0.0125, 0.012, 0.0355)
        ],
        true,
        3,
        true
      );
      // 四指微屈，长短不一：食指在前，挨着拇指
      for (const [z, l] of [
        [-0.0285, 0.74],
        [-0.0095, 0.92],
        [0.0095, 1],
        [0.028, 0.9]
      ])
        g.tube(
          [
            [hx - s * 0.006, 0.788, 0.0125 + z * 0.96],
            [hx - s * 0.0125, 0.788 - 0.03 * l, 0.0125 + z],
            [hx - s * 0.0245, 0.788 - 0.053 * l, 0.0125 + z * 0.94]
          ],
          [0.0098, 0.0094, 0.0068],
          6,
          2
        );
      g.tube(
        [
          [hx - s * 0.006, 0.832, 0.038],
          [hx - s * 0.013, 0.806, 0.057],
          [hx - s * 0.02, 0.78, 0.057]
        ],
        [0.0125, 0.0115, 0.0078],
        6,
        2
      );
    } else g.ball(hx, 0.8, 0.01, 0.022, 0.05, 0.032, 5, 3);
  },
  leg(g, hi, s, o) {
    const n = NF(9, 5, 4),
      T = s > 0 ? B_LT : B_RT,
      S = s > 0 ? B_LS : B_RS,
      hx = JT.hipX * s,
      kx = 0.09 * s;
    const R = (x, y, z, rx, rz) => {
      const q = [];
      for (let i = 0; i < n; i++) {
        const t = (i / n) * TAU;
        q.push([x + Math.cos(t) * rx, y, z + Math.sin(t) * rz]);
      }
      return q;
    };
    const f = o.loose || 1;
    g.slot(SL.BOT).tex(TX.cloth).col([1, 1, 1]);
    // 衣摆盖着的地方只做衣沿以上一小截：再往上，迈步、骑马、盘坐时会从衣裳里顶出来
    const hip = o.long
      ? R(kx, 0.64, 0.006, 0.05 * f, 0.056 * f)
      : o.mid
        ? R(kx, 0.72, 0.004, 0.05 * f, 0.054 * f)
        : R(hx, 0.9, 0, 0.082 * f, 0.092 * f);
    if (!LV) {
      g.loft([hip, R(kx, JT.knY, 0.008, 0.06 * f, 0.064 * f)], true, 0, true, null, i => g.bone(i ? S : T, T, i ? 0.5 : 1));
      g.bone(S);
      if (o.shin === 'bare') g.slot(SL.SKIN).tex(TX.plain);
      else g.slot(SL.LIT).tex(TX.cloth).col([0.84, 0.75, 0.6]);
      g.loft([R(kx, JT.knY, 0.008, 0.058 * f, 0.062 * f), R(kx, 0.06, 0, 0.034, 0.04)], true, 0, true, null, i =>
        i ? g.bone(S) : g.bone(S, T, 0.5)
      );
      g.bone(S)
        .slot(SL.LIT)
        .tex(TX.plain)
        .col(o.shoe || INKB);
      g.box(kx, 0, 0.045, 0.078, 0.075, 0.2, 1);
      return;
    }
    const knee = R(kx, JT.knY, 0.008, 0.06 * f, 0.064 * f);
    if (o.long) g.loft([hip, knee], true, 0, true, null, i => (i ? g.bone(T, S, 0.5) : g.bone(T)));
    else if (o.mid)
      g.loft([hip, R(kx, 0.61, 0.006, 0.062 * f, 0.068 * f), knee], true, 0, true, null, i => (i > 1 ? g.bone(T, S, 0.5) : g.bone(T)));
    else
      g.loft(
        [R(hx * 0.9, 0.93, 0, 0.05 * f, 0.078 * f), R(hx, 0.8, 0, 0.074 * f, 0.086 * f), R(kx, 0.62, 0.006, 0.068 * f, 0.076 * f), knee],
        true,
        0,
        true,
        null,
        i => g.bone(i === 0 ? B_HIP : T, i === 3 ? S : i === 0 ? B_HIP : T, i === 3 ? 0.5 : 1)
      );
    const bareShin = o.shin === 'bare';
    const lowY = bareShin ? 0.37 : 0.17;
    g.loft(
      [
        R(kx, JT.knY, 0.008, 0.06 * f, 0.064 * f),
        R(kx, 0.4, -0.004, 0.058 * f, 0.062 * f),
        R(kx, lowY, -0.002, (bareShin ? 0.062 : 0.046) * f, (bareShin ? 0.066 : 0.05) * f)
      ],
      true,
      0,
      true,
      null,
      i => (i ? g.bone(S) : g.bone(T, S, 0.5))
    );
    g.bone(S);
    if (bareShin) {
      g.slot(SL.SKIN).tex(TX.plain).col([1, 1, 1]);
      g.loft(
        [
          R(kx, 0.42, -0.004, 0.045, 0.05),
          R(kx, 0.33, -0.012, 0.044, 0.05),
          R(kx, 0.2, -0.004, 0.031, 0.034),
          R(kx, 0.085, 0, 0.029, 0.033)
        ],
        true,
        0,
        true
      );
    } else {
      g.slot(SL.LIT).tex(TX.cloth).col([0.84, 0.75, 0.6]);
      g.loft([R(kx, 0.21, -0.003, 0.04, 0.044), R(kx, 0.16, -0.002, 0.037, 0.042), R(kx, 0.075, 0.002, 0.036, 0.042)], true, 0, true);
      if (hi) {
        g.col([0.36, 0.27, 0.19]).tex(TX.plain);
        g.loft([R(kx, 0.092, -0.003, 0.04, 0.046), R(kx, 0.108, -0.003, 0.041, 0.047)], true, 0, true);
      }
    }
    // 鞋
    g.slot(SL.LIT)
      .tex(TX.plain)
      .col(o.shoe || INKB);
    const F = (y, w, a, b) => {
      const m = hi ? 10 : 6,
        q = [];
      for (let i = 0; i < m; i++) {
        const t = (i / m) * TAU,
          c = Math.cos(t),
          z = Math.sin(t);
        q.push([kx + s * (z > 0 ? 0.01 * z : 0) + c * w * (z > 0.3 ? 1.02 - 0.22 * (z - 0.3) : 1), y, z > 0 ? z * a : z * b]);
      }
      return q;
    };
    g.loft(
      [
        F(0.0, 0.04, 0.15, 0.062),
        F(0.022, 0.043, 0.155, 0.066),
        F(0.05, 0.04, 0.128, 0.064),
        F(0.082, 0.036, 0.06, 0.052),
        F(0.098, 0.032, 0.04, 0.044)
      ],
      true,
      3,
      true
    );
    if (hi) {
      g.col([0.78, 0.7, 0.55]);
      g.loft([F(-0.001, 0.044, 0.157, 0.068), F(0.014, 0.0445, 0.158, 0.069)], true, 0, true);
    }
  },
  /* —— 五种衣身 —— */
  robe(hi) {
    // 长袍：士人、商贾、官人、僧道
    const g = new Geo(3000);
    this.leg(g, hi, 1, { loose: 0.8, long: 1 });
    this.leg(g, hi, -1, { loose: 0.8, long: 1 });
    this.torso(g, hi, { w: 1.03 });
    this.collar(g, hi, 'cross');
    this.belt(g, hi, 0.985, 1.04);
    this.skirt(
      g,
      hi,
      [
        [0.97, 0.146, 0.116, 0.112, 0],
        [0.84, 0.168, 0.14, 0.134, 0.3],
        [0.62, 0.182, 0.16, 0.152, 0.6],
        [0.46, 0.19, 0.172, 0.162, 0.8],
        [0.28, 0.204, 0.188, 0.176, 1],
        [0.115, 0.222, 0.208, 0.194, 1.2]
      ],
      SL.TOP,
      TX.cloth
    );
    for (const s of [1, -1]) this.arm(g, hi, s, { wide: 1, trim: 1 });
    this.head(g, hi);
    return g;
  },
  gown(hi) {
    // 圆领袍：公差、富人
    const g = new Geo(3000);
    this.leg(g, hi, 1, { loose: 0.9, long: 1 });
    this.leg(g, hi, -1, { loose: 0.9, long: 1 });
    this.torso(g, hi, { w: 1.05 });
    this.collar(g, hi, 'round');
    this.belt(g, hi, 0.975, 1.06, 0);
    this.skirt(
      g,
      hi,
      [
        [0.97, 0.148, 0.118, 0.114, 0],
        [0.82, 0.172, 0.146, 0.138, 0.3],
        [0.62, 0.186, 0.164, 0.156, 0.6],
        [0.45, 0.194, 0.176, 0.166, 0.8],
        [0.26, 0.206, 0.188, 0.178, 1]
      ],
      SL.TOP,
      TX.cloth
    );
    for (const s of [1, -1]) this.arm(g, hi, s, { wide: 0.45, trim: 0 });
    this.head(g, hi);
    return g;
  },
  coat(hi) {
    // 短褐：力夫、小贩、船工
    const g = new Geo(3000);
    this.leg(g, hi, 1, { mid: 1, shoe: [0.52, 0.4, 0.25] });
    this.leg(g, hi, -1, { mid: 1, shoe: [0.52, 0.4, 0.25] });
    this.torso(g, hi, {});
    this.collar(g, hi, 'cross');
    this.belt(g, hi);
    this.skirt(
      g,
      hi,
      [
        [0.965, 0.144, 0.112, 0.108, 0],
        [0.83, 0.165, 0.138, 0.13, 0.5],
        [0.7, 0.18, 0.158, 0.15, 1],
        [0.585, 0.194, 0.174, 0.166, 1.4]
      ],
      SL.TOP,
      TX.cloth
    );
    for (const s of [1, -1]) this.arm(g, hi, s, { short: 0 });
    this.head(g, hi);
    return g;
  },
  bare(hi) {
    // 赤膊短裤：弓匠、拉纤、扛活
    const g = new Geo(3000);
    this.leg(g, hi, 1, { shin: 'bare', shoe: [0.52, 0.4, 0.25], loose: 1.12 });
    this.leg(g, hi, -1, { shin: 'bare', shoe: [0.52, 0.4, 0.25], loose: 1.12 });
    this.torso(g, hi, { slot: SL.SKIN, tex: TX.plain });
    this.belt(g, hi, 0.96, 1.02);
    if (hi) {
      g.bone(B_CH).slot(SL.LIT).tex(TX.plain).col([0.5, 0.33, 0.23]);
      for (const s of [-1, 1]) {
        g.quad([s * 0.012, 1.232, 0.1262], [s * 0.105, 1.222, 0.1045], [s * 0.105, 1.226, 0.1045], [s * 0.012, 1.236, 0.1262], true);
        g.ball(s * 0.066, 1.243, 0.1165, 0.006, 0.006, 0.004, 5, 3);
      }
      g.quad([-0.002, 1.05, 0.114], [0.002, 1.05, 0.114], [0.002, 1.21, 0.1262], [-0.002, 1.21, 0.1262], true);
      g.ball(0, 1.035, 0.1095, 0.005, 0.006, 0.003, 5, 3);
    }
    this.skirt(
      g,
      hi,
      [
        [0.955, 0.142, 0.11, 0.106, 0],
        [0.84, 0.158, 0.132, 0.124, 0.6],
        [0.72, 0.168, 0.146, 0.138, 1.2]
      ],
      SL.BOT,
      TX.cloth
    );
    for (const s of [1, -1]) this.arm(g, hi, s, { bare: 1 });
    this.head(g, hi);
    return g;
  },
  lady(hi) {
    // 襦裙、褙子
    const g = new Geo(3000);
    this.leg(g, hi, 1, { loose: 0.75, long: 1, shoe: [0.45, 0.26, 0.2] });
    this.leg(g, hi, -1, { loose: 0.75, long: 1, shoe: [0.45, 0.26, 0.2] });
    this.torso(g, hi, { w: 0.93 });
    this.collar(g, hi, 'cross');
    this.skirt(
      g,
      hi,
      [
        [1.02, 0.134, 0.108, 0.104, 0],
        [0.84, 0.158, 0.134, 0.13, 0.4],
        [0.62, 0.178, 0.156, 0.15, 0.8],
        [0.46, 0.188, 0.17, 0.162, 1],
        [0.26, 0.206, 0.19, 0.18, 1.2],
        [0.075, 0.23, 0.214, 0.202, 1.5]
      ],
      SL.BOT,
      TX.cloth,
      [1, 1, 1],
      0.03
    );
    this.skirt(
      g,
      hi,
      [
        [1.03, 0.139, 0.113, 0.109, 0],
        [0.86, 0.166, 0.142, 0.138, 0.4],
        [0.66, 0.186, 0.165, 0.16, 0.8]
      ],
      SL.TOP,
      TX.cloth
    );
    this.belt(g, hi, 1.03, 0.99);
    for (const s of [1, -1]) this.arm(g, hi, s, { wide: 0.7, trim: 1 });
    this.head(g, hi);
    return g;
  }
};
/* ---------------- 冠帽、发式、须 ---------------- */
const Hat = {
  _hair(g, hi, top = 1) {
    const n = NF(14, 7, 5);
    g.bone(B_HD).slot(SL.LIT).tex(TX.fur).col(HAIR);
    const P = [];
    const m = NF(6, 3, 2);
    for (let i = 0; i <= m; i++) {
      const f = i / m;
      const o = [];
      for (let j = 0; j < n; j++) {
        const t = (j / n) * TAU,
          c = Math.cos(t),
          s = Math.sin(t);
        const front = clamp(s, 0, 1),
          back = clamp(-s, 0, 1);
        const y0 = lerp(1.522, 1.592, Math.pow(front, 0.6)) - back * 0.092,
          y1 = 1.668,
          y = lerp(y0, y1, f),
          q = Math.sqrt(Math.max(0, 1 - ((y - 1.535) / 0.137) ** 2));
        const rr = f === 1 ? 0.002 : 1;
        o.push([c * 0.0885 * q * rr, y, (s > 0 ? s * 0.0865 : s * 0.0975) * q * rr]);
      }
      P.push(o);
    }
    if (top) g.loft(P, true, 0, true);
  },
  bun(hi) {
    const g = new Geo(400);
    this._hair(g, hi);
    g.col(HAIR, 1.05).ball(0, 1.7, -0.012, 0.034, 0.036, 0.034, hi ? 9 : 5, hi ? 6 : 3);
    g.slot(SL.ACC).tex(TX.plain).col([0.9, 0.9, 0.9]);
    g.lathe(
      [
        [0.03, 1.664],
        [0.036, 1.672],
        [0.034, 1.684],
        [0.028, 1.688]
      ],
      hi ? 10 : 5,
      0,
      -0.012
    );
    if (hi) {
      g.quad([-0.012, 1.6, -0.098], [-0.002, 1.6, -0.1], [-0.004, 1.675, -0.045], [-0.014, 1.675, -0.045], true);
      g.quad([0.006, 1.585, -0.1], [0.018, 1.585, -0.099], [0.016, 1.675, -0.045], [0.004, 1.675, -0.045], true);
    }
    return g;
  },
  wrap(hi) {
    // 力夫裹头巾，前额打结
    const g = new Geo(400),
      n = NF(14, 7, 5);
    this._hair(g, hi);
    g.slot(SL.ACC).tex(TX.cloth).col([0.55, 0.52, 0.5]);
    const r = (y, a, f, b) => Body.ring(y, a, f, b, n);
    g.loft(
      [
        r(1.566, 0.0905, 0.0895, 0.099),
        r(1.6, 0.092, 0.09, 0.1),
        r(1.645, 0.078, 0.074, 0.086),
        r(1.682, 0.046, 0.046, 0.056),
        r(1.698, 0.012, 0.012, 0.02)
      ],
      true,
      2,
      true
    );
    g.ball(0, 1.7, -0.022, 0.032, 0.028, 0.03, hi ? 8 : 5, hi ? 5 : 3);
    if (hi) {
      g.ball(0.004, 1.59, 0.096, 0.014, 0.011, 0.009, 6, 4);
      g.tri([0.008, 1.59, 0.098], [0.045, 1.612, 0.082], [0.04, 1.592, 0.088], true);
      g.tri([-0.002, 1.59, 0.098], [-0.036, 1.616, 0.084], [-0.036, 1.597, 0.09], true);
    }
    return g;
  },
  futou(hi) {
    // 幞头：前低后高，软脚垂肩
    const g = new Geo(500),
      n = NF(14, 7, 5);
    this._hair(g, hi);
    g.slot(SL.LIT).tex(TX.cloth).col([0.2, 0.165, 0.135]);
    const r = (y, a, f, b) => Body.ring(y, a, f, b, n);
    g.loft(
      [
        r(1.56, 0.0915, 0.0905, 0.0995),
        r(1.602, 0.094, 0.092, 0.1015),
        r(1.64, 0.087, 0.078, 0.096),
        r(1.664, 0.066, 0.054, 0.082),
        r(1.672, 0.03, 0.02, 0.05)
      ],
      true,
      2,
      true
    );
    const k = (y, a, f, b) => Body.ring(y, a, f, b, n).map(p => [p[0], p[1], p[2] - 0.026]);
    g.loft(
      [k(1.645, 0.064, 0.046, 0.068), k(1.695, 0.06, 0.045, 0.062), k(1.728, 0.044, 0.034, 0.046), k(1.738, 0.012, 0.01, 0.014)],
      true,
      2,
      true
    );
    if (hi) {
      g.col([0.15, 0.12, 0.1]);
      g.loft([r(1.558, 0.093, 0.092, 0.101), r(1.574, 0.0935, 0.0925, 0.1015)], true, 0, true);
      for (const s of [-1, 1])
        g.surf(
          1,
          4,
          (u, v) => [s * (0.018 + 0.045 * v + (u - 0.5) * 0.026), 1.585 - 0.16 * v, -0.103 - 0.03 * Math.sin(v * PI * 0.8)],
          true
        );
    } else
      for (const s of [-1, 1])
        g.quad([s * 0.03, 1.44, -0.12], [s * 0.06, 1.44, -0.12], [s * 0.035, 1.585, -0.1], [s * 0.01, 1.585, -0.1], true);
    return g;
  },
  tall(hi) {
    // 高装巾子（东坡巾）
    const g = new Geo(500);
    this._hair(g, hi);
    g.slot(SL.LIT).tex(TX.cloth).col([0.185, 0.155, 0.13]);
    const box = (w, d, y0, y1, k) => {
      const q = (y, a, b) => [
        [a, y, b - 0.008],
        [-a, y, b - 0.008],
        [-a, y, -b - 0.008],
        [a, y, -b - 0.008]
      ];
      g.loft([q(y0, w, d), q(y1, w * k, d * k)], true, 2, true);
    };
    box(0.08, 0.086, 1.575, 1.752, 1.03);
    g.col([0.15, 0.125, 0.105]);
    box(0.089, 0.097, 1.562, 1.655, 1.02);
    if (hi)
      for (const s of [-1, 1])
        g.surf(1, 3, (u, v) => [s * (0.03 + 0.02 * v + (u - 0.5) * 0.022), 1.59 - 0.15 * v, -0.112 - 0.02 * v], true);
    return g;
  },
  douli(hi) {
    // 斗笠
    const g = new Geo(500),
      n = NF(20, 9, 7);
    this._hair(g, hi, 1);
    g.slot(SL.LIT).tex(TX.basket).col(STRAW, 0.95);
    const a = [
      [0.255, 1.56],
      [0.2, 1.602],
      [0.11, 1.664],
      [0.05, 1.712],
      [0.008, 1.732]
    ];
    g.lathe(a, n);
    g.col(STRAW, 0.55);
    g.lathe(
      a
        .slice()
        .reverse()
        .map(p => [p[0] * 0.985, p[1] - 0.008]),
      n
    );
    if (hi) {
      g.col(STRAW, 0.75).tex(TX.plain);
      g.lathe(
        [
          [0.25, 1.556],
          [0.259, 1.558],
          [0.258, 1.567],
          [0.25, 1.566]
        ],
        n
      );
      g.col(INKB);
      for (const s of [-1, 1]) g.rod([s * 0.083, 1.575, 0.01], [s * 0.03, 1.392, 0.055], 0.0025, 0.0025, 4, 0);
    }
    return g;
  },
  brim(hi) {
    // 骑者大檐帽，帽后垂纱
    const g = new Geo(500),
      n = NF(20, 9, 7);
    this._hair(g, hi, 1);
    g.slot(SL.LIT).tex(TX.cloth).col([0.24, 0.195, 0.155]);
    g.lathe(
      [
        [0.238, 1.592],
        [0.16, 1.612],
        [0.096, 1.624],
        [0.09, 1.69],
        [0.066, 1.722],
        [0.012, 1.734]
      ],
      n
    );
    g.col([0.13, 0.105, 0.085]);
    g.lathe(
      [
        [0.094, 1.612],
        [0.16, 1.602],
        [0.238, 1.586]
      ],
      n
    );
    if (hi) {
      g.col([0.3, 0.25, 0.2]).ball(0, 1.742, 0, 0.012, 0.012, 0.012, 6, 4);
      g.col([0.3, 0.25, 0.2]);
      g.surf(
        8,
        4,
        (u, v) => {
          const t = PI * (1.12 + 0.76 * u);
          return [Math.cos(t) * (0.225 - 0.04 * v), 1.588 - 0.235 * v, Math.sin(t) * (0.225 - 0.03 * v)];
        },
        true
      );
    }
    return g;
  },
  cap(hi) {
    // 小吏、兵卒：漆纱小帽
    const g = new Geo(400),
      n = NF(14, 7, 5);
    this._hair(g, hi);
    g.slot(SL.LIT).tex(TX.cloth).col([0.19, 0.155, 0.125]);
    const r = (y, a, f, b) => Body.ring(y, a, f, b, n);
    g.loft(
      [r(1.565, 0.0915, 0.0905, 0.0995), r(1.655, 0.09, 0.087, 0.095), r(1.7, 0.078, 0.072, 0.082), r(1.712, 0.03, 0.03, 0.035)],
      true,
      2,
      true
    );
    if (hi) {
      g.slot(SL.ACC).tex(TX.plain).col([0.8, 0.8, 0.8]);
      g.loft([r(1.562, 0.093, 0.092, 0.101), r(1.588, 0.0935, 0.0925, 0.1015)], true, 0, true);
    }
    return g;
  },
  chignon(hi) {
    // 妇人高髻
    const g = new Geo(500);
    this._hair(g, hi);
    g.slot(SL.LIT)
      .tex(TX.fur)
      .col(HAIR)
      .ball(0, 1.705, -0.03, 0.052, 0.055, 0.05, hi ? 10 : 6, hi ? 7 : 3);
    if (hi) {
      for (const s of [-1, 1]) g.ball(s * 0.078, 1.545, -0.03, 0.024, 0.046, 0.04, 8, 5);
      g.slot(SL.ACC).tex(TX.plain).col([1, 1, 1]);
      g.lathe(
        [
          [0.046, 1.662],
          [0.054, 1.67],
          [0.05, 1.68]
        ],
        10,
        0,
        -0.03
      );
      g.slot(SL.LIT).col([0.8, 0.66, 0.4]);
      g.rod([-0.075, 1.7, -0.01], [0.075, 1.715, -0.03], 0.003, 0.002, 4);
      g.ball(-0.075, 1.7, -0.01, 0.009, 0.009, 0.009, 6, 4);
    }
    return g;
  },
  hood(hi) {
    // 盖头风帽：骑驴妇人
    const g = new Geo(500),
      n = NF(14, 7, 5);
    this._hair(g, hi);
    g.slot(SL.ACC).tex(TX.cloth).col([0.92, 0.92, 0.92]);
    const P = [];
    const m = hi ? 8 : 4;
    for (let i = 0; i <= m; i++) {
      const v = i / m,
        o = [];
      for (let j = 0; j <= n; j++) {
        const t = PI * (0.5 + 0.2) + ((TAU - PI * 0.4) * j) / n;
        const drop = 1.75 - v * 0.52,
          q = v < 0.35 ? Math.sin(((v / 0.35) * PI) / 2) : 1 + (v - 0.35) * 0.75;
        o.push([Math.cos(t) * 0.108 * q, drop, Math.sin(t) * 0.118 * q - 0.012]);
      }
      P.push(o);
    }
    g.loft(P, false, 0, false);
    g.col([0.55, 0.55, 0.55]);
    g.loft(
      P.map(r => r.map(p => [p[0] * 0.97, p[1] - 0.004, p[2] * 0.97])),
      false,
      0,
      true
    );
    return g;
  },
  tuft(hi) {
    const g = new Geo(300);
    g.bone(B_HD).slot(SL.LIT).tex(TX.fur).col(HAIR);
    g.ball(0, 1.648, 0.04, 0.036, 0.022, 0.03, hi ? 8 : 5, 4);
    for (const s of [-1, 1]) {
      g.ball(s * 0.068, 1.622, -0.008, 0.026, 0.03, 0.03, hi ? 8 : 5, 4);
      g.ball(s * 0.088, 1.645, -0.014, 0.018, 0.02, 0.018, hi ? 7 : 4, 4);
    }
    return g;
  },
  bald(hi) {
    const g = new Geo(60);
    g.bone(B_HD).slot(SL.LIT).tex(TX.plain).col([0.6, 0.47, 0.36]);
    for (const s of [-1, 1])
      for (let k = 0; k < 3; k++) g.ball(s * 0.016, 1.65 - k * 0.012, 0.012 + k * 0.022, 0.0035, 0.002, 0.0035, 4, 3);
    return g;
  },
  beard(hi) {
    const g = new Geo(200);
    g.bone(B_HD).slot(SL.LIT).tex(TX.fur).col(HAIR, 1.15);
    g.surf(
      6,
      4,
      (u, v) => {
        const x = (u - 0.5) * 2;
        return [x * 0.046 * (1 - v * 0.75), 1.432 - v * 0.115 - (1 - x * x) * 0.012, 0.0845 - 0.004 * Math.abs(x) * 6 + v * 0.012];
      },
      true
    );
    if (hi)
      for (const s of [-1, 1])
        g.quad([s * 0.004, 1.468, 0.0895], [s * 0.04, 1.445, 0.078], [s * 0.036, 1.4535, 0.08], [s * 0.006, 1.4755, 0.0895], true);
    return g;
  },
  goatee(hi) {
    const g = new Geo(120);
    g.bone(B_HD).slot(SL.LIT).tex(TX.fur).col(HAIR, 1.2);
    g.surf(2, 3, (u, v) => [(u - 0.5) * 0.03 * (1 - v * 0.85), 1.418 - v * 0.062, 0.082 + v * 0.01], true);
    if (hi)
      for (const s of [-1, 1])
        g.quad([s * 0.004, 1.4685, 0.0895], [s * 0.036, 1.452, 0.0795], [s * 0.034, 1.457, 0.08], [s * 0.006, 1.4745, 0.0895], true);
    return g;
  },
  whiskers(hi) {
    const g = new Geo(200);
    g.bone(B_HD).slot(SL.LIT).tex(TX.fur).col([0.52, 0.46, 0.38]);
    g.surf(
      6,
      4,
      (u, v) => {
        const x = (u - 0.5) * 2;
        return [x * 0.056 * (1 - v * 0.7), 1.436 - v * 0.15, 0.083 - 0.02 * x * x + v * 0.01];
      },
      true
    );
    if (hi)
      for (const s of [-1, 1])
        g.quad([s * 0.004, 1.468, 0.0895], [s * 0.044, 1.44, 0.076], [s * 0.04, 1.45, 0.078], [s * 0.006, 1.4765, 0.0895], true);
    return g;
  }
};
