/* ============================================================
 * 19-scene-groups  照分图补的几处人物小景：桥脚闲人、串车和送外卖的伙计、挑夫、看河人、扶孩子骑驴的一家、墙根闲汉、剃头棚
 *   都放在行人走不到的空地上；各用自己的随机数，不搅动别处的人
 * ============================================================ */
/* 立着的木轮，轴沿 +X */
function stillWheel(c, x, y, z, yaw, r = 0.58, n = 9) {
  c.push().tr(x, y, z).ry(yaw).rz(0.12);
  c.edge(1).tex(TX.wood).col([0.56, 0.41, 0.26]);
  const q = [];
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * TAU;
    q.push([0, Math.sin(a) * r, Math.cos(a) * r]);
  }
  c.tube(q, 0.055, 5, 0);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      s = Math.sin(a),
      k = Math.cos(a);
    c.rod([0, s * 0.08, k * 0.08], [0, s * (r - 0.02), k * (r - 0.02)], 0.022, 0.022, 4, 0);
  }
  c.ball(0, 0, 0, 0.1, 0.11, 0.11, 8, 6);
  c.pop();
}

/* ---------------- 串车（分图 9）：十千脚店门旁，满车钱串，席篷半掩 ---------------- */
function moneyCart(x, z, yaw) {
  const P = pen(x, z, yaw, 2, 2, '串车'),
    c = P.c,
    f = P.f,
    R = new RNG(905),
    WC = [0.5, 0.37, 0.24];
  c.edge(1);
  f.edge(1);
  stillWheel(c, 0, 0.62, 0, 0, 0.6, 10);
  c.tex(TX.wood).col(WC);
  for (const s of [-1, 1]) {
    // 前后长把、车帮、撑脚
    c.tube(
      [
        [s * 0.3, 0.86, -1.85],
        [s * 0.22, 0.7, -0.9],
        [s * 0.17, 0.66, 0],
        [s * 0.22, 0.72, 0.95],
        [s * 0.3, 0.95, 1.85]
      ],
      0.036,
      6,
      3
    );
    c.beam(s * 0.66, 0.68, -1.0, s * 0.66, 0.68, 1.0, 0.07, 0.07);
    for (const e of [-0.86, 0.86]) c.beam(s * 0.5, 0.68, e, s * 0.52, 0, e * 1.06, 0.09, 0.07);
    for (const e of [-0.95, -0.35, 0.4, 0.95]) c.beam(s * 0.66, 0.68, e, s * 0.66, Math.abs(e) > 0.9 ? 1.02 : 1.42, e, 0.055, 0.055);
    c.beam(s * 0.66, 1.42, -0.42, s * 0.66, 1.42, 0.47, 0.05, 0.05);
    c.beam(s * 0.66, 1.0, -1.0, s * 0.66, 1.0, -0.33, 0.05, 0.05);
  }
  for (const e of [-0.95, -0.35, 0.35, 0.95]) c.beam(-0.66, 0.66, e, 0.66, 0.66, e, 0.06, 0.06);
  c.tex(TX.plank).col([0.6, 0.46, 0.3]);
  for (const s of [-1, 1]) c.box(s * 0.42, 0.68, 0, 0.46, 0.03, 1.9);
  // 钱串：五串一捆，车厢里横一层竖一层地码着，几捆搭在车帮上往下耷拉
  const coin = (g, q, k) => {
    g.tex(TX.mullion, 0.2).col([0.5, 0.41, 0.28], k).ringed(1);
    g.tube(q, 0.024, 6, 3);
    g.ringed(0);
  };
  for (const s of [-1, 1]) {
    for (let l = 0; l < 3; l++)
      for (let i = 0; i < 3 + (l & 1); i++) {
        const cross = l & 1,
          n = cross ? 4 : 5,
          zc = cross ? -0.69 + i * 0.44 + R.r(-0.04, 0.04) : -0.58 + i * 0.56 + R.r(-0.05, 0.05),
          a = (cross ? PI / 2 : 0) + R.r(-0.16, 0.16),
          L = cross ? 0.21 : 0.29,
          bow = R.r(-0.04, 0.04),
          k = R.r(0.82, 1.12);
        for (let j = 0; j < n; j++) {
          const o = (j - (n - 1) / 2) * 0.053,
            q = [];
          for (let m = 0; m <= 6; m++) {
            const t = (m / 3 - 1) * L,
              w = o + bow * (1 - (m / 3 - 1) ** 2);
            q.push([
              s * 0.42 + Math.sin(a) * t + Math.cos(a) * w,
              0.735 + l * 0.05 + 0.006 * (j & 1) - 0.012 * Math.abs(m / 3 - 1) ** 3,
              zc + Math.cos(a) * t - Math.sin(a) * w
            ]);
          }
          coin(j & 1 ? f : c, q, k * R.r(0.94, 1.06));
        }
      }
    for (let i = 0; i < 5; i++) {
      const e = -0.78 + i * 0.37 + R.r(-0.05, 0.05),
        k = R.r(0.82, 1.1);
      for (let j = 0; j < 3; j++) {
        const d = R.r(0.22, 0.36),
          w = R.r(-0.02, 0.02),
          q = [];
        for (let m = 0; m <= 8; m++) {
          const t = m / 8,
            u = Math.min(1, t / 0.45),
            v = Math.max(0, (t - 0.45) / 0.55);
          q.push([s * (0.4 + 0.32 * u + 0.018 * Math.sin(v * PI)), 0.88 - 0.1 * u * u - d * v, e + (j - 1) * 0.056 + w * v]);
        }
        coin(c, q, k * R.r(0.94, 1.06));
      }
    }
  }
  // 席篷：背着人的一侧落到车帮，朝人的一侧撩在横杆上
  const C = [0.66, 0.53, 0.35];
  c.tex(TX.mat).col(C);
  c.surf(
    3,
    8,
    (u, v) => {
      const t = lerp(-0.5, 1.62, v);
      return [0.02 + 0.7 * Math.sin(t), 0.92 + 0.72 * Math.cos(t) - 0.03 * Math.sin(u * PI), lerp(-0.42, 0.5, u) + 0.02 * Math.sin(v * 7)];
    },
    true,
    [1.5, 1.7]
  );
  f.tex(TX.wood).col(WL);
  for (const e of [-0.4, 0.04, 0.48]) {
    const q = [];
    for (let i = 0; i <= 7; i++) {
      const t = lerp(-0.55, 1.62, i / 7);
      q.push([0.02 + 0.72 * Math.sin(t), 0.93 + 0.735 * Math.cos(t), e]);
    }
    f.tube(q, 0.02, 4, 0);
  }
  // 前头竖一块竹编靠背，压着一只布口袋；把手上套着肩绊、挂着绳
  c.tex(TX.basket).col([0.72, 0.58, 0.38]);
  c.quad([-0.5, 0.74, 0.86], [0.5, 0.74, 0.86], [0.46, 1.34, 1.12], [-0.46, 1.34, 1.12], true);
  c.tex(TX.cloth).col([0.74, 0.63, 0.46]);
  c.ball(-0.24, 0.98, 0.6, 0.24, 0.24, 0.19, 9, 7);
  c.ball(0.26, 0.94, 0.66, 0.2, 0.2, 0.17, 9, 7);
  const hang = (g, A, B, sag, r, out = 0) => {
    const q = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10,
        k = 4 * t * (1 - t);
      q.push([lerp(A[0], B[0], t), lerp(A[1], B[1], t) - sag * k, lerp(A[2], B[2], t) + out * k]);
    }
    g.tex(TX.plain).col(ROPEC);
    g.tube(q, r, 5, 0);
  };
  hang(c, [-0.29, 0.94, 1.78], [0.29, 0.94, 1.78], 0.46, 0.026, 0.16);
  hang(f, [-0.29, 0.85, -1.74], [-0.66, 0.66, -0.9], 0.44, 0.014);
  const [a, b] = [P.w(0, -1.2), P.w(0, 1.2)];
  Obst.seg(a[0], a[1], b[0], b[1], 0.72, '串车');
  // 一人抱着钱串过来，一人趴在车帮上数；店伙在门边看着
  aside(905, () => {
    let q = P.w(0.62, -1.78);
    man('worker', q[0], q[1], yaw - 0.35, 'carry', { props: ['coins'], a: 'pale', hat: 'bun', body: 'coat', ob: 1 });
    q = P.w(1.06, -0.7);
    man('worker', q[0], q[1], yaw - PI / 2 + 0.1, 'lean', { rail: 1.02, lv: 0, a: 'white', hat: 'bun', body: 'coat' });
    man('worker', -23.3, 14.1, -PI / 2 - 0.35, 'gaze', { a: 'white', hat: 'bun', body: 'coat', beard: null });
  });
  // 车前：送外卖的伙计托着两只碗出门；妇人带着孩子，在戴笠的货郎跟前挑东西
  aside(906, () => {
    man('worker', -22.8, 16.2, -0.5, 'meal', { props: ['meal', 'chops'], a: 'white', b: 'white', hat: 'bun', body: 'coat', beard: null });
    man('woman', -20.35, 15.75, 1.45, 'point', { a: 'tan' });
    man('child', -20.75, 16.15, 1.2, 'child');
    man('worker', -18.55, 15.6, -1.4, 'offer', {
      props: ['wares', 'armBasket'],
      a: 'white',
      hat: 'douli',
      body: 'coat',
      beard: 'whiskers'
    });
  });
  label('串车', x, z, 2.9);
}

