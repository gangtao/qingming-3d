/* ============================================================
 * 08-beasts  牲口：驴、骡马、黄牛、双峰驼、猪、狗
 *   12 根骨头：身0 颈1 头2 尾3 左前4/5 右前6/7 左后8/9 右后10/11，面朝 +Z。
 *   鞍、驮筐、柴捆、货包都是另挂在“身”骨上的模型。
 * ============================================================ */
const BB = { BODY: 0, NECK: 1, HEAD: 2, TAIL: 3, LF: 4, RF: 6, LH: 8, RH: 10, N: 12 };
const BeastSpec = {
  donkey: {
    h: 1.1,
    len: 1.0,
    body: [
      [-0.6, 0.865, 0.045, 0.05, 0.05],
      [-0.56, 0.87, 0.125, 0.12, 0.13],
      [-0.43, 0.875, 0.18, 0.175, 0.185],
      [-0.2, 0.862, 0.192, 0.178, 0.215],
      [0.05, 0.858, 0.2, 0.18, 0.235],
      [0.27, 0.868, 0.182, 0.202, 0.225],
      [0.42, 0.875, 0.145, 0.185, 0.195],
      [0.5, 0.87, 0.07, 0.095, 0.115]
    ],
    neck: [
      [0.28, 0.9, 0.105, 0.185],
      [0.41, 1.05, 0.088, 0.155],
      [0.54, 1.22, 0.072, 0.122],
      [0.625, 1.345, 0.062, 0.1]
    ],
    head: [
      0.6,
      1.4,
      0.955,
      1.135,
      [
        [0, 0.048, 0.06],
        [0.1, 0.072, 0.1],
        [0.3, 0.078, 0.108],
        [0.55, 0.062, 0.078],
        [0.8, 0.052, 0.06],
        [0.95, 0.052, 0.056],
        [1, 0.034, 0.036]
      ]
    ],
    ear: { l: 0.235, w: 0.034, a: 0.3 },
    mane: 0.05,
    tail: { y: 0.97, z: -0.6, l: 0.56, r: 0.018, tuft: 0.055, from: 0.55 },
    fl: { x: 0.105, z: 0.335, y: 0.86, k: 0.435, r: [0.085, 0.055, 0.04, 0.04, 0.027, 0.026, 0.034] },
    hl: { x: 0.112, z: -0.42, y: 0.87, k: 0.455, r: [0.128, 0.082, 0.044, 0.042, 0.029, 0.027, 0.035] },
    hoof: 0.043,
    seat: [1.06, -0.03],
    stance: 0.26
  },
  horse: {
    h: 1.45,
    len: 1.36,
    body: [
      [-0.8, 1.17, 0.06, 0.07, 0.07],
      [-0.75, 1.18, 0.165, 0.16, 0.17],
      [-0.57, 1.185, 0.235, 0.225, 0.24],
      [-0.26, 1.165, 0.245, 0.222, 0.27],
      [0.08, 1.16, 0.255, 0.225, 0.295],
      [0.36, 1.175, 0.235, 0.265, 0.285],
      [0.55, 1.18, 0.185, 0.24, 0.25],
      [0.66, 1.17, 0.09, 0.13, 0.15]
    ],
    neck: [
      [0.36, 1.22, 0.135, 0.27],
      [0.56, 1.45, 0.108, 0.215],
      [0.74, 1.68, 0.085, 0.165],
      [0.86, 1.84, 0.072, 0.13]
    ],
    head: [
      0.83,
      1.9,
      1.225,
      1.55,
      [
        [0, 0.05, 0.07],
        [0.1, 0.08, 0.112],
        [0.28, 0.088, 0.13],
        [0.52, 0.068, 0.088],
        [0.78, 0.056, 0.066],
        [0.94, 0.058, 0.064],
        [1, 0.038, 0.042]
      ]
    ],
    ear: { l: 0.135, w: 0.03, a: 0.18 },
    mane: 0.16,
    tail: { y: 1.32, z: -0.8, l: 0.86, r: 0.035, tuft: 0.1, from: 0.08 },
    fl: { x: 0.135, z: 0.44, y: 1.15, k: 0.585, r: [0.115, 0.074, 0.052, 0.05, 0.034, 0.032, 0.043] },
    hl: { x: 0.145, z: -0.55, y: 1.17, k: 0.62, r: [0.17, 0.108, 0.056, 0.053, 0.037, 0.034, 0.044] },
    hoof: 0.056,
    seat: [1.4, -0.04],
    stance: 0.34
  },
  ox: {
    h: 1.32,
    len: 1.42,
    body: [
      [-0.8, 1.0, 0.07, 0.09, 0.09],
      [-0.74, 1.01, 0.2, 0.19, 0.2],
      [-0.56, 1.01, 0.27, 0.24, 0.265],
      [-0.24, 0.985, 0.31, 0.235, 0.335],
      [0.1, 0.975, 0.315, 0.245, 0.35],
      [0.38, 0.99, 0.285, 0.325, 0.33],
      [0.58, 1.0, 0.22, 0.3, 0.295],
      [0.7, 0.97, 0.12, 0.175, 0.21]
    ],
    neck: [
      [0.42, 1.02, 0.175, 0.3],
      [0.62, 1.09, 0.145, 0.255],
      [0.8, 1.17, 0.122, 0.205],
      [0.9, 1.23, 0.108, 0.172]
    ],
    head: [
      0.9,
      1.31,
      1.3,
      1.0,
      [
        [0, 0.085, 0.07],
        [0.12, 0.118, 0.11],
        [0.34, 0.11, 0.12],
        [0.62, 0.08, 0.092],
        [0.84, 0.076, 0.076],
        [0.96, 0.078, 0.07],
        [1, 0.05, 0.046]
      ]
    ],
    ear: { l: 0.16, w: 0.045, a: 1.45 },
    horn: 1,
    dewlap: 1,
    mane: 0,
    tail: { y: 1.17, z: -0.8, l: 0.82, r: 0.02, tuft: 0.06, from: 0.72 },
    fl: { x: 0.16, z: 0.46, y: 0.98, k: 0.435, r: [0.135, 0.09, 0.062, 0.06, 0.04, 0.038, 0.05] },
    hl: { x: 0.165, z: -0.55, y: 1.0, k: 0.485, r: [0.185, 0.12, 0.062, 0.058, 0.042, 0.039, 0.05] },
    hoof: 0.062,
    cloven: 1,
    seat: [1.23, 0.0],
    stance: 0.32
  },
  camel: {
    h: 1.95,
    len: 1.5,
    body: [
      [-0.8, 1.42, 0.06, 0.08, 0.08],
      [-0.73, 1.43, 0.18, 0.18, 0.18],
      [-0.54, 1.45, 0.255, 0.24, 0.26],
      [-0.22, 1.44, 0.295, 0.235, 0.31],
      [0.12, 1.43, 0.305, 0.235, 0.345],
      [0.42, 1.42, 0.28, 0.265, 0.335],
      [0.62, 1.41, 0.21, 0.24, 0.27],
      [0.74, 1.39, 0.11, 0.14, 0.16]
    ],
    neck: [
      [0.52, 1.4, 0.15, 0.24],
      [0.8, 1.24, 0.115, 0.185],
      [1.06, 1.27, 0.095, 0.155],
      [1.22, 1.52, 0.08, 0.125],
      [1.25, 1.84, 0.072, 0.105]
    ],
    head: [
      1.17,
      1.93,
      1.66,
      1.88,
      [
        [0, 0.055, 0.062],
        [0.14, 0.085, 0.098],
        [0.36, 0.08, 0.092],
        [0.62, 0.062, 0.068],
        [0.86, 0.064, 0.066],
        [1, 0.04, 0.042]
      ]
    ],
    ear: { l: 0.085, w: 0.026, a: 0.55 },
    hump: [
      [-0.24, 0.36],
      [0.27, 0.34]
    ],
    beard: 1,
    mane: 0,
    tail: { y: 1.55, z: -0.8, l: 0.52, r: 0.02, tuft: 0.045, from: 0.5 },
    fl: { x: 0.165, z: 0.52, y: 1.36, k: 0.68, r: [0.125, 0.078, 0.06, 0.06, 0.038, 0.036, 0.05] },
    hl: { x: 0.17, z: -0.54, y: 1.4, k: 0.72, r: [0.175, 0.105, 0.06, 0.056, 0.04, 0.038, 0.05] },
    hoof: 0.085,
    pad: 1,
    seat: [1.72, 0.02],
    stance: 0.36
  },
  pig: {
    h: 0.66,
    len: 0.9,
    body: [
      [-0.46, 0.4, 0.04, 0.05, 0.05],
      [-0.42, 0.41, 0.125, 0.125, 0.13],
      [-0.28, 0.42, 0.18, 0.18, 0.2],
      [-0.05, 0.42, 0.2, 0.195, 0.225],
      [0.18, 0.43, 0.19, 0.195, 0.215],
      [0.34, 0.43, 0.16, 0.175, 0.18],
      [0.42, 0.43, 0.11, 0.13, 0.13]
    ],
    neck: [
      [0.26, 0.43, 0.165, 0.18],
      [0.38, 0.43, 0.145, 0.16],
      [0.46, 0.425, 0.125, 0.14]
    ],
    head: [
      0.42,
      0.45,
      0.86,
      0.315,
      [
        [0, 0.1, 0.11],
        [0.2, 0.125, 0.135],
        [0.48, 0.09, 0.095],
        [0.74, 0.06, 0.062],
        [0.94, 0.056, 0.056],
        [1, 0.054, 0.054]
      ]
    ],
    ear: { l: 0.14, w: 0.055, a: 0.95, flop: 1 },
    mane: 0.035,
    tail: { y: 0.5, z: -0.46, l: 0.2, r: 0.01, tuft: 0.012, from: 0.9, curl: 1 },
    fl: { x: 0.095, z: 0.26, y: 0.4, k: 0.185, r: [0.075, 0.055, 0.04, 0.038, 0.028, 0.026, 0.03] },
    hl: { x: 0.1, z: -0.28, y: 0.42, k: 0.2, r: [0.105, 0.072, 0.04, 0.038, 0.029, 0.027, 0.03] },
    hoof: 0.032,
    cloven: 1,
    seat: [0.6, 0],
    stance: 0.14
  },
  dog: {
    h: 0.52,
    len: 0.6,
    body: [
      [-0.33, 0.4, 0.02, 0.03, 0.03],
      [-0.3, 0.4, 0.065, 0.065, 0.07],
      [-0.18, 0.4, 0.085, 0.08, 0.085],
      [-0.02, 0.395, 0.088, 0.08, 0.1],
      [0.14, 0.395, 0.092, 0.09, 0.125],
      [0.23, 0.4, 0.072, 0.085, 0.105],
      [0.28, 0.4, 0.04, 0.05, 0.06]
    ],
    neck: [
      [0.18, 0.42, 0.062, 0.085],
      [0.25, 0.49, 0.052, 0.068],
      [0.31, 0.55, 0.046, 0.058]
    ],
    head: [
      0.28,
      0.585,
      0.505,
      0.54,
      [
        [0, 0.04, 0.045],
        [0.14, 0.056, 0.06],
        [0.36, 0.055, 0.057],
        [0.54, 0.036, 0.041],
        [0.8, 0.029, 0.033],
        [0.94, 0.023, 0.026],
        [1, 0.011, 0.013]
      ]
    ],
    ear: { l: 0.08, w: 0.027, a: 0.42 },
    mane: 0,
    tail: { y: 0.44, z: -0.32, l: 0.3, r: 0.016, tuft: 0.022, from: 0.4, up: 1 },
    fl: { x: 0.055, z: 0.17, y: 0.37, k: 0.19, r: [0.042, 0.028, 0.019, 0.018, 0.014, 0.013, 0.018] },
    hl: { x: 0.058, z: -0.22, y: 0.38, k: 0.21, r: [0.06, 0.04, 0.019, 0.018, 0.014, 0.013, 0.018] },
    hoof: 0.02,
    pad: 1,
    seat: [0.5, 0],
    stance: 0.13
  }
};
/* 关节静止位置 */
for (const k in BeastSpec) {
  const S = BeastSpec[k],
    n = S.neck[0],
    e = S.neck[S.neck.length - 1];
  S.name = k;
  S.jn = [0, n[1] + 0.01, n[0] + 0.02];
  S.jh = [0, e[1], e[0]];
  S.jt = [0, S.tail.y, S.tail.z];
  S.legL = S.fl.y;
  S.hock = S.hl.z - S.hl.k * 0.13;
}

