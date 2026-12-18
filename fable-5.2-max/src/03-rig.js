/* 03-rig.js — 骨架动画系统
 * 人物、牲口、车轿、飞鸟共用一套做法：
 *  · 每种角色一张带骨骼编号的网格（两级细节），用实例化一次画出几百上千个；
 *  · 每个动作预先在 JS 里用正向运动学 + 两段肢体的解析 IK 算好 32 个相位的姿态，烘焙进一张浮点“姿态贴图”
 *    （每根骨头两个纹素：世界四元数、平移）；顶点着色器按实例的“动作行、相位”取相邻两行插值蒙皮；
 *  · 每个实例 16 个浮点：位置朝向、动作与相位、四种颜色、四个款式选择。CPU 每帧只更新这些数。 */
(function () {
'use strict';
var QM = window.QM, sqrt = Math.sqrt, sin = Math.sin, cos = Math.cos, acos = Math.acos, min = Math.min, max = Math.max;
var Rig = QM.Rig = { STEPS: 32, NB: 16, kinds: {}, list: [], rows: [], nrows: 0, tex: null };
var STEPS = 32, NB = 16;

/* ---------- 四元数 ---------- */
function qmul(a, b) { return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; }
function qrot(q, v) { var x = q[0], y = q[1], z = q[2], w = q[3], cx = y * v[2] - z * v[1] + w * v[0], cy = z * v[0] - x * v[2] + w * v[1], cz = x * v[1] - y * v[0] + w * v[2]; return [v[0] + 2 * (y * cz - z * cy), v[1] + 2 * (z * cx - x * cz), v[2] + 2 * (x * cy - y * cx)]; }
function qx(a) { return [sin(a / 2), 0, 0, cos(a / 2)]; } function qy(a) { return [0, sin(a / 2), 0, cos(a / 2)]; } function qz(a) { return [0, 0, sin(a / 2), cos(a / 2)]; }
function qeuler(e) { var q = qy(e[1]); if (e[0]) q = qmul(q, qx(e[0])); if (e[2]) q = qmul(q, qz(e[2])); return q; }
/* 把“朝下”的静止方向 (0,-1,0) 转到 d 的最短弧 */
function qdown(d) { var l = sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]) || 1, x = d[0] / l, y = d[1] / l, z = d[2] / l, w = 1 - y; if (w < 1e-5) return [1, 0, 0, 0]; var n = sqrt(z * z + x * x + w * w); return [-z / n, 0, x / n, w / n]; }
/* 把本地 +Y 轴转到 d（给长杆类道具定向用） */
function qup(d) { var l = sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]) || 1, x = d[0] / l, y = d[1] / l, z = d[2] / l, w = 1 + y; if (w < 1e-5) return [1, 0, 0, 0]; var n = sqrt(z * z + x * x + w * w); return [z / n, 0, -x / n, w / n]; }
Rig.q = { mul: qmul, rot: qrot, x: qx, y: qy, z: qz, euler: qeuler, down: qdown, up: qup };
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; } function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }

/* 两段肢体的 IK：根在 s，末端要到 t，两段长 l1、l2，h 是关节弯向的提示方向。返回 [中间关节位置, 上段四元数, 下段四元数] */
function limb(s, t, l1, l2, h) {
  var dx = t[0] - s[0], dy = t[1] - s[1], dz = t[2] - s[2], d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, nx = dx / d, ny = dy / d, nz = dz / d;
  var dd = min(d, l1 + l2 - 0.0015); dd = max(dd, Math.abs(l1 - l2) + 0.002);
  var ca = (l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), a = acos(max(-1, min(1, ca)));
  var hd = h[0] * nx + h[1] * ny + h[2] * nz, mx = h[0] - nx * hd, my = h[1] - ny * hd, mz = h[2] - nz * hd, ml = sqrt(mx * mx + my * my + mz * mz);
  if (ml < 1e-5) { mx = 0; my = 0; mz = 1; ml = 1; } mx /= ml; my /= ml; mz /= ml;
  var ex = s[0] + l1 * (cos(a) * nx + sin(a) * mx), ey = s[1] + l1 * (cos(a) * ny + sin(a) * my), ez = s[2] + l1 * (cos(a) * nz + sin(a) * mz);
  var te = [s[0] + nx * dd, s[1] + ny * dd, s[2] + nz * dd];
  return [[ex, ey, ez], qdown([ex - s[0], ey - s[1], ez - s[2]]), qdown([te[0] - ex, te[1] - ey, te[2] - ez]), te];
}
Rig.limb = limb;

