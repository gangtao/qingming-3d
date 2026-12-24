// 00-core.js — 随机数、色彩、程序贴图、几何合批、静态障碍空间索引与文字纹理图集
const TAU = Math.PI * 2;
let _seed = 20261223;
function rnd() {
  _seed |= 0; _seed = (_seed + 0x6D2B79F5) | 0;
  let t = Math.imul(_seed ^ (_seed >>> 15), 1 | _seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rr(a, b) { return a + (b - a) * rnd(); }
function ri(a, b) { return Math.floor(rr(a, b + 1)); }
function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function angWrap(a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; }
function angLerp(a, b, t) { return a + angWrap(b - a) * t; }

const PAL = {
  silk: 0xd3bf98, silkDark: 0xb59c72, ground: 0xb5a683, groundDark: 0x9d8e6c,
  road: 0xc8b794, roadEdge: 0xb09d78, stone: 0x998e79, stoneDark: 0x776e5e,
  timber: 0x523c2a, timberDark: 0x3b2b1e, wood: 0x77593c, woodLight: 0x95764f, plank: 0x866848,
  plaster: 0xcdbd99, plasterWarm: 0xc4b089, paper: 0xe2d5b6,
  tile: 0x59534a, tileDark: 0x454039, tileLight: 0x6d665b, ridge: 0x3c3731,
  thatch: 0xa0885a, thatchDark: 0x806a43,
  brick: 0x968b7b, brickDark: 0x7b7265,
  water: 0x73806f, waterLight: 0x9aa48e,
  bark: 0x4b3c2f, barkLight: 0x64513f, twig: 0x4b3d2f, leaf: 0x84945c, leafPale: 0x9aa96c, pine: 0x4f5d44,
  red: 0x8f3629, redDark: 0x6f2a20, ochre: 0xb0823d, indigo: 0x4e5b63, teal: 0x53685f, plum: 0x6d4b4a,
  cream: 0xe4d8bc, ink: 0x2c241d, skin: 0xc89c74, skinDark: 0xb38762, hair: 0x251f1a, hat: 0x2b2622, straw: 0xb79b64
};

// 共享运行状态
const S = {
  scene: null, renderer: null, camera: null, canvas: null, treeClearings: [],
  obstacles: [], obGrid: new Map(), OB_CELL: 12,
  peds: [], animals: [], vehicles: [], boats: [], mooredBoats: [],
  labels: [], tables: [], smokeSources: [], routes: [], vehicleRoutes: [], animalRoutes: [],
  simT: 0, timeUniform: { value: 0 }, steerCount: 0,
  stats: { people: 0, walkers: 0, seated: 0, attached: 0, crew: 0, trackers: 0, animals: 0, vehicles: 0, boats: 0, movingBoats: 0, moored: 0, buildings: 0, trees: 0, stalls: 0, umbrellas: 0 },
  TEX: {}, MAT: {}, signCells: {}, fontFamily: "'LXGW WenKai','Kaiti SC',serif"
};

// ---------- 程序贴图（无外部图片） ----------
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function noiseFill(g, w, h, base, amp, n) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const a = rnd() * amp;
    g.fillStyle = rnd() < 0.5 ? `rgba(50,32,15,${a})` : `rgba(255,245,220,${a})`;
    g.fillRect(rnd() * w, rnd() * h, rr(1, 5), rr(1, 5));
  }
}
function makeTextures() {
  // 绢本与泥土杂色
  {
    const c = makeCanvas(256, 256), g = c.getContext('2d');
    noiseFill(g, 256, 256, '#e5e0d3', 0.06, 9000);
    for (let i = 0; i < 60; i++) {
      const x = rnd() * 256, y = rnd() * 256, r = rr(10, 46);
      const gr = g.createRadialGradient(x, y, 1, x, y, r);
      gr.addColorStop(0, rnd() < 0.5 ? 'rgba(85,76,58,.06)' : 'rgba(255,252,240,.07)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; S.TEX.silk = t;
  }
  // 筒瓦板瓦贴图：竖向瓦垄明暗 + 横向瓦当叠压
  {
    const c = makeCanvas(256, 256), g = c.getContext('2d');
    g.fillStyle = '#bdb8af'; g.fillRect(0, 0, 256, 256);
    const cols = 16;
    for (let i = 0; i < cols; i++) {
      const x = i * 16;
      const gr = g.createLinearGradient(x, 0, x + 16, 0);
      gr.addColorStop(0, '#6f6a62'); gr.addColorStop(0.22, '#a9a399');
      gr.addColorStop(0.5, '#dcd6cb'); gr.addColorStop(0.78, '#a39d93'); gr.addColorStop(1, '#5f5a53');
      g.fillStyle = gr; g.fillRect(x, 0, 16, 256);
    }
    g.fillStyle = 'rgba(52,47,41,.42)';
    for (let y = 0; y < 256; y += 16) {
      g.fillRect(0, y, 256, 2);
      g.fillStyle = 'rgba(245,238,222,.22)'; g.fillRect(0, y + 2, 256, 1);
      g.fillStyle = 'rgba(52,47,41,.42)';
    }
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(30,25,20,${rnd() * 0.08})`; g.fillRect(rnd() * 256, rnd() * 256, 2, 2); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; S.TEX.roof = t;
  }
  // 茅草贴图
  {
    const c = makeCanvas(256, 256), g = c.getContext('2d');
    noiseFill(g, 256, 256, '#ded8ca', 0.06, 4000);
    for (let i = 0; i < 2600; i++) {
      const x = rnd() * 256, y = rnd() * 256, len = rr(12, 38);
      g.strokeStyle = rnd() < 0.5 ? `rgba(75,60,38,${rr(0.10, 0.28)})` : `rgba(250,244,224,${rr(0.12, 0.3)})`;
      g.lineWidth = rr(0.7, 1.6); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-3, 3), y + len); g.stroke();
    }
    for (let y = 0; y < 256; y += 32) { g.fillStyle = 'rgba(65,45,20,.25)'; g.fillRect(0, y, 256, 4); }
    const t = new THREE.CanvasTexture(tCanvasClamp(c)); t.wrapS = t.wrapT = THREE.RepeatWrapping; S.TEX.thatch = t;
  }
  // 城砖贴图
  {
    const c = makeCanvas(256, 256), g = c.getContext('2d');
    g.fillStyle = '#cbc6bc'; g.fillRect(0, 0, 256, 256);
    const bh = 16, bw = 42;
    for (let row = 0; row < 16; row++) {
      const off = (row % 2) * bw * 0.5;
      for (let col = -1; col < 7; col++) {
        const v = ri(-12, 12);
        g.fillStyle = `rgb(${224 + v},${220 + v},${212 + v})`;
        g.fillRect(col * bw + off + 1.5, row * bh + 1.5, bw - 3, bh - 3);
      }
    }
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(40,35,28,${rnd() * 0.09})`; g.fillRect(rnd() * 256, rnd() * 256, 2, 2); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; S.TEX.brick = t;
  }
  // 木纹贴图
  {
    const c = makeCanvas(128, 256), g = c.getContext('2d');
    noiseFill(g, 128, 256, '#c9b79c', 0.07, 2500);
    for (let i = 0; i < 90; i++) {
      const x = rnd() * 128;
      g.strokeStyle = `rgba(70,48,26,${rr(0.06, 0.2)})`; g.lineWidth = rr(0.6, 2);
      g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + rr(-6, 6), 80, x + rr(-6, 6), 170, x, 256); g.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; S.TEX.wood = t;
  }
  // 河面波纹贴图
  {
    const c = makeCanvas(256, 256), g = c.getContext('2d');
    g.fillStyle = '#eef2ea'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 560; i++) {
      const x = rnd() * 256, y = rnd() * 256, len = rr(8, 30);
      g.strokeStyle = rnd() < 0.68 ? `rgba(255,255,250,${rr(0.22, 0.5)})` : `rgba(72,88,72,${rr(0.07, 0.15)})`;
      g.lineWidth = rr(0.7, 1.5); g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + len * 0.5, y + rr(-2.5, 2.5), x + len, y + rr(-1.2, 1.2)); g.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1); S.TEX.water = t;
  }
}
function tCanvasClamp(c) { return c; }