/* ---------------- 剃头棚（分图 14 下缘）：慢道脚下一座朱门小门屋，山墙外斜搭一张席篷，篷下给人修面 ---------------- */
function barberTent(x, z) {
  const W = 2.9,
    D = 2.2,
    H = 2.3,
    B = 0.3,
    OCH = [0.735, 0.525, 0.34],
    RED = [0.68, 0.385, 0.27];
  const P = built(x, z, 0, { w: W, d: D, h: H, name: '小门屋' }, P => {
      const y1 = K.house(P, {
          w: W,
          d: D,
          h: H,
          base: B,
          front: 'n',
          back: 'p',
          left: 'p',
          right: 'p',
          nolin: 1,
          roof: { rise: 0.98, over: 0.66, gob: 0.5, up: 0.12, lift: 0.5, horn: 0.34 }
        }),
        c = P.c,
        f = P.f;
      c.edge(1).tex(TX.wood).col(OCH);
      for (const s of [-1, 1]) {
        c.beam(s * (W / 2), B, D / 2 + 0.02, s * (W / 2), y1, D / 2 + 0.02, 0.22, 0.22);
        c.beam(s * (W / 2 - 0.32), B, D / 2 - 0.02, s * (W / 2 - 0.32), y1 - 0.2, D / 2 - 0.02, 0.1, 0.12);
      }
      c.beam(-W / 2 - 0.2, y1 - 0.1, D / 2 + 0.03, W / 2 + 0.2, y1 - 0.1, D / 2 + 0.03, 0.2, 0.24);
      c.beam(-W / 2, B + 0.08, D / 2 - 0.02, W / 2, B + 0.08, D / 2 - 0.02, 0.12, 0.16);
      for (const q of [-1, -1 / 3, 1 / 3, 1]) K.dou(c, (q * W) / 2, y1 + 0.03, D / 2 - 0.02, 0.4, OCH);
      // 两扇朱门，横排门钉
      for (const s of [-1, 1]) {
        const w = W / 2 - 0.4;
        K.at(P, s * (W / 2 - 0.38), 0, D / 2 - 0.05, s < 0 ? 0.7 : 0, (c, f) => {
          c.tex(TX.plank).col(RED);
          c.box((-s * w) / 2, B + 0.16, 0, w, H - 0.42, 0.07);
          f.tex(TX.plain).col([0.26, 0.19, 0.14]);
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < 6; j++) f.ball(-s * (0.1 + (j * (w - 0.2)) / 5), B + 0.38 + i * 0.48, 0.045, 0.026, 0.026, 0.02, 5, 4);
          f.ball(-s * (w - 0.12), B + 1.12, 0.06, 0.05, 0.05, 0.03, 7, 5);
        });
      }
      // 席篷：顺着门屋前坡接出去，外头低一截；一根斜柱撑住檐口，一根立柱穿篷而出
      const A = [
          [-W / 2 - 0.36, y1 + 1.36, -0.1],
          [-W / 2 - 0.42, y1 + 0.16, 1.72],
          [-4.0, y1 - 0.36, 1.86],
          [-3.86, y1 + 0.72, -0.12]
        ],
        at = (u, v) => {
          const p = [0, 1, 2].map(k => lerp(lerp(A[0][k], A[3][k], u), lerp(A[1][k], A[2][k], u), v));
          p[1] += -0.09 * Math.sin(u * PI) * Math.sin(v * PI) + 0.015 * Math.sin(v * 11);
          return p;
        };
      for (const k of [1, 0.62]) {
        c.tex(TX.mat).col([0.6, 0.47, 0.31], k);
        c.surf(6, 6, (u, v) => (k < 1 ? at(u, v).map((q, i) => (i === 1 ? q - 0.03 : q)) : at(u, v)), false, [2.4, 2.2], k === 1);
      }
      f.tex(TX.wood).col(WL);
      for (const v of [0.02, 0.38, 0.5, 0.98])
        f.tube(
          [at(0, v), at(0.5, v), at(1, v)].map(p => [p[0], p[1] + 0.02, p[2]]),
          0.022,
          4,
          0
        );
      for (const u of [0.02, 0.98])
        f.tube(
          [at(u, 0), at(u, 0.5), at(u, 1)].map(p => [p[0], p[1] + 0.02, p[2]]),
          0.02,
          4,
          0
        );
      c.tex(TX.wood).col([0.62, 0.46, 0.29]);
      let q = at(0.32, 0.97);
      c.rod([q[0], q[1] + 0.02, q[2]], [-W / 2 - 0.16, 0.1, 0.95], 0.05, 0.055, 7);
      q = at(0.62, 0.3);
      c.rod([q[0] + 0.05, 0, q[2] - 0.1], [q[0] - 0.02, q[1] + 0.42, q[2]], 0.04, 0.035, 6);
    }),
    c = P.c,
    f = P.f;
  // 面盆架、立杆上搭着手巾
  c.push().tr(-3.92, 0, 1.12);
  c.edge(1).tex(TX.wood).col([0.42, 0.3, 0.2]);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.4;
    c.rod([Math.cos(a) * 0.21, 0, Math.sin(a) * 0.21], [Math.cos(a) * 0.15, 0.66, Math.sin(a) * 0.15], 0.022, 0.02, 5);
  }
  c.lathe(
    [
      [0.17, 0.6],
      [0.19, 0.66],
      [0.21, 0.66]
    ],
    10
  );
  c.tex(TX.plain).col([0.72, 0.58, 0.36]);
  c.lathe(
    [
      [0.1, 0.66],
      [0.19, 0.72],
      [0.23, 0.79],
      [0.2, 0.775],
      [0.01, 0.74]
    ],
    12
  );
  c.tex(TX.wood).col([0.36, 0.26, 0.18]);
  c.rod([-0.16, 0, -0.12], [-0.17, 1.74, -0.12], 0.03, 0.024, 6);
  c.rod([-0.17, 1.66, -0.3], [-0.17, 1.66, 0.08], 0.018, 0.018, 5);
  c.tex(TX.cloth).col([0.5, 0.42, 0.33]);
  c.surf(2, 5, (u, v) => [-0.2 + 0.02 * Math.sin(v * 5 + u * 3), lerp(1.67, 1.02, v), lerp(-0.25, 0.0, u)], true, [0.3, 0.8]);
  c.pop();
  K.stool(P, -3.24, 0, 0.98, 0.42);
  K.bench(P, -W / 2 - 0.3, 0, 0.3, PI / 2, 1.0, 0.42);
  aside(914, () => {
    // 客人坐着仰起脸，剃头匠站在他身侧，刀在脸前
    manIn(P, -3.24, 0.98, 0.22, 'man', 'shave', { ob: 1, seat: 0.42, body: 'coat', a: 'white', hat: 'bun', beard: null });
    manIn(P, -2.82, 1.1, -PI / 2 - 0.12, 'worker', 'barber', {
      ob: 1,
      body: 'coat',
      a: 'brown',
      b: 'cream',
      hat: 'bun',
      beard: null,
      props: ['razor']
    });
    manIn(P, -W / 2 - 0.36, 0.3, -PI / 2 + 0.75, 'man', 'sit', { ob: 1, seat: 0.42, a: 'slate', hat: 'wrap' });
  });
  Obst.circle(...P.w(-3.95, 1.1), 0.3, '面盆架');
  label('剃头棚', x - 2.6, z + 1, 4.6);
}

