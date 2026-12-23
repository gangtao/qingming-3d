/* ============================================================
 * 09-vehicles  车与轿。原点在轮轴正下方地面，面朝 +Z（行进方向）。
 *   骨头：0 车身，1 车轮（两轮同转）
 * ============================================================ */
const WOODD = [0.5, 0.365, 0.235],
  WOODL = [0.64, 0.48, 0.31];
const Cart = {
  /* 车轮：毂、辐、辋、钉 */
  wheel(g, hi, x, r, w = 0.085, spokes = 14, b = 1) {
    g.bone(b).slot(SL.LIT);
    const n = NF(28, 16, 10),
      k = r * 0.865;
    g.push()
      .tr(x, r, 0)
      .rz(PI / 2);
    const ring = (r0, y0, r1, y1, c) => {
      g.col(c);
      let a = -1,
        d = -1;
      const nr = y1 - y0,
        ny = -(r1 - r0),
        l = hypot(nr, ny) || 1;
      for (let i = 0; i <= n; i++) {
        const t = (i / n) * TAU,
          cc = Math.cos(t),
          s = Math.sin(t);
        const p = g.v(cc * r0, y0, s * r0, (cc * nr) / l, ny / l, (s * nr) / l, t * r, 0),
          q = g.v(cc * r1, y1, s * r1, (cc * nr) / l, ny / l, (s * nr) / l, t * r, Math.abs(r1 - r0) + Math.abs(y1 - y0));
        if (i) {
          g.t(a, d, q);
          g.t(a, q, p);
        }
        a = p;
        d = q;
      }
    };
    g.tex(TX.wood);
    ring(r, -w / 2, r, w / 2, [0.46, 0.34, 0.22]);
    ring(r, w / 2, k, w / 2, WOODL);
    ring(k, -w / 2, r, -w / 2, WOODL);
    ring(k, w / 2, k, -w / 2, WOODD);
    g.tex(TX.wood).col(WOODD);
    g.lathe(
      [
        [0.012, -w * 1.35],
        [0.055, -w * 1.3],
        [0.078, -w * 0.6],
        [0.082, w * 0.6],
        [0.055, w * 1.3],
        [0.012, w * 1.35]
      ],
      NF(12, 8, 6)
    );
    const m = NF(spokes, spokes, 7);
    for (let i = 0; i < m; i++) {
      const t = ((i + 0.5) / m) * TAU,
        c = Math.cos(t),
        s = Math.sin(t);
      g.col(WOODL, 0.95);
      const u = NF(0.019, 0.02, 0.032);
      if (LV) g.beam(c * 0.07, 0, s * 0.07, c * k, 0, s * k, u * 1.5, u * 1.6, 48);
      else {
        const px = -s * u,
          pz = c * u;
        g.quad(
          [c * 0.06 - px, 0.012, s * 0.06 - pz],
          [c * k - px, 0.012, s * k - pz],
          [c * k + px, 0.012, s * k + pz],
          [c * 0.06 + px, 0.012, s * 0.06 + pz],
          true
        );
      }
    }
    if (hi) {
      g.tex(TX.plain).col([0.3, 0.24, 0.18]);
      for (let i = 0; i < m; i++) {
        const t = (i / m) * TAU;
        for (const y of [-w * 0.5, w * 0.5]) g.ball((Math.cos(t) * (k + r)) / 2, y, (Math.sin(t) * (k + r)) / 2, 0.014, 0.01, 0.014, 5, 3);
      }
    }
    g.pop();
    g.bone(0);
  },
  _axle(g, hw, r) {
    g.bone(0).slot(SL.LIT).tex(TX.wood).col([0.42, 0.3, 0.19]);
    g.beam(-hw - 0.1, r, 0, hw + 0.1, r, 0, 0.085, 0.085);
  },
  _deck(g, hi, w, z0, z1, y, rails) {
    // 车板、边枨、栏
    g.slot(SL.LIT).tex(TX.plank).col([0.6, 0.45, 0.29]);
    g.box(0, y, (z0 + z1) / 2, w, 0.05, z1 - z0);
    g.tex(TX.wood).col(WOODD);
    for (const s of [-1, 1]) g.beam(s * w * 0.5, y, z0 - 0.1, s * w * 0.5, y, z1 + 0.1, 0.075, 0.1);
    if (LV) for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 4) g.beam(-w * 0.55, y - 0.05, z, w * 0.55, y - 0.05, z, 0.06, 0.05);
    if (rails) {
      const h = rails,
        m = NF(7, 4, 0);
      for (const s of [-1, 1]) {
        g.beam(s * w * 0.5, y + h, z0, s * w * 0.5, y + h, z1, 0.045, 0.05);
        for (let i = 0; i <= m; i++) {
          const z = lerp(z0, z1, i / (m || 1));
          g.beam(s * w * 0.5, y, z, s * w * 0.5, y + h, z, 0.035, 0.035);
        }
      }
    }
  },
  _shafts(g, y0, z0, y1, z1, w0, w1) {
    g.slot(SL.LIT).tex(TX.wood).col(WOODD);
    for (const s of [-1, 1])
      g.tube(
        [
          [s * w0, y0, z0],
          [s * lerp(w0, w1, 0.6), lerp(y0, y1, 0.5), lerp(z0, z1, 0.55)],
          [s * w1, y1, z1]
        ],
        [0.048, 0.042, 0.034],
        NF(7, 5, 4),
        3
      );
  },
  /* 棕棚牛车：席壁，顶上一层层披棕毛 */
  shag(hi) {
    const g = new Geo(3000),
      r = 0.8;
    for (const s of [-1, 1]) this.wheel(g, hi, s * 0.86, r, 0.1, 16);
    this._axle(g, 0.86, r);
    this._deck(g, hi, 1.18, -1.35, 1.1, 0.86, 0);
    this._shafts(g, 0.88, 0.9, 1.06, 3.12, 0.56, 0.46);
    g.beam(-0.52, 1.08, 3.02, 0.52, 1.08, 3.02, 0.06, 0.06);
    g.slot(SL.LIT).tex(TX.mat).col([0.68, 0.54, 0.355]);
    g.box(0, 0.92, -0.12, 1.16, 0.82, 2.24, 1 | 2 | 4);
    if (LV) {
      g.tex(TX.wood).col(WOODD);
      for (const s of [-1, 1]) for (const z of [-1.24, -0.5, 0.25, 1.0]) g.beam(s * 0.585, 0.9, z, s * 0.585, 1.8, z, 0.045, 0.045);
      g.tex(TX.cloth).col([0.5, 0.36, 0.26]);
      g.surf(5, 3, (u, v) => [(u - 0.5) * 1.1, 1.7 - v * 0.72, 0.98 + 0.03 * Math.sin(u * 15)], true, [1.1, 0.7]);
    }
    // 棚顶：蓬松的棕毛，分三层披下
    const roof = (w, y0, ridge, z0, z1, k) => {
      const nu = NF(16, 9, 5),
        prof = [];
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          x = (u - 0.5) * 2,
          a = Math.abs(x);
        prof.push([x * w, ridge - (ridge - y0) * Math.pow(a, 1.35)]);
      }
      const nz = NF(9, 5, 2),
        rows = [];
      for (let j = 0; j <= nz; j++) {
        const f = j / nz,
          z = lerp(z0, z1, f),
          e = j === 0 || j === nz ? 0.0 : 1;
        rows.push(
          prof.map((p, i) => [
            p[0] * (1 + (hi ? 0.03 * Math.sin(i * 3.1 + j * 2.3 + k) : 0)),
            p[1] + (hi ? 0.022 * Math.sin(i * 2.1 + j * 4.7 + k) : 0) - (1 - e) * 0.05,
            z
          ])
        );
      }
      g.loft(rows, false, 0, false);
      g.loft(
        rows.map(r => r.map(p => [p[0] * 0.985, p[1] - 0.035, p[2]])),
        false,
        0,
        true
      );
      const fr = (a, b, dir) => {
        const m = NF(44, 16, 0);
        for (let i = 0; i < m; i++) {
          const t = (i + 0.5) / m,
            p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)],
            d = 0.1 + (0.08 * ((i * 7919) % 13)) / 13;
          const ww = LV === 2 ? 0.03 : 0.075;
          g.tri(
            [p[0] - (b[0] - a[0] ? ww : 0), p[1], p[2] - (b[2] - a[2] ? ww : 0)],
            [p[0] + (b[0] - a[0] ? ww : 0), p[1], p[2] + (b[2] - a[2] ? ww : 0)],
            [p[0] + dir[0] * 0.05, p[1] - d, p[2] + dir[1] * 0.05 + 0.02 * Math.sin(i)],
            true
          );
        }
      };
      fr([w, y0 + 0.02, z0], [w, y0 + 0.02, z1], [1, 0]);
      fr([-w, y0 + 0.02, z0], [-w, y0 + 0.02, z1], [-1, 0]);
      return prof;
    };
    g.tex(TX.straw).col([0.46, 0.34, 0.22]);
    roof(0.86, 1.62, 2.1, -1.56, 1.42, 1);
    g.col([0.53, 0.395, 0.255]);
    roof(0.68, 1.86, 2.26, -1.44, 1.3, 5);
    g.col([0.58, 0.44, 0.285]);
    roof(0.42, 2.1, 2.38, -1.32, 1.18, 9);
    return g;
  },
  /* 卷席篷车 */
  matted(hi) {
    const g = new Geo(2400),
      r = 0.74;
    for (const s of [-1, 1]) this.wheel(g, hi, s * 0.8, r, 0.09, 16);
    this._axle(g, 0.8, r);
    this._deck(g, hi, 1.08, -1.2, 1.0, 0.8, 0.22);
    this._shafts(g, 0.82, 0.9, 1.02, 3.0, 0.5, 0.44);
    g.beam(-0.48, 1.04, 2.92, 0.48, 1.04, 2.92, 0.055, 0.055);
    const n = NF(14, 8, 5),
      P = [];
    for (const z of [-1.32, -0.6, 0.1, 0.75, 1.22]) {
      const o = [];
      for (let i = 0; i <= n; i++) {
        const t = (PI * i) / n;
        o.push([Math.cos(t) * 0.6, 1.02 + Math.sin(t) * (0.98 + 0.05 * z), z]);
      }
      P.push(o);
    }
    g.slot(SL.LIT).tex(TX.mat).col([0.72, 0.59, 0.39]);
    g.loft(P, false, 0, true);
    g.col([0.48, 0.38, 0.25]);
    g.loft(
      P.map(r => r.map(p => [p[0] * 0.975, p[1] - 0.02, p[2]])),
      false,
      0,
      false
    );
    if (LV) {
      g.tex(TX.wood).col(WOODD);
      for (const z of [-1.3, -0.3, 0.5, 1.2]) {
        const o = [];
        for (let i = 0; i <= n; i++) {
          const t = (PI * i) / n;
          o.push([Math.cos(t) * 0.612, 1.02 + Math.sin(t) * (0.995 + 0.05 * z), z]);
        }
        g.tube(o, 0.02, 4, 3);
      }
    }
    return g;
  },
  /* 太平车：大板车，满载粮袋/坛瓮 */
  freight(hi, load = 0) {
    const g = new Geo(3000),
      r = 0.66,
      R = new RNG(12 + load);
    for (const s of [-1, 1]) this.wheel(g, hi, s * 0.84, r, 0.1, 14);
    this._axle(g, 0.84, r);
    this._deck(g, hi, 1.18, -1.45, 1.15, 0.74, 0.34);
    this._shafts(g, 0.78, 1.0, 0.96, 2.72, 0.54, 0.4);
    g.slot(SL.LIT);
    if (load === 0) {
      const n = NF(9, 6, 4);
      let q = 0;
      for (const [y, k, m] of [
        [0.98, 4, 0.48],
        [1.24, 3, 0.4],
        [1.46, 2, 0.2]
      ])
        for (let i = 0; i < k; i++)
          for (const s of m > 0.3 ? [-1, 1] : [0]) {
            q++;
            g.tex(TX.cloth).col([0.74, 0.64, 0.48], R.r(0.88, 1.1));
            const z = lerp(-1.1, 0.85, k > 1 ? i / (k - 1) : 0.5),
              x = s * 0.27;
            const rg = (zz, f) => {
              const o = [];
              for (let j = 0; j < n; j++) {
                const t = (j / n) * TAU,
                  c = Math.cos(t),
                  ss = Math.sin(t);
                o.push([
                  x + Math.sign(c) * Math.pow(Math.abs(c), 0.7) * 0.27 * f,
                  y + Math.sign(ss) * Math.pow(Math.abs(ss), 0.7) * 0.155 * f,
                  z + zz
                ]);
              }
              return o;
            };
            g.loft([rg(-0.3, 0.55), rg(-0.24, 0.95), rg(0.24, 0.97), rg(0.3, 0.55)], true, 3, true);
          }
    } else {
      g.tex(TX.plain);
      for (let i = 0; i < 4; i++)
        for (const s of [-1, 1]) {
          g.col([0.46, 0.36, 0.26], R.r(0.85, 1.2));
          const z = lerp(-1.1, 0.8, i / 3);
          g.lathe(
            [
              [0.13, 0.8],
              [0.22, 0.95],
              [0.235, 1.12],
              [0.16, 1.3],
              [0.1, 1.36],
              [0.125, 1.41]
            ],
            NF(12, 7, 5),
            s * 0.28,
            z
          );
          g.col([0.72, 0.6, 0.42]);
          g.lathe(
            [
              [0.135, 1.4],
              [0.1, 1.46],
              [0.005, 1.49]
            ],
            NF(10, 6, 5),
            s * 0.28,
            z
          );
        }
    }
    return g;
  },
  /* 酒桶（水桶）车 */
  barrel(hi) {
    const g = new Geo(3000),
      r = 0.7;
    for (const s of [-1, 1]) this.wheel(g, hi, s * 0.86, r, 0.09, 14);
    this._axle(g, 0.86, r);
    this._deck(g, hi, 1.22, -1.25, 0.95, 0.78, 0);
    this._shafts(g, 0.8, 0.85, 1.0, 2.66, 0.52, 0.4);
    const n = NF(18, 10, 7);
    g.slot(SL.LIT);
    for (const s of [-1, 1]) {
      g.push()
        .tr(s * 0.325, 1.16, -0.15)
        .rx(PI / 2);
      g.tex(TX.plank).col([0.6, 0.44, 0.275]);
      g.lathe(
        [
          [0.262, -0.92],
          [0.31, -0.45],
          [0.325, 0],
          [0.31, 0.45],
          [0.262, 0.92]
        ],
        n
      );
      g.col([0.52, 0.38, 0.24]);
      g.disc(0, 0.88, 0, 0.262, n, 1);
      g.disc(0, -0.88, 0, 0.262, n, -1);
      g.tex(TX.plain).col([0.37, 0.28, 0.18]);
      if (LV)
        for (const y of [-0.8, -0.42, 0.42, 0.8]) {
          const q = lerp(0.325, 0.262, (((Math.abs(y) / 0.92) * Math.abs(y)) / 0.92) * 0.9 + 0.05);
          g.lathe(
            [
              [q + 0.006, y - 0.03],
              [q + 0.016, y - 0.028],
              [q + 0.016, y + 0.028],
              [q + 0.006, y + 0.03]
            ],
            n
          );
        }
      g.pop();
      g.tex(TX.wood).col([0.44, 0.32, 0.2]);
      g.box(s * 0.325, 1.44, -0.15, 0.16, 0.1, 0.16);
    }
    if (LV) {
      g.tex(TX.plain).col(ROPEC);
      for (const z of [-0.7, 0.4])
        g.tube(
          [
            [-0.66, 0.86, z],
            [-0.6, 1.36, z],
            [-0.33, 1.51, z],
            [0, 1.4, z],
            [0.33, 1.51, z],
            [0.6, 1.36, z],
            [0.66, 0.86, z]
          ],
          0.014,
          4,
          0
        );
    }
    return g;
  },
  /* 独轮车：大轮居中，两边货架；把手在后 */
  barrow(hi) {
    const g = new Geo(2600),
      r = 0.56,
      R = new RNG(5);
    this.wheel(g, hi, 0, r, 0.075, 12);
    g.slot(SL.LIT).tex(TX.wood).col(WOODD);
    for (const s of [-1, 1]) {
      g.tube(
        [
          [s * 0.13, 0.6, 0.78],
          [s * 0.17, 0.63, 0],
          [s * 0.25, 0.72, -0.9],
          [s * 0.27, 0.8, -1.52]
        ],
        [0.032, 0.036, 0.034, 0.028],
        NF(7, 5, 4),
        3
      );
      g.beam(s * 0.52, 0.58, 0.74, s * 0.52, 0.62, -0.78, 0.05, 0.05);
      g.beam(s * 0.22, 0.66, -0.74, s * 0.24, 0.06, -0.86, 0.05, 0.05);
      for (const z of [-0.72, -0.2, 0.3, 0.7]) g.beam(s * 0.12, 0.6, z, s * 0.54, 0.6, z, 0.045, 0.04);
      g.beam(s * 0.12, 0.62, -0.62, s * 0.12, 1.24, -0.62, 0.04, 0.04);
      g.beam(s * 0.12, 0.62, 0.68, s * 0.12, 1.24, 0.68, 0.04, 0.04);
      g.beam(s * 0.12, 1.24, -0.64, s * 0.12, 1.24, 0.7, 0.045, 0.045);
    }
    if (LV) for (let z = -0.5; z < 0.66; z += 0.2) for (const s of [-1, 1]) g.beam(s * 0.12, 0.62, z, s * 0.12, 1.24, z, 0.022, 0.022);
    const n = NF(10, 7, 5);
    for (const s of [-1, 1])
      for (const [y, z, c] of [
        [0.8, -0.42, [0.74, 0.64, 0.48]],
        [0.8, 0.28, [0.66, 0.54, 0.38]],
        [1.06, -0.1, [0.7, 0.61, 0.47]]
      ]) {
        g.tex(TX.cloth).col(c, R.r(0.9, 1.1));
        const x = s * 0.34,
          rg = (zz, f) => {
            const o = [];
            for (let j = 0; j < n; j++) {
              const t = (j / n) * TAU,
                cc = Math.cos(t),
                ss = Math.sin(t);
              o.push([x + cc * 0.2 * f, y + ss * 0.155 * f, z + zz]);
            }
            return o;
          };
        g.loft([rg(-0.34, 0.5), rg(-0.27, 0.95), rg(0.27, 0.97), rg(0.34, 0.5)], true, 3, true);
      }
    if (LV) {
      g.tex(TX.plain).col(ROPEC);
      for (const z of [-0.3, 0.2])
        g.tube(
          [
            [-0.55, 0.62, z],
            [-0.55, 0.92, z],
            [-0.38, 1.2, z],
            [0, 1.26, z],
            [0.38, 1.2, z],
            [0.55, 0.92, z],
            [0.55, 0.62, z]
          ],
          0.011,
          4,
          0
        );
    }
    return g;
  },
  /* 轿子：格窗、垂帘、盝顶翘角，两根长杠 */
  sedan(hi, tint = [0.46, 0.33, 0.22]) {
    const g = new Geo(2600),
      w = 0.42,
      d = 0.5,
      y0 = 0.34,
      y1 = 1.52;
    g.bone(0).slot(SL.LIT);
    g.tex(TX.wood).col([0.4, 0.28, 0.18]);
    for (const s of [-1, 1]) {
      g.tube(
        [
          [s * 0.455, 1.335, -1.95],
          [s * 0.455, 1.315, 0],
          [s * 0.455, 1.335, 1.95]
        ],
        0.034,
        NF(7, 5, 4),
        3
      );
    }
    for (const z of [-1.86, 1.86]) g.beam(-0.5, 1.33, z, 0.5, 1.33, z, 0.04, 0.04);
    for (const [x, z] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ])
      g.beam(x * w, y0 - 0.1, z * d, x * w, y1, z * d, 0.05, 0.05);
    g.box(0, y0, 0, w * 2, 0.06, d * 2);
    g.box(0, y1 - 0.05, 0, w * 2 + 0.06, 0.07, d * 2 + 0.06);
    g.box(0, 0.92, 0, w * 2 + 0.02, 0.05, d * 2 + 0.02, 3);
    g.tex(TX.plank).col(tint, 1.1);
    g.box(0, y0 + 0.05, 0, w * 2 - 0.03, 0.54, d * 2 - 0.03, 3 | 4);
    g.tex(TX.mullion).col([0.66, 0.5, 0.33]);
    g.box(0, 0.97, 0, w * 2 - 0.035, 0.5, d * 2 - 0.035, 3 | 4);
    g.tex(TX.cloth).col([0.63, 0.42, 0.32]);
    g.surf(
      NF(8, 4, 2),
      2,
      (u, v) => [(u - 0.5) * (w * 2 - 0.06), lerp(1.46, 0.42, v), d - 0.03 + 0.018 * Math.sin(u * 22)],
      true,
      [0.9, 1.1]
    );
    // 顶：四角起翘的凹曲面
    g.tex(TX.plank).col(tint, 0.92);
    const n = NF(6, 4, 2),
      f = (sx, sz, along) => {
        const W = w + 0.14,
          D = d + 0.14;
        g.surf(
          n * 2,
          n,
          (u, v) => {
            const e = (u - 0.5) * 2,
              k = 1 - v,
              up = 0.1 * Math.pow(Math.abs(e), 3) * (1 - v) * (1 - v);
            const h = y1 + 0.02 + 0.36 * (0.62 * v + 0.38 * v * v) + up;
            return along ? [e * W * k, h, sz * D * k] : [sx * W * k, h, e * D * k];
          },
          false,
          [0.9, 0.6],
          along ? sz < 0 : sx > 0
        );
      };
    f(0, 1, true);
    f(0, -1, true);
    f(1, 0, false);
    f(-1, 0, false);
    g.tex(TX.plain).col([0.34, 0.24, 0.16]);
    g.box(0, y1 - 0.01, 0, w * 2 + 0.22, 0.035, d * 2 + 0.22);
    g.lathe(
      [
        [0.055, y1 + 0.36],
        [0.075, y1 + 0.4],
        [0.03, y1 + 0.44],
        [0.055, y1 + 0.49],
        [0.035, y1 + 0.55],
        [0.004, y1 + 0.59]
      ],
      NF(10, 6, 5)
    );
    if (LV)
      for (const [x, z] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1]
      ]) {
        g.beam(x * 0.05, y1 + 0.37, z * 0.05, x * (w + 0.1), y1 + 0.085, z * (d + 0.1), 0.035, 0.045);
        g.beam(x * (w + 0.1), y1 + 0.085, z * (d + 0.1), x * (w + 0.19), y1 + 0.17, z * (d + 0.19), 0.03, 0.035);
        if (hi) {
          g.col([0.6, 0.34, 0.24]);
          g.rod([x * (w + 0.15), y1 + 0.1, z * (d + 0.15)], [x * (w + 0.15), y1 - 0.22, z * (d + 0.15)], 0.014, 0.02, 5);
          g.col([0.34, 0.24, 0.16]);
        }
      }
    return g;
  },
  /* 清明上坟归来的轿：顶上插满柳枝杂花 */
  sedanWillow(hi) {
    const g = this.sedan(hi, [0.42, 0.31, 0.21]),
      R = new RNG(21);
    g.bone(0).slot(SL.LIT).tex(TX.plain);
    const n = NF(90, 34, 10);
    for (let i = 0; i < n; i++) {
      const a = R.f() * TAU,
        q = Math.sqrt(R.f()),
        x = Math.cos(a) * q * 0.5,
        z = Math.sin(a) * q * 0.56,
        y = 1.62 + (1 - q) * 0.32;
      g.col(
        R.pick([
          [0.4, 0.43, 0.26],
          [0.47, 0.49, 0.3],
          [0.36, 0.37, 0.22],
          [0.7, 0.52, 0.4],
          [0.78, 0.68, 0.52]
        ]),
        R.r(0.85, 1.15)
      );
      const l = R.r(0.16, 0.4),
        w = LV === 2 ? 0.014 : LV ? 0.03 : 0.07,
        dx = Math.cos(a) * l * 0.7,
        dz = Math.sin(a) * l * 0.7,
        dy = R.r(-0.05, 0.3);
      g.tri([x - w, y, z], [x + w, y, z + w], [x + dx, y + dy, z + dz], true);
    }
    return g;
  }
};
const CartSpec = {
  shag: { r: 0.8, hz: 2.55, z0: -1.55, hw: 0.96 },
  matted: { r: 0.74, hz: 2.45, z0: -1.35, hw: 0.9 },
  freight: { r: 0.66, hz: 2.05, z0: -1.5, hw: 0.95 },
  jars: { r: 0.66, hz: 2.05, z0: -1.5, hw: 0.95 },
  barrel: { r: 0.7, hz: 1.98, z0: -1.3, hw: 0.95 },
  barrow: { r: 0.56, hz: 0, z0: -1.5, hw: 0.56 },
  sedan: { r: 0, hw: 0.6 },
  sedanW: { r: 0, hw: 0.6 }
};
function defineCartPools() {
  const D = (n, f) => Pools.def('c_' + n, lod3(f), 6);
  D('shag', h => Cart.shag(h));
  D('matted', h => Cart.matted(h));
  D('freight', h => Cart.freight(h, 0));
  D('jars', h => Cart.freight(h, 1));
  D('barrel', h => Cart.barrel(h));
  D('barrow', h => Cart.barrow(h));
  D('sedan', h => Cart.sedan(h));
  D('sedanW', h => Cart.sedanWillow(h));
  for (const k in CartSpec) CartSpec[k].pool = Pools.map.get('c_' + k);
}
/* c: {type,x,y,z,yaw,pitch,roll,rollz} */
function drawCart(c, lod, fade = 1) {
  const S = CartSpec[c.type],
    m = PM;
  eul(c.pitch || 0, 0, c.tilt || 0);
  for (let k = 0; k < 3; k++) {
    m[k * 4] = _R[k * 3];
    m[k * 4 + 1] = _R[k * 3 + 1];
    m[k * 4 + 2] = _R[k * 3 + 2];
    m[k * 4 + 3] = 0;
  }
  m[7] = c.lift || 0;
  if (S.r) {
    eul(c.roll || 0, 0, 0);
    pivot(1, 0, 0, S.r, 0);
  } else for (let k = 0; k < 12; k++) m[12 + k] = m[k];
  const base = Bones.alloc(2);
  if (base < 0) return -1;
  emitBones(rootAt(c.x, c.y, c.z, c.yaw, 1), base, 2);
  Pools.add(S.pool, lod, base, fade, WHITE8, WHITE8, WHITE8, WHITE8);
  return base;
}