function beastGeo(S, hi) {
  const g = new Geo(3000),
    n = NF(14, 8, 5);
  g.slot(SL.TOP).tex(TX.fur).col([1, 1, 1]);
  const ov = (z, y, rx, rt, rb, m = n) => {
    const o = [];
    for (let i = 0; i < m; i++) {
      const t = (i / m) * TAU,
        c = Math.cos(t),
        s = Math.sin(t);
      o.push([Math.sign(c) * Math.pow(Math.abs(c), 0.88) * rx, y + (s > 0 ? rt : rb) * s, z]);
    }
    return o;
  };
  let B = S.body;
  if (LV === 2) {
    // 两头各添一小圈收圆，再插值加密
    const a = B[0],
      z = B[B.length - 1],
      tip = (r, d, q) => [r[0] + d * r[2], r[1], r[2] * q, r[3] * q, r[4] * q];
    B = catmull([tip(a, -0.4, 0.35), ...B, tip(z, 0.45, 0.45)], 2);
  }
  if (!LV) B = [B[1], B[3], B[5], B[B.length - 1]];
  /* 身子在 z 处、高 y 处的半宽：肩、胯的肌肉贴着它起，再略略鼓出一点 */
  const half = (z, y) => {
    const q = S.body;
    let i = 0;
    while (i < q.length - 2 && q[i + 1][0] < z) i++;
    const t = clamp((z - q[i][0]) / (q[i + 1][0] - q[i][0]), 0, 1),
      c = q[i].map((v, k) => lerp(v, q[i + 1][k], t)),
      u = clamp((y - c[1]) / (y > c[1] ? c[3] : c[4]), -1, 1);
    return c[2] * Math.pow(1 - u * u, 0.44);
  };
  g.bone(BB.BODY);
  g.loft(
    B.map(r => ov(...r, NF(20, 8, 5))),
    true,
    3,
    true
  );
  if (S.hump)
    for (const [z, h] of S.hump) {
      const p = [];
      const m = NF(7, 4, 2);
      for (let i = 0; i <= m; i++) {
        const f = i / m,
          q = Math.pow(Math.cos(((f * PI) / 2) * 0.97), 0.72),
          o = [];
        for (let j = 0; j < n; j++) {
          const t = (j / n) * TAU,
            sh = hi ? 1 + 0.07 * Math.sin(j * 2.3 + i * 1.7) * f : 1;
          o.push([Math.cos(t) * 0.215 * q * sh, 1.52 + (h + 0.09) * f, z + 0.05 * f + Math.sin(t) * 0.27 * q * sh]);
        }
        p.push(o);
      }
      g.col([0.86, 0.84, 0.82]);
      g.loft(p, true, 2, true);
      g.col([1, 1, 1]);
    }
  // 颈
  const seg = (z0, y0, z1, y1) => {
    const l = hypot(z1 - z0, y1 - y0) || 1;
    return [(z1 - z0) / l, (y1 - y0) / l];
  };
  const N = LV === 2 ? catmull(S.neck, 2) : S.neck,
    M = N.length;
  const nr = N.map((p, i) => {
    const a = N[Math.max(0, i - 1)],
      b = N[Math.min(M - 1, i + 1)],
      [tz, ty] = seg(a[0], a[1], b[0], b[1]),
      o = [];
    for (let j = 0; j < n; j++) {
      const t = (j / n) * TAU;
      o.push([Math.cos(t) * p[2], p[1] + Math.sin(t) * p[3] * tz, p[0] - Math.sin(t) * p[3] * ty]);
    }
    return o;
  });
  if (hi) {
    // 颈根往身子里多伸一截，喇叭口似地张开，跟肩接得顺
    const a = N[0],
      b = N[1],
      [tz, ty] = seg(a[0], a[1], b[0], b[1]),
      W = half(a[0], S.body[S.body.length - 3][1]),
      ring = (d, rx, r) => {
        const o = [],
          z = a[0] + tz * d,
          y = a[1] + ty * d;
        for (let j = 0; j < n; j++) {
          const t = (j / n) * TAU;
          o.push([Math.cos(t) * rx, y + Math.sin(t) * r * tz, z - Math.sin(t) * r * ty]);
        }
        return o;
      };
    const wide = Math.max(a[2], W * 0.93);
    g.loft(
      [
        ring(-0.13 * S.h, wide, a[3] * 1.04),
        ring(-0.05 * S.h, lerp(a[2], wide, 0.8), a[3] * 1.03),
        ring(0.02 * S.h, lerp(a[2], wide, 0.42), a[3])
      ].concat(nr.slice(1)),
      true,
      0,
      true,
      null,
      i => {
        const f = (i - 2) / (M - 1);
        i < 2 ? g.bone(BB.BODY) : f < 0.4 ? g.bone(BB.NECK, BB.BODY, i === 2 ? 0.25 : f < 0.2 ? 0.45 : 0.7) : g.bone(BB.NECK);
      }
    );
  } else
    g.loft(nr, true, 0, true, null, i => {
      const f = i / (M - 1);
      f < 0.01 ? g.bone(BB.BODY) : f < 0.4 ? g.bone(BB.NECK, BB.BODY, f < 0.2 ? 0.35 : 0.65) : g.bone(BB.NECK);
    });
  // 头
  const [hz, hy, mz, my, HR] = S.head,
    [az, ay] = seg(hz, hy, mz, my),
    HL = hypot(mz - hz, my - hy);
  let hr = HR;
  if (!LV) hr = [HR[1], HR[3], HR[HR.length - 1]];
  g.bone(BB.HEAD);
  const hp = (f, up, x) => [x, hy + ay * HL * f + up * az, hz + az * HL * f - up * ay];
  g.loft(
    hr.map(p => {
      const o = [];
      for (let j = 0; j < n; j++) {
        const t = (j / n) * TAU;
        o.push(hp(p[0], Math.sin(t) * p[2] * (Math.sin(t) < 0 ? 1.06 : 1), Math.cos(t) * p[1]));
      }
      return o;
    }),
    true,
    3,
    true,
    null,
    i => g.bone(BB.HEAD)
  );
  g.bone(BB.HEAD); // 口鼻浅色/深色
  if (LV) {
    const e = HR[HR.length - 2],
      sx =
        S === BeastSpec.donkey
          ? [1.35, 1.28, 1.18]
          : S === BeastSpec.ox
            ? [0.52, 0.46, 0.42]
            : S === BeastSpec.dog
              ? [0.86, 0.82, 0.78]
              : [0.62, 0.56, 0.52];
    g.col(sx);
    const r = HR.slice(-3).map(p => {
      const o = [];
      for (let j = 0; j < n; j++) {
        const t = (j / n) * TAU;
        o.push(hp(p[0] + 0.008, Math.sin(t) * p[2] * 1.03, Math.cos(t) * p[1] * 1.03));
      }
      return o;
    });
    g.loft(r, true, 2, true);
  }
  g.slot(SL.LIT).tex(TX.plain);
  const ef = S.name === 'camel' ? 0.27 : 0.32,
    ex = HR[2][1] * 0.95;
  if (hi && S.name === 'dog') {
    g.col([0.09, 0.065, 0.05]);
    g.ball(...hp(0.985, 0.012, 0), 0.0135, 0.011, 0.013, 7, 5);
  }
  if (hi)
    for (const s of [-1, 1]) {
      g.col([0.1, 0.07, 0.05]);
      const p = hp(ef, HR[2][2] * 0.42, s * ex);
      g.ball(...p, HR[2][1] * 0.13, HR[2][1] * 0.17, HR[2][1] * 0.19, 7, 5);
      // 上眼皮
      const lid = [],
        lr = HR[2][1];
      for (let i = 0; i <= 6; i++) {
        const t = lerp(-0.25, PI + 0.2, i / 6);
        lid.push(
          hp(ef - (Math.cos(t) * lr * 0.27) / HL, HR[2][2] * 0.42 + Math.sin(t) * lr * 0.16, s * (ex + lr * (0.03 + 0.07 * Math.sin(t))))
        );
      }
      g.slot(SL.TOP).tex(TX.fur).col([0.74, 0.7, 0.67]);
      g.tube(
        lid,
        [0.02, 0.05, 0.065, 0.07, 0.065, 0.05, 0.02].map(v => v * lr),
        5,
        3
      );
      g.slot(SL.LIT).tex(TX.plain);
      g.col([0.08, 0.055, 0.04]);
      const q = hp(0.965, HR[HR.length - 2][2] * 0.3, s * HR[HR.length - 2][1] * 0.6);
      g.ball(...q, HR[2][1] * 0.13, HR[2][1] * 0.09, HR[2][1] * 0.13, 6, 4);
      const a = hp(0.9, -HR[HR.length - 2][2] * 0.42, s * HR[HR.length - 2][1] * 0.98),
        b = hp(0.72, -HR[HR.length - 2][2] * 0.5, s * HR[HR.length - 3][1] * 1.0);
      g.rod(a, b, 0.004, 0.003, 3);
    }
  // 耳
  {
    const E = S.ear,
      m = NF(7, 5, 3);
    g.slot(SL.TOP).tex(TX.fur).col([0.92, 0.9, 0.88]);
    for (const s of [-1, 1]) {
      const b = hp(0.07, HR[1][2] * 0.82, s * HR[1][1] * 0.62);
      const d = E.flop ? [s * Math.sin(E.a), 0.15, 0.75] : [s * Math.sin(E.a), Math.cos(E.a), E.a > 1 ? -0.1 : -0.12];
      const l = Math.hypot(...d);
      const P = [];
      for (let i = 0; i <= m - 1; i++) {
        const f = i / (m - 1),
          w = E.w * Math.sin(Math.min(1, f * 1.15 + 0.18) * PI) * 1.0 + 0.004,
          dr = E.flop ? -0.55 * E.l * f * f : 0;
        const c = [b[0] + (d[0] / l) * E.l * f, b[1] + (d[1] / l) * E.l * f + dr, b[2] + (d[2] / l) * E.l * f];
        const sd = Math.abs(d[1]) > 0.5 ? [1, 0, 0] : [0, 0.25, 1];
        P.push([
          [c[0] - sd[0] * w, c[1] - sd[1] * w, c[2] - sd[2] * w],
          [c[0] + sd[0] * 0.0, c[1], c[2] - (Math.abs(d[1]) > 0.5 ? w * 1.5 : 0) - 0.002],
          [c[0] + sd[0] * w, c[1] + sd[1] * w, c[2] + sd[2] * w]
        ]);
      }
      g.loft(P, false, 0, false);
      g.col([0.62, 0.56, 0.52]);
      g.loft(
        P.map(r => r.map(q => [q[0], q[1], q[2] + 0.003])),
        false,
        0,
        true
      );
      g.col([0.92, 0.9, 0.88]);
    }
  }
  if (S.horn) {
    g.slot(SL.LIT).tex(TX.plain);
    for (const s of [-1, 1]) {
      const b = hp(0.02, HR[0][2] * 0.9, s * 0.07);
      const P = [
        [0, 0, 0],
        [0.1, 0.02, 0.0],
        [0.19, 0.065, 0.015],
        [0.235, 0.15, 0.05],
        [0.215, 0.235, 0.1]
      ].map(q => [b[0] + s * q[0], b[1] + q[1], b[2] + q[2]]);
      g.col([0.5, 0.43, 0.33]);
      g.tube(LV ? P : [P[0], P[2], P[4]], LV ? [0.034, 0.031, 0.025, 0.016, 0.004] : [0.034, 0.025, 0.005], NF(8, 5, 3), 2);
    }
  }
  /* 颈下垂皮（牛）与颈毛（驼）：沿颈底线挂一片 */
  const under = (u0, u1, drop, c, bw) => {
    g.slot(SL.TOP).tex(TX.fur).col(c);
    const K = NF(9, 5, 3);
    for (const f of [1, -1]) {
      const P = [];
      for (let i = 0; i <= K; i++) {
        const u = lerp(u0, u1, i / K),
          x = u * (M - 1),
          q = Math.min(M - 2, Math.floor(x)),
          t = x - q,
          A = nr[q],
          Bq = nr[q + 1],
          j = Math.round(n * 0.75) % n,
          y = lerp(A[j][1], Bq[j][1], t),
          z = lerp(A[j][2], Bq[j][2], t),
          d = drop(i / K);
        P.push([
          [f * 0.032, y + 0.03, z - 0.012],
          [f * 0.018, y - d * 0.55, z - 0.014],
          [f * 0.002, y - d, z - 0.016]
        ]);
      }
      g.loft(P, false, 0, f > 0, null, i => bw(i / K));
    }
  };
  if (S.dewlap && LV)
    under(
      0.04,
      0.97,
      u => 0.03 + 0.2 * Math.sin((1 - u * 0.9) * PI * 0.6) * sstep(-0.12, 0.3, u),
      [0.94, 0.92, 0.9],
      u => g.bone(BB.NECK, BB.BODY, clamp(u * 1.25, 0, 1))
    );
  // 鬃
  if (S.mane) {
    g.slot(SL.BOT).tex(TX.fur).col([1, 1, 1]);
    const top = f => {
      const x = f * (M - 1),
        i = Math.min(M - 2, Math.floor(x)),
        t = x - i,
        a = nr[i],
        b = nr[i + 1],
        q = Math.round(n / 4);
      const jj = q % n;
      return [0, lerp(a[jj][1], b[jj][1], t), lerp(a[jj][2], b[jj][2], t)];
    };
    const w = S.mane;
    g.bone(BB.NECK);
    if (w > 0.1) {
      // 马的长鬃：从顶脊披向两边，近鬐甲处渐短，边上一绺一绺
      const k = NF(18, 6, 3),
        len = u => w * lerp(0.35, 1.3, sstep(0, 0.34, u)) * lerp(1, 0.8, sstep(0.82, 1, u));
      for (const sd of [1, -1]) {
        const P = [];
        for (let i = 0; i <= k; i++) {
          const u = i / k,
            f = 0.1 + u * 0.9,
            p = top(f),
            d = len(u) * (1 + 0.06 * Math.sin(i * 2.3 + sd) + 0.05 * Math.sin(i * 4.9));
          P.push([
            [0, p[1] + 0.024, p[2] - 0.01],
            [sd * 0.05, p[1] + 0.005, p[2] - 0.01],
            [sd * (0.086 + 0.02 * f), p[1] - d * 0.44, p[2] + 0.018],
            [sd * 0.084, p[1] - d, p[2] + 0.032]
          ]);
        }
        g.loft(P, false, 0, sd < 0);
        g.loft(P, false, 0, sd > 0);
        if (hi) {
          // 一绺压一绺，宽窄长短都不齐
          const R = new RNG(sd > 0 ? 71 : 72);
          for (let u = 0; u < 0.99; ) {
            const a = u,
              b = Math.min(1, u + R.r(0.05, 0.095)),
              e = R.r(1.1, 1.4),
              sw = R.r(-0.02, 0.035),
              at = (t, v, o) => {
                const q = clamp(lerp(a - 0.014, b + 0.014, t), 0, 1),
                  p = top(0.1 + q * 0.9);
                return [sd * (0.088 + o), p[1] - len(q) * v, p[2] + lerp(0.018, 0.034, (v - 0.44) / 0.56) + sw * Math.max(0, v - 0.8)];
              },
              L = [
                [0.5, 1],
                [0.85, 1],
                [1, 0.88],
                [lerp(1, e, 0.5), 0.56],
                [lerp(1, e, 0.85), 0.24],
                [e, 0.03]
              ].map(([v, q]) => [at(0.5 - q / 2, v, 0), at(0.5, v, 0.009 * q), at(0.5 + q / 2, v, 0)]);
            g.loft(L, false, 0, sd < 0);
            g.loft(L, false, 0, sd > 0);
            u = b;
          }
        }
      }
    } else {
      const k = NF(9, 5, 3),
        P = [];
      for (let i = 0; i <= k; i++) {
        const p = top(0.06 + (i / k) * 0.94),
          j = i % 2 ? 0.82 : 1.08;
        P.push([
          [-0.012, p[1] - 0.012, p[2]],
          [0, p[1] + w * j, p[2] - w * 0.4],
          [0.012, p[1] - 0.012, p[2]]
        ]);
      }
      g.loft(P, false, 0, true);
      g.loft(P, false, 0, false);
    }
    if (w > 0.1 && LV) {
      g.bone(BB.HEAD);
      const p = hp(0.03, HR[1][2] * 1.02, 0),
        q = hp(0.3, HR[2][2] * 1.02, 0);
      g.loft(
        [
          [
            [-0.03, p[1], p[2]],
            [0, p[1] + 0.02, p[2]],
            [0.03, p[1], p[2]]
          ],
          [
            [-0.035, q[1], q[2]],
            [0, q[1] + 0.015, q[2]],
            [0.035, q[1], q[2]]
          ]
        ],
        false,
        0,
        false
      );
    }
  }
  if (S.beard && LV)
    under(
      0.22,
      1,
      u => 0.1 + 0.09 * Math.abs(Math.sin(u * 17)),
      [0.72, 0.68, 0.64],
      () => g.bone(BB.NECK)
    );
  // 尾
  {
    const T = S.tail,
      P = [],
      R = [],
      k = NF(9, 5, 3);
    g.slot(SL.TOP).tex(TX.fur).col([0.95, 0.93, 0.92]).bone(BB.TAIL);
    for (let i = 0; i <= k; i++) {
      const f = i / k;
      if (T.up) {
        const q = T.l / 0.3;
        P.push([0, T.y + 0.215 * q * Math.pow(Math.sin((f * PI) / 2), 1.1), T.z + q * (0.05 * f * f - 0.085 * Math.sin(f * PI * 0.8))]);
      } else if (T.curl) P.push([Math.sin(f * 7) * 0.025, T.y - f * 0.06 + Math.cos(f * 7) * 0.025, T.z - f * T.l * 0.5]);
      else P.push([0, T.y - Math.pow(f, 1.3) * T.l, T.z - Math.sin((Math.min(1, f * 1.8) * PI) / 2) * T.r * 3.2 - 0.02 * f]);
      R.push(
        f < T.from ? T.r * (1 - f * 0.4) : T.r * 0.7 + (T.tuft - T.r * 0.7) * Math.sin(((f - T.from) / (1 - T.from)) * PI * 0.86 + 0.12)
      );
    }
    const cut = clamp(Math.ceil(T.from * k), 1, k - 1);
    if (!T.curl) {
      // 梢头收尖
      const e = P[k],
        r = R[k];
      const dn = T.up ? [0.2, 0.9] : [-1, 0]; // 卷尾的梢朝前，别的朝下
      if (LV) {
        P.push([0, e[1] + dn[0] * r * 1.1, e[2] + dn[1] * r * 1.1]);
        R.push(r * 0.62);
      }
      P.push([0, e[1] + dn[0] * r * 2.4, e[2] + dn[1] * r * 2.4 + 0.004]);
      R.push(0.003);
    }
    g.tube(P.slice(0, cut + 1), R.slice(0, cut + 1), NF(6, 4, 3), 1);
    g.slot(T.up || T.curl ? SL.TOP : SL.BOT);
    g.tube(P.slice(cut), R.slice(cut), NF(9, 5, 3), 3);
    if (hi && T.tuft > 0.09)
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + 0.3,
          l = 0.02 + 0.075 * Math.abs(Math.sin(i * 2.7)),
          at = (u, q) => {
            const x = u * k,
              m = Math.min(k - 1, Math.floor(x)),
              t = x - m,
              r = lerp(R[m], R[m + 1], t) * q;
            return [Math.cos(a) * r, lerp(P[m][1], P[m + 1][1], t), lerp(P[m][2], P[m + 1][2], t) + Math.sin(a) * r];
          },
          e = at(1, 1.0);
        g.tube(
          [at(0.3, 0.8), at(0.55, 0.93), at(0.8, 0.96), e, [e[0] * 0.8, e[1] - l - 0.02, e[2]]],
          [0.012, 0.022, 0.024, 0.016, 0.002],
          4,
          0
        );
      }
  }
  // 腿
  const leg = (L, b, s, hind) => {
    const m = NF(12, 5, 4),
      r = L.r,
      x = L.x * s,
      fx = x * 0.94,
      H = S.hoof,
      hh = S.pad ? H * 0.55 : H * 1.25,
      hk = hind ? S.hock : L.z,
      fz = hind ? S.hock + 0.02 * S.h : L.z;
    const R = (cx, y, z, rx, rz) => {
      const o = [];
      for (let i = 0; i < m; i++) {
        const t = (i / m) * TAU;
        o.push([cx + Math.cos(t) * rx, y, z + Math.sin(t) * rz]);
      }
      return o;
    };
    // 一圈一行：左右、高、前后、横半径、纵半径、骨（-1 身，0 大腿，1 小腿，小数是两根掺着）
    const T = [
      hind
        ? [x * 0.98, lerp(L.y, L.k, 0.3), L.z + 0.045 * S.h, r[0] * 0.72, r[0] * 1.08, 0]
        : [x * 0.98, lerp(L.y, L.k, 0.34), L.z + 0.005, r[0] * 0.7, r[0] * 0.98, 0],
      hind
        ? [x, lerp(L.y, L.k, 0.66), lerp(L.z + 0.03 * S.h, hk, 0.55), r[1] * 0.78, r[1] * 0.95, 0]
        : [x, lerp(L.y, L.k, 0.68), L.z + 0.004, r[1] * 0.86, r[1], 0],
      [fx, L.k, hk, r[2], r[2] * (hind ? 1.18 : 1.08), 0.5],
      [fx, L.k * 0.8, hk + (fz - hk) * 0.2, r[4] * 1.12, r[4] * 1.2, 1],
      [fx, L.k * 0.45, lerp(hk, fz, 0.6), r[5], r[5] * 1.1, 1],
      [fx, hh + H, fz, r[6], r[6] * 1.08, 1],
      [fx, hh, fz + H * 0.35, H * 0.74, H * 0.84, 1]
    ];
    const root = hind
      ? [x * 0.72, L.y + 0.02 * S.h, L.z + 0.02 * S.h, r[0] * 0.62, r[0] * 1.05, -0.65]
      : [x * 0.75, L.y + 0.02 * S.h, L.z, r[0] * 0.62, r[0] * 1.18, -0.65];
    let q = LV ? [root, ...T] : [root, T[0], T[2], T[4], T[6]];
    if (hi) {
      // 肩胛与后胯：贴着身子起，往下渐渐鼓出，接到腿上
      const up = hind
        ? [
            [0.14, 0.025, 0.6, 0.25, -0.012, -1],
            [0.085, 0.015, 0.95, 0.55, 0.003, -0.86],
            [0.01, 0.02, 1.12, 0.75, 0.01, -0.65]
          ]
        : [
            [0.16, -0.05, 0.75, 0.25, -0.012, -1],
            [0.1, -0.03, 1.2, 0.6, 0.006, -0.86],
            [0.02, -0.008, 1.3, 0.8, 0.011, -0.65]
          ];
      q = catmull(
        up
          .map(([dy, dz, rz, rx, e, w]) => {
            const y = L.y + dy * S.h,
              z = L.z + dz * S.h;
            return [s * Math.max(0.01, half(z, y) + e * S.h - r[0] * rx), y, z, r[0] * rx, r[0] * rz, w];
          })
          .concat(T),
        2
      );
    }
    g.slot(SL.TOP).tex(TX.fur).col([1, 1, 1]);
    g.loft(
      q.map(a => R(...a)),
      true,
      0,
      true,
      null,
      i => {
        const w = clamp(q[i][5], -1, 1);
        w < 0 ? g.bone(b, BB.BODY, 1 + w) : g.bone(b, b + 1, 1 - w);
      }
    );
    g.bone(b + 1);
    if (S.name === 'dog') {
      g.col([0.9, 0.88, 0.86]);
      g.loft(
        [
          R(fx, 0, fz + H * 0.6, H * 0.98, H * 1.4),
          R(fx, hh * 0.9, fz + H * 0.55, H * 0.95, H * 1.3),
          R(fx, hh * 1.8, fz + H * 0.2, H * 0.72, H * 0.8)
        ],
        true,
        3,
        true
      );
    } else if (S.pad) {
      g.col([0.72, 0.66, 0.6]);
      g.loft(
        [
          R(fx, 0, fz + H * 0.3, H * 0.92, H * 1.1),
          R(fx, hh * 0.7, fz + H * 0.28, H * 0.9, H * 1.05),
          R(fx, hh * 1.3, fz + H * 0.2, H * 0.66, H * 0.74)
        ],
        true,
        3,
        true
      );
    } else {
      g.slot(SL.LIT).tex(TX.plain).col([0.21, 0.165, 0.125]);
      if (S.cloven && hi)
        for (const c of [-1, 1])
          g.loft(
            [R(fx + c * H * 0.46, 0, fz + H * 0.52, H * 0.47, H * 1.08), R(fx + c * H * 0.4, hh, fz + H * 0.32, H * 0.4, H * 0.8)],
            true,
            3,
            true
          );
      else g.loft([R(fx, 0, fz + H * 0.5, H, H * 1.08), R(fx, hh, fz + H * 0.32, H * 0.8, H * 0.86)], true, 3, true);
    }
  };
  leg(S.fl, BB.LF, 1, false);
  leg(S.fl, BB.RF, -1, false);
  leg(S.hl, BB.LH, 1, true);
  leg(S.hl, BB.RH, -1, true);
  return g;
}

