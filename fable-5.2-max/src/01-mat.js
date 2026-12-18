/* 01-mat.js — 基础零件：调色板、程序贴图（一个贴图数组）、静态网格与线条材质
 * 贴图只带明暗细节（128 为中性灰，着色器里乘 2），色相全由顶点色给，保证全卷是绢本的暖褐调。 */
(function () {
'use strict';
var QM = window.QM, floor = Math.floor, abs = Math.abs, sin = Math.sin, PI = Math.PI;

/* 调色板：取自原画的绢色、瓦色、草顶、木色，整体略提亮以便三维里看清层次 */
QM.PAL = {
  silk: 0xb2966b, fog: 0xb2966b,
  ground: 0xa98d63, road: 0xb9a078, roadDark: 0xa98c63, grass: 0x9c9562, mud: 0x8f7853, field: 0xa39763,
  water: 0xb39a71, waterDeep: 0xa1885f,
  tile: 0x72665a, tileLight: 0x7f776b, ridge: 0x4d463e,
  thatch: 0x93794f, thatchDark: 0x6f5a3c,
  wood: 0x7d5f42, woodDark: 0x5a4331, woodLight: 0x9c7d57, woodRed: 0x7c4c38, woodPale: 0xb39a70,
  plaster: 0xd9caa6, earthWall: 0xb89c72, brick: 0x8d8371, stone: 0x9e937e, rammed: 0xa88d63,
  mat: 0x9d855b, matDark: 0x7e6a49, cloth: 0xd0c29f, paper: 0xddd1b0, dark: 0x3d3229,
  ink: 0x3a3028, willow: 0x6b6f47, willowPale: 0x88875a, twig: 0x4b3d2d, trunk: 0x5e4c39, trunkDark: 0x4a3c2e,
  blueCloth: 0x5f7580, redCloth: 0x9a4a3a, greenCloth: 0x6f7a55, white: 0xe6dcc2
};
QM.T = { PLAIN: 0, TILE: 1, THATCH: 2, WOOD: 3, BRICK: 4, PLASTER: 5, MAT: 6, EARTH: 7, BARK: 8, LATTICE: 9, BARS: 10, CLOTH: 11, STONE: 12 };
var NL = 13, S = 256;

/* 周期值噪声（保证贴图四方连续） */
function pn(x, y, px, py) {
  var xi = floor(x), yi = floor(y), fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  var x0 = ((xi % px) + px) % px, x1 = (x0 + 1) % px, y0 = ((yi % py) + py) % py, y1 = (y0 + 1) % py, h = QM.hash2;
  var a = h(x0, y0), b = h(x1, y0), c = h(x0, y1), d = h(x1, y1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
QM.pnoise = pn;
function sm(a, b, x) { return QM.smooth(a, b, x); }
var LAYERS = [
  function plain(x, y) { return 128 + 10 * (pn(x / 32, y / 32, 8, 8) - 0.5) + (((x ^ y) & 1) ? 1.5 : -1.5) + 4 * (QM.hash2(x, y) - 0.5); },
  function tile(x, y) { // u：4 垄/周期；v：4 行/周期
    var xr = (x % 64) / 64, d = abs(xr - 0.5), yc = y % 64, g;
    if (d < 0.23) { var h = Math.cos(d / 0.23 * PI / 2); g = 98 + 60 * h; if (((y + 32) % 64) < 3) g -= 18; g += 8 * (QM.hash2(floor(x / 64), floor((y + 32) / 64) + 50) - 0.5); }
    else { var t = (d - 0.23) / 0.27; g = 92 + 30 * t; if (yc < 4) g -= 24; else if (yc < 12) g += 9 * (1 - (yc - 4) / 8); g += 10 * (QM.hash2(floor(x / 64) + 9, floor(y / 64)) - 0.5); }
    return g + 9 * (pn(x / 8, y / 8, 32, 32) - 0.5);
  },
  function thatch(x, y) {
    var yc = (y % 128) / 128;
    return 128 + 50 * (pn(x / 2, y / 32, 128, 8) - 0.5) + 30 * (pn(x / 4, y / 64, 64, 4) - 0.5) + 12 * (pn(x, y / 8, 256, 32) - 0.5) - 30 * sm(0.84, 1.0, yc) + 10 * sm(0.0, 0.12, yc) * (1 - sm(0.12, 0.3, yc));
  },
  function wood(x, y) {
    var pl = floor(y / 64), yc = y % 64, g = 128 + 18 * (QM.hash2(pl, 7) - 0.5);
    g += 26 * (pn(x / 64 + pl * 1.7, y / 2, 4, 128) - 0.5) + 10 * (pn(x / 16, y, 16, 256) - 0.5);
    if (yc < 3) g = 76 + 6 * QM.hash2(x, y); else if (yc < 5) g += 9;
    return g;
  },
  function brick(x, y) {
    var row = floor(y / 32), off = (row % 2) * 32, bx = (x + off) % 64, by = y % 32, bi = floor((x + off) / 64) % 4;
    if (bx < 3 || by < 3) return 90 + 8 * QM.hash2(x, y);
    return 127 + 24 * (QM.hash2(bi + row * 4, row + 3) - 0.5) + 8 * (pn(x / 4, y / 4, 64, 64) - 0.5) + (by < 6 ? 6 : 0);
  },
  function plaster(x, y) {
    var st = Math.max(0, pn(x / 8, y / 128, 32, 2) - 0.62);
    return 128 + 18 * (pn(x / 64, y / 64, 4, 4) - 0.5) + 12 * (pn(x / 16, y / 16, 16, 16) - 0.5) + 6 * (pn(x / 2, y / 2, 128, 128) - 0.5) - 60 * st;
  },
  function mat(x, y) { // 斜纹编席
    var cx = floor(x / 8), cy = floor(y / 8), fx = (x % 8) / 8, fy = (y % 8) / 8, top = ((cx + cy) & 3) < 2;
    if (top) return 132 + 18 * sin(PI * fy) + 12 * (QM.hash2(cy, 11) - 0.5) - (fx < 0.12 ? 10 : 0);
    return 112 + 18 * sin(PI * fx) + 12 * (QM.hash2(cx, 23) - 0.5) - (fy < 0.12 ? 10 : 0);
  },
  function earth(x, y) {
    var yl = y % 32, g = 128 + 16 * (pn(x / 32, y / 8, 8, 32) - 0.5) + 9 * (pn(x / 4, y / 4, 64, 64) - 0.5);
    if (yl < 2) g -= 20; if (QM.hash2(floor(x / 4), floor(y / 4)) > 0.972) g += 16;
    return g;
  },
  function bark(x, y) {
    var f = pn(x / 6.4, y / 64, 40, 4), r = Math.pow(abs(f - 0.5) * 2, 0.7);
    return 88 + 76 * r + 16 * (pn(x / 2, y / 16, 128, 16) - 0.5);
  },
  function lattice(x, y) { var lx = x % 64, ly = y % 64; if (lx < 9 || ly < 9) return 66 + (lx < 2 || ly < 2 ? 14 : 0); return 170 + 8 * (pn(x / 16, y / 16, 16, 16) - 0.5); },
  function bars(x, y) { var bx = x % 32; if ((y % 128) < 9) return 138; if (bx < 14) return 152 - 34 * abs(bx - 7) / 7; return 58; },
  function cloth(x, y) { return 128 + (((x ^ y) & 1) ? 3 : -3) + 12 * (pn(x / 64, y / 32, 4, 8) - 0.5) + 6 * (pn(x / 8, y / 8, 32, 32) - 0.5); },
  function stone(x, y) {
    var row = floor(y / 64), off = floor(QM.hash2(row, 5) * 128), bx = (x + off) % 128, by = y % 64, bi = floor((x + off) / 128) % 2;
    if (bx < 3 || by < 3) return 86;
    return 124 + 20 * (QM.hash2(bi + row * 2, 31) - 0.5) + 14 * (pn(x / 16, y / 16, 16, 16) - 0.5) + 5 * (QM.hash2(x, y) - 0.5);
  }
];
/* 生成贴图数组（WebGL2）；WebGL1 下返回 null，退回纯顶点色 */
QM.buildTextures = function (renderer) {
  if (!renderer.capabilities.isWebGL2) { QM.texArr = null; return null; }
  var NSP = QM.signPages = 12, data = new Uint8Array(S * S * 4 * (NL + NSP)), l, x, y, k = 0, g; QM.signBase = NL; QM.texData = data; data.fill(128, S * S * 4 * NL);
  for (l = 0; l < NL; l++) { var fn = LAYERS[l]; for (y = 0; y < S; y++) for (x = 0; x < S; x++) { g = fn(x, y); g = g < 0 ? 0 : g > 255 ? 255 : g; data[k] = g; data[k + 1] = g; data[k + 2] = g; data[k + 3] = 255; k += 4; } }
  var t = new THREE.DataTexture2DArray(data, S, S, NL + NSP);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true;
  QM.texArr = t; return t;
};
/* 调试用：把某层画到 canvas 上 */
QM.layerCanvas = function (l) { var c = document.createElement('canvas'); c.width = c.height = S; var ctx = c.getContext('2d'), im = ctx.createImageData(S, S), x, y, k = 0, g; for (y = 0; y < S; y++) for (x = 0; x < S; x++) { g = LAYERS[l](x, y); im.data[k] = im.data[k + 1] = im.data[k + 2] = g; im.data[k + 3] = 255; k += 4; } ctx.putImageData(im, 0, 0); return c; };

QM.uTime = { value: 0 };
/* 画幅外淡出：离开原画那条横带（前后、两端）之后，一切渐隐成空白的绢色，像画心之外的留白。
 * uBand = (南侧开始, 南侧结束, 北侧开始, 北侧结束)，单位是世界 Z；uEnd = (两端开始, 两端结束) 是 |X|。 */
QM.uBand = { value: null }; QM.uEnd = { value: null }; QM.uSilk = { value: null };
QM.FADE_PARS_V = 'uniform vec4 uBand;\nuniform vec2 uEnd;\nvarying float vFade;\nfloat qmFade(vec3 p){ float f = smoothstep(uBand.x, uBand.y, p.z) + 1.0 - smoothstep(uBand.w, uBand.z, p.z) + smoothstep(uEnd.x, uEnd.y, abs(p.x)); return clamp(f, 0.0, 1.0); }\n';
QM.FADE_PARS_F = 'uniform vec3 uSilk;\nvarying float vFade;\n';
QM.FADE_F = 'gl_FragColor.rgb = mix(gl_FragColor.rgb, uSilk, vFade);\n';
QM.injectFade = function (sh) {
  if (!QM.uBand.value) { QM.uBand.value = new THREE.Vector4(24.5, 43, -26, -54); QM.uEnd.value = new THREE.Vector2(233, 256); QM.uSilk.value = new THREE.Color(QM.PAL.silk); }
  sh.uniforms.uBand = QM.uBand; sh.uniforms.uEnd = QM.uEnd; sh.uniforms.uSilk = QM.uSilk;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + QM.FADE_PARS_V).replace('#include <project_vertex>', '#include <project_vertex>\nvFade = qmFade(transformed);');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + QM.FADE_PARS_F).replace('#include <fog_fragment>', '#include <fog_fragment>\n' + QM.FADE_F);
};
var WIND_V = [
  'float qmW = aWind.x;',
  'if (qmW > 0.002) {',
  '  float ph = aWind.y + uTime * 1.6 + position.x * 0.29 + position.z * 0.21;',
  '  float gust = 0.62 + 0.38 * sin(uTime * 0.37 + position.x * 0.031);',
  '  float am = qmW * 0.62 * gust;',
  '  transformed.x += (sin(ph) + 0.35 * sin(ph * 2.7 + 1.1)) * am;',
  '  transformed.z += cos(ph * 0.83 + 1.3) * am * 0.6;',
  '  transformed.y += sin(ph * 1.31 + 0.4) * am * 0.12;',
  '}',
  'int qmB = int(aWind.z + 0.5);',
  'if (qmB > 0) {',
  '  vec4 bt = uBoat[qmB - 1]; float bp = float(qmB) * 1.7, ch = cos(bt.z), sh = sin(bt.z);',
  '  float roll = bt.w * 0.020 * sin(uTime * 0.83 + bp), pit = bt.w * 0.006 * sin(uTime * 0.61 + bp * 1.37), hv = bt.w * 0.035 * sin(uTime * 0.71 + bp * 0.7);',
  '  vec3 r = vec3(transformed.x - bt.x, transformed.y - uWaterY, transformed.z - bt.y);',
  '  vec3 l = vec3(r.x * ch - r.z * sh, r.y, r.x * sh + r.z * ch);',
  '  l = vec3(l.x - roll * l.y, l.y + roll * l.x + pit * l.z + hv, l.z - pit * l.y);',
  '  transformed = vec3(bt.x + l.x * ch + l.z * sh, uWaterY + l.y, bt.y - l.x * sh + l.z * ch);',
  '}'
].join('\n');
/* 船：静态网格里带船号的顶点在着色器里随波摇晃；人物用 QM.rock() 算同一套位移跟着船动 */
QM.uBoat = { value: [] }; QM.uWaterY = { value: -0.7 };
(function () { for (var i = 0; i < 48; i++) QM.uBoat.value.push(new THREE.Vector4(0, 0, 0, 0)); })();
QM.boats = [];
QM.addBoat = function (x, z, heading, amp) { var id = QM.boats.length + 1; if (id > 48) return 0; QM.boats.push({ x: x, z: z, h: heading, amp: amp, ph: id * 1.7 }); QM.uBoat.value[id - 1].set(x, z, heading, amp); return id; };
QM.rock = function (id, t, p) {
  var b = QM.boats[id - 1]; if (!b) return p;
  var ch = Math.cos(b.h), sh = Math.sin(b.h), roll = b.amp * 0.020 * Math.sin(t * 0.83 + b.ph), pit = b.amp * 0.006 * Math.sin(t * 0.61 + b.ph * 1.37), hv = b.amp * 0.035 * Math.sin(t * 0.71 + b.ph * 0.7);
  var rx = p[0] - b.x, ry = p[1] - QM.uWaterY.value, rz = p[2] - b.z, lx = rx * ch - rz * sh, lz = rx * sh + rz * ch, ly = ry;
  var nx = lx - roll * ly, ny = ly + roll * lx + pit * lz + hv, nz = lz - pit * ly;
  p[0] = b.x + nx * ch + nz * sh; p[1] = QM.uWaterY.value + ny; p[2] = b.z - nx * sh + nz * ch; return p;
};
/* 静态网格材质：Lambert（逐顶点光照）+ 顶点色 × 贴图数组细节 + 风摆 */
QM.makeStaticMaterial = function () {
  var m = new THREE.MeshLambertMaterial({ vertexColors: true });
  var useArr = !!QM.texArr;
  m.onBeforeCompile = function (sh) {
    sh.uniforms.uTime = QM.uTime; sh.uniforms.uBoat = QM.uBoat; sh.uniforms.uWaterY = QM.uWaterY; if (useArr) sh.uniforms.uArr = { value: QM.texArr };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aTex;\nuniform float uTime;\nuniform vec4 uBoat[48];\nuniform float uWaterY;\nvarying vec3 vTex;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTex = vec3(uv, aTex.x);\nvec3 aWind = vec3(aTex.y / 255.0, aTex.z * 0.02464, aTex.w);\n' + WIND_V);
    if (useArr) sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform mediump sampler2DArray uArr;\nvarying vec3 vTex;')
      .replace('#include <map_fragment>', 'vec4 qmTx = texture(uArr, vec3(vTex.xy, floor(vTex.z + 0.5)));\ndiffuseColor.rgb *= qmTx.rgb * 2.0;');
    QM.injectFade(sh);
  };
  return m;
};
/* 线条材质（柳条、枯枝梢、缆索）：顶点色 + 风摆 */
QM.uThin = { value: 0 };
QM.makeLineMaterial = function () {
  var m = new THREE.LineBasicMaterial({ vertexColors: true });
  m.onBeforeCompile = function (sh) {
    sh.uniforms.uTime = QM.uTime; sh.uniforms.uBoat = QM.uBoat; sh.uniforms.uWaterY = QM.uWaterY;
    sh.uniforms.uThin = QM.uThin;
    /* 线条不随距离变细：拉远以后成片的细枝会糊成一团深色，所以远看时按枝条抽稀，并让颜色向绢色淡去 */
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aWind;\nuniform float uTime;\nuniform vec4 uBoat[48];\nuniform float uWaterY;\nuniform float uThin;\nvarying float vLf;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + WIND_V)
      .replace('#include <project_vertex>', '#include <project_vertex>\n  vLf = smoothstep(45.0, 300.0, -mvPosition.z);\n  if (fract(aWind.y * 7.31 + 0.137) > 1.0 - uThin) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vLf;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.67, 0.565, 0.40), vLf * 0.5);');
    QM.injectFade(sh);
  };
  return m;
};

/* ---------- 静态场景的分块 ----------
 * 布景代码用 QM.S(x) 取到 x 所在块的 Geo；全部布完后 QM.finishStatic(scene) 生成网格。 */
var CH = { x0: -262, w: 32.75, n: 16, geos: [], meshes: [] };
QM.chunks = CH;
QM.S = function (x) { var i = floor((x - CH.x0) / CH.w); i = i < 0 ? 0 : i >= CH.n ? CH.n - 1 : i; return CH.geos[i] || (CH.geos[i] = new QM.Geo(16384)); };
QM.finishStatic = function (scene, hfn) {
  var mat = QM.matStatic = QM.makeStaticMaterial(), lmat = QM.matLine = QM.makeLineMaterial(), i, tv = 0, tt = 0, tl = 0;
  for (i = 0; i < CH.n; i++) {
    var g = CH.geos[i]; if (!g) continue;
    if (hfn) groundAO(g, hfn);
    var st = g.stats(); tv += st.v; tt += st.t; tl += st.l;
    var o = g.toStatic(), rec = { main: null, detail: null, lines: null, cx: CH.x0 + (i + 0.5) * CH.w };
    if (o.main) { rec.main = new THREE.Mesh(o.main, mat); scene.add(rec.main); }
    if (o.detail) { rec.detail = new THREE.Mesh(o.detail, mat); scene.add(rec.detail); }
    if (o.lines) { rec.lines = new THREE.LineSegments(o.lines, lmat); scene.add(rec.lines); }
    CH.meshes.push(rec); CH.geos[i] = null;
  }
  QM.staticStats = { verts: tv, tris: tt, lines: tl };
};
/* 贴地处略压暗，代替投影让墙脚、树根“落地” */
function groundAO(g, hfn) {
  var i, P = g.P, C = g.C, n = g.n;
  for (i = 0; i < n; i++) {
    var k = i * 3, h = P[k + 1] - hfn(P[k], P[k + 2]);
    if (h < 1.3 && h > -0.4) { var f = 0.74 + 0.26 * QM.smooth(0, 1.3, h); C[k] *= f; C[k + 1] *= f; C[k + 2] *= f; }
  }
}
/* 细节网格只在镜头靠近时画 */
QM.updateChunks = function (camX, camDist) {
  var i, ms = CH.meshes, lim = camDist < 150 ? 95 : 0;
  for (i = 0; i < ms.length; i++) { var r = ms[i]; if (r.detail) r.detail.visible = lim > 0 && abs(r.cx - camX) < lim + CH.w; }
};
})();
