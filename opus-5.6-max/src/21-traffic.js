/* ============================================================
 * 21-traffic  往来的人马：谁、带什么、走哪条路
 *   拼装（人、挑担、骑者、驮队、牛车骡车、串车、轿子、驼队）→ 撒到路线上 → 每帧按两步之间插值来画
 * ============================================================ */
const TR = new RNG(4471);
/* 开市的随机种子：来的是谁、谁先谁后、往哪边让，都由它定。不给就用挑好的那颗（试过四十八颗，取头一刻钟里走得最顺的：最久一次等 59 秒） */
const CROWD_SEED = 26;
function seedCrowd(s) {
  Object.assign(TR, new RNG(s || CROWD_SEED));
  Object.assign(RAND, new RNG((s || CROWD_SEED) + 7));
}
const J0 = [147.4, 1.6],
  JW = [91, -26.6],
  JK = [14.4, -23.6],
  JF = [11.9, -19.1],
  JN = [-5.9, 14.5],
  JS = [-18.6, 22.6],
  JX = [-88.4, 15.6],
  JT_ = [-126.4, 3.6],
  JG = [-189.1, 8.6],
  JC = [-238.5, 7.4];
function buildRoutes() {
  const L = (n, a, b, trim, te) => Object.assign(leg(n, a, b), { trim, trimEnd: te }),
    B = (a, b) => L('bridge', a, b, 3);
  const SW = () => L('south', [-17, 60], [-17.2, 37], 0),
    NW = () => L('near', [-32, 31.6], JG, 0, 3),
    NX = a => L('north', [-79, -66], [-87.2, 4.5], 0),
    XW = b => L('near', [-98.6, 7.9], b, 0, 3),
    DJ = [L('donkey', null, [260.4, -0.1], 0), L('country', [259.6, 4.4], J0, 0, 3)];
  twoWay('郊野至城', [L('country', null, J0), L('wharf', J0, JF), B(JF, JN), L('near', JN, JG), L('city', JG, null)]);
  twoWay('南路至城', [SW(), NW(), L('city', JG, null)]);
  twoWay('城外', [SW(), L('near', [-32, 31.6], [-86.6, 19.6], 0, 0), L('north', [-87.1, 9], null, 0)]);
  twoWay('南路过桥', [L('south', [-17, 60], JS, 5), L('near', JS, JN, 4, 3), B(JN, JF), L('wharf', JF, JW), L('wnorth', JW, null)]);
  twoWay('北岸过桥', [L('farw', [-36, -70], JK, 4), L('wharf', JK, JF, 1, 2), B(JF, JN), L('near', JN, JS, 3, 4), L('south', JS, null, 5)]);
  twoWay('北路至城', [NX(), XW(JG), L('city', JG, JC, 3, 6), L('cross', JC, [-233.5, -66], 6)]);
  twoWay('横街', [L('cross', null, null)]);
  twoWay('横街出城', [
    L('cross', [-251, 58], JC, 6),
    L('city', JC, JG, 6, 3),
    L('near', JG, [-98.6, 7.9], 3, 0),
    L('north', [-87.2, 4.5], null, 0)
  ]);
  twoWay('大街转南', [L('city', [-318, 5.4], JC, 6), L('cross', JC, null, 6)]);
  twoWay('水岸过桥', [L('quay', [48.5, 60], JN, 3), B(JN, JF), L('farw', JK, null, 3)]);
  twoWay('寺前至城', [L('temple', [-122, -70], JT_, 5), L('near', JT_, JG, 5, 3), L('city', JG, null)]);
  twoWay('寺前北去', [L('temple', [-122, -70], JT_, 5), L('near', JT_, [-98.6, 7.9], 5, 0), L('north', [-87.2, 4.5], [-79, -66], 0)]);
  twoWay('墓道', [L('tomb', null, J0), L('wharf', J0, JW), L('wnorth', JW, null, 4)]);
  twoWay('驴道', [...DJ, L('wharf', J0, JW), L('wnorth', JW, null, 4)]);
  twoWay('郊野北去', [L('country', null, J0), L('wharf', J0, JW), L('wnorth', JW, null, 4)]);
  twoWay('墓道过野', [L('country', null, J0, 4), L('tomb', J0, [186, -72], 4)]);
  loopRoute('虹桥', [L('wharf', JK, JF, 1, 2), B(JF, JN), L('near', JN, [-15.2, 20.8])]);
  loopRoute('城中', [L('city', [-206, 8.4], [-264, 6.2])]);
  loopRoute('脚店街', [L('near', [-23.5, 25.6], [-84.6, 24.6])]);
  loopRoute('柳岸', [L('wharf', [139, -2.8], [74, -20.2])]);
  loopRoute('茶肆', [L('tea', [-86, 14.8], [-56.5, 12.6])]);
  bakeHalf();
}

