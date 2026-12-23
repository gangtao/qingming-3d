/* ============================================================
 * 12-riverside  临河的酒楼食店：
 *   分图 4 村口的瓦舍；分图 5 码头食店；分图 6、7 山花朝河的酒家、长檐的临河酒店、挂帘的过道；
 *   分图 9、10 桥头几座架在木桩上的食店和水阁
 *   下面这些零件都画在 z=0 的竖面上，正面朝 +Z；侧面用 K.at 转过去。
 * ============================================================ */
const WHT = [0.81, 0.735, 0.59]; // 白灰顶、白布
Object.assign(K, {
  /* 檐下斜挂的一溜席：上缘在 (y, z)，往下垂 drop、往外挑 out */
  eaveMat(P, x0, x1, y, z, drop = 0.36, out = 0.32) {
    const c = P.c,
      f = P.f,
      n = Math.max(1, Math.round((x1 - x0) / 0.6));
    c.edge(1).tex(TX.mat).col(MATC, 0.84);
    c.quad([x0, y - drop, z + out], [x1, y - drop, z + out], [x1, y, z], [x0, y, z], true);
    c.tex(TX.wood).col(WL, 0.88);
    c.rod([x0 - 0.05, y - drop, z + out], [x1 + 0.05, y - drop, z + out], 0.026, 0.026, 5);
    f.edge(1).tex(TX.wood).col(WL, 0.78);
    for (let i = 0; i <= n; i++) {
      const x = lerp(x0, x1, i / n);
      f.rod([x, y + 0.02, z + 0.02], [x, y - drop + 0.015, z + out + 0.02], 0.013, 0.013, 4, 0);
    }
  },
  /* 墙头压的一溜小瓦 */
  coping(P, x0, x1, y, z = 0, run = 0.3, drop = 0.18) {
    const c = P.c,
      f = P.f,
      R = new RNG(Math.round(Math.abs(P.x * 5 + x0 * 13)) + 11),
      n = Math.max(2, Math.round((x1 - x0) / 0.2));
    c.edge(1).tex(TX.tile).col(ROOFC, 1.02);
    c.quad([x0, y - drop, z + run], [x1, y - drop, z + run], [x1, y, z], [x0, y, z], true);
    c.tex(TX.plain).col(ROOFC, 0.78);
    c.quad([x0, y - drop - 0.05, z + run - 0.01], [x1, y - drop - 0.05, z + run - 0.01], [x1, y - drop, z + run], [x0, y - drop, z + run]);
    f.edge(1).tex(TX.plain);
    for (let i = 0; i <= n; i++) {
      const x = lerp(x0 + 0.04, x1 - 0.04, i / n);
      f.col(ROOFC, R.r(0.96, 1.2));
      f.rod([x, y + 0.015, z + 0.01], [x, y - drop + 0.012, z + run + 0.012], 0.04, 0.042, 5, 2);
    }
  },
  /* 白粉墙：yc 以下是墙，墙头压小瓦，瓦上一排直棂透气到 y1 */
  copeWall(P, x0, x1, y0, yc, y1) {
    const c = P.c,
      f = P.f,
      w = x1 - x0,
      m = (x0 + x1) / 2;
    c.edge(1).tex(TX.plain).col(PLA, 1.02);
    c.box(m, y0, 0, w, yc - y0, 0.18, 1);
    c.tex(TX.mullion).col([0.74, 0.6, 0.42]);
    c.quad([x0, yc, -0.02], [x1, yc, -0.02], [x1, y1, -0.02], [x0, y1, -0.02], true);
    K.coping(P, x0 - 0.06, x1 + 0.06, yc + 0.13, 0.03);
    // 墙面上雨水淋下的几道浅痕
    f.edge(0).tex(TX.plain).col(PLA, 0.9);
    const R = new RNG(Math.round(Math.abs(P.z * 7 + x0 * 5)) + 3);
    for (let i = 0; i < w * 1.6; i++) {
      const x = R.r(x0 + 0.1, x1 - 0.15),
        a = R.r(0.03, 0.09),
        l = R.r(0.25, 0.8) * (yc - y0);
      f.tri([x, yc - 0.12, 0.094], [x + a * 0.5, yc - 0.12 - l, 0.094], [x + a, yc - 0.12, 0.094]);
    }
    f.edge(1);
  },
  /* 竹枝编的花格矮栏 */
  brush(P, x0, x1, y, h) {
    const c = P.c,
      f = P.f,
      n = Math.max(1, Math.round((x1 - x0) / 0.66)),
      R = new RNG(Math.round(Math.abs(P.x * 3 + x0 * 11 + P.z * 7)) + 5);
    c.edge(1).tex(TX.mat).col([0.62, 0.49, 0.33]);
    c.quad([x0, y, 0], [x1, y, 0], [x1, y + h, 0], [x0, y + h, 0], true);
    c.tex(TX.wood).col(WD, 1.04);
    c.beam(x0, y + h, 0, x1, y + h, 0, 0.12, 0.08);
    c.beam(x0, y + 0.04, 0.01, x1, y + 0.04, 0.01, 0.1, 0.08);
    for (let i = 0; i <= n; i++) {
      const x = lerp(x0, x1, i / n);
      c.beam(x, y, 0.01, x, y + h, 0.01, 0.075, 0.075, 48);
    }
    f.edge(1).tex(TX.wood);
    for (let i = 0; i < n; i++) {
      const a = lerp(x0, x1, i / n) + 0.05,
        b = lerp(x0, x1, (i + 1) / n) - 0.05;
      for (let k = 0; k < 11; k++) {
        const u = R.r(a, b),
          v = clamp(u + R.sgn() * R.r(0.12, 0.4), a, b);
        f.col([0.63, 0.5, 0.34], R.r(0.78, 1.08));
        f.beam(u, y + 0.08, 0.03 + (k % 3) * 0.008, v, y + h - 0.05, 0.03 + (k % 3) * 0.008, 0.02, 0.014, 48);
      }
    }
  },
  /* 木框编竹的窗扇 */
  weave(P, x0, x1, y0, y1) {
    const c = P.c,
      f = P.f;
    c.edge(1).tex(TX.basket, 1.5).col([0.8, 0.65, 0.445]);
    c.quad([x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], true);
    c.tex(TX.wood).col(WD, 1.05);
    for (const y of [y0 + 0.03, y1 - 0.03]) c.beam(x0, y, 0.02, x1, y, 0.02, 0.08, 0.08);
    for (const x of [x0 + 0.04, x1 - 0.04]) c.beam(x, y0, 0.02, x, y1, 0.02, 0.08, 0.08, 48);
    f.edge(1).tex(TX.wood).col(WL, 0.95);
    for (const x of [x0 + 0.13, x1 - 0.13]) f.beam(x, y0 + 0.06, 0.02, x, y1 - 0.06, 0.02, 0.03, 0.03, 48);
    for (const y of [y0 + 0.12, y1 - 0.12]) f.beam(x0 + 0.1, y, 0.02, x1 - 0.1, y, 0.02, 0.03, 0.03, 48);
  },
  /* 桩脚：一排短桩，桩间横钉几道板 */
  piles(P, x0, x1, y, o = {}) {
    const c = P.c,
      f = P.f,
      lo = o.lo || -0.6,
      n = Math.max(1, Math.round((x1 - x0) / (o.sp || 1.35)));
    c.edge(1);
    if (!o.open) {
      c.tex(TX.plank).col([0.56, 0.43, 0.29], 0.94);
      c.quad([x0, lo, 0], [x1, lo, 0], [x1, y, 0], [x0, y, 0], true);
    }
    c.tex(TX.wood).col(WD, 0.98);
    for (let i = 0; i <= n; i++) {
      const x = lerp(x0 + 0.08, x1 - 0.08, i / n);
      c.beam(x, lo, 0.05, x, y + 0.03, 0.05, 0.14, 0.14, 16);
    }
    f.edge(1).tex(TX.wood).col([0.5, 0.375, 0.25]);
    for (const u of o.open ? [0.62] : [0.3, 0.64]) f.beam(x0, y * u, 0.03, x1, y * u, 0.03, 0.05, 0.05);
  },
  /* 单坡披檐：贴着 z=0 的墙，从 y 处往外挑 run、落 drop，两头封博风 */
  pent(P, x0, x1, y, run, drop) {
    const c = P.c,
      f = P.f,
      a = (x1 - x0) / 2,
      m = (x0 + x1) / 2,
      sl = hypot(run, drop),
      R = new RNG(Math.round(Math.abs(P.x + P.z * 3)) + 19),
      us = [-1, -0.5, 0, 0.5, 1],
      F = (u, s) => [m + u * a, y - drop * (1 - (0.75 * s + 0.25 * s * s)), run * (1 - s)],
      low = p => [p[0], p[1] - 0.09, p[2]];
    c.edge(1).tex(TX.tile).col(ROOFC);
    c.loft(
      [0, 0.5, 1].map(s => us.map(u => F(u, s))),
      false,
      0,
      false,
      (i, j, ul, vl, p) => [p[0] + 50.4, (i / 2) * sl]
    );
    c.tex(TX.plank).col(ROOFC, 0.42);
    c.loft(
      [0, 1].map(s => us.map(u => low(F(u, s)))),
      false,
      0,
      true
    );
    c.tex(TX.wood).col([0.42, 0.32, 0.225]);
    c.loft([us.map(u => low(F(u, 0))), us.map(u => F(u, 0))], false, 0, false);
    c.tex(TX.wood).col(WD, 0.92);
    for (const u of [-1, 1]) {
      const p = F(u, 0),
        q = F(u, 0.5),
        r = F(u, 1);
      c.beam(p[0] + u * 0.02, p[1] - 0.08, p[2], q[0] + u * 0.02, q[1] - 0.08, q[2], 0.05, 0.2);
      c.beam(q[0] + u * 0.02, q[1] - 0.08, q[2], r[0] + u * 0.02, r[1] - 0.08, r[2], 0.05, 0.2);
    }
    c.tex(TX.plain).col([0.47, 0.385, 0.3]);
    c.beam(x0, y + 0.05, 0.05, x1, y + 0.05, 0.05, 0.16, 0.16);
    const n = Math.floor(a / 0.28);
    for (let i = -n - 1; i <= n; i++) {
      const xx = (i + 0.775) * 0.28;
      if (Math.abs(xx) > a - 0.08) continue;
      K.tileRow(f, R, ROOFC, s => F(xx / a, s), 0.98, 1, 0, false, i);
    }
    f.tex(TX.plain).col([0.6, 0.46, 0.31]);
    for (let i = -Math.floor(a / 0.3); i <= a / 0.3; i++) {
      const p = F((i * 0.3) / a, 0.01),
        q = F((i * 0.3) / a, 0.98);
      f.beam(p[0], p[1] - 0.13, p[2] - 0.03, q[0], q[1] - 0.13, q[2], 0.07, 0.07, 16);
    }
  },
  /* 门口的条纹布帘：上头钉在横木上，下半截往当中一收 */
  curtain(P, x0, x1, y0, y1, z) {
    const c = P.c,
      n = 7,
      w = x1 - x0,
      m = (x0 + x1) / 2;
    c.edge(1);
    for (let i = 0; i < n; i++) {
      c.tex(TX.cloth).col(i & 1 ? [0.37, 0.385, 0.365] : [0.82, 0.735, 0.565]);
      c.surf(
        2,
        8,
        (u, v) => {
          const t = (i + u) / n - 0.5,
            g = v < 0.78 ? 1 - 0.8 * sstep(0.12, 0.78, v) : 0.2 + 0.75 * (v - 0.78);
          return [m + t * w * g + 0.06 * v, lerp(y1, y0, v), z + 0.045 * Math.sin(t * 24) * (0.3 + v)];
        },
        true,
        [w / n, y1 - y0]
      );
    }
    c.tex(TX.wood).col(WD);
    c.beam(x0 - 0.1, y1 + 0.03, z, x1 + 0.1, y1 + 0.03, z, 0.07, 0.09);
  },
  /* 檐口撑出去的布幔：从 (y, z) 往外挑 run、落 drop，外沿垂一道波浪边 */
  clothPent(P, x0, x1, y, z, run, drop, col) {
    const c = P.c,
      w = x1 - x0,
      a = c.nv;
    c.edge(1).tex(TX.cloth).col(col);
    c.surf(
      Math.max(6, Math.round(w / 0.3)),
      5,
      (u, v) => {
        const k = Math.min(1, v / 0.6),
          t = Math.max(0, (v - 0.6) / 0.4);
        return [
          lerp(x0, x1, u),
          y - drop * k - 0.05 * Math.sin(k * PI) * (1 + Math.sin(u * w * 2.6)) - t * (0.2 + 0.07 * Math.abs(Math.sin(u * w * 1.9))),
          z + run * k + 0.035 * Math.sin(u * w * 5.2) * t
        ];
      },
      true,
      [w, run + drop]
    );
    for (let i = a; i < c.nv; i++) c.L[i * 4 + 3] = 255 - Math.round(10 * clamp((P.y + y - drop - c.P[i * 3 + 1]) / 0.25, 0, 1));
    c.tex(TX.wood).col(WL);
    c.rod([x0 - 0.06, y - drop + 0.01, z + run], [x1 + 0.06, y - drop + 0.01, z + run], 0.024, 0.022, 5);
    const n = Math.max(1, Math.round(w / 2.4));
    for (let i = 0; i <= n; i++) {
      const x = lerp(x0 + 0.05, x1 - 0.05, i / n);
      c.rod([x, y - drop - 0.5, z + 0.03], [x, y - drop, z + run], 0.024, 0.02, 5);
    }
  },
  /* 席面披檐：贴着 z=0 从 y 处挑出 run、落 drop；竹条压着席，破处补着几块 */
  matPent(P, x0, x1, y, run, drop, seed = 5) {
    const c = P.c,
      f = P.f,
      R = new RNG(seed),
      at = (x, s, e = 0) => [x, y - drop * s + e, run * s],
      w = x1 - x0;
    c.edge(1).tex(TX.mat).col(MATC, 0.8);
    c.quad(at(x0, 1), at(x1, 1), at(x1, 0), at(x0, 0), true);
    c.col(MATC, 0.6);
    for (let i = 0; i < w * 0.9; i++) {
      const a = R.r(x0 + 0.2, x1 - 0.9),
        s = R.r(0.12, 0.72),
        b = a + R.r(0.4, 0.7),
        t = s + R.r(0.12, 0.2);
      c.quad(at(a, t, 0.015), at(b, t - 0.02, 0.015), at(b - 0.04, s, 0.015), at(a + 0.05, s + 0.02, 0.015));
    }
    // 檐口的草边
    c.tex(TX.straw).col(THA, 0.85);
    c.tube([at(x0 - 0.05, 1, -0.02), at((x0 + x1) / 2, 1, -0.03), at(x1 + 0.05, 1, -0.02)], 0.06, 6, 3);
    f.edge(1).tex(TX.straw);
    for (let x = x0; x < x1; x += 0.1) {
      const p = at(x, 1);
      f.col(THA, R.r(0.68, 1.1));
      f.tri(
        [p[0], p[1] - 0.03, p[2] + 0.05],
        [p[0] + 0.06, p[1] - 0.03, p[2] + 0.05],
        [p[0] + R.r(0, 0.06), p[1] - R.r(0.12, 0.22), p[2] + 0.07],
        true
      );
    }
    f.tex(TX.wood).col(WL, 0.85);
    for (const s of [0.2, 0.5, 0.8]) f.rod(at(x0, s, 0.03), at(x1, s, 0.03), 0.018, 0.018, 4, 0);
    const n = Math.round(w / 0.7);
    for (let i = 0; i <= n; i++) f.rod(at(lerp(x0, x1, i / n), 0, -0.05), at(lerp(x0, x1, i / n), 1, -0.05), 0.026, 0.024, 4, 0);
  },
  /* 分图 10 左：河湾边的茶肆。山花朝前，前头接一溜席面披檐，檐下摆着桌凳 */
  gableTea(P) {
    const c = P.c,
      f = P.f,
      b = 0.26,
      y1 = b + 2.9;
    K.house(P, {
      z: -0.95,
      w: 8.4,
      d: 3.9,
      h: 2.9,
      base: b,
      turn: 1,
      front: 'oooo',
      back: 'wlwl',
      left: 'w',
      right: 'o',
      nolin: 1,
      roof: { rise: 2.9, over: 0.85, gob: 0.75, up: 0.16, gab: 1 }
    });
    // 披檐下的台面
    c.edge(1).tex(TX.brick).col([0.68, 0.6, 0.48]);
    c.box(0, -0.35, 1.95, 8.95, b + 0.35, 2.3, 9);
    c.tex(TX.plank).col([0.63, 0.51, 0.36]);
    c.quad([-4.3, b + 0.013, 2.95], [4.3, b + 0.013, 2.95], [4.3, b + 0.013, 0.95], [-4.3, b + 0.013, 0.95]);
    K.at(P, 0, 0, 1.0, 0, () => K.matPent(P, -4.55, 4.55, y1 + 0.02, 2.35, 0.72, 12));
    c.edge(1).tex(TX.wood).col(WD);
    c.beam(-4.4, y1 - 0.68, 2.82, 4.4, y1 - 0.68, 2.82, 0.12, 0.14);
    for (const x of [-4.15, -1.4, 1.4, 4.15]) c.beam(x, b, 2.82, x, y1 - 0.62, 2.82, 0.14, 0.14, 48);
    f.edge(1).tex(TX.wood).col(WD);
    for (const x of [-4.15, 4.15]) f.beam(x, y1 - 0.72, 2.82, x, y1 - 0.3, 1.05, 0.08, 0.1, 48);
  },
  /* 矮板壁：竖板、压条，上头一道扶手 */
  wainscot(P, x0, x1, y, h) {
    const c = P.c,
      f = P.f,
      n = Math.max(1, Math.round((x1 - x0) / 0.52));
    c.edge(1).tex(TX.plank).col([0.77, 0.64, 0.45]);
    c.quad([x0, y, 0], [x1, y, 0], [x1, y + h, 0], [x0, y + h, 0], true);
    c.tex(TX.wood).col(WD, 1.05);
    c.beam(x0, y + h, 0, x1, y + h, 0, 0.13, 0.07);
    c.beam(x0, y + 0.04, 0.01, x1, y + 0.04, 0.01, 0.08, 0.08);
    f.edge(1).tex(TX.wood).col(WD);
    for (let i = 1; i < n; i++) {
      const x = lerp(x0, x1, i / n);
      f.beam(x, y, 0.012, x, y + h, 0.012, 0.05, 0.04, 48);
    }
  },
  /* 分图 6 左半：山花朝河的酒家。正身在右，左边接一间披屋，披屋外撑着席棚卖吃食 */
  innGable(P) {
    const c = P.c,
      f = P.f,
      X = 1.15,
      b = 0.28,
      h = 2.85,
      y1 = b + h,
      yt = y1 - 0.17;
    K.at(P, X, 0, 0, PI / 2, () =>
      K.house(P, {
        w: 4.8,
        d: 6.1,
        h,
        base: b,
        front: '',
        back: '',
        left: '',
        right: '',
        roof: { hip: 1, rise: 2.6, over: 0.8, up: 0.26, gab: 1 }
      })
    );
    // 临河一面：白粉墙、小瓦、直棂
    K.at(P, X, 0, 2.4, 0, () => {
      K.copeWall(P, -2.97, 2.97, 0.1, 2.05, yt);
      c.tex(TX.wood).col(WD);
      c.beam(0, b, 0.06, 0, y1, 0.06, 0.14, 0.12, 48);
    });
    // 朝过道一面：矮花栏、敞窗、檐席
    K.at(P, X + 3.05, 0, 0, PI / 2, () => {
      for (const [a, e] of [
        [-2.32, -0.88],
        [-0.72, 0.72]
      ]) {
        K.brush(P, a, e, b, 0.72);
        K.eaveMat(P, a - 0.08, e + 0.08, yt, 0.08, 0.3, 0.26);
      }
      K.bay(P, 0.88, 2.32, b, yt, 'w');
    });
    // 临街一面
    K.at(P, X, 0, -2.4, PI, () =>
      'odo'.split('').forEach((t, i) => K.bay(P, -2.97 + 1.98 * i + 0.06, -2.97 + 1.98 * (i + 1) - 0.06, b, yt, t))
    );
    // 披屋
    const L = X - 3.05,
      e = 0.16;
    c.edge(1).tex(TX.brick).col([0.68, 0.6, 0.48]);
    c.box(L - 1.2, -0.35, 0, 2.5, e + 0.35, 4.75, 1);
    K.at(P, L, 0, 0, -PI / 2, () => {
      K.bay(P, -2.3, -0.1, b, yt, 'w');
      K.bay(P, 0.1, 2.3, b, yt, 'o', { nolin: 1 });
      K.pent(P, -2.45, 2.45, 2.76, 2.8, 0.66);
    });
    c.tex(TX.wood).col(WD);
    for (const z of [-2.2, 0, 2.2]) c.beam(L - 2.28, e - 0.2, z, L - 2.28, 2.2, z, 0.15, 0.15, 48);
    c.beam(L - 2.28, 2.16, -2.4, L - 2.28, 2.16, 2.4, 0.13, 0.16);
    K.at(P, 0, 0, 2.2, 0, () => K.copeWall(P, L - 2.2, L - 0.1, 0, 1.58, 2.08));
    K.at(P, 0, 0, -2.2, PI, () => K.bay(P, -(L - 0.1), -(L - 2.2), e, 2.1, 'w'));
    for (const s of [1, -1]) {
      const z = s * 2.2;
      c.tex(TX.plain).col(PLA, 0.98);
      c.quad([L - 2.24, 2.06, z], [L - 0.05, 2.06, z], [L - 0.05, 2.7, z], [L - 2.24, 2.14, z], true);
      f.tex(TX.wood).col(WD);
      f.beam(L - 2.24, 2.1, z + s * 0.03, L, 2.1, z + s * 0.03, 0.05, 0.09);
      f.beam(L - 0.75, 2.1, z + s * 0.03, L - 0.75, 2.5, z + s * 0.03, 0.06, 0.05, 48);
    }
    // 柜台、撑起的席棚
    K.at(P, L - 2.28, 0, 0, -PI / 2, () => {
      K.bay(P, -2.12, -0.08, e, 2.1, 'h', { nolin: 1 });
      K.bay(P, 0.08, 2.12, e, 2.1, 'h', { nolin: 1 });
      c.edge(1).tex(TX.mat).col(MATC, 0.82);
      c.surf(
        6,
        3,
        (u, v) => [lerp(-2.3, 2.3, u), 2.06 - 0.3 * v - 0.06 * Math.sin(v * PI) + 0.02 * Math.sin(u * 11), 0.06 + 1.62 * v],
        true,
        [4.6, 1.65]
      );
      c.tex(TX.wood).col(WL);
      c.rod([-2.4, 1.77, 1.66], [2.4, 1.77, 1.66], 0.035, 0.03, 6);
      for (const s of [-1, 1]) c.rod([s * 1.95, 0.92, 0.14], [s * 2.05, 1.76, 1.62], 0.03, 0.026, 5);
      for (const [x, n] of [
        [-1.3, 'baskets'],
        [0.9, 'fruit']
      ])
        K.goods(P, x, e + 0.88, 0.02, n, 3, 0.42, 7);
    });
    for (const z of [-1.35, 0.05, 1.25]) K.stool(P, L - 3.2, 0, z, 0.4);
  },
  /* 分图 6 右半：长檐的临河酒店。左两间敞窗露着桌凳，右三间是编竹的窗扇，右头接一间矮些的披屋；左边与酒家之间是挂帘的过道 */
  innHall(P) {
    const c = P.c,
      f = P.f,
      b = 0.3,
      h = 2.9,
      y1 = b + h,
      yt = y1 - 0.17,
      Z = 2.9;
    K.house(P, {
      x: -1.5,
      w: 9.6,
      d: 5.8,
      h,
      base: b,
      front: '',
      fx: [-4.8, -2, 0.8, 2.133, 3.467, 4.8],
      back: 'wdlwolw',
      left: '',
      right: 'ww',
      roof: { rise: 2.75, over: 0.9, gob: 0.62, up: 0.12 }
    });
    K.at(P, 0, 0, Z, 0, () => {
      for (const [a, e] of [
        [-6.3, -3.5],
        [-3.5, -0.7]
      ]) {
        K.brush(P, a + 0.09, e - 0.09, b, 0.74);
        c.tex(TX.wood).col(WL);
        c.box((a + e) / 2, b + 0.77, -0.02, e - a - 0.12, 0.05, 0.3);
        // 窗口的立框
        c.tex(TX.wood).col(WD, 1.06);
        for (const x of [a + 0.2, e - 0.2]) c.beam(x, b + 0.8, 0, x, yt, 0, 0.09, 0.08, 48);
      }
      K.eaveMat(P, -6.4, -0.72, yt + 0.06, 0.1, 0.44, 0.36);
      for (let i = 0; i < 3; i++) {
        const a = -0.7 + (4 * i) / 3,
          e = a + 4 / 3;
        K.weave(P, a + 0.09, e - 0.09, 0.78, 2.56);
      }
      c.edge(1).tex(TX.plank).col([0.58, 0.44, 0.3]);
      c.quad([-0.7, b, 0.02], [3.3, b, 0.02], [3.3, 0.8, 0.02], [-0.7, 0.8, 0.02]);
      c.tex(TX.plain).col(PLA, 1.02);
      c.quad([-0.7, 2.52, 0], [3.3, 2.52, 0], [3.3, yt + 0.05, 0], [-0.7, yt + 0.05, 0], true);
      K.coping(P, -0.72, 3.36, 2.8, 0.05, 0.34, 0.18);
      // 窗扇脚下的草卷
      c.edge(1).tex(TX.straw).col(THA, 0.96);
      c.tube(
        [
          [-0.75, 0.76, 0.1],
          [1.3, 0.75, 0.12],
          [3.36, 0.76, 0.1]
        ],
        0.09,
        7,
        3
      );
      f.edge(1).tex(TX.straw);
      const R = new RNG(83);
      for (let x = -0.72; x < 3.34; x += 0.085) {
        f.col(THA, R.r(0.7, 1.12));
        f.tri([x, 0.72, 0.17], [x + 0.05, 0.72, 0.17], [x + R.r(-0.03, 0.06), 0.72 - R.r(0.1, 0.2), 0.2], true);
      }
    });
    K.at(P, 0, 0, Z + 0.3, 0, () => {
      K.piles(P, -6.55, -0.7, b + 0.02);
      K.piles(P, -0.7, 3.55, 0.62, { sp: 1.33 });
      c.edge(1).tex(TX.plank).col([0.62, 0.48, 0.33]);
      c.quad([-0.7, 0.62, 0.02], [3.55, 0.62, 0.02], [3.55, 0.62, -0.3], [-0.7, 0.62, -0.3]);
    });
    // 朝过道一面
    K.at(P, -6.3, 0, 0, -PI / 2, () => {
      K.brush(P, 0.5, 2.8, b, 0.74);
      K.eaveMat(P, 0.4, 2.9, yt, 0.08, 0.32, 0.28);
      K.bay(P, -2.8, 0.4, b, yt, 'w');
    });
    // 右头的披屋
    K.house(P, {
      x: 4.65,
      w: 3.3,
      d: 4.6,
      h: 2.25,
      base: 0.2,
      front: '',
      back: 'wd',
      left: '',
      right: 'wl',
      roof: { rise: 1.55, over: 0.7, gob: 0.5 }
    });
    K.at(P, 0, 0, 2.4, 0, () => K.copeWall(P, 3.4, 6.3, 0, 1.5, 2.3));
    // 过道：连着两座屋的小顶子，檐下一道门，挂着条纹布帘
    K.roof(P, { x: -7.35, z: -1.5, w: 3.5, d: 2.7, y: 2.82, rise: 0.98, up: 0, horn: 0, rh: 0.2 });
    K.at(P, 0, 0, -0.5, 0, () => {
      c.edge(1).tex(TX.plain).col(PLA, 1);
      for (const [a, e] of [
        [-8.4, -7.98],
        [-6.82, -6.3]
      ])
        c.quad([a, -0.05, 0], [e, -0.05, 0], [e, 2.78, 0], [a, 2.78, 0], true);
      c.quad([-7.98, 2.42, 0], [-6.82, 2.42, 0], [-6.82, 2.78, 0], [-7.98, 2.78, 0], true);
      c.tex(TX.plank).col([0.5, 0.375, 0.255]);
      c.quad([-7.98, -0.05, -0.16], [-6.82, -0.05, -0.16], [-6.82, 2.42, -0.16], [-7.98, 2.42, -0.16], true);
      c.tex(TX.wood).col(WD);
      for (const x of [-8.3, -7.96, -6.84, -6.46]) c.beam(x, -0.2, 0.03, x, 2.74, 0.03, 0.1, 0.1, 48);
      K.curtain(P, -7.94, -6.86, 0.62, 2.36, 0.07);
      K.eaveMat(P, -8.5, -6.2, 2.72, 0.12, 0.3, 0.26);
      c.tex(TX.stone).col([0.68, 0.6, 0.48]);
      c.box(-7.4, -0.2, 0.18, 1.5, 0.3, 0.5, 1);
    });
  },
  /* 架在桩上的水阁：白灰顶、一圈席檐，三面矮板壁，敞着看河；x,z 为中心，fl 楼板高 */
  waterRoom(P, x, z, w, d, fl, h) {
    const c = P.c,
      f = P.f,
      hw = w / 2,
      hd = d / 2,
      y1 = fl + h;
    // 桩与楼板
    for (const q of [0.08, -hd, -w * 0.5 + 0.08])
      K.at(P, x, 0, z + hd + q, 0, () => K.piles(P, -hw - 0.1, hw + 0.1, fl - 0.1, { open: 1, sp: 1.3, lo: -0.9 }));
    for (const s of [1, -1])
      K.at(P, x + s * (hw + 0.08), 0, z, (s * PI) / 2, () => K.piles(P, -hd - 0.1, hd + 0.1, fl - 0.1, { open: 1, sp: 1.3, lo: -0.9 }));
    c.edge(1).tex(TX.plank).col([0.63, 0.5, 0.345]);
    c.box(x, fl - 0.12, z, w + 0.36, 0.12, d + 0.36);
    // 楼板沿上露着一排板头
    f.edge(1).tex(TX.wood).col([0.55, 0.42, 0.285]);
    for (let a = -hw - 0.1; a < hw + 0.12; a += 0.21) f.box(x + a, fl - 0.24, z + hd + 0.16, 0.13, 0.13, 0.12);
    for (let a = -hd - 0.1; a < hd + 0.12; a += 0.21)
      for (const s of [1, -1]) f.box(x + s * (hw + 0.16), fl - 0.24, z + a, 0.12, 0.13, 0.13);
    // 柱、枋、角上的斜撑
    c.tex(TX.wood).col(WD, 1.04);
    for (const a of [-hw, 0, hw]) for (const s of [1, -1]) c.beam(x + a, fl, z + s * hd, x + a, y1, z + s * hd, 0.15, 0.15, 48);
    for (const s of [1, -1]) {
      c.beam(x - hw - 0.12, y1 - 0.06, z + s * hd, x + hw + 0.12, y1 - 0.06, z + s * hd, 0.14, 0.18);
      c.beam(x + s * hw, y1 - 0.06, z - hd - 0.12, x + s * hw, y1 - 0.06, z + hd + 0.12, 0.14, 0.18);
      f.beam(x + s * hw, y1 - 0.62, z + hd, x + s * (hw - 0.5), y1 - 0.12, z + hd, 0.07, 0.07, 48);
      f.beam(x + s * hw, y1 - 0.62, z + hd, x + s * hw, y1 - 0.12, z + hd - 0.5, 0.07, 0.07, 48);
      f.beam(x, y1 - 0.62, z + hd, x + s * 0.5, y1 - 0.12, z + hd, 0.07, 0.07, 48);
    }
    K.at(P, x, 0, z + hd, 0, () => {
      K.wainscot(P, -hw + 0.08, -0.08, fl, 0.62);
      K.wainscot(P, 0.08, hw - 0.08, fl, 0.62);
    });
    K.at(P, x - hw, 0, z, -PI / 2, () => K.wainscot(P, -hd + 0.08, hd - 0.08, fl, 0.62));
    K.at(P, x + hw, 0, z, PI / 2, () => K.wainscot(P, -hd + 0.08, 0.1, fl, 0.62));
    // 席檐与白灰顶
    K.skirt(P, x, z, w + 0.1, d + 0.1, 0.62, y1 + 0.36, 0.46, { strip: [0.68, 0.555, 0.39], up: 0.03 });
    const a = hw + 0.12,
      e = hd + 0.12,
      Y = y1 + 0.38,
      T = Y + 1.02;
    c.edge(1).tex(TX.plain).col(WHT);
    c.quad([x - a, Y, z + e], [x + a, Y, z + e], [x + a, T, z], [x - a, T, z], true);
    c.col(WHT, 0.97);
    c.quad([x + a, Y, z - e], [x - a, Y, z - e], [x - a, T, z], [x + a, T, z], true);
    c.tex(TX.wood).col(WD, 1.08);
    c.beam(x - a - 0.1, T + 0.03, z, x + a + 0.1, T + 0.03, z, 0.12, 0.1);
    for (const s of [1, -1]) {
      const X = x + s * (a - 0.1);
      c.tex(TX.plain).col(PLA, 1.02);
      c.tri([X, Y - 0.04, z - e], [X, Y - 0.04, z + e], [X, T, z], true);
      c.tex(TX.wood).col(WD, 1.08);
      for (const g of [1, -1]) c.beam(x + s * a, Y - 0.02, z + g * (e + 0.04), x + s * a, T, z, 0.05, 0.13);
      f.tex(TX.wood).col(WD);
      f.beam(X + s * 0.03, Y, z, X + s * 0.03, T - 0.05, z, 0.07, 0.05, 48);
      f.beam(X + s * 0.03, Y + 0.05, z - e, X + s * 0.03, Y + 0.05, z + e, 0.05, 0.09);
      f.beam(X + s * 0.03, Y + 0.5, z - e * 0.5, X + s * 0.03, Y + 0.5, z + e * 0.5, 0.05, 0.07);
    }
    f.edge(0.35).tex(TX.plain).col(WHT, 0.93);
    for (let i = 1; i < 6; i++) f.beam(x - a + (i * a) / 3, Y + 0.002, z + e, x - a + (i * a) / 3, T + 0.002, z + 0.02, 0.05, 0.02, 48);
    f.edge(1);
  },
  /* 分图 7：临水酒楼。后头是长屋，前头左边白粉墙开着板门、直棂窗，右边一座水阁伸向河面，阁旁有竹栏晒台和几级石阶 */
  waterInn(P) {
    const c = P.c,
      f = P.f,
      b = 0.3,
      h = 3.0,
      yt = b + h - 0.17;
    K.house(P, {
      w: 10.2,
      d: 5.0,
      h,
      base: b,
      front: '',
      fx: [-5.1, -3.8, -2.3, 0.1, 2.6, 5.1],
      back: 'wdlwl',
      left: 'wl',
      right: 'o',
      roof: { hip: 1, rise: 2.5, over: 0.95, up: 0.3, gab: 1 }
    });
    K.at(P, 0, 0, 2.5, 0, () => {
      K.at(P, 0, 0, 0.09, 0, () => K.copeWall(P, -5.08, -3.86, 0, 2.0, yt));
      K.bay(P, -3.72, -2.38, b, 2.5, 'd', { ajar: 0.12 });
      c.edge(1).tex(TX.plain).col(PLA);
      c.quad([-3.75, 2.4, 0], [-2.35, 2.4, 0], [-2.35, yt, 0], [-3.75, yt, 0], true);
      // 门头上支着一块白布小棚
      c.tex(TX.plain).col(WHT, 0.97);
      c.quad([-3.95, 2.36, 0.95], [-2.2, 2.36, 0.95], [-2.3, 2.62, 0.04], [-3.85, 2.62, 0.04], true);
      c.tex(TX.wood).col(WL);
      c.rod([-4.0, 2.35, 0.95], [-2.15, 2.35, 0.95], 0.024, 0.022, 5);
      for (const x of [-3.8, -2.36]) c.rod([x, 1.7, 0.08], [x, 2.35, 0.92], 0.022, 0.02, 5);
      K.at(P, 0, 0, 0.09, 0, () => K.copeWall(P, -2.24, 0.08, 0, 1.62, yt));
      K.eaveMat(P, -2.3, 0.1, yt - 0.02, 0.1, 0.3, 0.42);
      K.bay(P, 0.18, 2.52, b, yt, 'o');
      K.bay(P, 2.68, 5.02, b, yt, 'o');
    });
    K.waterRoom(P, 2.72, 4.05, 5.2, 2.6, 0.72, 2.12);
    // 晒台：桩、板、竹栏
    const x0 = 5.42,
      x1 = 6.5,
      z0 = 3.05,
      z1 = 5.3,
      fl = 0.62;
    c.edge(1).tex(TX.plank).col([0.63, 0.5, 0.345]);
    c.box((x0 + x1) / 2, fl - 0.1, (z0 + z1) / 2, x1 - x0 + 0.1, 0.1, z1 - z0 + 0.1);
    const side = (ax, az, bx, bz) => {
      const L = hypot(bx - ax, bz - az),
        n = Math.round(L / 0.13);
      c.tex(TX.wood).col([0.6, 0.46, 0.3]);
      for (const y of [0.3, 0.74]) c.beam(ax, fl + y, az, bx, fl + y, bz, 0.05, 0.05);
      f.edge(1).tex(TX.wood);
      for (let i = 0; i <= n; i++) {
        const x = lerp(ax, bx, i / n),
          z = lerp(az, bz, i / n);
        f.col([0.66, 0.52, 0.345], i % 3 ? 1 : 0.88);
        f.beam(x, fl - 0.02, z, x, fl + 0.94 - (i % 2) * 0.05, z, 0.045, 0.045, 16);
      }
    };
    side(x0, z1, x1, z1);
    side(x1, z1, x1, z0);
    side(x1, z0, x0, z0);
    c.tex(TX.wood).col(WD);
    for (const x of [x0 + 0.05, x1])
      for (const z of [z0, (z0 + z1) / 2, z1]) c.beam(x, -0.9, z, x, x > 6 ? fl + 0.98 : fl, z, 0.12, 0.12, 16);
    // 石阶：几块不甚齐整的条石，从阁脚下到河边
    c.edge(1).tex(TX.plain);
    const R = new RNG(29);
    for (let i = 0; i < 5; i++) {
      c.col([0.6, 0.525, 0.415], R.r(0.9, 1.08));
      c.push()
        .tr(-0.5 + R.r(-0.05, 0.05), -0.7, 3.05 + i * 0.46)
        .ry(R.r(-0.07, 0.07));
      c.box(0, 0, 0, R.r(0.9, 1.05), 1.3 - i * 0.125, 0.52, 1);
      c.pop();
    }
  },
  /* 桩上的平台：几排桩、一层楼板、沿口一溜枋头 */
  deck(P, x, z, w, d, fl, lo = -0.9) {
    const c = P.c,
      f = P.f,
      hw = w / 2,
      hd = d / 2;
    for (const q of [hd + 0.08, 0.1, -hd * 0.85])
      K.at(P, x, 0, z + q, 0, () => K.piles(P, -hw - 0.1, hw + 0.1, fl - 0.1, { open: 1, sp: 1.3, lo }));
    for (const s of [1, -1])
      K.at(P, x + s * (hw + 0.08), 0, z, (s * PI) / 2, () => K.piles(P, -hd - 0.1, hd + 0.1, fl - 0.1, { open: 1, sp: 1.3, lo }));
    c.edge(1).tex(TX.plank).col([0.63, 0.5, 0.345]);
    c.box(x, fl - 0.12, z, w + 0.36, 0.12, d + 0.36);
    f.edge(1).tex(TX.wood).col([0.55, 0.42, 0.285]);
    for (let a = -hw - 0.1; a < hw + 0.12; a += 0.23) f.box(x + a, fl - 0.24, z + hd + 0.16, 0.13, 0.13, 0.12);
    for (let a = -hd - 0.1; a < hd + 0.12; a += 0.23)
      for (const s of [1, -1]) f.box(x + s * (hw + 0.16), fl - 0.24, z + a, 0.12, 0.13, 0.13);
  },
  /* 檐下张的一道白布：从 (y, z) 往外挑 run、落 drop，绷得平直；外沿穿一根竿，隔几步一根撑棍。m0、m1 为两头转角处放出的宽 */
  clothStrip(P, x0, x1, y, z, run, drop, m0 = 0, m1 = 0) {
    const c = P.c,
      n = Math.max(1, Math.round((x1 - x0) / 1.7)),
      a = x0 - m0,
      b = x1 + m1,
      yo = y - drop,
      zo = z + run;
    c.edge(1).tex(TX.plain).col(WHT);
    c.quad([a, yo, zo], [b, yo, zo], [x1, y, z], [x0, y, z], true);
    c.col(WHT, 0.92);
    c.quad([a, yo - 0.13, zo + 0.012], [b, yo - 0.13, zo + 0.012], [b, yo, zo + 0.012], [a, yo, zo + 0.012], true);
    c.tex(TX.wood).col(WL);
    c.rod([a - 0.06, yo + 0.01, zo], [b + 0.06, yo + 0.01, zo], 0.028, 0.025, 5);
    for (let i = 0; i <= n; i++) {
      const x = lerp(x0 + 0.05, x1 - 0.05, i / n);
      c.rod([x, yo - 0.4, z - 0.1], [x, yo, zo - 0.03], 0.024, 0.02, 5);
    }
  },
  /* 竹竿上拉几道绳，绳上垂一溜小旗：foot 竿脚，top 竿梢，ends 绳头 */
  pennants(P, foot, top, ends) {
    const c = P.c,
      f = P.f,
      dx = top[0] - foot[0],
      dy = top[1] - foot[1],
      dz = top[2] - foot[2];
    c.edge(1).tex(TX.wood).col(WL);
    c.rod(foot, [foot[0] + dx * 1.05, foot[1] + dy * 1.05, foot[2] + dz * 1.05], 0.055, 0.026, 7);
    f.edge(1).tex(TX.wood).col(WL, 0.8);
    for (let k = 1; k < 9; k++)
      f.ball(foot[0] + (dx * k) / 9, foot[1] + (dy * k) / 9, foot[2] + (dz * k) / 9, 0.058 - k * 0.0025, 0.02, 0.058 - k * 0.0025, 7, 3);
    ends.forEach((e, q) => {
      const L = hypot(e[0] - top[0], e[2] - top[2]),
        D = Math.sqrt(L * L + (e[1] - top[1]) * (e[1] - top[1])),
        ux = (e[0] - top[0]) / L,
        uz = (e[2] - top[2]) / L,
        at = t => [lerp(top[0], e[0], t), lerp(top[1], e[1], t) - D * 0.22 * t * (1 - t), lerp(top[2], e[2], t)];
      f.edge(1).tex(TX.plain).col(ROPEC);
      for (let i = 0; i < 9; i++) f.rod(at(i / 9), at((i + 1) / 9), 0.011, 0.011, 4, 0);
      const n = Math.round(D / 0.27);
      for (let i = 1; i < n; i++) {
        const p = at(i / n),
          h = 0.3 + 0.04 * ((i * 7 + q) % 3),
          g = 0.075,
          a = f.nv;
        f.tex(TX.cloth).col((i + q) % 2 ? [0.79, 0.69, 0.5] : [0.56, 0.38, 0.27]);
        f.quad(
          [p[0] - ux * g, p[1] - h, p[2] - uz * g],
          [p[0] + ux * g, p[1] - h + 0.05, p[2] + uz * g],
          [p[0] + ux * g, p[1], p[2] + uz * g],
          [p[0] - ux * g, p[1], p[2] - uz * g],
          true
        );
        for (let j = a; j < f.nv; j++) f.L[j * 4 + 3] = 255 - Math.round(26 * clamp((P.y + p[1] - f.P[j * 3 + 1]) / h, 0, 1));
      }
    });
  },
  /* 箍桶：竖板、三道篾箍，盖一顶编笼 */
  tub(P, x, y, z, r, h) {
    const c = P.c;
    c.push().tr(x, y, z);
    c.edge(1).tex(TX.plank).col([0.6, 0.455, 0.3]);
    c.lathe(
      [
        [r * 0.94, 0],
        [r, h * 0.5],
        [r * 0.97, h]
      ],
      16
    );
    c.tex(TX.wood).col([0.43, 0.32, 0.21]);
    for (const u of [0.14, 0.5, 0.86])
      c.lathe(
        [
          [r * 0.985, h * u - 0.03],
          [r + 0.028, h * u - 0.012],
          [r + 0.028, h * u + 0.02],
          [r * 0.985, h * u + 0.036]
        ],
        16
      );
    c.tex(TX.basket).col([0.72, 0.58, 0.385]);
    c.lathe(
      [
        [r * 1.02, h],
        [r * 1.02, h + 0.1],
        [r * 0.72, h + 0.2],
        [0.05, h + 0.24],
        [0.01, h + 0.24]
      ],
      16
    );
    c.pop();
  },
  /* 河沿的木桩板栏：桩间横钉几道板，挡住后头的土，土上铺着草 */
  bankRail(P, L) {
    const c = P.c,
      f = P.f,
      a = L / 2,
      n = Math.max(2, Math.round(L / 1.9)),
      R = new RNG(41);
    c.edge(1).tex(TX.earth).col([0.56, 0.455, 0.31]);
    c.surf(
      n * 2,
      3,
      (u, v) => [lerp(-a, a, u), [0.42, 0.44, 0.24, -0.12][Math.round(v * 3)] + 0.05 * Math.sin(u * 17 + v * 4), -0.05 - v * 1.25],
      false,
      [L, 1.3]
    );
    c.tex(TX.plain).col([0.33, 0.255, 0.18]);
    c.quad([-a, -1.1, -0.06], [a, -1.1, -0.06], [a, 0.42, -0.06], [-a, 0.42, -0.06]);
    c.tex(TX.plank);
    for (const [y, h, t] of [
      [-1.0, 0.3, 0.8],
      [-0.62, 0.26, 0.92],
      [-0.27, 0.22, 1.02],
      [0.06, 0.24, 1.08]
    ]) {
      c.col([0.6, 0.46, 0.31], t);
      c.box(0, y, 0.02, L + 0.1, h, 0.06);
    }
    c.tex(TX.wood).col(WD, 1.05);
    for (let i = 0; i <= n; i++) {
      const x = lerp(-a, a, i / n);
      c.beam(x, -1.4, 0.13, x + R.r(-0.03, 0.03), 0.58 + R.r(-0.05, 0.08), 0.13, 0.2, 0.17);
    }
    // 压在上沿的草
    c.tex(TX.straw).col(THA, 0.86);
    c.tube(
      Array.from({ length: n * 2 + 1 }, (_, i) => [lerp(-a, a, i / (n * 2)), 0.42 + R.r(-0.03, 0.04), -0.06 + R.r(-0.04, 0.04)]),
      0.1,
      7,
      3
    );
    f.edge(0.15).tex(TX.straw);
    for (let x = -a; x < a; x += 0.045) {
      f.col(THA, R.r(0.62, 1.05));
      const z = 0.04 + R.r(-0.1, 0.04),
        d = R.r(0.1, 0.26);
      if (R.chance(0.6)) f.tri([x, 0.44, z], [x + 0.035, 0.44, z], [x + R.r(-0.06, 0.08), 0.44 - d, z + 0.08], true);
      else f.tri([x, 0.44, z - 0.1], [x + 0.03, 0.44, z - 0.1], [x + R.r(-0.08, 0.1), 0.44 + d * 0.8, z - 0.1], true);
    }
  },
  /* 分图 5 近处的码头食店：歇山瓦顶，山花朝右；临河一面从檐下接出三块席，拿木杆撑着，席下摆桌凳，右角斜张一把大伞 */
  wharfInn(P) {
    const c = P.c,
      f = P.f,
      b = 0.22,
      h = 2.6;
    K.house(P, {
      w: 7.4,
      d: 4.2,
      h,
      base: b,
      front: 'ooo',
      back: 'www',
      left: 'w',
      right: 'o',
      nolin: 1,
      roof: { hip: 1, rise: 2.35, over: 0.85, up: 0.22, gab: 1 }
    });
    // 檐外的土台
    c.edge(1).tex(TX.earth).col([0.63, 0.515, 0.355]);
    c.box(-0.55, -0.7, 3.4, 6.7, 0.74, 2.0, 1);
    // 三块席：一块比一块低半掌，搭着边
    const Y = 2.5,
      Z = 2.5,
      run = 1.95,
      dr = 0.56;
    [
      [-3.75, -1.62, 0],
      [-1.72, 0.42, -0.05],
      [0.32, 2.42, -0.1]
    ].forEach(([x0, x1, e], i) => {
      K.at(P, 0, e, Z, 0, () => {
        c.edge(1)
          .tex(TX.mat)
          .col(MATC, 0.86 - i * 0.03);
        c.surf(
          4,
          3,
          (u, v) => [lerp(x0, x1, u) + 0.05 * v, Y - dr * v - 0.05 * Math.sin(v * PI) + 0.02 * Math.sin(u * 7 + i), run * v],
          true,
          [x1 - x0, run]
        );
        f.edge(1).tex(TX.wood).col(WL, 0.8);
        for (const s of [0.03, 0.36, 0.68, 0.98])
          f.rod(
            [x0 + 0.05 * s, Y - dr * s + 0.02 - 0.05 * Math.sin(s * PI), run * s],
            [x1 + 0.05 * s, Y - dr * s + 0.02 - 0.05 * Math.sin(s * PI), run * s],
            0.018,
            0.018,
            4
          );
        for (const x of [x0 + 0.03, x1 - 0.03]) f.rod([x, Y - 0.03, 0], [x + 0.05, Y - dr - 0.02, run], 0.02, 0.02, 4);
      });
    });
    c.edge(1).tex(TX.wood).col(WD);
    for (const x of [-3.6, -1.67, 0.37, 2.3]) {
      c.beam(x, -0.1, Z + run - 0.3, x, Y - dr + 0.02, Z + run - 0.3, 0.12, 0.12, 16);
      f.tex(TX.wood).col(WL, 0.9);
      f.rod([x + 0.42, 0.03, Z + run + 0.02], [x + 0.06, Y - dr - 0.02, Z + run - 0.06], 0.032, 0.026, 5);
    }
    c.tex(TX.wood).col(WL);
    c.rod([-3.85, Y - dr - 0.02, Z + run - 0.3], [2.5, Y - dr - 0.1, Z + run - 0.3], 0.04, 0.036, 6);
    // 席下的桌凳
    for (const [x, z, t] of [
      [-2.62, 3.38, 0.03],
      [-0.62, 3.42, -0.04],
      [1.4, 3.4, 0.02]
    ]) {
      K.table(P, x, 0.04, z, t, 1.5, 0.6, 0.7, 0);
      for (const s of [1, -1]) K.bench(P, x, 0.04, z + s * 0.64, t, 1.35, 0.4);
    }
    // 斜张的大伞：伞面朝着河
    for (const g of [c, f]) {
      g.push();
      g.tr(3.0, -0.1, 3.72).ry(-0.18).rx(0.62);
    }
    K.umbrella(P, 0, 0, 1.32, 2.1, { feet: 0, ob: 0, col: [0.62, 0.465, 0.29] });
    c.pop();
    f.pop();
    c.edge(1).tex(TX.wood).col(WD);
    c.beam(2.82, -0.1, 4.55, 2.88, 1.5, 4.42, 0.1, 0.1, 16);
    // 灶边的箍桶
    K.tub(P, 3.95, 0, 2.72, 0.44, 0.98);
  },
  /* 分图 9 对岸居中的一座：长条瓦房架在桩上。左一间是花栏直棂，中间矮板壁围着座，右一间敞着；檐下张一道白布 */
  riverRow(P) {
    const c = P.c,
      f = P.f,
      W = 7.6,
      D = 3.0,
      fl = 0.42,
      h = 2.5,
      yt = fl + h - 0.16,
      hd = D / 2;
    K.deck(P, 0, 0, W, D, fl, -1.0);
    K.house(P, {
      w: W,
      d: D,
      h,
      y0: fl,
      base: 0,
      front: '',
      fx: [-3.8, -2.6, -1.4, 0, 1.35, 2.6, 3.8],
      back: 'owdwm',
      left: 'w',
      right: 'o',
      nolin: 1,
      roof: { rise: 1.65, over: 0.8, gob: 0.6, up: 0.1 }
    });
    K.at(P, 0, 0, hd, 0, () => {
      K.brush(P, -3.72, -2.66, fl, 0.8);
      K.brush(P, -2.54, -1.48, fl, 0.8);
      K.eaveMat(P, -3.8, -1.45, yt, 0.08, 0.28, 0.26);
      // 矮板壁：白面、黑框
      for (const [a, b] of [
        [-1.32, -0.08],
        [0.08, 1.27]
      ]) {
        c.edge(1).tex(TX.plain).col(WHT, 0.99);
        c.quad([a, fl, 0], [b, fl, 0], [b, fl + 0.74, 0], [a, fl + 0.74, 0], true);
        c.tex(TX.wood).col(WD, 1.05);
        c.beam(a, fl + 0.74, 0, b, fl + 0.74, 0, 0.2, 0.07);
        c.beam(a, fl + 0.05, 0.01, b, fl + 0.05, 0.01, 0.09, 0.09);
        f.edge(1).tex(TX.wood).col(WD);
        f.beam((a + b) / 2, fl, 0.012, (a + b) / 2, fl + 0.74, 0.012, 0.06, 0.05, 48);
      }
      // 敞着的一间，只在脚边拦一道枋
      c.tex(TX.wood).col(WD, 1.05);
      c.beam(1.4, fl + 0.36, 0, 3.75, fl + 0.36, 0, 0.07, 0.08);
      K.clothStrip(P, -1.4, 3.82, yt + 0.05, 0.06, 0.62, 0.36, 0, 0.62);
    });
    K.at(P, W / 2, 0, 0, PI / 2, () => {
      K.clothStrip(P, -hd - 0.02, hd, yt + 0.05, 0.06, 0.62, 0.36, 0.62, 0);
      c.tex(TX.wood).col(WD, 1.05);
      c.beam(-hd, fl + 0.36, 0, hd, fl + 0.36, 0, 0.07, 0.08);
    });
    // 左一间里头的直棂隔扇
    K.at(P, 0, 0, -hd + 0.5, 0, () => K.bay(P, -3.7, -1.5, fl, yt, 'm'));
  },
  /* 分图 9 桥头左边的大水阁：歇山大瓦顶，两面敞开，檐下一圈白布，楼板伸在河坡上，底下一排矮桩；右山是直棂板壁，外头搭一间披檐 */
  riverHall(P) {
    const c = P.c,
      f = P.f,
      W = 6.8,
      D = 3.9,
      fl = 0.5,
      h = 2.55,
      yt = fl + h - 0.16,
      hw = W / 2,
      hd = D / 2;
    K.deck(P, 0, 0, W, D, fl, -1.1);
    K.house(P, {
      w: W,
      d: D,
      h,
      y0: fl,
      base: 0,
      front: '',
      fx: [-3.4, -1.7, 0, 1.7, 3.4],
      back: 'omdm',
      left: '',
      right: '',
      nolin: 1,
      roof: { hip: 1, rise: 2.2, over: 0.95, up: 0.24, gab: 1 }
    });
    const y = yt + 0.04,
      r = 0.68,
      q = 0.42;
    K.at(P, 0, 0, hd, 0, () => {
      K.clothStrip(P, -hw, hw, y, 0.07, r, q, r, 0.1);
      f.edge(1).tex(TX.wood).col(WD);
      for (const x of [-3.4, -1.7, 0, 1.7, 3.4])
        for (const s of [1, -1]) if (Math.abs(x + s * 0.4) < 3.4) f.beam(x, yt - 0.5, 0, x + s * 0.42, yt - 0.06, 0, 0.06, 0.06, 48);
    });
    K.at(P, -hw, 0, 0, -PI / 2, () => K.clothStrip(P, -hd, hd, y, 0.07, r, q, 0.1, r));
    K.at(P, hw, 0, 0, PI / 2, () => {
      K.clothStrip(P, -hd, -0.2, y, 0.07, 0.5, 0.3, 0.1, 0);
      K.bay(P, -0.1, 0.9, fl, yt, 'm');
      K.bay(P, 0.98, 1.88, fl, yt, 'm');
      c.edge(1).tex(TX.wood).col(WD);
      c.beam(-0.14, fl, 0, -0.14, yt, 0, 0.13, 0.13, 48);
      K.pent(P, -0.2, 2.1, 2.35, 1.0, 0.42);
      for (const x of [-0.1, 1.98]) c.beam(x, -0.3, 0.88, x, 1.9, 0.88, 0.1, 0.1, 16);
    });
  },
  /* 分图 9 左端的小屋：桩上一间，白壁当中一扇直棂窗；右边接一段长了草的矮白墙 */
  slatRoom(P) {
    const c = P.c,
      f = P.f,
      W = 3.2,
      D = 1.6,
      fl = 0.26,
      h = 1.95,
      yt = fl + h - 0.16,
      R = new RNG(67);
    K.deck(P, 0, 0, W, D, fl, -1.0);
    K.house(P, {
      w: W,
      d: D,
      h,
      y0: fl,
      base: 0,
      front: '',
      fx: [-1.6, 1.6],
      back: 'w',
      left: 'w',
      right: 'w',
      roof: { rise: 0.85, over: 0.55, gob: 0.42, up: 0.06 }
    });
    K.at(P, 0, 0, D / 2, 0, () => {
      c.edge(1).tex(TX.plain).col(PLA, 1.02);
      for (const s of [1, -1])
        c.quad(
          [s > 0 ? 1.0 : -1.52, fl, 0],
          [s > 0 ? 1.52 : -1.0, fl, 0],
          [s > 0 ? 1.52 : -1.0, yt, 0],
          [s > 0 ? 1.0 : -1.52, yt, 0],
          true
        );
      c.quad([-1.0, fl, 0], [1.0, fl, 0], [1.0, fl + 0.55, 0], [-1.0, fl + 0.55, 0], true);
      c.tex(TX.mullion).col([0.62, 0.48, 0.33]);
      c.quad([-1.0, fl + 0.55, -0.03], [1.0, fl + 0.55, -0.03], [1.0, yt, -0.03], [-1.0, yt, -0.03], true);
      c.tex(TX.wood).col(WD);
      c.beam(-1.5, fl + 0.55, 0.02, 1.5, fl + 0.55, 0.02, 0.08, 0.08);
      c.beam(-1.5, fl + 0.04, 0.02, 1.5, fl + 0.04, 0.02, 0.08, 0.08);
      for (const x of [-1.0, 1.0]) c.beam(x, fl, 0.02, x, yt, 0.02, 0.09, 0.08, 48);
      f.edge(1).tex(TX.wood).col(WD);
      f.beam(0, fl + 0.05, 0.015, 0, fl + 0.55, 0.015, 0.06, 0.05, 48);
    });
    // 草头白墙
    c.edge(1).tex(TX.plain).col(PLA, 1);
    c.box(3.75, -0.7, -0.62, 3.9, 2.2, 0.2, 1);
    c.tex(TX.straw).col(THA, 0.9);
    c.tube(
      [
        [1.78, 1.5, -0.62],
        [3.1, 1.56, -0.6],
        [4.4, 1.5, -0.63],
        [5.72, 1.52, -0.62]
      ],
      0.15,
      7,
      3
    );
    f.edge(0.15).tex(TX.straw);
    for (let x = 1.8; x < 5.7; x += 0.045) {
      f.col([0.6, 0.53, 0.33], R.r(0.72, 1.12));
      const z = -0.62 + R.r(-0.13, 0.13);
      f.tri([x, 1.56, z], [x + 0.03, 1.56, z], [x + R.r(-0.1, 0.12), 1.6 + R.r(0.06, 0.22), z + R.r(-0.05, 0.05)], true);
    }
    for (let i = 0; i < 170; i++) {
      const x = R.r(1.9, 5.7),
        z = -0.48 + R.r(0, 0.34);
      f.col([0.58, 0.51, 0.32], R.r(0.68, 1.12));
      f.tri([x, -0.55, z], [x + 0.035, -0.55, z], [x + R.r(-0.14, 0.15), R.r(-0.22, 0.2), z + R.r(-0.05, 0.12)], true);
    }
    f.edge(1);
  },
  /* 分图 4 村口的瓦舍：正屋横着，右前接一间歇山小厦，山花朝前，两坡瓦连成一片 */
  cottage(P) {
    const c = P.c;
    K.house(P, {
      x: -0.35,
      z: -0.6,
      w: 5.6,
      d: 2.5,
      h: 2.35,
      base: 0.2,
      front: 'ooo',
      back: 'www',
      left: 'o',
      right: 'w',
      nolin: 1,
      roof: { rise: 1.55, over: 0.62, gob: 0.5, up: 0.08 }
    });
    K.at(P, 0, 0, 0.65, 0, () => K.rail(P, -3.1, -1.4, 0.21, 0, 0.7));
    K.at(P, 0, 0, -0.6, 0, () => K.bay(P, -1.32, 0.3, 0.2, 2.4, 'w'));
    K.house(P, {
      x: 0.95,
      z: 1.0,
      w: 3.0,
      d: 2.7,
      h: 1.75,
      base: 0.2,
      turn: 1,
      front: 'ww',
      back: '',
      left: 'pp',
      right: 'pp',
      roof: { hip: 1, rise: 1.75, over: 0.62, up: 0.14, gab: 1 }
    });
    c.edge(1);
  }
});