function sceneGroups() {
  // ---------- 桥南头（分图 8、9）：桥脚右首一堆闲人，看河的看河、搭话的搭话 ----------
  aside(801, () => {
    for (const [r, x, z, y, a] of [
      ['worker', 0.95, 11.7, -2.0, 'point'],
      ['man', 1.75, 11.4, -2.3, 'gaze'],
      ['merchant', 0.45, 12.6, 2.5, 'talk'],
      ['man', 1.2, 12.55, -1.9, 'arms'],
      ['woman', 1.95, 12.6, -2.4, 'stand'],
      ['child', 1.6, 13.05, -2.4, 'child'],
      ['worker', 0.3, 13.4, 2.6, 'listen']
    ])
      man(r, x, z, y, a);
  });
  // 脚店门旁的串车；路口东南角两三个挑夫撂下担子歇脚（分图 9）
  moneyCart(-20.9, 13.3, PI / 2 + 0.3);
  aside(909, () => {
    man('porter', -11.5, 26.3, 1.9, 'yokeRest', { props: ['poleBasket'], hat: 'douli' });
    man('porter', -9.8, 27.1, 1.35, 'yokeRest', { props: ['poleBox'], hat: 'wrap' });
    man('porter', -12.3, 27.6, 0.9, 'squat', { hat: 'bun' });
  });
  // ---------- 近岸看河的人（分图 7 下缘）：戴黑纱大帽，背对我们坐在货包上；左边一人扶着跳板 ----------
  {
    const P = pen(46.4, 25.7, 0.5, 1, 1, '货包');
    K.goods(P, 0, 0, 0, 'bales', 1, 0);
    aside(702, () => {
      man('merchant', 46.4, 25.7, PI + 0.25, 'sit', { seat: 0.36, a: 'white', hat: 'brim', c: 'ink' });
      man('worker', 44.9, 24.6, PI - 0.5, 'gaze', { a: 'brown', hat: 'bun' });
    });
  }
  // ---------- 青幔食店门前（分图 11）：停着一乘轿子；一家人扶小孩上驴，后头站着备了鞍的黑马；大柳根下一人打盹 ----------
  aside(1101, () => {
    cartAt('sedan', -97.6, 1.75, PI / 2 + 0.06);
    man('porter', -99.95, 1.15, 1.1, 'squat', { hat: 'bun' });
    man('woman', -95.35, 1.5, 0.3, 'stand');
    beastAt('horse', -94.15, 1.1, -PI / 2 - 0.05, 'stand', { load: ['saddle'] }).c0 = c8([0.4, 0.33, 0.27]);
    const b = beastAt('donkey', -92.25, 1.7, PI / 2 + 0.08, 'stand', { load: ['saddle'] }),
      q = b.S.seat;
    man('child', b.x + Math.sin(b.yaw) * q[1], b.z + Math.cos(b.yaw) * q[1], b.yaw, 'ride', { y: b.y + q[0] * b.sc, ob: 0 });
    man('man', -92.45, 2.38, PI + 0.15, 'serve', { a: 'pale', body: 'coat', hat: 'bun', props: [] }); // 两手扶着驴上的孩子
    man('merchant', -94.55, 2.15, 1.35, 'stand', { hat: 'futou', a: 'white', beard: 'beard' });
    man('worker', -101.35, 0.75, 0.35, 'sleepy');
  });
  // ---------- 南街口（分图 12 下缘）：拄杖老者同人说话，孩子牵着衣角；一人抱着胳膊看车 ----------
  aside(1201, () => {
    man('scholar', -140.0, 21.7, 1.35, 'cane', { props: ['cane'], hat: 'futou', beard: 'whiskers', a: 'white' });
    man('man', -138.75, 22.1, -1.7, 'talk', { a: 'brown' });
    man('child', -139.15, 22.75, -2.2, 'child');
    man('worker', -141.35, 22.9, 2.6, 'arms', { a: 'tan' });
  });
  // ---------- 城门外墙根（分图 13）：两人靠墙晒太阳，几个闲汉抱着胳膊站着，一人坐在包袱上伸着腿 ----------
  aside(1301, () => {
    const K1 = { hat: 'wrap', c: 'ink' },
      idler = (x, z, y, act, a) => man('worker', x, z, y, act, Object.assign({ a, body: 'coat' }, K1));
    idler(-173.45, 3.2, 1.25, 'sleepy', 'tan');
    idler(-173.75, 4.45, 1.35, 'ground', 'white');
    idler(-172.7, 6.05, 0.3, 'arms', 'white');
    idler(-172.05, 6.75, 0.9, 'stand', 'pale');
    idler(-173.75, 6.6, 1.0, 'gaze', 'cream');
    idler(-170.95, 6.75, 1.5, 'arms', 'brown');
    man('worker', -170.05, 7.75, 1.25, 'sleepy', { a: 'brown', hat: 'bun', beard: 'goatee', y: walkY(-170.05, 7.75) + 0.12 });
    const P = pen(-170.15, 7.7, 1.25, 1, 1, '包袱');
    P.c.tex(TX.cloth).col([0.66, 0.55, 0.38]).edge(1);
    P.c.ball(0, 0.1, -0.12, 0.34, 0.17, 0.3, 10, 7);
  });
  barberTent(-193.2, 23.0);
}