/* ---------------- 拼装 ---------------- */
const mkPart = (t, m, lx = 0, lz = 0, o) => Object.assign({ t, m, lx, lz, ly: 0, lyaw: 0, j: 0, ph0: TR.f() * TAU }, o);
const BCIRC = {
  donkey: [
    [0, 0.76, 0.24],
    [0, 0.28, 0.28],
    [0, -0.18, 0.28],
    [0, -0.48, 0.26]
  ],
  horse: [
    [0, 0.98, 0.28],
    [0, 0.44, 0.33],
    [0, -0.1, 0.34],
    [0, -0.6, 0.32]
  ],
  ox: [
    [0, 1.06, 0.3],
    [0, 0.56, 0.36],
    [0, 0.02, 0.38],
    [0, -0.52, 0.36]
  ],
  camel: [
    [0, 1.55, 0.3],
    [0, 1.02, 0.32],
    [0, 0.46, 0.4],
    [0, -0.12, 0.4],
    [0, -0.62, 0.36]
  ],
  pig: [
    [0, 0.72, 0.15],
    [0, 0.28, 0.22],
    [0, -0.22, 0.25]
  ],
  dog: [
    [0, 0.42, 0.11],
    [0, 0.14, 0.15],
    [0, -0.17, 0.16]
  ]
};
const BEXT = { donkey: [1.02, 0.76], horse: [1.28, 0.96], ox: [1.38, 0.92], camel: [1.9, 1.02], pig: [0.87, 0.48], dog: [0.53, 0.34] };
const FOOT = 0.265;
/* 一截：f 前伸、b 后伸、circ 圆、parts */
const pc = {
  man(role, act, o = {}) {
    const lx = o.lx || 0;
    const m = mkMan(TR, Object.assign({ role, act }, o));
    return { f: 0.3, b: 0.3, circ: [[lx, 0, role === 'child' ? 0.2 : FOOT]], parts: [mkPart('man', m, lx, 0)] };
  },
  porter(prop, o = {}) {
    const m = mkMan(TR, Object.assign({ role: 'porter', act: 'pole', props: [prop] }, o));
    return {
      f: 1.08,
      b: 1.08,
      circ: [
        [0, 0, FOOT],
        [-0.1, 0.8, 0.25],
        [-0.1, -0.8, 0.25]
      ],
      parts: [mkPart('man', m)]
    };
  },
  /* 牲口：可驮货，可骑人 */
  beast(kind, o = {}) {
    const b = mkBeast(TR, kind, { load: o.load || [], tint: o.tint }),
      S = b.S,
      P = [mkPart('beast', b)];
    if (o.rider) {
      const r = mkMan(TR, Object.assign({ role: 'man', act: 'ride' }, o.rider));
      P.push(mkPart('man', r, 0, S.seat[1], { ly: S.seat[0] * b.sc, on: b }));
    }
    return { f: BEXT[kind][0], b: BEXT[kind][1], circ: BCIRC[kind].map(c => c.slice()), parts: P, beast: b };
  },
  cart(type) {
    const S = CartSpec[type],
      h = S.hw,
      C = { type, roll: 0 };
    const z = { shag: -0.68, matted: -0.52, freight: -0.62, jars: -0.62, barrel: -0.42 }[type];
    return {
      f: 0,
      b: z < -0.6 ? 1.6 : 1.4,
      circ: [
        [0, z, h - 0.03],
        [0, 0.26, h]
      ],
      parts: [mkPart('cart', C)],
      axle: 1
    };
  },
  barrow() {
    const C = { type: 'barrow', roll: 0 },
      m = mkMan(TR, { role: 'worker', act: 'push', hw: 0.27, hh: 0.8, hz: 0.32 });
    return {
      f: 0.95,
      b: 2.0,
      circ: [
        [0, 0.55, 0.42],
        [0, -0.05, 0.55],
        [0, -0.75, 0.45],
        [0, -1.75, FOOT]
      ],
      parts: [mkPart('cart', C), mkPart('man', m, 0, -1.75)],
      axle: 1
    };
  },
  sedan(type) {
    const P = [mkPart('cart', { type, roll: 0 })],
      C = [
        [0.4, 0.62, 0.42],
        [-0.4, 0.62, 0.42],
        [0.42, 0, 0.42],
        [-0.42, 0, 0.42],
        [0.4, -0.62, 0.42],
        [-0.4, -0.62, 0.42],
        [0, 1.32, 0.33],
        [0, -1.32, 0.33],
        [0.34, 1.7, 0.24],
        [-0.34, 1.7, 0.24],
        [0.34, -1.7, 0.24],
        [-0.34, -1.7, 0.24]
      ];
    /* 末四个把轿夫与前后随从之间的豁口补圆，免得扁担头别进去 */ for (const [x, z] of [
      [0.59, 1.45],
      [-0.59, 1.45],
      [0.59, -1.45],
      [-0.59, -1.45]
    ]) {
      P.push(mkPart('man', mkMan(TR, { role: 'worker', act: 'bearer', ls: x > 0 ? -1 : 1, body: 'coat' }), x, z));
      C.push([x, z, FOOT]);
    }
    return { f: 1.75, b: 1.75, circ: C, parts: P };
  }
};
/* 把几截连成一队：gap 为前后截之间的空当；at 直接给出离前一截的距离（牲口到车轴） */
function troop(kind, v0, list, o = {}) {
  const segs = [],
    parts = [];
  let D = 0,
    back = 0;
  list.forEach((q, j) => {
    const P = q.p || q;
    if (j) D += q.at !== undefined ? q.at : back + (q.gap === undefined ? 0.45 : q.gap) + P.f;
    if (j && q.at === undefined) {
      const g = q.gap === undefined ? 0.45 : q.gap;
      if (g >= 0.3) P.circ.push([0, P.f + g / 2, 0.27]);
    }
    back = P.b;
    segs.push({ D, e: P.axle && q.at !== undefined ? q.at : Math.min(D, 1.0), circ: P.circ });
    for (const a of P.parts) {
      a.j = j;
      parts.push(a);
    }
  });
  let beast = null;
  for (const a of parts) if (a.t === 'beast') beast = beast || a.m.S;
  return Object.assign({ kind, v0, segs, parts, hol: false, turn: 1.1, give: 0.14, bS: beast }, o);
}
const solo = (kind, v0, P, o = {}) => Object.assign({ kind, v0, circ: P.circ, parts: P.parts, hol: true, give: 0.5 }, o);

