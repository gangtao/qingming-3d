/* 13-kit.js — 布景用的小工具：按原画坐标 (u, v) 摆房子、棚子、树、篱笆、桌凳摊子和人；另有炊烟。
 * 约定：K.at(u, v, yaw, fn) 把建模原点放到原画 (u,v) 对应的地面点上，fn(G) 里用本地坐标（正面朝 +Z）。
 * 朝向 hd：0 朝观者（南），K.E 朝右（东），K.W 朝左（西），K.N 背对观者（北）。 */
(function () {
'use strict';
var QM = window.QM, T = QM.T, PAL = QM.PAL, B = QM.B, Pr = QM.Pr, Tr = QM.Tr, A = QM.A, PI = Math.PI, TAU = QM.TAU, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min;
var K = QM.K = {}, R = K.rng = new QM.RNG(90210);
K.S = 0; K.E = PI / 2; K.W = -PI / 2; K.N = PI;
QM.labels = [];

K.at = function (u, v, yaw, fn) { var x = QM.ux(u), z = QM.vz(v), G = QM.S(x); G.push(); G.tr(x, QM.H(x, z), z); if (yaw) G.ry(yaw); var r = fn(G); G.pop(); return r; };
/* 题签：店铺、场景的名字，界面上可以开关 */
K.label = function (u, v, text, h, big) { var x = QM.ux(u), z = QM.vz(v); QM.labels.push({ x: x, y: QM.surf(x, z) + (h || 4), z: z, text: text, big: !!big }); };

/* ---------- 房屋 ----------
 * (u,v) 是正面墙脚中点在原画上的位置，w 面阔、d 进深（米），o 传给 B.house；
 * o.yaw 朝向，o.inside(G, info) 在屋内摆设（本地坐标：原点在房屋中心地面，台基面高 info.plat）。 */
K.house = function (u, v, w, d, o) {
  o = o || {}; var yaw = o.yaw || 0, x = QM.ux(u), z = QM.vz(v), cx = x - sin(yaw) * d / 2, cz = z - cos(yaw) * d / 2, G = QM.S(cx), y = o.y !== undefined ? o.y : QM.H(x, z), info;
  o.w = w; o.d = d; if (!o.seed) o.seed = R.i(1, 99999);
  G.push(); G.tr(cx, y, cz); if (yaw) G.ry(yaw);
  info = o.shed ? (B.shed(G, o), { w: w, d: d, plat: 0, h: o.h || 2.4, top: (o.h || 2.4) + 1.2 }) : B.house(G, o);
  if (o.inside) o.inside(G, info);
  if (o.smoke) Pr.smoke(G, o.smoke[0] || 0, (info.top || 4) + 0.2, o.smoke[1] || 0, o.smoke[2] || 1);
  G.pop();
  if (o.shadow !== false) QM.paint.shadow(cx + 0.45, cz - 0.3, w + 1.7, d + 1.7, yaw, o.shed ? 0.22 : 0.33, 1.5);
  if (o.shed) QM.count.sheds++; else QM.count.buildings++;
  info.cx = cx; info.cz = cz; info.y = y; info.yaw = yaw;
  info.pt = function (lx, ly, lz) { return [cx + cos(yaw) * lx + sin(yaw) * lz, y + ly, cz - sin(yaw) * lx + cos(yaw) * lz]; };
  return info;
};
/* 茅屋农舍 */
K.hut = function (u, v, w, d, o) {
  o = o || {}; var q = { roof: o.gable ? 'thatchgable' : 'thatch', h: 2.25, plat: 0.08, front: ['earth', 'door', 'earth'], back: 'earth', side: 'earth', bays: w > 5.4 ? 3 : 2 }, k;
  if (q.bays === 2) q.front = R.chance(0.5) ? ['door', 'earth'] : ['earth', 'door'];
  for (k in o) q[k] = o[k]; return K.house(u, v, w, d, q);
};
/* 瓦顶铺面 */
K.shop = function (u, v, w, d, o) {
  o = o || {}; var q = { roof: 'gable', h: 2.9, plat: 0.2, front: 'open', back: 'wall', side: 'wall' }, k; for (k in o) q[k] = o[k]; return K.house(u, v, w, d, q);
};
/* 四面透空的棚子 */
K.shed = function (u, v, w, d, o) { o = o || {}; o.shed = true; return K.house(u, v, w, d, o); };

/* ---------- 树 ---------- */
K.willow = function (u, v, o) { o = o || {}; if (!o.seed) o.seed = R.i(1, 99999); QM.count.trees++; var cr = (o.crown || 5) * 0.5; QM.paint.blob(QM.ux(u) + 0.4, QM.vz(v) - 0.2, cr, cr * 0.75, 0, 0x5a4a3a, 0.15, cr * 0.6); return K.at(u, v, o.yaw || R.r(0, TAU), function (G) { return Tr.willow(G, o); }); };
K.bare = function (u, v, o) { o = o || {}; if (!o.seed) o.seed = R.i(1, 99999); QM.count.trees++; return K.at(u, v, o.yaw || R.r(0, TAU), function (G) { return Tr.bare(G, o); }); };
K.shrub = function (u, v, o) { o = o || {}; if (!o.seed) o.seed = R.i(1, 99999); return K.at(u, v, R.r(0, TAU), function (G) { return Tr.shrub(G, o); }); };
K.reeds = function (u, v, o) { o = o || {}; if (!o.seed) o.seed = R.i(1, 99999); return K.at(u, v, R.r(0, TAU), function (G) { return Tr.reeds(G, o); }); };
/* 一批树：list 里每项 [u, v, 高, 可选参数]；kind: 'willow' | 'bare' */
K.trees = function (kind, list, base) {
  for (var i = 0; i < list.length; i++) { var t = list[i], o = {}, k; if (base) for (k in base) o[k] = base[k]; if (t[3]) for (k in t[3]) o[k] = t[3][k]; if (t[2]) o.h = t[2]; (kind === 'willow' ? K.willow : K.bare)(t[0], t[1], o); }
};
/* 在一块范围里随机撒树（远处的杂树林） */
K.scatter = function (kind, u0, u1, v0, v1, n, o) {
  o = o || {}; for (var i = 0; i < n; i++) { var u = R.r(u0, u1), v = R.r(v0, v1), x = QM.ux(u), z = QM.vz(v); if (QM.wet && QM.wet(x, z)) continue; var q = {}, k; for (k in o) q[k] = o[k]; q.h = (o.h || 6) * R.r(0.75, 1.25); (kind === 'willow' ? K.willow : kind === 'shrub' ? K.shrub : K.bare)(u, v, q); }
};

/* ---------- 篱笆、矮墙：原画坐标折线 ---------- */
K.fence = function (pts, kind, o) {
  o = o || {}; var W = [], i; for (i = 0; i < pts.length; i++) W.push([QM.ux(pts[i][0]), QM.vz(pts[i][1])]);
  o.y = QM.H; if (!o.seed) o.seed = R.i(1, 9999); B.fence(QM.S(W[0][0]), W, kind, o);
};

/* ---------- 人 ---------- */
/* 原画坐标上的一个人：K.fig(u, v, 朝向, 动作, 其它参数) */
K.fig = function (u, v, hd, act, o) { o = o || {}; o.u = u; o.v = v; o.hd = hd || 0; o.act = act || 'stand'; return A.man(o); };
K.figs = function (list) { for (var i = 0; i < list.length; i++) K.fig.apply(null, list[i]); };
/* 本地坐标里的一个人（跟着 G 的变换走） */
K.man = function (G, x, z, hd, act, o) { o = o || {}; o.G = G; o.x = x; o.z = z; if (o.y === undefined) o.y = 0; o.hd = hd || 0; o.act = act || 'stand'; return A.man(o); };

/* ---------- 桌凳和客人 ----------
 * 一张桌子、两条长凳，n 位客人对坐（喝茶、闲谈、打盹）。y 为地面/台基高 */
var SIT = ['sit', 'sitDrink', 'sit', 'sitDrink', 'sit', 'doze'];
K.tea = function (G, x, z, o) {
  o = o || {}; var n = o.n === undefined ? R.i(1, 3) : o.n, y = o.y || 0, rot = o.rot || 0, w = o.w || 1.25, i;
  G.push(); G.tr(x, y, z); if (rot) G.ry(rot);
  Pr.table(G, { w: w, d: 0.78, ware: o.ware === undefined ? 3 : o.ware, rng: R }); G.push(); G.tr(0, 0, 0.66); Pr.bench(G, { w: w }); G.pop(); G.push(); G.tr(0, 0, -0.66); Pr.bench(G, { w: w }); G.pop();
  var seats = [[-w * 0.24, 0.66, PI], [w * 0.24, -0.66, 0], [w * 0.24, 0.66, PI], [-w * 0.24, -0.66, 0]];
  for (i = 0; i < min(n, 4); i++) { var s = seats[i]; A.man({ G: G, x: s[0], y: 0, z: s[1], hd: s[2] + R.r(-0.25, 0.25), act: R.pick(o.acts || SIT), role: o.role || A.pickRole(R, o.mix), rng: R, noshadow: true }); }
  G.pop();
};
/* 摊子 + 摊主（站在摊后）+ 可选的大伞和顾客。本地坐标，摊子正面朝 hd 方向 */
K.vend = function (G, x, z, hd, o) {
  o = o || {}; var y = o.y || 0, i;
  G.push(); G.tr(x, y, z); if (hd) G.ry(hd);
  if (o.stall !== false) Pr.stall(G, { kind: o.kind || R.pick(['food', 'fruit', 'jars', 'mixed', 'cloth']), w: o.w || R.r(1.4, 2.0), rng: R });
  if (o.umb) { G.push(); G.tr(o.umb === true ? 0.2 : o.umb[0], 0, o.umb === true ? -0.5 : o.umb[1]); Pr.umbrella(G, { r: o.ur || R.r(1.25, 1.6), h: o.uh || 2.45, col: QM.jit(0xcbbd9a, R, 0.06, 0.02), tilt: R.r(-0.08, 0.08), sq: o.sq }); G.pop(); }
  A.man({ G: G, x: R.r(-0.2, 0.2), y: 0, z: -0.78, hd: R.r(-0.2, 0.2), act: o.act || R.pick(['vendor', 'vendor', 'stand', 'talk', 'point']), role: o.role || R.pick(['towns', 'worker', 'towns']), rng: R });
  for (i = 0; i < (o.cust || 0); i++) A.man({ G: G, x: (i - (o.cust - 1) / 2) * 0.7 + R.r(-0.15, 0.15), y: 0, z: R.r(0.85, 1.25), hd: PI + R.r(-0.35, 0.35), act: R.pick(['stand', 'talk', 'point', 'sleeves', 'hold']), role: A.pickRole(R), rng: R });
  G.pop();
};
/* 地上蹲着或坐着摆摊的小贩：一只筐或一块布 */
K.squatVendor = function (u, v, hd) {
  K.at(u, v, hd, function (G) { G.push(); G.tr(0, 0, 0.55); Pr.basket(G, 0.26, 0.2, R.pick([0xa58a4a, 0x9a6a4a, 0x8f9360])); G.tr(0.6, 0, 0.05); Pr.basket(G, 0.22, 0.16, R.pick([0xb8a070, 0x8f9360])); G.pop(); K.man(G, 0, 0, 0, 'squat', { role: 'worker' }); });
};

/* ---------- 船上的人：list 每项 [t(0 船尾…1 船头), 横向位置(-1…1), 朝向(相对船头), 动作, 参数]；
 * 参数里 roof: 舱序号（从 0 起）表示站在那个舱的顶上，否则站在甲板上 ---------- */
K.crew = function (b, list) {
  for (var i = 0; i < list.length; i++) { var c = list[i], o = c[4] || {}, q = {}, k, p; for (k in o) q[k] = o[k];
    p = (o.roof !== undefined && b.info.cabins[o.roof]) ? b.info.cabins[o.roof].top(c[0], c[1]) : b.info.deck(c[0], c[1]);
    q.boat = b; q.x = p[0]; q.y = p[1] + (o.dy || 0); q.z = p[2]; q.hd = c[2] || 0; q.act = c[3] || 'stand'; if (!q.role) q.role = 'boatman'; q.rng = R; A.man(q); }
};

/* 摇橹：一支大橹 + n 个摇橹的人。o: t, xf 橹架在船上的位置（缺省船尾正中）, hd 橹朝向（相对船头，0 = 橹叶拖在船尾后）, n, sc 橹的大小 */
K.scull = function (b, o) {
  o = o || {}; var t = o.t === undefined ? 0.02 : o.t, p = b.info.deck(t, o.xf || 0), n = o.n || 1, sc = o.sc || 1, per = o.per || R.r(2.6, 3.2), ph = R.next(), hd = o.hd || 0, ch = cos(hd), sh = sin(hd), i;
  if (o.dy) p[1] += o.dy;
  var oar = A.vehicle('oar', { boat: b, x: p[0], y: p[1] + 1.16 - 0.34 * sc, z: p[2], hd: hd, ph: ph }); oar.per = per; oar.sc = sc;
  for (i = 0; i < n; i++) { var lz = (1.86 * sc) - 0.3 - i * 0.62, lx = (i % 2 ? 0.3 : -0.3) * (n > 1 ? 1 : 0), m = A.man({ boat: b, x: p[0] + lx * ch + lz * sh, y: p[1], z: p[2] - lx * sh + lz * ch, hd: hd + PI, act: 'scull', role: 'boatman', rng: R, ph: ph + 0.5 }); m.per = per; }
  return oar;
};
/* 跳板：从船上一点搭到岸上 (u,v)；登记成可以走的台面 */
K.gangplank = function (b, t, xf, u, v, w) {
  var p = b.w(b.info.deck(t, xf)), x1 = QM.ux(u), z1 = QM.vz(v), y1 = QM.H(x1, z1) + 0.06, dx = x1 - p[0], dz = z1 - p[2], L = Math.sqrt(dx * dx + dz * dz), hw = (w || 0.8) / 2, G = QM.S((p[0] + x1) / 2), y0 = p[1] + 0.06;
  G.c(0xa58c66).t(T.WOOD, 0.8, 0.8); G.beam(p[0], y0, p[2], x1, y1, z1, hw * 2, 0.07, 3);
  G.c(PAL.woodDark); for (var i = 1; i < 6; i++) { var f = i / 6, cx = p[0] + dx * f, cz = p[2] + dz * f, cy = y0 + (y1 - y0) * f + 0.045; G.beam(cx - dz / L * hw, cy, cz + dx / L * hw, cx + dz / L * hw, cy, cz - dx / L * hw, 0.06, 0.03, 0); }
  QM.addDeck({ cx: (p[0] + x1) / 2, cz: (p[2] + z1) / 2, ax: dx / L, az: dz / L, hl: L / 2, hw: hw + 0.3, fn: function (s) { return y0 + 0.05 + (y1 - y0) * (s + 1) / 2; } });
  return { a: [p[0], y0, p[2]], b: [x1, y1, z1] };
};
/* 绳索：世界坐标两点之间一条略垂的线 */
K.rope = function (a, b, sag, col) {
  var G = QM.S((a[0] + b[0]) / 2), n = 8, i, c = col || 0x4a4032, q = a;
  G.w(0, 0); for (i = 1; i <= n; i++) { var f = i / n, y = a[1] + (b[1] - a[1]) * f - (sag || 0) * 4 * f * (1 - f), r = [a[0] + (b[0] - a[0]) * f, y, a[2] + (b[2] - a[2]) * f]; G.line(q[0], q[1], q[2], r[0], r[1], r[2], c, c, 0, 0); q = r; }
};
/* 世界坐标处摆东西 */
K.atW = function (x, y, z, yaw, fn) { var G = QM.S(x); G.push(); G.tr(x, y, z); if (yaw) G.ry(yaw); var r = fn(G); G.pop(); return r; };
/* 大伞；伞下摊子 */
K.umb = function (u, v, o) { o = o || {}; return K.at(u, v, 0, function (G) { Pr.umbrella(G, { r: o.r || R.r(1.3, 1.7), h: o.h || 2.5, col: o.col || QM.jit(0xcbbd9a, R, 0.06, 0.02), tilt: o.tilt === undefined ? R.r(-0.08, 0.08) : o.tilt, sq: o.sq }); }); };
K.stallAt = function (u, v, hd, o) { return K.at(u, v, hd, function (G) { K.vend(G, 0, 0, 0, o || {}); }); };
/* 一批房屋：list 每项 [u, v, 面阔, 进深, 参数]；base 为共同参数；kind: 'shop' | 'hut' | 'shed' */
K.blds = function (list, base, kind) {
  var out = []; for (var i = 0; i < list.length; i++) { var t = list[i], o = {}, k; if (base) for (k in base) o[k] = base[k]; if (t[4]) for (k in t[4]) o[k] = t[4][k]; out.push((kind === 'hut' ? K.hut : kind === 'shed' ? K.shed : K.shop)(t[0], t[1], t[2], t[3], o)); } return out;
};
/* 屋里摆 n 桌客人（本地坐标，沿面阔排开） */
K.tables = function (G, info, n, o) {
  o = o || {}; var w = info.w - 1.6, i; for (i = 0; i < n; i++) K.tea(G, n === 1 ? 0 : -w / 2 + w * i / (n - 1), o.z === undefined ? R.r(-0.4, 0.5) : o.z, { n: o.n === undefined ? R.i(1, 4) : o.n, y: info.plat || 0, rot: o.rot === undefined ? (R.chance(0.5) ? PI / 2 : 0) : o.rot, mix: o.mix });
};

/* ---------- 炊烟、飞鸟等会动的零碎 ---------- */
QM.initFx = function (scene) {
  var S = QM.smokes, n = S.length, NP = 9, i, j;
  if (!n) return;
  var pos = new Float32Array(n * NP * 3), sd = new Float32Array(n * NP * 2), k = 0;
  for (i = 0; i < n; i++) for (j = 0; j < NP; j++) { pos[k * 3] = S[i][0]; pos[k * 3 + 1] = S[i][1]; pos[k * 3 + 2] = S[i][2]; sd[k * 2] = (j + QM.hash2(i, j)) / NP; sd[k * 2 + 1] = S[i][3] * (0.8 + 0.4 * QM.hash2(i + 7, j)); k++; }
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 2));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 600);
  var m = new THREE.ShaderMaterial({
    uniforms: { uTime: QM.uTime, uScale: { value: 600 }, uFog: { value: new THREE.Vector2(100, 500) }, uFogC: { value: new THREE.Color(QM.PAL.fog) }, uBand: QM.uBand, uEnd: QM.uEnd },
    vertexShader: ['attribute vec2 aSeed; uniform float uTime; uniform float uScale; uniform vec2 uFog; varying float vA; varying float vF;' + QM.FADE_PARS_V,
      'void main() {', '  float age = fract(uTime * 0.07 + aSeed.x);', '  vec3 p = position;',
      '  p.y += age * 4.2 * aSeed.y; p.x += age * age * 2.4 + sin(uTime * 0.5 + aSeed.x * 20.0) * 0.18 * age; p.z += sin(uTime * 0.37 + aSeed.x * 31.0) * 0.22 * age;',
      '  vec4 mv = modelViewMatrix * vec4(p, 1.0);', '  gl_Position = projectionMatrix * mv;',
      '  float persp = projectionMatrix[2][3] < -0.5 ? 1.0 / max(1.0, -mv.z) : projectionMatrix[1][1] * 0.5 / 1.0;',
      '  gl_PointSize = (0.5 + age * 1.5) * aSeed.y * uScale * (projectionMatrix[2][3] < -0.5 ? projectionMatrix[1][1] / max(1.0, -mv.z) : projectionMatrix[1][1]);',
      '  vA = smoothstep(0.0, 0.12, age) * (1.0 - age) * 0.34 * (1.0 - qmFade(p));', '  vF = smoothstep(uFog.x, uFog.y, -mv.z); persp;', '}'].join('\n'),
    fragmentShader: ['uniform vec3 uFogC; varying float vA; varying float vF;', 'void main() {', '  vec2 c = gl_PointCoord - 0.5; float d = dot(c, c) * 4.0;', '  float a = vA * (1.0 - smoothstep(0.2, 1.0, d)) * (1.0 - vF);', '  if (a < 0.004) discard;', '  gl_FragColor = vec4(mix(vec3(0.86, 0.82, 0.74), uFogC, vF), a);', '}'].join('\n'),
    transparent: true, depthWrite: false
  });
  var P = new THREE.Points(g, m); P.frustumCulled = false; P.renderOrder = 5; scene.add(P); QM.smokeMesh = P;
};
QM.updateFx = function (dt, camera) {
  var P = QM.smokeMesh; if (!P) return; var u = P.material.uniforms, sc = QM.scene, renderer = QM.renderer;
  if (renderer) u.uScale.value = renderer.domElement.height * 0.5;
  if (sc && sc.fog) u.uFog.value.set(sc.fog.near, sc.fog.far);
};
})();
