/* 12-actors.js — 活物调度：所有会动的人物、牲口、车轿、飞鸟都登记在这里，每帧推进相位和位置，
 * 做视锥裁剪和远近两级细节，再写进各自的实例缓冲。
 * 四种活法：原地（按周期循环动作）、沿路走（按走过的路程推进步伐，尽头在画幅外或门里就悄悄折返，否则掉头）、
 * 在船上（跟着船摇）、附着（骑在牲口上）。 */
(function () {
'use strict';
var QM = window.QM, Rig = QM.Rig, F = QM.Fig, An = QM.Ani, V = QM.Veh, TAU = QM.TAU, PI = Math.PI, sin = Math.sin, cos = Math.cos, atan2 = Math.atan2, sqrt = Math.sqrt, floor = Math.floor, max = Math.max, min = Math.min, abs = Math.abs;
var A = QM.A = { list: [], routes: {}, cnt: { man: 0, animal: 0, vehicle: 0, bird: 0 } };
var R0 = new QM.RNG(1127), ST = 0.5, WHITE = 0xffffff;
QM.count = { buildings: 0, sheds: 0, trees: 0, boats: 0 };   // 房屋（含城楼）、凉棚草棚、树、船；桥不计入建筑

/* ---------- 衣着 ---------- */
var ROBE = [0xd9cdb2, 0xd2c6a9, 0xcbbd9d, 0xc3b594, 0xbcae92, 0xb3a98f, 0xa9a591, 0x9aa09a, 0x8c979b, 0x7d8a90, 0xa88e6b, 0x977660, 0x7a7566, 0x666d70, 0xc9b189, 0xded4bb, 0xe2d9c3];
var ROBE_W = [0xb98a7a, 0x9fa88a, 0x8fa0a8, 0xd6c8ae, 0xc7a98c], PANT = [0xd4c9af, 0xc4b99f, 0xaea58f, 0x96907f, 0xcbbfa3, 0x8a8478];
var SKIN = [0xd2b08e, 0xc9a583, 0xc09b7a, 0xd6b796, 0xb99473], HAT = [0x2c2825, 0x34302c, 0x3d3833, 0x2f3236];
var CLOTHH = [0x3a3531, 0x55606a, 0x8b8370, 0xc9bea4, 0x4a4540, 0x6f6a5c], STRAW = [0xc4a870, 0xb69962, 0xccb27c, 0xa98d5c];
A.COAT = { donkey: [0x8a7b6a, 0x7a6a58, 0x6b5d50, 0x9a8b78, 0x5c5148, 0x84766a], horse: [0x7a5a40, 0x5e4533, 0x8f6f4f, 0xb8a88c, 0x3f352d, 0x6b4c38], ox: [0x9a7a50, 0x86683f, 0x6b5a48, 0x4a433c, 0xa5855a], camel: [0xa98c62, 0x9c7f58, 0xb39567], pig: [0x3a3531, 0x4a4540, 0x2f2b28], dog: [0xa58a62, 0x3c3630, 0xcfc4a8, 0x7a6248] };
var LOADC = [0xb9a67e, 0xa8956e, 0xc4b48e, 0x8f866f, 0x9a8a68, 0x7f8a8c];
/* 头：1 幞头 2 发髻 3 斗笠 4 席帽 5 光头 6 头巾 7 展脚幞头 8 总角 9 高髻 10 风帽；衣：1 长衫 2 短衣 3 赤膊；位：1 衣领 2 胡须 */
A.look = function (role, r) {
  r = r || R0; var L = { t0: r.pick(ROBE), t1: r.pick(PANT), t2: r.pick(SKIN), t3: r.pick(HAT), v0: 1, v1: 1, v2: 0, v3: 1, sc: r.r(0.95, 1.05), role: role }, x = r.next();
  switch (role) {
    case 'gent': L.v0 = x < 0.86 ? 1 : x < 0.9 ? 7 : 6; L.v3 = 1 + (r.chance(0.45) ? 2 : 0); break;
    case 'worker': case 'porter': case 'boatman':
      L.v0 = x < 0.4 ? 2 : x < 0.8 ? 6 : 1; L.v1 = r.chance(role === 'boatman' ? 0.35 : 0.2) ? 3 : 2; L.v3 = (L.v1 === 3 ? 0 : (r.chance(0.6) ? 1 : 0)) + (r.chance(0.25) ? 2 : 0);
      L.t0 = L.v1 === 3 ? L.t2 : r.pick(ROBE.slice(2)); break;
    case 'traveler': L.v0 = x < 0.6 ? 3 : 4; L.t3 = r.pick(STRAW); L.v1 = r.chance(0.55) ? 2 : 1; L.v3 = 1 + (r.chance(0.3) ? 2 : 0); break;
    case 'woman': L.v0 = 9; L.t0 = r.pick(ROBE_W); L.sc *= 0.93; L.t3 = 0x8e5a4c; break;
    case 'child': L.v0 = 8; L.v1 = 2; L.sc = r.r(0.58, 0.7); L.t0 = r.pick(ROBE_W.concat(ROBE)); break;
    case 'monk': L.v0 = 5; L.t0 = r.pick([0x8a7a62, 0x9a8a6a, 0x77705f]); break;
    case 'official': L.v0 = 7; L.t0 = r.pick([0x8d4a3c, 0x55705f, 0x4f5a66]); L.v3 = 3; break;
    default: L.v0 = x < 0.55 ? 1 : x < 0.75 ? 2 : 6; L.v1 = r.chance(0.6) ? 1 : 2; L.v3 = (r.chance(0.8) ? 1 : 0) + (r.chance(0.3) ? 2 : 0);
  }
  if (L.v0 === 6 || L.v0 === 2) L.t3 = r.pick(CLOTHH);
  return L;
};
var MIX = [['towns', 0.38], ['gent', 0.18], ['worker', 0.14], ['porter', 0.15], ['traveler', 0.08], ['woman', 0.02], ['child', 0.03], ['monk', 0.02]];
A.pickRole = function (r, mix) { mix = mix || MIX; var x = (r || R0).next(), i, s = 0, tot = 0; for (i = 0; i < mix.length; i++) tot += mix[i][1]; x *= tot; for (i = 0; i < mix.length; i++) { s += mix[i][1]; if (x < s) return mix[i][0]; } return mix[0][0]; };
/* 随身物件：1 担子 2 背篓 3 包袱 4 手杖 5 团扇 6 鞭 7 长篙 8 托盘 9 肩扛麻包 10 纤板 11 锄 12 杯盏 13 提篮 14 锤 */
function addProp(L, r) {
  var x = r.next();
  if (L.role === 'porter') L.v2 = x < 0.45 ? 1 : x < 0.68 ? 2 : x < 0.85 ? 9 : 13;
  else if (L.role === 'traveler') L.v2 = x < 0.5 ? 3 : x < 0.75 ? 4 : 0;
  else if (L.role === 'gent') L.v2 = x < 0.08 ? 5 : 0;
  else if (L.role === 'towns') L.v2 = x < 0.06 ? 13 : x < 0.12 ? 3 : 0;
  else if (L.role === 'worker') L.v2 = x < 0.12 ? 9 : 0;
}
function gaitFor(L, r) {
  var p = L.v2; if (p === 1) return 'walkPole'; if (p === 2) return 'walkBack'; if (p === 9) return 'walkSack'; if (p === 4) return 'walkStaff'; if (p === 8) return 'tray';
  if (L.role === 'child') return r.chance(0.5) ? 'run' : 'walk';
  if (!p && L.v1 === 1 && r.chance(0.42)) return 'walkSleeves';
  return 'walk';
}
var SPEED = { walk: [0.92, 1.22], walkSleeves: [0.74, 0.95], walkPole: [0.95, 1.15], walkBack: [0.78, 0.95], walkStaff: [0.65, 0.82], walkSack: [0.85, 1.0], tray: [1.0, 1.25], run: [1.9, 2.4], bearer: [0.9, 0.9], lead: [0.9, 1.0], drive: [0.9, 1.0], push: [0.8, 0.9], pull: [0.8, 0.9], tracker: [0.3, 0.3] };

/* ---------- 登记 ---------- */
function base(K, cat) { return { K: K, cat: cat, x: 0, y: 0, z: 0, hd: 0, row: 0, ph: 0, sc: 1, pit: 0, t0: WHITE, t1: WHITE, t2: WHITE, t3: WHITE, v0: 0, v1: 0, v2: 0, v3: 0, sr: 0, m: 0, per: 4, big: 1, vis: false, hide: false }; }
function place(a, o) {
  if (o.boat) { a.m = 2; a.bt = o.boat; a.lx = o.x || 0; a.ly = o.y || 0; a.lz = o.z || 0; a.lh = o.hd || 0; a.bch = cos(o.boat.heading); a.bsh = sin(o.boat.heading); a.hd = o.boat.heading + a.lh; return; }
  if (o.G) { var p = o.G.pt(o.x || 0, o.y || 0, o.z || 0), m = o.G.m; a.x = p[0]; a.y = p[1]; a.z = p[2]; a.hd = atan2(m[6], m[8]) + (o.hd || 0); return; }
  if (o.u !== undefined) { a.x = QM.ux(o.u); a.z = QM.vz(o.v); } else { a.x = o.x || 0; a.z = o.z || 0; }
  a.y = (o.y !== undefined ? o.y : QM.surf(a.x, a.z)) + (o.dy || 0); a.hd = o.hd || 0;
}
function applyLook(a, L) { a.t0 = L.t0; a.t1 = L.t1; a.t2 = L.t2; a.t3 = L.t3; a.v0 = L.v0; a.v1 = L.v1; a.v2 = L.v2; a.v3 = L.v3; a.sc = L.sc; a.L = L; }
/* 一个人。o: 位置（u,v | x,z | G+本地坐标 | boat+船上坐标）、hd、act、role/look、head/garb/prop/bits/robe 覆盖、ph、sc */
A.man = function (o) {
  var r = o.rng || R0, a = base(F.kind, 'man'), L = o.look || A.look(o.role || A.pickRole(r), r), act = o.act || 'stand';
  if (o.head !== undefined) L.v0 = o.head; if (o.garb !== undefined) { L.v1 = o.garb; if (o.garb === 3) { L.t0 = L.t2; L.v3 &= 2; } } if (o.prop !== undefined) L.v2 = o.prop; if (o.bits !== undefined) L.v3 = o.bits;
  if (o.robe !== undefined) L.t0 = o.robe; if (o.hat !== undefined) L.t3 = o.hat; if (o.sc) L.sc *= o.sc;
  applyLook(a, L); place(a, o);
  a.row = F.act[act]; a.act = act; a.per = (o.per || F.period[act] || 4) * r.r(0.85, 1.2); a.ph = o.ph !== undefined ? o.ph : r.next();
  a.sr = (o.boat || o.noshadow) ? 0 : 0.36 * a.sc;
  A.list.push(a); A.cnt.man++; return a;
};
/* 一头牲口。kind: donkey/horse/ox/camel/pig/dog；o.load 0 无 1 驮包 2 鞍垫 3 炭篓 4 轭；o.halter */
var SHR = { donkey: 0.62, horse: 0.8, ox: 0.92, camel: 0.95, pig: 0.45, dog: 0.3 };
A.animal = function (kind, o) {
  var r = o.rng || R0, a = base(An.kind[kind], 'animal'), act = o.act || 'idle';
  place(a, o); a.kindName = kind; a.sc = (o.sc || 1) * r.r(0.94, 1.06); a.row = An.act[kind][act]; a.act = act;
  a.per = (act === 'idle' ? 9 : act === 'graze' ? 7 : act === 'lie' ? 10 : 1) * r.r(0.85, 1.2); a.ph = o.ph !== undefined ? o.ph : r.next();
  a.t0 = QM.pack(QM.jit(o.coat !== undefined ? o.coat : r.pick(A.COAT[kind]), r, 0.05, 0.015)); a.t1 = o.loadCol !== undefined ? o.loadCol : r.pick(LOADC);
  a.v0 = o.load || 0; a.v3 = o.halter ? 1 : 0; a.sr = SHR[kind] * a.sc; a.big = kind === 'pig' || kind === 'dog' ? 0.7 : 1.5; a.pl = kind === 'pig' || kind === 'dog' ? 0 : An.spec[kind].fore.z * 2;
  A.list.push(a); A.cnt.animal++; return a;
};
/* 车轿。kind: barrow/wagon/cart/sedan；o.load 1 麻包 2 木桶 3 苫布 */
var VCOL = [0x9d855b, 0x8b7550, 0xa8926a, 0x7e6a49];
A.vehicle = function (kind, o) {
  var r = o.rng || R0, a = base(V.kind[kind], 'vehicle');
  place(a, o); a.kindName = kind; a.row = kind === 'sedan' ? V.act.sedan.carry : kind === 'oar' ? V.act.oar.scull : V.act[kind].roll; a.per = kind === 'oar' ? 2.8 : 1e9; a.ph = o.ph !== undefined ? o.ph : r.next();
  a.t0 = o.col !== undefined ? o.col : (kind === 'sedan' ? r.pick([0x4a4038, 0x5a4a3a, 0x6a5a48]) : r.pick(VCOL)); a.t1 = o.loadCol !== undefined ? o.loadCol : (kind === 'sedan' || kind === 'wagon' ? r.pick([0x8fa0a8, 0xb98a7a, 0xcfc3a6, 0x9fa88a]) : r.pick(LOADC));
  a.v0 = o.load || 0; a.sr = kind === 'oar' ? 0 : kind === 'sedan' ? 0.7 : kind === 'barrow' ? 0.75 : 1.25; a.big = kind === 'oar' ? 4 : 2; a.pl = kind === 'sedan' || kind === 'oar' ? 0 : 1.6;
  if (kind === 'sedan' && o.carried !== false) a.dyc = 0.47;
  A.list.push(a); A.cnt.vehicle++; return a;
};
/* 骑在牲口上的人 */
A.rider = function (mount, o) {
  o = o || {}; var S = An.spec[mount.kindName], a = A.man({ x: 0, z: 0, y: 0, act: 'ride', role: o.role || 'gent', look: o.look, head: o.head, prop: o.prop, noshadow: true, rng: o.rng });
  a.m = 3; a.par = mount; a.ox = 0; a.oz = -0.02; a.oy = (S.seat + (mount.v0 === 2 ? 0.05 : 0.01)) * mount.sc - 0.6 * a.sc; a.oh = 0; a.syn = 1; return a;
};
/* 把 b 附着在 par 上（本地偏移），比如挂在驴屁股后面的小驴 */
A.attach = function (b, par, ox, oy, oz, oh) { b.m = 3; b.par = par; b.ox = ox; b.oy = oy; b.oz = oz; b.oh = oh || 0; return b; };

/* ---------- 路线表 ---------- */
function chaikin(P, n) {
  for (var k = 0; k < n; k++) { var Q = [P[0]], i; for (i = 0; i < P.length - 1; i++) { var a = P[i], b = P[i + 1]; Q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25, a[2] * 0.75 + b[2] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75, a[2] * 0.25 + b[2] * 0.75]); } Q.push(P[P.length - 1]); P = Q; }
  return P;
}
/* pts: [[x, z, 半宽], ...]（世界坐标）；opt.h0/h1 起点/终点是否藏得住（画幅外或门里） */
A.addRoute = function (name, pts, opt) {
  opt = opt || {}; var P = chaikin(pts.map(function (p) { return [p[0], p[1], p[2] || 1.5]; }), opt.smooth === undefined ? 2 : opt.smooth), i, len = 0, L = [0];
  for (i = 1; i < P.length; i++) { len += sqrt((P[i][0] - P[i - 1][0]) * (P[i][0] - P[i - 1][0]) + (P[i][1] - P[i - 1][1]) * (P[i][1] - P[i - 1][1])); L.push(len); }
  var n = max(2, Math.ceil(len / ST) + 1), R = { name: name, len: (n - 1) * ST, n: n, X: new Float32Array(n), Z: new Float32Array(n), DX: new Float32Array(n), DZ: new Float32Array(n), HW: new Float32Array(n), h0: !!opt.h0, h1: !!opt.h1 }, j = 0;
  for (i = 0; i < n; i++) { var s = min(len, i * ST); while (j < P.length - 2 && L[j + 1] < s) j++; var t = (s - L[j]) / max(1e-6, L[j + 1] - L[j]); R.X[i] = P[j][0] + (P[j + 1][0] - P[j][0]) * t; R.Z[i] = P[j][1] + (P[j + 1][1] - P[j][1]) * t; R.HW[i] = P[j][2] + (P[j + 1][2] - P[j][2]) * t; }
  for (i = 0; i < n; i++) { var a = max(0, i - 2), b = min(n - 1, i + 2), dx = R.X[b] - R.X[a], dz = R.Z[b] - R.Z[a], l = sqrt(dx * dx + dz * dz) || 1; R.DX[i] = dx / l; R.DZ[i] = dz / l; }
  /* 离 (x,z) 最近处的路程 */
  R.sAt = function (x, z) { var best = 0, bd = 1e18, k; for (k = 0; k < n; k++) { var d = (R.X[k] - x) * (R.X[k] - x) + (R.Z[k] - z) * (R.Z[k] - z); if (d < bd) { bd = d; best = k; } } return best * ST; };
  R.sU = function (u, v) { return R.sAt(QM.ux(u), QM.vz(v === undefined ? 140 : v)); };
  A.routes[name] = R; return R;
};
function uvPts(P) { return P.map(function (p) { return [QM.ux(p[0]), QM.vz(p[1]), p[2]]; }); }
A.route = function (name) { var R = A.routes[name]; if (!R) throw new Error('no route ' + name); return R; };
/* 取原画路线 name 上 u 在 uA→uB 之间的一段点（世界坐标） */
A.seg = function (name, uA, uB) {
  var P = QM.ROUTES[name], lo = min(uA, uB), hi = max(uA, uB), out = P.filter(function (p) { return p[0] >= lo && p[0] <= hi; });
  if ((out[0][0] > out[out.length - 1][0]) !== (uA > uB)) out = out.slice().reverse();
  return uvPts(out);
};
A.initRoutes = function () {
  var RT = QM.ROUTES, m = uvPts(RT.main);
  m.unshift([QM.ux(6230), QM.vz(52), 1.2]); m.push([QM.ux(-230), QM.vz(166), 2.5]);
  A.addRoute('main', m, { h0: true, h1: true });
  var c = uvPts(RT.cross); c.unshift([QM.ux(610), QM.vz(-210), 3]); c.push([QM.ux(405), QM.vz(420), 3]);
  A.addRoute('cross', c, { h0: true, h1: true });
  var t = uvPts(RT.tomb); t.unshift([QM.ux(4895), QM.vz(-210), 1.2]); A.addRoute('tomb', t, { h0: true });
  A.addRoute('veg', uvPts(RT.veg), {}); A.addRoute('quay', uvPts(RT.quay), {});
  var nb = uvPts(RT.nearbank); nb.push([QM.ux(3510), QM.vz(420), 1.3]); A.addRoute('nearbank', nb, { h1: true });
  var fb = uvPts(RT.farbank); fb.push([QM.ux(2556), QM.vz(-210), 1.2]); A.addRoute('farbank', fb, { h1: true });
  A.addRoute('lane', uvPts(RT.lane), {}); A.addRoute('upper', uvPts(RT.upper), {});
};
var RA = { x: 0, z: 0, dx: 0, dz: 1, hw: 1 };
function rAt(R, s) {
  var f = s / ST, i = floor(f); if (i < 0) { i = 0; f = 0; } else if (i > R.n - 2) { i = R.n - 2; f = R.n - 1; } var t = f - i;
  RA.x = R.X[i] + (R.X[i + 1] - R.X[i]) * t; RA.z = R.Z[i] + (R.Z[i + 1] - R.Z[i]) * t; RA.dx = R.DX[i] + (R.DX[i + 1] - R.DX[i]) * t; RA.dz = R.DZ[i] + (R.DZ[i + 1] - R.DZ[i]) * t; RA.hw = R.HW[i] + (R.HW[i + 1] - R.HW[i]) * t;
}
A.rAt = function (R, s) { rAt(R, s); return RA; };