// ---------- 店招文字图集（全部招牌共用一张 canvas 贴图，一次绘制调用） ----------
const SIGN_DEFS = [
  { id: 'sunyang', text: '孙羊正店', sub: '正店', bg: '#e8d9b8', fg: '#2c2118' },
  { id: 'zheng', text: '正店', bg: '#8f3629', fg: '#f4e8cc' },
  { id: 'shiqian', text: '十千脚店', sub: '脚店', bg: '#e6d6b4', fg: '#2d2118' },
  { id: 'jiao', text: '脚店', bg: '#ede0c2', fg: '#34251a' },
  { id: 'wang', text: '久住王员外家', bg: '#e6d8ba', fg: '#2d2118' },
  { id: 'zhao', text: '赵太丞家', bg: '#eadbc0', fg: '#2a2017' },
  { id: 'jiu', text: '酒', bg: '#d9c69c', fg: '#8a2d20' },
  { id: 'cha', text: '茶坊', bg: '#e3d4b4', fg: '#352619' },
  { id: 'xiang', text: '香药铺', bg: '#dfd0ae', fg: '#332419' },
  { id: 'chou', text: '绸缎庄', bg: '#d9c7a0', fg: '#302217' },
  { id: 'mo', text: '馍店', bg: '#e6d7b8', fg: '#332419' },
  { id: 'mi', text: '米行', bg: '#e0d1b1', fg: '#312318' },
  { id: 'cao', text: '草料', bg: '#d8c59b', fg: '#342519' },
  { id: 'tie', text: '铁器', bg: '#d5c39b', fg: '#2e2116' },
  { id: 'suan', text: '浆水', bg: '#e4d5b6', fg: '#3b2a1c' },
  { id: 'ke', text: '客店', bg: '#e6d8bb', fg: '#2e2116' },
  { id: 'hengZheng', text: '孙羊正店', h: true, bg: '#7f3024', fg: '#f5e7c8' },
  { id: 'hengShi', text: '十千脚店', h: true, bg: '#7f3024', fg: '#f5e7c8' },
  { id: 'hengJiu', text: '琼林御酒', h: true, bg: '#3e4f56', fg: '#efe2c4' }
];
function makeSignAtlas() {
  const W = 2048, H = 1024, c = makeCanvas(W, H), g = c.getContext('2d');
  g.fillStyle = '#e6d8ba'; g.fillRect(0, 0, W, H);
  S.signCanvas = c; S.signCtx = g; S.signDirty = true;
  const cols = 16, cw = 64, ch = 256;
  S.signCells = {};
  let hIdx = 0;
  SIGN_DEFS.forEach((d, i) => {
    let x, y, w, h;
    if (d.h) { x = (hIdx % 8) * 256; y = 300 + Math.floor(hIdx / 8) * 124; hIdx++; w = 256; h = 112; }
    else { x = (i % cols) * cw; y = Math.floor(i / cols) * ch; w = cw; h = ch; }
    d.rect = [x, y, w, h];
    S.signCells[d.id] = { u0: (x + 1) / W, v0: 1 - (y + h - 1) / H, u1: (x + w - 1) / W, v1: 1 - (y + 1) / H, w, h };
    drawSignCell(g, d);
  });
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  S.TEX.signs = t;
}
function drawSignCell(g, d) {
  const [x, y, w, h] = d.rect;
  g.fillStyle = d.bg; g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(60,38,18,.75)'; g.lineWidth = 3; g.strokeRect(x + 3, y + 3, w - 6, h - 6);
  g.strokeStyle = 'rgba(90,60,30,.35)'; g.lineWidth = 1; g.strokeRect(x + 7, y + 7, w - 14, h - 14);
  g.fillStyle = d.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (d.h) {
    g.font = `bold 52px ${S.fontFamily}`;
    g.fillText(d.text, x + w / 2, y + h / 2 + 2);
  } else {
    const chars = d.text.split('');
    const fs = chars.length >= 6 ? 30 : (chars.length === 5 ? 35 : (chars.length === 1 ? 48 : 42));
    g.font = `bold ${fs}px ${S.fontFamily}`;
    const step = (h - 34) / Math.max(chars.length, 1);
    chars.forEach((ch, k) => g.fillText(ch, x + w / 2, y + 22 + step * (k + 0.5)));
  }
}

