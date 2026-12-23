/* ============================================================
 * 11-build  营造工具箱：屋面、木构、门窗、桌凳、棚伞、招牌
 *   P.c 是任何距离都画的粗件，P.f 是走近才画的细件（瓦垄、椽头、钉、碗盏）。
 *   局部坐标：正面朝 +Z，x 为面阔，z 为进深。
 * ============================================================ */
const ROOFC = [0.535, 0.45, 0.355],
  WD = [0.49, 0.365, 0.245],
  WL = [0.63, 0.48, 0.32],
  WR = [0.52, 0.335, 0.235],
  PLA = [0.83, 0.75, 0.59],
  MATC = [0.74, 0.635, 0.465],
  THA = [0.63, 0.525, 0.37];
const K = {
  at(P, x, y, z, yaw, fn) {
    P.c.push();
    P.f.push();
    P.c.tr(x, y, z).ry(yaw);
    P.f.tr(x, y, z).ry(yaw);
    fn(P.c, P.f);
    P.c.pop();
    P.f.pop();
  },
  /* 摆在地上的腿脚：该处地面（或桥面）比这支笔的底高多少，坡上的桌腿、棚柱据此接长或截短 */
  rise(c, x, z, lo = -1.4, hi = 0.6) {
    const m = c.m,
      X = m[0] * x + m[6] * z + m[9],
      Y = m[1] * x + m[7] * z + m[10],
      Z = m[2] * x + m[8] * z + m[11],
      w = walkY(X, Z);
    return clamp((w < Y + 1.2 ? w : groundY(X, Z)) - Y, lo, hi);
  },
  /* ---------------- 屋面 ----------------
   * w,d 为檐口外缘；hip: 0 悬山，1 歇山(s0 为撒头高度比)，2 庑殿；up 翼角起翘；gab 山花刷白灰、露蜀柱 */
  roof(P, o) {
    const { x = 0, z = 0, w, d, y, rise, hip = 0, up = hip ? 0.32 : 0.1, kind = 'tile', horn = 0.28 } = o;
    const s0 = hip === 2 ? 1 : o.s0 || 0.42,
      a = w / 2,
      b = d / 2,
      run = hip ? o.run || (hip === 2 ? Math.min(b * 0.8, a * 0.8) : b * s0) : 0;
    const th = kind === 'thatch',
      c = P.c,
      f = P.f,
      tint = o.tint || (th ? THA : kind === 'mat' ? MATC : ROOFC),
      lay = th ? TX.thatch : kind === 'mat' ? TX.mat : TX.tile;
    const Y = s => y + rise * (th ? 0.85 * s + 0.15 * s * s : 0.7 * s + 0.3 * s * s),
      L = s => a - run * Math.min(1, s / s0),
      Uf = (t, s) => up * Math.pow(Math.abs(t), hip ? 5 : 3) * (hip ? Math.pow(1 - s, 3) : 1);
    const F = (u, s, g) => [x + u * L(s), Y(s) + Uf(u, s), z + g * b * (1 - s)],
      G = (u, s, g) => [x + g * L(s), Y(s) + Uf(u, s), z + u * b * (1 - s)];
    const m = th ? 0.2 : 0.09; // 屋面的厚
    const RF = { F, G, L, sx: v => (s0 * (a - v)) / run }; // 屋面曲线，砌墙的人照着它封檐、封山；sx：撒头上离中 v 处的 s
    const ns = 5,
      nu = hip || up > 0.15 ? 10 : 4,
      sl = [];
    {
      let q = 0;
      for (let i = 0; i <= ns; i++) {
        if (i) q += hypot(b / ns, Y(i / ns) - Y((i - 1) / ns));
        sl.push(q);
      }
    }
    const us = hip ? [-1, -0.92, -0.8, -0.6, -0.3, 0, 0.3, 0.6, 0.8, 0.92, 1] : null,
      UU = j => (us ? us[j] : -1 + (2 * j) / nu);
    c.edge(1);
    for (const g of [1, -1]) {
      c.tex(lay).col(tint, g > 0 ? 1 : 0.97);
      const rows = [];
      for (let i = 0; i <= ns; i++) {
        const r = [];
        for (let j = 0; j <= (us ? 10 : nu); j++) r.push(F(UU(j), i / ns, g));
        rows.push(r);
      }
      c.loft(rows, false, 0, g < 0, (i, j, ul, vl, p) => [p[0] - x + 50.4, sl[i]]);
      c.col(tint, 0.42).tex(TX.plank);
      const un = [];
      for (let i = 0; i <= 2; i++) {
        const r = [];
        for (let j = 0; j <= 4; j++) {
          const p = F(-1 + j / 2, i / 2, g);
          r.push([p[0], p[1] - m, p[2]]);
        }
        un.push(r);
      }
      c.loft(un, false, 0, g > 0, (i, j, ul, vl, p) => [p[2], p[0]]);
      c.col(th ? tint : [0.42, 0.32, 0.225], th ? 0.8 : 1).tex(th ? TX.straw : TX.wood);
      const e0 = [],
        e1 = [];
      for (let j = 0; j <= (us ? 10 : nu); j++) {
        const p = F(UU(j), 0, g);
        e0.push([p[0], p[1] - m, p[2]]);
        e1.push(p);
      }
      c.loft([e0, e1], false, 0, g < 0);
    }
    if (hip)
      for (const g of [1, -1]) {
        c.tex(lay).col(tint, g > 0 ? 0.95 : 1);
        const rows = [],
          k = 3;
        for (let i = 0; i <= k; i++) {
          const r = [];
          for (let j = 0; j <= 10; j++) r.push(G(us[j], (i / k) * s0, g));
          rows.push(r);
        }
        c.loft(rows, false, 0, g > 0, (i, j, ul, vl, p) => [p[2] - z + 50.4, (i / k) * s0 * sl[ns]]);
        c.col(tint, 0.42).tex(TX.plank);
        const un = [];
        for (let i = 0; i <= 1; i++) {
          const r = [];
          for (let j = 0; j <= 4; j++) {
            const p = G(-1 + j / 2, i * s0, g);
            r.push([p[0], p[1] - m, p[2]]);
          }
          un.push(r);
        }
        c.loft(un, false, 0, g < 0);
        c.col(th ? tint : [0.42, 0.32, 0.225], th ? 0.8 : 1).tex(th ? TX.straw : TX.wood);
        const e0 = [],
          e1 = [];
        for (let j = 0; j <= 10; j++) {
          const p = G(us[j], 0, g);
          e0.push([p[0], p[1] - m, p[2]]);
          e1.push(p);
        }
        c.loft([e0, e1], false, 0, g > 0);
      }
    // 瓦垄与椽头（细件）
    if (lay === TX.tile) {
      f.tex(TX.plain).edge(1);
      const R = new RNG(Math.round(Math.abs(P.x * 7 + P.z * 13 + x * 3)) + 3),
        S = 0.28;
      const row = (fn, s1, dx, dz, i) => K.tileRow(f, R, tint, fn, s1, dx, dz, row.fl, i);
      const n = Math.floor((a - 0.12) / S);
      for (const g of [1, -1]) {
        row.fl = g < 0;
        for (let i = -n - 1; i <= n; i++) {
          const xx = (i + 0.775) * S;
          if (Math.abs(xx) > a - 0.1) continue;
          const s1 = hip ? (Math.abs(xx) > a - run ? (s0 * (a - Math.abs(xx))) / run : 1) : 1;
          if (s1 < 0.04) continue;
          row(
            s => {
              const l = L(s);
              return F(clamp(xx / l, -1, 1), s, g);
            },
            s1 * 0.985,
            1,
            0,
            i
          );
        }
      }
      if (hip) {
        const m = Math.floor((b - 0.12) / S);
        for (const g of [1, -1]) {
          row.fl = g > 0;
          for (let i = -m - 1; i <= m; i++) {
            const zz = (i + 0.775) * S;
            if (Math.abs(zz) > b - 0.1) continue;
            const s1 = Math.min(s0, 1 - Math.abs(zz) / b);
            if (s1 < 0.04) continue;
            row(s => G(clamp(zz / (b * (1 - s)), -1, 1), s, g), s1 * 0.985, 0, 1, i);
          }
        }
      }
      f.tex(TX.plain).col([0.6, 0.46, 0.31]);
      for (const g of [1, -1]) {
        for (let i = -Math.floor(a / 0.15), m = -i; i <= m; i += 2) {
          const xx = i * 0.15,
            se = hip ? Math.min(0.3, (s0 * (a - Math.abs(xx))) / run - 0.04) : 0.3; // 近翼角的椽子到戗脊为止，长了会从另一面坡上戳出来
          if (Math.abs(xx) > a - 0.06 || se < 0.05) continue;
          const p = F(xx / a, 0, g),
            q = F(clamp(xx / L(se), -1, 1), se, g);
          f.beam(p[0], p[1] - 0.145, p[2] - g * 0.05, xx + x, q[1] - 0.155, q[2], 0.075, 0.075, 16);
        }
        if (hip)
          for (let i = -Math.floor(b / 0.15), m = -i; i <= m; i += 2) {
            const zz = i * 0.15,
              se = Math.min(0.3, s0 * 0.9, 1 - Math.abs(zz) / b - 0.04);
            if (Math.abs(zz) > b - 0.06 || se < 0.05) continue;
            const p = G(zz / b, 0, g),
              q = G(clamp(zz / (b * (1 - se)), -1, 1), se, g);
            f.beam(p[0] - g * 0.05, p[1] - 0.145, p[2], q[0], q[1] - 0.155, zz + z, 0.075, 0.075, 16);
          }
      }
    }
    // 茅草檐：参差的草梢
    if (th) {
      f.tex(TX.straw).edge(1);
      const R = new RNG(Math.round(Math.abs(P.x * 5 + P.z * 11)) + 7);
      const tuft = (p, dx, dz, up2) => {
        const l = R.r(0.12, 0.3) * (up2 ? 0.55 : 1),
          e = R.r(0.03, 0.07),
          o = up2 ? 0.16 : 0.05;
        f.col(tint, R.r(0.62, 1.15));
        f.tri(
          [p[0] - e * dz - dx * 0.03, p[1] + 0.02, p[2] - e * dx - dz * 0.03],
          [p[0] + e * dz - dx * 0.03, p[1] + 0.02, p[2] + e * dx - dz * 0.03],
          [p[0] + dx * o + dz * R.r(-0.05, 0.05), p[1] - l, p[2] + dz * o + dx * R.r(-0.05, 0.05)],
          true
        );
      };
      for (const g of [1, -1]) {
        const n1 = Math.round(w / 0.11);
        for (let i = 0; i < n1; i++) {
          const u = -1 + (2 * (i + R.f())) / n1,
            s = i % 3 === 2 ? R.r(0.15, 0.85) : 0;
          tuft(F(u, s, g), 0, g, s > 0);
        }
        if (hip) {
          const n2 = Math.round(d / 0.11);
          for (let i = 0; i < n2; i++) {
            const u = -1 + (2 * (i + R.f())) / n2,
              s = i % 3 === 2 ? R.r(0.15, 0.85) * s0 : 0;
            tuft(G(u, s, g), g, 0, s > 0);
          }
          // 撒头上头的小山花：白墙、三角架，草顶挑出在外
          const X = x + g * (L(1) - 0.24),
            E = x + g * L(1),
            yb = Y(s0) - 0.04,
            yt = Y(1) - 0.16,
            hb = b * (1 - s0),
            rim = [],
            low = [];
          for (let i = 0; i <= 4; i++) {
            const q = -1 + i / 2,
              s = 1 - Math.abs(q) * (1 - s0);
            rim.push([E, Y(s), z + Math.sign(q) * b * (1 - s)]);
            low.push([E, Y(s) - m, z + Math.sign(q) * b * (1 - s) * 0.98]);
          }
          c.tex(TX.straw).col(tint, 0.74);
          c.loft([low, rim], false, 0, g > 0);
          c.loft([low.map(p => [X, p[1], p[2]]), low], false, 0, g > 0);
          c.quad([E, yb + 0.03, z - g * hb], [E, yb + 0.03, z + g * hb], [X, yb + 0.05, z + g * hb], [X, yb + 0.05, z - g * hb]);
          c.tex(TX.plain).col(PLA, 1.02);
          c.tri([X, yb, z - hb], [X, yb, z + hb], [X, yt, z], true);
          f.tex(TX.wood).col(WD);
          const Xf = X + g * 0.03;
          f.beam(Xf, yb + 0.05, z, Xf, yt, z, 0.07, 0.05, 48);
          f.beam(Xf, yb + 0.06, z - hb * 0.96, Xf, yb + 0.06, z + hb * 0.96, 0.05, 0.08);
          for (const q of [-1, 1]) {
            f.beam(Xf, yb + 0.06, z + q * hb * 0.94, Xf, yt - 0.02, z + q * 0.03, 0.05, 0.07);
            f.beam(Xf, yb + 0.06, z + q * hb * 0.48, Xf, lerp(yb, yt, 0.5), z + q * hb * 0.48, 0.045, 0.045, 48);
          }
        }
      }
      c.col(tint, 0.85).tex(TX.straw);
      c.tube(
        [
          [x - L(1) - 0.05, Y(1) + (hip ? 0.08 : 0.02), z],
          [x - L(1) * 0.4, Y(1) + 0.07, z],
          [x + L(1) * 0.4, Y(1) + 0.07, z],
          [x + L(1) + 0.05, Y(1) + (hip ? 0.08 : 0.02), z]
        ],
        0.17,
        7,
        3,
        0.8
      );
      f.tex(TX.wood).col(WD);
      for (let i = 0; i < 5; i++) {
        const xx = x + lerp(-L(1) * 0.85, L(1) * 0.85, i / 4);
        f.rod([xx - 0.1, Y(1) + 0.26, z - 0.06], [xx + 0.14, Y(1) - 0.28, z + 0.52], 0.024, 0.02, 5);
        f.rod([xx + 0.1, Y(1) + 0.26, z + 0.06], [xx - 0.14, Y(1) - 0.28, z - 0.52], 0.024, 0.02, 5);
      }
      return RF;
    }
    if (kind === 'mat') {
      c.tex(TX.wood).col(WL);
      c.rod([x - a, Y(1) + 0.03, z], [x + a, Y(1) + 0.03, z], 0.045, 0.04, 6);
      return RF;
    }
    // 正脊、垂脊、戗脊、脊饰
    const rl = L(1) - (hip === 2 ? 0 : 0.1),
      rh = o.rh || 0.3,
      cr = [0.47, 0.385, 0.3];
    const box = (g, pts, wd, hh) => {
      const rows = pts.map((p, i) => {
        const q = pts[Math.min(pts.length - 1, i + 1)],
          r = pts[Math.max(0, i - 1)];
        let tx = q[0] - r[0],
          tz = q[2] - r[2];
        const l = hypot(tx, tz) || 1;
        tx /= l;
        tz /= l;
        return [
          [p[0] - tz * wd, p[1], p[2] + tx * wd],
          [p[0] - tz * wd * 0.8, p[1] + hh, p[2] + tx * wd * 0.8],
          [p[0] + tz * wd * 0.8, p[1] + hh, p[2] - tx * wd * 0.8],
          [p[0] + tz * wd, p[1], p[2] - tx * wd]
        ];
      });
      g.loft(rows, true, 3, true);
    };
    c.tex(TX.brick).col(cr);
    const R1 = [-1, -0.75, -0.4, 0, 0.4, 0.75, 1].map(u => [x + u * rl, Y(1) - 0.1 + (hip ? 0.16 : 0.13) * u * u * u * u, z]);
    box(c, R1, 0.115, rh);
    f.tex(TX.plain).col(cr, 1.15);
    box(
      f,
      R1.map(p => [p[0], p[1] + rh, p[2]]),
      0.085,
      0.07
    );
    if (o.owl)
      for (const s of [-1, 1]) {
        const k = o.owl,
          bx = x + s * rl,
          by = Y(1) + rh * 0.5 + 0.14,
          pts = [
            [0.1, -0.35],
            [0.14, 0.1],
            [0.04, 0.45],
            [-0.16, 0.72],
            [-0.42, 0.8],
            [-0.3, 0.6],
            [-0.22, 0.4],
            [-0.34, 0.2],
            [-0.4, -0.05],
            [-0.34, -0.35]
          ].map(q => [bx + s * q[0] * k, by + q[1] * k]);
        c.tex(TX.plain).col([0.44, 0.37, 0.3]);
        const zs = 0.13 * k;
        for (const g of [1, -1]) {
          const v = pts.map(p => c.v(p[0], p[1], z + g * zs, 0, 0, g, 0, 0)),
            m = c.v(bx - s * 0.12 * k, by + 0.15 * k, z + g * zs * 1.3, 0, 0, g, 0, 0);
          for (let i = 0; i < pts.length; i++) {
            const A = v[i],
              B = v[(i + 1) % pts.length];
            g * s > 0 ? c.t(m, A, B) : c.t(m, B, A);
          }
        }
        for (let i = 0; i < pts.length; i++) {
          const A = pts[i],
            B = pts[(i + 1) % pts.length];
          s > 0
            ? c.quad([A[0], A[1], z + zs], [A[0], A[1], z - zs], [B[0], B[1], z - zs], [B[0], B[1], z + zs])
            : c.quad([B[0], B[1], z + zs], [B[0], B[1], z - zs], [A[0], A[1], z - zs], [A[0], A[1], z + zs]);
        }
      }
    else if (horn)
      for (const s of [-1, 1]) {
        c.tex(TX.plain).col(cr, 0.95);
        c.tube(
          [
            [x + s * (rl - 0.16), Y(1) + rh * 0.4 + 0.1, z],
            [x + s * (rl + 0.06), Y(1) + rh * 0.75 + 0.16, z],
            [x + s * (rl + 0.16), Y(1) + rh * 0.75 + 0.16 + horn, z]
          ],
          [0.115, 0.1, 0.035],
          6,
          3,
          0.8
        );
      }
    if (hip)
      for (const sx of [1, -1])
        for (const g of [1, -1]) {
          const pts = [];
          for (let i = 0; i <= 5; i++) {
            const s = s0 * (1 - i / 5),
              p = F(sx, s, g);
            pts.push([p[0], p[1] - 0.03, p[2]]);
          }
          const e = pts[5],
            q = pts[4];
          pts.push([e[0] + (e[0] - q[0]) * 0.35, e[1] + 0.1 + up * 0.25, e[2] + (e[2] - q[2]) * 0.35]);
          c.tex(TX.plain).col(cr, 0.98);
          box(c, pts, 0.095, 0.17);
          if (hip === 1) {
            const t = [];
            for (let i = 0; i <= 3; i++) {
              const s = lerp(1, s0, i / 3);
              t.push([x + sx * (L(1) - 0.1), Y(s) - 0.02, z + g * b * (1 - s)]);
            }
            box(c, t, 0.085, 0.17);
          }
        }
    else
      for (const sx of [1, -1])
        for (const g of [1, -1]) {
          const pts = [];
          for (let i = 0; i <= 4; i++) {
            const p = F(sx, 1 - i / 4, g);
            pts.push([p[0] - sx * 0.16, p[1] - 0.02, p[2] - (i === 4 ? g * 0.16 : 0)]);
          }
          c.tex(TX.plain).col(cr, 0.98);
          box(c, pts, 0.07, 0.12);
          // 垂脊下头立一只小兽头
          const e = pts[4];
          f.tex(TX.plain)
            .col(cr, 0.86)
            .tube(
              [
                [e[0], e[1] + 0.06, e[2] - g * 0.08],
                [e[0], e[1] + 0.22, e[2] - g * 0.04],
                [e[0], e[1] + 0.36, e[2] - g * 0.12]
              ],
              [0.075, 0.07, 0.025],
              5,
              2
            );
        }
    // 山面：博风板、悬鱼、山花
    if (hip < 2)
      for (const sx of [1, -1]) {
        const X = x + sx * (hip ? L(1) - 0.02 : a - 0.03),
          s1 = hip ? s0 : 0;
        const top = [],
          bot = [];
        for (let i = 0; i <= 8; i++) {
          const u = -1 + i / 4,
            s = 1 - Math.abs(u) * (1 - s1),
            yy = Y(s) + (hip ? 0 : up),
            zz = z + Math.sign(u) * b * (1 - s);
          top.push([X, yy - 0.02, zz]);
          bot.push([X, yy - 0.27, zz]);
        }
        c.tex(TX.wood).col(WD, 0.9);
        c.loft([bot, top], false, 0, sx > 0);
        c.loft([bot.map(p => [p[0] - sx * 0.05, p[1], p[2]]), top.map(p => [p[0] - sx * 0.05, p[1], p[2]])], false, 0, sx < 0);
        f.tex(TX.wood).col(WR, 0.85);
        const py = Y(1) + (hip ? 0 : up) - 0.22,
          fish = [
            [0, 0],
            [0.09, -0.06],
            [0.12, -0.2],
            [0.05, -0.32],
            [0.12, -0.44],
            [0.06, -0.6],
            [0, -0.7],
            [-0.06, -0.6],
            [-0.12, -0.44],
            [-0.05, -0.32],
            [-0.12, -0.2],
            [-0.09, -0.06]
          ];
        const m = fish.map(q => [X + sx * 0.03, py + q[1], z + q[0]]);
        for (let i = 1; i < m.length - 1; i++) f.tri(m[0], m[i], m[i + 1], true);
        if (hip) {
          o.gab ? c.tex(TX.plain).col(PLA, 0.99) : c.tex(TX.plank).col(WD, 1.1);
          const g0 = [],
            g1 = [];
          for (let i = 0; i <= 8; i++) {
            const u = -1 + i / 4,
              s = 1 - Math.abs(u) * (1 - s1),
              zz = z + Math.sign(u) * b * (1 - s);
            g0.push([X - sx * 0.1, Y(s1) - 0.06, zz]);
            g1.push([X - sx * 0.1, Y(s), zz]);
          }
          c.loft([g0, g1], false, 0, sx > 0, (i, j, ul, vl, p) => [p[1], p[2]]);
          if (o.gab) {
            // 蜀柱、平梁，脚下一道直棂气窗（分图 6 朝河的山花）
            const Xf = X - sx * 0.085,
              hb = b * (1 - s1),
              ya = Y(s1) + 0.16,
              yt = Y(1) - 0.24,
              ym = lerp(ya, yt, 0.42),
              q = hb * 0.52;
            f.tex(TX.wood).col(WD);
            f.beam(Xf, ya, z, Xf, yt, z, 0.09, 0.05, 48);
            f.beam(Xf, ym, z - q, Xf, ym, z + q, 0.05, 0.1);
            f.beam(Xf, ya + 0.02, z - hb * 0.84, Xf, ya + 0.02, z + hb * 0.84, 0.05, 0.08);
            for (let i = -7; i <= 7; i++)
              if (i % 4) f.beam(Xf, ya + 0.04, z + (q * i) / 8, Xf, ym - 0.04, z + (q * i) / 8, 0.035, 0.03, 48);
          }
          // 博脊：压在撒头与山花的接缝上
          c.tex(TX.plain).col(cr, 0.98);
          box(
            c,
            [-1, -0.5, 0, 0.5, 1].map(u => [X - sx * 0.04, Y(s1) - 0.08, z + u * (b * (1 - s1) + 0.04)]),
            0.115,
            0.2
          );
        }
      }
    return RF;
  },
  /* 一垄筒瓦：fn(s) 给出檐口到脊的曲线，i0 是第几垄 */
  tileRow(f, R, tint, fn, s1, dx, dz, fl, i0 = 1) {
    const m = s1 > 0.55 ? 4 : s1 > 0.25 ? 3 : 2,
      sh = R.r(1.0, 1.22),
      M = f.m,
      q0 = sh + (i0 & 3 ? 0 : 1), // 每四垄有一垄加 1 作记号：远处只画它，一条墨线顶四垄
      cx = (M[0] * dx + M[6] * dz) * q0,
      cz = (M[2] * dx + M[8] * dz) * q0; // 横过瓦垄的方向（世界坐标），着色器据此看一垄占几个像素
    f.col(tint, sh).raw(30);
    const v = [];
    for (let i = 0; i <= m; i++) {
      const p = fn((i / m) * s1),
        q = fn(Math.min(1, (i / m) * s1 + 0.02)),
        n = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
        l = Math.hypot(...n) || 1;
      const ny = Math.hypot(n[0], n[2]) / l,
        nh = -n[1] / l,
        hx = n[0] / (Math.hypot(n[0], n[2]) || 1),
        hz = n[2] / (Math.hypot(n[0], n[2]) || 1);
      const ux = hx * nh,
        uz = hz * nh;
      v.push([
        f.v(p[0] - dx * 0.078, p[1] + 0.004, p[2] - dz * 0.078, -dx + ux * 0.3, ny * 0.3, -dz + uz * 0.3, cx, cz),
        f.v(
          p[0] - dx * 0.034 + ux * 0.062,
          p[1] + ny * 0.062,
          p[2] - dz * 0.034 + uz * 0.062,
          -dx * 0.45 + ux,
          ny,
          -dz * 0.45 + uz,
          cx,
          cz
        ),
        f.v(p[0] + dx * 0.034 + ux * 0.062, p[1] + ny * 0.062, p[2] + dz * 0.034 + uz * 0.062, dx * 0.45 + ux, ny, dz * 0.45 + uz, cx, cz),
        f.v(p[0] + dx * 0.078, p[1] + 0.004, p[2] + dz * 0.078, dx + ux * 0.3, ny * 0.3, dz + uz * 0.3, cx, cz)
      ]);
      if (i)
        for (let k = 0; k < 3; k++) {
          const A = v[i - 1][k],
            B = v[i - 1][k + 1],
            C = v[i][k + 1],
            D = v[i][k];
          fl ? (f.t(A, C, B), f.t(A, D, C)) : (f.t(A, B, C), f.t(A, C, D));
        }
    }
    const p = fn(0),
      q = fn(0.03),
      hx = p[0] - q[0],
      hz = p[2] - q[2],
      hl = hypot(hx, hz) || 1;
    f.tex(TX.plain).col(tint, 0.82);
    const e = [hx / hl, 0, hz / hl],
      cc = f.v(p[0], p[1] + 0.012, p[2], ...e, 0, 0);
    const rr = [];
    for (let k = 0; k < 6; k++) {
      const t = (k / 6) * TAU + 0.5;
      rr.push(f.v(p[0] + dx * Math.cos(t) * 0.07, p[1] + 0.01 + Math.sin(t) * 0.07, p[2] + dz * Math.cos(t) * 0.07, ...e, 0, 0));
    }
    for (let k = 0; k < 6; k++) {
      fl ? f.t(cc, rr[(k + 1) % 6], rr[k]) : f.t(cc, rr[k], rr[(k + 1) % 6]);
    }
  },
  /* ---------------- 立面开间 ----------------  t: 类型字母
   *  o 敞口  w 粉墙  l 格子窗  m 直棂窗  d 板门  r 栏杆  b 竹帘  c 布帘  h 半墙(柜台)  p 板壁 n 留空 */
  bay(P, x0, x1, y0, y1, t, o = {}) {
    const c = P.c,
      f = P.f,
      w = x1 - x0,
      cx = (x0 + x1) / 2,
      h = y1 - y0;
    c.edge(1);
    f.edge(1);
    const wall = (a, b, lay, col, z = 0) => {
      c.tex(lay).col(col);
      c.quad([x0, a, z], [x1, a, z], [x1, b, z], [x0, b, z], true);
    };
    if (t === 'w' || t === 'p') {
      wall(y0, y1, t === 'w' ? TX.plain : TX.plank, t === 'w' ? PLA : [0.62, 0.48, 0.33]);
      f.tex(TX.wood).col(WD);
      if (t === 'w') {
        f.beam(x0, y0 + h * 0.55, 0.02, x1, y0 + h * 0.55, 0.02, 0.05, 0.1);
        f.beam(cx, y0 + h * 0.55, 0.02, cx, y1, 0.02, 0.08, 0.05);
        c.tex(TX.plank).col([0.56, 0.43, 0.3]);
        c.box(cx, y0, 0.031, w, 0.42, 0.06, 1 | 8);
      }
    } else if (t === 'l' || t === 'm') {
      c.tex(TX.plank).col([0.58, 0.43, 0.29]);
      c.box(cx, y0, 0, w, 0.72, 0.07, 1);
      wall(y0 + 0.72, y1 - 0.12, t === 'l' ? TX.lattice : TX.mullion, t === 'l' ? [0.8, 0.68, 0.48] : [0.74, 0.6, 0.42], 0.01);
      f.tex(TX.wood).col(WD);
      f.beam(x0, y0 + 0.74, 0.05, x1, y0 + 0.74, 0.05, 0.06, 0.07);
      f.beam(x0, y1 - 0.14, 0.05, x1, y1 - 0.14, 0.05, 0.06, 0.07);
      const k = Math.max(1, Math.round(w / 0.85));
      for (let i = 1; i < k; i++) f.beam(x0 + (w * i) / k, y0 + 0.74, 0.05, x0 + (w * i) / k, y1 - 0.14, 0.05, 0.05, 0.05);
    } else if (t === 'd') {
      c.tex(TX.plank).col([0.55, 0.4, 0.27]);
      for (const s of [-1, 1]) {
        c.push()
          .tr(cx + s * w * 0.5, 0, 0)
          .ry(-s * (o.ajar === undefined ? 0.25 : o.ajar));
        c.box(-s * w * 0.25, y0, 0, w * 0.49, h * 0.92, 0.06);
        c.pop();
      }
      f.tex(TX.plain).col([0.3, 0.22, 0.16]);
      for (const s of [-1, 1]) f.ball(cx + s * 0.12, y0 + 1.05, 0.06, 0.04, 0.04, 0.03, 6, 4);
    } else if (t === 'r') {
      K.rail(P, x0, x1, y0, 0, 0.92);
    } else if (t === 'b') {
      const yb = y0 + h * 0.4,
        C = [0.72, 0.6, 0.4];
      c.tex(TX.mat).col(C);
      c.quad([x0 + 0.05, yb, 0.03], [x1 - 0.05, yb, 0.03], [x1 - 0.05, y1 - 0.05, 0.03], [x0 + 0.05, y1 - 0.05, 0.03], true);
      c.tex(TX.reed).col(C, 0.85);
      c.tube(
        [
          [x0 + 0.05, yb - 0.04, 0.04],
          [x1 - 0.05, yb - 0.04, 0.04]
        ],
        0.07,
        7,
        3
      );
      f.tex(TX.plain).col(ROPEC);
      for (const u of [0.2, 0.8]) f.rod([x0 + w * u, yb - 0.1, 0.09], [x0 + w * u, y1, 0.06], 0.008, 0.008, 3);
    } else if (t === 'c') {
      const C = o.cloth || [0.44, 0.47, 0.45];
      c.tex(TX.cloth).col(C);
      const a = c.nv;
      c.surf(8, 3, (u, v) => [lerp(x0 + 0.04, x1 - 0.04, u), lerp(y1 - 0.04, y0 + h * 0.28, v), 0.04 + 0.035 * Math.sin(u * w * 9)], true, [
        w,
        h * 0.7
      ]);
      for (let i = a; i < c.nv; i++) c.L[i * 4 + 3] = 255 - Math.round(20 * clamp((y1 - (c.P[i * 3 + 1] - P.y)) / h, 0, 1));
    } else if (t === 'h') {
      c.tex(TX.plank).col([0.57, 0.43, 0.29]);
      c.box(cx, y0, -0.1, w - 0.1, 0.82, 0.32, 1);
      c.tex(TX.wood).col(WL);
      c.box(cx, y0 + 0.82, -0.05, w, 0.06, 0.52);
    }
    if ('ohb'.includes(t) && !o.nolin) {
      c.tex(TX.cloth).col(o.val || [0.7, 0.6, 0.44]);
      c.quad([x0 + 0.05, y1 - 0.42, 0.05], [x1 - 0.05, y1 - 0.42, 0.05], [x1 - 0.05, y1 - 0.02, 0.05], [x0 + 0.05, y1 - 0.02, 0.05], true);
    }
  },
  rail(P, x0, x1, y, z, h = 0.92, posts = true, col = WR, lit = WL) {
    const c = P.c,
      f = P.f;
    c.tex(TX.wood).col(col, 1.05);
    c.beam(x0, y + h, z, x1, y + h, z, 0.075, 0.07);
    c.beam(x0, y + h * 0.52, z, x1, y + h * 0.52, z, 0.05, 0.05);
    c.beam(x0, y + 0.1, z, x1, y + 0.1, z, 0.055, 0.06);
    f.tex(TX.wood).col(col);
    const n = Math.max(1, Math.round((x1 - x0) / 1.25));
    for (let i = 0; i <= n; i++) {
      const x = lerp(x0, x1, i / n);
      (posts ? c : f).beam(x, y, z, x, y + h + 0.1, z, 0.075, 0.075);
    }
    const m = Math.round((x1 - x0) / 0.22);
    for (let i = 1; i < m; i++) {
      const x = lerp(x0, x1, i / m);
      f.beam(x, y + 0.1, z, x, y + h * 0.52, z, 0.028, 0.028, 48);
    }
    f.col(lit);
    for (let i = 0; i < n; i++) {
      const a = lerp(x0, x1, i / n),
        b = lerp(x0, x1, (i + 1) / n);
      f.beam((a + b) / 2, y + h * 0.52, z, (a + b) / 2, y + h, z, 0.09, 0.04, 48);
    }
  },
  /* ---------------- 一座房 ----------------
   *  w,d 墙身；h 檐柱高；front/back/left/right 每面按开间写字母，空串为不砌；fx 前檐柱的位置（开间不匀时用）；turn 山花朝前 */
  house(P, o) {
    if (o.turn) {
      // 屋脊转成前后向，山花朝前；占地和四面的开间字母仍按原来的朝向写
      let r = 0;
      const q = { turn: 0, x: 0, z: 0, w: o.d, d: o.w, left: o.front, right: o.back, front: o.right || '', back: o.left || '' };
      K.at(P, o.x || 0, 0, o.z || 0, PI / 2, () => (r = K.house(P, Object.assign({}, o, q))));
      return r;
    }
    const { w, d, h, base = 0.24, x = 0, z = 0 } = o,
      c = P.c,
      f = P.f,
      hw = w / 2,
      hd = d / 2,
      y0 = o.y0 || 0,
      yb = y0 + base,
      y1 = yb + h;
    if (base > 0) {
      c.tex(o.brick === 0 ? TX.stone : TX.brick)
        .col([0.68, 0.6, 0.48])
        .edge(1);
      c.box(x, y0 - 0.35, z, w + 0.55, base + 0.35, d + 0.55, 1);
    }
    if (!o.nofloor) {
      c.tex(TX.plank).col([0.63, 0.51, 0.36]);
      c.quad([x - hw, yb + 0.012, z + hd], [x + hw, yb + 0.012, z + hd], [x + hw, yb + 0.012, z - hd], [x - hw, yb + 0.012, z - hd]);
    }
    const side = (str, len, yaw, off) => {
      if (!str) return;
      const n = str.length;
      K.at(P, x + Math.sin(yaw) * off, 0, z + Math.cos(yaw) * off, yaw, () => {
        for (let i = 0; i < n; i++)
          K.bay(P, -len / 2 + (len * i) / n + 0.06, -len / 2 + (len * (i + 1)) / n - 0.06, yb, y1 - 0.16, str[i], o);
      });
    };
    side(o.front, w, 0, hd);
    side(o.back, w, PI, hd);
    side(o.right, d, PI / 2, hw);
    side(o.left, d, -PI / 2, hw);
    // 柱与枋
    const many = (k, m) => {
        // 各面的柱跟着各面自己的开间走；两面开间数成倍数的，稀的一面也按密的立
        const n = (o[k] || '').length;
        return n && m % n ? n : m;
      },
      nb = (o.front || 'ooo').length,
      nd = Math.max((o.left || 'w').length, (o.right || 'w').length),
      pil = (px, pz, m) => {
        c.tex(TX.wood).col(WD);
        c.beam(px, yb, pz, px, y1, pz, 0.17, 0.17, 48);
        if (m) {
          f.tex(TX.stone).col([0.66, 0.59, 0.48]);
          f.box(px, yb, pz, 0.32, 0.09, 0.32, 1);
        }
      };
    const cols = [];
    for (const s of [1, -1]) {
      const n = s > 0 ? nb : many('back', nb);
      if (s < 0 || !o.fx) for (let i = 0; i <= n; i++) cols.push([x - hw + (w * i) / n, s]);
    }
    for (const q of o.fx || []) cols.push([x + q, 1]);
    for (const [px, s] of cols) pil(px, z + s * hd, s > 0);
    for (const s of [1, -1]) {
      const n = many(s > 0 ? 'right' : 'left', nd);
      for (let i = 1; i < n; i++) pil(x + s * hw, z - hd + (d * i) / n, 0);
    }
    c.tex(TX.wood).col(WD, 1.06);
    for (const s of [1, -1]) {
      c.beam(x - hw - 0.15, y1 - 0.08, z + s * hd, x + hw + 0.15, y1 - 0.08, z + s * hd, 0.15, 0.22);
      c.beam(x + s * hw, y1 - 0.08, z - hd - 0.15, x + s * hw, y1 - 0.08, z + hd + 0.15, 0.15, 0.22);
    }
    f.tex(TX.wood).col(WL);
    for (const [px, s] of cols) {
      f.box(px, y1 + 0.03, z + s * hd, 0.24, 0.09, 0.24);
      f.beam(px, y1 - 0.02, z + s * (hd - 0.2), px, y1 - 0.02, z + s * (hd + 0.42), 0.11, 0.13);
      f.beam(px - 0.32, y1 + 0.06, z + s * (hd + 0.02), px + 0.32, y1 + 0.06, z + s * (hd + 0.02), 0.1, 0.09);
    }
    if (o.roof !== null) {
      const r = Object.assign({ rise: d * 0.36, over: 0.75, gob: 0.55, lift: 0.22 }, o.roof || {});
      const rw = r.hip ? w + r.over * 2 : w + r.gob * 2;
      const RF = K.roof(
        P,
        Object.assign({}, r, { x, z, w: rw, d: d + r.over * 2, y: y1 + r.lift - ((r.rise * r.over) / (hd + r.over)) * 0.62 })
      );
      // 墙头与屋面之间补严：檐下封板、山墙尖都顶着屋面的曲线走。留了缝，日光就漏进屋里，揭开屋顶便看见地上一道弯弯的亮线
      const fill = (lo, hi, out) => {
        c.loft([lo, hi], false, 0, out);
        c.loft([lo, hi], false, 0, !out);
      };
      const sf = r.over / (hd + r.over),
        seal = (at, fix) => {
          const lo = [],
            hi = [];
          for (let i = 0; i <= 6; i++) {
            const p = at(-1 + i / 3);
            hi.push([p[0], p[1] - 0.015, p[2]]);
            lo.push([p[0], y1 - 0.02, p[2]]);
          }
          fill(lo, hi, fix);
        };
      c.tex(TX.plank).col(WD, 0.86);
      for (const g of [1, -1]) {
        seal(u => RF.F((u * hw) / RF.L(sf), sf, g), g < 0);
        if (r.hip) seal(u => RF.G((u * hd) / (hd + r.over) / (1 - RF.sx(hw)), RF.sx(hw), g), g > 0);
      }
      if (!r.hip)
        for (const s of [1, -1]) {
          const yb2 = y1 - 0.02,
            lo = [],
            hi = [];
          c.tex(r.kind === 'thatch' ? TX.reed : TX.plain).col(r.kind === 'thatch' ? [0.62, 0.5, 0.34] : PLA, 0.96);
          for (let i = 0; i <= 10; i++) {
            const u = -1 + i / 5,
              p = RF.F((s * hw) / (rw / 2), 1 - (Math.abs(u) * hd) / (hd + r.over), Math.sign(u) || 1);
            hi.push([p[0], p[1] - 0.015, p[2]]);
            lo.push([p[0], yb2, p[2]]);
          }
          fill(lo, hi, s > 0);
          if (r.gab) {
            // 露在外面的梁架：平梁两道，夹一排直棂气窗，上立蜀柱、斜撑叉手（分图 11、12 近处几座山花）
            const X = x + s * (hw + 0.03),
              top = q => RF.F((s * hw) / (rw / 2), 1 - Math.abs(q) / (hd + r.over), q < 0 ? -1 : 1)[1] - 0.2,
              ya = y1 + 0.16,
              ym = ya + clamp(r.rise * 0.24, 0.34, 0.78),
              q = hd * 0.5;
            c.tex(TX.mullion).col([0.76, 0.62, 0.43]);
            c.quad(
              [X - s * 0.012, ya, z + s * q],
              [X - s * 0.012, ya, z - s * q],
              [X - s * 0.012, ym, z - s * q],
              [X - s * 0.012, ym, z + s * q]
            );
            f.tex(TX.wood).col(WD);
            f.beam(X, ya, z - hd * 0.97, X, ya, z + hd * 0.97, 0.07, 0.13);
            f.beam(X, ym, z - q * 1.1, X, ym, z + q * 1.1, 0.07, 0.13);
            f.beam(X, ym, z, X, top(0), z, 0.1, 0.07, 48);
            for (const g of [1, -1]) {
              f.beam(X, y1, z + g * q, X, top(q), z + g * q, 0.11, 0.07, 48);
              f.beam(X, ym + 0.05, z + g * q * 0.7, X, lerp(ym, top(0), 0.82), z + g * 0.05, 0.05, 0.07, 48);
              f.beam(X, yb2, z + g * hd * 0.97, X, top(hd * 0.97), z + g * hd * 0.97, 0.1, 0.07, 48);
            }
            continue;
          }
          const C = [x + s * hw, y1 + r.lift + r.rise * 0.78 - 0.1, z];
          f.tex(TX.wood).col(WD);
          f.beam(x + s * (hw + 0.02), yb2, z, x + s * (hw + 0.02), C[1], z, 0.1, 0.06);
          f.beam(
            x + s * (hw + 0.02),
            yb2 + (C[1] - yb2) * 0.45,
            z - hd * 0.55,
            x + s * (hw + 0.02),
            yb2 + (C[1] - yb2) * 0.45,
            z + hd * 0.55,
            0.06,
            0.1
          );
        }
    }
    return y1;
  },
  /* 登记房屋占地 */
  foot(P, w, d, name, x = 0, z = 0, pad = 0.28) {
    const [wx, wz] = P.w(x, z);
    Obst.box(wx, wz, w / 2 + pad, d / 2 + pad, P.yaw, name);
  },
  /* ---------------- 家什 ---------------- */
  table(P, x, y, z, yaw, l = 1.5, w = 0.62, h = 0.72, dish = 1) {
    K.at(P, x, y, z, yaw, (c, f) => {
      c.tex(TX.plank).col([0.62, 0.46, 0.3]).edge(1);
      c.box(0, h - 0.05, 0, l, 0.05, w);
      c.tex(TX.wood).col(WD);
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const a = sx * (l / 2 - 0.12),
            b = sz * (w / 2 - 0.09);
          c.beam(a, y < 0.1 ? K.rise(c, a, b) - 0.02 : 0, b, a, h - 0.05, b, 0.05, 0.05, 48);
        }
      f.tex(TX.wood).col(WD);
      const mid = y < 0.1 ? Math.max(0, K.rise(f, 0, 0)) : 0;
      if (mid < 0.2) f.beam(-l / 2 + 0.12, h * 0.28 + mid, 0, l / 2 - 0.12, h * 0.28 + mid, 0, 0.04, 0.05);
      if (dish) {
        const R = new RNG(Math.round(Math.abs(P.x * 3 + x * 17 + z * 29)) + 1);
        for (let i = 0; i < l * 4.2; i++) {
          const dx = R.r(-l / 2 + 0.14, l / 2 - 0.14),
            dz = R.r(-w / 2 + 0.12, w / 2 - 0.12),
            k = R.f();
          f.tex(TX.plain).col([0.8, 0.76, 0.67], R.r(0.9, 1.05));
          if (k < 0.7) {
            f.lathe(
              [
                [0.028, h],
                [0.04, h + 0.012],
                [0.062, h + 0.045]
              ],
              9,
              dx,
              dz
            );
            f.col([0.58, 0.46, 0.32]).disc(dx, h + 0.034, dz, 0.054, 9, 1);
          } else
            f.lathe(
              [
                [0.036, h],
                [0.055, h + 0.06],
                [0.048, h + 0.13],
                [0.018, h + 0.17],
                [0.022, h + 0.21]
              ],
              8,
              dx,
              dz
            );
        }
      }
    });
  },
  bench(P, x, y, z, yaw, l = 1.4, h = 0.42) {
    K.at(P, x, y, z, yaw, (c, f) => {
      c.tex(TX.plank).col([0.58, 0.42, 0.27]).edge(1);
      c.box(0, h - 0.045, 0, l, 0.045, 0.24);
      c.tex(TX.wood).col(WD);
      for (const s of [-1, 1]) {
        const a = s * (l / 2 - 0.14),
          e = y < 0.1 ? K.rise(c, a, 0) - 0.02 : 0;
        c.box(a, e, 0, 0.05, h - 0.04 - e, 0.18, 3);
      }
      f.tex(TX.wood).col(WD);
      f.beam(-l / 2 + 0.14, h * 0.4, 0, l / 2 - 0.14, h * 0.4, 0, 0.03, 0.05);
    });
  },
  stool(P, x, y, z, h = 0.4) {
    const c = P.c;
    c.tex(TX.plank).col([0.58, 0.42, 0.27]).edge(1);
    c.box(x, y + h - 0.05, z, 0.34, 0.05, 0.34);
    c.tex(TX.wood).col(WD);
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ])
      c.beam(
        x + a * 0.13,
        y < 0.1 ? K.rise(c, x + a * 0.13, z + b * 0.13) - 0.02 : y,
        z + b * 0.13,
        x + a * 0.12,
        y + h - 0.05,
        z + b * 0.12,
        0.04,
        0.04,
        48
      );
  },
  chair(P, x, y, z, yaw) {
    K.at(P, x, y, z, yaw, (c, f) => {
      c.tex(TX.wood).col([0.45, 0.3, 0.19]).edge(1);
      c.box(0, 0.42, 0, 0.52, 0.05, 0.46);
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1]
      ])
        c.beam(a * 0.23, 0, b * 0.2, a * 0.23, b < 0 ? 1.05 : 0.66, b * 0.2, 0.045, 0.045, 48);
      c.beam(-0.32, 1.05, -0.2, 0.32, 1.05, -0.2, 0.05, 0.06);
      c.beam(0, 0.45, -0.2, 0, 1.05, -0.2, 0.14, 0.03, 48);
      for (const s of [-1, 1]) f.beam(s * 0.23, 0.66, -0.2, s * 0.23, 0.66, 0.22, 0.04, 0.04);
    });
  },
  /* 交椅：交叉的腿，靠背连着扶手弯成一圈，两头往外卷；椅背当中一块深色的板 */
  armchair(P, x, y, z, yaw) {
    K.at(P, x, y, z, yaw, (c, f) => {
      const dk = [0.3, 0.21, 0.14];
      c.edge(1).tex(TX.mat).col([0.6, 0.47, 0.31]);
      c.box(0, 0.45, 0.01, 0.56, 0.035, 0.42);
      c.tex(TX.wood).col(dk);
      for (const s of [-1, 1]) {
        c.beam(s * 0.29, 0.02, 0.27, s * 0.29, 0.47, -0.21, 0.035, 0.045, 48);
        c.beam(s * 0.27, 0.02, -0.27, s * 0.27, 0.47, 0.22, 0.035, 0.045, 48);
        c.beam(s * 0.27, 0.47, -0.21, s * 0.25, 0.9, -0.24, 0.03, 0.03, 48);
        f.beam(s * 0.28, 0.47, 0.2, s * 0.335, 0.735, 0.13, 0.026, 0.026, 48);
      }
      for (const z of [-0.27, 0.27]) c.beam(-0.31, 0.02, z, 0.31, 0.02, z, 0.04, 0.045);
      c.box(0, 0.07, 0.38, 0.44, 0.035, 0.18);
      const A = [];
      for (const [a, b, e] of [
        [0.4, 0.665, 0.3],
        [0.37, 0.71, 0.27],
        [0.34, 0.735, 0.14],
        [0.31, 0.83, -0.09],
        [0.19, 0.945, -0.26],
        [0, 0.985, -0.32]
      ])
        A.push([a, b, e]);
      c.tube(
        A.concat(
          A.slice(0, 5)
            .reverse()
            .map(q => [-q[0], q[1], q[2]])
        ),
        0.021,
        6
      );
      c.tex(TX.plain).col([0.2, 0.165, 0.14]);
      c.box(0, 0.5, -0.27, 0.2, 0.47, 0.025);
    });
  },
  /* 立屏：当中一幅，两边各两扇窄的深色屏脚；text=1 写满字，0 素绢 */
  screen(P, x, y, z, yaw, w, h, text = 1) {
    K.at(P, x, y, z, yaw, (c, f) => {
      const r = Signs.get('', 'script'),
        dk = [0.33, 0.235, 0.16];
      c.edge(1);
      if (text) {
        c.l0 = 63;
        c.us = c.vs = 1;
        c.uo = c.vo = 0;
        c.col([0.84, 0.8, 0.72]);
        const uv = [r.uv[0], r.uv[1], r.uv[2], r.uv[1], r.uv[2], r.uv[3], r.uv[0], r.uv[3]];
        c.quad([-w / 2, 0.16, 0.022], [w / 2, 0.16, 0.022], [w / 2, h, 0.022], [-w / 2, h, 0.022], false, uv);
      }
      c.tex(TX.cloth).col([0.84, 0.75, 0.57]);
      c.box(0, 0.16, 0, w, h - 0.16, 0.03);
      c.tex(TX.wood).col(dk);
      c.beam(-w / 2 - 0.05, h + 0.03, 0, w / 2 + 0.05, h + 0.03, 0, 0.08, 0.07);
      c.beam(-w / 2 - 0.05, 0.12, 0, w / 2 + 0.05, 0.12, 0, 0.08, 0.09);
      for (const s of [-1, 1]) {
        c.box(s * (w / 2 + 0.04), 0, 0, 0.08, h + 0.07, 0.07);
        c.box(s * (w / 2 + 0.04), 0, 0, 0.11, 0.1, 0.62);
        f.beam(s * (w / 2 + 0.04), 0.08, 0.28, s * (w / 2 + 0.04), 0.42, 0.03, 0.05, 0.05);
        f.beam(s * (w / 2 + 0.04), 0.08, -0.28, s * (w / 2 + 0.04), 0.42, -0.03, 0.05, 0.05);
        c.tex(TX.plank);
        let a = s * (w / 2 + 0.1),
          b = 0;
        for (const k of [0.55, -0.35]) {
          const a1 = a + s * 0.34 * Math.cos(k),
            b1 = b + 0.34 * Math.sin(k);
          c.beam(a, h / 2, b, a1, h / 2, b1, 0.03, h - 0.08);
          a = a1;
          b = b1;
        }
        c.tex(TX.wood);
      }
    });
  },
  /* 矮榻：席面，一头搁着枕头 */
  couch(P, x, y, z, yaw) {
    K.at(P, x, y, z, yaw, (c, f) => {
      c.edge(1).tex(TX.plank).col([0.55, 0.4, 0.26]);
      c.box(0, 0.33, 0, 1.95, 0.07, 0.88);
      c.tex(TX.wood).col(WD);
      for (const a of [-1, 1]) for (const b of [-1, 1]) c.box(a * 0.9, 0, b * 0.37, 0.08, 0.34, 0.08);
      c.tex(TX.mat).col([0.72, 0.59, 0.4]);
      c.box(0, 0.4, 0, 1.84, 0.02, 0.8);
      f.tex(TX.cloth).col([0.6, 0.57, 0.5]);
      f.box(-0.74, 0.42, 0, 0.2, 0.11, 0.42);
      f.col([0.52, 0.45, 0.36]).box(0.55, 0.42, 0.02, 0.5, 0.13, 0.6);
    });
  },
  /* 货架：cloth 布匹 / jar 小坛 / box 纸包木匣 */
  shelf(P, x, y, z, yaw, w, h, kind = 'box', seed = 1) {
    K.at(P, x, y, z, yaw, c => {
      const R = new RNG(seed);
      c.edge(1).tex(TX.wood).col(WD);
      for (const s of [-1, 1]) for (const q of [-0.17, 0.17]) c.box(s * (w / 2 - 0.03), 0, q, 0.05, h, 0.05);
      const n = Math.max(2, Math.round(h / 0.52));
      for (let k = 0; k < n; k++) {
        const e = 0.14 + (k * (h - 0.2)) / n;
        c.tex(TX.plank).col([0.56, 0.41, 0.27]).box(0, e, 0, w, 0.035, 0.4);
        const m = Math.floor((w - 0.16) / (kind === 'cloth' ? 0.3 : 0.27));
        for (let i = 0; i < m; i++) {
          if (R.chance(0.12)) continue;
          const a = -w / 2 + 0.08 + ((i + 0.5) * (w - 0.16)) / m,
            b = e + 0.035;
          if (kind === 'cloth') {
            c.tex(TX.cloth).col(
              R.pick([
                [0.78, 0.7, 0.55],
                [0.46, 0.5, 0.52],
                [0.62, 0.38, 0.3],
                [0.55, 0.53, 0.4],
                [0.7, 0.58, 0.4]
              ]),
              R.r(0.88, 1.06)
            );
            for (let j = R.i(2) + 1; j >= 0; j--) c.box(a, b + j * 0.095, 0, 0.25, 0.088, 0.34);
          } else if (kind === 'jar') {
            const q = R.r(0.085, 0.11);
            c.tex(TX.plain).col([0.44, 0.35, 0.26], R.r(0.85, 1.15));
            c.lathe(
              [
                [q * 0.6, b],
                [q, b + q * 1.2],
                [q * 0.95, b + q * 1.9],
                [q * 0.5, b + q * 2.5],
                [q * 0.56, b + q * 2.8]
              ],
              8,
              a,
              0
            );
            c.col([0.74, 0.62, 0.44]).disc(a, b + q * 2.8, 0, q * 0.56, 8, 1);
          } else {
            c.tex(R.chance(0.5) ? TX.plain : TX.wood).col(
              R.pick([
                [0.78, 0.69, 0.52],
                [0.6, 0.44, 0.28],
                [0.55, 0.33, 0.25],
                [0.7, 0.6, 0.44]
              ]),
              R.r(0.88, 1.06)
            );
            c.box(a, b, R.r(-0.03, 0.03), R.r(0.17, 0.23), R.r(0.14, 0.3), R.r(0.2, 0.3));
          }
        }
      }
    });
  },
  /* 货堆：kind = bales 包 / jars 坛 / baskets 筐 / fruit 盘装的吃食 / cloth 布匹 / wood 木料 / hay 草垛；row=1 摆在案上，排成一行居中 */
  goods(P, x, y, z, kind, n = 5, sp = 0.8, seed = 1, row = 0) {
    const c = P.c,
      f = P.f,
      R = new RNG(seed + Math.round(Math.abs(x * 13 + z * 7)));
    c.edge(1);
    f.edge(1);
    if (kind === 'bales')
      for (let i = 0; i < n; i++) {
        const l = i < n * 0.6 ? 0 : i < n * 0.9 ? 1 : 2,
          a = R.r(-sp, sp) * (1 - l * 0.3),
          b = R.r(-sp * 0.55, sp * 0.55) * (1 - l * 0.3);
        K.at(P, x + a, y + l * 0.3, z + b, R.r(-0.35, 0.35) + (i & 1 ? PI / 2 : 0), c => {
          c.tex(TX.cloth).col([0.74, 0.64, 0.47], R.r(0.82, 1.08));
          const m = 8,
            rg = (zz, k) => {
              const o = [];
              for (let j = 0; j < m; j++) {
                const t = (j / m) * TAU,
                  cc = Math.cos(t),
                  s = Math.sin(t);
                o.push([
                  Math.sign(cc) * Math.pow(Math.abs(cc), 0.6) * 0.26 * k,
                  0.17 + Math.sign(s) * Math.pow(Math.abs(s), 0.6) * 0.17 * k,
                  zz
                ]);
              }
              return o;
            };
          c.loft([rg(-0.42, 0.55), rg(-0.36, 0.95), rg(0, 1.03), rg(0.36, 0.95), rg(0.42, 0.55)], true, 3, true);
        });
      }
    else if (kind === 'jars')
      for (let i = 0; i < n; i++) {
        const m = Math.ceil(Math.sqrt(n * 1.6)),
          a = row ? (i - (n - 1) / 2) * 0.38 : (i % m) * 0.44,
          b = row ? R.r(-0.1, 0.1) : Math.floor(i / m) * 0.42,
          s = R.r(0.85, 1.1) * (row ? 0.82 : 1);
        c.tex(TX.plain).col([0.45, 0.355, 0.26], R.r(0.85, 1.25));
        c.push()
          .tr(x + a, y, z + b)
          .sc(s);
        c.lathe(
          [
            [0.1, 0],
            [0.19, 0.14],
            [0.205, 0.32],
            [0.14, 0.48],
            [0.085, 0.54],
            [0.11, 0.58]
          ],
          10
        );
        c.col([0.74, 0.62, 0.44]).lathe(
          [
            [0.12, 0.575],
            [0.09, 0.63],
            [0.004, 0.655]
          ],
          9
        );
        c.pop();
      }
    else if (kind === 'fruit') {
      // 案上两三只大浅盘，吃食盛得冒尖；盘子后头码一小堆包好的点心（分图 9、15 的摊子）
      const m = n > 4 ? 3 : 2,
        dish = (a, b, rx, rz) => {
          const dark = R.chance(0.6),
            fc = R.pick([
              [0.8, 0.68, 0.48],
              [0.62, 0.42, 0.27],
              [0.7, 0.42, 0.29],
              [0.74, 0.6, 0.36]
            ]);
          for (const g of [c, f])
            g.push()
              .tr(x + a, y, z + b)
              .sc(rx / 0.3, 1, rz / 0.3);
          c.tex(dark ? TX.plain : TX.mat).col(dark ? [0.25, 0.205, 0.16] : [0.62, 0.48, 0.31]);
          c.lathe(
            [
              [0.19, 0.002],
              [0.262, 0.016],
              [0.3, 0.072],
              [0.303, 0.084],
              [0.28, 0.08],
              [0.25, 0.05]
            ],
            16
          );
          c.tex(TX.plain)
            .col(fc)
            .lathe(
              [
                [0.262, 0.058],
                [0.2, 0.104],
                [0.11, 0.134],
                [0.003, 0.146]
              ],
              12
            );
          f.tex(TX.plain);
          for (let k = 0; k < 20; k++) {
            const t = k * 2.4 + R.r(-0.3, 0.3),
              q = 0.235 * Math.sqrt((k + 0.4) / 20),
              e = R.r(0.034, 0.05);
            f.col(fc, R.r(0.8, 1.2)).ball(Math.cos(t) * q, 0.148 - 1.2 * q * q, Math.sin(t) * q, e, e * R.r(0.6, 0.85), e, 7, 4);
          }
          c.pop();
          f.pop();
        };
      for (let i = 0; i < m; i++) dish(lerp(-sp, sp, i / (m - 1)), 0.05 + R.r(-0.03, 0.03), m > 2 ? 0.25 : 0.33, 0.235);
      c.tex(TX.cloth);
      for (let i = 0; i < 6; i++) {
        const up = i > 3 ? 1 : 0;
        c.push()
          .tr(x + (up ? (i - 4.5) * 0.15 : (i - 1.5) * 0.145) + (m > 2 ? sp * 0.5 : 0), y + up * 0.09, z - 0.2 + R.r(-0.02, 0.02))
          .ry(R.r(0, 1.5));
        c.col([0.85, 0.77, 0.6], R.r(0.9, 1.06)).lathe(
          [
            [0.088, 0],
            [0.074, 0.05],
            [0.012, 0.115]
          ],
          4
        );
        c.pop();
      }
    } else if (kind === 'baskets')
      for (let i = 0; i < n; i++) {
        const a = R.r(-sp, sp),
          b = R.r(-sp * 0.5, sp * 0.5);
        c.push().tr(x + (n > 2 ? lerp(-sp, sp, i / (n - 1)) : a), y, z + b);
        const col = R.pick([
            [0.7, 0.36, 0.24],
            [0.62, 0.56, 0.34],
            [0.8, 0.66, 0.42],
            [0.52, 0.42, 0.3],
            [0.82, 0.74, 0.58]
          ]),
          r = R.r(0.2, 0.3),
          h = R.r(0.18, 0.28);
        c.slot(255);
        LV = 1;
        Prop._basket(c, false, 0, 0, 0, r, h, col);
        LV = 2;
        if (1) {
          f.push().tr(x + (n > 2 ? lerp(-sp, sp, i / (n - 1)) : a), y, z + b);
          f.tex(TX.plain);
          for (let k = 0; k < 11; k++) {
            const t = R.f() * TAU,
              q = Math.sqrt(R.f()) * r * 0.75;
            f.col(col, R.r(0.85, 1.2));
            f.ball(Math.cos(t) * q, h + 0.055 - q * 0.2, Math.sin(t) * q, 0.045, 0.038, 0.045, 7, 5);
          }
          f.pop();
        }
        c.pop();
      }
    else if (kind === 'cloth')
      for (let i = 0; i < n; i++) {
        c.tex(TX.cloth).col(
          R.pick([
            [0.62, 0.4, 0.3],
            [0.8, 0.72, 0.56],
            [0.5, 0.5, 0.44],
            [0.7, 0.56, 0.36],
            [0.44, 0.42, 0.38]
          ]),
          R.r(0.9, 1.1)
        );
        c.box(x + lerp(-sp, sp, n > 1 ? i / (n - 1) : 0.5), y, z + R.r(-0.05, 0.05), 0.2, R.r(0.1, 0.26), 0.46);
      }
    else if (kind === 'wood')
      for (let i = 0; i < n; i++) {
        const a = R.r(-sp * 0.5, sp * 0.5);
        c.tex(TX.bark).col([0.58, 0.45, 0.3], R.r(0.85, 1.2));
        const l = R.r(1.2, 2.0);
        c.rod(
          [x - l / 2, y + 0.07 + Math.floor(i / 4) * 0.12, z + a],
          [x + l / 2, y + 0.07 + Math.floor(i / 4) * 0.12, z + a + R.r(-0.12, 0.12)],
          0.07,
          0.065,
          7
        );
      }
    else if (kind === 'hay') {
      c.tex(TX.straw).col([0.7, 0.56, 0.34]);
      c.push()
        .tr(x, y - 0.05, z)
        .sc(sp, sp, sp);
      c.lathe(
        [
          [1, 0],
          [1.03, 0.2],
          [0.98, 0.52],
          [0.85, 0.85],
          [0.62, 1.15],
          [0.34, 1.38],
          [0.13, 1.5],
          [0.01, 1.55]
        ],
        20
      );
      c.pop();
    }
  },
  /* 横杆上挂一溜羊腿：铁钩、筋骨、红肉，外侧一片白膘 */
  meats(P, x0, x1, n, y, z, seed = 1) {
    const R = new RNG(seed),
      c = P.c,
      f = P.f;
    // 自上而下：离钩多远、粗细、偏向哪边、颜色
    const S = [
      [0.0, 0.016, 0, [0.8, 0.68, 0.54]],
      [0.07, 0.027, 0.004, [0.82, 0.68, 0.54]],
      [0.17, 0.034, 0.008, [0.78, 0.58, 0.46]],
      [0.28, 0.062, 0.012, [0.68, 0.42, 0.34]],
      [0.4, 0.094, 0.006, [0.62, 0.34, 0.275]],
      [0.5, 0.106, -0.006, [0.6, 0.32, 0.26]],
      [0.6, 0.092, -0.022, [0.63, 0.36, 0.29]],
      [0.67, 0.056, -0.034, [0.72, 0.52, 0.42]],
      [0.7, 0.012, -0.038, [0.8, 0.66, 0.54]]
    ];
    for (let i = 0; i < n; i++) {
      const x = lerp(x0, x1, n > 1 ? i / (n - 1) : 0.5) + R.r(-0.05, 0.05),
        k = R.r(0.88, 1.12),
        m = R.chance(0.5) ? 1 : -1,
        a = R.r(-0.5, 0.5);
      for (const [g, w] of [
        [c, 0],
        [f, 1]
      ]) {
        g.push()
          .tr(x, y - 0.09, z)
          .ry(a)
          .sc(k);
        g.edge(1).tex(TX.plain);
        if (!w) {
          g.loft(
            S.map(([d, r, e]) => {
              const o = [];
              for (let j = 0; j < 9; j++) {
                const t = (j / 9) * TAU;
                o.push([m * e + Math.cos(t) * r, -d, Math.sin(t) * r * 0.72]);
              }
              return o;
            }),
            true,
            3,
            true,
            null,
            q => g.col(S[q][3])
          );
        } else {
          // 膘：贴着外侧的一片，边缘参差
          g.col([0.86, 0.74, 0.6]);
          for (const u of [1, -1])
            g.loft(
              S.slice(2, 8).map(([d, r, e], q) => {
                const h = 0.45 + 0.4 * Math.sin((q + 0.6) * 0.62 + i) ** 2;
                return [-1, -0.4, 0.3, 1].map(v => {
                  const t = (u * PI) / 2 + v * h - m * 0.5 * u;
                  return [m * e + Math.cos(t) * (r + 0.004), -d, Math.sin(t) * (r + 0.004) * 0.72];
                });
              }),
              false,
              0,
              u < 0
            );
          g.col([0.24, 0.2, 0.17]);
          g.tube(
            [
              [0, 0.1, -0.03],
              [0, 0.125, 0],
              [0, 0.1, 0.03],
              [0, 0.02, 0.012],
              [0, -0.02, 0.0]
            ],
            0.006,
            4,
            3
          );
        }
        g.pop();
      }
    }
  },
  sign(P, x, y, z, yaw, text, style = 'board', h = 1.6, o = {}) {
    // 立牌/挂牌
    const r = Signs.get(text, style),
      w = h * r.asp;
    K.at(P, x, y, z, yaw, (c, f) => {
      c.edge(1).tex(TX.wood).col([0.46, 0.33, 0.21]);
      c.box(0, 0, 0, w + 0.1, h + 0.1, 0.06);
      const g = c;
      g.l0 = 63;
      g.us = g.vs = 1;
      g.uo = g.vo = 0;
      g.col([1, 1, 1]);
      const uv = [r.uv[0], r.uv[1], r.uv[2], r.uv[1], r.uv[2], r.uv[3], r.uv[0], r.uv[3]];
      g.quad([-w / 2, 0.05, 0.036], [w / 2, 0.05, 0.036], [w / 2, h + 0.05, 0.036], [-w / 2, h + 0.05, 0.036], false, uv);
      if (o.two !== 0)
        g.quad([w / 2, 0.05, -0.036], [-w / 2, 0.05, -0.036], [-w / 2, h + 0.05, -0.036], [w / 2, h + 0.05, -0.036], false, uv);
      if (o.legs) {
        c.tex(TX.wood).col(WD);
        for (const s of [-1, 1]) c.beam(s * (w / 2 + 0.05), -o.legs, 0, s * (w / 2 + 0.05), h + 0.22, 0, 0.07, 0.07);
      }
    });
    return w;
  },
  /* 灯箱：立方形带脚的方灯牌 */
  lamp(P, x, y, z, yaw, text, h = 1.25) {
    const r = Signs.get(text, 'lamp'),
      w = h * r.asp,
      id = Stat.obj(...P.w(x, z), 0.7, h + 0.5, '灯箱'); // 单独登记：房子揭开时，字牌留着不切
    K.at(P, x, y, z, yaw, c => {
      c.bone(id & 255, id >> 8, 1).edge(1);
      const uv = [r.uv[0], r.uv[1], r.uv[2], r.uv[1], r.uv[2], r.uv[3], r.uv[0], r.uv[3]],
        b = w / 2,
        y0 = 0.42;
      for (let k = 0; k < 4; k++) {
        c.push().ry((k * PI) / 2);
        c.l0 = 63;
        c.us = c.vs = 1;
        c.uo = c.vo = 0;
        c.col([1, 0.97, 0.9]);
        c.quad([-b, y0, b], [b, y0, b], [b, y0 + h, b], [-b, y0 + h, b], false, uv);
        c.tex(TX.wood).col(WR, 0.8);
        c.beam(b, 0, b, b, y0 + h + 0.1, b, 0.055, 0.055);
        c.beam(-b, y0, b, b, y0, b, 0.05, 0.05);
        c.beam(-b, y0 + h, b, b, y0 + h, b, 0.05, 0.05);
        c.pop();
      }
      c.tex(TX.plank).col([0.5, 0.36, 0.24]);
      c.box(0, y0 + h + 0.05, 0, w + 0.22, 0.05, w + 0.22);
      c.bone(P.id & 255, P.id >> 8, 1);
    });
  },
  /* 酒旗：斜挑或直立的杆，招子迎风 */
  flag(P, x, y, z, yaw, text, o = {}) {
    const r = Signs.get(text || '', o.style || 'flag', o.wpx || 0, o.hpx || 0),
      h = o.h || 1.7,
      w = o.w || h * r.asp,
      H = o.H || 5.2,
      L = o.L || 0.9;
    K.at(P, x, y, z, yaw, c => {
      c.edge(1).tex(TX.wood).col([0.55, 0.41, 0.26]);
      if (o.pole !== 0) c.rod([0, 0, 0], [0, H, 0], 0.055, 0.035, 7);
      c.rod([-0.1, H - 0.25, 0], [L + w * 0.5 + 0.05, H - 0.1, 0], 0.026, 0.02, 5);
      const a = c.nv;
      c.l0 = 63;
      c.us = c.vs = 1;
      c.uo = c.vo = 0;
      c.col([1, 1, 1]);
      const x0 = L - w * 0.5 + 0.1,
        y1 = H - 0.22;
      for (const s of [1, -1]) {
        const nu = 3,
          nv = 7,
          id = [];
        for (let i = 0; i <= nv; i++)
          for (let j = 0; j <= nu; j++) {
            const u = j / nu,
              v = i / nv;
            id.push(
              c.v(
                x0 + u * w,
                y1 - v * h - (i === nv && (j === 1 || j === 2) ? -0.1 * h * 0.4 : 0),
                0,
                0,
                0,
                s,
                lerp(r.uv[0], r.uv[2], s > 0 ? u : 1 - u),
                lerp(r.uv[3], r.uv[1], v)
              )
            );
          }
        for (let i = 0; i < nv; i++)
          for (let j = 0; j < nu; j++) {
            const A = id[i * 4 + j],
              B = id[i * 4 + j + 1],
              C = id[(i + 1) * 4 + j + 1],
              D = id[(i + 1) * 4 + j];
            s > 0 ? (c.t(A, D, C), c.t(A, C, B)) : (c.t(A, C, D), c.t(A, B, C));
          }
      }
      for (let i = a; i < c.nv; i++) c.L[i * 4 + 3] = 255 - Math.round(63 * clamp((P.y + y + y1 - c.P[i * 3 + 1]) / h, 0, 1));
    });
  },
  /* 大伞：方脚架 + 布/油纸伞面 */
  umbrella(P, x, z, r = 1.45, h = 2.35, o = {}) {
    K.at(P, x, o.y || 0, z, o.yaw || 0, (c, f) => {
      c.edge(1).tex(TX.wood).col([0.52, 0.38, 0.24]);
      const g0 = o.y === undefined ? K.rise(c, 0, 0) : 0;
      c.rod([0, g0, 0], [0, h + 0.42, 0], 0.045, 0.035, 7);
      if (o.feet !== 0) {
        // 十字座斜着放，让开摊主的脚
        c.push().ry(PI / 4 - (o.yaw || 0));
        c.beam(-0.45, g0 + 0.05, 0, 0.45, g0 + 0.05, 0, 0.1, 0.08);
        c.beam(0, g0 + 0.05, -0.45, 0, g0 + 0.05, 0.45, 0.1, 0.08);
        c.pop();
      }
      const n = o.sq ? 4 : 14,
        C = o.col || [0.76, 0.64, 0.45],
        A = [
          [r, h - 0.1],
          [r * 0.97, h + 0.02],
          [r * 0.62, h + 0.23],
          [r * 0.25, h + 0.39],
          [0.02, h + 0.46]
        ];
      c.push().ry(o.sq ? PI / 4 : 0);
      const k = o.sq ? 1.3 : 1;
      c.tex(TX.cloth).col(C);
      c.lathe(
        A.map(q => [q[0] * k, q[1]]),
        n
      );
      c.col(C, 0.6);
      c.lathe(
        A.slice()
          .reverse()
          .map(q => [q[0] * k * 0.985, q[1] - 0.015]),
        n
      );
      f.tex(TX.wood).col([0.45, 0.33, 0.21]);
      const m = o.sq ? 8 : 14;
      for (let i = 0; i < m; i++) {
        const t = (i / m) * TAU;
        f.rod(
          [Math.cos(t) * 0.05, h + 0.4, Math.sin(t) * 0.05],
          [Math.cos(t) * r * 0.95 * (o.sq && i % 2 ? 0.92 : k), h - 0.02, Math.sin(t) * r * 0.95 * (o.sq && i % 2 ? 0.92 : k)],
          0.012,
          0.009,
          4,
          0
        );
        f.rod([0, h - 0.25, 0], [Math.cos(t) * r * 0.5, h + 0.23, Math.sin(t) * r * 0.5], 0.009, 0.008, 3, 0);
      }
      c.pop();
      f.tex(TX.cloth).col(C, 0.88);
    });
    const [wx, wz] = P.w(x, z);
    if (o.ob !== 0) Obst.circle(wx, wz, 0.16, '伞柱');
  },
  /* 席棚：竹木柱 + 席顶 */
  shed(P, x, z, w, d, h = 2.35, o = {}) {
    K.at(P, x, o.y || 0, z, o.yaw || 0, (c, f) => {
      const hw = w / 2,
        hd = d / 2,
        sl = o.slope === undefined ? 0.35 : o.slope;
      c.edge(1).tex(TX.wood).col([0.55, 0.41, 0.26]);
      const nx = Math.max(1, Math.round(w / 2.4)),
        pr = o.tile ? 0.065 : 0.045;
      for (let i = 0; i <= nx; i++)
        for (const s of [1, -1]) {
          const a = -hw + 0.12 + ((w - 0.24) * i) / nx,
            b = s * (hd - 0.15);
          c.rod([a, (o.y ? 0 : K.rise(c, a, b)) - 0.1, b], [a, h + (s < 0 && !o.tile ? sl : 0), b], pr, pr * 0.85, 6);
        }
      if (o.tile) {
        // 瓦顶的食棚（分图 7）
        c.tex(TX.wood).col(WD);
        for (const s of [1, -1]) c.beam(-hw - 0.1, h - 0.04, s * (hd - 0.15), hw + 0.1, h - 0.04, s * (hd - 0.15), 0.12, 0.14);
        for (const s of [1, -1]) {
          c.beam(s * (hw - 0.12), h - 0.04, -hd, s * (hw - 0.12), h - 0.04, hd, 0.11, 0.13);
          f.tex(TX.wood).col(WD);
          f.beam(s * (hw - 0.12), h, 0, s * (hw - 0.12), h + d * 0.27, 0, 0.09, 0.09, 48);
          for (const g of [1, -1])
            f.beam(s * (hw - 0.12), h - 0.55, g * (hd - 0.15), s * (hw - 0.6), h - 0.08, g * (hd - 0.15), 0.06, 0.06, 48);
        }
        K.roof(P, { x: o.rx || 0, w: o.rw || w + 0.8, d: d + 0.8, y: h - 0.06, rise: d * 0.36, up: 0.08, horn: 0.14, rh: 0.2 });
      } else if (o.gable) {
        const y0 = h,
          C = o.col || MATC;
        c.tex(o.th ? TX.thatch : TX.mat);
        for (const s of [1, -1]) {
          const q = [
            [-hw - 0.15, y0 - 0.08, s * (hd + 0.25)],
            [hw + 0.15, y0 - 0.08, s * (hd + 0.25)],
            [hw + 0.15, y0 + d * 0.28, 0],
            [-hw - 0.15, y0 + d * 0.28, 0]
          ];
          c.col(C);
          s > 0 ? c.quad(...q) : c.quad(q[1], q[0], q[3], q[2]);
          c.col(C, 0.55);
          const u = q.map(p => [p[0], p[1] - 0.04, p[2]]);
          s > 0 ? c.quad(u[1], u[0], u[3], u[2]) : c.quad(...u);
        }
        c.tex(TX.wood).col(WL);
        c.rod([-hw - 0.2, y0 + d * 0.28 + 0.02, 0], [hw + 0.2, y0 + d * 0.28 + 0.02, 0], 0.04, 0.035, 6);
        f.tex(TX.wood).col(WL);
        for (let i = 0; i <= nx * 3; i++)
          for (const s of [1, -1])
            f.rod(
              [-hw - 0.1 + ((w + 0.2) * i) / (nx * 3), y0 + d * 0.28 - 0.07, 0],
              [-hw - 0.1 + ((w + 0.2) * i) / (nx * 3), y0 - 0.15, s * (hd + 0.24)],
              0.022,
              0.02,
              4,
              0
            );
      } else {
        const A = [
            [-hw - 0.15, h - 0.02, hd + 0.15],
            [hw + 0.15, h - 0.02, hd + 0.15],
            [hw + 0.15, h + sl + 0.02, -hd - 0.15],
            [-hw - 0.15, h + sl + 0.02, -hd - 0.15]
          ],
          C = o.col || MATC,
          lay = o.white ? TX.cloth : TX.mat;
        c.tex(lay).col(C);
        c.surf(
          6,
          3,
          (u, v) => {
            const p = [lerp(A[0][0], A[1][0], u), lerp(A[0][1], A[3][1], v), lerp(A[0][2], A[3][2], v)];
            p[1] += 0.05 + 0.035 * Math.sin(u * 9 + v * 4) - 0.05 * Math.sin(v * PI);
            return p;
          },
          true,
          [w, d]
        );
        c.tex(TX.wood).col([0.55, 0.41, 0.26]);
        c.rod([-hw - 0.2, h - 0.03, hd - 0.15], [hw + 0.2, h - 0.03, hd - 0.15], 0.035, 0.03, 6);
        c.rod([-hw - 0.2, h + sl - 0.03, -hd + 0.15], [hw + 0.2, h + sl - 0.03, -hd + 0.15], 0.035, 0.03, 6);
        f.tex(TX.wood).col([0.6, 0.46, 0.29]);
        for (let i = 0; i <= nx * 2; i++)
          f.rod([-hw + (w * i) / (nx * 2), h - 0.09, hd + 0.1], [-hw + (w * i) / (nx * 2), h + sl - 0.09, -hd - 0.1], 0.024, 0.022, 5, 0);
      }
    });
    if (o.ob !== 0) {
      const c = Math.cos(o.yaw || 0),
        s = Math.sin(o.yaw || 0),
        nx = Math.max(1, Math.round(w / 2.4));
      for (let i = 0; i <= nx; i++)
        for (const q of [1, -1]) {
          const lx = -w / 2 + 0.12 + ((w - 0.24) * i) / nx,
            lz = q * (d / 2 - 0.15),
            [a, b] = P.w(x + lx * c + lz * s, z - lx * s + lz * c);
          Obst.circle(a, b, 0.1, '棚柱');
        }
    }
  },
  /* 篱笆：竖桩 + 编条；thorn=true 为棘篱 */
  fence(P0, pts, h = 1.15, o = {}) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i],
        b = pts[i + 1],
        L = hypot(b[0] - a[0], b[1] - a[1]),
        P = new Pen((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), L / 2, h, '篱', 0),
        n = Math.max(1, Math.round(L / 1.4)),
        c = P.c,
        f = P.f,
        R = new RNG(Math.round(Math.abs(a[0] * 11 + a[1] * 5)) + 2);
      c.reset();
      f.reset();
      const gy = t => groundY(lerp(a[0], b[0], t), lerp(a[1], b[1], t)),
        at = (t, y) => [lerp(a[0], b[0], t), gy(t) + y, lerp(a[1], b[1], t)];
      c.edge(o.thorn ? 0.5 : 1)
        .tex(o.thorn ? TX.reed : o.plank ? TX.plank : TX.basket)
        .col(o.col || [0.6, 0.47, 0.31]);
      const rows = [[], []];
      for (let j = 0; j <= n; j++) {
        rows[0].push(at(j / n, 0.02));
        rows[1].push(at(j / n, h * 0.82 + (o.thorn ? R.r(-0.12, 0.12) : 0)));
      }
      c.loft(rows, false, 0, false);
      c.loft(rows, false, 0, true);
      c.tex(TX.wood).col([0.52, 0.39, 0.25]).edge(1);
      for (let j = 0; j <= n; j++) c.rod(at(j / n, -0.1), at(j / n, h + R.r(-0.05, 0.1)), 0.035, 0.028, 5);
      if (o.thorn) {
        f.tex(TX.bark).col([0.48, 0.36, 0.23]);
        for (let j = 0; j < L * 9; j++) {
          const t = R.f(),
            p = at(t, R.r(0.1, h * 0.8));
          f.rod(p, [p[0] + R.r(-0.25, 0.25), p[1] + R.r(0.1, 0.42), p[2] + R.r(-0.22, 0.22)], 0.01, 0.004, 3, 0);
        }
      } else {
        f.tex(TX.wood).col([0.6, 0.46, 0.3]);
        for (const y of [0.25, 0.72]) {
          const p = at(0, h * y),
            q = at(1, h * y);
          f.rod([p[0], p[1], p[2]], [q[0], q[1], q[2]], 0.022, 0.022, 4, 0);
        }
      }
      if (o.ob !== 0) Obst.seg(a[0], a[1], b[0], b[1], 0.16, '篱');
    }
  },
  /* 齐腰高的大坛，口上盖着草盖 */
  vat(P, x, z, o = {}) {
    K.at(P, x, K.rise(P.c, x, z), z, 0, (c, f) => {
      c.edge(1).tex(TX.plain).col([0.47, 0.35, 0.25]);
      c.lathe(
        [
          [0.24, 0],
          [0.36, 0.14],
          [0.46, 0.42],
          [0.45, 0.66],
          [0.33, 0.86],
          [0.27, 0.92],
          [0.31, 0.97]
        ],
        18
      );
      c.tex(TX.straw).col([0.62, 0.5, 0.31]);
      c.lathe(
        [
          [0.36, 0.95],
          [0.33, 1.01],
          [0.14, 1.09],
          [0.05, 1.18],
          [0, 1.19]
        ],
        14
      );
      f.edge(1).tex(TX.plain).col(ROPEC);
      f.lathe(
        [
          [0.375, 0.815],
          [0.39, 0.83],
          [0.36, 0.85]
        ],
        18
      );
    });
    if (o.ob !== 0) Obst.circle(...P.w(x, z), 0.46, '坛');
  },
  /* 三脚架上搁一只圆笸箩，晾着一层东西 */
  sieve(P, x, z, o = {}) {
    K.at(P, x, K.rise(P.c, x, z), z, 0, (c, f) => {
      c.edge(1).tex(TX.wood).col([0.52, 0.39, 0.25]);
      for (let i = 0; i < 3; i++) {
        const t = (i / 3) * TAU + 0.5;
        c.rod([Math.cos(t) * 0.42, -0.05, Math.sin(t) * 0.42], [Math.cos(t + PI) * 0.12, 0.8, Math.sin(t + PI) * 0.12], 0.026, 0.022, 6);
      }
      c.tex(TX.basket).col([0.68, 0.54, 0.34]);
      c.lathe(
        [
          [0, 0.79],
          [0.52, 0.8],
          [0.62, 0.84],
          [0.64, 0.9],
          [0.6, 0.905],
          [0.58, 0.86],
          [0, 0.845]
        ],
        22
      );
      f.edge(0.6).tex(TX.earth).col([0.66, 0.53, 0.32]);
      const R = new RNG(9);
      for (let i = 0; i < 46; i++) {
        const t = R.f() * TAU,
          q = Math.sqrt(R.f()) * 0.5;
        f.ball(Math.cos(t) * q, 0.86, Math.sin(t) * q, 0.05, 0.03, 0.05, 6, 4);
      }
    });
    if (o.ob !== 0) Obst.circle(...P.w(x, z), 0.6, '笸箩');
  },
  /* 柴篱：一根根枝条密密地插着，梢头参差，两道横杆夹住（分图 4 茶棚四面） */
  wattle(P, x0, x1, z, h = 1.9, seed = 1, o = {}) {
    const c = P.c,
      f = P.f,
      R = new RNG(seed * 77 + 5),
      L = Math.abs(x1 - x0),
      s = x1 > x0 ? 1 : -1,
      n = Math.max(2, Math.round(L / 0.16)),
      top = i => h * (0.84 + 0.05 * noise2(i * 0.9 + seed, 4)); // 梢头的参差由一根根枝条自己长出来
    c.edge(0.6).tex(TX.reed).col([0.43, 0.33, 0.21]);
    const a = [],
      b = [];
    for (let i = 0; i <= n; i++) {
      const x = lerp(x0, x1, i / n);
      a.push([x, -0.12, z]);
      b.push([x, top(i), z + 0.03 * Math.sin(i * 2.1)]);
    }
    c.loft([a, b], false, 0, false);
    c.loft([a, b], false, 0, true);
    c.edge(1).tex(TX.wood).col([0.47, 0.35, 0.22]);
    const np = Math.max(1, Math.round(L / 1.5));
    for (let i = 0; i <= np; i++) {
      const x = lerp(x0 + s * 0.04, x1 - s * 0.04, i / np);
      c.rod([x, -0.2, z], [x + R.r(-0.03, 0.03), h * R.r(1, 1.08), z], 0.045, 0.036, 6);
    }
    f.edge(0.7);
    const m = Math.round(L / 0.068);
    for (let i = 0; i <= m; i++)
      for (const q of [1, -1]) {
        const x = lerp(x0, x1, clamp((i + R.r(-0.4, 0.4)) / m, 0, 1)),
          y = h * R.r(0.8, 1.12),
          e = x + R.r(-0.09, 0.09),
          zz = z + q * R.r(0.025, 0.055);
        f.tex(TX.bark).col([0.5, 0.38, 0.245], R.r(0.62, 1.18));
        f.rod([x, -0.06, zz], [e, y, zz + q * R.r(-0.02, 0.05)], R.r(0.011, 0.019), 0.007, 4, 0);
        if (R.chance(0.45)) {
          const t = R.r(0.55, 0.92),
            b0 = [lerp(x, e, t), y * t, zz];
          f.rod(b0, [b0[0] + R.r(-0.17, 0.17), b0[1] + R.r(0.14, 0.34), zz + q * R.r(0, 0.09)], 0.008, 0.003, 3, 0);
        }
      }
    f.tex(TX.wood).col([0.56, 0.43, 0.28]);
    for (const y of [0.2, 0.62])
      for (const q of [1, -1])
        for (const d of [0, 0.075])
          f.tube(
            [0, 1, 2, 3, 4].map(i => [lerp(x0 - s * 0.06, x1 + s * 0.06, i / 4), h * y + d + R.r(-0.025, 0.025), z + q * 0.075]),
            0.02,
            5,
            0
          );
    f.tex(TX.plain).col(ROPEC);
    for (const y of [0.2, 0.62])
      for (let i = 0; i <= np; i++) {
        const x = lerp(x0 + s * 0.04, x1 - s * 0.04, i / np);
        f.rod([x - 0.05, h * y - 0.05, z + 0.1], [x + 0.05, h * y + 0.13, z + 0.1], 0.009, 0.009, 4);
        f.rod([x + 0.05, h * y - 0.05, z + 0.1], [x - 0.05, h * y + 0.13, z + 0.1], 0.009, 0.009, 4);
      }
    if (o.ob !== 0) Obst.seg(...P.w(x0, z), ...P.w(x1, z), 0.14, '柴篱');
  },
  /* 矮板栏：短桩夹着几道横板（分图 12 官署门前沟边） */
  boards(pts, h = 0.62, o = {}) {
    const R = new RNG(o.seed || 7);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i],
        b = pts[i + 1],
        L = hypot(b[0] - a[0], b[1] - a[1]),
        P = new Pen((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), L / 2, h, '板栏', 0),
        n = Math.max(1, Math.round(L / 1.7)),
        c = P.c,
        y = t => groundY(lerp(a[0], b[0], t), lerp(a[1], b[1], t));
      c.edge(1);
      for (let j = 0; j <= n; j++) {
        const x = lerp(-L / 2, L / 2, j / n);
        c.tex(TX.wood).col([0.5, 0.375, 0.25]);
        c.box(x, y(j / n) - 0.25, 0, 0.13, h + 0.33 + R.r(0, 0.08), 0.11, 1);
      }
      for (let j = 0; j < n; j++)
        for (let k = 0; k < 3; k++) {
          const x0 = lerp(-L / 2, L / 2, j / n) - 0.05,
            x1 = lerp(-L / 2, L / 2, (j + 1) / n) + 0.05,
            q = 0.1 + (k * (h - 0.12)) / 3,
            v = (h - 0.12) / 3 - 0.025;
          c.tex(TX.plank).col([0.6, 0.47, 0.31], R.r(0.85, 1.1));
          c.beam(x0, y(j / n) + q + v / 2 + R.r(-0.02, 0.02), 0.07, x1, y((j + 1) / n) + q + v / 2 + R.r(-0.02, 0.02), 0.07, 0.035, v);
        }
    }
  },
  /* 一堆棘枝：沿 a→b 拱起来，横七竖八 */
  bramble(P, a, b, h, n, seed = 3) {
    const f = P.f,
      R = new RNG(seed);
    f.edge(0.6).tex(TX.bark);
    for (let i = 0; i < n; i++) {
      const t = R.f(),
        k = Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)),
        x = lerp(a[0], b[0], t),
        y = lerp(a[1], b[1], t) + h * k * R.f(),
        z = lerp(a[2], b[2], t) + R.r(-0.3, 0.3) * k,
        e = R.f() * TAU,
        l = R.r(0.18, 0.42);
      f.col([0.36, 0.27, 0.17], R.r(0.75, 1.2));
      const q = [x + Math.cos(e) * l, y + R.r(-0.08, 0.26), z + Math.sin(e) * l * 0.6];
      f.rod([x - (q[0] - x) * 0.6, y - 0.04, z - (q[2] - z) * 0.6], q, 0.011, 0.005, 3, 0);
    }
  },
  /* 矮墙、土墙；thorn 为墙头插满棘枝的土墙 */
  wall(pts, h = 1.8, th = 0.45, o = {}) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i],
        b = pts[i + 1],
        L = hypot(b[0] - a[0], b[1] - a[1]),
        yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]),
        mx = (a[0] + b[0]) / 2,
        mz = (a[1] + b[1]) / 2,
        y = Math.min(groundY(a[0], a[1]), groundY(b[0], b[1])),
        P = new Pen(mx, y, mz, yaw, L / 2, h, o.name || '墙'),
        // 转角处两段各伸出半个墙厚，把角补方；错开两厘米，免得两张面叠在一处
        e0 = i ? th / 2 - 0.02 : 0,
        e1 = i < pts.length - 2 ? th / 2 - 0.02 : 0;
      P.c.tex(o.brick ? TX.brick : TX.plain).col(o.col || PLA, 0.94);
      P.c.box((e1 - e0) / 2, -0.3, 0, L + e0 + e1, h + 0.3, th, 1);
      if (o.thorn) {
        // 棘枝斜插在墙头，一排朝外耷拉下来，一排往上支棱
        const R = new RNG(Math.round(Math.abs(mx * 7 + mz * 3)) + 5),
          f = P.f,
          c = P.c;
        c.edge(0.4).tex(TX.reed).col([0.46, 0.35, 0.22]);
        c.box((e1 - e0) / 2, h - 0.02, 0, L + e0 + e1, 0.12, th * 0.7, 1);
        f.edge(0.7).tex(TX.bark);
        for (let j = 0, n = Math.round((L + e0 + e1) * 44); j < n; j++) {
          const x = R.r(-L / 2 - e0, L / 2 + e1),
            s = R.f() < 0.5 ? 1 : -1,
            z = (s * th) / 2;
          f.col([0.42, 0.31, 0.195], R.r(0.75, 1.25));
          if (R.f() < 0.55)
            f.rod([x, h - 0.02, z * R.r(0, 0.8)], [x + R.r(-0.17, 0.17), h + R.r(0.18, 0.4), z * R.r(0.2, 1.4)], 0.012, 0.004, 3, 0);
          else
            f.rod(
              [x, h + R.r(0.04, 0.12), z * 0.8],
              [x + R.r(-0.13, 0.13), h - R.r(0.12, 0.34), z + s * R.r(0.05, 0.13)],
              0.012,
              0.005,
              3,
              0
            );
        }
      } else if (o.cap !== 0)
        K.roof(P, { x: (e1 - e0) / 2, w: L + 0.1 + e0 + e1, d: th + 0.7, y: h - 0.04, rise: 0.3, up: 0, horn: 0, rh: 0.13 });
      Obst.box(mx, mz, L / 2, th / 2 + 0.1, yaw, o.name || '墙');
    }
  }
};