/* ---------- 姿态烘焙 ----------
 * skel: { n, parent[], pivot[][3], limbs: [{up, lo, end(可无), l1, l2, hint}] }
 * fn(ph, P)：填 P.off（根位移）、P.e[b]（各骨欧拉角）、P.tg[k]（第 k 条肢体的末端目标，可带 P.hint[k]、P.endq[k] 末端骨四元数）、
 *            P.ovr[b] = {q, p}（直接指定某骨的世界朝向和枢轴位置）
 * 返回该动作在姿态贴图里的起始行号。 */
Rig.bake = function (skel, fn) {
  var base = Rig.nrows, st, b, n = skel.n, P = { e: [], off: [0, 0, 0], tg: [], hint: [], endq: [], ovr: [], Q: [], X: [], skel: skel };
  for (st = 0; st < STEPS; st++) {
    for (b = 0; b < n; b++) { P.e[b] = [0, 0, 0]; P.ovr[b] = null; }
    P.off = [0, 0, 0]; P.tg = []; P.hint = []; P.endq = []; P.endp = []; P.post = null;
    fn(st / STEPS, P);
    var Q = P.Q, X = P.X, row = new Float32Array(NB * 8), inLimb = {};
    function fk(b) {
      var p = skel.parent[b];
      if (P.ovr[b]) { Q[b] = P.ovr[b].q; X[b] = P.ovr[b].p || (p < 0 ? add(skel.pivot[b], P.off) : add(X[p], qrot(Q[p], sub(skel.pivot[b], skel.pivot[p])))); return; }
      if (p < 0) { Q[b] = qeuler(P.e[b]); X[b] = add(skel.pivot[b], P.off); }
      else { Q[b] = qmul(Q[p], qeuler(P.e[b])); X[b] = add(X[p], qrot(Q[p], sub(skel.pivot[b], skel.pivot[p]))); }
    }
    var lm = skel.limbs || [], k;
    for (k = 0; k < lm.length; k++) if (P.tg[k]) { inLimb[lm[k].up] = k + 1; inLimb[lm[k].lo] = k + 1; if (lm[k].end !== undefined) inLimb[lm[k].end] = k + 1; }
    for (b = 0; b < n; b++) {
      var li = inLimb[b];
      if (!li) { fk(b); continue; }
      var L = lm[li - 1];
      if (b === L.up) {
        var pr = skel.parent[b], s = add(X[pr], qrot(Q[pr], sub(skel.pivot[b], skel.pivot[pr]))), hint = P.hint[li - 1] || L.hint, r = limb(s, P.tg[li - 1], L.l1, L.l2, hint);
        Q[L.up] = r[1]; X[L.up] = s; Q[L.lo] = r[2]; X[L.lo] = r[0]; P.endp[li - 1] = r[3];
        if (L.end !== undefined) { Q[L.end] = P.endq[li - 1] || [0, 0, 0, 1]; X[L.end] = r[3]; }
      }
    }
    if (P.post) { P.post(P); }
    for (b = 0; b < n; b++) { var q = Q[b], t = sub(X[b], qrot(q, skel.pivot[b])); row[b * 8] = q[0]; row[b * 8 + 1] = q[1]; row[b * 8 + 2] = q[2]; row[b * 8 + 3] = q[3]; row[b * 8 + 4] = t[0]; row[b * 8 + 5] = t[1]; row[b * 8 + 6] = t[2]; row[b * 8 + 7] = 0; }
    for (b = n; b < NB; b++) row[b * 8 + 3] = 1;
    Rig.rows.push(row);
  }
  Rig.nrows += STEPS;
  return base;
};
/* 烘焙完所有动作后生成贴图 */
Rig.finish = function () {
  var h = Rig.nrows, data = new Float32Array(NB * 2 * h * 4), i;
  for (i = 0; i < h; i++) data.set(Rig.rows[i], i * NB * 8);
  var t = new THREE.DataTexture(data, NB * 2, h, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  Rig.tex = t; Rig.uPose.value = t; Rig.rows = null;
};
Rig.uPose = { value: null };

/* ---------- 材质 ---------- */
var VS_PARS = [
  'attribute vec4 aRig;', 'attribute float aGrp;', 'attribute vec4 iPosH;', 'attribute vec4 iAnim;', 'attribute vec4 iTint;', 'attribute vec4 iVar;',
  'uniform highp sampler2D uPose;',
  'vec3 qmRot(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }',
  'vec3 qmUnpack(float f){ return vec3(floor(f / 65536.0), floor(mod(f, 65536.0) / 256.0), mod(f, 256.0)) / 255.0; }',
  '#ifdef QM_LOD1',
  'void qmBone(float bone, float r0, float r1, float f, out vec4 q, out vec3 t){ int bx = int(bone + 0.5) * 2; q = texelFetch(uPose, ivec2(bx, int(r0 + 0.5)), 0); t = texelFetch(uPose, ivec2(bx + 1, int(r0 + 0.5)), 0).xyz; }',
  '#else',
  'void qmBone(float bone, float r0, float r1, float f, out vec4 q, out vec3 t){',
  '  int bx = int(bone + 0.5) * 2, y0 = int(r0 + 0.5), y1 = int(r1 + 0.5);',
  '  vec4 q0 = texelFetch(uPose, ivec2(bx, y0), 0), q1 = texelFetch(uPose, ivec2(bx, y1), 0);',
  '  vec3 t0 = texelFetch(uPose, ivec2(bx + 1, y0), 0).xyz, t1 = texelFetch(uPose, ivec2(bx + 1, y1), 0).xyz;',
  '  if (dot(q0, q1) < 0.0) q1 = -q1; q = normalize(mix(q0, q1, f)); t = mix(t0, t1, f);',
  '}',
  '#endif'
].join('\n');
var VS_MAIN = [
  'float qmS = iAnim.y * 32.0, qmF = fract(qmS), qmR0 = iAnim.x + floor(qmS), qmR1 = iAnim.x + mod(floor(qmS) + 1.0, 32.0);',
  'vec4 qmQa; vec3 qmTa; qmBone(aRig.x, qmR0, qmR1, qmF, qmQa, qmTa);',
  'vec3 qmP = qmRot(qmQa, position) + qmTa, qmN = qmRot(qmQa, normal);',
  '#ifndef QM_LOD1',
  'float qmW = aRig.z / 255.0;',
  'if (qmW > 0.004) { vec4 qmQb; vec3 qmTb; qmBone(aRig.y, qmR0, qmR1, qmF, qmQb, qmTb); qmP = mix(qmP, qmRot(qmQb, position) + qmTb, qmW); qmN = mix(qmN, qmRot(qmQb, normal), qmW); }',
  '#endif',
  'if (aGrp > 0.5) {',
  '  float qmC = floor(aGrp / 16.0), qmI = aGrp - qmC * 16.0;',
  '  bool qmShow = qmC < 0.5 ? abs(iVar.x - qmI) < 0.5 : qmC < 1.5 ? abs(iVar.y - qmI) < 0.5 : qmC < 2.5 ? abs(iVar.z - qmI) < 0.5 : mod(floor(iVar.w / exp2(qmI)), 2.0) > 0.5;',
  '  if (!qmShow) qmP = vec3(0.0);',
  '}',
  'qmP *= iAnim.z;',
  'float qmCp = cos(iAnim.w), qmSp = sin(iAnim.w);',
  'qmP = vec3(qmP.x, qmP.y * qmCp + qmP.z * qmSp, -qmP.y * qmSp + qmP.z * qmCp); qmN = vec3(qmN.x, qmN.y * qmCp + qmN.z * qmSp, -qmN.y * qmSp + qmN.z * qmCp);',
  'float qmCh = cos(iPosH.w), qmSh = sin(iPosH.w);',
  'qmP = vec3(qmP.x * qmCh + qmP.z * qmSh, qmP.y, -qmP.x * qmSh + qmP.z * qmCh) + iPosH.xyz;',
  'vec3 objectNormal = normalize(vec3(qmN.x * qmCh + qmN.z * qmSh, qmN.y, -qmN.x * qmSh + qmN.z * qmCh));',
  'vec3 qmTint = aRig.w < 0.5 ? vec3(1.0) : qmUnpack(aRig.w < 1.5 ? iTint.x : aRig.w < 2.5 ? iTint.y : aRig.w < 3.5 ? iTint.z : iTint.w);'
].join('\n');
Rig.makeMaterial = function (lod1) {
  var m = new THREE.MeshLambertMaterial({ vertexColors: true });
  if (lod1) m.defines = { QM_LOD1: '' };
  m.onBeforeCompile = function (sh) {
    sh.uniforms.uPose = Rig.uPose;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + VS_PARS)
      .replace('#include <beginnormal_vertex>', VS_MAIN)
      .replace('#include <begin_vertex>', 'vec3 transformed = qmP;\nvColor.xyz *= qmTint;');
    QM.injectFade(sh);
  };
  m.customProgramCacheKey = function () { return lod1 ? 'qmrig1' : 'qmrig0'; };
  return m;
};

