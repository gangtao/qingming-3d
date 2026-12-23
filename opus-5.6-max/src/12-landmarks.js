/* ============================================================
 * 12-landmarks  虹桥、城楼、彩楼欢门、二层酒楼、官署寺门、平桥、井、亭
 * ============================================================ */
Object.assign(K, {
  /* 四面披檐（重檐、平座下的腰檐） */
  skirt(P, x, z, w, d, run, y, drop, o = {}) {
    const c = P.c,
      f = P.f,
      tint = o.tint || ROOFC,
      up = o.up === undefined ? 0.22 : o.up,
      R = new RNG(9);
    const sides = [
      [0, w, d],
      [PI / 2, d, w],
      [PI, w, d],
      [-PI / 2, d, w]
    ];
    for (let q = 0; q < 4; q++) {
      if (o.only && !o.only.includes(q)) continue;
      const [yaw, len, dep] = sides[q];
      K.at(P, x, 0, z, yaw, () => {
        const a = len / 2,
          b = dep / 2,
          us = [-1, -0.9, -0.7, -0.35, 0, 0.35, 0.7, 0.9, 1],
          F = (u, s) => [
            u * (a + run * (1 - s)),
            y - drop * (1 - (0.75 * s + 0.25 * s * s)) + up * Math.pow(Math.abs(u), 5) * Math.pow(1 - s, 2),
            b + run * (1 - s)
          ];
        const sl = hypot(run, drop);
        c.tex(o.strip ? TX.plank : TX.tile)
          .col(o.strip || tint)
          .edge(1);
        const rows = [0, 0.5, 1].map(s => us.map(u => F(u, s)));
        c.loft(rows, false, 0, false, (i, j, ul, vl, p) => (o.strip ? [(i / 2) * sl, p[0] * 1.6 + 50.4] : [p[0] + 50.4, (i / 2) * sl]));
        c.tex(TX.plank).col(tint, 0.42);
        c.loft(
          [0, 1].map(s =>
            us.map(u => {
              const p = F(u, s);
              return [p[0], p[1] - 0.09, p[2]];
            })
          ),
          false,
          0,
          true
        );
        c.tex(TX.wood).col([0.42, 0.32, 0.225]);
        c.loft(
          [
            us.map(u => {
              const p = F(u, 0);
              return [p[0], p[1] - 0.09, p[2]];
            }),
            us.map(u => F(u, 0))
          ],
          false,
          0,
          false
        );
        const S = 0.28,
          n = Math.floor((a + run) / S);
        for (let i = -n - 1; i <= n; i++) {
          const xx = (i + 0.775) * S;
          if (Math.abs(xx) > a + run - 0.1) continue;
          const s1 = Math.abs(xx) > a ? (a + run - Math.abs(xx)) / run : 1;
          if (s1 < 0.06) continue;
          if (o.strip) {
            // 顺坡的竹片
            const p = F(clamp(xx / (a + run), -1, 1), 0),
              q = F(clamp(xx / (a + run * (1 - s1)), -1, 1), s1 * 0.98);
            f.tex(TX.wood).col(o.strip, i & 1 ? 0.86 : 0.98);
            f.beam(p[0], p[1] + 0.012, p[2], q[0], q[1] + 0.012, q[2], 0.075, 0.03, 32);
            continue;
          }
          K.tileRow(f, R, tint, s => F(clamp(xx / (a + run * (1 - s)), -1, 1), s), s1 * 0.98, 1, 0, false, i);
        }
        if (o.strip) {
          f.tex(TX.wood).col(o.strip, 0.8);
          for (const s of [0.06, 0.36, 0.68])
            for (let j = 0; j + 1 < us.length; j++) {
              const p = F(us[j], s),
                q = F(us[j + 1], s);
              f.beam(p[0], p[1] + 0.04, p[2], q[0], q[1] + 0.04, q[2], 0.035, 0.03, 48);
            }
        }
        c.tex(TX.plain).col([0.47, 0.385, 0.3]);
        // 角脊顺着翘起的坡面走
        const hs = [1, 0.75, 0.5, 0.25, 0].map(s => {
          const p = F(1, s),
            e = 0.05 * (1 - s);
          return [p[0] + e, p[1] + 0.03 + e, p[2] + e];
        });
        for (let j = 0; j < 4; j++) c.beam(...hs[j], ...hs[j + 1], 0.16, 0.15, j && j < 3 ? 48 : 0);
        c.beam(-a - 0.05, y + 0.05, b + 0.02, a + 0.05, y + 0.05, b + 0.02, 0.14, 0.16);
      });
    }
  },
  /* ---------------- 二层楼 ---------------- */
  storey2(P, o) {
    const { w, d, h1 = 3.0, h2 = 2.7, x = 0, z = 0 } = o,
      c = P.c,
      f = P.f,
      run = o.run || 1.15;
    K.house(P, {
      x,
      z,
      w,
      d,
      h: h1,
      base: o.base || 0.3,
      front: o.front,
      back: o.back || 'www',
      left: o.left || 'll',
      right: o.right || 'll',
      roof: null,
      val: o.val
    });
    const y1 = (o.base || 0.3) + h1;
    K.skirt(P, x, z, w - 0.1, d - 0.1, run, y1 + 0.42, 0.62, { only: o.only }); // 平座
    const yb = y1 + 0.62,
      W = w + 0.9,
      D = d + 0.9;
    c.tex(TX.plank).col([0.58, 0.44, 0.3]).edge(1);
    c.box(x, yb - 0.14, z, W, 0.14, D);
    c.tex(TX.wood).col(WR);
    for (const s of [1, -1]) {
      c.beam(x - W / 2, yb - 0.06, z + (s * D) / 2, x + W / 2, yb - 0.06, z + (s * D) / 2, 0.1, 0.26);
      c.beam(x + (s * W) / 2, yb - 0.06, z - D / 2, x + (s * W) / 2, yb - 0.06, z + D / 2, 0.1, 0.26);
    }
    K.at(P, x, 0, z, 0, () => {
      K.rail(P, -W / 2 + 0.05, W / 2 - 0.05, yb, D / 2 - 0.07, 0.86);
      K.rail(P, -W / 2 + 0.05, W / 2 - 0.05, yb, -D / 2 + 0.07, 0.86);
    });
    for (const s of [1, -1]) K.at(P, x + s * (W / 2 - 0.07), 0, z, PI / 2, () => K.rail(P, -D / 2 + 0.1, D / 2 - 0.1, yb, 0, 0.86));
    const y2 = K.house(P, {
      x,
      z,
      w: w - 0.6,
      d: d - 0.5,
      h: h2,
      y0: yb,
      base: 0,
      front: o.front2 || 'oobo',
      back: o.back2 || 'llll',
      left: o.left2 || 'oo',
      right: o.right2 || 'oo',
      turn: o.turn2,
      roof: Object.assign({ hip: 1, rise: d * 0.4, over: 1.05, up: 0.38 }, o.roof || {}),
      val: o.val2 || [0.74, 0.64, 0.47]
    });
    return { y1, yb, y2 };
  },
  /* ---------------- 彩楼欢门 ----------------
   * W 宽 H 顶高，三个尖顶，横杆立杆扎成架，枝叶、花球、彩帛层层挂 */
  cailou(P, x, z, W, H, o = {}) {
    const c = P.c,
      f = P.f,
      R = new RNG(o.seed || 5),
      D = o.d || 0.95,
      lv = o.lv || [3.0, 4.3],
      n = o.n || 6,
      y0 = o.y0 || 0,
      pole = [0.6, 0.45, 0.28];
    const X = i => -W / 2 + (W * i) / n;
    K.at(P, x, y0, z, o.yaw || 0, () => {
      c.edge(1).tex(TX.wood).col(pole);
      for (let i = 0; i <= n; i++)
        for (const s of [1, -1]) {
          if (o.gap && i > o.gap[0] && i < o.gap[1]) {
            c.rod([X(i), lv[0], (s * D) / 2], [X(i), lv[lv.length - 1] + 0.5, (s * D) / 2], 0.045, 0.04, 6);
            continue;
          }
          c.rod([X(i), -0.1, (s * D) / 2], [X(i), lv[lv.length - 1] + 0.5, (s * D) / 2], 0.055, 0.045, 6);
        }
      const hs = [lv[0]].concat(lv.slice(1)),
        all = [0.95].concat(hs);
      for (const y of all)
        for (const s of [1, -1]) {
          if (y < 1 && o.gap) {
            for (const [a, b] of [
              [0, o.gap[0]],
              [o.gap[1], n]
            ])
              c.rod([X(a) - 0.1, y, (s * D) / 2], [X(b) + 0.1, y, (s * D) / 2], 0.036, 0.036, 5);
          } else c.rod([-W / 2 - 0.28, y, (s * D) / 2], [W / 2 + 0.28, y, (s * D) / 2], 0.042, 0.042, 6);
        }
      for (const y of hs) for (let i = 0; i <= n; i++) f.rod([X(i), y, -D / 2 - 0.12], [X(i), y, D / 2 + 0.12], 0.03, 0.03, 5);
      // 每层之间的斜格与彩帛
      const cols = [
        [0.62, 0.39, 0.29],
        [0.5, 0.55, 0.5],
        [0.74, 0.62, 0.42],
        [0.56, 0.44, 0.33],
        [0.66, 0.6, 0.47]
      ];
      for (let k = 0; k < hs.length; k++) {
        const y = hs[k],
          yt = k + 1 < hs.length ? hs[k + 1] : y + 0.5;
        for (let i = 0; i < n; i++) {
          const xa = X(i),
            xb = X(i + 1);
          f.tex(TX.wood).col(pole, 0.95);
          f.rod([xa, y, D / 2 + 0.03], [xb, yt, D / 2 + 0.03], 0.02, 0.02, 4, 0);
          f.rod([xb, y, D / 2 + 0.03], [xa, yt, D / 2 + 0.03], 0.02, 0.02, 4, 0);
          const cc = cols[(i + k * 2) % 5]; // 垂幔
          c.tex(TX.cloth).col(cc);
          const a0 = c.nv;
          c.surf(
            6,
            2,
            (u, v) => [
              lerp(xa + 0.04, xb - 0.04, u),
              y - 0.02 - v * (0.3 + 0.2 * Math.sin(u * PI)),
              D / 2 + 0.07 + 0.03 * Math.sin(u * 12)
            ],
            true,
            [xb - xa, 0.4]
          );
          for (let q = a0; q < c.nv; q++) c.L[q * 4 + 3] = 255 - Math.round(16 * clamp((P.y + y0 + y - c.P[q * 3 + 1]) / 0.5, 0, 1)); // 花球
          f.tex(TX.plain).col(
            R.pick([
              [0.7, 0.4, 0.3],
              [0.8, 0.66, 0.42],
              [0.84, 0.76, 0.6]
            ])
          );
          const bx = xb,
            by = y - 0.3;
          if (i < n - 1) {
            f.ball(bx, by, D / 2 + 0.16, 0.13, 0.13, 0.13, 9, 7);
            f.col([0.56, 0.3, 0.22]);
            for (const e of [-0.05, 0, 0.05])
              f.tri(
                [bx + e - 0.02, by - 0.1, D / 2 + 0.16],
                [bx + e + 0.02, by - 0.1, D / 2 + 0.16],
                [bx + e * 1.4, by - 0.42, D / 2 + 0.17],
                true
              );
            f.tex(TX.plain).col(ROPEC);
            f.rod([bx, by + 0.1, D / 2 + 0.16], [bx, y, D / 2 + 0.05], 0.006, 0.006, 3, 0);
          }
        }
      }
      // 尖顶：中高两低
      const yb = lv[lv.length - 1] + 0.5,
        peaks = [
          [-W * 0.32, W * 0.3, 0.66],
          [0, W * 0.4, 1],
          [W * 0.32, W * 0.3, 0.66]
        ];
      for (const [px, pw, pk] of peaks) {
        const top = yb + (H - yb) * pk;
        for (const s of [1, -1]) {
          const zz = ((s * D) / 2) * 0.8;
          c.tex(TX.wood).col(pole);
          c.rod([px - pw / 2 - 0.12, yb - 0.15, zz], [px + 0.1, top + 0.26, zz * 0.5], 0.046, 0.034, 6);
          c.rod([px + pw / 2 + 0.12, yb - 0.15, zz], [px - 0.1, top + 0.26, zz * 0.5], 0.046, 0.034, 6);
          const m = 3;
          for (let i = 1; i <= m; i++) {
            const t = i / (m + 1),
              hw = (pw / 2) * (1 - t);
            (i === 1 ? c : f).rod(
              [px - hw, lerp(yb, top, t), zz * (1 - t * 0.5)],
              [px + hw, lerp(yb, top, t), zz * (1 - t * 0.5)],
              0.028,
              0.028,
              5
            );
          }
          f.tex(TX.wood).col(pole, 0.92);
          for (let i = 1; i < 6; i++) {
            const t = i / 6;
            f.rod(
              [px - pw / 2 + pw * t, yb, zz],
              [px + (t < 0.5 ? 1 : -1) * pw * 0.02 + (t - 0.5) * pw * 0.5, lerp(yb, top, 0.55), zz * 0.8],
              0.018,
              0.016,
              4,
              0
            );
          }
        }
        c.rod([px, yb - 0.3, 0], [px, top + 0.62, 0], 0.04, 0.02, 6);
        c.tex(TX.lattice).col([0.72, 0.6, 0.42]);
        c.tri([px - pw * 0.42, yb + 0.05, 0], [px + pw * 0.42, yb + 0.05, 0], [px, top - 0.1, 0], true);
        // 插的枝叶与顶花
        f.tex(TX.plain);
        for (let i = 0; i < 46; i++) {
          const sd = i & 1 ? 1 : -1,
            t = R.f(),
            bx = px + ((sd * pw) / 2) * (1 - t),
            by = lerp(yb - 0.1, top + 0.2, t),
            a = Math.atan2(top - yb, pw / 2) + PI / 2 + R.r(-0.9, 0.9),
            l = R.r(0.16, 0.42),
            ex = bx + sd * Math.abs(Math.cos(a)) * l * 0.9 + R.r(-0.05, 0.05),
            ey = by + Math.abs(Math.sin(a)) * l;
          f.col(
            R.pick([
              [0.47, 0.47, 0.3],
              [0.55, 0.5, 0.32],
              [0.62, 0.42, 0.3],
              [0.72, 0.6, 0.4]
            ]),
            R.r(0.85, 1.15)
          );
          const zz = R.r(-0.35, 0.35);
          f.tri([bx - 0.025, by, zz], [bx + 0.025, by, zz], [ex, ey, zz + R.r(-0.12, 0.12)], true);
        }
        c.tex(TX.plain).col([0.72, 0.44, 0.32]);
        c.ball(px, top + 0.56, 0, 0.11, 0.11, 0.11, 8, 6);
      }
    });
    for (let i = 0; i <= n; i++) {
      if (o.gap && i > o.gap[0] && i < o.gap[1]) continue;
      const yw = o.yaw || 0;
      for (const s of [1, -1]) {
        const lx = X(i),
          lz = (s * D) / 2,
          [a, b] = P.w(x + lx * Math.cos(yw) + lz * Math.sin(yw), z - lx * Math.sin(yw) + lz * Math.cos(yw));
        Obst.circle(a, b, 0.13, '彩楼');
      }
    }
  },
  /* ---------------- 扎楼 ----------------
   * 十千脚店门上的大架子（分图 9、10）：长杆绑扎。自下而上是菱格栏板、两道外挑的平座、两层挑台，
   * 台角斜插成对的尖叉，台上一圈层层收小的尖顶，几根留着弯节的高杆从中穿过 */
  scaffold(P, W, D, y0, o = {}) {
    const c = P.c,
      f = P.f,
      R = new RNG(o.seed || 17),
      CA = [0.77, 0.6, 0.4],
      CB = [0.69, 0.52, 0.335],
      hw = W / 2,
      hd = D / 2,
      y1 = y0 + 0.76,
      y2 = y0 + 1.95,
      yA = y0 + 2.62,
      yB = y0 + 3.2;
    const st = (G, a, b, r, col = CA, e = 0.55, caps = 3) =>
      G.edge(e)
        .tex(TX.wood)
        .col(col, R.r(0.92, 1.06))
        .rod(a, b, r, r * 0.88, G === c ? 6 : 4, caps);
    const knot = (x, y, z, r = 0.036) => {
      f.edge(0.4).tex(TX.plain).col([0.47, 0.35, 0.225]);
      r > 0.039 ? f.ball(x, y, z, r * 1.15, r * 1.25, r * 1.15, 7, 5) : f.box(x, y - r, z, r * 1.9, r * 2, r * 1.9);
    };
    /* 高尖顶：横档一层窄过一层，档间密排短杆 */
    const spire = (x, z, y, w, h) => {
      const N = Math.round(h / 0.29),
        k = t => (t < 0.16 ? 1 : t < 0.84 ? 1 - ((t - 0.16) / 0.68) * 0.82 : 0.18 - ((t - 0.84) / 0.16) * 0.14) * 0.5 * w,
        zz = t => z - 0.05 * t;
      for (const [u, t1] of [
        [-1, 0.86],
        [-0.5, 0.86],
        [0.5, 0.86],
        [1, 0.86]
      ]) {
        const p = [0, 0.16, 0.5, t1].map(t => [x + u * k(t), y + h * t, zz(t)]);
        c.edge(0.6).tex(TX.wood).col(CA).tube(p, [0.028, 0.026, 0.022, 0.018], 5, 3);
      }
      for (const u of [-1, 1])
        f.edge(0.5)
          .tex(TX.wood)
          .col(CB)
          .rod([x + u * k(0) * 0.7, y, z - 0.34], [x + u * 0.03, y + h * 0.84, z - 0.06], 0.022, 0.016, 4, 0);
      c.edge(0.8)
        .tex(TX.wood)
        .col(CA)
        .rod([x, y - 0.3, z], [x, y + h * 1.12, z - 0.05], 0.034, 0.02, 6);
      for (let i = 0; i < N; i++) {
        const t = (i / N) * 0.88,
          e = k(t) + 0.075,
          yy = y + h * t;
        st(c, [x - e, yy, zz(t) + 0.035], [x + e, yy + R.r(-0.015, 0.015), zz(t) + 0.035], 0.021);
        knot(x - e + 0.07, yy, zz(t) + 0.03, 0.03);
        knot(x + e - 0.07, yy, zz(t) + 0.03, 0.03);
        const t2 = ((i + 1) / N) * 0.88,
          m = Math.max(1, Math.round((k(t) * 2) / 0.15));
        for (let q = 0; q < m; q++) {
          const u = ((q + 0.5) / m) * 2 - 1 + (i & 1 ? 0.08 : -0.08);
          st(f, [x + u * k(t), yy - 0.05, zz(t) + 0.045], [x + u * k(t2), y + h * t2 + 0.05, zz(t2) + 0.045], 0.0135, CB, 0.45, 0);
        }
      }
      knot(x, y + h * 0.9, z - 0.04, 0.05);
      knot(x, y + h, z - 0.045, 0.04);
    };
    /* 小尖叉：三四根杆束成一尖 */
    const fork = (x, z, y, w, h) => {
      const A = [x, y + h, z - 0.08];
      for (const [bx, bz, r] of [
        [-w / 2, 0, 0.026],
        [w / 2, 0, 0.026],
        [0, 0.02, 0.022],
        [0, -0.36, 0.022]
      ]) {
        const b = [x + bx, y, z + bz];
        c.edge(0.6)
          .tex(TX.wood)
          .col(CA)
          .rod(b, [lerp(b[0], A[0], 1.05), lerp(b[1], A[1], 1.05), lerp(b[2], A[2], 1.05)], r, 0.015, 5);
      }
      const t = 0.42;
      st(c, [x - (w / 2) * (1 - t) - 0.08, y + h * t, z], [x + (w / 2) * (1 - t) + 0.08, y + h * t, z], 0.02);
      knot(A[0], A[1] - 0.03, A[2], 0.052);
    };
    /* 台角向外斜插的尖叉 */
    const horn = (x, y, z, back, out, h) => {
      const A = [x + out, y + h, z + out],
        B = [
          [x + 0.04, y, z + 0.04],
          [x - back, y, z],
          [x, y, z - back]
        ];
      for (const b of B)
        c.edge(0.65)
          .tex(TX.wood)
          .col(CA)
          .rod(b, [lerp(b[0], A[0], 1.05), lerp(b[1], A[1], 1.05), lerp(b[2], A[2], 1.05)], 0.03, 0.017, 5);
      for (const t of [0.4, 0.7]) {
        const q = B.map(b => b.map((v, i) => lerp(v, A[i], t)));
        for (const [i, j] of [
          [0, 1],
          [0, 2],
          [1, 2]
        ])
          st(f, q[i], q[j], 0.016, CB, 0.5, 0);
        for (const p of q) knot(...p, 0.032);
      }
      knot(A[0], A[1] - 0.03, A[2], 0.052);
    };
    for (let q = 0; q < 4; q++) {
      const L = q & 1 ? hd : hw,
        Z = q & 1 ? hw : hd,
        n = q & 1 ? 2 : 4,
        X = i => -L + (2 * L * i) / n;
      K.at(P, 0, 0, 0, (q * PI) / 2, () => {
        for (let i = 0; i < n; i++) st(c, [X(i), y0 - 0.1, Z], [X(i), yB + 0.2, Z], i ? 0.045 : 0.062, CA, 0.8);
        // 菱格栏板
        c.edge(0.7).tex(TX.plain).col([0.75, 0.63, 0.44]);
        c.box(0, y0 + 0.03, Z - 0.02, 2 * L, 0.48, 0.02);
        c.tex(TX.wood).col(CB);
        for (const y of [0.03, 0.51]) c.beam(-L - 0.06, y0 + y, Z, L + 0.06, y0 + y, Z, 0.07, 0.06);
        const np = Math.round((2 * L) / 0.64),
          pw = (2 * L) / np;
        for (let i = 0; i < np; i++) {
          const x = -L + pw * (i + 0.5),
            y = y0 + 0.27,
            a = pw * 0.44,
            b = 0.2,
            z = Z + 0.012;
          f.edge(0.35).tex(TX.wood).col([0.55, 0.405, 0.26]);
          f.beam(x - pw / 2, y0 + 0.05, z, x - pw / 2, y0 + 0.5, z, 0.045, 0.045, 48);
          const ln = (x0, y0, x1, y1) => f.beam(x + x0, y + y0, z, x + x1, y + y1, z, 0.022, 0.02, 48);
          if (i & 1) {
            for (const k of [1, 0.5]) {
              ln(-a * k, 0, 0, b * k);
              ln(0, b * k, a * k, 0);
              ln(a * k, 0, 0, -b * k);
              ln(0, -b * k, -a * k, 0);
            }
          } else {
            for (const g of [-1, 1]) {
              ln(-a * 0.45, g * b * 0.45, a * 0.45, g * b * 0.45);
              ln(g * a * 0.45, -b * 0.45, g * a * 0.45, b * 0.45);
              ln(-a * 0.45, g * b * 0.45, -a, g * b);
              ln(a * 0.45, g * b * 0.45, a, g * b);
            }
          }
        }
        // 两道外挑的平座栏
        for (const [y, hs, e, dx] of [
          [y1, [0, 0.29, 0.58], 0.42, 0.36],
          [y2, [0, 0.2, 0.42], 0.34, 0.33]
        ]) {
          const E = L + e,
            top = hs[hs.length - 1];
          hs.forEach((h, k) => {
            st(c, [-E - 0.18, y + h, Z + e], [E + 0.18, y + h, Z + e], 0.026);
            if (k !== 1) st(c, [-L - 0.2, y + h - 0.02, Z + 0.05], [L + 0.2, y + h - 0.02, Z + 0.05], 0.026, CB);
          });
          const m = Math.round((2 * E) / dx);
          for (let i = 0; i <= m; i++) {
            const x = -E + (2 * E * i) / m;
            st(f, [x, y - 0.09, Z + e + 0.035], [x, y + top + 0.09, Z + e + 0.035], 0.021, i & 1 ? CB : CA);
            for (const h of [0, top]) knot(x, y + h, Z + e + 0.02);
          }
          for (let i = 0; i <= 2 * n; i++) {
            const x = -L + (L * i) / n;
            for (const h of [-0.035, top - 0.035]) st(f, [x, y + h, Z - 0.14], [x, y + h, Z + e + 0.14], 0.022, CB);
          }
        }
        // 平座之间的叉杆
        for (let i = 0; i < n; i++)
          for (const [a, b] of [
            [y1 + 0.62, y2 - 0.03],
            [y2 + 0.44, yA - 0.05]
          ]) {
            st(f, [X(i), a, Z], [X(i + 1), b, Z], 0.018, CB, 0.5, 0);
            st(f, [X(i + 1), a, Z - 0.03], [X(i), b, Z - 0.03], 0.018, CB, 0.5, 0);
          }
        // 两层挑台：檐杆两道，密排挑杆交到角上
        for (const [y, e, back, out, h] of [
          [yA, 0.8, 0.72, 0.4, 1.42],
          [yB, 0.36, 0.95, 0.82, 1.32]
        ]) {
          const E = L + e;
          for (const g of [e, e - 0.24, 0.06]) st(c, [-L - g - 0.24, y, Z + g], [L + g + 0.24, y, Z + g], 0.031, CA, 0.7);
          const m = Math.round((2 * E) / 0.235);
          for (let i = 0; i <= m; i++) {
            const x = -E + 0.05 + ((2 * E - 0.1) * i) / m;
            st(f, [x, y - 0.05, Z - (Math.abs(x) > L ? 0 : 0.2)], [x, y - 0.05, Z + e + 0.15], 0.024, i & 1 ? CB : CA);
            if (i & 1) knot(x, y, Z + e, 0.04);
          }
          for (let i = 0; i <= n; i++) st(f, [X(i), y - 0.5, Z], [X(i), y - 0.06, Z + e - 0.06], 0.02, CB, 0.5, 0);
          horn(E, y, Z + e, back, out, h);
        }
        for (let x = -L + 0.1; x < L - 0.1; x += 0.3) st(f, [x, yA + 0.02, Z + 0.32], [x + 0.2, yB - 0.04, Z + 0.2], 0.018, CB, 0.5, 0);
        // 台上的尖顶
        const y = yB + 0.04,
          z = Z + 0.1;
        for (const [k, u, w, h] of q & 1
          ? [
              [0, -0.72, 0.5, 1.85],
              [1, -0.02, 0.92, 3.3],
              [0, 0.7, 0.56, 2.35]
            ]
          : [
              [0, -0.86, 0.5, 1.75],
              [1, -0.42, 0.9, 3.15],
              [1, 0.1, 0.96, 3.6],
              [1, 0.52, 0.66, 2.5],
              [0, 0.86, 0.5, 2.0]
            ])
          (k ? spire : fork)(u * L, z, y, w, h);
      });
    }
    // 穿过架子的高杆：留着弯节，粗细不匀
    for (const [x, z, h] of [
      [-hw + 0.12, -hd + 0.12, 6.4],
      [-hw + 0.1, 0.1, 7.7],
      [-hw + 0.14, hd - 0.12, 6.8],
      [hw - 0.12, hd - 0.14, 8.2],
      [hw - 0.16, -hd + 0.16, 7.2]
    ]) {
      const p = [],
        r = [];
      for (let i = 0; i <= 5; i++) {
        const t = i / 5,
          b = i && i < 5 ? 0.055 : 0;
        p.push([x + R.r(-b, b) + 0.12 * t, y0 - 0.2 + (h + 0.2) * t, z + R.r(-b, b)]);
        r.push(0.075 - 0.04 * t);
      }
      c.edge(1).tex(TX.bark).col([0.74, 0.58, 0.4]).tube(p, r, 7, 3);
      for (let i = 1; i < 5; i++) {
        f.edge(0.6).tex(TX.bark).col([0.62, 0.47, 0.31]);
        f.ball(p[i][0], p[i][1], p[i][2], r[i] * 1.25, 0.05, r[i] * 1.25, 7, 5);
      }
    }
    return { hw, hd, yA, yB };
  },
  /* 横杆上挂的宽酒旗：a→b 为局部坐标里的两端，h 为垂长 */
  banner(P, a, b, h, text) {
    const c = P.c,
      r = Signs.get(text, 'stripe'),
      nx = -(b[2] - a[2]),
      nz = b[0] - a[0],
      l = hypot(nx, nz),
      q0 = c.nv;
    c.edge(1);
    c.l0 = 63;
    c.us = c.vs = 1;
    c.uo = c.vo = 0;
    c.col([1, 1, 1]);
    const NU = 8,
      NV = 8;
    for (const s of [1, -1]) {
      const id = [];
      for (let i = 0; i <= NV; i++)
        for (let j = 0; j <= NU; j++) {
          const u = j / NU,
            v = i / NV,
            w = 0.035 * Math.sin(u * 9 + v * 1.4) * (0.35 + v);
          id.push(
            c.v(
              lerp(a[0], b[0], u) + (nx / l) * w,
              lerp(a[1], b[1], u) - v * h - (i === NV ? 0.03 * Math.sin(u * 9) : 0),
              lerp(a[2], b[2], u) + (nz / l) * w,
              (s * nx) / l,
              0,
              (s * nz) / l,
              lerp(r.uv[0], r.uv[2], s * (nz || 1) > 0 ? u : 1 - u),
              lerp(r.uv[3], r.uv[1], v)
            )
          );
        }
      for (let i = 0; i < NV; i++)
        for (let j = 0; j < NU; j++) {
          const A = id[i * (NU + 1) + j],
            B = A + 1,
            D = A + NU + 1,
            C = D + 1;
          s > 0 ? (c.t(A, D, C), c.t(A, C, B)) : (c.t(A, C, D), c.t(A, B, C));
        }
    }
    const top = P.y + Math.max(a[1], b[1]);
    for (let i = q0; i < c.nv; i++) c.L[i * 4 + 3] = 255 - Math.round(40 * clamp((top - c.P[i * 3 + 1]) / h, 0, 1));
  },
  /* 攒尖亭 */
  pavilion(P, s = 3.4, h = 2.5, rise = 2.1) {
    const c = P.c,
      f = P.f,
      a = s / 2 + 0.8;
    c.edge(1).tex(TX.brick).col([0.68, 0.6, 0.48]);
    c.box(0, -0.2, 0, s + 0.7, 0.45, s + 0.7, 1);
    c.tex(TX.wood).col(WR);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) c.rod([(x * s) / 2, 0.25, (z * s) / 2], [(x * s) / 2, 0.25 + h, (z * s) / 2], 0.11, 0.1, 8);
    for (let k = 0; k < 4; k++)
      K.at(P, 0, 0, 0, (k * PI) / 2, () => {
        c.tex(TX.wood).col(WD);
        c.beam(-s / 2 - 0.2, 0.25 + h, s / 2, s / 2 + 0.2, 0.25 + h, s / 2, 0.14, 0.22);
        if (k !== 0) K.rail(P, -s / 2 + 0.1, s / 2 - 0.1, 0.25, s / 2, 0.62);
        const y = 0.25 + h + 0.05,
          F = (u, q) => [
            u * a * (1 - q),
            y + rise * (0.6 * q + 0.4 * q * q) + 0.34 * Math.pow(Math.abs(u), 5) * Math.pow(1 - q, 3),
            a * (1 - q)
          ];
        const us = [-1, -0.9, -0.6, 0, 0.6, 0.9, 1],
          sl = hypot(a, rise);
        c.tex(TX.tile).col(ROOFC);
        c.loft(
          [0, 0.25, 0.5, 0.75, 0.985].map(q => us.map(u => F(u, q))),
          false,
          0,
          false,
          (i, j, ul, vl, p) => [p[0] + 50.4, (i / 4) * sl]
        );
        c.tex(TX.plank).col(ROOFC, 0.42);
        c.loft(
          [0, 0.98].map(q =>
            us.map(u => {
              const p = F(u, q);
              return [p[0], p[1] - 0.09, p[2]];
            })
          ),
          false,
          0,
          true
        );
        const R = new RNG(3);
        for (let i = -Math.floor(a / 0.28) - 1; i <= a / 0.28; i++) {
          const xx = (i + 0.775) * 0.28;
          if (Math.abs(xx) > a - 0.1) continue;
          K.tileRow(f, R, ROOFC, q => F(clamp(xx / (a * (1 - q) + 1e-4), -1, 1), q), (1 - Math.abs(xx) / a) * 0.97, 1, 0, false, i);
        }
        c.tex(TX.plain).col([0.47, 0.385, 0.3]);
        const pts = [0.98, 0.7, 0.4, 0.15, 0].map(q => F(1, q));
        for (let i = 0; i < 4; i++)
          c.beam(pts[i][0], pts[i][1] + 0.05, pts[i][2], pts[i + 1][0], pts[i + 1][1] + 0.05, pts[i + 1][2], 0.15, 0.16);
        const e = pts[4];
        c.tube(
          [
            [e[0], e[1] + 0.05, e[2]],
            [e[0] + 0.12, e[1] + 0.14, e[2] + 0.12],
            [e[0] + 0.2, e[1] + 0.32, e[2] + 0.2]
          ],
          [0.09, 0.07, 0.025],
          5,
          3
        );
      });
    c.tex(TX.plain).col([0.47, 0.38, 0.3]);
    const t = 0.3 + h + rise;
    c.lathe(
      [
        [0.22, t - 0.1],
        [0.26, t + 0.02],
        [0.12, t + 0.12],
        [0.2, t + 0.26],
        [0.16, t + 0.42],
        [0.03, t + 0.6],
        [0.005, t + 0.66]
      ],
      10
    );
    K.foot(P, s, s, '亭', 0, 0, 0.1);
  },
  /* 井（分图 16）：砖墁的方台，井口平搁一副“田”字木框，四个口都能下桶；框里看得见一圈圈往下去的井壁砖 */
  well(P) {
    const c = P.c,
      f = P.f,
      Y = 0.16;
    c.edge(1).tex(TX.brick).col([0.66, 0.58, 0.47]);
    for (const [x, z, w, d] of [
      [-0.125, 1.225, 3.25, 0.55],
      [-0.125, -1.225, 3.25, 0.55],
      [-1.35, 0, 0.8, 1.9],
      [1.225, 0, 0.55, 1.9]
    ])
      c.box(x, -0.2, z, w, Y + 0.2, d, 1);
    // 井壁：越往里越低、越暗
    const ring = [
      [1.36, 0.155],
      [0.98, 0.135],
      [0.74, 0.1],
      [0.5, 0.07],
      [0.27, 0.05],
      [0.004, 0.045]
    ];
    for (let i = 0; i < 5; i++) {
      const k = [0.5, 0.36, 0.24, 0.15, 0.1][i];
      c.edge(0)
        .tex(i < 4 ? TX.brick : TX.plain)
        .col([k * 0.98, k * 0.84, k * 0.68]);
      c.lathe([ring[i], ring[i + 1]], 24);
    }
    c.edge(1).tex(TX.wood).col([0.62, 0.48, 0.32]);
    for (const e of [-1, 1]) {
      c.box(e * 0.93, Y, 0, 0.17, 0.12, 2.06);
      c.box(0, Y, e * 0.93, 1.69, 0.115, 0.17);
    }
    c.box(0, Y - 0.005, 0, 0.17, 0.115, 1.69);
    for (const e of [-1, 1]) c.box(e * 0.465, Y - 0.01, 0, 0.76, 0.11, 0.15);
    for (const [x, z, q, w] of [
      [-1.42, -0.66, 0.3, 1],
      [-1.3, -0.16, 1.4, 1],
      [-1.4, 1.12, 0.8, 1],
      [1.2, -1.02, 2.1, 0],
      [1.16, 1.14, 0.2, 1]
    ])
      K.pail(P, x, Y, z, q, w);
    // 汲水的绳盘在台上
    f.edge(1).tex(TX.plain).col([0.6, 0.48, 0.31]);
    for (const [x, z, r] of [
      [0.28, -1.22, 0.15],
      [1.3, 0.62, 0.14]
    ])
      for (let i = 0; i < 3; i++) {
        const q = [];
        for (let k = 0; k <= 14; k++) {
          const t = (k / 14) * TAU + i;
          q.push([x + Math.cos(t) * (r - i * 0.012), Y + 0.013 + i * 0.02, z + Math.sin(t) * (r - i * 0.012)]);
        }
        f.tube(q, 0.0125, 4, 0);
      }
    const [x, z] = P.w(0, 0);
    Obst.box(x, z, 1.0, 1.0, P.yaw, '井');
  },
  /* 水桶：箍两道，两耳一梁 */
  pail(P, x, y, z, yaw = 0, water = 1) {
    K.at(P, x, y, z, yaw, (c, f) => {
      c.edge(1).tex(TX.plank).col([0.64, 0.49, 0.31]);
      c.lathe(
        [
          [0.158, 0],
          [0.182, 0.37],
          [0.166, 0.37],
          [0.156, 0.26]
        ],
        12
      );
      c.tex(TX.plain).col(water ? [0.4, 0.38, 0.32] : [0.2, 0.15, 0.1]);
      c.disc(0, water ? 0.31 : 0.12, 0, water ? 0.163 : 0.158, 12);
      f.edge(1).tex(TX.plain).col([0.4, 0.29, 0.18]);
      for (const h of [0.08, 0.25])
        f.lathe(
          [
            [0.16 + h * 0.065, h - 0.002],
            [0.17 + h * 0.065, h + 0.004],
            [0.17 + h * 0.065, h + 0.026],
            [0.16 + h * 0.065, h + 0.032]
          ],
          12
        );
      f.tex(TX.wood).col([0.5, 0.37, 0.23]);
      for (const e of [-1, 1]) f.beam(e * 0.174, 0.3, 0, e * 0.174, 0.57, 0, 0.045, 0.022);
      f.rod([-0.2, 0.545, 0], [0.2, 0.545, 0], 0.014, 0.014, 6);
    });
  },
  /* 一朵斗拱：在墙面自己的坐标里画，外为 +Z；k 为大小 */
  dou(g, x, y, z, k, col) {
    g.tex(TX.wood).col(col);
    g.box(x, y, z, 0.36 * k, 0.18 * k, 0.36 * k);
    g.beam(x, y + 0.27 * k, z - 0.2 * k, x, y + 0.27 * k, z + 0.62 * k, 0.16 * k, 0.17 * k);
    g.beam(x - 0.5 * k, y + 0.28 * k, z + 0.02, x + 0.5 * k, y + 0.28 * k, z + 0.02, 0.15 * k, 0.15 * k);
    g.beam(x, y + 0.56 * k, z - 0.2 * k, x, y + 0.53 * k, z + 1.04 * k, 0.16 * k, 0.17 * k);
    g.beam(x - 0.6 * k, y + 0.57 * k, z + 0.55 * k, x + 0.6 * k, y + 0.57 * k, z + 0.55 * k, 0.14 * k, 0.14 * k);
    g.beam(x - 0.46 * k, y + 0.8 * k, z + 1.0 * k, x + 0.46 * k, y + 0.8 * k, z + 1.0 * k, 0.13 * k, 0.13 * k);
    for (const s of [-1, 1]) {
      g.box(x + s * 0.44 * k, y + 0.36 * k, z + 0.02, 0.18 * k, 0.11 * k, 0.18 * k);
      g.box(x + s * 0.52 * k, y + 0.64 * k, z + 0.55 * k, 0.17 * k, 0.1 * k, 0.17 * k);
    }
    g.box(x, y + 0.36 * k, z + 0.55 * k, 0.19 * k, 0.12 * k, 0.19 * k);
    g.box(x, y + 0.62 * k, z + 1.0 * k, 0.18 * k, 0.11 * k, 0.18 * k);
  },
  /* 独立门屋：官署、寺、宅第 */
  gatehouse(P, o) {
    const { w = 7.5, d = 4.2, h = 3.1 } = o;
    const y1 = K.house(
      P,
      Object.assign(
        {
          w,
          d,
          h,
          base: 0.42,
          front: 'wow',
          back: 'wow',
          left: 'w',
          right: 'w',
          nolin: 1,
          roof: { hip: o.hip === undefined ? 1 : o.hip, rise: d * 0.46, over: 1.0, up: 0.36, owl: o.owl }
        },
        o
      )
    );
    const c = P.c,
      f = P.f,
      yb = 0.42,
      dw = w / 3;
    c.edge(1)
      .tex(TX.plank)
      .col(o.door || [0.5, 0.31, 0.22]);
    for (const s of [-1, 1])
      K.at(P, s * dw * 0.5, 0, -0.1, s * 1.15, (c, f) => {
        c.tex(TX.plank).col(o.door || [0.5, 0.31, 0.22]);
        c.box(-s * dw * 0.25, yb, 0, dw * 0.49, h * 0.86, 0.08);
        if (o.studs) {
          f.tex(TX.plain).col([0.66, 0.54, 0.34]);
          for (let i = 0; i < 5; i++)
            for (let j = 0; j < 4; j++)
              for (const q of [1, -1])
                f.ball(-s * dw * 0.25 + (j - 1.5) * dw * 0.11, yb + 0.35 + i * 0.48, q * 0.05, 0.035, 0.035, 0.025, 6, 4);
        }
      });
    c.tex(TX.stone).col([0.68, 0.61, 0.5]);
    for (let i = 0; i < 3; i++) c.box(0, -0.12 + 0.14 * i, d / 2 + 0.75 - i * 0.26, dw + 0.8, 0.14, 0.3, 1);
    return y1;
  },
  bird(g, x, y, z, yaw, s = 1) {
    g.push().tr(x, y, z).ry(yaw).sc(s);
    g.edge(0.5).tex(TX.plain).col([0.88, 0.83, 0.7]);
    g.ball(0, 0.42, 0, 0.1, 0.1, 0.22, 9, 6);
    g.tube(
      [
        [0, 0.46, 0.16],
        [0, 0.66, 0.26],
        [0, 0.82, 0.22],
        [0, 0.92, 0.3]
      ],
      [0.05, 0.032, 0.028, 0.038],
      6,
      3
    );
    g.col([0.28, 0.2, 0.14]);
    g.tube(
      [
        [0, 0.92, 0.32],
        [0, 0.89, 0.5]
      ],
      [0.022, 0.006],
      5,
      3
    );
    g.tube(
      [
        [0, 0.42, -0.18],
        [0, 0.34, -0.4]
      ],
      [0.07, 0.02],
      6,
      3
    );
    g.rod([-0.04, 0, 0], [-0.04, 0.36, 0], 0.01, 0.01, 4);
    g.rod([0.04, 0, 0], [0.04, 0.36, 0], 0.01, 0.01, 4);
    g.pop();
  }
});

