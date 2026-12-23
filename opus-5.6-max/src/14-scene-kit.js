/* ============================================================
 * 14-scene-kit  摆场助手：房、棚、摊、坐客、泊船、驻足的人
 * ============================================================ */
const Fix = []; // 固定位置的人（坐、立、干活），人人都有动作
const FixBeast = []; // 拴着、卧着的牲口
const FixCart = []; // 停着的车轿
const Moored = []; // 泊船（在 22-boats 里登记缆绳、起伏）
const Smokes = []; // 炊烟起处
const Labels = []; // 题签
const SR = new RNG(20241); // 场景随机数
const label = (text, x, z, y = 4, pri = 1) => Labels.push({ text, x, y, z, pri });
/* 站在世界坐标处的人 */
function man(role, x, z, yaw, act, o = {}) {
  const p = mkMan(SR, Object.assign({ role, act }, o));
  p.seat /= p.sc; // 坐面高按米给，姿势里再乘身量
  p.x = x;
  p.z = z;
  p.y = o.y === undefined ? walkY(x, z, o.low) : o.y;
  p.yaw = yaw;
  p.fix = 1;
  p.sp = 0;
  if (o.ob !== 0) p.ob = 1;
  if (act === 'yokeRest') for (const e of [1, -1]) Obst.circle(x + Math.sin(yaw) * YOKE * e, z + Math.cos(yaw) * YOKE * e, 0.24, '担子');
  Fix.push(p);
  return p;
}
/* 房内/摊前的人：用 Pen 的局部坐标 */
const SEATED = { eat: 1, drink: 1, chat: 1, sit: 1, tell: 1, write: 1, nurse: 1, shave: 1, leanwall: 1 };
function manIn(P, lx, lz, lyaw, role, act, o = {}) {
  const [x, z] = P.w(lx, lz);
  let y = P.y + (o.ly || 0);
  if (o.ly === undefined && !SEATED[act]) {
    // 站在当地的人脚踩实地（坡上、桥面上）；坐着的跟着凳子走
    const w = walkY(x, z);
    y = w < P.y + 1.2 ? w : groundY(x, z);
  }
  return man(role, x, z, P.yaw + lyaw, act, Object.assign({ ob: 0, y }, o));
}
const BASEY = 0.252;
const pen = (x, z, yaw = 0, r = 5, h = 6, name = '', y = null) => new Pen(x, y === null ? groundY(x, z) : y, z, yaw, r, h, name);
/* 房基落在多高：看当心三点；坡上再看四角，地皮不能顶穿屋里的地面 */
function siteY(x, z, yaw, w, d) {
  let y = Math.max(groundY(x, z), groundY(x + 2, z), groundY(x - 2, z));
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  for (let i = -2; i <= 2; i++)
    for (let k = -2; k <= 2; k++) {
      const a = (i * w) / 4,
        b = (k * d) / 4;
      y = Math.max(y, groundY(x + a * c + b * s, z - a * s + b * c) - 0.18);
    }
  return y;
}
/* 普通房屋：x,z 为墙身中心 */
const Houses = { n: 0 };
function house(x, z, yaw, o) {
  Houses.n++;
  const y = o.y === undefined ? siteY(x, z, yaw, o.w, o.d) : o.y,
    P = new Pen(x, y, z, yaw, Math.max(o.w, o.d) / 2 + 1, o.h + 3, o.name || '屋');
  P.top = K.house(P, o);
  P.o = o;
  K.foot(P, o.w, o.d, o.name || '屋', 0, 0, o.pad === undefined ? 0.3 : o.pad);
  if (o.room) furnish(P, o, ...[].concat(o.room));
  return P;
}
/* 屋里的家什：门脸敞着、或镜头贴近把屋顶揭开时，不该是一间空屋。
 * home 住家：榻、桌凳、坛子；store 堆货；dine 桌凳坐着人，seat 桌凳空着；inn 酒楼底层；shop 柜台、货架和掌柜；hall 厅堂：书屏前一把交椅；desk 公案 */