const pickW = (R, L) => {
  let s = 0;
  for (const a of L) s += a[0];
  let k = R.f() * s;
  for (const a of L) {
    k -= a[0];
    if (k <= 0) return a[1];
  }
  return L[L.length - 1][1];
};
const sp0 = (a, b) => TR.r(a, b);
/* ---- 单个行人 ---- */
const One = {
  idle: () =>
    solo('行人', sp0(0.86, 1.16), pc.man(TR.pick(['man', 'merchant', 'man', 'worker']), TR.pick(['walk', 'walk', 'sleeves', 'behind']))),
  scholar: () => {
    const v = sp0(0.78, 1.0),
      q = pc.man('scholar', TR.pick(['sleeves', 'behind', 'fan', 'walk'])),
      m = q.parts[0].m;
    if (m.act === 'fan') m.sd > 0.5 ? addProp(m, 'fan') : (m.act = 'sleeves'); // 摇扇的手里得有扇子
    return solo('行人', v, q);
  },
  fan: () => solo('行人', sp0(0.8, 1.0), pc.man(TR.pick(['scholar', 'merchant']), 'fan', { props: ['fan'] })),
  merchant: () => solo('行人', sp0(0.85, 1.1), pc.man('merchant', TR.pick(['walk', 'sleeves', 'behind', 'walk']))),
  worker: () => solo('行人', sp0(1.0, 1.25), pc.man('worker', 'walk')),
  farmer: () => solo('行人', sp0(0.9, 1.15), pc.man('farmer', TR.pick(['walk', 'walk', 'bundle']), {})),
  bundle: () => solo('行人', sp0(0.95, 1.15), pc.man(TR.pick(['man', 'farmer', 'worker']), 'bundle', { props: ['stick'] })),
  cane: () => solo('行人', sp0(0.62, 0.85), pc.man(TR.pick(['man', 'farmer', 'scholar']), 'cane', { props: ['cane'], beard: 'beard' })),
  pack: () => solo('行人', sp0(0.85, 1.05), pc.man(TR.pick(['man', 'merchant', 'farmer']), 'pack', { props: ['pack'] })),
  frame: () => solo('行人', sp0(0.8, 1.0), pc.man(TR.pick(['merchant', 'worker', 'man']), 'pack', { props: ['frame'] })),
  monk: () => solo('僧人', sp0(0.8, 1.0), pc.man('monk', TR.pick(['sleeves', 'walk']))),
  monkPack: () => solo('行脚僧', sp0(0.85, 1.0), pc.man('monk', 'pack', { props: ['frame'] })),
  sack: () => solo('扛包人', sp0(0.72, 0.88), pc.man('worker', 'sack', { props: ['sack'] })),
  tray: () => solo('顶盘小贩', sp0(0.75, 0.95), pc.man('worker', 'tray', { props: ['tray'] })),
  basket: () => solo('行人', sp0(0.8, 1.0), pc.man(TR.pick(['woman', 'worker']), 'walk', { props: ['armBasket'] })),
  umbrella: () => solo('行人', sp0(0.8, 1.0), pc.man(TR.pick(['man', 'scholar', 'merchant']), 'umbrella', { props: ['umbrella'] })),
  soldier: () => solo('兵卒', sp0(0.9, 1.1), pc.man('soldier', 'walk')),
  official: () => solo('官人', sp0(0.75, 0.95), pc.man('official', TR.pick(['sleeves', 'behind']))),
  woman: () => solo('妇人', sp0(0.72, 0.92), pc.man('woman', TR.pick(['sleeves', 'walk', 'sleeves']))),
  babe: () => solo('妇人', sp0(0.68, 0.85), pc.man('woman', 'babe', { props: ['babe'] })),
  scroll: () => solo('行人', sp0(0.85, 1.05), pc.man(TR.pick(['scholar', 'man']), 'walk', { props: ['scrollBack'] })),
  carry: () => solo('行人', sp0(0.85, 1.05), pc.man(TR.pick(['worker', 'man', 'woman']), 'carry', { props: ['bundleArm'] })),
  /* 大人领着小孩 */
  kid() {
    const w = pc.man(TR.pick(['woman', 'man', 'woman']), 'walk'),
      c = pc.man('child', 'child');
    const x = TR.sgn() * 0.44;
    c.parts[0].lx = x;
    c.parts[0].lz = -0.04;
    return solo(
      '携童',
      sp0(0.62, 0.78),
      {
        circ: [
          [0, 0, FOOT],
          [x, -0.04, 0.19]
        ],
        parts: w.parts.concat(c.parts)
      },
      { turn: 2.2 }
    );
  },
  /* 挑夫 */
  pole: () =>
    solo(
      '挑夫',
      sp0(0.98, 1.2),
      pc.porter(TR.pick(['poleBasket', 'poleBasket', 'poleBox', 'poleWood', 'poleBundle', 'poleBasket', 'poleRack'])),
      { turn: 1.5, give: 0.42 }
    ),
  water: () => solo('挑水人', sp0(0.9, 1.05), pc.porter('poleBucket'), { turn: 1.5, give: 0.42 }),
  peddler: () => solo('货郎', sp0(0.72, 0.88), pc.porter('poleRack', { hat: 'douli' }), { turn: 1.5, give: 0.42 })
};
/* ---- 结伙的 ---- */
const Troop = {
  /* 牵马而行，主人骑马 */
  rider(o = {}) {
    const k = o.beast || 'horse',
      S = o.act || TR.pick(['ride', 'ride', 'rideFan']);
    const L = [
      pc.man('worker', 'lead', { ls: TR.sgn(), body: 'coat' }),
      {
        p: pc.beast(k, {
          load: ['mount'],
          rider: {
            role: o.role || TR.pick(['scholar', 'official', 'merchant']),
            act: S,
            props: S === 'rideFan' ? ['fan'] : [],
            hat: o.hat || undefined
          }
        }),
        gap: 0.4
      }
    ];
    if (o.tail !== 0)
      for (let i = 0; i < (o.tail || 1); i++) {
        const a = TR.pick([
          ['pack', ['frame']],
          ['bundle', ['stick']],
          ['carry', ['bundleArm']],
          ['walk', ['scrollBack']],
          ['walk', ['qin']]
        ]);
        L.push({ p: pc.man('worker', a[0], { props: a[1], lx: i & 1 ? -0.16 : 0.16, body: 'coat' }), gap: 0.32 });
      }
    return troop('骑者', o.v || sp0(0.86, 1.02), L);
  },
  /* 妇人骑驴，戴帷帽，有人牵 */
  lady() {
    return troop('骑驴妇人', sp0(0.78, 0.9), [
      pc.man('man', 'lead', { ls: 1 }),
      { p: pc.beast('donkey', { load: ['mount'], rider: { role: 'woman', act: 'ride', hat: 'hood' } }), gap: 0.36 },
      { p: pc.man('worker', 'bundle', { props: ['stick'] }), gap: 0.32 }
    ]);
  },
  /* 驮驴：一人赶几头 */
  pack(n = 2, load = 'bales') {
    const L = [pc.man(TR.pick(['farmer', 'worker']), 'lead', { ls: 1 })];
    for (let i = 0; i < n; i++) L.push({ p: pc.beast('donkey', { load: [load] }), gap: i ? 0.42 : 0.36 });
    if (n > 1) L.push({ p: pc.man('worker', 'whip', { props: ['whip'] }), gap: 0.36 });
    return troop('驮驴', sp0(0.8, 0.92), L);
  },
  /* 卷首的炭驴队 */
  charcoal() {
    const L = [pc.man('child', 'lead', { ls: 1, sc: 0.82, hat: 'bun' })];
    for (let i = 0; i < 5; i++) L.push({ p: pc.beast('donkey', { load: ['firewood'] }), gap: i ? 0.5 : 0.36 });
    L.push({ p: pc.man('farmer', 'whip', { props: ['whip'], hat: 'douli' }), gap: 0.4 });
    return troop('炭驴队', 0.8, L);
  },
  /* 出城的驼队 */
  camels(n = 3) {
    const L = [pc.man('worker', 'lead', { ls: 1, hat: 'cap', beard: 'beard', body: 'gown' })];
    for (let i = 0; i < n; i++) L.push({ p: pc.beast('camel', { load: ['bales'] }), gap: i ? 0.5 : 0.4 });
    L.push({ p: pc.man('worker', 'walk', { hat: 'cap', body: 'gown' }), gap: 0.4 });
    return troop('驼队', 0.74, L, { turn: 0.9 });
  },
  /* 牛车、骡车 */
  oxcart(type = 'shag') {
    const o = pc.beast('ox', { load: ['yoke'] }),
      d = pc.man('worker', 'whip', { props: ['whip'] });
    d.parts[0].lx = 0.74;
    d.parts[0].lz = 0.55;
    o.circ.push([0.74, 0.55, FOOT], [0.66, -0.02, 0.27], [0.62, -0.6, 0.27]);
    /* 车夫身后到车轮之间也不让人钻 */ o.parts.push(d.parts[0]);
    return troop('牛车', sp0(0.6, 0.7), [o, { p: pc.cart(type), at: type === 'shag' ? 2.35 : 2.3 }], { turn: 0.7, give: 0.08 });
  },
  mulecart(type = 'jars') {
    const k = type === 'barrel' ? 2.0 : 2.2,
      o = pc.beast('horse', { load: ['harness'], tint: 'mule' }),
      d = pc.man('worker', 'whip', { props: ['whip'] });
    d.parts[0].lx = 0.7;
    d.parts[0].lz = 0.5;
    o.circ.push([0.7, 0.5, FOOT], [0.62, -0.06, 0.27], [0.58, -0.62, 0.27]);
    o.parts.push(d.parts[0]);
    const L = [o, { p: pc.cart(type), at: k }];
    if (TR.chance(0.5)) L.push({ p: pc.man('worker', 'walk'), gap: 0.35 });
    return troop('骡车', sp0(0.72, 0.84), L, { turn: 0.8, give: 0.08 });
  },
  donkeycart() {
    const o = pc.beast('donkey', { load: ['harness'] }),
      d = pc.man('worker', 'whip', { props: ['whip'] });
    d.parts[0].lx = 0.66;
    d.parts[0].lz = 0.4;
    o.circ.push([0.66, 0.4, FOOT], [0.58, -0.14, 0.27], [0.54, -0.66, 0.27]);
    o.parts.push(d.parts[0]);
    return troop('驴车', sp0(0.7, 0.82), [o, { p: pc.cart('freight'), at: 2.05 }], { turn: 0.8, give: 0.08 });
  },
  /* 串车：前拉后推 */
  barrow(beast) {
    const L = beast ? [pc.beast('donkey', { load: ['harness'] })] : [];
    L.push(beast ? { p: pc.man('worker', 'pull'), gap: 0.5 } : pc.man('worker', 'pull'));
    L.push({ p: pc.barrow(), at: 1.7 });
    return troop('串车', sp0(0.74, 0.86), L, { turn: 0.9, give: 0.12 });
  },
  /* 轿子 */
  sedan(o = {}) {
    const L = [];
    if (o.front !== 0) L.push(pc.man('worker', TR.pick(['walk', 'umbrella']), {}));
    const f = L[0];
    if (f && f.parts[0].m.act === 'umbrella') addProp(f.parts[0].m, 'umbrella');
    L.push({ p: pc.sedan('sedan'), gap: 0.5 });
    if (o.tail !== 0) L.push({ p: pc.man(TR.pick(['woman', 'worker']), 'walk', { props: TR.chance(0.5) ? ['bundleArm'] : [] }), gap: 0.4 });
    if (L.length > 1) return troop('轿', sp0(0.84, 0.94), L, { turn: 0.9, give: 0.12 });
    const P = pc.sedan('sedan');
    return Object.assign(troop('轿', sp0(0.84, 0.94), [P]), { turn: 0.7 });
  },
  /* 扫墓归来：轿顶插柳，前后有人挑担、骑马 */
  tombParty() {
    return troop(
      '扫墓归来',
      0.8,
      [
        pc.man('worker', 'bundle', { props: ['stick'] }),
        { p: pc.sedan('sedanW'), gap: 0.5 },
        { p: pc.porter('poleBox'), gap: 0.4 },
        { p: pc.beast('horse', { load: ['mount'], rider: { role: 'scholar', act: 'ride' } }), gap: 0.45 },
        { p: pc.man('worker', 'walk', { props: ['scrollBack'] }), gap: 0.35 },
        { p: pc.man('worker', 'pack', { props: ['frame'] }), gap: 0.3 }
      ],
      { turn: 0.8 }
    );
  }
};