/* ---------------- 虹桥 ---------------- */
function buildRainbow() {
  const P = new Pen(RB.cx, 0, RB.cz, RB.yaw, 16, 6, '虹桥', 0),
    c = P.c,
    f = P.f; // 局部：+Z = 沿桥向对岸(a)，+X = ? 由 yaw 决定
  const sg = (() => {
    const [x, z] = P.w(1, 0),
      [a, b] = RB.local(x, z);
    return b > 0 ? 1 : -1;
  })(); // 局部 x 与 b 的符号
  const hw = RB.hw,
    D = RB.deck,
    N = 44;
  c.edge(1);
  f.edge(1);
  const A = i => -RB.half + (2 * RB.half * i) / N;
  // 桥面板
  c.tex(TX.plank).col([0.7, 0.56, 0.38]);
  const rows = [];
  for (let i = 0; i <= N; i++)
    rows.push([
      [-hw - 0.1, D(A(i)) + 0.02, A(i)],
      [0, D(A(i)) + 0.05, A(i)],
      [hw + 0.1, D(A(i)) + 0.02, A(i)]
    ]);
  c.loft(rows, false, 0, true, (i, j, u, v) => [u, v]);
  f.tex(TX.wood).col([0.6, 0.46, 0.3]);
  for (let a = -17; a <= 17.01; a += 0.9) f.beam(-hw + 0.1, D(a) + 0.045, a, hw - 0.1, D(a) + 0.045, a, 0.07, 0.05, 1);
  // 拱骨：三节与四节两套，相间穿插
  const S1 = [
      [-11.3, 1.0],
      [-4.9, D(4.9) - 0.52],
      [4.9, D(4.9) - 0.52],
      [11.3, 1.0]
    ],
    S2 = [
      [-11.3, 1.25],
      [-8.4, D(8.4) - 0.6],
      [0, D(0) - 0.66],
      [8.4, D(8.4) - 0.6],
      [11.3, 1.25]
    ];
  const nr = 11;
  for (let k = 0; k < nr; k++) {
    const x = lerp(-hw + 0.25, hw - 0.25, k / (nr - 1)),
      S = k & 1 ? S2 : S1;
    c.tex(TX.bark).col([0.66, 0.5, 0.32], 0.9 + (0.2 * ((k * 37) % 7)) / 7);
    for (let i = 0; i < S.length - 1; i++) {
      const p = S[i],
        q = S[i + 1],
        ex = 0.32,
        L = hypot(q[0] - p[0], q[1] - p[1]),
        ux = ((q[0] - p[0]) / L) * ex,
        uy = ((q[1] - p[1]) / L) * ex;
      c.rod(
        [x, p[1] - (i ? uy : 0), p[0] - (i ? ux : 0)],
        [x, q[1] + (i < S.length - 2 ? uy : 0), q[0] + (i < S.length - 2 ? ux : 0)],
        0.175,
        0.165,
        8,
        3
      );
    }
  }
  // 桥侧看得见的两套拱骨是方木，一直一弯相互穿插（分图 8、9 里浅赭色的两道）
  for (const s of [-1, 1])
    for (const [S, x, y0, col] of [
      [S2, hw - 0.02, 0, [0.8, 0.6, 0.4]],
      [S1, hw + 0.05, -0.02, [0.76, 0.545, 0.355]]
    ]) {
      c.tex(TX.wood).col(col);
      for (let i = 0; i < S.length - 1; i++) {
        const p = S[i],
          q = S[i + 1],
          L = hypot(q[0] - p[0], q[1] - p[1]),
          ex = (0.26 * (q[0] - p[0])) / L,
          ey = (0.26 * (q[1] - p[1])) / L;
        c.beam(s * x, p[1] + y0 - ey, p[0] - ex, s * x, q[1] + y0 + ey, q[0] + ex, 0.2, 0.36);
      }
    }
  // 横木；上面一排出头处钉方板，雕兽面
  const slope = a => (-RB.H * 0.5 * PI * Math.sin((PI * a) / RB.half)) / RB.half;
  for (const [a, y, big] of [
    [-8.4, D(8.4) - 0.3, 1],
    [-4.9, D(4.9) - 0.22, 1],
    [0, D(0) - 0.32, 1],
    [4.9, D(4.9) - 0.22, 1],
    [8.4, D(8.4) - 0.3, 1],
    [-6.6, D(6.6) - 1.0, 0],
    [6.6, D(6.6) - 1.0, 0],
    [-2.5, D(2.5) - 0.92, 0],
    [2.5, D(2.5) - 0.92, 0]
  ]) {
    const e = hw + (big ? 0.2 : 0.3);
    c.tex(TX.bark).col([0.6, 0.45, 0.29]);
    c.rod([-e, y, a], [e, y, a], 0.19, 0.19, 9, 3);
    if (!big) continue;
    for (const s of [-1, 1]) {
      const at = G =>
        G.push()
          .tr(s * (hw + 0.2), y - 0.04, a)
          .ry((s * PI) / 2)
          .rz(Math.atan(-s * slope(a)));
      at(c).tex(TX.wood).col([0.74, 0.56, 0.365]);
      c.box(0, -0.31, 0.03, 0.66, 0.6, 0.07);
      c.pop();
      at(f).tex(TX.wood).col([0.62, 0.43, 0.28]);
      for (const g of [-1, 1]) {
        f.beam(g * 0.31, -0.31, 0.075, g * 0.31, 0.29, 0.075, 0.05, 0.04);
        f.beam(-0.33, g * 0.28 - 0.01, 0.075, 0.33, g * 0.28 - 0.01, 0.075, 0.04, 0.05);
      }
      // 兽面：眉、眼、鼻、口、耳
      f.tex(TX.plain).col([0.4, 0.27, 0.175]);
      for (const g of [-1, 1]) {
        f.beam(g * 0.03, 0.1, 0.08, g * 0.2, 0.17, 0.08, 0.05, 0.05);
        f.beam(g * 0.15, 0.17, 0.075, g * 0.23, 0.25, 0.075, 0.07, 0.04);
        f.beam(g * 0.04, -0.17, 0.08, g * 0.2, -0.1, 0.08, 0.035, 0.045);
        f.beam(g * 0.09, -0.15, 0.09, g * 0.1, -0.23, 0.09, 0.035, 0.03);
        f.ball(g * 0.105, 0.05, 0.075, 0.045, 0.045, 0.045, 7, 5);
      }
      f.beam(-0.07, -0.17, 0.08, 0.07, -0.17, 0.08, 0.035, 0.045);
      f.col([0.56, 0.38, 0.25]);
      f.ball(0, -0.05, 0.075, 0.055, 0.075, 0.05, 7, 5);
      f.pop();
    }
  }
  // 承桥面的密排横木 + 垂边
  f.tex(TX.bark).col([0.58, 0.45, 0.3]);
  for (let a = -11; a <= 11; a += 0.62) f.rod([-hw - 0.02, D(a) - 0.12, a], [hw + 0.02, D(a) - 0.12, a], 0.085, 0.085, 6, 0);
  for (const s of [-1, 1]) {
    const q = [],
      r = [];
    for (let i = 0; i <= N; i++) {
      q.push([s * (hw + 0.12), D(A(i)) - 0.44, A(i)]);
      r.push([s * (hw + 0.12), D(A(i)) + 0.08, A(i)]);
    }
    c.tex(TX.wood).col([0.83, 0.665, 0.45]);
    c.loft([q, r], false, 0, s > 0, (i, j, u, v) => [u, v]);
    c.loft([q.map(p => [p[0] - s * 0.1, p[1], p[2]]), r.map(p => [p[0] - s * 0.1, p[1], p[2]])], false, 0, s < 0);
    c.loft([q.map(p => [p[0] - s * 0.1, p[1], p[2]]), q], false, 0, s < 0);
    // 垂边上下各压一道细木条
    f.tex(TX.wood).col([0.6, 0.42, 0.275]);
    for (let i = 0; i < N; i++)
      for (const h of [-0.4, 0.05]) f.beam(s * (hw + 0.14), D(A(i)) + h, A(i), s * (hw + 0.14), D(A(i + 1)) + h, A(i + 1), 0.04, 0.05, 48);
  }
  // 栏杆
  for (const s of [-1, 1]) {
    const x = s * (hw - 0.04);
    c.tex(TX.wood).col([0.58, 0.39, 0.27]);
    const rail = (h, r) => {
      const t = [];
      for (let i = 0; i <= N; i++) t.push([x, D(A(i)) + h, A(i)]);
      c.tube(t, r, 6, 3);
    };
    rail(1.04, 0.055);
    rail(0.58, 0.032);
    rail(0.16, 0.032);
    let m = 0;
    for (let a = -18.6; a <= 18.7; a += 1.24) {
      c.beam(x, D(a), a, x, D(a) + 1.2, a, 0.1, 0.1);
      if (m++ & 1) f.beam(s * (hw + 0.34), D(a) - 0.16, a, x + s * 0.03, D(a) + 0.74, a, 0.06, 0.07); // 栏外斜撑
      f.tex(TX.plain).col([0.6, 0.42, 0.29]);
      f.ball(x, D(a) + 1.25, a, 0.075, 0.075, 0.075, 8, 5);
      f.tex(TX.wood);
    }
    // 横棂
    f.tex(TX.wood).col([0.6, 0.42, 0.285]);
    for (let i = 0; i < N; i++)
      for (const h of [0.3, 0.44, 0.72, 0.87]) f.beam(x, D(A(i)) + h, A(i), x, D(A(i + 1)) + h, A(i + 1), 0.026, 0.032, 48);
  }
  // 桥台：石砌
  for (const s of [-1, 1]) {
    const a0 = 11.4,
      a1 = RB.half,
      st = [0.7, 0.625, 0.505];
    c.tex(TX.stone).col(st);
    for (const e of [-1, 1]) {
      const lo = [],
        hi = [];
      for (let i = 0; i <= 6; i++) {
        const a = s * lerp(a0, a1, i / 6);
        lo.push([e * hw, -2.6, a]);
        hi.push([e * hw, D(a) - 0.02, a]);
      }
      c.loft([lo, hi], false, 0, e * s > 0, (i, j, u, v, p) => [p[2], p[1]]);
    }
    const z = s * a0;
    const q = [
      [-hw, -2.6, z],
      [hw, -2.6, z],
      [hw, D(a0) - 0.05, z],
      [-hw, D(a0) - 0.05, z]
    ];
    s < 0 ? c.quad(...q) : c.quad(q[1], q[0], q[3], q[2]);
    // 临水的石磡；对岸这一侧留出桥下纤道
    if (s < 0) {
      c.box(0, -3.2, -10.45, hw * 2 + 1.2, 4.05, 2.3, 1);
      c.tex(TX.wood).col([0.52, 0.39, 0.26]);
      for (let x = -4.4; x <= 4.5; x += 0.8) c.rod([x, -3.0, -9.18], [x, 0.3, -9.18], 0.1, 0.09, 6);
    } else {
      c.box(0, -3.2, 10.35, hw * 2 + 5, 3.2 + TOWSLAB, 2.1, 1); // 纤道的石面，比两头的土路高出一线
      c.tex(TX.wood).col([0.52, 0.39, 0.26]);
      for (let x = -6.2; x <= 6.3; x += 0.9) c.rod([x, -3.0, 9.18], [x, -0.55, 9.18], 0.1, 0.09, 6);
      c.beam(-6.4, -0.98, 9.2, 6.4, -0.98, 9.2, 0.22, 0.14);
      f.tex(TX.wood).col(WR);
      for (let x = -6.2; x <= 6.3; x += 1.8) f.beam(x, -0.95, 9.36, x, -0.42, 9.36, 0.06, 0.06);
      f.beam(-6.3, -0.45, 9.36, 6.3, -0.45, 9.36, 0.06, 0.06);
    }
  }
  // 四根表木
  let k = 0;
  for (const s of [-1, 1])
    for (const e of [-1, 1]) {
      const a = s * 16.6,
        x = e * (hw + 1.42),
        y0 = groundY(...P.w(x, a));
      c.tex(TX.wood).col([0.58, 0.42, 0.27]);
      c.rod([x, y0 - 0.3, a], [x, 10.6, a], 0.13, 0.075, 8, 3);
      c.beam(x - 1.0, 9.3, a, x + 1.0, 9.3, a, 0.09, 0.09);
      c.beam(x, 9.3, a - 1.0, x, 9.3, a + 1.0, 0.09, 0.09);
      c.tex(TX.stone).col([0.68, 0.6, 0.48]);
      c.lathe(
        [
          [0.34, y0 - 0.3],
          [0.32, y0 + 0.22],
          [0.16, y0 + 0.3]
        ],
        9,
        x,
        a
      );
      f.tex(TX.plain).col([0.6, 0.34, 0.24]);
      for (const [dx, dz] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1]
      ]) {
        f.rod([x + dx, 9.26, a + dz], [x + dx, 8.86, a + dz], 0.02, 0.05, 5);
      }
      K.bird(c, x, 10.6, a, k++ * 1.7 + 0.4, 0.95);
      const [wx, wz] = P.w(x, a);
      Obst.circle(wx, wz, 0.36, '表木');
    }
  // 栏杆与桥身是障碍（高层），桥下纤道另算
  for (const s of [-1, 1]) {
    const p = RB.world(-RB.half, s * hw),
      q = RB.world(RB.half, s * hw);
    Obst.seg(p[0], p[1], q[0], q[1], 0.12, '桥栏', 'hi');
  }
}
/* ---------------- 护城河平桥 ---------------- */
function buildFlatBridge() {
  const P = new Pen(FB.x, 0, FB.z, 0, 8, 2, '平桥', 0),
    c = P.c,
    f = P.f,
    hx = FB.hx,
    hz = FB.hz,
    y = FB.y;
  c.edge(1);
  f.edge(1);
  c.tex(TX.plank).col([0.7, 0.56, 0.39]);
  c.push().ry(PI / 2);
  c.quad([-hz, y, -hx - 1.1 + 1.1], [-hz, y, hx], [hz, y, hx], [hz, y, -hx]);
  c.pop();
  for (const s of [-1, 1]) {
    const x0 = s * hx,
      x1 = s * (hx + 1.4);
    const q = [
      [x0, y, hz],
      [x1, -0.05, hz],
      [x1, -0.05, -hz],
      [x0, y, -hz]
    ];
    s > 0 ? c.quad(...q) : c.quad(q[3], q[2], q[1], q[0]);
  }
  for (const s of [-1, 1]) {
    c.tex(TX.wood).col([0.56, 0.4, 0.27]);
    c.beam(-hx - 0.5, y - 0.22, s * hz, hx + 0.5, y - 0.22, s * hz, 0.2, 0.44);
    for (let x = -hx; x <= hx; x += 1.35) {
      c.beam(x, y - 0.1, s * (hz - 0.02), x, y + 1.18, s * (hz - 0.02), 0.13, 0.13);
      f.tex(TX.plain).col([0.6, 0.42, 0.29]);
      f.lathe(
        [
          [0.08, y + 1.18],
          [0.1, y + 1.24],
          [0.06, y + 1.32],
          [0.005, y + 1.36]
        ],
        8,
        x,
        s * (hz - 0.02)
      );
    }
    K.rail(P, -hx - 0.3, hx + 0.3, y, s * (hz - 0.02), 1.0, false);
  }
  c.tex(TX.bark).col([0.58, 0.44, 0.29]);
  for (let z = -hz + 0.5; z <= hz - 0.4; z += 1.45) c.rod([-hx - 0.4, y - 0.34, z], [hx + 0.4, y - 0.34, z], 0.19, 0.19, 7, 3);
  for (const x of [-3.0, 3.0]) {
    for (let z = -hz + 0.3; z <= hz; z += 1.55) c.rod([x, -3.6, z], [x, y - 0.4, z], 0.15, 0.14, 7, 0);
    c.beam(x, y - 0.6, -hz - 0.2, x, y - 0.6, hz + 0.2, 0.26, 0.26);
  }
  c.tex(TX.stone).col([0.68, 0.6, 0.48]);
  for (const s of [-1, 1]) c.box(s * (hx - 0.7), -3.2, 0, 1.9, 3.2 + y - 0.06, hz * 2 + 1.2, 1);
  for (const s of [-1, 1]) Obst.seg(FB.x - hx - 0.3, FB.z + s * hz, FB.x + hx + 0.3, FB.z + s * hz, 0.14, '桥栏');
}
function buildSmallBridge() {
  const P = new Pen(SB.x, 0, SB.z, 0, 4, 1, '小桥', 0),
    c = P.c,
    f = P.f,
    hx = SB.hx,
    hz = SB.hz,
    Y = x => {
      const t = Math.abs(x) / (hx + 1);
      return SB.y + 0.35 * (1 - t * t) - 0.3 * sstep(0.75, 1, t);
    };
  c.edge(1).tex(TX.plank).col([0.68, 0.54, 0.36]);
  for (let i = 0; i < 12; i++) {
    const a = lerp(-hx - 1, hx + 1, i / 12),
      b = lerp(-hx - 1, hx + 1, (i + 1) / 12),
      ya = Y(a),
      yb = Y(b);
    c.quad([a, ya, hz], [b, yb, hz], [b, yb, -hz], [a, ya, -hz], false, [-hz, a, -hz, b, hz, b, hz, a]);
    c.quad([a, ya - 0.07, -hz], [b, yb - 0.07, -hz], [b, yb - 0.07, hz], [a, ya - 0.07, hz]);
    for (const s of [-1, 1]) {
      const q = [
        [a, ya - 0.07, s * hz],
        [b, yb - 0.07, s * hz],
        [b, yb, s * hz],
        [a, ya, s * hz]
      ];
      s > 0 ? c.quad(...q) : c.quad(q[1], q[0], q[3], q[2]);
    }
  }
  c.tex(TX.bark).col([0.58, 0.44, 0.29]);
  for (const z of [-hz + 0.15, 0, hz - 0.15]) {
    const t = [];
    for (let i = 0; i <= 8; i++) {
      const x = lerp(-hx - 0.6, hx + 0.6, i / 8);
      t.push([x, Y(x) - 0.15, z]);
    }
    c.tube(t, 0.12, 6, 3);
  }
  for (const x of [-1.7, 1.7]) for (const z of [-hz + 0.1, hz - 0.1]) c.rod([x, -2.2, z], [x, Y(x) - 0.1, z], 0.09, 0.08, 6);
  c.tex(TX.wood).col([0.56, 0.42, 0.28]);
  for (const s of [-1, 1]) {
    const t = [];
    for (let i = 0; i <= 8; i++) {
      const x = lerp(-hx, hx, i / 8);
      t.push([x, Y(x) + 0.66, s * hz]);
    }
    c.tube(t, 0.04, 5, 3);
    for (let x = -hx; x <= hx + 0.1; x += hx / 3) c.rod([x, Y(x) - 0.1, s * hz], [x, Y(x) + 0.74, s * hz], 0.04, 0.035, 5);
    Obst.seg(SB.x - hx, SB.z + s * hz, SB.x + hx, SB.z + s * hz, 0.06, '桥栏');
  }
}
/* ---------------- 城门与城楼 ----------------
 * 照分图 13、14：砖台收分很大，中段门墩前后各凸出一截；近端正中一条长慢道上到台面，台面两头围着朱栏；
 * 平坐底下一圈朱板壁，上托斗拱、雁翅板，近端再接一架木梯上到楼门，门里看得见大鼓；庑殿顶。
 * 局部坐标：+X 向远处，+Z 出城。 */
