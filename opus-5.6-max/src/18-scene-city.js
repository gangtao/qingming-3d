/* ============================================================
 * 18-scene-city  城门街市（分图 14~16）：税务、孙羊正店、十字街、赵太丞家、久住王员外家
 * ============================================================ */
/* ---------------- 孙羊正店 ---------------- */
function buildZhengdian() {
  // 主楼：上层格窗半开，有人凭栏饮酒
  {
    const P = storey2(-209.2, -9.0, 0, {
        room: 'inn',
        w: 15.8,
        d: 6.4,
        h1: 3.9,
        h2: 3.0,
        front: 'wllwllw',
        front2: 'lolololo',
        back2: 'llllllll',
        left2: 'll',
        right2: 'oo',
        roof: { hip: 1, rise: 3.3, over: 1.25, up: 0.46 },
        name: '孙羊正店'
      }),
      ly = P.t2.yb + 0.012;
    for (const [x, z, n] of [
      [-4.9, 1.1, 3],
      [-1.0, 1.1, 3],
      [3.0, 1.1, 4],
      [6.6, 0.6, 3]
    ])
      dine(P, x, z, 0, n, { ly, ob: 0, roles: ['scholar', 'merchant', 'official', 'man'], acts: ['drink', 'chat', 'drink', 'eat'] });
    manIn(P, 0.9, 1.3, -1.2, 'worker', 'serve', { ly });
    label('孙羊正店', -210.4, -7, 14.6, 3);
    smokeAt(-204, 5.4, -13.4, 1.1);
  }
  const X0 = -212.3,
    Z0 = -2.6,
    P = new Pen(X0, groundY(X0, Z0), Z0, 0, 9.4, 13, '正店彩楼'),
    c = P.c,
    f = P.f,
    W = 15.4,
    D = 2.6,
    H1 = 4.05,
    H2 = 7.35;
  c.edge(1);
  f.edge(1);
  c.tex(TX.brick).col([0.68, 0.6, 0.48]);
  c.box(0, -0.2, -D / 2, W + 1.0, 0.5, D + 1.2, 1);
  c.tex(TX.stone).col([0.68, 0.61, 0.5]);
  c.box(0, -0.05, 0.75, 3.2, 0.18, 0.5, 1);
  const xs = [-7.7, -5.1, -2.6, 2.6, 5.1, 7.7];
  for (const x of xs)
    for (const z of [0, -D]) {
      c.tex(TX.wood).col([0.56, 0.34, 0.235]);
      c.rod([x, 0.3, z], [x, H1 + 0.1, z], 0.15, 0.135, 9);
      f.tex(TX.stone).col([0.68, 0.6, 0.48]);
      f.lathe(
        [
          [0.28, 0.3],
          [0.25, 0.42],
          [0.17, 0.46]
        ],
        10,
        x,
        z
      );
      c.tex(TX.wood).col([0.6, 0.44, 0.29]);
      c.rod([x, H1 + 0.1, Math.min(z, -0.9)], [x, H2 + 0.1, Math.min(z, -0.9)], 0.09, 0.08, 7);
    }
  c.tex(TX.wood).col(WR);
  for (const z of [0, -D]) {
    c.beam(-W / 2 - 0.4, H1 - 0.22, z, W / 2 + 0.4, H1 - 0.22, z, 0.18, 0.3);
  }
  for (const s of [1, -1]) c.beam((s * W) / 2, H1 - 0.22, -D - 0.3, (s * W) / 2, H1 - 0.22, 0.3, 0.18, 0.3);
  f.tex(TX.wood).col([0.62, 0.46, 0.3]);
  for (const x of xs) {
    f.box(x, H1 - 0.02, 0, 0.32, 0.16, 0.32);
    f.beam(x - 0.5, H1 + 0.1, 0, x + 0.5, H1 + 0.1, 0, 0.13, 0.13);
  }
  // 两层平台、卷起的彩檐：下层当中凸出一个半圆
  const arc = [];
  for (let i = 0; i <= 10; i++) {
    const a = PI - (PI * i) / 10;
    arc.push([Math.cos(a) * 3.5, 0.45 + Math.sin(a) * 1.75]);
  }
  const low = [
      [-W / 2 - 1.5, -2.6],
      [-W / 2 - 0.35, 0.45]
    ].concat(arc, [
      [W / 2 + 0.35, 0.45],
      [W / 2 + 1.5, -2.6]
    ]),
    hi = [
      [-W / 2 - 1.2, -4.0],
      [-W / 2 - 0.1, -0.75],
      [W / 2 + 0.1, -0.75],
      [W / 2 + 1.2, -4.0]
    ];
  K.valance(P, low, H1 + 0.15, { h: 0.72, up: t => 0.95 * Math.pow(Math.abs(t), 9) });
  K.valance(P, hi, H2 + 0.15, { h: 0.66, up: t => 0.95 * Math.pow(Math.abs(t), 9) });
  c.tex(TX.plank).col([0.62, 0.48, 0.33]);
  c.box(0, H1 + 0.3, -D / 2 + 0.1, W + 0.5, 0.1, D + 0.7);
  c.push().tr(0, 0, 0.4).sc(1, 1, 0.5);
  c.disc(0, H1 + 0.4, 0, 3.4, 20, 1);
  c.pop();
  c.box(0, H2 + 0.3, -2.0, W + 0.1, 0.1, 2.4);
  // 竹木栏与花柱
  const rail = (pts, y, h) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i],
        b = pts[i + 1],
        L = hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(L / 0.95));
      c.tex(TX.wood).col([0.62, 0.47, 0.31]);
      for (const q of [0, h * 0.5, h]) (q === h * 0.5 ? f : c).rod([a[0], y + q, a[1]], [b[0], y + q, b[1]], 0.03, 0.03, 5, 0);
      for (let j = 0; j <= n; j++) {
        const t = j / n,
          x = lerp(a[0], b[0], t),
          z = lerp(a[1], b[1], t);
        c.rod([x, y - 0.1, z], [x, y + h + 0.18, z], 0.032, 0.028, 5);
        if (j < n) {
          const x2 = lerp(a[0], b[0], (j + 1) / n),
            z2 = lerp(a[1], b[1], (j + 1) / n);
          f.tex(TX.wood).col([0.62, 0.47, 0.31]);
          f.rod([x, y, z], [x2, y + h, z2], 0.017, 0.017, 4, 0);
          f.rod([x2, y, z2], [x, y + h, z], 0.017, 0.017, 4, 0);
        }
      }
    }
  };
  const inset = (pts, d) => pts.map(p => [p[0] * (1 - d / 9), p[1] - d]);
  rail(inset(low, 0.3), H1 + 0.42, 0.95);
  rail(inset(hi, 0.25), H2 + 0.42, 0.95);
  let sd = 3;
  for (const [x, z, h] of [
    [-7.4, 0.1, 2.6],
    [-5.6, 0.1, 2.1],
    [-3.9, 0.2, 2.5],
    [-2.1, 1.25, 2.3],
    [2.1, 1.25, 2.3],
    [3.9, 0.2, 2.5],
    [5.6, 0.1, 2.1],
    [7.4, 0.1, 2.6]
  ])
    K.flowerPole(P, x, H1 + 0.5, z, h, 1, sd++);
  K.flowerPole(P, 0, H1 + 0.5, 1.75, 3.3, 1.35, sd++);
  for (const [x, h] of [
    [-7.2, 2.9],
    [-4.9, 2.5],
    [-2.6, 3.0],
    [2.6, 3.0],
    [4.9, 2.5],
    [7.2, 2.9]
  ])
    K.flowerPole(P, x, H2 + 0.5, -1.05, h, 1, sd++);
  K.flowerPole(P, 0, H2 + 0.5, -1.0, 4.6, 1.3, sd++);
  for (const [x, w, h, y, z] of [
    [0, 3.6, 3.4, H2 + 0.45, -1.05],
    [-4.9, 2.6, 2.0, H2 + 0.45, -1.05],
    [4.9, 2.6, 2.0, H2 + 0.45, -1.05],
    [0, 3.0, 2.4, H1 + 0.45, 1.55]
  ]) {
    c.tex(TX.wood).col([0.62, 0.46, 0.3]);
    for (const s of [1, -1]) c.rod([x + (s * w) / 2, y, z], [x - s * 0.1, y + h, z], 0.035, 0.026, 5);
    for (let i = 1; i < 5; i++) {
      const t = i / 5;
      f.rod([x - (w / 2) * (1 - t), y + h * t, z], [x + (w / 2) * (1 - t), y + h * t, z], 0.018, 0.018, 4, 0);
    }
    f.tex(TX.wood);
    for (let i = 0; i < 4; i++) {
      const t = i / 5,
        q = (i + 1) / 5;
      for (const s of [1, -1])
        f.rod([x + ((s * w) / 2) * (1 - t), y + h * t, z], [x - ((s * w) / 2) * (1 - q), y + h * q, z], 0.014, 0.014, 4, 0);
    }
  }
  // 檐下灯、灯箱、杈子
  K.roundLamp(P, 0, H1 - 0.75, 1.55, 0.34);
  for (const x of [-6.4, -3.9, 3.9, 6.4]) K.roundLamp(P, x, H1 - 0.85, 0.3, 0.22);
  for (const x of [-7.25, -2.15, 2.15, 7.25]) K.gourdLamp(P, x, 1.35, 0.34);
  K.lamp(P, -5.9, 0, 1.15, 0, '正店', 1.35);
  K.lamp(P, -3.7, 0, 1.15, 0, '孙羊', 1.35);
  K.lamp(P, 3.8, 0, 1.15, 0, '香', 1.35);
  for (const [a, b] of [
    [-8.0, -6.6],
    [-5.2, -4.4],
    [-3.0, -1.9],
    [1.9, 3.1],
    [4.5, 8.0]
  ])
    K.pickets(P, a, 1.45, b, 1.45, 1.0, 0);
  Obst.box(...P.w(-4.95, 0.1), 3.3, 1.55, 0, '正店门面');
  Obst.box(...P.w(4.95, 0.1), 3.3, 1.55, 0, '正店门面');
  K.foot(P, W + 0.4, D, '正店门楼', 0, -D / 2, 0.1);
  for (const [x, n] of [
    [-6.4, 3],
    [-3.85, 3],
    [3.85, 4],
    [6.4, 3]
  ])
    dine(P, x, -1.35, 0, n, { ly: 0.3, ob: 0 });
  manIn(P, -0.8, -0.5, 0.2, 'worker', 'arms', { ly: 0.3 });
  manIn(P, 0.9, -0.6, -0.3, 'worker', 'wavearm', { ly: 0.3 });
  {
    const Q = pen(-221.6, 0.2, 0, 1, 7, '酒旗');
    K.flag(Q, 0, 0, 0, PI, '孙羊店', { H: 6.4, h: 2.3, w: 1.25, L: 1.25 });
    Obst.circle(-221.6, 0.2, 0.2, '旗杆');
  }
}

