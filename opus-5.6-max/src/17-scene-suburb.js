/* ============================================================
 * 17-scene-suburb  桥南到城门（分图 9~13）：十千脚店、茶肆、算命棚、官署、寺门、护城河
 * ============================================================ */
Object.assign(K, {
  /* 杈子：店门前拦人的朱漆木栅 */
  pickets(P, x0, z0, x1, z1, h = 1.0, ob = 1) {
    const L = hypot(x1 - x0, z1 - z0),
      yaw = Math.atan2(-(z1 - z0), x1 - x0);
    K.at(P, (x0 + x1) / 2, 0, (z0 + z1) / 2, yaw, (c, f) => {
      c.edge(1).tex(TX.wood).col([0.58, 0.33, 0.23]);
      for (const y of [0.22, h * 0.78]) c.beam(-L / 2, y, 0, L / 2, y, 0, 0.055, 0.06);
      const n = Math.max(1, Math.round(L / 1.2));
      for (let i = 0; i <= n; i++) c.beam(-L / 2 + (L * i) / n, -0.1, 0, -L / 2 + (L * i) / n, h + 0.06, 0, 0.07, 0.07);
      f.tex(TX.wood).col([0.62, 0.36, 0.25]);
      const m = Math.round(L / 0.13);
      for (let i = 0; i <= m; i++) f.beam(-L / 2 + (L * i) / m, 0.04, 0.02, -L / 2 + (L * i) / m, h, 0.02, 0.032, 0.032, 32);
    });
    if (ob) {
      const a = P.w(x0, z0),
        b = P.w(x1, z1);
      Obst.seg(a[0], a[1], b[0], b[1], 0.1, '杈子');
    }
  },
  /* 檐口的彩帛：沿折线 pts（局部 [x,z]）挂一圈，up(t) 给两端起翘 */
  valance(P, pts, y, o = {}) {
    const c = P.c,
      h = o.h || 0.85,
      k = o.per || 5,
      L = [];
    let acc = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i],
        b = pts[i + 1],
        l = hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(l * k));
      for (let j = 0; j < n; j++) {
        const t = j / n;
        L.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, acc + l * t]);
      }
      acc += l;
    }
    const e = pts[pts.length - 1];
    L.push([e[0], e[1], acc]);
    const up = o.up || (() => 0),
      nrm = i => {
        const a = L[Math.max(0, i - 1)],
          b = L[Math.min(L.length - 1, i + 1)];
        let x = b[1] - a[1],
          z = -(b[0] - a[0]);
        const q = hypot(x, z) || 1;
        return [-x / q, -z / q];
      }; // 指向外侧
    const row = (dy, off, plt = 0) =>
      L.map((p, i) => {
        const n = nrm(i),
          d = off + plt * (i & 1 ? 1 : -1),
          t = (p[2] / acc) * 2 - 1;
        return [p[0] + n[0] * d, y + dy + up(t), p[1] + n[1] * d];
      });
    c.edge(0.8);
    // 纹理按沿边的长度铺，褶子才竖直
    const band = (a, b, lay, col) => {
      const d = hypot(a[0][0] - b[0][0], a[0][1] - b[0][1], a[0][2] - b[0][2]),
        uv = (i, j) => [L[Math.min(j, L.length - 1)][2], i * d];
      c.tex(lay).col(col);
      c.loft([a, b], false, 0, false, uv);
      c.col(col, 0.72).loft([a, b], false, 0, true, uv);
    };
    if (o.top !== 0) band(row(0.5, -0.3), row(0.2, 0.06), TX.plank, o.topc || [0.55, 0.55, 0.45]);
    else band(row(0.215, -0.2), row(0.2, 0.075), TX.plain, [0.62, 0.36, 0.25]); // 盖住檐边与红带之间的缝
    band(row(0.2, 0.07), row(-0.02, 0.1), TX.plain, o.red || [0.72, 0.385, 0.26]);
    const a0 = c.nv;
    band(row(-0.02, 0.08, 0.02), row(-h, 0.08, 0.035), TX.cloth, o.col || [0.76, 0.645, 0.44]);
    for (let q = a0; q < c.nv; q++) c.L[q * 4 + 3] = 255 - Math.round(6 * clamp((P.y + y - c.P[q * 3 + 1]) / h, 0, 1));
  },
  /* 花柱：杆上一串由大到小的彩球与枝叶，彩楼上的“花胜” */
  flowerPole(P, x, y, z, h, s = 1, seed = 1) {
    const c = P.c,
      f = P.f,
      R = new RNG(seed * 31 + 7),
      pal = [
        [0.7, 0.34, 0.26],
        [0.8, 0.52, 0.42],
        [0.84, 0.74, 0.56],
        [0.66, 0.3, 0.24],
        [0.56, 0.56, 0.4]
      ];
    c.edge(1).tex(TX.wood).col([0.58, 0.42, 0.27]);
    c.rod([x, y, z], [x, y + h, z], 0.035, 0.018, 5);
    const n = Math.round(h / (0.34 * s));
    for (let i = 0; i < n; i++) {
      const t = i / n,
        r = 0.2 * s * (1 - t * 0.62),
        yy = y + h * (0.12 + 0.86 * t);
      (i % 2 ? f : c).tex(TX.plain).col(R.pick(pal), R.r(0.85, 1.1));
      (i % 2 ? f : c).ball(x, yy, z, r * 0.72, r * 0.55, r * 0.72, 7, 5);
      f.tex(TX.plain);
      const m = 7;
      for (let k = 0; k < m; k++) {
        const a = (k / m) * TAU + i,
          q = r * 1.05;
        f.col(R.pick(pal), R.r(0.8, 1.15));
        f.ball(x + Math.cos(a) * q, yy + R.r(-0.05, 0.05), z + Math.sin(a) * q, r * 0.36, r * 0.3, r * 0.36, 5, 4);
      }
    }
    c.tex(TX.plain)
      .col([0.74, 0.4, 0.28])
      .ball(x, y + h + 0.06, z, 0.06 * s, 0.1 * s, 0.06 * s, 6, 5);
  },
  /* 栀子灯：竖长的瓜棱红纱灯 */
  gourdLamp(P, x, y, z) {
    const c = P.c;
    c.edge(1).tex(TX.cloth).col([0.72, 0.42, 0.3]);
    c.lathe(
      [
        [0.05, 0],
        [0.17, 0.12],
        [0.2, 0.4],
        [0.13, 0.66],
        [0.11, 0.78],
        [0.16, 0.98],
        [0.09, 1.14],
        [0.03, 1.18]
      ],
      10,
      x,
      z
    );
  },
  roundLamp(P, x, y, z, r = 0.2) {
    const c = P.c,
      f = P.f;
    c.edge(1).tex(TX.cloth).col([0.84, 0.7, 0.5]);
    c.push()
      .tr(x, y, z)
      .rx(PI / 2);
    c.lathe(
      [
        [r, -0.05],
        [r * 1.04, 0],
        [r, 0.05]
      ],
      14
    );
    c.disc(0, 0.05, 0, r, 14, 1);
    c.disc(0, -0.05, 0, r, 14, -1);
    c.pop();
    f.tex(TX.wood).col([0.62, 0.34, 0.24]);
    f.beam(x - r, y, z + 0.06, x + r, y, z + 0.06, 0.03, 0.03);
    f.beam(x, y - r, z + 0.06, x, y + r, z + 0.06, 0.03, 0.03);
    f.rod([x, y + r, z], [x, y + r + 0.35, z], 0.008, 0.008, 3, 0);
  }
});