/* 让 a 沿路走。o: route, s | u(,v), dir, lat(绝对偏移，米) | lf(占半宽的比例), v, range:[s0,s1] | urange:[uA,uB], stride, row */
A.go = function (a, o) {
  var R = typeof o.route === 'string' ? A.route(o.route) : o.route, r = o.rng || R0;
  a.m = 1; a.R = R; a.dir = o.dir || 1;
  a.s0 = 0; a.s1 = R.len; if (o.range) { a.s0 = o.range[0]; a.s1 = o.range[1]; } else if (o.urange) { var sa = R.sU(o.urange[0], o.urange[2]), sb = R.sU(o.urange[1], o.urange[3]); a.s0 = min(sa, sb); a.s1 = max(sa, sb); }
  a.s = o.s !== undefined ? o.s : o.u !== undefined ? R.sU(o.u, o.uv) : r.r(a.s0, a.s1); a.s = QM.clamp(a.s, a.s0, a.s1);
  a.h0 = a.s0 <= 0.01 && R.h0; a.h1 = a.s1 >= R.len - 0.01 && R.h1; a.wrap = a.h0 && a.h1 && o.wrap !== false;
  if (o.lat !== undefined) { a.la = o.lat; a.lf = 0; } else { a.la = 0; a.lf = o.lf !== undefined ? o.lf : r.r(0.12, 0.8); }
  a.v = o.v; a.str = o.stride; a.ph0 = a.ph; a.turn = 0; a.wait = 0; a.dist = 0;
  if (o.row !== undefined) a.row = o.row;
  return a;
};
/* 路上的一个行人 */
A.walker = function (o) {
  var r = o.rng || R0, L = o.look || A.look(o.role || A.pickRole(r, o.mix), r);
  if (o.prop !== undefined) L.v2 = o.prop; else if (!o.look) addProp(L, r);
  var act = o.act || gaitFor(L, r), a = A.man({ look: L, act: act, x: 0, z: 0, y: 0, rng: r, head: o.head, garb: o.garb }), sp = SPEED[act] || SPEED.walk;
  o.v = o.v || r.r(sp[0], sp[1]) * (L.sc < 0.8 ? 0.8 : 1); o.stride = F.stride[act] * a.sc; return A.go(a, o);
};
A.crowd = function (route, n, o) { o = o || {}; var i, out = []; for (i = 0; i < n; i++) { var q = {}, k; for (k in o) q[k] = o[k]; q.route = route; q.dir = o.dir || (R0.chance(0.5) ? 1 : -1); out.push(A.walker(q)); } return out; };
/* 牲口/车沿路走 */
A.goAnimal = function (kind, o, go) { o.act = 'walk'; o.x = 0; o.z = 0; o.y = 0; var a = A.animal(kind, o); go.stride = An.spec[kind].stride * a.sc; go.row = An.act[kind].walk; return A.go(a, go); };
A.goVehicle = function (kind, o, go) { o.x = 0; o.z = 0; o.y = 0; var a = A.vehicle(kind, o); go.stride = V.spec[kind].stride; return A.go(a, go); };
function sub(go, ds, lat, extra) { if (go.s === undefined) { var R = typeof go.route === 'string' ? A.route(go.route) : go.route; go.s = go.u !== undefined ? R.sU(go.u, go.uv) : R0.r(0, R.len); } var q = {}, k; for (k in go) q[k] = go[k]; q.s = go.s + (go.dir || 1) * ds; if (lat !== undefined) q.lat = lat; if (extra) for (k in extra) q[k] = extra[k]; return q; }
A.sub = sub;
/* 成队的：go = {route, s, dir, lat, v}（须走两头都藏得住的路线，队形才不会乱） */
A.sedanTeam = function (go, o) {
  o = o || {}; go.v = go.v || 0.9; var lat = go.lat === undefined ? 1 : go.lat, s = A.goVehicle('sedan', o, sub(go, 0, lat)), i;
  for (i = -1; i <= 1; i += 2) A.walker(sub(go, i * 1.62, lat, { act: 'bearer', role: 'worker', prop: 0, garb: 2 }));
  return s;
};
A.barrowTeam = function (go, o) {
  o = o || {}; go.v = go.v || 0.85; var lat = go.lat === undefined ? 1 : go.lat, b = A.goVehicle('barrow', { load: o.load || 1, loadCol: o.loadCol }, sub(go, 0, lat));
  A.walker(sub(go, -1.72, lat, { act: 'push', role: 'worker', prop: 0 }));
  if (o.pull === 'donkey') A.goAnimal('donkey', { halter: true }, sub(go, 2.5, lat)); else if (o.pull) A.walker(sub(go, 1.75, lat, { act: 'pull', role: 'worker', prop: 0 }));
  return b;
};
A.cartTeam = function (kind, go, o) {
  o = o || {}; go.v = go.v || 0.75; var lat = go.lat === undefined ? 1.2 : go.lat, c = A.goVehicle(kind, { load: o.load || 0, loadCol: o.loadCol, col: o.col }, sub(go, 0, lat)), n = o.n || 1, i, an = o.animal || 'ox', d0 = kind === 'wagon' ? 2.95 : 2.5;
  if (an !== 'ox') d0 -= 0.25;
  for (i = 0; i < n; i++) A.goAnimal(an, { load: an === 'ox' ? 4 : 0, halter: true, coat: o.coat }, sub(go, d0, lat + (n > 1 ? (i - (n - 1) / 2) * 0.72 : 0)));
  if (o.driver !== false) A.walker(sub(go, d0 - 0.3, lat + (n > 1 ? 1.25 : 0.95), { act: 'drive', role: 'worker', prop: 6 }));
  return c;
};
A.rideTeam = function (kind, go, o) {
  o = o || {}; go.v = go.v || 1.0; var lat = go.lat === undefined ? 0.8 : go.lat, m = A.goAnimal(kind, { load: 2, halter: true, coat: o.coat }, sub(go, 0, lat));
  A.rider(m, { role: o.role || 'gent', head: o.head });
  if (o.groom !== false) A.walker(sub(go, An.spec[kind].fore.z + 1.0, lat + 0.42, { act: 'lead', role: 'worker', prop: 0 }));
  if (o.servant) A.walker(sub(go, -1.9, lat, { role: 'porter', prop: o.servant === true ? 1 : o.servant }));
  return m;
};
A.packTrain = function (kind, n, go, o) {
  o = o || {}; go.v = go.v || 0.95; var lat = go.lat === undefined ? 0.8 : go.lat, i, gap = kind === 'camel' ? 3.3 : 2.3, out = [];
  if (o.leader !== false) A.walker(sub(go, 1.9, lat + 0.3, { act: 'lead', role: o.leaderRole || 'traveler', prop: 0 }));
  for (i = 0; i < n; i++) out.push(A.goAnimal(kind, { load: o.load === undefined ? 1 : o.load, halter: true, loadCol: o.loadCol }, sub(go, -i * gap, lat + (i % 2 ? 0.12 : -0.12))));
  if (o.driver !== false) A.walker(sub(go, -n * gap + 0.6, lat + 0.5, { act: 'drive', role: 'worker', prop: 6 }));
  return out;
};