/* 各处人群的成分 */
const O = One,
  Mix = {
    country: [
      [5, O.farmer],
      [4, O.bundle],
      [3, O.cane],
      [3, O.pack],
      [6, O.pole],
      [2, O.idle],
      [1.5, O.kid],
      [1, O.monkPack],
      [1, O.umbrella],
      [1, O.basket]
    ],
    far: [
      [7, O.pole],
      [5, O.worker],
      [5, O.idle],
      [3, O.merchant],
      [2, O.farmer],
      [2, O.bundle],
      [2, O.pack],
      [2, O.frame],
      [2, O.scholar],
      [1.4, O.woman],
      [1.4, O.kid],
      [1.2, O.monk],
      [1, O.umbrella],
      [1, O.basket],
      [1, O.tray],
      [1, O.sack],
      [0.8, O.cane],
      [0.8, O.water],
      [0.6, O.babe],
      [0.6, O.soldier]
    ],
    town: [
      [5, O.pole],
      [5, O.idle],
      [4, O.merchant],
      [5, O.scholar],
      [3, O.fan],
      [4, O.worker],
      [2, O.official],
      [2.2, O.woman],
      [1.8, O.kid],
      [1.8, O.monk],
      [1, O.monkPack],
      [1.4, O.umbrella],
      [1.4, O.tray],
      [1.4, O.basket],
      [1, O.babe],
      [1.2, O.scroll],
      [1.2, O.carry],
      [1.2, O.soldier],
      [1, O.water],
      [1, O.cane],
      [0.8, O.frame],
      [0.8, O.bundle],
      [0.6, O.peddler]
    ],
    stroll: [
      [6, O.idle],
      [4, O.scholar],
      [3, O.merchant],
      [2, O.fan],
      [2, O.worker],
      [2, O.woman],
      [1.6, O.kid],
      [1, O.tray],
      [1, O.monk],
      [1, O.basket],
      [1, O.carry],
      [1.2, O.pole],
      [0.6, O.peddler],
      [0.8, O.official]
    ]
  };

