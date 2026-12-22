// ───────── 第二段：汴河虹桥（分图 5—10） ─────────
function buildBridge() {
  const { H, W, yaw, rise } = BRIDGE, N = 44, y = s => rise * bridgeProfile(s / H); const at = () => { S.begin(BRIDGE.cx, BRIDGE.cz, yaw, 0); };
  // 整桥放进一个区块，局部 z 沿桥身，x 横向
  at(); const { g, d } = S;
  for (let i = 0; i < N; i++) { const a = -H + i * 2 * H / N, b = a + 2 * H / N, ya = y(a), yb = y(b); g.col(R.pick([0x9a7c52, 0x8d7149, 0xa3865b]), T.PLANK, 1.1); g.quad([-W / 2, yb + .1, b], [W / 2, yb + .1, b], [W / 2, ya + .1, a], [-W / 2, ya + .1, a], { edge: false, uv: [0, i * .7 + .7, 8, i * .7] }); if (abs(a) < H - 1.2 && i % 1 === 0) { d.col(0x7b5e3b, T.WOOD, .6); d.beam([-W / 2 + .5, ya + .12, a], [W / 2 - .5, ya + .12, a], .07, .05); } g.col(0x5a4229, T.PLANK, .8); g.quad([W / 2, ya - .02, a], [W / 2, yb - .02, b], [-W / 2, yb - .02, b], [-W / 2, ya - .02, a], { edge: false, k0: .7, k1: .7 }); }
  // 叠梁拱：两组长木拱骨交错相贯，横木相联
  const Hs = H - 3.6, arch = s => { const t = s / Hs; return -1.35 + (rise + .62) * (1 - Math.pow(abs(t), 2.15)); }; const ribs = 11; const segA = [-1, -.62, -.2, .2, .62, 1], segB = [-1, -.8, -.42, 0, .42, .8, 1];
  for (let r = 0; r < ribs; r++) { const x = lerp(-W / 2 + .25, W / 2 - .25, r / (ribs - 1)), sg = r % 2 ? segB : segA; g.col(r % 2 ? 0x8f6f47 : 0x7d5f3b, T.WOOD, .7); for (let i = 0; i < sg.length - 1; i++) { const a = sg[i] * Hs, b = sg[i + 1] * Hs; g.beam([x, arch(a), a], [x, arch(b), b], .36, .4, { bottom: true }); } }
  for (const t of [-.8, -.62, -.42, -.2, 0, .2, .42, .62, .8]) { g.col(0x6b4e30, T.WOOD, .6); g.beam([-W / 2, arch(t * Hs) - .3, t * Hs], [W / 2, arch(t * Hs) - .3, t * Hs], .3); g.beam([-W / 2, arch(t * Hs) + .28, t * Hs], [W / 2, arch(t * Hs) + .28, t * Hs], .22); for (const s of [1, -1]) { d.col(0xb99a5e, T.WOOD, .4); d.push().tr(s * (W / 2 + .04), arch(t * Hs) - .32, t * Hs); d.ball(0, 0, 0, .05, .3, .3, 10, 5); d.pop(); d.col(0x54402a); d.ball(s * (W / 2 + .08), arch(t * Hs) - .26, t * Hs, .03, .08, .08, 6, 4); } }
  // 侧面大拱木与桥面边梁
  for (const s of [1, -1]) { const n = 26; for (let i = 0; i < n; i++) { const a = lerp(-Hs, Hs, i / n), b = lerp(-Hs, Hs, (i + 1) / n); g.col(0xa98b5c, T.WOOD, .8); g.beam([s * (W / 2 - .02), arch(a) + .02, a], [s * (W / 2 - .02), arch(b) + .02, b], .2, .5, { bottom: true }); } for (let i = 0; i < N; i++) { const a = -H + i * 2 * H / N, b = a + 2 * H / N; g.col(0x86663f, T.WOOD, .6); g.beam([s * (W / 2 - .03), y(a) - .06, a], [s * (W / 2 - .03), y(b) - .06, b], .22, .34); }
    // 栏杆
    const step = 1.42, m = floor(H * 2 / step); let pr = null; for (let i = 0; i <= m; i++) { const a = -H + i * (2 * H / m), yy = y(a) + .1; g.col(0x7d5e3b, T.WOOD, .5); g.box(s * (W / 2 - .06), yy - .1, a, .14, 1.12, .14); g.col(0x5f452b); g.box(s * (W / 2 - .06), yy + 1.02, a, .19, .12, .19); if (pr) { for (const q of [.98, .66, .34]) { g.col(0x8a6a43, T.WOOD, .5); g.beam([s * (W / 2 - .06), pr[1] + q, pr[0]], [s * (W / 2 - .06), yy + q, a], q > .9 ? .13 : .08, q > .9 ? .1 : .08); } d.col(0x7d5e3b, T.WOOD, .4); for (let k = 1; k < 4; k++) { const f = k / 4; d.beam([s * (W / 2 - .06), lerp(pr[1], yy, f) + .1, lerp(pr[0], a, f)], [s * (W / 2 - .06), lerp(pr[1], yy, f) + .66, lerp(pr[0], a, f)], .045); } } pr = [a, yy]; } S.ob(s * (W / 2 - .02), 0, .3, H * 2 + .3); }
  // 桥台石墙与桥下纤道
  for (const e of [1, -1]) { g.col(0xa3946f, T.SLAB, 1.3); g.box(0, -3.2, e * (Hs + 1.35), W + 1.0, 3.2, 2.7); g.box(0, -3.2, e * (Hs - .5), W + 1.6, 2.15, 1.5); }
  // 桥头四根华表木杆，顶上立鹤
  for (const e of [1, -1]) for (const s of [1, -1]) { const a = e * (H - .5), px = s * (W / 2 + .45); g.col(0x8f7048, T.WOOD, .6); g.cyl(px, -.2, a, .13, 8.4, 9, { r1: .09 }); g.col(0x6b4e30, T.WOOD); g.beam([px - .75, 7.0, a - .2], [px + .75, 7.0, a + .2], .1); g.beam([px - .25, 7.12, a + .65], [px + .25, 7.12, a - .65], .1); g.col(0xcfc3a5); g.ball(px, 8.55, a, .1, .12, .26, 8, 5); g.beam([px, 8.6, a + .18], [px, 8.95, a + .3], .05, 0, { r: 1 }); g.beam([px, 8.95, a + .3], [px, 8.93, a + .52], .035, 0, { r: 1, r1: .005 }); S.obc(px, a, .25); }
  S.label('虹桥', 0, rise + 3.6, 0, 1);
  // 桥上两侧的摊子与凭栏看热闹的人
  const onDeck = (s, t, f) => { const [x, z] = bridgeWorld(s, t); S.begin(x, z, yaw + f); return S; };
  for (const [s, t, w] of [[-H + 4.2, 1, 2.2], [-H + 7.0, 1, 2.0], [-H + 3.6, -1, 2.2], [-H + 6.3, -1, 2.1], [H - 4.4, 1, 2.1], [H - 3.6, -1, 2.0]]) { onDeck(s, t * (W / 2 - .85), 0); S.rot = yaw; S.g.push(); S.d.push(); counterDeck(w, -t); S.g.pop(); S.d.pop(); }
  let k = 0; for (const t of [1, -1]) for (let s = -H + 9.2; s < H - 6; s += .66) { const f = abs(s) < 7; if (R() < (t < 0 ? (f ? .93 : .62) : (f ? .72 : .45))) { const [x, z] = bridgeWorld(s, t * (W / 2 - .52)); CAST.push({ x, z, y: walkH(x, z), yaw: atan2(t * BRIDGE.px, t * BRIDGE.pz) + R.r(-.25, .25), pose: R.pick(['lean', 'lean', 'lean', 'leanPoint', 'wave', 'leanPoint', 'stand']), role: R.pick(['labor', 'any', 'any', 'labor', 'child', 'robe']), rail: t }); k++; } }
}
// 桥上摊子：矮案、斜撑席棚
function counterDeck(w, t) { const { g, d } = S; g.col(0x86643f, T.PLANK, .7); g.box(0, .5, 0, .85, .06, w, { bottom: true }); for (const a of [1, -1]) for (const b of [1, -1]) g.box(a * .35, -.7, b * (w / 2 - .1), .06, 1.22, .06); for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) { d.col(R.pick([0x5a564e, 0xb08a4e, 0xcfc29a, 0xa86a50, 0x7f8450]), T.PLAIN); d.box((j - 1) * .26, .56, (i - 3) * w / 7.6, .13, R.r(.03, .13), .2, { edge: false }); }
  for (const b of [1, -1]) { g.col(0x7d5e3b, T.WOOD, .5); g.beam([-t * .62, -.6, b * w / 2], [-t * .62, 1.95, b * w / 2], .07); g.beam([t * .45, -.6, b * w / 2], [t * .45, 2.4, b * w / 2], .07); } g.col(0x8f7549, T.MAT, .55); const F = dy => (u, v) => [lerp(-.95, .7, u) * t, lerp(1.9, 2.5, u) + dy + .03 * sin(v * 11), (v - .5) * (w + .5)]; g.sheet(F(0), 4, 5, { us: 3, vs: 4 }); S.ob(0, 0, 1.0, w + .1); S.who(t * .72 * 0, w / 2 + .35, PI, 'hawk', 'vendor'); }