/* ---------- 原地的人群 ---------- */
var TALK = ['talk', 'stand', 'sleeves', 'talk', 'stand', 'hold', 'talk', 'sleeves'];
function ctr(o) { if (o.G) { var p = o.G.pt(o.x || 0, o.y || 0, o.z || 0), m = o.G.m; return [p[0], p[2], atan2(m[6], m[8]), p[1]]; } if (o.u !== undefined) return [QM.ux(o.u), QM.vz(o.v), 0]; return [o.x, o.z, 0]; }
/* 围成一圈说话的 n 个人。o: 圆心（u,v|x,z|G…）、r、roles/mix、acts */
A.group = function (n, o) {
  var c = ctr(o), r = o.rng || R0, rad = o.r || (0.34 + 0.16 * n), i, a0 = r.r(0, TAU), out = [];
  for (i = 0; i < n; i++) {
    var an = a0 + i / n * TAU + r.r(-0.25, 0.25), rr = rad * r.r(0.8, 1.15), x = c[0] + sin(an) * rr, z = c[1] + cos(an) * rr, q = { x: x, z: z, hd: an + PI + r.r(-0.35, 0.35), act: r.pick(o.acts || TALK), role: o.roles ? r.pick(o.roles) : A.pickRole(r, o.mix), rng: r };
    if (c[3] !== undefined && o.G) q.y = c[3];
    out.push(A.man(q));
  }
  return out;
};
/* 排成一线的 n 个人（凭栏、看热闹、等候）。o: a:[u,v]→b:[u,v]（或 x0,z0,x1,z1 世界坐标 / G 本地），hd 朝向（缺省朝连线左侧），acts, jit */
A.line = function (n, o) {
  var r = o.rng || R0, x0, z0, x1, z1, yy, i, out = [];
  if (o.G) { var p = o.G.pt(o.x0, o.y || 0, o.z0), q = o.G.pt(o.x1, o.y || 0, o.z1); x0 = p[0]; z0 = p[2]; x1 = q[0]; z1 = q[2]; yy = p[1]; } else if (o.a) { x0 = QM.ux(o.a[0]); z0 = QM.vz(o.a[1]); x1 = QM.ux(o.b[0]); z1 = QM.vz(o.b[1]); } else { x0 = o.x0; z0 = o.z0; x1 = o.x1; z1 = o.z1; }
  var hd = o.hd !== undefined ? o.hd + (o.G ? atan2(o.G.m[6], o.G.m[8]) : 0) : atan2(x1 - x0, z1 - z0) + PI / 2, j = o.jit === undefined ? 0.12 : o.jit;
  for (i = 0; i < n; i++) {
    var t = n === 1 ? 0.5 : (i + r.r(-0.3, 0.3) * (o.even ? 0 : 1)) / (n - 1), x = x0 + (x1 - x0) * t + r.r(-j, j), z = z0 + (z1 - z0) * t + r.r(-j, j), m = { x: x, z: z, hd: hd + r.r(-0.3, 0.3) * (o.spread === undefined ? 1 : o.spread), act: r.pick(o.acts || TALK), role: o.roles ? r.pick(o.roles) : A.pickRole(r, o.mix), rng: r, prop: o.prop, head: o.head };
    if (yy !== undefined) m.y = yy; else if (o.y !== undefined) m.y = o.y;
    out.push(A.man(m));
  }
  return out;
};
/* 一小群飞鸟，在 (u,v) 上空盘旋 */
A.birds = function (n, o) {
  var c = ctr(o), r = o.rng || R0, i;
  for (i = 0; i < n; i++) { var a = base(An.kind.bird, 'bird'); a.m = 4; a.cx = c[0] + r.r(-4, 4); a.cz = c[1] + r.r(-3, 3); a.rx = (o.r || 14) * r.r(0.6, 1.3); a.rz = a.rx * r.r(0.45, 0.8); a.y0 = (o.y || 16) + r.r(-3, 3); a.w = r.sign() * r.r(0.22, 0.4) * 10 / a.rx; a.th = r.r(0, TAU); a.k = r.r(0, 10); a.per = r.r(0.4, 0.55); a.ph = r.next(); a.t0 = r.pick([0x2e2a27, 0x3a3531, 0x4a4540]); a.sc = r.r(0.9, 1.3); a.big = 0.3; A.list.push(a); A.cnt.bird++; }
};