const Traffic = {
  bodies: Crowd.live,
  want: 0,
  miss: 0,
  add(o, route, s) {
    const b = new Mover(o);
    this.want++;
    if (!scatter(b, Routes.by[route], s === undefined ? null : s)) {
      this.miss++;
      return null;
    }
    return b;
  },
  crowd(route, n, mix, o) {
    for (let i = 0; i < n; i++) {
      const p = pickW(TR, Mix[mix])();
      if (o) Object.assign(p, o);
      const r = Routes.by[route] ? route : route + (i & 1 ? '<' : '>');
      this.add(p, r);
    }
  },
  build() {
    buildRoutes();
    const T = Troop,
      A = (o, r, s) => this.add(o, r, s);
    // 成队的先摆，单人后摆，空隙自然补满
    // 炭驴队开场就要过小木桥，驼队开场就在城门里头：给的位置正好在路口、门洞外沿，换哪颗种子都摆得下
    A(T.charcoal(), '驴道>', 68);
    A(T.tombParty(), '墓道>', 58);
    A(T.rider({ hat: 'douli', tail: 2, act: 'ride' }), '郊野北去>', 60);
    A(T.lady(), '郊野北去<', 70);
    A(T.lady(), '郊野北去>', 128);
    A(T.pack(2, 'panniers'), '郊野北去>', 200);
    A(T.pack(3, 'bales'), '墓道过野<', 80);
    A(T.pack(2, 'firewood'), '郊野北去<', 170);
    A(T.rider(), '郊野北去<', 30);
    A(T.sedan({ front: 0, tail: 0 }), '南路过桥<', 118);
    A(T.rider({ tail: 0 }), '南路过桥>', 8);
    A(T.pack(1, 'panniers'), '北岸过桥<', 2);
    A(T.barrow(1), '城外>', 60);
    A(T.barrow(0), '城外<', 40);
    A(T.oxcart('shag'), '城外>', 104);
    A(T.oxcart('matted'), '城外>', 92);
    A(T.donkeycart(), '城外<', 92);
    A(T.sedan(), '城外<', 24);
    A(T.rider(), '城外>', 30);
    A(T.pack(2, 'bales'), '城外<', 120);
    A(T.rider({ tail: 1 }), '寺前北去>', 40);
    A(T.pack(1, 'bales'), '寺前北去<', 90);
    A(T.lady(), '寺前北去<', 40);
    A(T.barrow(1), '南路至城<', 210);
    A(T.sedan(), '南路至城>', 165);
    A(T.pack(3, 'panniers'), '南路至城>', 40);
    A(T.mulecart('jars'), '南路至城<', 95);
    A(T.rider({ tail: 3, hat: 'brim' }), '南路至城>', 225);
    A(T.camels(3), '横街出城>', 91);
    A(T.lady(), '北路至城>', 118);
    A(T.rider(), '北路至城<', 60);
    A(T.mulecart('barrel'), '大街转南>', 30);
    A(T.rider(), '大街转南<', 70);
    A(T.sedan(), '大街转南<', 20);
    A(T.donkeycart(), '横街>', 40);
    A(T.rider({ tail: 1 }), '横街<', 50);
    A(T.pack(2, 'panniers'), '横街<', 90);
    A(T.oxcart('shag'), '横街>', 95);
    A(T.oxcart('matted'), '城外<', 150);
    A(T.barrow(0), '横街出城<', 62);
    A(T.oxcart('shag'), '南路至城>', 108);
    A(T.sedan(), '横街<', 14);
    const C = (r, n, m, o) => this.crowd(r, n, m, o);
    C('郊野至城', 54, 'far');
    C('南路至城', 36, 'town');
    C('城外', 14, 'far');
    C('南路过桥', 32, 'far');
    C('北岸过桥', 24, 'far');
    C('北路至城', 34, 'town');
    C('横街', 26, 'town');
    C('横街出城', 28, 'town');
    C('大街转南', 20, 'town');
    C('水岸过桥', 16, 'far');
    C('寺前至城', 20, 'town');
    C('墓道', 8, 'country');
    C('驴道', 6, 'country');
    C('墓道过野', 12, 'country');
    const slow = () => ({ v0: TR.r(0.5, 0.82) });
    for (const [r, n] of [
      ['虹桥', 32],
      ['城中', 44],
      ['脚店街', 18],
      ['柳岸', 14],
      ['茶肆', 9]
    ])
      for (let i = 0; i < n; i++) this.add(Object.assign(pickW(TR, Mix.stroll)(), slow()), r);
  },
  count() {
    const c = { people: 0, beasts: 0, carts: 0, bodies: this.bodies.length };
    for (const b of this.bodies) for (const p of b.parts) if (!p.off) c[p.t === 'man' ? 'people' : p.t === 'beast' ? 'beasts' : 'carts']++;
    return c;
  },
  /* 按种类细数：走着的加上停着的 */
  kinds() {
    const NB = { donkey: '驴骡', horse: '马', ox: '牛', camel: '骆驼', pig: '猪', dog: '狗' },
      NC = {
        shag: '棕盖牛车',
        matted: '席篷牛车',
        freight: '载货骡车',
        jars: '酒瓮骡车',
        barrel: '木桶驴车',
        barrow: '串车',
        sedan: '轿子',
        sedanW: '插柳轿'
      },
      B = {},
      C = {},
      add = (O, k) => {
        O[k] = (O[k] || 0) + 1;
      };
    for (const b of this.bodies)
      for (const p of b.parts)
        if (!p.off) {
          if (p.t === 'beast') add(B, NB[p.m.sp0] || p.m.sp0);
          else if (p.t === 'cart') add(C, NC[p.m.type] || p.m.type);
        }
    for (const b of FixBeast) add(B, NB[b.sp0] || b.sp0);
    for (const c of FixCart) add(C, NC[c.type] || c.type);
    return { beasts: B, vehicles: C };
  }
};