function furnish(P, o, kind, goods = 'box') {
  const y = (o.base === undefined ? 0.24 : o.base) + 0.012,
    w = o.w / 2 - 0.2,
    d = o.d / 2 - 0.2,
    sd = Math.round(Math.abs(P.x * 7 + P.z * 3)) + 1,
    fr = (o.flip ? o.back : o.front) || '',
    bw = o.w / fr.length,
    open = [...fr].map((c, i) => (c === 'o' ? (i + 0.5) * bw - o.w / 2 : NaN)).filter(v => v === v), // 敞着的开间，中线在哪
    s = open.length ? (open[0] > 0 ? -1 : 1) : sd % 2 ? 1 : -1,
    a = open.length ? open[0] : -s * w * 0.4, // 要紧的东西摆在 a，另一头 b
    b = open.length > 1 ? open[open.length - 1] : s * w * 0.52,
    jars = (x, z, k) => K.goods(P, x > 0 ? x - 0.44 * (Math.ceil(Math.sqrt(k * 1.6)) - 1) : x, y, z, 'jars', k, 0.5, sd);
  if (kind === 'home') {
    K.table(P, a, y, 0, 0, 1.05, 0.72, 0.66);
    for (const e of [-1, 1]) K.stool(P, a + e * 0.8, y, 0.05 * e, 0.38);
    K.couch(P, s * (w - 1.2), y, -d + 0.6, s > 0 ? PI : 0);
    jars(-s * (w - 0.35), -d + 0.4, 3);
    if (o.w > 7) K.shelf(P, -s * 0.3, y, -d + 0.25, 0, 1.5, 1.6, 'box', sd);
  } else if (kind === 'store') {
    const q = () => {
      K.shelf(P, clamp(a, 1.3 - w, w - 1.3), y, -d + 0.25, 0, Math.min(2.6, w), 1.7, goods, sd);
      jars(a, -d * 0.1, 4);
      K.goods(P, b, y, -d * 0.25, 'bales', Math.round(clamp(o.w * o.d * 0.13, 3, 9)), Math.min(0.75, d * 0.4), sd);
    };
    o.flip ? K.at(P, 0, 0, 0, PI, q) : q();
  } else if (kind === 'seat')
    // 敞着的铺面，桌凳空着
    for (let i = 0; i < 4; i++) {
      const x = (i & 1 ? 1 : -1) * w * 0.48 + 0.15,
        z = i < 2 ? d * 0.42 : -d * 0.5;
      K.table(P, x, y, z, 0, 1.5, 0.6, 0.72, i === 1);
      for (const e of [-1, 1]) K.bench(P, x, y, z + e * 0.56, 0, 1.4, 0.42);
    }
  else if (kind === 'dine')
    aside(sd, () => {
      for (const e of [-1, 1]) dine(P, e * w * 0.5, -d * 0.12, 0, 2 + ((sd + e) & 1), { ly: y, ob: 0 });
    });
  else if (kind === 'inn')
    // 酒楼、客店的楼下：柜台和酒坛架靠一头，余下的地方摆桌；n 为桌数
    aside(sd, () => {
      const X = w - 1.9;
      K.shelf(P, X, y, -d + 0.25, 0, 3, 1.75, 'jar', sd);
      K.table(P, X, y, -d + 1.95, 0, 2.6, 0.62, 0.86, 0);
      K.goods(P, X + 0.35, y + 0.86, -d + 1.95, 'jars', 4, 0.4, sd, 1);
      manIn(P, X - 0.45, -d + 1.2, 0, 'merchant', 'vend', { ly: y, ob: 0 });
      const n = goods === 'box' ? Math.floor((o.w - 4.2) / 2.8) : goods;
      for (let i = 0; i < n; i++) dine(P, 1.45 - w + i * 2.8, i & 1 ? d * 0.42 : -d * 0.32, 0, 2 + ((sd + i) % 3), { ly: y, ob: 0 });
      if (n) manIn(P, X - 1.95, -d * 0.1, -PI / 2, 'worker', 'serve', { ly: y, ob: 0 });
    });
  else if (kind === 'shop')
    aside(sd, () => {
      const z = d * 0.3;
      [a, b].forEach((x, i) => {
        if (i && open.length < 2) return;
        K.shelf(P, clamp(x, bw * 0.45 - w, w - bw * 0.45), y, -d + 0.25, 0, bw * 0.9, 1.75, goods, sd + i);
        K.table(P, x, y, z, 0, bw * 0.72, 0.6, 0.8, 0);
        K.goods(P, x, y + 0.8, z, goods === 'cloth' ? 'cloth' : i ? 'jars' : 'fruit', 4, bw * 0.24, sd, 1);
        manIn(P, x + (i ? 0.2 : -0.2), z - 0.72, 0, i ? 'worker' : 'merchant', i ? 'arms' : 'vend', { ly: y, ob: 0 });
      });
    });
  else {
    const z = -d * 0.3;
    K.screen(P, 0, y, z, 0, kind === 'hall' ? 4.1 : 2.6, 1.95, kind === 'hall' ? 1 : 0);
    K.armchair(P, 0, y, z + 0.8, 0);
    if (kind === 'desk') K.table(P, 0, y, z + 1.55, 0, 1.7, 0.62, 0.8, 0);
  }
}
/* 自定的房子：fn(P) 画房，o.w、o.d 为占地 */
function built(x, z, yaw, o, fn) {
  Houses.n++;
  const y = o.y === undefined ? siteY(x, z, yaw, o.w, o.d) : o.y,
    P = new Pen(x, y, z, yaw, Math.max(o.w, o.d) / 2 + 1, o.h + 3, o.name);
  fn(P);
  P.o = o;
  K.foot(P, o.w, o.d, o.name, 0, 0, 0.3);
  return P;
}
/* 临时换一路随机数：里面添的人不搅动后面的次序 */
function aside(seed, fn) {
  const keep = SR.s;
  SR.s = (seed * 2654435761) >>> 0;
  fn();
  SR.s = keep;
}
function storey2(x, z, yaw, o) {
  Houses.n++;
  const P = new Pen(x, groundY(x, z), z, yaw, Math.max(o.w, o.d) / 2 + 1, 10, o.name || '楼');
  P.t2 = K.storey2(P, o);
  P.o = o;
  if (o.room) furnish(P, { w: o.w, d: o.d, base: o.base || 0.3, front: o.front }, ...[].concat(o.room));
  K.foot(P, o.w, o.d, o.name || '楼', 0, 0, 0.32);
  return P;
}
/* 一桌客人：桌、两条凳、n 个人；ly 为地面高度 */
function dine(P, lx, lz, yaw, n = 3, o = {}) {
  const ly = o.ly || 0,
    acts = o.acts || ['eat', 'drink', 'chat', 'eat', 'chat', 'drink'];
  K.table(P, lx, ly, lz, yaw, 1.5, 0.62, 0.72);
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    L = (a, b) => [lx + a * c + b * s, lz - a * s + b * c];
  const seats = [
    [-0.36, 0.66, PI],
    [0.36, -0.66, 0],
    [0.36, 0.66, PI],
    [-0.36, -0.66, 0]
  ];
  for (const q of [0.66, -0.66]) {
    const b = L(0, q);
    K.bench(P, b[0], ly, b[1], yaw, 1.4, 0.42);
  }
  const k0 = SR.i(4);
  for (let i = 0; i < Math.min(4, n); i++) {
    const S = seats[(i + k0) % 4],
      w = L(S[0], S[1] * 1.04),
      act = SR.pick(acts),
      role = o.roles ? SR.pick(o.roles) : SR.pick(['man', 'merchant', 'scholar', 'worker', 'man']);
    manIn(P, w[0], w[1], yaw + S[2], role, act, { ly, seat: 0.42, props: act === 'eat' ? ['bowl'] : act === 'drink' ? ['cup'] : [] });
  }
  if (o.waiter) {
    const w = L(1.45, 0.35);
    manIn(P, w[0], w[1], yaw - PI / 2, 'worker', 'serve', { ly });
  }
  const [x, z] = P.w(lx, lz);
  if (o.ob !== 0) Obst.box(x, z, 0.92, 1.02, P.yaw + yaw, '桌');
}
/* 摊：伞或棚下一张案子、货、摊主、买主 */
function stall(x, z, yaw, o = {}) {
  const P = pen(x, z, yaw, 2, 3, '摊', o.y === undefined ? null : o.y);
  if (o.umb !== 0)
    K.umbrella(P, o.ux || 0, o.uz === undefined ? -0.25 : o.uz, o.r || 1.35, o.uh || 2.35, {
      sq: o.sq,
      col: o.col,
      yaw: o.uyaw || 0.3,
      ob: 0
    });
  if (o.shed) K.shed(P, 0, -0.2, o.shed[0], o.shed[1], o.shed[2] || 2.3, { gable: o.gable, white: o.white, col: o.scol, ob: 0 });
  const kind = o.kind || 'baskets';
  if (o.ground) {
    P.c.tex(TX.mat).col([0.7, 0.59, 0.41]).edge(1);
    P.c.box(0, 0.0, 0.45, 2.0, 0.03, 1.0, 1);
    K.goods(P, 0, 0.03, 0.45, kind, o.n || 6, 0.8, o.seed || 1);
  } else {
    K.table(P, 0, 0, 0.35, 0, o.l || 1.7, 0.72, 0.74, 0);
    K.goods(P, 0, 0.74, 0.35, kind, o.n || 4, 0.55, o.seed || 1, 1);
    if (o.pail) {
      // 案前一只木桶，插着一把签子
      K.pail(P, 0.05, 0, 0.95, 0.4, 0);
      const f = P.f,
        R = new RNG(o.seed || 1);
      f.edge(1).tex(TX.wood).col([0.66, 0.42, 0.28]);
      for (let i = 0; i < 14; i++) {
        const a = R.f() * TAU,
          q = R.r(0.02, 0.11);
        f.rod(
          [0.05 + Math.cos(a) * q, 0.12, 0.95 + Math.sin(a) * q],
          [0.05 + Math.cos(a) * q * 1.9, R.r(0.66, 0.92), 0.95 + Math.sin(a) * q * 1.9],
          0.008,
          0.007,
          4
        );
      }
    }
    if (o.side) K.goods(P, 1.25, 0, 0.1, o.side, 4, 0.4, 3);
  }
  if (o.seller !== 0) manIn(P, 0, -0.55, 0, o.role || 'worker', o.act || (o.sit ? 'sit' : 'vend'), o.sit ? { seat: 0.4 } : {});
  if (o.sit) K.stool(P, 0, 0, -0.55);
  for (let i = 0; i < (o.buyers || 0); i++)
    manIn(
      P,
      -0.45 + i * 0.85,
      1.25 + (i & 1) * 0.12,
      PI + SR.r(-0.25, 0.25),
      SR.pick(['man', 'woman', 'worker', 'scholar', 'man']),
      SR.pick(['offer', 'stand', 'talk', 'point', 'stand'])
    );
  const [cx, cz] = P.w(0, 0.1);
  Obst.box(cx, cz, o.shed ? o.shed[0] / 2 + 0.05 : 1.12, o.buyers ? 1.45 : 0.98, yaw, '摊', o.lay || null);
  return P;
}
/* 沿岸泊船：bank 为 'F'(对岸) 或 'N'(近岸)；x,z 为大概位置，off 为船舷离岸的空隙 */
function moorPerp(type, bank, x, z, o = {}) {
  // 船头抵岸，船身伸向河心
  const B = bank === 'F' ? BANK_F : BANK_N,
    pth = moor[bank] || (moor[bank] = new Path(catmull(B, 6), 0.4));
  const S = BoatSpec[type];
  const [s] = pth.proj(x, z),
    c = pth.at(s);
  let nx = -c[3],
    nz = c[2];
  if (riverSD(c[0] + nx * 2, c[1] + nz * 2) > 0) {
    nx = -nx;
    nz = -nz;
  }
  const a = o.tilt || 0,
    dx = nx * Math.cos(a) - nz * Math.sin(a),
    dz = nx * Math.sin(a) + nz * Math.cos(a),
    D = S.L / 2 + (o.gap || 0.7);
  const bt = mkBoat(SR, type, { mast: 0, moored: 1 });
  bt.x = bt.x0 = c[0] + dx * D;
  bt.z = bt.z0 = c[1] + dz * D;
  bt.yaw = bt.yaw0 = Math.atan2(-dx, -dz);
  bt.bank = [-dx, -dz];
  bt.bankOff = D;
  bt.perp = 1;
  boatMatrix(bt);
  Moored.push(bt);
  return bt;
}
function moor(type, bank, x, z, o = {}) {
  const B = bank === 'F' ? BANK_F : BANK_N,
    pth = moor[bank] || (moor[bank] = new Path(catmull(B, 6), 0.4));
  const S = BoatSpec[type];
  let [s] = pth.proj(x, z);
  const l = S.L * 0.36,
    a = pth.at(s - l),
    b = pth.at(s + l);
  let tx = b[0] - a[0],
    tz = b[1] - a[1];
  const q = hypot(tx, tz);
  tx /= q;
  tz /= q;
  let nx = -tz,
    nz = tx;
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (riverSD(m[0] + nx * 2, m[1] + nz * 2) > 0) {
    nx = -nx;
    nz = -nz;
  }
  const gap = o.gap === undefined ? 0.55 : o.gap;
  let off = S.B / 2 + gap;
  const c = pth.at(s); // 弯岸处往外让，保证整条船都在水里
  for (let k = 0; k < 14; k++) {
    let ok = true;
    for (const e of [-1, -0.5, 0, 0.5, 1]) {
      const zz = ((e * S.L) / 2) * 0.96,
        hb = S.hb(zz);
      const px = m[0] + nx * (off - hb) + tx * zz,
        pz = m[1] + nz * (off - hb) + tz * zz;
      if (riverSD(px, pz) > -0.18) {
        ok = false;
        break;
      }
    }
    if (ok) break;
    off += 0.22;
  }
  off += o.row ? o.row : 0;
  const f = o.rev ? -1 : 1,
    bt = mkBoat(SR, type, { mast: o.mast === undefined ? 1 : o.mast, nomast: o.nomast, moored: 1 });
  bt.x0 = m[0] + nx * off;
  bt.z0 = m[1] + nz * off;
  bt.x = bt.x0;
  bt.z = bt.z0;
  bt.yaw = bt.yaw0 = Math.atan2(tx * f, tz * f);
  bt.bank = [-nx, -nz];
  bt.bankOff = off;
  bt.row = o.row ? 1 : 0;
  boatMatrix(bt);
  Moored.push(bt);
  return bt;
}
/* 船上的人：局部坐标 */
function crewOn(b, role, lx, lz, lyaw, act, o = {}, R = SR) {
  const p = mkMan(R, Object.assign({ role, act }, o));
  p.M = b.M;
  p.lx = lx;
  p.lz = lz;
  p.lyaw = lyaw;
  p.ly = o.ly !== undefined ? o.ly : o.roof ? b.S.roof(lx, lz) : b.S.deck(lz) + 0.01;
  p.boat = b;
  p.fix = 1;
  b.crew.push(p);
  return p;
}
/* 拴/卧的牲口 */
function beastAt(kind, x, z, yaw, act, o = {}) {
  const b = mkBeast(SR, kind, Object.assign({ act }, o));
  b.x = x;
  b.z = z;
  b.y = walkY(x, z);
  b.yaw = yaw;
  b.fix = 1;
  FixBeast.push(b);
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    l = b.S.len * 0.42;
  Obst.seg(x - s * l, z - c * l, x + s * l * 1.35, z + c * l * 1.35, b.hw + 0.1, '牲口');
  return b;
}
function cartAt(type, x, z, yaw, o = {}) {
  const c = Object.assign({ type, x, y: walkY(x, z), z, yaw, roll: SR.r(0, 3) }, o);
  FixCart.push(c);
  const S = CartSpec[type],
    s = Math.sin(yaw),
    k = Math.cos(yaw),
    a = S.r ? S.z0 : -1.0,
    b = S.r ? 1.1 : 1.0;
  Obst.seg(x + s * a * 0.55, z + k * a * 0.55, x + s * b * 0.55, z + k * b * 0.55, S.hw, '车');
  return c;
}
const smokeAt = (x, y, z, k = 1) => Smokes.push({ x, y, z, k, ph: SR.f() * 9 });
/* 一组人围成圈：看热闹、听书 */
function ring(x, z, r, n, o = {}) {
  for (let i = 0; i < n; i++) {
    const a = (o.a0 || 0) + ((o.arc || TAU) * (i + (o.arc ? 0.5 : 0))) / n,
      rr = r + SR.r(-0.1, 0.16),
      px = x + Math.sin(a) * rr,
      pz = z + Math.cos(a) * rr;
    man(
      o.roles ? SR.pick(o.roles) : SR.pick(['man', 'worker', 'merchant', 'scholar', 'man', 'woman']),
      px,
      pz,
      a + PI + SR.r(-0.2, 0.2),
      o.act || SR.pick(['listen', 'stand', 'arms', 'gaze', 'listen', 'point']),
      { ob: o.ob }
    );
  }
}