/* ---------- 每帧 ---------- */
var P3 = [0, 0, 0], fr = new THREE.Frustum(), pm = new THREE.Matrix4(), pl = [];
function stepWalk(a, dt) {
  var R = a.R, d = a.v * dt;
  if (a.wait > 0) { a.wait -= dt; if (a.wait > 0) return; a.hide = false; }
  if (a.turn > 0) { a.turn += dt / a.tT; a.dist += d; if (a.turn >= 1) { a.turn = 0; a.dir = -a.dir; } }
  else {
    a.s += a.dir * d; a.dist += d;
    if (a.dir > 0 ? a.s >= a.s1 : a.s <= a.s0) {
      var hid = a.dir > 0 ? a.h1 : a.h0;
      if (hid && a.wrap) a.s = a.dir > 0 ? a.s0 + (a.s - a.s1) : a.s1 - (a.s0 - a.s);
      else if (hid) { a.s = a.dir > 0 ? a.s1 : a.s0; a.dir = -a.dir; a.wait = 1 + (a.dist * 7.3 % 6); a.hide = true; return; }
      else { a.s = a.dir > 0 ? a.s1 : a.s0; a.turn = 1e-4; rAt(R, a.s); a.tT = max(1.0, PI * abs(a.la + a.lf * RA.hw) / a.v); }
    }
  }
  rAt(R, a.s);
  var fx = RA.dx * a.dir, fz = RA.dz * a.dir, lm = RA.hw * 0.85, lat = (a.la > lm ? lm : a.la < -lm ? -lm : a.la) + a.lf * RA.hw, rx = -fz, rz = fx, x, z, hd = atan2(fx, fz);
  if (a.turn > 0) { var ph = PI * a.turn, c = cos(ph), s = sin(ph); x = RA.x + lat * (c * rx + s * fx); z = RA.z + lat * (c * rz + s * fz); hd += ph; }
  else { x = RA.x + lat * rx; z = RA.z + lat * rz; }
  a.x = x; a.z = z; a.hd = hd; a.ph = a.ph0 + a.dist / a.str;
  if (a.pl) { var sh = sin(hd), ch = cos(hd), yf = QM.surf(x + sh * a.pl, z + ch * a.pl), yb = QM.surf(x - sh * a.pl, z - ch * a.pl); a.y = (yf + yb) / 2; a.pit = atan2(yf - yb, a.pl * 2); }
  else a.y = QM.surf(x, z);
  if (a.dyc) a.y += a.dyc;
}
QM.updateActors = function (dt, camera, all) {
  var L = A.list, n = L.length, i, a, t = QM.time || 0, k, lod, cx, cy, cz, near;
  camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(pm); pl = fr.planes;
  cx = camera.position.x; cy = camera.position.y; cz = camera.position.z;
  near = QM.clamp(QM.renderer.domElement.height * 0.055, 30, 80); if (camera.isOrthographicCamera) near = 1e6;
  near *= near; Rig.begin();
  for (i = 0; i < n; i++) {
    a = L[i];
    switch (a.m) {
      case 0: a.ph += dt / a.per; break;
      case 1: stepWalk(a, dt); break;
      case 2: P3[0] = a.bt.x + a.lx * a.bch + a.lz * a.bsh; P3[1] = a.bt.y + a.ly; P3[2] = a.bt.z - a.lx * a.bsh + a.lz * a.bch; QM.rock(a.bt.id, t, P3); a.x = P3[0]; a.y = P3[1]; a.z = P3[2]; a.ph += dt / a.per; break;
      case 3: var p = a.par, sh = sin(p.hd), ch = cos(p.hd); a.x = p.x + a.ox * ch + a.oz * sh; a.z = p.z - a.ox * sh + a.oz * ch; a.y = p.y + a.oy; a.hd = p.hd + a.oh; a.hide = p.hide; if (a.syn) a.ph = p.ph; else a.ph += dt / a.per; break;
      case 4: a.th += a.w * dt; a.x = a.cx + cos(a.th) * a.rx; a.z = a.cz + sin(a.th) * a.rz; a.y = a.y0 + 1.6 * sin(a.th * 0.7 + a.k); a.hd = atan2(-sin(a.th) * a.rx * a.w, cos(a.th) * a.rz * a.w); a.ph += dt / a.per; a.row = sin(t * 0.35 + a.k) > 0.55 ? An.act.bird.glide : An.act.bird.fly; break;
    }
    if (a.hide) { a.vis = false; continue; }
    if (!all) {
      var rad = 1.3 * a.sc * (a.big > 1 ? a.big : 1), yy = a.y + 0.9, out = false;
      for (k = 0; k < 6; k++) { var q = pl[k]; if (q.normal.x * a.x + q.normal.y * yy + q.normal.z * a.z + q.constant < -rad) { out = true; break; } }
      if (out) { a.vis = false; continue; }
    }
    a.vis = true;
    var dx = a.x - cx, dy = a.y - cy, dz = a.z - cz;
    var d2 = (dx * dx + dy * dy + dz * dz) / (a.big * a.big); lod = d2 < near ? 0 : d2 < near * 9 ? 1 : 2;
    Rig.put(a.K, lod, a.x, a.y, a.z, a.hd, a.row, a.ph, a.sc, a.pit, a.t0, a.t1, a.t2, a.t3, a.v0, a.v1, a.v2, a.v3);
    if (a.sr) Rig.putShadow(a.x, a.y - (a.dyc || 0), a.z, a.sr);
  }
  Rig.end();
};
QM.initRig = function () { F.init(QM.scene); An.init(QM.scene); V.init(QM.scene); Rig.finish(); Rig.initShadow(QM.scene, 2400); A.initRoutes(); };
QM.finishActors = function () {
  // 船上的长橹借用了车轿那套骨架，统计时单列，不算进车轿
  var c = A.cnt, oars = 0, i; for (i = 0; i < A.list.length; i++) if (A.list[i].kindName === 'oar') oars++;
  QM.counts = { figures: c.man, animals: c.animal, vehicles: c.vehicle - oars, oars: oars, birds: c.bird, boats: QM.count.boats, buildings: QM.count.buildings, sheds: QM.count.sheds, trees: QM.count.trees };
};
})();