function buildRiver() {
  // —— 分图 5：河岸酒食店、纸马铺 ——
  hs(u2(5, 1700), 95, 7.4, 4.6, { mat: 'thatch', type: 'xie', front: 'oooo', left: 'o', right: 'o', back: 'wwsw', h: 2.4, rise: 2.1, name: '河岸食店' }); dine(3, 2, .75); S.beast(4.6, 3.3, .4, 'donkey', 'saddle'); S.who(5.7, 3.4, -1.2, 'stand', 'labor');
  hs(u2(5, 1400), 70, 8.6, 4.4, { front: 'oooo', left: 'w', right: 'o', back: 'w', h: 2.5, rise: 1.9 }); dine(3, 2, .35); hs(4400, 34, 7, 4.4, { front: 'wsdw', h: 2.6, rise: 1.9 });
  hs(4470, 48, 3, 3, { type: 'hip', front: 'o', back: 'o', left: 'o', right: 'o', h: 3.0, rise: 1.5, plinth: .7, ox: .8, oz: .8 });
  hs(4205, 18, 5.4, 3.8, { front: 'coco', h: 2.6, rise: 1.8, name: '王家纸马' }); S.who(0, .3, 0, 'hawk', 'vendor', { y: .22, indoor: 1 }); signPost(-3.2, 2.6, '王家纸马', .5, 2.1, .3); { for (let i = 0; i < 4; i++) { S.g.col([0xa86a50, 0x7d8a7c, 0xc3a767, 0x9a6a72][i], T.CLOTH, .4); S.g.box(1.6 + i * .24, .3, 2.45, .2, .5 + i * .22, .2); } S.ob(1.95, 2.45, 1.1, .4); }
  hs(4292, 14, 6.4, 4, { front: 'csoc', h: 2.6, rise: 1.8 }); S.who(-1, .8, 0, 'stand', 'vendor', { y: .22, indoor: 1 });
  // 临河大店：一架跨出河岸，外插旗幌、撑大伞
  hs(4272, 122, 8.2, 5.6, { front: 'oooo', left: 'o', right: 'o', back: 'woow', h: 2.7, rise: 2.3, name: '临河脚店', awn: { d: 1.5, mat: 'thatch' } }); dine(4, 3, .5); { S.begin(X(4350), Z(120)); umbrella(0, 0, 1.4, 2.5); outTable(0, .95); S.who(-.2, 1.6, PI, 'eat', 'any', { h: .42 }); pole(1.9, .5, 5.2, .06); for (const s of [1, -1]) for (let i = 0; i < 9; i++) { S.g.col(R.pick([0xbfa06a, 0xa9764e, 0x8e8468]), T.CLOTH, .4); S.g.sw = .5; const t = i / 9; S.g.tri([1.9 + s * t * 2.2, 5 - t * 2.2, .5], [1.9 + s * (t + .07) * 2.2, 4.93 - t * 2.2, .5], [1.9 + s * (t + .05) * 2.2, 4.55 - t * 2.2, .5]); S.g.sw = 0; } }
  // 卸货：麻包、管账人、扛夫
  S.begin(X(4398), Z(136)); sackPile(0, 0, 4, 2, 2); S.who(-1.5, .2, 1.3, 'sit', 'robe', { h: .3 }); S.who(1.5, .3, -1.4, 'work', 'labor'); standTalk(.3, -2.6, 3, 'robe', .55); S.label('漕船卸粮', 0, 2.6, 0); sackAt(-1.45, .2, -.02, 1.5); basketAt(-1.8, -1.1); 
  S.begin(X(4462), Z(132)); standTalk(0, 0, 2, 'labor');
  // —— 分图 5 左—6：粉墙砖仓、临河酒肆 ——
  hs(4118, 82, 6.2, 5, { front: 'wwb', right: 'w', h: 2.8, rise: 2.2, type: 'gable' }); hs(4033, 78, 6.4, 5, { front: 'oocl', h: 2.7, rise: 2.2, name: '临河酒肆' }); dine(3, 2, .8);
  hs(3948, 74, 5.2, 4.8, { front: 'bbd', h: 2.7, rise: 2.1 }); hs(3882, 70, 4.4, 4.4, { front: 'wDw', h: 2.6, rise: 1.9 }); signPost(2.9, 3.0, '小酒', .5, 1.6, .4); flag(-2.2, 2.7, 3.6, 1.1, 1.3, '', { stripes: 5 }); S.who(1.2, 3.1, .2, 'talk', 'any'); S.who(1.9, 3.2, -1.2, 'stand', 'any');
  { S.begin(X(3786), Z(52)); umbrella(0, 0, 1.3, 2.3); counter(0, .8, 1.8, .7, 0, 'fruit'); S.who(.1, .1, 0, 'hawk', 'vendor', { near: 1 }); }
  // 后街铺面与小彩楼
  hs(4110, 6, 6, 4, { front: 'oclo', h: 2.6, rise: 1.8 }); dine(2, 1, .6); hs(4022, 4, 6, 4, { front: 'ococ', h: 2.6, rise: 1.8 }); dine(2, 1, .6); hs(3930, 2, 6.4, 4.4, { front: 'loDo', h: 2.8, rise: 1.9, name: '彩楼脚店' }); { S.begin(X(3930), Z(11), 0); caiLou(3.2, .9, 2.9, 2, { th: 1.0, spires: 4, shrink: .3 }); for (const a of [1, -1]) for (const b of [1, -1]) { S.g.box(a * 1.6, 0, b * .45, .1, 2.95, .1); S.obc(a * 1.6, b * .45, .15); } }
  hs(3846, 4, 5.4, 4, { front: 'coo', h: 2.6, rise: 1.8 }); dine(2, 1, .5); hs(3784, 10, 5, 4, { front: 'olo', h: 2.6, rise: 1.8 }); dine(2, 1, .7);
  // —— 分图 7：水阁饭铺 ——
  hs(3712, 62, 6.0, 3.4, { fix: 1, front: 'oooo', right: 'o', left: 'w', h: 2.5, rise: 1.9 }); dine(3, 2, .4);
  hs(3632, 62, 5.4, 3.6, { type: 'xie', front: 'rrr', left: 'r', right: 'r', back: 'wDw', h: 2.5, rise: 1.7, plinth: .4, name: '水阁饭铺' }); dine(2, 1, 1.4); hs(3566, 62, 4.6, 3.6, { front: 'wlw', h: 2.4, rise: 1.7 }); hs(3520, 50, 3.4, 3, { front: 'dw', h: 2.2, rise: 1.4 });
  hs(3634, 32, 7.4, 4.6, { type: 'xie', front: 'wllsw', h: 2.8, rise: 2.4 }); hs(3560, 30, 6.4, 4.4, { front: 'wsw', h: 2.6, rise: 2 }); fence([[3498, 34], [3498, 12]], 1.5);
  for (const [u, v, k, s] of [[3478, 46, 'w3', 1.5], [3500, 55, 'w4', 1.3], [4205, 122, 'w4', 1.25], [4170, 96, 'w1', 1.0], [4224, 126, 'w3', 1.2]]) tree(k, X(u), Z(v), s);
  // —— 分图 8：桥北 ——
  hs(3392, 18, 4.6, 3.8, { front: 'wo', h: 2.4, rise: 1.6 }); hs(3320, 20, 6, 3.6, { front: 'sowd', h: 2.4, rise: 1.7 }); dine(1, 1, 1); hs(3236, 26, 4.8, 3.2, { front: 'oo', left: 'o', right: 's', h: 2.5, rise: 1.7, name: '桥北茶肆' }); dine(2, 1, 1.4);
  for (const [u, v, k, s] of [[3278, 26, 'w1', 1.2], [3268, 12, 'w0', 1.0], [3362, 30, 'w4', 1.1], [2872, 26, 'w2', .8], [2705, 24, 'w0', 1.15], [2590, 22, 'w1', 1.1], [2597, 5, 'w3', 1], [2560, 60, 'bush', .01]]) if (s > .1) tree(k, X(u), Z(v), s);
  // 桥北后街
  for (const [u, v, w, f] of [[3400, -34, 6.4, 'ooco'], [3322, -32, 6, 'oloc'], [3246, -30, 5.8, 'ooo'], [3080, -4, 6.4, 'oooc'], [3492, -36, 6, 'ooo'], [3580, -36, 6.4, 'cooo'], [3668, -34, 6, 'ooc']]) { hs(u, v, w, 4, { front: f, h: 2.6, rise: 1.8 }); dine(2, 1, .7); if (R() < .6) { S.begin(X(u + 10), Z(v + 11)); } }
  { S.begin(X(3096), Z(18)); umbrella(0, 0, 1.3, 2.4); counter(0, .8, 1.9, .7); S.who(0, .1, 0, 'hawk', 'vendor', { near: 1 }); S.begin(X(3070), Z(30)); outTable(0, 0); S.who(.2, .66, PI, 'eat', 'labor', { h: .42 }); S.who(-.2, -.66, 0, 'sitTalk', 'any', { h: .42 }); }
  // —— 分图 9 上：桥西北岸临水人家 ——
  hs(3022, 34, 5.6, 4, { front: 'oos', left: 'o', right: 'o', back: 'w', h: 2.6, rise: 1.9, name: '北岸酒楼' }); dine(2, 2, .8); hs(2910, 34, 5, 4, { front: 'oos', h: 2.5, rise: 1.8 }); dine(2, 1, .9); hs(2822, 24, 5.4, 3.8, { front: 'rlr', h: 2.5, rise: 1.8 }); dine(2, 1, .9); hs(2746, 20, 5.2, 3.8, { front: 'wow', h: 2.4, rise: 1.7 }); hs(2640, 22, 5.2, 3.8, { front: 'lsd', h: 2.4, rise: 1.7 });
  for (const [u, v, w] of [[2980, -6, 7], [2880, -8, 7], [2780, -12, 7.4], [2670, -10, 7], [2600, -18, 5]]) hs(u, v, w, 4.4, { front: 'wsdw', h: 2.6, rise: 2.1, type: R() < .4 ? 'xie' : 'gable' });
}
function buildPlaza() {
  // —— 桥南广场：摊棚、大伞、货担 ——
  const stall = (u, v, f, good, um, w = 2.1) => { S.begin(X(u), Z(v), f); if (um) { umbrella(0, 0, 1.35, 2.35); counter(0, .75, w, .75, 0, good); S.who(.35, .02, 0, 'hawk', 'vendor', { near: 1 }); } else { awning(0, 0, w + .4, 1.9, 2.1, 0, .35); counter(0, .55, w, .75, 0, good); S.who(.2, -.3, 0, 'hawk', 'vendor', { near: 1 }); } };
  stall(2868, 176, .6, 'fruit', 1); stall(2826, 181, .2, 'knife', 0, 2.6); stall(2786, 185, 0, 'bun', 0, 2.6); stall(2742, 187, 0, 'bowl', 1); 
  stall(2990, 196, -.9, 'bun', 0, 2.6); stall(3044, 194, .1, 'cloth', 0, 2.8); stall(2952, 212, -1.0, 'fruit', 1); stall(2946, 234, -PI / 2, 'fan', 1); 
  S.begin(X(2760), Z(196)); S.who(0, 0, 2.6, 'talk', 'monk'); S.who(-.7, .1, 1.7, 'stand', 'robe'); 
  // 近景大屋（分图 8—9 下沿，歇山大瓦顶，对着广场）
  hs(3012, 278, 8.4, 7.4, { type: 'xie', front: 'wsdw', left: 'oow', right: 'w', back: 'loow', h: 3.1, rise: 3.0, lift: .55, plinth: .3 }); dine(3, 2, .4);
  hs(3142, 250, 8.8, 5.4, { type: 'gable', back: 'oooo', front: 'wsww', left: 'o', right: 'o', h: 2.8, rise: 2.5, name: '临河饭庄' }); { const w = S.hw; for (let i = 0; i < 3; i++) { const x = -2.7 + i * 2.7; table(x, -1.7, S.pl); S.who(x - .3, -2.36, 0, 'eat', 'any', { y: S.pl, h: .42, indoor: 1 }); S.who(x + .3, -1.04, PI, 'sitTalk', 'robe', { y: S.pl, h: .42, indoor: 1 }); } }
  hs(3258, 276, 8.4, 6.4, { type: 'xie', front: 'wsw', h: 2.8, rise: 2.8, lift: .5 }); hs(3376, 290, 7, 5, { type: 'xie', h: 2.6, rise: 2.4 }); hs(3480, 300, 6, 4.6, { h: 2.4, rise: 2 });
  S.begin(X(3222), Z(214)); umbrella(0, 0, 1.4, 2.4); outTable(0, .8); S.who(.2, 1.5, PI, 'eat', 'labor', { h: .42 }); S.who(-.3, 1.5, PI, 'sitTalk', 'any', { h: .42 }); 
  S.begin(X(3300), Z(226)); standTalk(0, 0, 3, 'any', .55);
  for (const [u, v, k, s] of [[3338, 236, 'w3', 1.75], [3206, 232, 'w4', 1.4], [3420, 246, 'w1', 1.3], [3520, 262, 'w3', 1.2], [3560, 274, 'w0', 1.2]]) tree(k, X(u), Z(v), s);
  // 河边喊话、挥手的人
  S.begin(X(3118), Z(186)); S.who(0, 0, PI + .3, 'wave', 'any'); S.who(1.6, .3, PI, 'point', 'labor'); S.who(2.6, .2, PI - .3, 'wave', 'labor');
  // 十千脚店：彩楼欢门、门内平座酒楼
  hs(2494, 268, 11.4, 6.0, { x: X(2494), front: 'wlwlw', back: 'wllw', left: 'w', right: 'loo', h: 2.9, noRoof: 1, plinth: .35, bracket: 0 }); upperFloor(11.4, 6.0, .35 + 2.9, { type: 'gable', rise: 2.7, guests: 5 }); S.label('十千脚店', 0, 10.2, 0, 1);
  hs(2606, 282, 6.6, 6.4, { type: 'xie', front: 'wsw', back: 'wlw', h: 2.8, rise: 2.5, lift: .5 }); hs(2598, 238, 5.6, 3.6, { type: 'gable', back: 'lDl', front: 'w', h: 2.6, rise: 1.7 });
  { S.begin(X(2690), Z(248), PI / 2); const { g } = S; for (const a of [-2.2, -.95, .95, 2.2]) for (const b of [-.65, .65]) { g.col(0x6f4a2f, T.WOOD, .5); g.cyl(a, 0, b, .1, 3.6, 8); S.obc(a, b, .16); } g.col(0x8a5a3c, T.WOOD, .5); for (const b of [-.65, .65]) { g.beam([-2.3, 2.75, b], [2.3, 2.75, b], .14, .2); g.beam([-2.3, 3.45, b], [2.3, 3.45, b], .14, .2); } for (const a of [-1.58, 1.58]) { g.col(0x7a4f33, T.SLAT, .8); g.box(a, 0, .65, 1.2, .95, .08); g.col(0x94623f, T.LATTICE, .5); g.box(a, 2.05, .65, 1.2, .7, .06); S.ob(a, .65, 1.2, .2); } roofSkirt(4.9, 1.9, 3.5); caiLou(4.6, 1.5, 3.95, 3, { th: 1.15, spires: 5, cloth: 0, shrink: .35 }); g.board(Signs.add('十千', .5, .9, {}), -1.45, 1.0, .82, .5, .9); g.board(Signs.add('脚店', .7, .95, {}), 0, 2.76, .82, .9, .62); g.board(Signs.add('脚店', .62, 1.15, {}), 1.5, .5, .9, .62, 1.15); g.board(Signs.add('天之|美禄', .9, 1.1, {}), -2.62, .5, 1.1, .8, 1.1); S.ob(-2.62, 1.1, .9, .2); S.beast(3.4, 1.5, -1.8, 'horse', 'saddle'); }
  { S.begin(X(2722), Z(238)); g_flag(); } function g_flag() { pole(0, 0, 6.8, .08); S.g.col(0x7a5b3a, T.WOOD); S.g.beam([0, 6.4, 0], [2.6, 6.5, 0], .07); flag(1.5, 0, 6.35, 1.6, 2.5, '新酒', { stripes: 5, dir: 'v', size: .62, fg: '#d9c79c' }); }
  // 广场上：说话的、问价的、逗孩子的
  S.begin(X(2760), Z(252)); S.who(0, 0, 1.4, 'talk', 'robe'); S.who(.9, .1, -1.6, 'point', 'labor'); S.who(-.3, .8, 1.2, 'stand', 'child'); S.begin(X(2866), Z(262)); standTalk(0, 0, 3, 'labor', .6); basketAt(-1.3, .4, .3, .4); basketAt(-.9, 1.1, .3, .4); S.obc(-1.3, .4, .32); S.obc(-.9, 1.1, .32); S.begin(X(2884), Z(236)); S.who(0, 0, -1.2, 'hawk', 'vendor'); S.begin(X(2718), Z(270)); standTalk(0, 0, 2, 'any'); 
  // —— 分图 10：临河夹街 ——
  hs(2288, 184, 6.6, 5.6, { type: 'gable', front: 'ooo', right: 'o', left: 'w', back: 'wsw', h: 2.8, rise: 2.5, name: '夹街食店', awn: { d: 1.2, mat: 'thatch' } }); dine(3, 2, .95); hs(2292, 142, 5, 3.4, { h: 2.4, rise: 1.6, front: 'www', back: 'sds' });
  { S.begin(X(2368), Z(168)); umbrella(0, 0, 1.4, 2.4); awning(-.2, -1.9, 2.8, 1.7, 2.1); counter(-.2, -1.6, 2.2, .7, 0, 'bowl'); S.who(-.2, -2.35, 0, 'work', 'vendor', { near: 1 }); S.who(.6, .5, 2.4, 'stand', 'any'); S.who(1.3, .2, -2, 'talk', 'woman'); }
  for (const [u, v, k, s] of [[2424, 160, 'k0', 1.35], [2540, 172, 'w0', 1.2], [2570, 168, 'w4', 1.35], [2412, 252, 'w1', .95], [2540, 288, 'w0', .8], [2210, 158, 'k1', 1.3], [2450, 156, 'w2', 1.0], [2630, 170, 'w1', 1.0], [2430, 290, 'w3', .8]]) tree(k, X(u), Z(v), s);
  for (const [u, v, w, d, t, f] of [[2384, 262, 6.6, 6, 'xie', 'wsw'], [2300, 282, 7.4, 6, 'gable', 'wlsw'], [2222, 262, 6.6, 6.4, 'xie', 'wsw'], [2150, 280, 6.2, 5.6, 'xie', 'wlw'], [2356, 300, 6, 4.6, 'gable', 'w']]) hs(u, v, w, d, { type: t, front: f, back: 'wlsd', h: 2.8, rise: 2.5, lift: .5 });
  S.begin(X(2326), Z(228)); umbrella(0, 0, 1.4, 2.3); umbrella(1.9, .2, 1.3, 2.4); S.who(.9, .3, PI, 'stand', 'vendor'); counter(.9, -.6, 1.9, .7, 0, 'flower');
  // 河湾人家
  hs(2262, 58, 4.6, 4, { h: 2.4, rise: 1.7, front: 'wsw', rot: .35 }); hs(2286, 28, 5, 4, { h: 2.4, rise: 1.7, front: 'soo', rot: .2 }); hs(2330, -2, 5, 4, { h: 2.4, rise: 1.7, front: 'wsd', rot: .1 }); hs(2322, -34, 6, 4, { h: 2.4, rise: 1.7, front: 'wsd' }); S.begin(X(2304), Z(68)); S.who(0, 0, .5, 'talk', 'any'); S.who(.7, .4, -1.6, 'stand', 'woman');
}
// 二层：平座、栏杆、格子门、大屋顶
function upperFloor(w, d, y, o = {}) {
  const { g, d: dd } = S; g.push().tr(0, y, 0); dd.push().tr(0, y, 0); const e = 1.0, W = w + e * 2, D = d + e * 2, wc = 0x7d5836; g.col(0x8d6a43, T.PLANK, .9); g.box(0, -.12, 0, W, .16, D, { bottom: true }); for (let i = -4; i <= 4; i++) for (const s of [1, -1]) { dd.col(wc, T.WOOD, .4); dd.beam([i * W / 9, -.22, s * d / 2], [i * W / 9, -.18, s * D / 2], .13, .16); dd.beam([i * W / 9, -.75, s * d / 2], [i * W / 9, -.25, s * (D / 2 - .2)], .09); }
  const rail = (a, b) => { const L = hypot(b[0] - a[0], b[1] - a[1]), n = round(L / 1.3); for (let i = 0; i <= n; i++) { const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]; g.col(wc, T.WOOD, .4); g.box(p[0], .04, p[1], .1, 1.0, .1); if (i < n) { const q = [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)]; for (const [yy, t] of [[.95, .09], [.62, .06], [.3, .06]]) g.beam([p[0], yy, p[1]], [q[0], yy, q[1]], t); dd.col(wc, T.WOOD, .4); for (let k = 1; k < 4; k++) dd.beam([lerp(p[0], q[0], k / 4), .08, lerp(p[1], q[1], k / 4)], [lerp(p[0], q[0], k / 4), .62, lerp(p[1], q[1], k / 4)], .035); } } }; const X_ = W / 2 - .08, Z_ = D / 2 - .08; rail([-X_, Z_], [X_, Z_]); rail([-X_, -Z_], [X_, -Z_]); rail([X_, Z_], [X_, -Z_]); rail([-X_, Z_], [-X_, -Z_]);
  g.pop(); dd.pop(); const h = o.h ?? 2.6, n = round(w / 2.2), m = round(d / 2.4), rep = (s, k) => [...Array(k)].map((_, i) => s[i % s.length]).join(''), O = { wood: wc, plaster: 0xcbb68a }; const yy = y + .04; g.col(0x8d6a43, T.PLANK, .9); wallRun([-w / 2, d / 2], [w / 2, d / 2], yy, h, rep(o.front || 'LoL', n), O); wallRun([w / 2, -d / 2], [-w / 2, -d / 2], yy, h, rep(o.back || 'LoL', n), O); wallRun([w / 2, d / 2], [w / 2, -d / 2], yy, h, rep('oL', m), O); wallRun([-w / 2, -d / 2], [-w / 2, d / 2], yy, h, rep('L', m), O);
  roof({ w, d, y: yy + h, type: o.type || 'xie', rise: o.rise ?? 2.6, ox: 1.2, oz: 1.35, grand: o.grand, lift: o.lift ?? .4 });
  for (let i = 0; i < (o.guests || 4); i++) { const x = ((i + .5) / (o.guests || 4) - .5) * (w - 1.6); table(x, i % 2 ? d / 2 - 1.2 : -d / 2 + 1.2, yy, 1.1, .6); const z = i % 2 ? d / 2 - 1.2 : -d / 2 + 1.2; S.who(x - .25, z + .66, PI, 'eat', 'robe', { y: yy, h: .42, indoor: 1 }); S.who(x + .28, z - .66, 0, 'sitTalk', 'robe', { y: yy, h: .42, indoor: 1 }); }
}
// 彩楼脚下一圈草席披檐
function roofSkirt(w, d, y, c = 0x97794a) { const { g } = S; for (const s of [1, -1]) { g.col(c, T.THATCH, .7); g.sheet((u, v) => [(u - .5) * (w + (1 - v) * .9) * s, y + v * .5, s * (d / 2 + (1 - v) * .5)], 8, 2, { us: 5, vs: .8 }); g.sheet((u, v) => [s * (w / 2 + (1 - v) * .45), y + v * .5, (.5 - u) * (d + (1 - v) * 1.0) * s], 6, 2, { us: 2, vs: .8 }); g.col(0xa2573f, T.CLOTH, .5); g.sheet((u, v) => [(u - .5) * (w + .92) * s, y - .24 + v * .26, s * (d / 2 + .51)], 10, 1, { us: 12, vs: .5 }); } }