/* ---------- 角色种类与实例缓冲 ---------- */
/* geos: [细, 粗]（Geo 对象，粗的可省）；max: 最多实例数 */
Rig.addKind = function (name, geos, maxN, scene) {
  var K = { name: name, lods: [], max: maxN }, i;
  for (i = 0; i < geos.length; i++) {
    if (!geos[i]) continue;
    var src = geos[i].toRig(), g = new THREE.InstancedBufferGeometry(); g.index = src.index; g.attributes = src.attributes;
    var arr = new Float32Array(maxN * 16), ib = new THREE.InstancedInterleavedBuffer(arr, 16, 1); ib.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iPosH', new THREE.InterleavedBufferAttribute(ib, 4, 0)); g.setAttribute('iAnim', new THREE.InterleavedBufferAttribute(ib, 4, 4));
    g.setAttribute('iTint', new THREE.InterleavedBufferAttribute(ib, 4, 8)); g.setAttribute('iVar', new THREE.InterleavedBufferAttribute(ib, 4, 12));
    g.instanceCount = 0;
    var mesh = new THREE.Mesh(g, i === 0 ? (Rig.mat0 || (Rig.mat0 = Rig.makeMaterial(false))) : (Rig.mat1 || (Rig.mat1 = Rig.makeMaterial(true))));
    mesh.frustumCulled = false; mesh.visible = false; mesh.matrixAutoUpdate = false; scene.add(mesh);
    K.lods.push({ arr: arr, ib: ib, geo: g, mesh: mesh, n: 0, tris: src.index.count / 3 });
  }
  Rig.kinds[name] = K; Rig.list.push(K); return K;
};
Rig.begin = function () { var i, j; for (i = 0; i < Rig.list.length; i++) for (j = 0; j < Rig.list[i].lods.length; j++) Rig.list[i].lods[j].n = 0; if (Rig.shadow) Rig.shadow.n = 0; };
/* 写入一个实例。K: 种类；lod: 0/1；其余见上 */
Rig.put = function (K, lod, x, y, z, hd, row, ph, sc, pitch, t0, t1, t2, t3, v0, v1, v2, v3) {
  var L = K.lods[lod < K.lods.length ? lod : K.lods.length - 1]; if (L.n >= K.max) return;
  var a = L.arr, k = L.n * 16; L.n++;
  a[k] = x; a[k + 1] = y; a[k + 2] = z; a[k + 3] = hd; a[k + 4] = row; a[k + 5] = ph - Math.floor(ph); a[k + 6] = sc; a[k + 7] = pitch;
  a[k + 8] = t0; a[k + 9] = t1; a[k + 10] = t2; a[k + 11] = t3; a[k + 12] = v0; a[k + 13] = v1; a[k + 14] = v2; a[k + 15] = v3;
};
Rig.end = function () {
  var i, j, tris = 0, inst = 0;
  for (i = 0; i < Rig.list.length; i++) for (j = 0; j < Rig.list[i].lods.length; j++) {
    var L = Rig.list[i].lods[j]; L.geo.instanceCount = L.n; L.mesh.visible = L.n > 0;
    if (L.n) { L.ib.updateRange.offset = 0; L.ib.updateRange.count = L.n * 16; L.ib.needsUpdate = true; tris += L.n * L.tris; inst += L.n; }
  }
  if (Rig.shadow) { var S = Rig.shadow; S.geo.instanceCount = S.n; S.mesh.visible = S.n > 0; if (S.n) { S.ib.updateRange.offset = 0; S.ib.updateRange.count = S.n * 4; S.ib.needsUpdate = true; } }
  Rig.stat = { tris: tris, inst: inst };
};