function buildGate() {
  const { hl, ht, H, bat, step, sx, door: dw, ramp: M } = GT,
    P = new Pen(GT.x, 0, GT.z, PI / 2 - GT.yaw, 15, 15.6, '城楼'),
    c = P.c,
    f = P.f,
    BR = [0.75, 0.655, 0.505],
    OCH = [0.735, 0.525, 0.34],
    OCL = [0.79, 0.61, 0.41],
    RED = [0.68, 0.385, 0.27];
  c.edge(1);
  f.edge(1);
  const dh = 3.55,
    tw = 1.5,
    th = 4.95, // 门洞：直壁高、顶宽半、顶高
    zf = y => ht - (bat * y) / H, // 门墩墙面离中线多远，随高收进去
    zs = y => zf(y) - step, // 两翼
    xe = y => hl - (bat * y) / H, // 两头
    px = (s, y) => sx + s * (GT.pier + 0.3 * (1 - y / H)), // 门墩两侧
    dx = y => (y <= dh ? dw : lerp(dw, tw, Math.min(1, (y - dh) / (th - dh)))); // 门洞半宽
  // ---- 砖墙：各面都按同样几层高度分块，砖缝按墙面坐标铺，接得上
  c.tex(TX.brick).col(BR);
  const face = (xa, xb, y0, xc, xd, y1, z, g) =>
      g > 0
        ? c.quad([xa, y0, z(y0)], [xb, y0, z(y0)], [xd, y1, z(y1)], [xc, y1, z(y1)], false, [xa, y0, xb, y0, xd, y1, xc, y1])
        : c.quad([xb, y0, -z(y0)], [xa, y0, -z(y0)], [xc, y1, -z(y1)], [xd, y1, -z(y1)], false, [xb, y0, xa, y0, xc, y1, xd, y1]),
    end = (s, X, za, zb, y0, y1) => {
      const [A, B] = s > 0 ? [zb, za] : [za, zb];
      c.quad([X(y0), y0, A(y0)], [X(y0), y0, B(y0)], [X(y1), y1, B(y1)], [X(y1), y1, A(y1)], false, [
        A(y0),
        y0,
        B(y0),
        y0,
        B(y1),
        y1,
        A(y1),
        y1
      ]);
    },
    LV = [-0.6, dh, th, H];
  for (let k = 0; k < 3; k++) {
    const y0 = LV[k],
      y1 = LV[k + 1];
    for (const g of [1, -1]) {
      c.col(BR);
      face(px(-1, y0), -dx(y0), y0, px(-1, y1), -dx(y1), y1, zf, g);
      face(dx(y0), px(1, y0), y0, dx(y1), px(1, y1), y1, zf, g);
      c.col(BR, 0.985);
      face(-xe(y0), px(-1, y0), y0, -xe(y1), px(-1, y1), y1, zs, g);
      face(px(1, y0), xe(y0), y0, px(1, y1), xe(y1), y1, zs, g);
      c.col(BR, 0.94);
      for (const s of [1, -1])
        end(
          s,
          y => px(s, y),
          y => (g > 0 ? zs(y) : -zf(y)),
          y => (g > 0 ? zf(y) : -zs(y)),
          y0,
          y1
        );
    }
    c.col(BR);
    for (const s of [1, -1])
      end(
        s,
        y => s * xe(y),
        y => -zs(y),
        zs,
        y0,
        y1
      );
  }
  for (const g of [1, -1]) face(-tw, tw, th, -tw, tw, H, zf, g);
  // 台面
  {
    const top = (a, b, z0, z1) => c.quad([a, H, z1], [b, H, z1], [b, H, z0], [a, H, z0], false, [a, z1, b, z1, b, z0, a, z0]),
      xs = [px(-1, H), -tw, tw, px(1, H)],
      zz = [-zf(H), -zs(H), zs(H), zf(H)];
    c.col([0.7, 0.62, 0.49]);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) top(xs[i], xs[i + 1], zz[j], zz[j + 1]);
    top(-xe(H), xs[0], zz[1], zz[2]);
    top(xs[3], xe(H), zz[1], zz[2]);
  }
  // ---- 门洞：两壁排叉柱，梯形顶，两头门额上一排直棂
  for (const s of [1, -1]) {
    const wall = (xa, ya, xb, yb) => {
      const q = [
        [s * xa, ya, -zf(ya)],
        [s * xa, ya, zf(ya)],
        [s * xb, yb, zf(yb)],
        [s * xb, yb, -zf(yb)]
      ];
      s > 0 ? c.quad(...q) : c.quad(q[1], q[0], q[3], q[2]);
    };
    c.tex(TX.plank).col([0.56, 0.41, 0.275]);
    wall(dw, -0.1, dw, dh);
    wall(dw, dh, tw, th);
    c.tex(TX.wood).col([0.6, 0.42, 0.275]);
    for (let i = 0; i <= 9; i++) {
      const u = i / 4.5 - 1,
        zz = y => u * (zf(y) - 0.2); // 靠口子的几根顺着墙面斜
      c.beam(s * (dw + 0.02), -0.1, zz(-0.1), s * (dw + 0.02), dh, zz(dh), 0.22, 0.2);
      c.beam(s * (dw + 0.02), dh, zz(dh), s * (tw - 0.02), th - 0.1, zz(th), 0.2, 0.2);
    }
    for (const y of [0.15, dh]) c.beam(s * dw, y, -zf(y), s * dw, y, zf(y), 0.26, 0.22);
    // 门扇，靠壁大开
    c.tex(TX.plank).col([0.55, 0.3, 0.21]);
    c.box(s * (dw - 0.125), 0, 1.3, 0.1, 3.3, 2.05);
    f.tex(TX.plain).col([0.68, 0.55, 0.34]);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 6; j++) f.ball(s * (dw - 0.18), 0.35 + i * 0.5, 0.45 + j * 0.34, 0.03, 0.045, 0.045, 6, 4);
  }
  c.tex(TX.plank).col([0.48, 0.355, 0.24]);
  c.quad([-tw, th, -zf(th)], [tw, th, -zf(th)], [tw, th, zf(th)], [-tw, th, zf(th)]);
  c.tex(TX.wood).col([0.56, 0.39, 0.255]);
  for (let i = 0; i <= 9; i++) {
    const zz = (i / 4.5 - 1) * (zf(th) - 0.2);
    c.beam(-tw, th - 0.12, zz, tw, th - 0.12, zz, 0.22, 0.22);
  }
  for (const g of [1, -1]) {
    const Z = (y, k = 0) => g * (zf(y) - k),
      yl = dh + 0.3,
      yt = th + 0.02,
      ex = y => dx(y) + 0.1; // 梯形框里沿
    c.tex(TX.wood).col(OCH);
    for (const s of [1, -1]) {
      c.beam(s * (dw + 0.06), -0.1, Z(-0.1, 0.06), s * (dw + 0.06), dh, Z(dh, 0.06), 0.3, 0.3);
      c.beam(s * (dw + 0.2), dh + 0.2, Z(dh + 0.2, 0.03), s * (tw + 0.16), th + 0.12, Z(th + 0.12, 0.03), 0.3, 0.32);
    }
    c.beam(-dw - 0.34, dh + 0.17, Z(dh + 0.17, 0.02), dw + 0.34, dh + 0.17, Z(dh + 0.17, 0.02), 0.36, 0.34);
    c.beam(-tw - 0.3, th + 0.15, Z(th + 0.15, 0.03), tw + 0.3, th + 0.15, Z(th + 0.15, 0.03), 0.34, 0.32);
    c.tex(TX.mullion).col(OCL);
    c.quad([-ex(yl), yl, Z(yl, 0.08)], [ex(yl), yl, Z(yl, 0.08)], [ex(yt), yt, Z(yt, 0.08)], [-ex(yt), yt, Z(yt, 0.08)], true, [
      -ex(yl) * 0.45,
      yl * 0.45,
      ex(yl) * 0.45,
      yl * 0.45,
      ex(yt) * 0.45,
      yt * 0.45,
      -ex(yt) * 0.45,
      yt * 0.45
    ]);
  }
  // ---- 斗拱：在一面墙自己的坐标里画，外为 +Z；k 为大小
  const dg = (x, y, z, k, G) => K.dou(G, x, y, z, k, OCL);
  /* 四面各画一遍：h 半长，off 离中线，k 为第几面（0 城外 1 城内 2 远端 3 近端） */
  const ring = (hx, hz, fn) => {
      for (const [yaw, h, off, k] of [
        [0, hx, hz, 0],
        [PI, hx, hz, 1],
        [PI / 2, hz, hx, 2],
        [-PI / 2, hz, hx, 3]
      ])
        K.at(P, sx, 0, 0, yaw, () => fn(h, off, k));
    },
    even = (h, d, fn) => {
      const n = Math.max(1, Math.round((h * 2) / d));
      for (let i = 0; i <= n; i++) fn(-h + (h * 2 * i) / n, i, n);
    };
  /* 一段朱栏：上下寻杖、蜀柱，下半截嵌红板 */
  const fence = (a, b, y, off) => {
    K.rail(P, a, b, y, off, 0.98, true, OCH, OCL);
    c.tex(TX.plank).col(RED);
    c.box((a + b) / 2, y + 0.13, off - 0.01, b - a - 0.08, 0.36, 0.05, 3);
  };
  /* 斜着上去的朱栏 */
  const slope = (C, F, x0, y0, x1, y1, z, n) => {
    C.tex(TX.wood).col(OCH);
    for (const [h, w] of [
      [0.96, 0.085],
      [0.55, 0.06],
      [0.13, 0.07]
    ])
      C.beam(x0, y0 + h, z, x1, y1 + h, z, w, w);
    for (let i = 0; i <= n; i++) {
      const x = lerp(x0, x1, i / n),
        y = lerp(y0, y1, i / n);
      C.beam(x, y - 0.08, z, x, y + 1.06, z, 0.1, 0.1);
    }
    F.tex(TX.wood).col(OCL);
    for (let i = 0; i < n; i++) {
      const x = lerp(x0, x1, (i + 0.5) / n),
        y = lerp(y0, y1, (i + 0.5) / n);
      F.beam(x, y + 0.55, z, x, y + 0.95, z, 0.09, 0.05, 48);
    }
    C.tex(TX.plank).col(RED);
    C.quad([x0, y0 + 0.16, z], [x1, y1 + 0.16, z], [x1, y1 + 0.53, z], [x0, y0 + 0.53, z], true);
  };
  // ---- 平坐
  const MX = 6.95,
    MZ = 4.5,
    MH = 0.8, // 朱板壁
    PX = 7.6,
    PZ = 5.15,
    FY = H + 1.92; // 楼板
  ring(MX, MZ, (h, off) => {
    c.tex(TX.plank).col(RED);
    c.box(0, H - 0.02, off - 0.07, h * 2, MH, 0.08, 1);
    c.tex(TX.plain).col([0.78, 0.67, 0.49]);
    c.box(0, H + MH, off - 0.09, h * 2 - 0.1, FY - 0.1 - H - MH, 0.06, 3);
    c.tex(TX.wood).col(OCH);
    c.beam(-h - 0.07, H + 0.08, off, h + 0.07, H + 0.08, off, 0.15, 0.17);
    c.beam(-h - 0.07, H + MH, off, h + 0.07, H + MH, off, 0.17, 0.17);
    even(h, 1.25, x => c.beam(x, H + 0.1, off, x, H + MH - 0.06, off, 0.13, 0.13));
    even(h, 1.0, (x, i) => dg(x, H + MH + 0.08, off - 0.02, 0.66, i & 1 ? f : c));
  });
  ring(PX, PZ, (h, off, k) => {
    c.tex(TX.wood).col(OCH);
    c.beam(-h + 0.1, FY - 0.5, off - 0.12, h - 0.1, FY - 0.5, off - 0.12, 0.13, 0.13);
    c.tex(TX.plank).col([0.84, 0.71, 0.5]);
    c.quad([-h, FY - 0.45, off], [h, FY - 0.45, off], [h, FY - 0.05, off], [-h, FY - 0.05, off], true, [0, -h, 0, h, 0.4, h, 0.4, -h]);
    c.tex(TX.wood).col(OCH);
    c.beam(-h - 0.06, FY - 0.01, off - 0.03, h + 0.06, FY - 0.01, off - 0.03, 0.15, 0.1);
    const o = off - 0.13,
      e = h - 0.13;
    if (k < 3) fence(-e, e, FY, o);
    else {
      fence(-e, -1.04, FY, o); // 木梯口
      fence(0.34, e, FY, o);
    }
  });
  c.tex(TX.plank).col([0.64, 0.48, 0.33]);
  c.box(sx, FY - 0.1, 0, PX * 2 - 0.02, 0.1, PZ * 2 - 0.02);
  // ---- 台面两头的朱栏
  {
    const TX0 = xe(H) - 0.16,
      TZ = zs(H) - 0.16,
      run = (yaw, a, b, off) => K.at(P, 0, 0, 0, yaw, () => fence(a, b, H, off)),
      n0 = sx - MX - 0.12,
      n1 = sx + MX + 0.12;
    run(0, -TX0, n0, TZ);
    run(PI, -n0, TX0, TZ);
    run(-PI / 2, -TZ, M.a - M.hw, TX0);
    run(-PI / 2, M.a + M.hw, TZ, TX0);
    run(0, n1, TX0, TZ);
    run(PI, -TX0, -n1, TZ);
    run(PI / 2, -TZ, TZ, TX0);
  }
  // ---- 台面上到楼门的木梯
  {
    const cz = -0.35,
      w = 0.62,
      a = -9.1,
      b = sx - PX + 0.04,
      n = 8;
    for (let i = 0; i < n; i++) {
      const x = lerp(a, b, i / n),
        e = lerp(a, b, (i + 1) / n),
        y0 = lerp(H, FY, i / n),
        y = lerp(H, FY, (i + 1) / n);
      c.tex(TX.plank).col([0.64, 0.49, 0.335]);
      c.quad([x, y, cz + w], [e, y, cz + w], [e, y, cz - w], [x, y, cz - w]);
      c.col([0.5, 0.37, 0.25]);
      c.quad([x, y0, cz - w], [x, y0, cz + w], [x, y, cz + w], [x, y, cz - w]);
    }
    c.tex(TX.wood);
    for (const g of [-1, 1]) {
      const z = cz + g * (w + 0.06);
      c.tex(TX.wood).col(OCH);
      c.beam(a - 0.12, H + 0.05, z, b, FY - 0.08, z, 0.1, 0.36);
      slope(c, f, a, H + 0.12, b, FY + 0.04, z, 2);
      c.tex(TX.wood).col([0.38, 0.275, 0.19]);
      c.rod([a - 0.06, H, z], [a - 0.06, H + 1.2, z], 0.085, 0.075, 8);
      c.ball(a - 0.06, H + 1.29, z, 0.11, 0.13, 0.11, 8, 6);
    }
  }
  // ---- 楼身：长面五间、短面三间，直棂窗上一排朱板，斗拱两层
  const w = 11.6,
    d = 7.2,
    yb = FY + 0.02,
    y1 = yb + 3.0,
    ya = yb + 0.16;
  c.tex(TX.brick).col([0.68, 0.595, 0.475]);
  c.box(sx, yb, 0, w + 0.6, 0.16, d + 0.6, 1);
  const bay = (x0, x1, t) => {
    const cx = (x0 + x1) / 2,
      yw = y1 - 0.72;
    c.tex(TX.plank).col(RED);
    c.quad([x0, yw, 0], [x1, yw, 0], [x1, y1 - 0.18, 0], [x0, y1 - 0.18, 0], true);
    c.tex(TX.wood).col(OCH);
    c.beam(x0, yw, 0.03, x1, yw, 0.03, 0.12, 0.13);
    f.tex(TX.wood).col(OCH);
    for (const s of [-1, 1]) f.beam(cx + s * 0.16, yw, 0.03, cx + s * 0.16, y1 - 0.2, 0.03, 0.09, 0.07, 48);
    if (t === 'm') {
      c.tex(TX.plain).col([0.8, 0.69, 0.5]);
      c.quad([x0, ya, 0], [x1, ya, 0], [x1, ya + 0.52, 0], [x0, ya + 0.52, 0], true);
      c.tex(TX.wood).col(OCH);
      c.beam(x0, ya + 0.55, 0.03, x1, ya + 0.55, 0.03, 0.12, 0.13);
      c.tex(TX.mullion).col([0.84, 0.7, 0.47]);
      const k = 0.55;
      c.quad([x0, ya + 0.58, 0.01], [x1, ya + 0.58, 0.01], [x1, yw, 0.01], [x0, yw, 0.01], true, [
        x0 * k,
        ya * k,
        x1 * k,
        ya * k,
        x1 * k,
        yw * k,
        x0 * k,
        yw * k
      ]);
      c.tex(TX.wood).col(OCH);
      for (const x of [x0 + 0.06, x1 - 0.06]) c.beam(x, ya + 0.5, 0.03, x, yw, 0.03, 0.12, 0.12);
    } else {
      const m = 0.24,
        yh = yw - 0.14,
        lw = (x1 - x0) / 2 - m;
      c.tex(TX.wood).col(OCH);
      for (const s of [-1, 1]) c.beam(cx + s * (lw + 0.1), ya, 0.02, cx + s * (lw + 0.1), yw, 0.02, 0.2, 0.16);
      c.beam(x0, yh + 0.05, 0.02, x1, yh + 0.05, 0.02, 0.14, 0.12);
      for (const s of [-1, 1]) {
        // 'o' 敞着的门往里推开，'c' 关着的朱门
        c.push()
          .tr(cx + s * lw, 0, 0)
          .ry(t === 'o' ? -s * 1.45 : 0);
        c.tex(TX.plank).col(RED);
        c.box((-s * lw) / 2, ya + 0.03, -0.03, lw - 0.02, yh - ya - 0.05, 0.07);
        c.pop();
      }
      if (t === 'c') {
        f.tex(TX.plain).col([0.3, 0.22, 0.16]);
        for (const s of [-1, 1]) f.ball(cx + s * 0.12, ya + 1.05, 0.05, 0.045, 0.045, 0.03, 6, 4);
      }
    }
  };
  ring(w / 2, d / 2, (h, off, k) => {
    const str = ['mmcmm', 'mmcmm', 'mom', 'mom'][k],
      n = str.length,
      X = i => -h + (h * 2 * i) / n;
    K.at(P, 0, 0, off, 0, () => {
      for (let i = 0; i < n; i++) bay(X(i) + 0.12, X(i + 1) - 0.12, str[i]);
    });
    c.tex(TX.wood).col([0.71, 0.485, 0.315]);
    for (let i = k > 1 ? 1 : 0; i <= n - (k > 1 ? 1 : 0); i++) c.rod([X(i), yb + 0.1, off], [X(i), y1, off], 0.17, 0.155, 9);
    c.tex(TX.plain).col(PLA, 0.96);
    c.quad([-h, y1 + 0.05, off - 0.03], [h, y1 + 0.05, off - 0.03], [h, y1 + 1.12, off - 0.03], [-h, y1 + 1.12, off - 0.03], true);
    c.tex(TX.wood).col(OCH);
    c.beam(-h - 0.3, y1 - 0.05, off, h + 0.3, y1 - 0.05, off, 0.2, 0.32);
    c.beam(-h - 1.2, y1 + 1.02, off + 1.06, h + 1.2, y1 + 1.02, off + 1.06, 0.14, 0.15);
    c.beam(-h - 0.7, y1 + 0.8, off + 0.58, h + 0.7, y1 + 0.8, off + 0.58, 0.13, 0.13);
    even(h, 1.16, (x, i) => dg(x, y1 + 0.11, off, 1.04, i & 1 ? f : c));
  });
  K.roof(P, { x: sx, w: w + 5.2, d: d + 5.2, y: y1 + 0.46, rise: 4.0, hip: 2, up: 0.85, owl: 1.45, rh: 0.46 });
  // 楼里的大鼓斜对着近端的门，旁边一张矮榻
  c.push()
    .tr(sx - 2.7, ya + 1.32, -0.55)
    .ry(-0.95)
    .rx(PI / 2);
  c.tex(TX.plank).col([0.58, 0.3, 0.205]);
  c.lathe(
    [
      [0.6, -0.5],
      [0.78, -0.18],
      [0.78, 0.18],
      [0.6, 0.5]
    ],
    16
  );
  c.tex(TX.plain).col([0.9, 0.82, 0.66]);
  c.disc(0, 0.5, 0, 0.6, 16, 1);
  c.disc(0, -0.5, 0, 0.6, 16, -1);
  c.pop();
  c.tex(TX.wood).col([0.52, 0.36, 0.235]);
  for (const s of [-1, 1])
    for (const e of [-1, 1]) {
      const u = [Math.cos(-0.95), -Math.sin(-0.95)],
        q = (a, b) => [sx - 2.7 + u[0] * a - u[1] * b, -0.55 + u[1] * a + u[0] * b],
        [xa, za] = q(s * 0.74, e * 0.42),
        [xb, zb] = q(s * 0.74, 0);
      c.beam(xa, ya, za, xb, ya + 1.2, zb, 0.1, 0.1);
    }
  c.tex(TX.plank).col([0.66, 0.52, 0.36]);
  c.box(sx - 3.0, ya, 1.25, 1.7, 0.42, 0.85, 1);
  // ---- 近端的慢道：一级级砖踏，两边垂带上立朱栏
  {
    const bm = (M.b0 + M.b1) / 2,
      [wx, wz] = GT.world(M.a, bm),
      Q = new Pen(wx, 0, wz, P.yaw, 6.6, 7.7, '慢道'),
      C = Q.c,
      F = Q.f,
      n = 26,
      zl = M.a - M.hw,
      zr = M.a + M.hw;
    for (const G of [C, F]) G.tr(-bm, 0, -M.a);
    for (let i = 0; i < n; i++) {
      const x = lerp(M.b0, M.b1, i / n),
        e = lerp(M.b0, M.b1, (i + 1) / n),
        y = (H * (i + 1)) / n,
        y0 = i ? (H * i) / n : -0.5;
      C.tex(TX.brick).col(BR, i & 1 ? 1.02 : 0.97);
      C.quad([x, y, zr], [e, y, zr], [e, y, zl], [x, y, zl]);
      C.quad([x, y0, zl], [x, y0, zr], [x, y, zr], [x, y, zl]);
      C.col(BR, 0.98);
      // 两侧墙逐级接到同一批顶点上，不留缝
      for (const g of [-1, 1]) {
        const V = (a, b) => C.v(a, b, g > 0 ? zr : zl, 0, 0, g, a, b),
          T = (a, b, q) => (g > 0 ? C.t(a, b, q) : C.t(a, q, b)),
          bl = V(x, -0.5),
          tr = V(e, y),
          ml = i ? V(x, y0) : bl;
        T(bl, V(e, -0.5), tr);
        if (i) T(bl, tr, ml);
        T(ml, tr, V(x, y));
      }
    }
    for (const z of [zl + 0.13, zr - 0.13]) {
      C.tex(TX.stone).col([0.74, 0.65, 0.5]);
      C.beam(M.b0 - 0.1, 0.09, z, M.b1, H + 0.12, z, 0.3, 0.2);
      slope(C, F, M.b0 + 0.1, 0.2, M.b1 - 0.02, H + 0.12, z, 10);
      C.tex(TX.wood).col(OCH);
      C.beam(M.b0 + 0.1, 0.1, z, M.b0 + 0.1, 1.36, z, 0.15, 0.15);
      C.ball(M.b0 + 0.1, 1.42, z, 0.1, 0.12, 0.1, 8, 6);
    }
    const [x, z] = P.w(bm, M.a);
    Obst.box(x, z, (M.b1 - M.b0) / 2, M.hw + 0.1, P.yaw, '慢道');
  }
  // ---- 占地
  for (const s of [1, -1]) {
    const [x, z] = P.w((s * (dw + hl)) / 2, 0);
    Obst.box(x, z, (hl - dw) / 2 + 0.22, ht, P.yaw, '城台');
  }
  // 楼上近端内角，一人凭栏朝城里看（分图 14）
  {
    const p = mkMan(new RNG(4242), { role: 'man', act: 'lean', rail: 1.0, lv: 1 }),
      [x, z] = P.w(sx - PX + 1.25, -(PZ - 0.62));
    p.x = x;
    p.z = z;
    p.y = FY;
    p.yaw = P.yaw + PI;
    p.fix = 1;
    p.sp = 0;
    Fix.push(p);
  }
}
