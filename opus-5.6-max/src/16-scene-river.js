/* ============================================================
 * 16-scene-river  汴河虹桥（分图 5~9）：对岸码头、泊船、桥市、近岸
 * ============================================================ */
/* 桥面上的位置：a 沿桥（向对岸为正），b 横向 */
const onBridge = (a, b) => {
  const [x, z] = RB.world(a, b);
  return [x, z, RB.deck(a) + 0.03];
};
const RBOUT = Math.atan2(RB.p[0], RB.p[1]); // 朝 b>0 一侧
function bridgeStall(a, side, o = {}) {
  const [x, z] = onBridge(a, side * 3.12),
    y = Math.min(RB.deck(a - 0.8), RB.deck(a + 0.8)) + 0.02;
  return stall(x, z, side > 0 ? RBOUT + PI : RBOUT, Object.assign({ y, lay: 'hi', l: 1.6, r: 1.2, uh: 2.3, uz: -0.1 }, o));
}
function bridgeMan(a, b, yaw, act, o = {}) {
  const [x, z, y] = onBridge(a, b);
  return man(
    o.role || SR.pick(['man', 'worker', 'merchant', 'scholar', 'man', 'boatman']),
    x,
    z,
    yaw,
    act,
    Object.assign({ y, lay: 'hi' }, o)
  );
}