/* ---------------- 鞍具与驮货（都在 0 号骨） ---------------- */
const Load = {
  _girth(g, S, z, w = 0.035, c = [0.3, 0.21, 0.14]) {
    const r = S.body[4],
      n = NF(16, 9, 6),
      o = k => {
        const p = [];
        for (let i = 0; i < n; i++) {
          const t = (i / n) * TAU;
          p.push([Math.cos(t) * r[2] * k, r[1] + Math.sin(t) * (Math.sin(t) > 0 ? r[3] : r[4]) * k, 0]);
        }
        return p;
      };
    g.slot(SL.LIT).tex(TX.plain).col(c);
    const a = o(1.05);
    g.loft([a.map(p => [p[0], p[1], z - w]), a.map(p => [p[0], p[1], z + w])], true, 0, true);
  },
  /* 背上搭着的毡垫 */
  _pad(g, S, z0, z1, drop, c, slot = SL.LIT, k = 1.07, flare = 0) {
    const n = NF(12, 7, 5);
    g.slot(slot).tex(TX.cloth).col(c);
    const r = S.body[3],
      q = S.body[4];
    const f = (u, v) => {
      const t = PI * (0.5 + (u - 0.5) * (1 + drop)),
        K = k * (1 + flare * (1 - v) ** 3), // 后沿略张，盖住胯
        rx = ((r[2] + q[2]) / 2) * K,
        ry = r[3] * K;
      const s = Math.sin(t);
      return [Math.cos(t) * rx * (s < 0 ? 1.02 : 1), (r[1] + q[1]) / 2 + (s > 0 ? ry * s : r[4] * 0.9 * s), lerp(z0, z1, v)];
    };
    g.surf(n, flare && LV === 2 ? 5 : 2, f, true, [1, 0.8]);
  },
  /* 身子表面上的一点：z 处、离脊背 a 弧度（正数在左边），再往外 o */
  _skin(S, z, a, o) {
    const q = S.body;
    let i = 0;
    while (i < q.length - 2 && q[i + 1][0] < z) i++;
    const t = clamp((z - q[i][0]) / (q[i + 1][0] - q[i][0]), 0, 1),
      c = q[i].map((v, k) => lerp(v, q[i + 1][k], t)),
      x = Math.sin(a),
      y = Math.cos(a);
    return [Math.sign(x) * Math.pow(Math.abs(x), 0.88) * (c[2] + o), c[1] + (y > 0 ? c[3] + o : c[4] + o) * y, z];
  },
  _bridle(g, S) {
    const [hz, hy, mz, my, HR] = S.head,
      L = hypot(mz - hz, my - hy),
      az = (mz - hz) / L,
      ay = (my - hy) / L;
    const ring = (f, rx, ry, w) => {
      const n = NF(12, 7, 5),
        mk = d => {
          const o = [];
          for (let j = 0; j < n; j++) {
            const t = (j / n) * TAU,
              up = Math.sin(t) * ry;
            o.push([Math.cos(t) * rx, hy + ay * (L * f + d) + up * az, hz + az * (L * f + d) - up * ay]);
          }
          return o;
        };
      g.loft([mk(-w), mk(w)], true, 0, true);
    };
    g.bone(BB.HEAD).slot(SL.LIT).tex(TX.plain).col([0.28, 0.18, 0.12]);
    ring(0.7, (0.068 * S.h) / 1.25, (0.08 * S.h) / 1.25, 0.009);
    ring(0.1, (0.088 * S.h) / 1.3, (0.124 * S.h) / 1.3, 0.009);
    for (const s of [-1, 1]) {
      const a = (f, u) => [(s * 0.083 * S.h) / 1.3, hy + ay * L * f + u * az, hz + az * L * f - u * ay];
      g.rod(a(0.12, 0.02), a(0.7, 0.0), 0.007, 0.007, 3, 0);
    }
    g.bone(BB.BODY);
  },
  /* on：骑者的身量，镫垫在他脚下；空鞍的镫直垂 */
  saddle(S, hi, on) {
    const g = new Geo(900);
    g.bone(0);
    this._pad(g, S, -0.36 * S.len, 0.22 * S.len, 0.55, [0.92, 0.92, 0.92], SL.ACC, 1.06, 0.075);
    this._pad(g, S, -0.26 * S.len, 0.16 * S.len, 0.3, [0.4, 0.27, 0.18], SL.LIT, 1.1, 0.035);
    this._girth(g, S, 0.02, 0.028);
    const y = S.body[3][1] + S.body[3][3];
    g.slot(SL.LIT).tex(TX.wood).col([0.38, 0.25, 0.16]);
    const w = S.body[3][2];
    g.surf(
      6,
      5,
      (u, v) => {
        const x = (u - 0.5) * 2,
          z = lerp(-0.27, 0.2, v) * S.len,
          e = Math.pow(Math.abs(v - 0.52) * 2, 3);
        return [x * w * 0.74, y + 0.05 + e * 0.1 - x * x * 0.1, z];
      },
      true,
      [0.5, 0.6]
    );
    if (LV) {
      const fx = on ? 0.4 * on : w * 1.2,
        fy = on ? S.seat[0] - 0.61 * on : y - (0.56 * S.h) / 1.45,
        fz = on ? S.seat[1] + 0.335 * on : 0.1;
      for (const s of [-1, 1]) {
        g.tex(TX.plain).col([0.28, 0.19, 0.12]);
        g.beam(s * (w * 1.02), y - 0.06, 0.06, s * (fx - 0.01), fy + 0.12, fz - 0.03, 0.02, 0.05);
        g.col([0.44, 0.38, 0.3]);
        g.box(s * fx, fy, fz, 0.12, 0.018, 0.11);
        for (const e of [-1, 1]) g.beam(s * fx + e * 0.054, fy + 0.005, fz, s * (fx - 0.01) + e * 0.02, fy + 0.13, fz - 0.03, 0.012, 0.03);
      }
      if (hi) {
        // 后鞦、攀胸：贴着皮肉走的皮带，垂几个穗子
        const L = S.len / 1.36,
          H = S.h / 1.45;
        g.col([0.5, 0.27, 0.18]);
        for (const s of [-1, 1]) {
          const k = (z, a, o) => this._skin(S, z * L, s * a, o * H),
            r = [k(-0.44, 1.12, 0.026), k(-0.53, 1.0, 0.026), k(-0.62, 0.78, 0.022), k(-0.7, 0.48, 0.016), k(-0.765, 0.12, 0.014)],
            f = [k(0.2, 1.36, 0.035), k(0.34, 1.42, 0.03), k(0.48, 1.5, 0.032), k(0.59, 1.52, 0.034), k(0.665, 1.5, 0.03)];
          f.push([s * 0.05 * H, f[4][1] - 0.012, f[4][2] + 0.052 * H], [0, f[4][1] - 0.014, f[4][2] + 0.058 * H]);
          g.tube(r, 0.0105 * H, 4, 3);
          g.tube(f, 0.0105 * H, 4, 3);
          for (const [p, e] of [
            [r[1], 0.034],
            [r[2], 0.03],
            [f[1], 0.03],
            [f[3], 0.032]
          ])
            g.ball(p[0] + s * 0.006, p[1] - e * H, p[2], 0.012 * H, 0.032 * H, 0.012 * H, 5, 4);
        }
      }
    }
    this._bridle(g, S);
    return g;
  },
  mount(S, hi, on = 1) {
    return this.saddle(S, hi, on);
  },
  /* 炭篓：两侧大编筐 */
  panniers(S, hi, c = [0.24, 0.2, 0.165]) {
    const g = new Geo(900);
    g.bone(0);
    const w = S.body[3][2],
      y = S.body[3][1] + S.body[3][3];
    this._pad(g, S, -0.3, 0.2, 0.2, [0.62, 0.52, 0.38]);
    this._girth(g, S, -0.05, 0.02);
    g.slot(SL.LIT);
    for (const s of [-1, 1]) {
      g.push()
        .tr(s * (w + 0.165), y - 0.46, -0.05)
        .sc(0.78, 1, 1.12);
      Prop._basket(g, false, 0, 0, 0, 0.225, 0.46, c);
      g.pop();
    }
    g.tex(TX.wood).col([0.45, 0.32, 0.2]);
    for (const z of [-0.22, 0.12])
      g.tube(
        [
          [-w - 0.15, y - 0.02, z],
          [-w * 0.5, y + 0.05, z],
          [0, y + 0.07, z],
          [w * 0.5, y + 0.05, z],
          [w + 0.15, y - 0.02, z]
        ],
        0.016,
        NF(5, 4, 3),
        3
      );
    if (hi) {
      const R = new RNG(4);
      g.tex(TX.bark).col([0.19, 0.16, 0.135]);
      for (const s of [-1, 1])
        for (let i = 0; i < 7; i++) {
          const a = R.f() * TAU;
          g.rod(
            [s * (w + 0.165) + Math.cos(a) * 0.08, y + 0.02, -0.05 + Math.sin(a) * 0.15],
            [s * (w + 0.165) + Math.cos(a + 0.6) * 0.12, y + R.r(0.08, 0.15), -0.05 + Math.sin(a + 0.4) * 0.2],
            0.024,
            0.021,
            5
          );
        }
    }
    return g;
  },
  /* 货包：两侧长包加顶包 */
  bales(S, hi) {
    const g = new Geo(1200);
    g.bone(0);
    const w = S.body[3][2],
      y = S.body[3][1] + S.body[3][3],
      cam = S.name === 'camel',
      L = S.len;
    this._pad(g, S, -0.4 * L, 0.3 * L, 0.15, [0.55, 0.38, 0.27]);
    g.slot(SL.LIT);
    const n = NF(10, 7, 5);
    const bag = (x, yy, z, rx, ry, l, c) => {
      g.tex(TX.cloth).col(c);
      const rg = (zz, k) => {
        const o = [];
        for (let i = 0; i < n; i++) {
          const t = (i / n) * TAU,
            cc = Math.cos(t),
            ss = Math.sin(t);
          o.push([
            x + Math.sign(cc) * Math.pow(Math.abs(cc), 0.6) * rx * k,
            yy + Math.sign(ss) * Math.pow(Math.abs(ss), 0.6) * ry * k,
            z + zz
          ]);
        }
        return o;
      };
      g.loft([rg(-l, 0.55), rg(-l * 0.9, 0.92), rg(0, 1.04), rg(l * 0.9, 0.92), rg(l, 0.55)], true, 3, true);
      if (LV) {
        g.tex(TX.plain).col(ROPEC);
        for (const f of [-0.55, 0.0, 0.55]) g.loft([rg(f * l - 0.012, 1.05), rg(f * l + 0.012, 1.05)], true, 0, true);
      }
    };
    const k = S.h / 1.1;
    for (const s of [-1, 1]) {
      bag(s * (w + 0.14 * k), y - 0.22 * k, -0.02 * L, 0.135 * k, 0.2 * k, 0.4 * L, [0.72, 0.62, 0.46]);
      if (cam) bag(s * (w + 0.1), y + 0.1, -0.02, 0.13, 0.11, 0.44, [0.6, 0.47, 0.33]);
    }
    if (!cam) bag(0, y + 0.13 * k, -0.02, w * 1.15, 0.1 * k, 0.3 * L, [0.64, 0.52, 0.37]);
    return g;
  },
  /* 柴捆 */
  firewood(S, hi) {
    const g = new Geo(2000),
      R = new RNG(9);
    g.bone(0);
    const w = S.body[3][2],
      y = S.body[3][1] + S.body[3][3];
    this._pad(g, S, -0.25, 0.2, 0.1, [0.6, 0.5, 0.36]);
    g.slot(SL.LIT).tex(TX.bark);
    const n = NF(46, 16, 6);
    for (let i = 0; i < n; i++) {
      const s = i & 1 ? 1 : -1,
        a = R.f() * TAU,
        q = Math.sqrt(R.f()),
        cx = s * (w + 0.16) + Math.cos(a) * q * 0.15,
        cy = y - 0.1 + Math.sin(a) * q * 0.24,
        l = R.r(0.55, 0.78),
        r = LV ? R.r(0.013, 0.024) : 0.07;
      g.col([0.47, 0.355, 0.235], R.r(0.72, 1.25));
      const b = [cx + R.r(-0.05, 0.05), cy + R.r(-0.04, 0.06), 0.02 + l];
      g.rod([cx, cy, 0.02 - l], b, r, r * 0.7, NF(5, 4, 3), 1);
      if (hi && R.chance(0.5)) {
        g.rod(b, [b[0] + R.r(-0.12, 0.12), b[1] + R.r(0, 0.16), b[2] + R.r(0.05, 0.2)], r * 0.55, r * 0.2, 3, 0);
      }
    }
    g.tex(TX.plain).col(ROPEC);
    for (const z of [-0.28, 0.3])
      g.tube(
        [
          [-w - 0.34, y - 0.1, z],
          [-w - 0.18, y + 0.17, z],
          [0, y + 0.06, z],
          [w + 0.18, y + 0.17, z],
          [w + 0.34, y - 0.1, z],
          [w + 0.16, y - 0.35, z],
          [w * 0.9, y - 0.1, z]
        ],
        0.012,
        NF(4, 3, 3),
        0
      );
    return g;
  },
  /* 轭与挽绳 */
  yoke(S, hi) {
    const g = new Geo(300);
    const p = S.neck[1];
    g.bone(BB.NECK, BB.BODY, 0.55).slot(SL.LIT).tex(TX.wood).col([0.48, 0.34, 0.21]);
    const y = p[1] + p[3] * 0.8,
      z = p[0] - 0.1;
    g.tube(
      [
        [-0.34, y - 0.2, z],
        [-0.22, y - 0.02, z],
        [0, y + 0.06, z],
        [0.22, y - 0.02, z],
        [0.34, y - 0.2, z]
      ],
      0.034,
      NF(7, 5, 3),
      3
    );
    if (LV) {
      g.tex(TX.plain).col([0.36, 0.25, 0.16]);
      g.tube(
        [
          [-0.24, y - 0.05, z],
          [-0.2, y - 0.32, z + 0.03],
          [0, y - 0.52, z + 0.04],
          [0.2, y - 0.32, z + 0.03],
          [0.24, y - 0.05, z]
        ],
        0.015,
        4,
        0
      );
    }
    this._bridle(g, S);
    return g;
  },
  /* 车套：颈圈 + 背鞍 */
  harness(S, hi) {
    const g = new Geo(400);
    const p = S.neck[1],
      n = NF(12, 7, 5);
    g.bone(BB.NECK, BB.BODY, 0.4).slot(SL.LIT).tex(TX.cloth).col([0.45, 0.3, 0.2]);
    const o = [],
      c = [0, p[1] - 0.01, p[0] - 0.05];
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * TAU;
      o.push([Math.cos(t) * p[2] * 1.28, c[1] + Math.sin(t) * p[3] * 1.1, c[2] - Math.sin(t) * p[3] * 0.55]);
    }
    g.tube(o, (0.034 * S.h) / 1.2, NF(6, 4, 3), 0);
    g.bone(0);
    if (LV) {
      // 套绳：从夹板顺着两肋往后
      const b = S.body[4];
      g.tex(TX.plain).col([0.62, 0.5, 0.33]);
      for (const s of [-1, 1])
        g.tube(
          [
            [s * p[2] * 1.25, c[1] - 0.03, c[2]],
            [s * S.body[5][2] * 1.03, lerp(c[1], b[1], 0.55), lerp(c[2], 0, 0.45)],
            [s * b[2] * 1.08, b[1], -0.02]
          ],
          0.012,
          4,
          2
        );
      g.tex(TX.cloth);
    }
    this._pad(g, S, -0.1, 0.12, 0.25, [0.5, 0.36, 0.25]);
    this._girth(g, S, 0.01, 0.022);
    this._bridle(g, S);
    return g;
  },
  halter(S, hi) {
    const g = new Geo(200);
    this._bridle(g, S);
    return g;
  }
};
const BeastTint = {
  donkey: [
    [0.52, 0.475, 0.42],
    [0.6, 0.54, 0.46],
    [0.44, 0.395, 0.345],
    [0.56, 0.48, 0.385]
  ],
  horse: [
    [0.8, 0.74, 0.62],
    [0.6, 0.45, 0.31],
    [0.46, 0.35, 0.26],
    [0.7, 0.62, 0.5]
  ],
  mule: [
    [0.5, 0.41, 0.32],
    [0.42, 0.35, 0.285]
  ],
  ox: [
    [0.66, 0.5, 0.32],
    [0.58, 0.43, 0.275],
    [0.46, 0.4, 0.335],
    [0.7, 0.55, 0.37]
  ],
  camel: [
    [0.7, 0.555, 0.37],
    [0.645, 0.5, 0.33]
  ],
  pig: [
    [0.36, 0.325, 0.29],
    [0.42, 0.375, 0.33],
    [0.62, 0.52, 0.42]
  ],
  dog: [
    [0.7, 0.58, 0.42],
    [0.45, 0.37, 0.29],
    [0.78, 0.71, 0.58]
  ]
};
function defineBeastPools() {
  for (const k in BeastSpec)
    Pools.def(
      'a_' + k,
      lod3(hi => beastGeo(BeastSpec[k], hi)),
      12
    );
  const L = (a, b, ...x) =>
    Pools.def(
      'l_' + a + '_' + b,
      lod3(hi => Load[b](BeastSpec[a], hi, ...x)),
      8
    );
  L('donkey', 'saddle');
  L('donkey', 'mount', 0.94);
  L('donkey', 'panniers');
  L('donkey', 'bales');
  L('donkey', 'firewood');
  L('donkey', 'harness');
  L('donkey', 'halter');
  L('horse', 'saddle');
  L('horse', 'mount');
  L('horse', 'harness');
  L('horse', 'halter');
  L('ox', 'yoke');
  L('ox', 'halter');
  L('camel', 'bales');
  L('camel', 'halter');
  L('horse', 'bales');
}
function mkBeast(R, kind, o = {}) {
  const S = BeastSpec[kind],
    b = {
      id: PID++,
      kind: 'beast',
      sp0: kind,
      S,
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      sp: 0,
      ph: R.f() * TAU,
      t: R.f() * 60,
      sd: R.f(),
      act: 'stand',
      sc: R.r(0.96, 1.04),
      r: S.len * 0.42,
      hw: S.body[3][2],
      load: [],
      hd: 0
    };
  Object.assign(b, o);
  const T = BeastTint[o.tint || kind],
    a = varyc(R.pick(T), R, 0.07);
  b.c0 = c8(a);
  b.c1 = c8(kind === 'horse' && a[0] > 0.7 && R.chance(0.5) ? shade(a, 0.82) : shade(a, 0.42));
  b.c2 = c8(
    varyc(
      R.pick([
        [0.6, 0.34, 0.24],
        [0.46, 0.44, 0.38],
        [0.7, 0.58, 0.4],
        [0.4, 0.3, 0.22]
      ]),
      R,
      0.08
    )
  );
  b.c3 = WHITE8;
  b.pools = [Pools.map.get('a_' + kind)].concat(
    [].concat(b.load).map(l => {
      const p = Pools.map.get('l_' + kind + '_' + l);
      if (!p) throw new Error('load ' + kind + l);
      return p;
    })
  );
  return b;
}
const gaitB = v => Math.min(0.4, 0.15 + 0.17 * v),
  strideB = (S, v) => 2 * S.fl.y * Math.sin(gaitB(v)) * 0.98; // 半周期走过的长度
