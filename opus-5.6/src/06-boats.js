// ───────── 船：漕船、客船、小篷船；航道与行船 ─────────
// 船自身坐标：+z 为船头，y=0 为水线。骨骼：0 船身 1 人字桅 2 桅索 3 大舵 4 船头大橹 5 船尾大橹
const BOATS = {
  cargo: { L: 16.5, B: 4.3, dk: .62, h: 1.15, mast: 8.6, mz: 2.2, cabin: [-4.6, 3.6], kind: 'cargo' },
  guest: { L: 17.5, B: 4.0, dk: .6, h: 1.45, mast: 8.8, mz: 2.6, cabin: [-5.4, 4.4], kind: 'guest' },
  small: { L: 8.6, B: 2.1, dk: .3, h: .95, mast: 0, mz: 0, cabin: [-1.6, 1.9], kind: 'small' },
};
const hullB = (q, t) => { const a = abs(t); const e = t > 0 ? .34 : .46; return q.B / 2 * lerp(1, e, Math.pow(sstep(.35, 1.0, a), 1.15)); };
const hullTop = (q, t) => q.dk + .28 + (t > 0 ? 1.15 : 1.35) * (q.B / 4) * Math.pow(abs(t), 3.0);
const hullKeel = (q, t) => lerp(-.75, .35, Math.pow(abs(t), 3.4)) * min(1, q.B / 3.5);
const deckY = (q, z) => { const t = z / (q.L / 2); return abs(t) < .6 ? q.dk : lerp(q.dk, hullTop(q, t) - .16, sstep(.6, .92, abs(t))); };
function boatGeo(kind, lod, empty) {
  const q = BOATS[kind], g = new Geo(true, 6000), D = lod === 0, L = q.L, H = L / 2, B = q.B; g.b = [0, 0, 0, 0]; const rr = RNG(kind.length * 7 + 3);
  // 船壳：横剖面从左舷到右舷
  const ns = D ? 22 : 12, nr = D ? 12 : 8, sec = (u, v) => { const t = lerp(-1, 1, v), a = lerp(-1, 1, u), b = hullB(q, t), top = hullTop(q, t), k = hullKeel(q, t), s = Math.pow(abs(a), .52) * Math.sign(a), y = lerp(k, top, Math.pow(abs(a), 2.3)); return [s * b * (1 + .06 * Math.pow(abs(a), 4)), y, t * H]; };
  g.col(kind === 'small' ? 0x8c6c45 : 0x94724a, T.PLANK, 1); g.sheet((u, v) => sec(1 - u, v), nr, ns, { uvf: (p, u, v) => [p[2] / 1.6, u * B * 1.15 / 1.0], k: (u, v) => .8 + .28 * abs(u - .5) * 2 });
  g.col(0x7d5e3d, T.PLANK, .8); g.sheet((u, v) => { const p = sec(u, v); return [p[0] * .95, p[1] + .02, p[2] * .99]; }, nr, ns, { us: 3, vs: 8, k: () => .6 });
  for (const e of [-1, 1]) { const t = e, top = hullTop(q, t), b = hullB(q, t), k = hullKeel(q, t); g.col(0x86643f, T.PLANK, .7); const pts = []; for (let i = 0; i <= 8; i++) pts.push(sec(i / 8, (t + 1) / 2)); for (let i = 0; i < 8; i++) g.tri([0, top, e * H], pts[i], pts[i + 1]); }
  // 舷边木（两道护舷）与舱面板
  g.col(0x6b4c2f, T.WOOD, .6); for (const s of [1, -1]) for (const [dy, ww] of [[0, .13], [-.34, .09]]) for (let i = 0; i < ns; i++) { const a = -1 + i * 2 / ns, b = a + 2 / ns, X_ = t => s * hullB(q, t) * (dy ? 1.035 : 1.06); g.beam([X_(a), hullTop(q, a) + dy, a * H], [X_(b), hullTop(q, b) + dy, b * H], ww, ww); }
  g.col(0xa3855a, T.PLANK, .9); const nd = D ? 18 : 10; for (let i = 0; i < nd; i++) { const a = -.97 + i * 1.94 / nd, b = a + 1.94 / nd, ya = deckY(q, a * H), yb = deckY(q, b * H), xa = hullB(q, a) * .985, xb = hullB(q, b) * .985; g.quad([-xa, ya, a * H], [xa, ya, a * H], [xb, yb, b * H], [-xb, yb, b * H], { edge: false, uv: [-xa, a * H / 1.2, xa, b * H / 1.2] }); }
  if (D) for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const z = e * (H * .72 + i * .42); if (abs(z) > H * .97) continue; g.col(0x7a5a38, T.WOOD, .5); g.box(0, deckY(q, z), z, hullB(q, z / H) * 1.9, .05, .09, { bottom: false }); }
  // 船头绞车、缆桩
  g.col(0x5d432a, T.WOOD, .5); for (const s of [1, -1]) { g.box(s * hullB(q, .8) * .7, deckY(q, H * .8), H * .8, .13, .55, .13); g.box(s * hullB(q, -.8) * .7, deckY(q, -H * .8), -H * .8, .13, .5, .13); } if (kind !== 'small') { const y = deckY(q, H * .8) + .4; g.beam([-hullB(q, .8) * .75, y, H * .8], [hullB(q, .8) * .75, y, H * .8], .17, 0, { r: 1, n: 8 }); g.col(ROPE, T.FRINGE, .12); g.beam([-.35, y, H * .8], [.35, y, H * .8], .27, 0, { r: 1, n: 10 }); }
  const [c0, c1] = q.cabin, dy = q.dk, W = B * .8, h = q.h;
  const barrel = (z0, z1, y, w, rise, c, La = T.MAT) => { const f = r => (u, v) => { const a = lerp(PI, 0, u); return [cos(a) * (w / 2 + r), y + sin(a) * (rise + r), lerp(z0, z1, v)]; }; g.col(c, La, .55); g.sheet(f(.04), D ? 14 : 8, 4, { us: w * 1.4 / .6, vs: (z1 - z0) / .6 }); g.sheet(f(0), D ? 10 : 6, 1, { us: 5, vs: 4, k: () => .55 }); g.col(0x5d4629, T.WOOD, .4); const m = max(2, round((z1 - z0) / (D ? .8 : 2))); for (let j = 0; j <= m; j++) { const z = lerp(z0, z1, j / m); for (let i = 0; i < 9; i++) { const a = PI * i / 9, b = PI * (i + 1) / 9, r = .06; g.beam([cos(a) * (w / 2 + r), y + sin(a) * (rise + r), z], [cos(b) * (w / 2 + r), y + sin(b) * (rise + r), z], .05, .035, { edge: false }); } } for (const a of [.12, .3, .5, .7, .88]) { const q = a * PI; g.beam([cos(q) * (w / 2 + .07), y + sin(q) * (rise + .07), z0], [cos(q) * (w / 2 + .07), y + sin(q) * (rise + .07), z1], .03, .03, { edge: false }); } };
  if (kind === 'small') { barrel(c0, c1, dy + .5, W, .78, 0x8d754a); g.col(0x7d5c39, T.PLANK, .6); for (const s of [1, -1]) g.box(s * W / 2, dy, (c0 + c1) / 2, .05, .55, c1 - c0); g.col(0xc9b68c, T.CLOTH, .4); if (D) for (let i = 0; i < 3; i++) g.quad([W / 2 + .12, dy + .45, -1 + i * .8], [W / 2 + .12, dy + .45, -1.6 + i * .8], [W / 2 + .08, dy + 1.0, -1.6 + i * .8], [W / 2 + .08, dy + 1.0, -1 + i * .8]); }
  else {
    // 舱室：客船整排格窗，货船板壁加货舱
    const n = round((c1 - c0) / 1.05); for (const s of [1, -1]) { for (let i = 0; i < n; i++) { const a = c0 + i * (c1 - c0) / n, b = a + (c1 - c0) / n, x = s * W / 2, A = [x, dy, s > 0 ? b : a], Bq = [x, dy, s > 0 ? a : b], up = (p, y) => [p[0], y, p[2]]; const win = kind === 'guest' ? i % 4 !== 3 : i % 5 === 2; g.col(0x8a6844, T.PLANK, .7); if (win) { g.quad(A, Bq, up(Bq, dy + h * .42), up(A, dy + h * .42)); g.col(0xae8f60, kind === 'guest' ? T.LATTICE : T.SLAT, .55); g.quad(up(A, dy + h * .42), up(Bq, dy + h * .42), up(Bq, dy + h), up(A, dy + h)); } else g.quad(A, Bq, up(Bq, dy + h), up(A, dy + h)); g.col(0x5d432a, T.WOOD, .5); g.box(x, dy, a, .1, h + .04, .1); if (D) g.box(x + s * .02, dy + h * .42 - .03, (a + b) / 2, .08, .06, b - a); if (D && win && kind === 'guest') { g.col(0x9c8353, T.MAT, .4); const y = dy + h - .02; g.quad([x + s * .42, y - .2, s > 0 ? b : a], [x + s * .42, y - .2, s > 0 ? a : b], [x + s * .02, y, s > 0 ? a : b], [x + s * .02, y, s > 0 ? b : a]); } } g.col(0x5d432a, T.WOOD, .5); g.box(s * W / 2, dy + h, (c0 + c1) / 2, .13, .1, c1 - c0 + .2); }
    g.col(0x8a6844, T.PLANK, .7); for (const [z, e] of [[c0, -1], [c1, 1]]) { e > 0 ? g.quad([-W / 2, dy, z], [W / 2, dy, z], [W / 2, dy + h, z], [-W / 2, dy + h, z]) : g.quad([W / 2, dy, z], [-W / 2, dy, z], [-W / 2, dy + h, z], [W / 2, dy + h, z]); g.col(0x3a2d22, T.PLAIN); g.quad([-.42 * e, dy + .02, z + e * .02], [.42 * e, dy + .02, z + e * .02], [.42 * e, dy + h * .86, z + e * .02], [-.42 * e, dy + h * .86, z + e * .02], { k0: .8 }); g.col(0x8a6844, T.PLANK, .7); }
    if (kind === 'guest') { barrel(c0 - .3, c1 + .3, dy + h, W + .16, .52, 0x8b7146); } else { barrel(c0 - .2, -1.2, dy + h, W + .1, .72, 0x8f774b); barrel(-.95, c1 - 1.4, dy + h * .72, W - .05, .85, 0x7d6540); g.col(0xab8b5c, T.PLANK, .6); g.box(0, dy + h - .02, c1 - .75, W, .07, 1.2, { bottom: true }); }
    // 舵楼：船尾抬高的席棚
    const z0 = -H * .93, z1 = c0 - .35, yy = deckY(q, (z0 + z1) / 2); for (const s of [1, -1]) for (const z of [z0 + .2, z1 - .1]) { g.col(0x6d4f31, T.WOOD, .5); g.beam([s * W * .42, deckY(q, z), z], [s * W * .42, yy + 1.72, z], .1); } barrel(z0 - .1, z1 + .2, yy + 1.62, W * .92, .42, 0x857044);
    // 顶上杂物：缆盘、箩、蓑衣
    if (D) { for (let i = 0; i < 5; i++) { const z = lerp(c0 + 1, c1 - 1, rr()), x = rr.r(-.5, .5), y = dy + h + (kind === 'guest' ? .5 : .72) - abs(x) * .3; if (i % 2) { g.col(ROPE, T.FRINGE, .1); g.cyl(x, y, z, .34, .13, 12); g.col(0x5e4a2f); g.cyl(x, y + .12, z, .15, .02, 10); } else { g.col(0x9f7f4e, T.BASKET, .3); g.cyl(x, y, z, .2, .32, 9, { r1: .27 }); } } }
    g.col(0x84623c, T.WOOD); g.beam([W * .36, dy + h + .3, c0], [W * .36, dy + h + .3, c1 + 1.4], .07, 0, { r: 1, n: 5 }); // 顶上搁着篙
  }
  // 大舵：平衡舵，舵杆穿过船尾
  if (kind !== 'small') { g.b = [3, 0, 0, 0]; const z = -H - .12, top = hullTop(q, -1); g.col(0x6b4c2f, T.WOOD, .5); g.beam([0, -.55, z], [0, top + .75, z + .06], .15, 0, { r: 1, n: 7 }); g.col(0x80603a, T.PLANK, .55); g.push().tr(0, 0, z); const bl = [[-.75, .5], [-.75, -1.75], [.12, -2.05], [.32, .62]]; g.quad([.05, bl[0][0], .4], [.05, bl[1][0], -1.75], [.05, .28, -1.95], [.05, .42, .5]); g.quad([-.05, bl[1][0], -1.75], [-.05, bl[0][0], .4], [-.05, .42, .5], [-.05, .28, -1.95]); g.quad([.05, .42, .5], [.05, .28, -1.95], [-.05, .28, -1.95], [-.05, .42, .5]); g.quad([-.05, -.75, -1.75], [.05, -.75, -1.75], [.05, .28, -1.95], [-.05, .28, -1.95]); g.col(0x5d432a, T.WOOD, .5); for (const yy of [-.3, .08]) g.beam([0, yy, .45], [0, yy, -1.8], .14, .08); g.pop(); g.col(0x7b5a37, T.WOOD, .5); g.beam([0, top + .6, z + .05], [0, top + .72, z + 2.0], .09); }
  if (q.mast) { // 人字桅，绕甲板横轴放倒
    const mz = q.mz, my = dy + h + .1, M = q.mast; g.b = [1, 0, 0, 0]; g.col(0x7d5c39, T.WOOD, .6); for (const s of [1, -1]) { g.beam([s * W * .47, my, mz], [s * .07, my + M, mz], .19, 0, { r: 1, r1: .065, n: 8 }); } g.col(0x5d432a, T.WOOD, .4); for (const f of [.28, .52, .74]) g.beam([-W * .47 * (1 - f) - .1, my + M * f, mz], [W * .47 * (1 - f) + .1, my + M * f, mz], .07); g.col(ROPE, T.FRINGE, .12); g.cyl(0, my + M - .5, mz, .15, .45, 8); g.cyl(0, my + M * .72, mz, .28, .12, 8, { caps: false }); g.col(0x6d4f31, T.WOOD); g.cyl(0, my + M - .1, mz, .06, .55, 6, { r1: .02 }); g.b = [0, 0, 0, 0]; g.col(0x5d432a, T.WOOD, .5); for (const s of [1, -1]) g.box(s * W * .47, dy + h - .25, mz, .26, .5, .3);
    g.b = [2, 0, 0, 0]; g.col(0x6f5a3a, T.FRINGE, .1); for (const [x, z] of [[1, H * .86], [-1, H * .86], [1, H * .62], [-1, H * .62], [1, -2], [-1, -2], [1, -4.4], [-1, -4.4], [.5, -H * .8], [-.5, -H * .8]]) g.beam([x * hullB(q, z / H) * .92, hullTop(q, z / H), z], [0, my + M - .3, mz], .026, .026, { edge: false }); }
  if (kind !== 'small') for (const [b, e] of [[4, 1], [5, -1]]) { g.b = [b, 0, 0, 0]; const y = hullTop(q, e) + .32, z = e * H * .97; g.col(0x86643c, T.WOOD, .6); let pr = [0, y + .16, z - e * 3.3]; const N = 8; for (let i = 1; i <= N; i++) { const t = i / N, p = [0, y + .16 - 1.55 * Math.pow(t, 1.5) + .25 * Math.pow(max(0, t - .75) * 4, 2) * .0, z - e * 3.3 + e * t * 9.2]; g.beam(pr, p, lerp(.11, .2, t), lerp(.11, .08, t)); pr = p; } g.b = [0, 0, 0, 0]; g.col(0x5d432a, T.WOOD, .5); g.box(0, y - .42, z, .3, .42, .22); }
  return g.build();
}
// 航道（原画坐标），上水在北（人在北岸拉纤），下水在南
const LANE_UP = new Curve([[4500, 620], [4490, 430], [4450, 320], [4370, 264], [4260, 234], [4150, 207], [4000, 182], [3850, 163], [3750, 150], [3600, 139], [3450, 127], [3300, 121], [3166, 113], [3066, 94], [2960, 76], [2880, 73], [2790, 78], [2700, 82], [2610, 82], [2545, 64], [2516, 30], [2508, -10], [2505, -60], [2500, -330]].map(p => P(...p)), .5);
const LANE_DN = new Curve([[2425, -330], [2432, -60], [2434, -10], [2436, 30], [2448, 70], [2500, 104], [2590, 114], [2700, 112], [2800, 110], [2910, 112], [3016, 126], [3120, 146], [3250, 163], [3400, 172], [3600, 184], [3800, 195], [3990, 215], [4140, 240], [4230, 266], [4330, 312], [4385, 400], [4400, 480], [4405, 640]].map(p => P(...p)), .5);
const SHIPS = [];           // 行船与泊船
const bridgeS = L => { const [s] = L.near(BRIDGE.cx, BRIDGE.cz); let best = 1e9, bs = s; for (let q = s - 14; q < s + 14; q += .25) { const p = L.at(q), [a, t] = bridgeLocal(p[0], p[1]); if (abs(t) < best) { best = abs(t); bs = q; } } return bs; };
const upBS = bridgeS(LANE_UP), dnBS = bridgeS(LANE_DN);
const TOW = {};             // 纤道
function initShips() {
  const add = (kind, lane, s, v, o = {}) => SHIPS.push({ id: 'ship' + SHIPS.length, kind, lane, s, v0: v, v: v, ph: R() * TAU, mast: 0, moving: true, ...o });
  const Lu = LANE_UP.len, Ld = LANE_DN.len;
  // 上水：牵缆的与摇橹的相间；下水：摇橹
  const upS0 = LANE_UP.near(X(3830), Z(161))[0], plan = [['guest', 0, 'tow'], ['cargo', 49, 'scull'], ['guest', 98, 'tow'], ['cargo', 147, 'scull'], ['cargo', 196, 'tow']]; const gapU = Lu / plan.length;
  plan.forEach(([k, d, m], i) => add(k, 'up', (upS0 + i * gapU) % Lu, .74, { mode: m }));
  const plan2 = [['cargo', 'scull'], ['guest', 'scull'], ['cargo', 'punt'], ['cargo', 'scull']]; const dS0 = LANE_DN.near(X(3440), Z(172))[0]; plan2.forEach(([k, m], i) => add(k, 'dn', (dS0 + i * Ld / plan2.length) % Ld, .82, { mode: m }));
}
// 停泊：[分图, 船身中点像素, 朝向角(度, 0=船头朝左), 船型]；真正位置再往岸边贴
const MOOR = [
  [5, 1035, 920, 200, 'cargo'], [5, 1590, 1010, 205, 'cargo'],
  [5, 0, 640, 0, 'guest'], [6, 1270, 640, 0, 'cargo'], [6, 560, 520, 2, 'cargo'],
  [7, 1270, 430, 3, 'guest'], [8, 1660, 180, 0, 'cargo'], [8, 1130, 240, -4, 'guest'],
  [9, 900, 215, 0, 'guest'], [9, 180, 225, 0, 'guest'],
];