function sceneRiver() {
  // ---------- 对岸码头（分图 5）----------
  {
    // 街边敞着门脸的瓦房食店，山花朝左
    const P = house(135.6, -14.6, 0.02, {
      w: 6.6,
      d: 4.2,
      h: 2.6,
      front: 'oooo',
      back: 'wwlw',
      left: 'o',
      right: 'w',
      nolin: 1,
      roof: { hip: 1, rise: 2.2, over: 0.85, up: 0.2, gab: 1 },
      name: '食店'
    });
    K.at(P, 0, 0, 2.1, 0, () => K.eaveMat(P, -3.3, 3.3, 2.62, 0.1, 0.34, 0.4));
    aside(883, () => {
      dine(P, -1.95, 0.75, 0, 3, { ly: BASEY, ob: 0, roles: ['farmer', 'man', 'merchant'] });
      dine(P, 0.35, 0.8, 0, 2, { ly: BASEY, ob: 0 });
      manIn(P, 2.35, -0.55, 0.2, 'worker', 'cook', { ly: BASEY, props: ['ladle'] });
    });
    K.table(P, 2.4, BASEY, 0.1, 0, 1.3, 0.6, 0.76);
    K.tub(P, 2.65, BASEY, 1.25, 0.4, 0.62);
    for (const x of [-1.95, 0.3]) {
      K.table(P, x, BASEY, -1.05, 0, 1.5, 0.62, 0.72);
      for (const q of [1, -1]) K.bench(P, x, BASEY, -1.05 + q * 0.6, 0, 1.35, 0.42);
    }
  }
  {
    const P = pen(135.6, -20.8, 0.1, 3, 5.4, '亭');
    K.pavilion(P, 3.2, 2.4, 2.0);
    K.foot(P, 3.9, 3.9, '亭', 0, 0, 0.15);
    manIn(P, -0.6, 0.3, 0, 'scholar', 'sit', { ly: 0.26, seat: 0.4 });
    K.stool(P, -0.6, 0.26, 0.3);
    manIn(P, 0.7, 0.2, -0.6, 'man', 'talk', { ly: 0.26 });
  }
  {
    const P = built(119.0, -10.1, -0.6, { w: 7.4, d: 4.2, h: 2.6, name: '食店' }, K.wharfInn);
    K.foot(P, 6.5, 2.1, '席棚', -0.6, 3.45, 0.1);
    Obst.circle(...P.w(2.85, 4.5), 0.16, '伞柱');
    Obst.circle(...P.w(3.95, 2.72), 0.5, '箍桶');
    dine(P, -2.1, 0.1, 0, 4, { ly: 0.235, ob: 0 });
    dine(P, 0.5, -0.1, 0, 4, { ly: 0.235, ob: 0 });
    manIn(P, 2.7, -0.9, 0.3, 'worker', 'cook', { ly: 0.235, props: ['ladle'] });
    K.table(P, 2.75, 0.235, -0.35, 0, 1.2, 0.6, 0.78);
    {
      const s = P.w(3.0, -1.2);
      smokeAt(s[0], 4.9, s[1], 1);
    }
    // 右山外接着的白布棚
    const q = P.w(6.5, 0.6),
      Q = pen(q[0], q[1], -0.6, 3.4, 3.2, '布篷');
    K.shed(Q, 0, 0, 5.0, 3.3, 2.4, { white: 1, col: [0.8, 0.73, 0.58] });
    dine(Q, -1.35, 0, 0, 3, { roles: ['porter', 'boatman', 'worker', 'merchant'] });
    dine(Q, 1.35, -0.1, 0, 4, { roles: ['porter', 'boatman', 'man'] });
    manIn(Q, 0, -1.0, 0, 'worker', 'serve', { ob: 1 });
    K.at(Q, 0, 0, -1.42, 0, () => {
      K.bay(Q, -2.3, -0.75, 0.02, 2.2, 'm');
      K.bay(Q, 0.75, 2.3, 0.02, 2.2, 'm');
    });
    K.pennants(
      Q,
      [-0.15, -0.1, 2.75],
      [0.95, 4.7, 2.35],
      [
        [-2.45, 2.42, 1.62],
        [2.45, 2.42, 1.62]
      ]
    );
    Obst.circle(...Q.w(-0.15, 2.75), 0.15, '旗竿');
    // 河沿的板栏
    const R = pen(114.0, -7.5, -PI / 4, 4.2, 1.6, '板栏', 0);
    K.bankRail(R, 7.8);
    Obst.seg(...R.w(-3.9, 0), ...R.w(3.9, 0), 0.3, '板栏');
    label('码头食店', 120, -8.6, 5.4);
  }
  {
    const P = house(118.2, -25.0, 0.02, {
      w: 7.0,
      d: 4.2,
      h: 2.6,
      base: 0.22,
      front: 'hol',
      back: 'www',
      left: 'w',
      right: 'w',
      roof: { rise: 1.65 },
      name: '王家纸马'
    });
    K.sign(P, -3.9, 0.5, 2.7, 0.25, '王家纸马', 'board', 1.9, { legs: 0.5 });
    Obst.circle(...P.w(-3.9, 2.7), 0.35, '招牌');
    manIn(P, -2.2, 0.9, 0, 'man', 'vend', { ly: 0.235 });
    manIn(P, 0.2, 0.5, 0, 'woman', 'stand', { ly: 0.235 });
    {
      const c = P.c,
        f = P.f;
      c.edge(1);
      // 门前一架纸货：矮脚柜上一层层码着纸，往上一层收一层，顶上插一朵纸花
      const X = 2.6,
        Z = 2.75,
        Q = new RNG(505),
        PAPER = [
          [0.86, 0.79, 0.63],
          [0.82, 0.74, 0.56],
          [0.88, 0.82, 0.68],
          [0.8, 0.66, 0.42],
          [0.76, 0.5, 0.38]
        ];
      c.tex(TX.wood).col([0.46, 0.33, 0.21]);
      for (const [a, b] of [
        [1, 1],
        [1, -1],
        [-1, -1],
        [-1, 1]
      ])
        c.box(X + a * 0.5, 0, Z + b * 0.38, 0.08, 0.74, 0.08);
      c.box(X, 0.7, Z, 1.14, 0.05, 0.9);
      c.box(X, 0.12, Z, 1.06, 0.05, 0.82);
      c.tex(TX.mullion).col([0.66, 0.5, 0.33]);
      c.box(X, 0.16, Z, 0.98, 0.55, 0.74);
      let y = 0.75;
      for (let i = 0; i < 7; i++) {
        const w = 1.04 - i * 0.115,
          d = 0.8 - i * 0.085,
          h = 0.25 - i * 0.012,
          n = Math.max(2, 5 - (i >> 1)),
          m = Math.max(2, 4 - (i >> 1));
        c.tex(TX.plank).col([0.6, 0.45, 0.29]);
        c.box(X, y, Z, w + 0.05, 0.022, d + 0.05);
        c.tex(TX.plain).col([0.78, 0.69, 0.52]);
        c.box(X, y + 0.022, Z, w - 0.05, h - 0.03, d - 0.05);
        // 一沓一沓的纸，四面露头
        f.tex(TX.plain).edge(1);
        for (const e of [1, -1]) {
          for (let k = 0; k < n; k++) {
            f.col(Q.pick(PAPER), Q.r(0.92, 1.06));
            f.box(
              X + ((k + 0.5) / n - 0.5) * (w - 0.02),
              y + 0.022,
              Z + e * (d / 2 - 0.035),
              (w - 0.02) / n - 0.018,
              (h - 0.03) * Q.r(0.82, 1),
              0.07
            );
          }
          for (let k = 0; k < m; k++) {
            f.col(Q.pick(PAPER), Q.r(0.92, 1.06));
            f.box(
              X + e * (w / 2 - 0.035),
              y + 0.022,
              Z + ((k + 0.5) / m - 0.5) * (d - 0.14),
              0.07,
              (h - 0.03) * Q.r(0.82, 1),
              (d - 0.14) / m - 0.018
            );
          }
        }
        y += h;
      }
      c.tex(TX.wood).col([0.5, 0.36, 0.23]);
      c.rod([X, y - 0.05, Z], [X, y + 0.3, Z], 0.018, 0.012, 5);
      f.tex(TX.plain).col([0.72, 0.38, 0.28]);
      f.ball(X, y + 0.36, Z, 0.09, 0.085, 0.09, 7, 5);
      const [ox, oz] = P.w(X, Z);
      Obst.circle(ox, oz, 0.72, '纸楼阁');
    }
    man('woman', 117.4, -21.4, PI, 'offer', { ob: 1 });
    label('王家纸马', 118.2, -25, 5.0, 2);
  }
  house(128.8, -21.6, 0.03, {
    room: 'home',
    w: 7.4,
    d: 4.2,
    h: 2.5,
    front: 'wdl',
    back: 'www',
    left: 'w',
    right: 'w',
    roof: { rise: 1.6 },
    name: '民舍'
  });
  // 纸马铺右首的小酒家（分图 5 上）：门前立杆扎的彩楼欢门，边上垂一幅布幌，斜搁着两架格板
  aside(905, () => {
    const P = pen(130.0, -17.95, 0.03, 3, 6, '小彩楼');
    K.cailou(P, 0, 0, 3.6, 5.2, { lv: [2.7, 3.45], n: 4, gap: [1, 3], d: 0.8, seed: 12 });
    K.table(P, 0.45, 0, 0.05, 0, 1.25, 0.5, 0.74);
    manIn(P, 0.5, -0.62, 0, 'worker', 'vend');
    const c = P.c,
      f = P.f;
    c.tex(TX.wood).col([0.5, 0.36, 0.23]).edge(1);
    for (const x of [-3.05, -2.0]) c.rod([x, -0.1, 0.1], [x, 3.0, 0.1], 0.045, 0.038, 6);
    c.rod([-3.2, 2.86, 0.1], [-1.85, 2.86, 0.1], 0.032, 0.032, 5);
    K.banner(P, [-2.95, 2.82, 0.1], [-2.1, 2.82, 0.1], 1.55, '');
    // 格板：两腿一撑，板面往后仰
    for (const [x, z, q] of [
      [-2.75, 0.95, 0.25],
      [-1.7, 1.15, 0.12]
    ])
      K.at(P, x, 0, z, q, () => {
        c.tex(TX.wood).col([0.42, 0.3, 0.19]);
        for (const e of [1, -1]) {
          c.beam(e * 0.36, 0, 0.26, e * 0.36, 1.32, -0.16, 0.05, 0.05);
          c.beam(e * 0.33, 0, -0.42, e * 0.33, 1.16, -0.13, 0.04, 0.04);
        }
        for (const [y, w] of [
          [0.3, 0.05],
          [0.75, 0.04],
          [1.24, 0.05]
        ])
          c.beam(-0.36, y, lerp(0.26, -0.16, y / 1.32), 0.36, y, lerp(0.26, -0.16, y / 1.32), w, 0.05);
        c.tex(TX.lattice).col([0.6, 0.46, 0.3]);
        const at = (a, y) => [a, y, lerp(0.26, -0.16, y / 1.32) - 0.012];
        c.quad(at(-0.35, 0.3), at(0.35, 0.3), at(0.35, 1.24), at(-0.35, 1.24), true);
        f.tex(TX.wood).col([0.46, 0.33, 0.21]);
        for (let i = 1; i < 4; i++) f.beam(...at(lerp(-0.36, 0.36, i / 4), 0.3), ...at(lerp(-0.36, 0.36, i / 4), 1.24), 0.022, 0.03);
      });
    for (const [x, z, r] of [
      [-2.75, 0.85, 0.42],
      [-1.7, 1.05, 0.42],
      [-2.5, 0.1, 0.62]
    ]) {
      const [a, b] = P.w(x, z);
      Obst.circle(a, b, r, '格板');
    }
    Obst.box(...P.w(0.45, 0.05), 0.7, 0.32, P.yaw, '彩楼桌');
  });
  stall(122.8, -19.8, -0.55, { kind: 'wood', n: 6, buyers: 1, umb: 0, act: 'stand' });
  man('worker', 126.2, -17.6, 0.4, 'yokeRest', { props: ['poleBox'] });
  // 临河两座相连的酒楼（分图 6）：右边长檐的酒店，左边山花朝河的酒家，当中一条挂帘的过道
  {
    const P = built(99.2, -17.1, 0.02, { w: 12.6, d: 5.8, h: 3.0, name: '临河酒店' }, P => K.innHall(P));
    dine(P, -4.95, 1.25, 0, 3, { ly: 0.31, ob: 0 });
    dine(P, -2.15, 1.25, 0, 4, { ly: 0.31, ob: 0 });
    dine(P, -4.7, -1.2, 0, 3, { ly: 0.31, ob: 0 });
    dine(P, -1.9, -1.2, 0, 4, { ly: 0.31, ob: 0 });
    manIn(P, -3.5, 0.05, -0.6, 'worker', 'serve', { ly: 0.31 });
    Obst.box(...P.w(-7.35, -1.5), 1.1, 1.2, P.yaw, '过道');
    smokeAt(103, 6.0, -18, 1.1);
    label('临河酒店', 99, -17, 6.6);
  }
  {
    const P = built(86.6, -17.0, 0.0, { w: 8.4, d: 4.8, h: 2.9, name: '酒家' }, P => K.innGable(P));
    K.cailou(P, 0.4, -3.0, 5.0, 8.2, { yaw: PI, lv: [3.0, 4.1], n: 6, gap: [1, 5], seed: 8 });
    P.c.edge(1).tex(TX.wood).col(WL);
    P.c.rod([-1.7, 5.35, -3.0], [-4.35, 5.5, -3.0], 0.035, 0.028, 5);
    K.banner(P, [-4.25, 5.47, -3.0], [-2.95, 5.4, -3.0], 1.75, '');
    // 墙角外一根方柱立在石础上，顶上安个小托；角柱上头斜出一块白牌，牌上一方印记认不出字
    P.c.edge(1).tex(TX.stone).col([0.6, 0.53, 0.43]).box(4.62, -0.1, 2.95, 0.62, 0.32, 0.42, 1);
    P.c.tex(TX.wood).col([0.6, 0.42, 0.3]).box(4.62, 0.2, 2.95, 0.15, 4.35, 0.15);
    P.c.beam(4.4, 4.6, 2.95, 4.84, 4.6, 2.95, 0.12, 0.09);
    P.c.box(4.42, 4.62, 2.95, 0.07, 0.16, 0.12).box(4.82, 4.62, 2.95, 0.07, 0.16, 0.12);
    K.sign(P, 4.02, 2.78, 2.62, 0, '', 'seal', 1.15);
    Obst.circle(...P.w(4.62, 2.95), 0.2, '旗杆');
    Obst.box(...P.w(-5.05, 0), 0.92, 1.95, P.yaw, '食摊');
    label('彩楼酒家', 86.6, -18, 7.4);
    aside(861, () => {
      dine(P, 2.95, 1.3, PI / 2, 3, { ly: 0.29, ob: 0 });
      dine(P, 2.95, -0.75, PI / 2, 2, { ly: 0.29, ob: 0 });
      manIn(P, -3.4, 0.35, -PI / 2, 'worker', 'vend', { ly: 0.17 });
      manIn(P, -5.1, -1.35, PI / 2, 'man', 'eat', { seat: 0.4, props: ['bowl'] });
      manIn(P, -5.1, 0.05, PI / 2, 'worker', 'drink', { seat: 0.4, props: ['cup'] });
    });
  }
  {
    const P = house(70.8, -28.0, -0.08, {
      w: 6.4,
      d: 4.2,
      h: 2.6,
      front: 'ooh',
      back: 'www',
      left: 'w',
      right: 'w',
      roof: { rise: 1.65 },
      name: '街铺'
    });
    dine(P, -1.4, 0.3, 0, 4, { ly: BASEY, ob: 0 });
    manIn(P, 2.0, 0.7, 0, 'worker', 'vend', { ly: BASEY });
    K.goods(P, 2.0, BASEY + 0.88, 1.9, 'baskets', 3, 0.5, 4);
    const Q = pen(74.6, -24.2, 0.1, 2, 2, '露天座', null);
    dine(Q, 0, 0, 0.1, 3);
  }
  house(81.4, -30.6, 0.04, {
    room: 'home',
    w: 7.2,
    d: 4.2,
    h: 2.5,
    front: 'olo',
    back: 'www',
    left: 'w',
    right: 'w',
    roof: { rise: 1.6 },
    name: '民舍'
  });
  house(100.6, -32.6, 0.05, {
    room: 'home',
    w: 8.4,
    d: 4.4,
    h: 2.6,
    front: 'wldw',
    back: 'wwww',
    left: 'w',
    right: 'w',
    roof: { rise: 1.7 },
    name: '民舍'
  });
  house(110.4, -29.0, 0.05, {
    room: 'home',
    w: 6.6,
    d: 4.2,
    h: 2.5,
    front: 'odl',
    back: 'www',
    left: 'w',
    right: 'w',
    roof: { rise: 1.6 },
    name: '民舍'
  });
  house(126.4, -32.4, 0, {
    room: 'home',
    w: 7.4,
    d: 4.0,
    h: 2.3,
    front: 'wdw',
    back: 'www',
    left: 'w',
    right: 'w',
    roof: { kind: 'thatch', rise: 1.8 },
    name: '田舍'
  });
  // 临水酒楼：水阁架在桩上，右手一座瓦顶食棚（分图 7）
  {
    const P = built(54.6, -20.4, 0.0, { w: 10.2, d: 5.0, h: 3.0, name: '临水酒楼' }, P => K.waterInn(P));
    dine(P, 1.4, 4.05, 0, 4, { ly: 0.73, ob: 0 });
    dine(P, 4.05, 4.05, 0, 3, { ly: 0.73, ob: 0 });
    dine(P, 3.6, 0.9, 0, 4, { ly: 0.31, ob: 0 });
    manIn(P, 1.1, 1.3, -1.2, 'worker', 'serve', { ly: 0.31 });
    Obst.box(...P.w(2.72, 4.05), 2.85, 1.55, P.yaw, '水阁');
    Obst.box(...P.w(5.98, 4.18), 0.68, 1.25, P.yaw, '晒台');
    Obst.box(...P.w(-0.5, 3.95), 0.58, 1.3, P.yaw, '石阶');
    label('临水酒楼', 54.6, -20.4, 6.4);
    smokeAt(51, 5.8, -21, 1);
    const Q = pen(62.7, -19.1, 0.02, 3, 3, '食棚');
    K.shed(Q, 0, 0, 5.0, 3.0, 2.5, { tile: 1, rx: 0.25, rw: 5.3 });
    dine(Q, -1.2, 0, 0, 4, { roles: ['merchant', 'scholar', 'man'] });
    dine(Q, 1.3, 0, 0, 3);
  }
  house(47.4, -36.8, 0.03, {
    room: 'store',
    w: 8.6,
    d: 4.6,
    h: 2.6,
    front: 'olwo',
    back: 'wwww',
    left: 'w',
    right: 'w',
    roof: { rise: 1.75 },
    name: '民舍'
  });
  house(58.6, -35.4, 0.06, {
    room: 'home',
    w: 7.2,
    d: 4.4,
    h: 2.5,
    front: 'wdl',
    back: 'www',
    left: 'w',
    right: 'w',
    roof: { rise: 1.6 },
    name: '民舍'
  });
  house(32.4, -37.4, 0, {
    room: 'home',
    w: 7.6,
    d: 4.4,
    h: 2.5,
    front: 'ldw',
    back: 'www',
    left: 'w',
    right: 'w',
    roof: { rise: 1.6 },
    name: '民舍'
  });
  K.fence(
    null,
    [
      [37.0, -34.4],
      [41.6, -34.6]
    ],
    1.2
  );
  {
    const P = house(19.6, -34.2, -0.05, {
      w: 6.8,
      d: 4.0,
      h: 2.3,
      front: 'oow',
      back: 'www',
      left: 'o',
      right: 'w',
      roof: { kind: 'thatch', rise: 1.8 },
      name: '茅店'
    });
    dine(P, -1.6, 0.2, 0, 4, { ly: BASEY, ob: 0 });
    dine(P, 0.6, 0.2, 0, 3, { ly: BASEY, ob: 0 });
  }
  for (const [k, x, z, s] of [
    ['w1', 110.0, -11.8, 1.05],
    ['w4', 112.6, -14.4, 1.0],
    ['w3', 47.0, -18.2, 1.12],
    ['w2', 44.6, -22.4, 0.95],
    ['w2', 24.8, -25.4, 0.95],
    ['w0', 131.6, -28.4, 0.95],
    ['b1', 92.0 + 3.4, -23.2 - 14, 0.9],
    ['w0', 75.6, -34.4, 0.95],
    ['b0', 66.0, -33.4, 0.95],
    ['w1', 41.6, -39.6, 0.9],
    ['w3', 26, -39.4, 0.95],
    ['w2', 142.0, -18.4, 0.9]
  ])
    Trees.add(k, x, z, s);
  man('merchant', 104.8, -12.9, 0.4, 'gaze', { ob: 1 });
  man('scholar', 92.4, -13.2, -0.5, 'talk', { ob: 1 });
  man('man', 91.6, -12.5, 2.4, 'stand', { ob: 1 });
  man('man', 80.0, -16.4, 0.2, 'arms', { ob: 1 });
  man('merchant', 67.8, -17.0, 0.3, 'stand', { ob: 1 });
  man('worker', 68.6, -16.6, -1.9, 'talk', { ob: 1 });

  // ---------- 桥头对岸的市面 ----------
  stall(21.4, -24.1, -0.6, { kind: 'baskets', buyers: 1, seed: 5, sit: 1 });
  stall(4.3, -22.3, 0.1, { kind: 'fruit', buyers: 2, seed: 7, r: 1.5, col: [0.7, 0.56, 0.38] });
  stall(-5.95, -23.6, -0.05, { kind: 'baskets', buyers: 1, seed: 9 });
  {
    const P = pen(-18.25, -23.9, -0.05, 3, 3, '食摊', 0);
    // 坡上垫平的一块土台
    P.c.edge(0.25).tex(TX.earth).col([0.7, 0.575, 0.4]);
    P.c.loft(
      [
        [-1.0, 0.75, 1.1],
        [-0.45, 0.42, 0.6],
        [0.0, 0.1, 0.14],
        [0.04, -0.1, -0.1]
      ].map(([y, e, g]) =>
        Array.from({ length: 24 }, (_, i) => {
          const t = (i / 24) * TAU,
            k = v => Math.sign(v) * Math.pow(Math.abs(v), 0.32),
            n = 1 + 0.03 * Math.sin(i * 2.3 + y * 5);
          return [k(Math.cos(t)) * (1.8 + e) * n, y, k(Math.sin(t)) * (1.25 + g) * n];
        })
      ),
      true,
      2,
      true
    );
    K.shed(P, 0, 0, 3.3, 2.2, 2.3, { tile: 1, rw: 3.9 });
    dine(P, -0.5, 0, 0, 4, { ly: 0.04 });
    manIn(P, 1.1, -0.3, -0.4, 'worker', 'cook', { ob: 1, ly: 0.04, props: ['ladle'] });
  }
  {
    // 对岸一排架在桩上的食店（分图 9），从桥头往左：大水阁、摊子、长条瓦房、瓦棚、柳树、小屋
    const P = built(-11.85, -22.55, -0.2, { w: 7.6, d: 3.0, h: 2.9, name: '临河食店' }, K.riverRow);
    dine(P, -0.05, 0.05, 0, 4, { ly: 0.43, ob: 0, roles: ['scholar', 'merchant'] });
    dine(P, 2.55, -0.05, 0, 3, { ly: 0.43, ob: 0 });
    const Q = built(-1.8, -19.9, -0.4, { w: 6.8, d: 3.9, h: 3.0, name: '水阁' }, K.riverHall);
    aside(977, () => {
      dine(Q, -2.4, 0.95, 0.02, 3, { ly: 0.51, ob: 0 });
      dine(Q, 0.4, 1.0, -0.03, 2, { ly: 0.51, ob: 0, roles: ['merchant', 'man'] });
      manIn(Q, -0.9, -0.3, 0.4, 'worker', 'serve', { ly: 0.51 });
      P.use(); // 两座房的笔交替用，换回来再画
      dine(P, -2.6, 0.25, 0, 2, { ly: 0.43, ob: 0, roles: ['scholar'] });
    });
    Q.use();
    for (const [x, z] of [
      [-2.2, -0.95],
      [1.6, -0.85]
    ]) {
      K.table(Q, x, 0.51, z, 0, 1.5, 0.62, 0.72);
      for (const s of [1, -1]) K.bench(Q, x, 0.51, z + s * 0.64, 0, 1.4, 0.42);
    }
    const R = built(-28.2, -23.3, 0.02, { w: 3.2, d: 1.6, h: 2.3, y: -0.12, name: '小屋' }, K.slatRoom);
    Obst.seg(...R.w(1.8, -0.62), ...R.w(5.7, -0.62), 0.25, '草头墙');
    label('水阁', -1.8, -19.9, 5.2);
  }
  for (const [x, z, w, fr, n] of [
    [4.8, -32.6, 7.2, 'ohl', '街铺'],
    [-5.0, -33.2, 8.0, 'oloo', '街铺'],
    [-15.6, -33.6, 8.6, 'wldl', '民舍'],
    [-25.8, -33.8, 7.4, 'odw', '民舍']
  ]) {
    const P = house(x, z, 0.02, {
      w,
      d: 4.4,
      h: 2.6,
      front: fr,
      back: 'www',
      left: 'w',
      right: 'w',
      roof: { rise: 1.7 },
      name: n,
      room: fr[0] === 'w' ? 'home' : 0
    });
    if (fr[0] === 'o') {
      manIn(P, -w * 0.32, 0.6, 0, 'man', SR.pick(['vend', 'talk']), { ly: BASEY });
      K.table(P, -w * 0.32, BASEY, 1.25, 0, 1.4, 0.6, 0.74);
    }
    if (fr.endsWith('oo')) dine(P, w * 0.25, 0, 0, 4, { ly: BASEY, ob: 0 });
  }
  for (const [k, x, z, s] of [
    ['w0', -20.6, -24.4, 0.92],
    ['w3', -30.6, -24.9, 0.95],
    ['w1', -41.0 + 0.3, -40, 0.9],
    ['b1', -10.4, -37.6, 0.9],
    ['w2', -31.4, -38.6, 0.95],
    ['w4', 10.8, -36.6, 0.95]
  ])
    if (riverSD(x, z) > 2.2) Trees.add(k, x, z, s);

  // ---------- 虹桥上下 ----------
  bridgeStall(-15.4, -1, { kind: 'baskets', seed: 11, buyers: 0, r: 1.25 });
  bridgeStall(-12.2, -1, { kind: 'cloth', n: 5, seed: 12, umb: 0, shed: [2.1, 1.7, 2.1], buyers: 0 });
  bridgeStall(-9.0, -1, { kind: 'fruit', n: 5, seed: 13, r: 1.25, col: [0.72, 0.6, 0.42] });
  bridgeStall(-13.9, 1, { kind: 'fruit', n: 4, seed: 14, r: 1.25 });
  bridgeStall(-10.6, 1, { kind: 'baskets', n: 4, seed: 15, umb: 0, shed: [2.1, 1.7, 2.1] });
  bridgeStall(13.0, 1, { kind: 'baskets', n: 4, seed: 16, r: 1.25 });
  bridgeStall(12.2, -1, { kind: 'cloth', n: 5, seed: 17, r: 1.25, col: [0.68, 0.55, 0.38] });
  // 倚栏看船的人：迎船一侧最挤，指点呼喊
  {
    const L = [
      'lean',
      'lean',
      'shout',
      'lean',
      'point',
      'lean',
      'wavearm',
      'lean',
      'lean',
      'shout',
      'lean',
      'lean',
      'point',
      'lean',
      'lean',
      'lean',
      'wavearm',
      'lean'
    ];
    for (let i = 0; i < 17; i++)
      bridgeMan(-6.4 + i * 0.86 + SR.r(-0.06, 0.06), 3.72, RBOUT + SR.r(-0.14, 0.14), L[i], { rail: 1.05, ex: 1 });
    for (let i = 0; i < 11; i++)
      bridgeMan(-5.4 + i * 1.18 + SR.r(-0.12, 0.12), -3.72, RBOUT + PI + SR.r(-0.16, 0.16), i % 4 === 2 ? 'gaze' : 'lean', { rail: 1.05 });
    bridgeMan(-3.6, 2.96, RBOUT, 'gaze');
    bridgeMan(1.0, 2.94, RBOUT + 0.2, 'shout');
    bridgeMan(5.4, 2.95, RBOUT - 0.1, 'point');
  }
  label('虹桥', 3, -2.3, 8.2, 3);

  // ---------- 桥南头左侧的棚摊（分图 9）----------
  {
    const P = pen(-22.2, 10.2, 0.12, 3, 3, '席棚');
    K.shed(P, 0, 0, 4.8, 2.9, 2.35);
    dine(P, -1.1, 0, 0, 3);
    K.table(P, 1.3, 0, 0.3, 0, 1.6, 0.7, 0.76, 0);
    K.goods(P, 1.3, 0.76, 0.3, 'cloth', 5, 0.6, 3);
    manIn(P, 1.3, -0.55, 0, 'merchant', 'vend', { ob: 1 });
    Obst.box(...P.w(1.3, 0.3), 0.85, 0.42, P.yaw, '案');
  }
  {
    const P = pen(-17.2, 7.4, 0.22, 3, 3, '席棚');
    K.shed(P, 0, 0, 4.6, 2.8, 2.35);
    K.table(P, -1.0, 0, 0.35, 0, 1.8, 0.7, 0.76, 0);
    K.goods(P, -1.0, 0.76, 0.35, 'baskets', 4, 0.6, 8);
    K.table(P, 1.1, 0, 0.35, 0, 1.7, 0.7, 0.76, 0);
    K.goods(P, 1.1, 0.76, 0.35, 'cloth', 5, 0.6, 5);
    manIn(P, -1.0, -0.5, 0, 'woman', 'vend', { ob: 1 });
    manIn(P, 1.1, -0.5, 0, 'worker', 'vend', { ob: 1 });
    manIn(P, -0.4, 1.45, PI, 'scholar', 'offer', { ob: 1 });
    manIn(P, 1.3, 1.5, PI, 'man', 'point', { ob: 1 });
    Obst.box(...P.w(0, 0.35), 1.95, 0.45, P.yaw, '案');
  }
  stall(-13.2, 9.6, 0.5, { ground: 1, umb: 0, kind: 'jars', n: 8, seller: 1, act: 'squat', buyers: 2, seed: 3 });
  K.goods(pen(-15.2, 11.9, 0, 2, 1, '木料'), 0, 0, 0, 'wood', 6, 1);
  Obst.box(-15.2, 11.9, 1.05, 0.55, 0, '铁器木料');
  stall(-25.9, 14.6, 1.0, { kind: 'baskets', n: 4, r: 1.6, uh: 2.5, col: [0.66, 0.52, 0.36], buyers: 1, seed: 21 });
  stall(-13.6, 15.4, 0.75, { kind: 'fruit', n: 4, r: 1.5, uh: 2.45, buyers: 1, seed: 22 });
  {
    const P = pen(4.6, 11.9, 0, 3, 3, '食摊');
    K.shed(P, 0, 0, 4.2, 2.3, 2.3);
    dine(P, -1.0, 0, 0, 3, { roles: ['boatman', 'porter', 'worker'] });
    manIn(P, 1.2, -0.3, -0.5, 'worker', 'cook', { ob: 1, props: ['ladle'] });
    K.table(P, 1.2, 0, 0.45, 0, 1.2, 0.6, 0.76);
    Obst.box(...P.w(1.2, 0.45), 0.65, 0.36, 0, '案');
  }
  stall(10.4, 12.0, 0.0, { kind: 'baskets', n: 4, seed: 24, buyers: 0, r: 1.3 });

  // ---------- 近岸屋舍（分图 7~9 下缘，露出瓦顶）----------
  {
    const P = house(1.4, 25.6, -PI / 2 - 0.16, {
      w: 9.6,
      d: 7.2,
      h: 3.0,
      base: 0.3,
      front: 'ooloo',
      back: 'wwwww',
      left: 'ww',
      right: 'ow',
      roof: { rise: 3.5, over: 1.0, gob: 0.95, up: 0.3, gab: 1 },
      name: '桥头大店'
    });
    dine(P, -3.2, 1.5, 0, 4, { ly: 0.31, ob: 0 });
    dine(P, -1.0, 1.5, 0, 4, { ly: 0.31, ob: 0 });
    dine(P, 3.0, 1.5, 0, 3, { ly: 0.31, ob: 0 });
    manIn(P, 1.0, 0.4, 0, 'worker', 'serve', { ly: 0.31 });
    label('桥头酒食店', 1.4, 25.6, 7);
    smokeAt(3.4, 6.4, 27, 1);
  }
  {
    const P = house(13.2, 20.6, 0, {
      w: 11.0,
      d: 4.6,
      h: 2.8,
      base: 0.25,
      front: 'ooooo',
      back: 'lwlwl',
      left: 'w',
      right: 'w',
      roof: { rise: 1.9 },
      name: '临河食店'
    });
    for (const x of [-4.1, -1.7, 0.8, 3.4]) dine(P, x, 0.3, 0, SR.pick([3, 4, 4]), { ly: 0.262, ob: 0 });
    manIn(P, 4.8, -0.8, -0.4, 'worker', 'cook', { ly: 0.262, props: ['ladle'] });
    const Q = pen(12.6, 25.0, 0, 5, 3, '露天座');
    K.umbrella(Q, -2.6, 0, 1.7, 2.5, { col: [0.7, 0.57, 0.4] });
    K.umbrella(Q, 2.8, 0.1, 1.6, 2.45);
    dine(Q, -2.6 + 0.0, 1.0 - 1.9, 0, 4);
    dine(Q, 2.8, -0.95, 0, 3);
    smokeAt(17.6, 5.2, 20.6, 1);
  }
  house(12.0, 31.4, PI, {
    room: 'store',
    w: 11.0,
    d: 5.0,
    h: 2.7,
    front: 'wllw',
    back: 'wwww',
    left: 'w',
    right: 'w',
    roof: { rise: 2.0 },
    name: '瓦屋'
  });
  house(-6.2, 33.0, -PI / 2, {
    room: ['store', 'jar'],
    w: 7.6,
    d: 5.6,
    h: 2.7,
    front: 'ohl',
    back: 'www',
    left: 'w',
    right: 'w',
    roof: { rise: 2.1 },
    name: '瓦屋'
  });
  house(26.2, 26.2, PI + 0.04, {
    room: 'store',
    w: 8.2,
    d: 5.8,
    h: 2.8,
    front: 'wlw',
    back: 'www',
    left: 'w',
    right: 'w',
    turn: 1,
    roof: { rise: 3.0, over: 0.9, gob: 0.85, up: 0.2, gab: 1 },
    name: '瓦屋'
  });
  house(34.2, 29.6, 0.1, {
    room: 'home',
    w: 6.4,
    d: 4.0,
    h: 2.3,
    front: 'wdw',
    back: 'www',
    left: 'w',
    right: 'w',
    roof: { kind: 'thatch', rise: 1.8 },
    name: '草屋'
  });
  for (const [k, x, z, s] of [
    ['w1', 32.6, 17.2, 1.32],
    ['w3', 20.4, 26.6, 1.08],
    ['w2', 38.2, 18.4, 0.85],
    ['b1', 23.6, 34, 0.95],
    ['w0', 41.8, 33.6, 0.95],
    ['w4', 5.6, 35.0, 0.95],
    ['w2', -12.0, 38.2, 0.9]
  ])
    Trees.add(k, x, z, s);
  man('man', 27.6, 16.4, -0.6, 'point', { ob: 1 });
  man('scholar', 28.6, 17.1, -0.9, 'gaze', { ob: 1 });
  man('worker', 29.6, 17.5, -0.4, 'arms', { ob: 1 });

  // ---------- 泊船 ----------
  const boatmen = (b, n = 2) => {
    const S = b.S,
      l = S.L / 2,
      sp = [
        [0.0, l * 0.6, PI, 'squat'],
        [0.95, l * 0.59, -1.2, 'talk'],
        [-0.6, -l * 0.66, 0.6, 'cook'],
        [0.5, -l * 0.72, PI, 'stand'],
        [-0.7, l * 0.56, 1.4, 'gaze']
      ];
    const k = SR.i(3);
    for (let i = 0; i < n; i++) {
      const q = sp[(i + k) % sp.length];
      if (S.B > 2) crewOn(b, 'boatman', q[0], q[1], q[2] + SR.r(-0.3, 0.3), q[3]);
    }
  };
  {
    const b = moor('cao2', 'F', 140.6, 16, { mast: 0 });
    boatmen(b, 2);
  }
  {
    const b = moor('peng', 'F', 133.2, 7.4);
    boatmen(b, 1);
  }
  {
    const b = moorPerp('cao', 'F', 123.2, 1.9, { tilt: -0.45 });
    b.unload = 1;
    crewOn(b, 'boatman', 0, 7.8, 0.1, 'point'); // 立在船头两块跳板当中，朝岸上比画
    // 坐在绞关跟前的货包上，对着舱口点数记账，两边让出脚夫的路
    crewOn(b, 'merchant', 0, 5.12, 2.75, 'write', { seat: 0.3, props: ['perch', 'book', 'brush'] });
  }
  {
    const b = moor('cao2', 'F', 104.6, -8.6, { mast: 0 });
    boatmen(b, 2);
  }
  {
    const b = moor('ke2', 'F', 86.6, -10, { mast: 0 });
    boatmen(b, 3);
  }
  {
    const b = moor('cao', 'F', 95.4, -9, { mast: 0, row: 5.2 });
    boatmen(b, 1);
  }
  {
    const b = moor('peng', 'F', 71.8, -11.6);
    boatmen(b, 2);
  }
  {
    const b = moor('ke', 'F', 57.0, -11.8, { mast: 0, rev: 1 });
    boatmen(b, 3);
    crewOn(b, 'woman', -0.8, -7.0, 0.2, 'squat');
  }
  {
    const b = moor('ke2', 'F', 31.4, -21.4, { mast: 0 });
    boatmen(b, 2);
  }
  {
    const b = moor('cao2', 'F', 25.4, -21.8, { mast: 0, row: 5.2 });
    boatmen(b, 2);
  }
  {
    const b = moor('cao', 'F', -10.6, -18.2, { mast: 0 });
    boatmen(b, 2);
  }
  {
    const b = moor('cao2', 'F', -29.2, -20.1, { mast: 0 });
    boatmen(b, 2);
  }
  {
    const b = moor('peng', 'N', 9.4, 9.4, { rev: 1 });
    crewOn(b, 'boatman', 0, 3.2, 0, 'wavearm');
    crewOn(b, 'boatman', 0.2, -3.1, 2.8, 'squat');
    // 分图 8：站在船篷顶上，举着两臂冲桥前大船呼喊的那一位
    crewOn(b, 'boatman', 0, -0.9, 2.4 - b.yaw, 'wavearm', { roof: 1, sd: 0.3, hat: 'wrap', a: 'pale' }, new RNG(808));
  }
  {
    const b = moor('peng', 'N', 19.2, 9.8);
    boatmen(b, 2);
  }
  {
    const b = moor('peng', 'N', 27.2, 13.6, { rev: 1 });
    crewOn(b, 'boatman', 0, 2.6, 0, 'ground');
    crewOn(b, 'boatman', -0.2, -3.2, 0.4, 'stand');
  }
  {
    const b = moor('peng2', 'N', 48.6, 25.2, { rev: 1 }); // 分图 7：篷边晾着衣裳，有人正往河里倒水
    crewOn(b, 'woman', 0.3, 3.3, 0.5, 'bend');
    crewOn(b, 'boatman', -0.1, -3.2, 2.6, 'squat');
  }
  {
    const b = moor('shan', 'N', 42.4, 20.2);
    crewOn(b, 'boatman', 0, 2.2, 0, 'ground', { hat: 'douli', c: 'ink' });
  }
}