// ---------- 几何工具与静态合批 ----------
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v3 = new THREE.Vector3(), _s3 = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
function matCompose(x, y, z, rx, ry, rz, sx, sy, sz) {
  _e.set(rx || 0, ry || 0, rz || 0, 'YXZ');
  _q.setFromEuler(_e);
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.clone(), new THREE.Vector3(sx, sy, sz));
}
function triplanarUV(g, scale) {
  const pos = g.attributes.position, nor = g.attributes.normal;
  let uv = g.attributes.uv;
  if (!uv) { uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2); g.setAttribute('uv', uv); }
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
    const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
    if (ny >= nx && ny >= nz) uv.setXY(i, px * scale, pz * scale);
    else if (nx >= nz) uv.setXY(i, pz * scale, py * scale);
    else uv.setXY(i, px * scale, py * scale);
  }
}

class Batcher {
  constructor() { this.buckets = new Map(); }
  add(geo, matrix, color, bucket = 'matte', uvScale = 0.25, keepUV = false) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (matrix) g.applyMatrix4(matrix);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!keepUV || !g.attributes.uv) triplanarUV(g, uvScale);
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    const c = new THREE.Color(color === undefined ? 0xffffff : color);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    // 只保留 position/normal/uv/color，便于合并
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    if (!this.buckets.has(bucket)) this.buckets.set(bucket, []);
    this.buckets.get(bucket).push(g);
    return g;
  }
  box(bucket, x, y, z, sx, sy, sz, color, ry = 0, rx = 0, rz = 0) {
    if (sy <= 0 || sx <= 0 || sz <= 0) return;
    this.add(UNIT.box, matCompose(x, y, z, rx, ry, rz, sx, sy, sz), color, bucket, 0.25);
  }
  cyl(bucket, x1, y1, z1, x2, y2, z2, r1, r2, color, seg = 6) {
    const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1, len = Math.hypot(dx, dy, dz);
    if (len < 0.001) return;
    _v3.set(dx / len, dy / len, dz / len);
    const q = new THREE.Quaternion().setFromUnitVectors(_up, _v3);
    const m = new THREE.Matrix4().compose(new THREE.Vector3((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2), q, new THREE.Vector3(1, 1, 1));
    const g = new THREE.CylinderGeometry(r2, r1, len, seg, 1, false);
    this.add(g, m, color, bucket, 0.4);
  }
  mergeBucket(list, keepUV) {
    let total = 0;
    for (const g of list) total += g.attributes.position.count;
    const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2), col = new Float32Array(total * 3);
    let o = 0;
    for (const g of list) {
      const n = g.attributes.position.count;
      pos.set(g.attributes.position.array, o * 3);
      nor.set(g.attributes.normal.array, o * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
      col.set(g.attributes.color.array, o * 3);
      o += n;
      g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.computeBoundingSphere();
    return out;
  }
  build(parent) {
    let drawCalls = 0, tris = 0;
    for (const [bucket, list] of this.buckets) {
      if (!list.length) continue;
      const mat = S.MAT[bucket] || S.MAT.matte;
      const geo = this.mergeBucket(list, bucket === 'sign');
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.name = 'static-' + bucket;
      parent.add(mesh);
      drawCalls++; tris += geo.attributes.position.count / 3;
    }
    this.buckets.clear();
    return { drawCalls, tris };
  }
}
const UNIT = { box: new THREE.BoxGeometry(1, 1, 1), sphere: new THREE.SphereGeometry(1, 8, 6) };

function initMaterials() {
  S.MAT.matte = new THREE.MeshLambertMaterial({ vertexColors: true });
  S.MAT.wood = new THREE.MeshLambertMaterial({ vertexColors: true, map: S.TEX.wood });
  S.MAT.roof = new THREE.MeshLambertMaterial({ vertexColors: true, map: S.TEX.roof, side: THREE.DoubleSide });
  S.MAT.thatch = new THREE.MeshLambertMaterial({ vertexColors: true, map: S.TEX.thatch, side: THREE.DoubleSide });
  S.MAT.umbrella = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  S.MAT.brick = new THREE.MeshLambertMaterial({ vertexColors: true, map: S.TEX.brick });
  S.MAT.sign = new THREE.MeshLambertMaterial({ vertexColors: true, map: S.TEX.signs, side: THREE.DoubleSide });
  // 风中柳枝与旗幌：用 aSway 顶点属性控制顶端固定、末端摆动
  const windMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  windMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = S.timeUniform;
    sh.vertexShader = 'attribute float aSway;\nuniform float uTime;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float wPhase = uTime * 1.6 + position.x * 0.17 + position.z * 0.13;
       transformed.x += sin(wPhase) * aSway * 0.85;
       transformed.z += cos(wPhase * 0.83 + 1.1) * aSway * 0.65;`
    );
  };
  S.MAT.wind = windMat;
  S.MAT.water = new THREE.MeshLambertMaterial({ map: S.TEX.water, color: PAL.water });
}

// 静态柳枝/旗条合并收集器（一次 draw call）
const WIND_GEO = { pos: [], col: [], sway: [], uv: [], idx: [] };
function pushWindStrip(x, y, z, dx, dy, dz, w, sway, color, segs = 5, horizontal = false) {
  const base = WIND_GEO.pos.length / 3;
  const c = new THREE.Color(color);
  const len = Math.hypot(dx, dy, dz) || 1;
  let sx = 1, sz = 0;
  if (horizontal) { sx = -dz / len; sz = dx / len; } else { const wa = rnd() * Math.PI; sx = Math.cos(wa); sz = Math.sin(wa); }
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, ww = w * (1 - t * 0.45);
    for (const s of [-1, 1]) {
      WIND_GEO.pos.push(x + dx * t + sx * ww * 0.5 * s, y + dy * t, z + dz * t + sz * ww * 0.5 * s);
      WIND_GEO.col.push(c.r, c.g, c.b); WIND_GEO.sway.push(sway * t * t); WIND_GEO.uv.push((s + 1) / 2, t);
    }
  }
  for (let i = 0; i < segs; i++) { const a = base + i * 2; WIND_GEO.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
}
function buildWindMesh(parent) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(WIND_GEO.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(WIND_GEO.col, 3));
  g.setAttribute('aSway', new THREE.Float32BufferAttribute(WIND_GEO.sway, 1));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(WIND_GEO.uv, 2));
  g.setIndex(WIND_GEO.idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, S.MAT.wind);
  m.frustumCulled = false; parent.add(m);
}

// ---------- 静态障碍（建筑、摊子、树干、栏杆）空间索引 ----------
function addObBox(x, z, hw, hd, yaw = 0, tag = 'b') {
  const ob = { type: 'box', x, z, hw, hd, yaw, cos: Math.cos(yaw), sin: Math.sin(yaw), tag };
  S.obstacles.push(ob);
  indexObstacle(ob);
  return ob;
}
function addObCircle(x, z, r, tag = 't') {
  const ob = { type: 'circle', x, z, r, tag };
  S.obstacles.push(ob);
  indexObstacle(ob);
  return ob;
}
function obAABB(ob) {
  if (ob.type === 'circle') return [ob.x - ob.r, ob.z - ob.r, ob.x + ob.r, ob.z + ob.r];
  const ex = Math.abs(ob.hw * ob.cos) + Math.abs(ob.hd * ob.sin), ez = Math.abs(ob.hw * ob.sin) + Math.abs(ob.hd * ob.cos);
  return [ob.x - ex, ob.z - ez, ob.x + ex, ob.z + ez];
}
function indexObstacle(ob) {
  const C = S.OB_CELL, [x0, z0, x1, z1] = obAABB(ob);
  for (let ix = Math.floor(x0 / C); ix <= Math.floor(x1 / C); ix++)
    for (let iz = Math.floor(z0 / C); iz <= Math.floor(z1 / C); iz++) {
      const k = ix + ',' + iz;
      let a = S.obGrid.get(k); if (!a) { a = []; S.obGrid.set(k, a); }
      a.push(ob);
    }
}
function queryObstacles(x, z, r, out) {
  out.length = 0;
  const C = S.OB_CELL, seen = new Set();
  for (let ix = Math.floor((x - r) / C); ix <= Math.floor((x + r) / C); ix++)
    for (let iz = Math.floor((z - r) / C); iz <= Math.floor((z + r) / C); iz++) {
      const a = S.obGrid.get(ix + ',' + iz);
      if (a) for (const ob of a) if (!seen.has(ob)) { seen.add(ob); out.push(ob); }
    }
  return out;
}
function toLocalBox(ob, x, z) {
  const dx = x - ob.x, dz = z - ob.z;
  return [dx * ob.cos - dz * ob.sin, dx * ob.sin + dz * ob.cos];
}
function toWorldBox(ob, lx, lz) {
  return [ob.x + lx * ob.cos + lz * ob.sin, ob.z - lx * ob.sin + lz * ob.cos];
}
function insideObstacle(x, z, pad = 0) {
  const list = queryObstacles(x, z, pad + 2, []);
  for (const ob of list) {
    if (ob.type === 'circle') { if (Math.hypot(x - ob.x, z - ob.z) < ob.r + pad) return ob; }
    else { const [lx, lz] = toLocalBox(ob, x, z); if (Math.abs(lx) < ob.hw + pad && Math.abs(lz) < ob.hd + pad) return ob; }
  }
  return null;
}
// 将半径为 r 的点推出所有静态障碍，返回 [x, z, hitCount]
function pushOutObstacles(x, z, r) {
  const list = queryObstacles(x, z, r + 3, []);
  let hits = 0;
  for (let iter = 0; iter < 2; iter++) {
    for (const ob of list) {
      if (ob.type === 'circle') {
        const dx = x - ob.x, dz = z - ob.z, d = Math.hypot(dx, dz), minD = ob.r + r;
        if (d < minD) {
          if (d < 1e-4) { x += minD; } else { x = ob.x + dx / d * minD; z = ob.z + dz / d * minD; }
          hits++;
        }
      } else {
        const [lx, lz] = toLocalBox(ob, x, z);
        const px = ob.hw + r - Math.abs(lx), pz = ob.hd + r - Math.abs(lz);
        if (px > 0 && pz > 0) {
          let nlx = lx, nlz = lz;
          if (px < pz) nlx = (lx >= 0 ? 1 : -1) * (ob.hw + r);
          else nlz = (lz >= 0 ? 1 : -1) * (ob.hd + r);
          const [nx, nz] = toWorldBox(ob, nlx, nlz); x = nx; z = nz; hits++;
        }
      }
    }
  }
  return [x, z, hits];
}