/* ---------------- 十千脚店 ---------------- */
function buildJiaodian() {
  // 主楼：二层平座，临窗有人对饮
  {
    const P = storey2(-49.9, 19.8, 0, {
        room: 'inn',
        w: 13.0,
        d: 6.8,
        h1: 3.1,
        h2: 2.8,
        front: 'wlwlwl',
        front2: 'lolloo',
        back2: 'llllll',
        left2: 'lo',
        right2: 'oo',
        roof: { hip: 0, rise: 3.1, over: 1.15, gob: 0.8, up: 0.16, gab: 1 },
        name: '脚店主楼'
      }),
      t = P.t2,
      ly = t.yb + 0.012;
    for (const [x, z, n] of [
      [-3.45, 1.1, 3],
      [3.4, 1.2, 4],
      [5.5, 0.9, 3],
      [0.6, -1.0, 2]
    ])
      dine(P, x, z, 0, n, { ly, ob: 0, roles: ['scholar', 'merchant', 'man'], acts: ['drink', 'chat', 'drink'] });
    manIn(P, 1.2, 1.3, 1.2, 'worker', 'serve', { ly });
    // 檐下两层席檐，右山花下再挑出一溜（分图 10）
    K.at(P, 0, 0, 3.15, 0, () => {
      K.eaveMat(P, -6.6, 6.6, t.y2 + 0.02, 0.12, 0.34, 0.5);
      K.eaveMat(P, -6.5, 6.5, t.y2 - 0.26, 0.08, 0.32, 0.34);
    });
    for (const s of [1, -1]) K.at(P, s * 6.2, 0, 0, (s * PI) / 2, () => K.eaveMat(P, -3.2, 3.2, t.y2 + 0.06, 0.1, 0.62, 0.95));
    label('十千脚店', -46.9, 20.4, 11.4, 3);
    smokeAt(-52, 4.8, 15.6, 0.9);
  }
  // 沿街厢房
  {
    const P = house(-38.5, 20.6, 1.1, {
      w: 9.6,
      d: 5.4,
      h: 2.9,
      base: 0.35,
      front: 'wlowl',
      back: 'wwwww',
      left: 'w',
      right: 'w',
      roof: { rise: 2.35, over: 0.85 },
      name: '脚店厢房'
    });
    dine(P, 0, 0.2, 0, 3, { ly: 0.36, ob: 0 });
  }
  // 彩楼欢门
  const x = -31.9,
    z = 20.4,
    yaw = 1.1,
    P = new Pen(x, groundY(x, z), z, yaw, 4.4, 13, '脚店彩楼'),
    c = P.c,
    f = P.f,
    W = 5.6,
    D = 3.0,
    H = 3.35;
  c.edge(1);
  f.edge(1);
  c.tex(TX.brick).col([0.68, 0.6, 0.48]);
  c.box(0, -0.25, 0, W + 0.8, 0.42, D + 0.8, 1);
  c.tex(TX.wood).col([0.56, 0.35, 0.24]);
  for (const a of [-W / 2, -1.25, 1.25, W / 2])
    for (const s of [1, -1]) {
      c.rod([a, 0.15, (s * D) / 2], [a, H, (s * D) / 2], 0.13, 0.12, 9);
      f.tex(TX.stone).col([0.68, 0.6, 0.48]);
      f.lathe(
        [
          [0.24, 0.16],
          [0.22, 0.26],
          [0.15, 0.3]
        ],
        10,
        a,
        (s * D) / 2
      );
    }
  c.tex(TX.wood).col(WR);
  for (const s of [1, -1]) {
    c.beam(-W / 2 - 0.2, H - 0.1, (s * D) / 2, W / 2 + 0.2, H - 0.1, (s * D) / 2, 0.16, 0.26);
    c.beam((s * W) / 2, H - 0.1, -D / 2 - 0.2, (s * W) / 2, H - 0.1, D / 2 + 0.2, 0.16, 0.26);
  }
  K.skirt(P, 0, 0, W, D, 1.05, H + 0.86, 0.62, { up: 0.55, strip: [0.66, 0.5, 0.34] });
  {
    const a = W / 2 + 1.12,
      b = D / 2 + 1.12,
      r = [
        [-a, -b],
        [-a, b],
        [a, b],
        [a, -b]
      ];
    K.valance(P, r, H + 0.1, {
      h: 0.78,
      top: 0,
      up: t => {
        let m = 0;
        const L = b * 2,
          T = L * 2 + a * 2,
          s = ((t + 1) / 2) * T;
        for (const q of [L, L + a * 2]) m = Math.max(m, Math.exp(-Math.pow((s - q) / 0.8, 2)));
        return 0.5 * m;
      }
    });
  }
  // 顶棚与扎楼
  c.tex(TX.plank).col([0.6, 0.45, 0.3]);
  c.box(0, H + 0.82, 0, W, 0.05, D);
  {
    const T = K.scaffold(P, W - 0.3, D - 0.34, H + 0.92);
    // 台角挑出横杆挂酒旗，另有一根斜杆从檐角撑住
    const ux = Math.cos(yaw),
      uz = Math.sin(yaw), // 世界的正右方
      s0 = [T.hw + 0.2, T.yA + 0.03, T.hd + 0.5],
      at = (t, dy = 0) => [s0[0] + ux * t, s0[1] + 0.05 * t + dy, s0[2] + uz * t];
    c.edge(1).tex(TX.wood).col([0.7, 0.52, 0.34]);
    c.rod(at(-1.6), at(3.05), 0.038, 0.024, 6);
    c.rod([W / 2 + 1.05, H + 0.7, D / 2 + 1.05], at(1.42), 0.028, 0.022, 6);
    f.tex(TX.wood).col([0.72, 0.55, 0.36]);
    f.rod(at(1.4, -0.1), at(2.86, -0.1), 0.02, 0.02, 5);
    f.tex(TX.plain).col(ROPEC);
    for (const t of [1.42, 2.13, 2.84]) f.rod(at(t, 0.03), at(t, -0.14), 0.012, 0.012, 4, 0);
    K.banner(P, at(1.42, -0.12), at(2.84, -0.12), 2.1, '新酒');
  }
  // 门帘：当中一束
  {
    const cw = 1.18,
      yT = H - 0.25,
      yk = 1.25;
    for (const s of [-1, 1]) {
      c.tex(TX.cloth).col([0.76, 0.65, 0.46]);
      c.surf(
        10,
        9,
        (u, v) => {
          const y = lerp(yT, 0.45, v),
            k = y > yk ? Math.pow((y - yk) / (yT - yk), 0.75) : (0.22 * (yk - y)) / yk;
          const x0 = s * 0.04,
            x1 = s * (0.12 + (cw - 0.12) * k);
          return [lerp(x0, x1, u), y, D / 2 - 0.02 + 0.05 * Math.sin(u * 16 + v * 2) * (0.4 + k)];
        },
        true,
        [1.2, 2.6]
      );
      f.tex(TX.cloth).col([0.42, 0.42, 0.38]);
      for (let q = 0; q < 3; q++) {
        const u0 = 0.18 + q * 0.3;
        f.surf(
          1,
          9,
          (u, v) => {
            const y = lerp(yT, 0.45, v),
              k = y > yk ? Math.pow((y - yk) / (yT - yk), 0.75) : (0.22 * (yk - y)) / yk,
              uu = u0 + u * 0.13;
            const x0 = s * 0.04,
              x1 = s * (0.12 + (cw - 0.12) * k);
            return [lerp(x0, x1, uu), y, D / 2 + 0.012 + 0.05 * Math.sin(uu * 16 + v * 2) * (0.4 + k)];
          },
          true,
          [0.2, 2.6]
        );
      }
    }
    c.tex(TX.cloth).col([0.62, 0.34, 0.25]);
    c.ball(0, yk, D / 2 + 0.02, 0.14, 0.1, 0.1, 8, 5);
  }
  K.sign(P, -1.55, 1.05, D / 2 + 0.16, 0, '天之', 'board', 1.5, { two: 0 });
  K.sign(P, 1.55, 1.05, D / 2 + 0.16, 0, '美禄', 'board', 1.5, { two: 0 });
  K.lamp(P, -2.9, 0, D / 2 + 1.1, 0, '十千|脚店', 1.5);
  Obst.circle(...P.w(-2.9, D / 2 + 1.1), 0.62, '灯箱');
  K.pickets(P, -W / 2 - 0.9, D / 2 + 1.75, -1.7, D / 2 + 1.75, 1.0);
  K.pickets(P, 1.7, D / 2 + 1.75, W / 2 + 0.6, D / 2 + 1.75, 1.0);
  K.foot(P, W, D, '脚店彩楼门', 0, 0, 0.3);
  manIn(P, 2.2, 0.3, 0.3, 'man', 'stand', { ly: 0.17 });
  manIn(P, -2.1, 0.2, -0.2, 'worker', 'arms', { ly: 0.17 });
  label('彩楼欢门', x, z, 13.4, 2);
  {
    const [hx, hz] = P.w(3.1, 4.6);
    beastAt('horse', hx, hz, yaw + 1.0, 'graze', { load: ['saddle'] });
  }
  {
    const [mx, mz] = P.w(-1.0, 4.5);
    man('worker', mx, mz, yaw + 2.4, 'offer');
  } // 门前拴马
  // 屋后屋前的柳
  for (const [k, X, Z, s] of [
    ['w1', -44.6, 9.8, 1.0],
    ['w0', -39.0, 11.4, 0.95],
    ['w3', -51.6, 26.9, 0.92],
    ['w2', -44.6, 27.2, 0.9]
  ])
    Trees.add(k, X, Z, s);
}