/* ---------- 脚下的影子：一个个软边的深色圆斑，相乘混合 ---------- */
Rig.initShadow = function (scene, maxN) {
  var g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
  var arr = new Float32Array(maxN * 4), ib = new THREE.InstancedBufferAttribute(arr, 4, false, 1); ib.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iS', ib); g.instanceCount = 0;
  var mat = new THREE.ShaderMaterial({
    uniforms: { uBand: QM.uBand, uEnd: QM.uEnd },
    vertexShader: 'attribute vec4 iS;\nvarying vec2 vP;\nvarying float vK;\n' + QM.FADE_PARS_V + 'void main(){ vP = position.xz; vec3 p = vec3(position.x * iS.w + iS.x, iS.y + 0.03, position.z * iS.w * 0.8 + iS.z); vK = 1.0 - qmFade(p); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'varying vec2 vP;\nvarying float vK;\nvoid main(){ float a = smoothstep(1.0, 0.25, length(vP)) * 0.46 * vK; gl_FragColor = vec4(mix(vec3(1.0), vec3(0.42, 0.34, 0.26), a), 1.0); }',
    blending: THREE.MultiplyBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
  });
  var mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 2; scene.add(mesh);
  Rig.shadow = { arr: arr, ib: ib, geo: g, mesh: mesh, n: 0, max: maxN };
};
Rig.putShadow = function (x, y, z, r) { var S = Rig.shadow; if (!S || S.n >= S.max) return; var k = S.n * 4; S.n++; S.arr[k] = x; S.arr[k + 1] = y; S.arr[k + 2] = z; S.arr[k + 3] = r; };
})();