function sceneCity() {
  buildZhengdian();
  // ---------- 城门内：税务、货包、箍桶弓匠铺 ----------
  {
    const P = house(-193.8, -6.0, 0.0, {
      w: 6.8,
      d: 5.0,
      h: 2.9,
      base: 0.28,
      front: 'ooo',
      back: 'www',
      left: 'w',
      right: 'l',
      roof: { hip: 1, rise: 2.2, over: 0.9, up: 0.3 },
      name: '税务'
    });
    K.table(P, 0.2, 0.29, 0.9, 0, 1.9, 0.8, 0.78, 0);
    K.stool(P, 0.2, 0.29, 0.05);
    manIn(P, 0.2, 0.05, 0, 'official', 'write', { ly: 0.29, seat: 0.42, a: 'slate' });
    manIn(P, -1.3, 0.8, 1.2, 'man', 'talk', { ly: 0.29 });
    manIn(P, 1.6, 0.9, -1.4, 'man', 'point', { ly: 0.29 });
    manIn(P, 0.1, 1.95, PI, 'merchant', 'offer', { ly: 0.29 });
    {
      const f = P.f;
      f.tex(TX.plain).col([0.86, 0.79, 0.63]);
      f.box(0.0, 1.07, 0.9, 0.5, 0.02, 0.34);
      f.box(0.62, 1.07, 0.85, 0.2, 0.07, 0.28);
    }
    label('税务', -193.8, -6, 5.8, 2);
  }
  {
    const P = pen(-193.4, 0.4, 0.2, 2, 1.4, '货包');
    K.goods(P, 0, 0, 0, 'bales', 11, 1.5, 2);
    Obst.box(-193.4, 0.4, 1.75, 1.0, 0.2, '货包');
  }
  man('merchant', -196.0, 0.8, 1.2, 'shout');
  man('soldier', -195.4, -1.6 + 0.2, 0.4, 'point');
  man('porter', -190.8, 0.2, -1.4, 'squat');
  {
    const P = house(-201.6, -3.2, 0.0, {
      w: 5.0,
      d: 3.4,
      h: 2.8,
      base: 0.2,
      front: 'oo',
      back: 'ww',
      left: 'w',
      right: 'o',
      roof: { rise: 1.5 },
      name: '弓桶铺'
    });
    {
      const c = P.c,
        f = P.f;
      for (let i = 0; i < 6; i++) {
        const x = -2.0 + i * 0.78,
          h = 0.62 + (i % 2) * 0.08;
        c.push().tr(x, 0.21, 1.15);
        c.edge(1)
          .tex(TX.plank)
          .col([0.66, 0.5, 0.33], 0.9 + (0.2 * ((i * 7) % 5)) / 5);
        c.lathe(
          [
            [0.3, 0],
            [0.34, h * 0.5],
            [0.32, h]
          ],
          12
        );
        c.tex(TX.wood)
          .col([0.52, 0.38, 0.24])
          .disc(0, h - 0.03, 0, 0.31, 12, 1);
        f.push().tr(x, 0.21, 1.15);
        f.tex(TX.reed).col([0.6, 0.44, 0.26]);
        for (const q of [0.2, 0.75])
          f.lathe(
            [
              [0.335, h * q],
              [0.35, h * q + 0.02],
              [0.335, h * q + 0.04]
            ],
            12
          );
        f.pop();
        c.pop();
      }
    }
    manIn(P, -1.3, 0.2, 0.3, 'worker', 'bow', { ly: 0.21, props: ['bow'] });
    manIn(P, 0.5, 0.1, -0.2, 'worker', 'bow', { ly: 0.21, props: ['bow'] });
    manIn(P, 1.9, -0.2, 0.8, 'worker', 'hammer', { ly: 0.21, props: ['hammer'] });
    label('弓桶铺', -201.6, -3.2, 4.8);
  }
  {
    const P = pen(-198.0, -13.0, 0, 3, 2, '酒坛');
    K.goods(P, -1.4, 0, 0, 'jars', 18, 1);
    K.goods(P, -1.2, 0.56, 0.1, 'jars', 8, 1, 3);
    Obst.box(-197.6, -12.6, 1.8, 1.0, 0, '酒坛');
  }
  K.fence(
    null,
    [
      [-200.6, -16.4],
      [-190.6, -16.0],
      [-189.2, -8.8]
    ],
    1.7,
    { thorn: 1 }
  );
  // 驴驮装货：正店东头最忙的一处
  beastAt('donkey', -205.9, 1.1, 1.3, 'stand', { load: ['bales'] });
  beastAt('donkey', -203.4, 1.9, -1.9, 'stand', { load: ['bales'] });
  beastAt('donkey', -201.0, 1.0, 1.7, 'stand', { load: ['panniers'] });
  {
    const P = pen(-203.6, 4.2 - 0.3, 0, 2, 1, '货包');
    K.goods(P, 0, 0, 0, 'bales', 8, 0.9, 5);
    Obst.box(-203.6, 3.9, 1.15, 0.72, 0, '货包');
  }
  man('porter', -206.4, 2.6, 1.0, 'bend');
  man('porter', -201.6, 2.9, -1.6, 'bend');
  man('man', -199.4, 2.0, -1.4, 'point');
  stall(-217.6, 2.2, 0.06, { kind: 'fruit', n: 5, umb: 0, buyers: 1, seed: 51 });
  stall(-211.0, 2.4, -0.04, { kind: 'baskets', n: 5, umb: 0, buyers: 1, seed: 52 });
  stall(-223.8 + 0.2, 2.2, 0.1, { kind: 'fruit', n: 5, r: 1.6, uh: 2.55, buyers: 0, col: [0.74, 0.6, 0.42], seed: 53, pail: 1 });
  // 转角肉铺与听书的人圈
  {
    const P = house(-227.6, -4.4, 0.0, {
      w: 5.6,
      d: 5.4,
      h: 2.9,
      base: 0.24,
      front: 'hoh',
      back: 'www',
      left: 'hw',
      right: 'ow',
      roof: { hip: 1, rise: 2.6, over: 1.05, up: 0.42 },
      name: '肉铺'
    });
    manIn(P, -1.7, 1.8, 0, 'worker', 'chop', { ly: BASEY, body: 'bare', props: ['knife'] });
    manIn(P, 1.8, 1.8, 0, 'worker', 'vend', { ly: BASEY });
    {
      const c = P.c;
      K.meats(P, -2.4, 2.35, 6, 2.36, 2.62, 5);
      c.edge(1).tex(TX.wood).col(WD);
      c.beam(-2.7, 2.36, 2.62, 2.7, 2.36, 2.62, 0.06, 0.06);
    }
    K.sign(P, -2.95, 1.0, 2.95, -0.3, '斤六十足', 'paper', 1.3);
    label('转角肉铺', -227.6, -4.4, 6.2);
  }
  man('man', -229.4, 1.1, 0.1, 'tell', { hat: 'wrap', beard: 'beard', a: 'white' });
  K.stool(pen(-229.4, 1.1, 0.1, 0.5, 0.6, '凳'), 0, 0, 0, 0.44);
  ring(-229.4, 2.2, 1.95, 11, { a0: -2.0, arc: 4.0, act: 'listen' });

  // ---------- 十字街北段两侧 ----------
  {
    const P = house(-225.4, -20.6, -PI / 2, {
      w: 6.4,
      d: 5.0,
      h: 2.7,
      front: 'olo',
      back: 'www',
      left: 'w',
      right: 'w',
      roof: { rise: 1.9 },
      name: '杨家药铺'
    });
    // 街两边铺子的立牌都转过来斜对着看画的人，立在檐外，字不叫房檐遮住（分图 15 上缘）
    K.sign(P, 2.6, 0.5, 4.3, PI / 2 - 0.25, '杨家应症', 'board', 2.6, { legs: 0.5 });
    Obst.circle(...P.w(2.6, 4.3), 0.35, '招牌');
    manIn(P, -1.9, 1.2, 0, 'merchant', 'vend', { ly: BASEY });
    K.table(P, -1.9, BASEY, 1.9, 0, 1.4, 0.6, 0.78);
    manIn(P, 1.8, 0.8, 0, 'scholar', 'sit', { ly: BASEY, seat: 0.42 });
    K.stool(P, 1.8, BASEY, 0.8);
    label('杨家应症', -225.4, -20.6, 5.4, 2);
  }
  {
    const P = house(-226.4, -12.6 - 0.2, -PI / 2, {
      w: 5.6,
      d: 4.4,
      h: 2.6,
      front: 'oho',
      back: 'www',
      left: 'w',
      right: 'w',
      roof: { rise: 1.7 },
      name: '街铺'
    });
    K.sign(P, -2.6, 0.2, 4.15, PI / 2 - 0.25, '　　　　　', 'red', 3.5, { legs: 0.2 });
    Obst.circle(...P.w(-2.6, 4.15), 0.35, '招牌');
    manIn(P, 0, 1.2, 0, 'worker', 'vend', { ly: BASEY });
    dine(P, -1.9, 0.2, 0, 2, { ly: BASEY, ob: 0 });
  }
  house(-225.0, -31.4, -PI / 2, {
    room: ['shop', 'cloth'],
    w: 8.0,
    d: 5.4,
    h: 2.7,
    front: 'olho',
    back: 'wwww',
    left: 'w',
    right: 'w',
    roof: { rise: 1.9 },
    name: '街铺'
  });
  {
    const P = house(-245.8, -9.9, PI / 2, {
      w: 8.0,
      d: 7.0,
      h: 3.0,
      base: 0.28,
      front: 'olho',
      back: 'wwww',
      left: 'ww',
      right: 'ww',
      roof: { hip: 1, rise: 3.3, over: 1.05, up: 0.44 },
      name: '刘家香铺'
    });
    K.sign(P, -5.55, 0.5, 4.3, 0.3 - PI / 2, '刘家上色沉檀拣香', 'board', 3.4, { legs: 0.5 });
    Obst.circle(...P.w(-5.55, 4.3), 0.4, '招牌');
    manIn(P, 1.2, 2.2, 0, 'merchant', 'vend', { ly: 0.29 });
    K.goods(P, 1.2, 1.16, 3.4, 'jars', 3, 0.4, 2);
    manIn(P, -3.0, 1.5, 0.3, 'scholar', 'sit', { ly: 0.29, seat: 0.42 });
    K.stool(P, -3.0, 0.29, 1.5);
    manIn(P, -2.2, 2.4, -2.4, 'merchant', 'talk', { ly: 0.29 });
    label('刘家上色沉檀拣香', -245.8, -9.9, 7.2, 2);
  }
  {
    const P = house(-244.6, -24.6, PI / 2, {
      w: 9.0,
      d: 5.6,
      h: 2.8,
      front: 'hoho',
      back: 'wwww',
      left: 'w',
      right: 'w',
      roof: { rise: 2.1 },
      name: '王家罗锦匹帛铺'
    });
    K.sign(P, -4.0, 0.5, 4.15, 0.3 - PI / 2, '王家罗锦匹帛铺', 'board', 3.0, { legs: 0.5 });
    Obst.circle(...P.w(-4.0, 4.15), 0.4, '招牌');
    K.goods(P, -3.3, 1.16, 2.8, 'cloth', 6, 0.85, 3);
    K.goods(P, 1.2, 1.16, 2.8, 'cloth', 6, 0.85, 5);
    manIn(P, -3.3, 1.7, 0, 'merchant', 'vend', { ly: BASEY });
    manIn(P, 1.2, 1.7, 0, 'woman', 'vend', { ly: BASEY });
    label('王家罗锦匹帛铺', -244.6, -24.6, 5.6, 2);
  }
  house(-246.2, -35.6, PI / 2, {
    room: ['shop', 'box'],
    w: 8.4,
    d: 5.6,
    h: 2.7,
    front: 'olwo',
    back: 'wwww',
    left: 'w',
    right: 'w',
    roof: { rise: 1.9 },
    name: '街铺'
  });
  // 三把大伞的摊子、街角闲谈的僧俗
  stall(-251.0, -1.4, 0.04, { kind: 'baskets', n: 4, r: 1.7, uh: 2.5, col: [0.56, 0.43, 0.3], buyers: 0, seed: 61 });
  stall(-247.7, -1.2, -0.04, { kind: 'fruit', n: 4, r: 1.7, uh: 2.6, col: [0.58, 0.44, 0.31], buyers: 1, seed: 62 });
  stall(-244.5, -1.6, 0.08, { kind: 'jars', n: 4, r: 1.6, uh: 2.5, col: [0.55, 0.43, 0.31], buyers: 0, seed: 63 });
  for (const [x, z, y, r, a] of [
    [-243.4, 2.0, 1.6, 'monk', 'talk'],
    [-242.0, 2.1, -1.5, 'monk', 'listen'],
    [-242.8, 1.2, 0.1, 'scholar', 'listen'],
    [-242.6, 2.9, 3.1, 'man', 'point']
  ])
    man(r, x, z, y, a);

  // ---------- 井、老柳、竹、赵太丞家（分图 16）----------
  {
    const P = pen(-255.6, -2.9, 0, 2, 1.4, '井');
    K.well(P);
    // 后头一个叉开腿踩着井框往上提，右边一个哈着腰放绳；左边那个挑夫歇着担子等水（分图 16）
    manIn(P, -0.42, -0.93, 0, 'worker', 'haul', { ob: 1, ly: 0.275, props: ['wellrope'], wide: 1 });
    manIn(P, 1.12, 0.47, -PI / 2, 'man', 'haul', { ob: 1, ly: 0.16, props: ['wellrope'], stoop: 1 });
    mkMan(SR, { role: 'worker' }); // 空摇一次：后面的随机次序别变
    man('porter', -257.8, -1.0, 0.5, 'yokeRest', { props: ['poleBucket'] });
    label('街心井', -255.6, -2.9, 2.8);
  }
  K.wall(
    [
      [-258.0, -6.2],
      [-251.0, -6.2]
    ],
    2.3,
    0.4
  );
  Trees.add('w4', -252.6, -4.7, 1.45);
  for (const [x, z, s] of [
    [-254.4, -9.6, 1.0],
    [-257.0, -10.6, 0.95],
    [-251.6, -9.8, 0.95]
  ])
    Trees.add('bamboo', x, z, s);
  house(-255.4, -17.4, 0.03, {
    room: 'home',
    w: 9.0,
    d: 5.6,
    h: 2.8,
    front: 'wlwlw',
    back: 'wwwww',
    left: 'w',
    right: 'w',
    roof: { hip: 1, rise: 2.5, over: 0.95 },
    name: '宅院'
  });
  {
    const P = house(-262.0, -5.2, 0, {
      w: 6.4,
      d: 6.0,
      h: 2.9,
      base: 0.26,
      front: 'ooo',
      back: 'lwl',
      left: 'ww',
      right: 'ww',
      roof: { rise: 2.3, over: 0.85 },
      nolin: 1,
      name: '赵太丞家'
    });
    // 四块店名挂在檐口底下，两块大立牌立在檐外街沿上，都不叫房檐遮住字
    ['家', '丞', '太', '赵'].forEach((t, i) => K.sign(P, -1.65 + i * 1.1, 2.42, 3.8, 0, t, 'board', 0.56, { two: 0 }));
    K.sign(P, -3.55, 0.3, 4.2, 0.1, '治酒所伤真方集香丸', 'board', 3.6, { legs: 0.3 });
    K.sign(P, 3.45, 0.3, 4.2, -0.1, '大理中丸医肠胃冷', 'board', 3.6, { legs: 0.3 });
    for (const s of [-3.55, 3.45]) Obst.circle(...P.w(s, 4.2), 0.4, '招牌');
    K.chair(P, 1.3, 0.27, -1.0, 0);
    K.table(P, -0.2, 0.27, -1.4, 0, 1.8, 0.7, 0.78, 0);
    K.bench(P, -1.9, 0.27, 0.9, 0.3, 1.5, 0.42);
    manIn(P, -2.2, 0.95, 0.3, 'woman', 'nurse', { ly: 0.27, seat: 0.42, props: ['babe'] });
    manIn(P, -1.55, 0.8, 0.2, 'woman', 'sit', { ly: 0.27, seat: 0.42 });
    manIn(P, -0.3, 1.4, -1.6, 'scholar', 'talk', { ly: 0.27, hat: 'tall', beard: 'beard' });
    manIn(P, 0.6, 1.8, -1.3, 'man', 'stand', { ly: 0.27 });
    {
      const c = P.c;
      c.tex(TX.lattice).col([0.8, 0.68, 0.48]);
      c.quad([-1.6, 0.3, -2.0], [2.2, 0.3, -2.0], [2.2, 2.3, -2.0], [-1.6, 2.3, -2.0], true);
    }
    label('赵太丞家', -262, -5.2, 6.0, 3);
  }
  // 大宅门：两人坐在门口；门侧一株垂柳
  {
    const P = new Pen(-270.2, groundY(-270.2, -5.4), -5.4, 0, 4, 6.6, '大宅门');
    K.gatehouse(P, { w: 6.0, d: 4.0, h: 3.3, hip: 1, studs: 1, owl: 0.6, door: [0.44, 0.3, 0.21] });
    K.foot(P, 6.0, 4.0, '大宅门', 0, 0, 0.3);
    for (const s of [-1, 1]) {
      K.stool(P, s * 1.35, 0.42, 1.2);
      manIn(P, s * 1.35, 1.2, s * -0.3, 'man', s > 0 ? 'sit' : 'chat', { ly: 0.42, seat: 0.42 });
    }
    label('大宅', -270.2, -5.4, 6.8);
    K.wall(
      [
        [-273.4, -5.6],
        [-306, -6.4]
      ],
      2.4,
      0.45,
      { name: '院墙' }
    );
    K.wall(
      [
        [-267.0, -5.8],
        [-265.6, -5.8]
      ],
      2.4,
      0.45,
      { name: '院墙' }
    );
  }
  Trees.add('weep', -276.6, -2.9, 1.0);
  Trees.add('w1', -285.4, -9.8, 1);
  house(-272.6, -16.6, 0.02, {
    room: 'hall',
    w: 15.0,
    d: 6.8,
    h: 3.2,
    front: 'lloooll',
    back: 'wwwwwww',
    left: 'ww',
    right: 'ww',
    roof: { hip: 1, rise: 3.1, over: 1.1, up: 0.4 },
    name: '厅堂'
  });
  house(-288.6, -18.6, 0.02, {
    room: 'home',
    w: 10,
    d: 6,
    h: 2.9,
    front: 'wllw',
    back: 'wwww',
    left: 'w',
    right: 'w',
    roof: { hip: 1, rise: 2.5, over: 1 },
    name: '厅堂'
  });
  // 正店、税务背后的屋舍林木
  house(-209.0, -21.6, 0.02, {
    room: 'store',
    w: 11.0,
    d: 5.6,
    h: 2.8,
    front: 'wlwlw',
    back: 'wwwww',
    left: 'w',
    right: 'w',
    roof: { rise: 2.2 },
    name: '后屋'
  });
  house(-195.4, -23.4, 0.02, {
    room: 'store',
    w: 8.4,
    d: 5.0,
    h: 2.7,
    front: 'wldl',
    back: 'wwww',
    left: 'w',
    right: 'w',
    roof: { rise: 1.9 },
    name: '后屋'
  });
  for (const [k, x, z, s] of [
    ['w1', -218.4, -14.8, 1.0],
    ['w3', -199.2, -8.6 - 0.4, 1.02],
    ['w2', -188.8, -5.0, 0.92],
    ['b1', -215.6, -28.6, 0.95],
    ['w0', -203.0, -28.4, 0.95],
    ['b0', -201.8, -17.4, 0.92],
    ['w4', -219.4, -25.0, 0.95],
    ['w2', -187.2, -26.4, 0.9],
    ['w0', -254.2, -26.6, 0.95],
    ['b2', -262.0, -25.4, 0.95],
    ['w3', -251.6, -31.4, 0.95]
  ])
    Trees.add(k, x, z, s);

  // ---------- 街南 ----------
  house(-200.6, 22.6, PI, {
    room: 'home',
    w: 4.8,
    d: 3.8,
    h: 2.4,
    front: 'dw',
    back: 'lw',
    left: 'w',
    right: 'w',
    turn: 1,
    roof: { rise: 1.9, gab: 1 },
    name: '小屋'
  });
  stall(-199.4, 17.6, PI, { kind: 'fruit', n: 4, r: 1.5, col: [0.7, 0.56, 0.38], buyers: 0, seed: 71 });
  stall(-203.4, 17.8, PI, { kind: 'baskets', n: 4, r: 1.6, col: [0.72, 0.6, 0.42], buyers: 1, seed: 72 });
  stall(-207.6, 17.6, PI + 0.06, { kind: 'cloth', n: 5, r: 1.5, buyers: 0, seed: 73, col: [0.64, 0.52, 0.37] });
  {
    const P = house(-208.8, 25.6, PI, {
      w: 10.4,
      d: 6.4,
      h: 2.9,
      front: 'olool',
      back: 'wlwlw',
      left: 'w',
      right: 'w',
      roof: { hip: 1, rise: 2.8, over: 0.95, up: 0.36 },
      name: '街南食店'
    });
    dine(P, -4.1, 1.2, 0, 3, { ly: BASEY, ob: 0 });
    dine(P, 0.1, 1.3, 0, 4, { ly: BASEY, ob: 0 });
    smokeAt(-206, 5.8, 27, 1);
  }
  for (const [k, x, z, s] of [
    ['w1', -217.4, 21.2, 1.02],
    ['w3', -214.8, 30.8, 1.0],
    ['w0', -218.6, 27.6, 0.98],
    ['w2', -201.4, 29.4, 0.95],
    ['b1', -238.8 - 0.1, 31.4, 0.95],
    ['w4', -222.0, 33.2, 0.95]
  ])
    Trees.add(k, x, z, s);
  // 久住王员外家：二层客店
  {
    const P = storey2(-227.4, 25.6, PI, {
        room: ['inn', 0],
        w: 11.8,
        d: 6.4,
        h1: 3.0,
        h2: 2.7,
        front: 'olool',
        back: 'wlwlw',
        front2: 'lolol',
        back2: 'mhhpl',
        left2: 'ol',
        right2: 'lo',
        turn2: 1,
        roof: { hip: 0, rise: 3.3, over: 1.1, gob: 0.9, up: 0.24, gab: 1 },
        name: '久住王员外家'
      }),
      ly = P.t2.yb + 0.012;
    dine(P, -2.4, 0.9, 0, 3, { ly, ob: 0, roles: ['scholar', 'merchant'] });
    dine(P, 2.4, -0.8, 0, 2, { ly, ob: 0, roles: ['scholar'] });
    dine(P, -4.6, 1.2, 0, 3, { ly: 0.31, ob: 0 });
    dine(P, 0.2, 1.2, 0, 4, { ly: 0.31, ob: 0 });
    // 楼上朝里的一面：山花下两溜席檐，窗里有人伏案写字（分图 15 下缘）
    K.at(P, 0, 0, -2.95, PI, () => {
      K.eaveMat(P, -5.9, 5.9, P.t2.y2 + 0.16, 0.1, 0.4, 0.62);
      K.eaveMat(P, -5.8, 5.8, P.t2.y2 - 0.16, 0.06, 0.32, 0.36);
    });
    K.table(P, 0.1, ly, -2.05, 0, 1.4, 0.62, 0.74, 0);
    K.stool(P, -0.85, ly, -2.05, 0.42);
    aside(227, () => manIn(P, -0.85, -2.05, PI / 2, 'scholar', 'write', { ly, seat: 0.42 }));
    const Q = pen(-235.9, 19.6, -0.55, 1, 5, '招牌');
    K.sign(Q, 0, 0.8, 0, 0, '久住王员外家', 'board', 3.2, { legs: 0.8 });
    Obst.circle(-235.9, 19.6, 0.45, '招牌');
    label('久住王员外家', -227.4, 25.6, 11.0, 3);
  }
  {
    const mk = (x, z, yaw, seed) => {
      const P = stall(x, z, yaw, { kind: 'jars', n: 4, r: 1.45, uh: 2.45, col: [0.62, 0.49, 0.34], buyers: 1, seed });
      K.sign(P, -1.3 * Math.sin(yaw), 1.55, 1.3 * Math.cos(yaw), -yaw, '饮子', 'paper', 0.72); // 挂在伞沿上，正对看画的人
      return P;
    };
    mk(-236.6, 24.4, -PI / 2 - 0.3, 81);
    mk(-237.6, 28.4, -PI / 2 - 0.3, 82);
    label('饮子摊', -237, 26.2, 3.6);
  }
  // 说书棚
  {
    const P = pen(-254.8, 20.8, 0, 4, 3.8, '说书棚');
    K.shed(P, 0, 0, 6.8, 5.0, 2.7, { gable: 1 });
    K.table(P, 0, 0, -1.45, 0, 1.2, 0.55, 0.74, 0);
    manIn(P, 0, -2.0, 0, 'scholar', 'tell', { ob: 1, beard: 'beard', hat: 'tall' });
    K.stool(P, 0, 0, -2.0, 0.44);
    Obst.box(...P.w(0, -1.45), 0.65, 0.32, 0, '案');
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 5; i++) {
        if (r === 0 && i === 2) continue;
        const lx = -2.2 + i * 1.1 + (r & 1 ? 0.2 : 0),
          lz = -0.4 + r * 0.95;
        K.stool(P, lx, 0, lz, 0.38);
        manIn(
          P,
          lx,
          lz,
          PI + (2 - i) * -0.12,
          SR.pick(['man', 'merchant', 'worker', 'scholar', 'child', 'man']),
          SR.pick(['sit', 'sit', 'chat', 'sit']),
          { ob: 1, seat: 0.38 }
        );
      }
    for (const [x, z, y] of [
      [-3.0, 2.0, 2.6],
      [2.9, 2.1, -2.7],
      [3.2, 0.3, -2.0],
      [-3.1, -0.2, 1.9]
    ])
      manIn(P, x, z, y, 'man', 'listen', { ob: 1 });
    label('说书棚', -254.8, 20.8, 4.6, 2);
  }
  {
    const P = house(-263.2, 24.0, PI, {
      w: 6.8,
      d: 5.2,
      h: 2.8,
      front: 'hdw',
      back: 'wlw',
      left: 'w',
      right: 'w',
      turn: 1,
      roof: { rise: 2.6, over: 0.85, gob: 0.8, up: 0.18, gab: 1 },
      name: '解库'
    });
    K.sign(P, -4.75, 0.9, -0.6, PI + 0.12, '解', 'board', 0.95, { legs: 0.9 });
    Obst.circle(...P.w(-4.75, -0.6), 0.35, '招牌');
    manIn(P, -2.2, 1.7, 0, 'merchant', 'vend', { ly: BASEY });
    label('解库', -263.2, 24, 5.6);
  }
  {
    const P = pen(-265.2, 16.6, 0.06, 2, 3, '小亭');
    K.shed(P, 0, 0, 3.0, 2.2, 2.3, { gable: 1 });
    manIn(P, -0.4, -0.2, PI + 0.2, 'worker', 'vend', { ob: 1 });
    K.table(P, -0.2, 0, -0.75, 0, 1.5, 0.5, 0.74);
    Obst.box(...P.w(-0.2, -0.75), 0.8, 0.3, P.yaw, '案');
  }
  for (const [k, x, z, s] of [
    ['b1', -271.0, 16.4, 1.0],
    ['w1', -269.4, 26.4, 1.02],
    ['w3', -276.4, 21.4, 1.0],
    ['w0', -257.2, 27.8, 0.98],
    ['b3', -281.6, 15.8, 0.95],
    ['w2', -290.0, 18.2, 0.95]
  ])
    Trees.add(k, x, z, s);
  house(-277.0, 29.4, PI, {
    room: 'store',
    w: 9.4,
    d: 6,
    h: 2.8,
    front: 'wlwl',
    back: 'wwww',
    left: 'w',
    right: 'w',
    roof: { hip: 1, rise: 2.6, over: 0.95 },
    name: '瓦屋'
  });
  house(-287.2, 25.4, PI, {
    room: 'home',
    w: 8,
    d: 5.4,
    h: 2.8,
    front: 'wlwl',
    back: 'wwww',
    left: 'w',
    right: 'w',
    roof: { rise: 2.0 },
    name: '瓦屋'
  });
  // 街边闲人
  for (const [r, x, z, y, a] of [
    ['scholar', -258.6, 14.6, 0.8, 'talk'],
    ['scholar', -257.5, 14.9, -1.2, 'listen'],
    ['woman', -258.0, 0.6, 0.2, 'stand'],
    ['child', -257.3, 0.9, -0.6, 'child'],
    ['man', -266.9, 0.4, 0.3, 'arms'],
    ['merchant', -233.0 + 0.6, 17.0, 2.6, 'talk'],
    ['merchant', -231.5, 16.8, -2.0, 'listen'],
    ['worker', -219.2, 17.2, 2.9, 'squat'],
    ['man', -213.2, 17.0, 3.0, 'gaze'],
    ['woman', -212.2, 17.3, 2.7, 'stand']
  ])
    man(r, x, z, y, a);
}

/* 全部布景 */
function buildScenes() {
  buildRainbow();
  buildFlatBridge();
  buildSmallBridge();
  buildGate();
  sceneCountry();
  sceneRiver();
  sceneSuburb();
  sceneCity();
  sceneGroups();
  label('郊野村路', 212, 4, 5, 2);
  label('城楼', GT.x, GT.z, 17.8, 3);
  label('汴河', 78, 12, 2.4, 2);
  Trees.settle();
}