function sceneSuburb() {
  buildJiaodian();
  // ---------- 河湾里侧（分图 10）----------
  {
    const P = built(-71.6, 1.9, 0.02, { w: 8.4, d: 5.8, h: 2.9, name: '茶肆' }, P => K.gableTea(P));
    dine(P, -2.7, 1.85, 0, 4, { ly: 0.272, ob: 0 });
    dine(P, -0.1, 1.85, 0, 3, { ly: 0.272, ob: 0 });
    dine(P, 2.6, 1.85, 0, 4, { ly: 0.272, ob: 0 });
    for (const x of [-2.6, 2.4]) {
      K.table(P, x, 0.272, -0.9, 0, 1.5, 0.62, 0.72);
      for (const z of [-1.56, -0.24]) K.bench(P, x, 0.272, z, 0, 1.4, 0.42);
    }
    manIn(P, 0.8, -1.0, 0, 'worker', 'serve', { ly: 0.272 });
    label('茶肆', -71.6, 1.9, 6.6);
    smokeAt(-74.4, 5.6, 0.6, 1);
    const Q = pen(-69.6, 7.0, 0, 5, 3, '茶座');
    for (const [x, z, n] of [
      [-4.0, 0.1, 4],
      [-1.2, 0.3, 3],
      [1.8, 0.1, 4],
      [4.6, 0.2, 3]
    ])
      dine(Q, x, z, 0.04, n, { roles: ['man', 'merchant', 'scholar', 'worker', 'porter'] });
    K.umbrella(Q, 7.6, 0.6, 1.6, 2.5, { col: [0.7, 0.57, 0.4] });
    dine(Q, 7.7, 1.4, 0, 2);
  }
  house(-72.4, -18.8, 0.06, {
    room: 'dine',
    w: 5.8,
    d: 4.0,
    h: 2.5,
    front: 'oow',
    back: 'www',
    left: 'w',
    right: 'ww',
    roof: { rise: 1.6 },
    name: '临河茶座'
  });
  {
    const P = pen(-68.4, -14.2, 0.1, 2, 2, '露天座', groundY(-70, -14));
    dine(P, -1.6, 0, 0, 3);
  }
  {
    const P = pen(-72.6, -7.6, 0.1, 2, 3, '小席棚');
    K.shed(P, 0, 0, 3.2, 2.2, 2.2);
    manIn(P, -0.5, 0, 0.6, 'man', 'ground', { ob: 1 });
    manIn(P, 0.6, 0.1, -0.8, 'man', 'ground', { ob: 1 });
  }
  house(-75.2, -27.6, 0.04, {
    room: 'dine',
    w: 6.4,
    d: 4.4,
    h: 2.6,
    front: 'olo',
    back: 'www',
    left: 'w',
    right: 'w',
    roof: { rise: 1.7 },
    name: '食店'
  });
  {
    const P = pen(-76.4, -23.6, 0, 3, 2, '露天座');
    dine(P, 0, 0, 0, 4);
    dine(P, 3.0, 0.2, 0, 3);
  }
  for (const [k, x, z, s] of [
    ['w1', -70.0, -10.8, 1.1],
    ['b3', -74.2, -12.4, 1],
    ['b1', -72.0, -23.4, 0.95],
    ['w0', -54.0, 7.0, 1.0],
    ['b0', -77.6, -5.8, 1.0],
    ['w4', -69.8, -33, 0.95]
  ])
    Trees.add(k, x, z, s);
  Trees.add('s0', -58.6, 8.6, 1.08, { yaw: 0, ob: 0.643 }); // 脚店左首那株疤树（分图 10）
  Trees.add('s1', -76.9, 4.6, 1, { yaw: 0 }); // 车轮铺旁分作几股的老树（分图 11）
  // 河湾里泊着的一群船：小船头抵着左岸，大船横在下岸
  {
    const bm = (b, n) => {
      const S = b.S,
        l = S.L / 2,
        sp = [
          [0, l * 0.62, 0, 'squat'],
          [0.15, -l * 0.68, PI, 'stand'],
          [-0.2, -l * 0.6, 0.6, 'gaze'],
          [0, l * (S.B > 3 ? 0.55 : 0.7), 0.8, 'ground'] // 大船那处立着绞关，往后坐
        ];
      const k = SR.i(4);
      for (let i = 0; i < n; i++) {
        const q = sp[(k + i * 1) % 4];
        crewOn(b, 'boatman', q[0], q[1], q[2] + SR.r(-0.3, 0.3), q[3]);
      }
    };
    for (const [z, t, n] of [
      [-22.4, 0.06, 1],
      [-18.6, -0.05, 2],
      [-14.6, 0.04, 1],
      [-10.7, -0.04, 2]
    ]) {
      const b = moorPerp('peng', 'N', -66, z, { tilt: t });
      bm(b, n);
      if (z === -14.6) b.unload = 2;
    }
    const b = moor('cao', 'N', -55.6, -0.4, { mast: 0 });
    bm(b, 2);
    b.straw = 1;
    crewOn(b, 'man', 0.6, -1.2, 1.3, 'gaze', { roof: 1 });
  }
  // 茶路以南的两进大屋（只露屋顶）
  {
    const P = house(-70.4, 22.4, 0, {
      w: 9.2,
      d: 7.0,
      h: 3.0,
      base: 0.28,
      front: 'oloo',
      back: 'wlwl',
      left: 'ww',
      right: 'ww',
      turn: 1,
      roof: { rise: 3.4, over: 0.95, gob: 0.85, up: 0.2, gab: 1 },
      name: '大食店'
    });
    dine(P, -3.4, 1.6, 0, 3, { ly: 0.29, ob: 0 });
    dine(P, 1.2, 1.6, 0, 4, { ly: 0.29, ob: 0 });
    dine(P, 3.4, 1.6, 0, 3, { ly: 0.29, ob: 0 });
    smokeAt(-72.4, 6.6, 21, 1.1);
  }
  {
    const P = house(-61.7, 22.6, 0, {
      room: ['shop', 'cloth'],
      w: 7.0,
      d: 6.4,
      h: 2.9,
      base: 0.28,
      front: 'hlwo',
      back: 'wldw',
      left: 'w',
      right: 'w',
      roof: { rise: 2.7, over: 0.85 },
      name: '布帛铺'
    });
    K.goods(P, -3.3, 1.18, 3.1, 'cloth', 6, 0.9, 7);
    manIn(P, -3.3, 2.0, 0, 'merchant', 'vend', { ly: 0.29 });
  }
  house(-65.2, 17.2, 0, {
    room: 'home',
    w: 4.4,
    d: 2.6,
    h: 2.3,
    front: 'wd',
    back: 'lw',
    left: 'w',
    right: 'w',
    roof: { rise: 1.1 },
    name: '小屋'
  });
  for (const [k, x, z, s] of [['w1', -54.6, 28.0 - 1.4, 0.95]]) Trees.add(k, x, z, s);

  // ---------- 十字路口以北（分图 11）----------
  {
    const P = pen(-79.4, -2.0, -PI / 2 + 0.1, 3, 3.4, '车轮铺');
    K.shed(P, 0, 0, 4.8, 3.2, 2.45, { gable: 1 });
    for (const [x, z, t] of [
      [-1.7, 0.9, 0.3],
      [-1.2, 1.0, 0.5],
      [1.9, -0.9, 1.2]
    ])
      stillWheel(P.c, x, 0.62, z, t);
    manIn(P, -0.3, 0.5, 0.2, 'worker', 'hammer', { ob: 1, props: ['hammer'] });
    manIn(P, 1.1, 0.3, -0.6, 'worker', 'hammer', { ob: 1, props: ['hammer'] });
    K.goods(P, 0.4, 0, -1.0, 'wood', 7, 1, 2);
    Obst.box(...P.w(-1.4, 0.95), 0.75, 0.35, P.yaw, '车轮');
    Obst.box(...P.w(0.6, -1.0), 1.4, 0.5, P.yaw, '木料');
    label('修车轮铺', -79.4, -2, 4.2);
  }
  {
    // 山花朝前的食店，檐口撑着一圈青布幔（分图 11 正中）
    const P = house(-95.0, -2.4, 0.0, {
        w: 7.0,
        d: 5.0,
        h: 2.8,
        base: 0.25,
        turn: 1,
        front: 'ooo',
        back: 'wlw',
        left: 'w',
        right: 'oo',
        nolin: 1,
        roof: { hip: 1, rise: 3.0, over: 0.9, up: 0.3, gab: 1 },
        name: '青幔食店'
      }),
      blue = [0.4, 0.45, 0.46];
    K.at(P, 0, 0, 2.5, 0, () => K.clothPent(P, -3.7, 3.7, 2.92, 0.12, 0.95, 0.42, blue));
    K.at(P, 3.5, 0, 0, PI / 2, () => K.clothPent(P, -2.6, 2.6, 2.92, 0.12, 0.8, 0.4, blue));
    manIn(P, 2.4, 1.2, 0, 'merchant', 'vend', { ly: BASEY });
    K.table(P, 2.4, BASEY, 1.9, 0, 1.5, 0.6, 0.76);
    aside(953, () => {
      dine(P, -2.1, 1.35, 0, 3, { ly: BASEY, ob: 0 });
      dine(P, 0.2, 1.3, 0, 2, { ly: BASEY, ob: 0 });
      dine(P, -1.6, -1.1, 0, 2, { ly: BASEY, ob: 0 });
      dine(P, 1.5, -1.1, 0, 3, { ly: BASEY, ob: 0 });
    });
    label('青幔食店', -95, -2.4, 6.4);
  }
  {
    const [x, z] = [-93.0, -9.4];
    const P = pen(x, z, 0, 2, 1, '地毯');
    P.c.tex(TX.cloth).col([0.6, 0.4, 0.3]).edge(1);
    P.c.box(0, 0.0, 0, 1.5, 0.03, 1.1, 1);
    man('monk', x, z, 0.4, 'ground', { y: P.y + 0.03 });
    ring(x, z, 1.75, 10, { a0: 0.3, arc: 5.2 });
    label('路旁看卖艺', x, z, 3.4);
  }
  stall(-91.4, -14.6, PI / 2, { kind: 'fruit', n: 4, r: 1.4, buyers: 1, col: [0.66, 0.4, 0.3], seed: 31 });
  {
    const P = pen(-104.2, -2.9, 0, 3, 3.2, '算命棚');
    K.shed(P, 0, 0, 4.6, 2.8, 2.35, { gable: 1 });
    K.table(P, -0.2, 0, 0.1, 0, 1.4, 0.7, 0.74, 0);
    manIn(P, -0.2, -0.65, 0, 'scholar', 'talk', { ob: 1, seat: 0.42, act: 'chat', hat: 'tall', beard: 'beard' });
    K.stool(P, -0.2, 0, -0.65);
    manIn(P, -0.5, 0.95, PI, 'man', 'sit', { ob: 1, seat: 0.4 });
    K.stool(P, -0.5, 0, 0.95);
    manIn(P, 0.6, 1.25, PI + 0.3, 'man', 'listen', { ob: 1 });
    manIn(P, 1.5, 0.3, -PI / 2, 'woman', 'stand', { ob: 1 });
    Obst.box(...P.w(-0.2, 0.1), 0.78, 0.42, 0, '案');
    K.sign(P, -1.95, 0.55, 1.32, 0, '神课', 'paper', 1.05);
    K.sign(P, 0, 1.0 + 0.45, 1.4, 0, '看命', 'paper', 0.95);
    K.sign(P, 1.95, 0.55, 1.32, 0, '决疑', 'paper', 1.05);
    label('算命棚', -104.2, -2.9, 4.2, 2);
  }
  {
    const P = pen(-81.0, 7.2, 0.1, 2, 3, '席棚');
    K.shed(P, 0, 0, 4.0, 2.3, 2.3);
    dine(P, -0.7, 0, 0, 3);
    manIn(P, 1.3, -0.2, -0.4, 'worker', 'cook', { ob: 1, props: ['ladle'] });
  }
  stall(-93.2, 3.4 + 0.2, 0, { kind: 'baskets', n: 4, buyers: 0, r: 1.35, seed: 33 });
  for (const [k, x, z, s] of [
    ['w4', -100.6, -0.6, 1.28],
    ['b0', -107.4, -5.0, 1.0],
    ['b1', -101.6, -10.8, 1.0],
    ['w2', -98.4, -16.4, 1.0],
    ['b3', -89.9 - 1.4, -21.6, 1.0],
    ['w0', -100.4, -24.2, 0.95],
    ['b2', -80.4 + 0.6, -14.4, 0.92]
  ])
    Trees.add(k, x, z, s);
  house(-95.4, -27.6, 0.03, {
    room: 'home',
    w: 7.0,
    d: 4.4,
    h: 2.6,
    front: 'wdl',
    back: 'www',
    left: 'w',
    right: 'w',
    roof: { rise: 1.7 },
    name: '民舍'
  });
  // ---------- 路南：食店、酒旗、方伞 ----------
  {
    const P = house(-96.2, 28.6, PI / 2, {
      w: 5.8,
      d: 4.4,
      h: 2.7,
      front: 'oho',
      back: 'www',
      left: 'w',
      right: 'w',
      roof: { rise: 1.8 },
      name: '食店'
    });
    dine(P, -1.9, 0.4, 0, 2, { ly: BASEY, ob: 0 });
    manIn(P, 0, 0.9, 0, 'worker', 'vend', { ly: BASEY });
    K.goods(P, 0, BASEY + 0.88, 1.95, 'baskets', 3, 0.5, 3);
  }
  house(-99.6, 20.0, -0.06, {
    room: ['store', 'jar'],
    flip: 1,
    w: 7.8,
    d: 6.0,
    h: 2.8,
    front: 'wlw',
    back: 'wwoo',
    left: 'w',
    right: 'w',
    turn: 1,
    roof: { rise: 2.9, over: 0.9, gob: 0.8, up: 0.18, gab: 1 },
    name: '瓦屋'
  });
  {
    const P = house(-109.4, 17.0, PI, {
      w: 8.6,
      d: 5.8,
      h: 2.8,
      front: 'olho',
      back: 'wwlw',
      left: 'w',
      right: 'w',
      roof: { rise: 2.3 },
      name: '酒铺'
    });
    dine(P, -2.9, 0.6, 0, 3, { ly: BASEY, ob: 0 });
    manIn(P, 1.1, 1.8, 0, 'worker', 'vend', { ly: BASEY });
    K.umbrella(P, -3.4, 4.3, 1.3, 2.4, { sq: 1, col: [0.8, 0.72, 0.55] });
  }
  {
    const P = house(-119.6, 16.6, 0, {
      w: 9.6,
      d: 6.2,
      h: 2.9,
      base: 0.26,
      front: 'ooooo',
      back: 'wlwlo',
      left: 'w',
      right: 'w',
      roof: { hip: 1, rise: 2.7, over: 0.95, up: 0.34 },
      name: '饭铺'
    });
    for (const x of [-3.6, -1.2, 1.2, 3.6]) dine(P, x, 1.1, 0, SR.pick([3, 4]), { ly: 0.272, ob: 0 });
    manIn(P, 0, -1.2, 0.4, 'worker', 'cook', { ly: 0.272, props: ['ladle'] });
    label('饭铺', -119.6, 16.6, 6.2);
    smokeAt(-122, 5.8, 15.4, 1.1);
  }
  // 酒铺前的旗竿：圆顶帽，斜挑一根横杆，左头一根撑，挂三道青条的宽旗；画上旗面没有字
  {
    const P = pen(-108.6, 12.6, 0, 2, 7, '酒旗'),
      c = P.c;
    c.edge(1).tex(TX.wood).col([0.58, 0.42, 0.28]);
    c.rod([0, -0.2, 0], [0, 6.5, 0], 0.085, 0.068, 8);
    c.rod([0, 6.48, 0], [0, 6.57, 0], 0.17, 0.17, 10);
    c.rod([-0.62, 5.0, 0.09], [1.62, 6.12, 0.09], 0.055, 0.05, 7);
    c.rod([-0.56, 5.0, 0.05], [-0.04, 4.32, 0.02], 0.036, 0.036, 6);
    for (const [x, y] of [
      [-0.64, 4.99],
      [1.64, 6.13]
    ])
      c.ball(x, y, 0.09, 0.085, 0.085, 0.085, 8, 6);
    K.banner(P, [0.24, 5.36, 0.12], [1.46, 5.97, 0.12], 2.55, '');
    Obst.circle(-108.6, 12.6, 0.2, '旗杆');
  }
  house(-131.6, 22.0, 0.1, {
    room: 'store',
    w: 10.4,
    d: 6.6,
    h: 2.9,
    front: 'wlwlw',
    back: 'wdwwl',
    left: 'w',
    right: 'w',
    turn: 1,
    roof: { rise: 3.7, over: 1.0, gob: 0.9, up: 0.24, gab: 1 },
    name: '瓦屋'
  });
  for (const [k, x, z, s] of [
    ['w1', -104.6, 26.0, 1.0],
    ['w3', -112.4, 25.6, 1.02],
    ['w0', -108.0, 30.8, 0.95],
    ['w2', -124.6, 26.4, 0.95],
    ['b0', -125.8, 12.4, 0.75],
    ['w4', -89.4 - 2.2, 34.4, 0.95],
    ['w2', -118, 31.6, 0.95]
  ])
    Trees.add(k, x, z, s);

  // ---------- 官署（分图 12）：小门、插棘的土墙、墙边靠着枪旗伞盖，门外石墩上下坐着卧着八个兵卒 ----------
  {
    const P = new Pen(-111.0, groundY(-111, -9.2), -9.2, 0, 3, 5.4, '官署');
    K.house(P, {
      w: 4.4,
      d: 2.6,
      h: 2.7,
      base: 0.06,
      nofloor: 1,
      front: 'o',
      back: 'o',
      left: 'p',
      right: 'p',
      nolin: 1,
      roof: { rise: 1.35, over: 0.75, gob: 0.6 }
    });
    Obst.box(...P.w(-1.75, 0), 1.0, 1.9, 0, '官署门');
    Obst.box(...P.w(1.75, 0), 1.0, 1.9, 0, '官署门');
    Obst.box(...P.w(0, -1.4), 1.0, 0.3, 0, '门内');
    {
      const c = P.c,
        f = P.f,
        RED = [0.6, 0.4, 0.285];
      // 左边一截余塞板、抱框，两扇门往里开着；左扇看得见正面：上半格眼，下面三排门钉
      c.edge(1).tex(TX.plank).col([0.64, 0.46, 0.33]);
      c.box(-1.75, 0.06, 1.24, 0.72, 2.5, 0.07);
      c.tex(TX.wood).col(RED);
      for (const x of [-1.36, 2.04]) c.box(x, 0, 1.24, 0.13, 2.6, 0.15, 1);
      c.box(0.34, 2.42, 1.24, 3.4, 0.14, 0.12);
      c.box(0.34, 0, 1.24, 3.4, 0.16, 0.12, 1);
      f.tex(TX.wood).col([0.3, 0.22, 0.16]);
      f.rod([-0.9, 2.3, 1.36], [0.5, 2.28, 1.36], 0.026, 0.026, 6);
      for (const s of [-1, 1])
        K.at(P, s < 0 ? -1.27 : 1.95, 0, 1.2, s < 0 ? 1.0 : PI - 1.5, () => {
          c.tex(TX.plank).col(RED);
          c.box(0.78, 0.1, 0, 1.54, 1.62, 0.075);
          c.tex(TX.lattice).col([0.72, 0.58, 0.4]);
          c.box(0.78, 1.72, 0, 1.36, 0.52, 0.03);
          c.tex(TX.wood).col(RED);
          for (const x of [0.05, 1.51]) c.box(x, 1.7, 0, 0.09, 0.6, 0.075);
          c.box(0.78, 2.22, 0, 1.54, 0.08, 0.075);
          f.tex(TX.plain).col([0.34, 0.26, 0.18]);
          for (let j = 0; j < 3; j++)
            for (let i = 0; i < 7; i++)
              for (const q of [1, -1]) f.ball(0.14 + i * 0.215, 0.38 + j * 0.52, q * 0.045, 0.028, 0.028, 0.02, 6, 4);
        });
      // 门两边顺着放的长石墩
      c.tex(TX.stone).col([0.47, 0.42, 0.34]);
      for (const s of [1, -1]) {
        c.box(s * 1.66, -0.1, 2.3, 0.52, 0.52, 2.0, 1);
        Obst.box(...P.w(s * 1.66, 2.3), 0.28, 1.02, 0, '石墩');
      }
      // 膝上一叠文书
      c.tex(TX.plank).col([0.62, 0.48, 0.32]);
      for (let i = 0; i < 3; i++) c.box(-1.27 + i * 0.01, 0.575 + i * 0.045, 1.95 - i * 0.02, 0.24, 0.04, 0.46);
      // 靠墙的枪、卷着的旗、收拢的伞盖
      const lean = (x, h) => [
        [x, 0, 0.62],
        [x + 0.12, h, 0.3]
      ];
      c.tex(TX.wood).col([0.42, 0.31, 0.2]);
      for (const [x, h, k] of [
        [-6.6, 2.45, 0],
        [-5.5, 2.4, 0],
        [-3.35, 2.75, 1],
        [-2.8, 2.7, 1],
        [2.95, 2.9, 2],
        [3.6, 2.75, 1]
      ]) {
        const [q, r] = lean(x, h),
          at = t => [lerp(q[0], r[0], t), lerp(q[1], r[1], t), lerp(q[2], r[2], t) + 0.05];
        c.tex(TX.wood).col([0.42, 0.31, 0.2]);
        c.rod(q, r, 0.021, 0.017, 5);
        if (k < 2) {
          f.tex(TX.plain).col([0.5, 0.46, 0.38]);
          f.rod(r, [r[0] + 0.012, r[1] + 0.24, r[2] - 0.02], 0.02, 0.002, 4);
        }
        if (k === 0) {
          f.tex(TX.cloth).col([0.48, 0.2, 0.14]);
          f.ball(...at(0.97), 0.035, 0.07, 0.035, 6, 4);
        }
        if (k === 1) {
          // 旗绕在杆上，梢头垂下一截
          f.tex(TX.cloth).col([0.56, 0.38, 0.28]);
          const v = [];
          for (let i = 0; i <= 12; i++) {
            const t = 0.42 + i * 0.044,
              g = at(t);
            v.push([g[0] + 0.012 * Math.cos(i * 1.5), g[1], g[2] + 0.012 * Math.sin(i * 1.5)]);
          }
          f.tube(
            v,
            v.map((_, i) => 0.034 + 0.02 * Math.sin((i / 12) * PI) + (i & 1 ? 0.005 : 0)),
            6,
            3
          );
          const g = at(0.42);
          f.surf(1, 5, (u, w) => [g[0] + (u - 0.5) * 0.13 * (1 - w * 0.6), g[1] - w * 0.52, g[2] + 0.03 * Math.sin(w * 5)], true);
        }
        if (k === 2) {
          c.tex(TX.cloth).col([0.27, 0.215, 0.17]);
          const n = 14,
            ring = (t, r0) => {
              const g = at(t),
                o = [];
              for (let i = 0; i < n; i++) {
                const a = (i / n) * TAU,
                  e = r0 * (i & 1 ? 1 : 0.8);
                o.push([g[0] + Math.cos(a) * e, g[1], g[2] - 0.05 + Math.sin(a) * e]);
              }
              return o;
            };
          c.loft([ring(0.36, 0.19), ring(0.5, 0.17), ring(0.75, 0.13), ring(0.95, 0.07), ring(1.0, 0.02)], true, 3, true);
        }
      }
    }
    K.wall(
      [
        [-113.4, -9.2],
        [-120.4, -9.0],
        [-120.6, -20]
      ],
      1.95,
      0.4,
      { name: '官署墙', thorn: 1, col: [0.74, 0.62, 0.44] }
    );
    K.wall(
      [
        [-108.6, -9.2],
        [-104.6, -9.4],
        [-104.4, -20]
      ],
      1.95,
      0.4,
      { name: '官署墙', thorn: 1, col: [0.74, 0.62, 0.44] }
    );
    house(-112.6, -24.0, 0, {
      room: 'desk',
      w: 10,
      d: 5,
      h: 2.8,
      front: 'llodl',
      back: 'wwwww',
      left: 'w',
      right: 'w',
      roof: { hip: 1, rise: 2.3, over: 0.9 },
      name: '厅堂'
    });
    beastAt('horse', -109.0, -15.4, 1.3, 'lie', { load: ['saddle'] });
    beastAt('horse', -114.8, -16.6, -0.9, 'graze');
    FixBeast.pop(); // 原画院里只有一匹卧马；上一行只为不搅动后面的随机次序
    Obst.list.pop();
    label('官署', -111, -9.2, 5.8, 2);
    // 人的次序与人数沿用原先的随机次序，多出来的一个空摇
    for (const [x, z, y, a, o] of [
      [-115.55, -6.75, -PI / 2 + 0.1, 'prone', { a: 'grey' }],
      [-114.75, -8.1, 0.3, 'sleepy', { a: 'slate' }],
      [-112.66, -6.35, -0.35, 'knee', { a: 'white', seat: 0.42, y: 0 }],
      [-112.62, -7.25, PI / 2 - 0.1, 'sit', { a: 'brown', seat: 0.42 }],
      [-109.34, -6.5, -0.9, 'knee', { a: 'slate', seat: 0.42 }],
      [-108.2, -5.5, -0.8, 'sleepy', { a: 'grey' }],
      [-108.05, -6.85, -0.4, 'sleepy', { a: 'slate' }],
      [-106.5, -6.2, 0.25, 'sleepy', { a: 'brown' }]
    ])
      man('soldier', x, z, y, a, Object.assign({ body: 'coat', b: 'cream', y: groundY(x, z) }, o));
    mkMan(SR, { role: 'soldier' });
    {
      const Q = pen(-105.95, -6.55, 0.2, 1, 1, '箱');
      Q.c.tex(TX.plank).col([0.46, 0.34, 0.22]).edge(1);
      Q.c.box(0, -0.05, 0, 0.62, 0.42, 0.4, 1);
      Q.c.box(0, 0.36, 0, 0.66, 0.05, 0.44);
    }
    // 门前浅沟：沟在地里，板栏立在靠门这一边；土路右边横着一堆棘枝、压一根木头
    K.boards(
      [
        [-121.6, -4.65],
        [-115.4, -4.75]
      ],
      0.66,
      { seed: 11 }
    );
    K.boards(
      [
        [-110.6, -4.8],
        [-107.0, -4.6]
      ],
      0.66,
      { seed: 12 }
    );
    {
      const Q = pen(-110.4, -4.4, 0, 2, 1, '棘堆');
      K.bramble(Q, [-1.0, -0.12, 0.75], [0.9, 0.55, -0.35], 0.42, 190, 5);
      Q.c.tex(TX.bark).col([0.5, 0.38, 0.25]).edge(1);
      Q.c.rod([-0.62, 0.02, 0.78], [0.72, 0.86, -0.2], 0.05, 0.04, 7);
    }
    Obst.box(-117.1 + 0.7, -3.6, 5.0, 0.95, 0, '沟栏');
    Obst.box(-108.6, -3.6, 0.95, 0.95, 0, '沟栏');
  }
  for (const [k, x, z, s] of [
    ['w4', -121.9, -5.9, 1.2],
    ['w1', -119.4 - 0.4, -0.9 - 1.0, 0.92],
    ['w3', -117.8, -7.5, 1.1], // 墙前一溜老柳
    ['w1', -119.9, -7.7, 1.05]
  ])
    Trees.add(k, x, z, s);
  cartAt('sedan', -123.4 + 0.1, -2.4 + 0.2, 1.45);
  man('porter', -121.5, -4.0, 0.4, 'squat');
  man('porter', -121.4, -0.6 + 0.2, -0.5, 'ground', { a: 'white' });
  // ---------- 寺门与肉铺（分图 12 上）----------
  {
    const P = new Pen(-136.4, groundY(-136.4, -23.8), -23.8, 0.02, 5, 7, '寺门');
    K.gatehouse(P, { w: 7.6, d: 4.2, h: 3.2, hip: 1, studs: 1, owl: 0.8, door: [0.52, 0.27, 0.19] });
    K.foot(P, 7.6, 4.2, '寺门', 0, 0, 0.3);
    for (const s of [-1, 1]) {
      const c = P.c;
      c.push().tr(s * 2.55, 0.42, 1.2);
      c.edge(1).tex(TX.stone).col([0.66, 0.58, 0.46]);
      c.box(0, 0, 0, 0.9, 0.45, 0.8);
      c.tex(TX.cloth).col([0.56, 0.42, 0.3]);
      c.lathe(
        [
          [0.34, 0.45],
          [0.36, 0.8],
          [0.26, 1.25],
          [0.36, 1.7],
          [0.2, 1.95]
        ],
        10
      );
      c.tex(TX.plain).col([0.6, 0.44, 0.32]);
      c.ball(0, 2.16, 0.02, 0.16, 0.19, 0.17, 9, 7);
      c.rod([0.26, 1.72, 0], [0.52, 1.35, 0.22], 0.08, 0.06, 6);
      c.rod([0.52, 1.35, 0.22], [0.34, 1.08, 0.4], 0.06, 0.05, 6);
      c.rod([-0.26, 1.72, 0], [-0.5, 2.05, 0.1], 0.08, 0.06, 6);
      c.rod([-0.5, 2.05, 0.1], [-0.44, 2.42, 0.14], 0.06, 0.05, 6);
      c.pop();
    }
    man('monk', -133.4, -19.6, 0.3, 'stand');
    man('monk', -138.8, -19.2, -0.4, 'talk');
    label('寺门', -136.4, -23.8, 6.8, 2);
    K.wall(
      [
        [-140.4, -24.0],
        [-147.4, -24.4]
      ],
      2.0,
      0.4,
      { name: '寺墙' }
    );
  }
  {
    const P = house(-129.4 + 0.4, -20.6, 0.02, {
      w: 5.2,
      d: 4.0,
      h: 2.6,
      front: 'hho',
      back: 'www',
      left: 'w',
      right: 'w',
      roof: { rise: 1.65 },
      name: '肉铺'
    });
    manIn(P, -1.7, 1.1, 0, 'worker', 'chop', { ly: BASEY, props: ['knife'] });
    {
      const c = P.c;
      K.meats(P, -2.1, 0.4, 5, 2.24, 1.94, 8);
      c.edge(1).tex(TX.wood).col(WD);
      c.beam(-2.6, 2.24, 1.94, 0.87, 2.24, 1.94, 0.05, 0.05);
    }
    man('woman', -130.6, -16.9, PI, 'babe', { props: ['babe'] });
  }
  {
    const P = pen(-138.6, -1.4, 0.05, 3, 3.2, '席棚');
    K.shed(P, 0, 0, 4.6, 2.8, 2.35);
    K.table(P, -0.9, 0, 0.3, 0, 1.7, 0.7, 0.76, 0);
    K.goods(P, -0.9, 0.76, 0.3, 'baskets', 4, 0.6, 3);
    manIn(P, -0.9, -0.5, 0, 'worker', 'vend', { ob: 1 });
    Obst.box(...P.w(-0.9, 0.3), 0.9, 0.42, P.yaw, '案');
    manIn(P, 1.2, -0.2, 0.3, 'man', 'sit', { ob: 1, seat: 0.42 });
    K.bench(P, 1.2, 0, -0.2, 0);
    K.umbrella(P, 4.0, 0.8, 1.5, 2.4, { col: [0.72, 0.6, 0.42] });
  }
  beastAt('ox', -133.0, -3.4, 0.8, 'stand', { load: ['halter'] });
  man('farmer', -131.6, -2.0, -1.8, 'arms');
  beastAt('horse', -130.4 + 0.6, -5.4 + -1.6, 1.7, 'stand', { load: ['saddle'] });
  man('man', -131.6, -8.2, 0.9, 'stand');
  stall(-141.2, 5.0, 0.25, { kind: 'jars', n: 4, r: 1.55, buyers: 2, seed: 41, col: [0.72, 0.58, 0.4] });
  K.goods(pen(-136.6, 3.0, 0, 2, 1.1, '木料'), 0, 0, 0, 'wood', 9, 1.3);
  Obst.box(-136.6, 3.0, 1.1, 0.8, 0, '柴堆');
  man('worker', -135.0, 3.0, -1.4, 'arms');
  house(-145.0, -29.8, 0.02, {
    room: 'home',
    w: 8.0,
    d: 4.4,
    h: 2.6,
    front: 'wldl',
    back: 'www',
    left: 'w',
    right: 'w',
    roof: { rise: 1.7 },
    name: '民舍'
  });
  house(-116.0 + 1, -33.6, 0.02, {
    room: 'home',
    w: 7.2,
    d: 4.2,
    h: 2.5,
    front: 'wdl',
    back: 'www',
    left: 'w',
    right: 'w',
    roof: { rise: 1.6 },
    name: '民舍'
  });
  // 五头猪
  man('farmer', -136.2, -12.6, 1.6, 'point');

  // ---------- 护城河两岸密柳、平桥倚栏（分图 13）----------
  {
    const R = new RNG(88),
      put = (x, z, s) => {
        if (moatSD(x, z) < 1.5 || Obst.list.some(o => obstDist(o, x, z, [0, 0]) < 1.0)) return;
        for (const nm of ['near', 'city', 'temple']) if (polyDist(ROADS[nm], x, z) < ROAD_HW[nm] + 1.3) return;
        if (Math.abs(x - FB.x) < FB.hx + 1.5 && Math.abs(z - FB.z) < FB.hz + 2.2) return;
        for (const I of Trees.inst) if (hypot(I.x - x, I.z - z) < 2.7) return;
        Trees.add(R.pick(['w0', 'w1', 'w2', 'w3', 'w4']), x, z, s);
      };
    for (let i = 0; i < 90; i++) {
      const l = R.chance(0.55);
      const z = R.r(-34, 33);
      put(l ? R.r(-172.5, -162.6) : R.r(-149.6, -140.6), z, R.r(0.86, 1.12));
    }
  }
  {
    // 三三两两，照分图 13 的疏密：里侧有人凑着说话，有人蹲着歇脚、孩子扒着栏杆；外侧五六个人伏在栏上朝外看
    const far = FB.z - FB.hz + 0.4,
      near = FB.z + FB.hz - 0.4;
    for (const [dx, yaw, role, act, lv] of [
      [-5.9, PI, 'merchant', 'lean', 2],
      [-4.5, PI + 0.1, 'man', 'lean', 3],
      [-3.75, PI - 0.3, 'worker', 'squat'],
      [-1.55, PI, 'scholar', 'lean', 4],
      [-0.86, PI - 0.1, 'man', 'lean', 0],
      [0.0, 1.9, 'worker', 'talk'],
      [1.02, -1.7, 'man', 'listen'],
      [1.62, PI, 'child', 'child'],
      [3.1, PI + 0.1, 'man', 'lean', 0],
      [3.74, PI, 'scholar', 'lean', 1],
      [4.46, PI - 0.05, 'woman', 'lean', 3],
      [5.3, 2.2, 'man', 'arms']
    ])
      man(role, FB.x + dx, far, yaw, act, { rail: 1.02, lv });
    for (const [dx, yaw, role, lv] of [
      [-6.0, 0, 'man', 0],
      [-4.7, 0.1, 'worker', 1],
      [-3.45, -0.05, 'scholar', 0],
      [-1.78, 0, 'man', 2],
      [-1.06, -0.1, 'worker', 4],
      [2.9, 0.1, 'man', 0]
    ])
      man(role, FB.x + dx, near, yaw, 'lean', { rail: 1.02, lv });
    const P = pen(FB.x - 3.05, far - 0.02, 0, 0.6, 1, '筐', FB.y);
    K.goods(P, 0, 0, 0, 'baskets', 2, 0.22, 5);
    label('护城河平桥', FB.x, FB.z, 3.2, 2);
  }
  stall(-164.6, 21.8, 0.1, { kind: 'fruit', n: 4, r: 1.45, buyers: 1, seed: 44 });
  // 土墙上的杂树
  {
    const R = new RNG(91);
    for (const L of RAMPART) {
      const p = new Path(L, 0.5);
      for (let s = 3.5; s < Math.min(46, p.len); s += R.r(3.0, 4.6)) {
        const u = R.r(-2.4, 2.4),
          a = p.at(s, L[0][3] ? u * 0.6 - 0.5 : u); // 近处一段窄，还要让开里侧的慢道
        if (Math.abs(GT.local(a[0], a[1])[1]) < GT.hl + 1.2) continue;
        const k = R.pick(['b0', 'b1', 'b2', 'b3', 'w2', 'bush0', 'bush1', 'b1']),
          sc = R.r(0.7, 0.95);
        // 南头化进留白的一截不种：树冠先淡成纸色，会白花花地浮在还没淡掉的土墙上
        if (a[1] < 40.5) Trees.add(k, a[0], a[1], sc);
      }
    }
    // 近处一段外坡上的杂树丛（分图 13、14 下缘）：高高低低，枝丫挤成一片
    const T = new RNG(97),
      p = new Path(RAMPART[0], 0.5),
      got = [];
    for (let i = 0; i < 60; i++) {
      const a = p.at(T.r(1.5, 18.5), -T.r(1.5, 4.4)),
        k = T.pick(['b1', 'b2', 'b0', 'bush1', 'b3', 'bush0']),
        sc = T.r(0.42, 0.72);
      if (got.some(b => hypot(a[0] - b[0], a[1] - b[1]) < 1.5)) continue;
      got.push([a[0], a[1]]);
      Trees.add(k, a[0], a[1], k[1] === 'u' ? sc + 0.35 : sc);
    }
  }
}