/* 四足步态：左后→左前→右后→右前；静止时轻摆头尾 */
function poseBeast(b) {
  const S = b.S,
    m = PM,
    v = b.sp,
    w = clamp(v / 0.25, 0, 1),
    A = gaitB(v) * w;
  const t = b.t,
    sd = b.sd * 20;
  m[0] = m[5] = m[10] = 1;
  m[1] = m[2] = m[3] = m[4] = m[6] = m[7] = m[8] = m[9] = m[11] = 0;
  const lie = b.act === 'lie',
    graze = b.act === 'graze' || b.act === 'drink',
    run = b.act === 'run';
  let nod = 0.035 * Math.sin(b.ph * 2 + 0.6) * w,
    nk = 0,
    hd = 0,
    ny = 0;
  if (graze) {
    const k = 0.94 + 0.06 * Math.sin(t * 1.3 + sd);
    nk = (S.name === 'camel' ? 0.5 : S.name === 'pig' ? 0.35 : S.name === 'ox' ? 0.95 : 1.55) * k;
    hd = -0.12 + 0.1 * Math.sin(t * 3.1 + sd);
    ny = 0.18 * Math.sin(t * 0.4 + sd);
  } else if (w < 0.5) {
    nk = 0.06 * Math.sin(t * 0.6 + sd);
    ny = 0.16 * Math.sin(t * 0.37 + sd) * Math.sin(t * 0.23 + sd);
    hd = 0.06 * Math.sin(t * 0.9 + sd);
  }
  nk += nod + (b.pull || 0) * 0.22;
  ny += b.hd || 0;
  if (run) {
    const g = Math.sin(b.ph);
    eul(0.1 * g, 0, 0);
    pivot(0, 0, 0, S.body[3][1], 0);
  }
  if (lie) {
    m[7] = -(S.fl.y - S.body[3][4] - 0.02) - 0.02;
  }
  eul(nk, ny, 0);
  pivot(BB.NECK, 0, ...S.jn);
  eul(hd - nk * 0.28 - nod, ny * 0.5, 0);
  pivot(BB.HEAD, BB.NECK, ...S.jh);
  const sw = Math.sin(t * 1.9 + sd) * (0.1 + 0.3 * Math.pow(Math.max(0, Math.sin(t * 0.5 + sd)), 3));
  eul(S.tail.up ? 0 : 0.1 * w + (run ? 0.9 : 0), 0, sw + 0.06 * Math.sin(b.ph) * w);
  pivot(BB.TAIL, 0, ...S.jt);
  const leg = (B, L, s, hind, ph) => {
    const z = hind ? L.z : L.z,
      kz = hind ? S.hock : L.z;
    let a, k;
    if (lie) {
      a = hind ? 0.95 : -1.15;
      k = hind ? -1.95 : 2.35;
    } else if (run) {
      const q = Math.sin(ph);
      a = 0.75 * q + (hind ? -0.05 : 0.1);
      k = (hind ? -1 : 1) * 0.85 * Math.pow(Math.max(0, Math.cos(ph)), 1.2);
    } else {
      a = A * Math.sin(ph);
      const c = Math.max(0, Math.cos(ph));
      k = (hind ? -0.42 : 0.7) * Math.pow(c, 1.4) * Math.min(1.2, A / 0.3) * w;
      if (hind) a += 0.12 * Math.pow(c, 1.3) * w;
    }
    eul(-a, 0, 0);
    pivot(B, 0, s * L.x, L.y, z);
    eul(k, 0, 0);
    pivot(B + 1, B, s * L.x * 0.94, L.k, kz);
  };
  const p = b.ph;
  if (run) {
    leg(BB.LF, S.fl, 1, false, p);
    leg(BB.RF, S.fl, -1, false, p + 0.5);
    leg(BB.LH, S.hl, 1, true, p + PI * 0.9);
    leg(BB.RH, S.hl, -1, true, p + PI * 0.9 + 0.5);
  } else {
    leg(BB.LH, S.hl, 1, true, p);
    leg(BB.LF, S.fl, 1, false, p - PI / 2);
    leg(BB.RH, S.hl, -1, true, p + PI);
    leg(BB.RF, S.fl, -1, false, p + PI / 2);
  }
  let lift = 0;
  if (!lie) {
    lift = 1e9;
    for (const [B, L, hind] of [
      [BB.LF, S.fl, 0],
      [BB.RF, S.fl, 0],
      [BB.LH, S.hl, 1],
      [BB.RH, S.hl, 1]
    ])
      lift = Math.min(
        lift,
        ap(B + 1, L.x * 0.94 * (B === BB.RF || B === BB.RH ? -1 : 1), 0, (hind ? S.hock + 0.02 * S.h : L.z) + S.hoof * 0.3, 1)
      );
    for (let i = 0; i < 12; i++) m[i * 12 + 7] -= lift;
  }
}
function drawBeast(b, lod, fade = 1) {
  poseBeast(b);
  const base = Bones.alloc(BB.N);
  if (base < 0) return -1;
  const r = rootAt(b.x, b.y, b.z, b.yaw, b.sc);
  if (b.pitch) {
    const cp = Math.cos(b.pitch),
      sp = Math.sin(b.pitch);
    for (let k = 0; k < 12; k += 4) {
      const y = r[k + 1],
        z = r[k + 2];
      r[k + 1] = y * cp + z * sp;
      r[k + 2] = z * cp - y * sp;
    }
  }
  emitBones(r, base, BB.N);
  for (const p of b.pools) Pools.add(p, lod, base, fade, b.c0, b.c1, b.c2, b.c3);
  return base;
}
