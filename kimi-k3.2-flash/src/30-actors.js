// 30-actors.js — 人物（衣领腰带、宽袖、五官、鞋、幞头/发髻/斗笠、担子背篓）、牲口与车轿的实例化建模

// 局部复合几何拼装器：把多个基本体合成一个带烘焙顶点色的 BufferGeometry，配 InstancedMesh 使用
class GeoBuilder {
  constructor() { this.pos = []; this.col = []; }
  addGeo(geo, m, color) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (m) g.applyMatrix4(m);
    const p = g.attributes.position.array, c = new THREE.Color(color);
    for (let i = 0; i < p.length; i += 3) { this.pos.push(p[i], p[i + 1], p[i + 2]); this.col.push(c.r, c.g, c.b); }
    g.dispose();
  }
  box(x, y, z, sx, sy, sz, color, rx = 0, ry = 0, rz = 0) {
    this.addGeo(UNIT.box, matCompose(x, y, z, rx, ry, rz, sx, sy, sz), color);
  }
  cyl(x1, y1, z1, x2, y2, z2, r1, r2, color, seg = 6) {
    const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1, len = Math.hypot(dx, dy, dz);
    if (len < 1e-5) return;
    const q = new THREE.Quaternion().setFromUnitVectors(_up, new THREE.Vector3(dx / len, dy / len, dz / len));
    const m = new THREE.Matrix4().compose(new THREE.Vector3((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2), q, new THREE.Vector3(1, 1, 1));
    this.addGeo(new THREE.CylinderGeometry(r2, r1, len, seg), m, color);
  }
  sphere(x, y, z, rx, ry, rz, color) {
    this.addGeo(UNIT.sphere, matCompose(x, y, z, 0, 0, 0, rx, ry, rz), color);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return g;
  }
}

// 实例化池：tinted=true 时用 instanceColor 乘算几何顶点色；false 时直接吃几何顶点色
class Pool {
  constructor(scene, geo, cap, tinted = true, doubleSide = false) {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: doubleSide ? THREE.DoubleSide : THREE.FrontSide });
    const m = new THREE.InstancedMesh(geo, mat, cap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    if (tinted) {
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3);
      m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    }
    m.count = 0;
    scene.add(m);
    this.mesh = m; this.tinted = tinted; this.n = 0;
    this.col = new THREE.Color();
  }
  reset() { this.n = 0; }
  push(mat, colorHex) {
    if (this.n >= this.mesh.instanceMatrix.count) return;
    const k = this.n++;
    mat.toArray(this.mesh.instanceMatrix.array, k * 16);
    if (this.tinted) {
      this.col.set(colorHex === undefined ? 0xffffff : colorHex);
      const a = this.mesh.instanceColor.array;
      a[k * 3] = this.col.r; a[k * 3 + 1] = this.col.g; a[k * 3 + 2] = this.col.b;
    }
  }
  flush() {
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.tinted && this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

// 矩阵链小工具（避免每帧分配 Object3D）
const _mm = Array.from({ length: 24 }, () => new THREE.Matrix4());
function composeM(out, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e);
  _v3.set(x, y, z); _s3.set(sx, sy, sz);
  return out.compose(_v3, _q, _s3);
}
function childM(out, parent, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  composeM(_m4, x, y, z, rx, ry, rz, sx, sy, sz);
  return out.multiplyMatrices(parent, _m4);
}

const PPL_POOLS = {};
function makePersonPartGeos() {
  // 尺寸基准：总身高约 3.05。局部前向为 +Z，人物髋部原点高度 1.32。
  const g = {};
  // 上身（腰 0 -> 肩 1.12），带前襟压线与肩部微弧
  {
    const b = new GeoBuilder();
    b.cyl(0, 0, 0, 0, 1.05, 0, 0.33, 0.38, 0xffffff, 8);
    b.sphere(0, 1.0, 0, 0.38, 0.2, 0.24, 0xf4f4f4);
    b.box(0, 0.5, 0.315, 0.07, 0.85, 0.03, 0xd8d8d8); // 前襟缝
    g.torso = b.build();
  }
  // 固定色衣领腰带（米白交领、深色腰带带结）
  {
    const b = new GeoBuilder();
    b.box(-0.12, 0.88, 0.29, 0.11, 0.52, 0.08, PAL.cream, -0.08, 0, -0.38);
    b.box(0.12, 0.88, 0.295, 0.11, 0.52, 0.08, PAL.cream, -0.08, 0, 0.38);
    b.cyl(0, 0.04, 0, 0, 0.18, 0, 0.345, 0.34, 0x3b2f25, 8); // 腰带
    b.box(0.08, 0.1, 0.34, 0.16, 0.14, 0.08, 0x2e241c); // 腰带结
    b.box(-0.1, -0.18, 0.33, 0.09, 0.48, 0.05, 0x4b3c2f, 0, 0, 0.12); // 垂下的腰带尾
    g.trim = b.build();
  }
  // 下裳/袍摆（髋 0 向下到 -0.92，底摆略深）
  {
    const b = new GeoBuilder();
    b.cyl(0, -0.88, 0, 0, 0.08, 0, 0.40, 0.31, 0xf0f0f0, 8);
    b.cyl(0, -0.92, 0, 0, -0.80, 0, 0.415, 0.405, 0xcfcfcf, 8); // 衣缘边
    g.skirt = b.build();
  }
  // 大腿（髋向下 0.64）与小腿（膝向下 0.66，鞋底在 -0.70，鞋头朝 +Z）
  {
    const b = new GeoBuilder();
    b.cyl(0, -0.62, 0, 0, 0.04, 0, 0.145, 0.17, 0xffffff, 6);
    g.thigh = b.build();
  }
  {
    const b = new GeoBuilder();
    b.cyl(0, -0.62, 0, 0, 0, 0, 0.115, 0.135, 0xffffff, 6);
    b.box(0, -0.68, 0.07, 0.22, 0.13, 0.40, 0x26221e); // 布鞋鞋帮
    b.box(0, -0.745, 0.075, 0.23, 0.035, 0.42, 0x575047); // 鞋底
    g.shin = b.build();
  }
  // 宽袖（肩向下 0.72，袖口微敞、内色稍深）
  {
    const b = new GeoBuilder();
    b.cyl(0, -0.70, 0, 0, 0.05, 0, 0.20, 0.14, 0xf5f5f5, 7);
    b.cyl(0, -0.74, 0, 0, -0.64, 0, 0.215, 0.205, 0xb8b8b8, 7);
    g.arm = b.build();
  }
  {
    const b = new GeoBuilder();
    b.sphere(0, -0.82, 0.02, 0.085, 0.11, 0.08, 0xffffff);
    g.hand = b.build();
  }
  // 头（颈部原点，头心 +0.27）：皮肤为白由实例色染，发、眉、眼、鼻孔烘焙深色
  {
    const b = new GeoBuilder();
    b.cyl(0, -0.08, 0, 0, 0.12, 0, 0.10, 0.095, 0xf2e8dc, 7); // 颈
    b.sphere(0, 0.27, 0.01, 0.25, 0.29, 0.26, 0xffffff); // 脸
    b.sphere(0, 0.33, -0.04, 0.26, 0.27, 0.25, PAL.hair); // 后脑与头顶头发
    b.box(0, 0.46, 0.11, 0.34, 0.09, 0.20, PAL.hair); // 发际线
    b.sphere(0, 0.23, 0.265, 0.045, 0.055, 0.055, 0xf7ece0); // 鼻
    b.sphere(-0.25, 0.25, 0, 0.04, 0.075, 0.05, 0xf5eadc);
    b.sphere(0.25, 0.25, 0, 0.04, 0.075, 0.05, 0xf5eadc);
    // 眉与眼（近看可辨）
    b.box(-0.095, 0.33, 0.245, 0.085, 0.022, 0.03, 0x2b231c, 0, 0, 0.08);
    b.box(0.095, 0.33, 0.245, 0.085, 0.022, 0.03, 0x2b231c, 0, 0, -0.08);
    b.sphere(-0.092, 0.292, 0.246, 0.024, 0.024, 0.02, 0x1e1915);
    b.sphere(0.092, 0.292, 0.246, 0.024, 0.024, 0.02, 0x1e1915);
    b.box(0, 0.145, 0.238, 0.09, 0.022, 0.03, 0x8a5c4b); // 嘴
    g.head = b.build();
  }
  // 幞头：乌纱圆帽 + 两侧平展帽翅
  {
    const b = new GeoBuilder();
    b.sphere(0, 0.45, -0.02, 0.255, 0.20, 0.26, 0x27231f);
    b.box(0, 0.55, -0.04, 0.32, 0.14, 0.30, 0x2e2924);
    b.box(-0.42, 0.43, -0.10, 0.58, 0.055, 0.13, 0x26221e);
    b.box(0.42, 0.43, -0.10, 0.58, 0.055, 0.13, 0x26221e);
    g.hatF = b.build();
  }
  // 束发髻：发圈与顶髻
  {
    const b = new GeoBuilder();
    b.cyl(0, 0.44, -0.04, 0, 0.56, -0.04, 0.15, 0.13, PAL.hair, 7);
    b.sphere(0, 0.63, -0.05, 0.12, 0.14, 0.12, 0x211b17);
    b.box(0, 0.55, -0.05, 0.28, 0.05, 0.05, 0x6d5c44); // 簪带
    g.hatB = b.build();
  }
  // 斗笠：宽边圆锥竹笠
  {
    const b = new GeoBuilder();
    b.cyl(0, 0.46, 0.02, 0, 0.78, 0.02, 0.68, 0.04, 0xc4aa74, 12);
    b.cyl(0, 0.44, 0.02, 0, 0.47, 0.02, 0.70, 0.70, 0x8e7648, 12);
    g.hatD = b.build();
  }
  // 背篓（背上竹编篓 + 篓绳）
  {
    const b = new GeoBuilder();
    b.cyl(0, 0.1, -0.42, 0, 0.78, -0.46, 0.22, 0.32, 0xbfa16c, 8);
    for (let k = 0; k < 3; k++) b.cyl(0, 0.2 + k * 0.22, -0.43, 0, 0.24 + k * 0.22, -0.44, 0.235 + k * 0.03, 0.24 + k * 0.03, 0x846b43, 8);
    g.pack = b.build();
  }
  // 扁担挑担：肩挑杆（沿局部 X 两端伸出）+ 两条吊绳与两只箩筐
  {
    const b = new GeoBuilder();
    b.box(0, 1.1, 0.12, 3.5, 0.075, 0.09, 0x8c6c42);
    for (const s of [-1, 1]) {
      b.cyl(s * 1.62, 1.1, 0.12, s * 1.62, 0.28, 0.12, 0.022, 0.022, 0x5c4a32, 4);
      b.cyl(s * 1.62, 0.02, 0.12, s * 1.62, 0.30, 0.12, 0.34, 0.24, 0xa88e5d, 8);
      b.sphere(s * 1.62, 0.32, 0.12, 0.28, 0.12, 0.28, 0x8d8056);
    }
    g.pole = b.build();
  }
  return g;
}

function initActorPools(scene) {
  const g = makePersonPartGeos();
  const cap = 1500;
  for (const k of ['torso', 'skirt', 'head', 'pack']) PPL_POOLS[k] = new Pool(scene, g[k], cap, true);
  for (const k of ['thigh', 'shin', 'arm', 'hand']) PPL_POOLS[k] = new Pool(scene, g[k === 'thigh' ? 'thigh' : (k === 'shin' ? 'shin' : k)], cap * 2 + 200, true);
  // 注意 thigh/shin/arm/hand 左右共用同一模板池，每帧每人推两次即可（减少 draw call）
  PPL_POOLS.hatF = new Pool(scene, g.hatF, 900, false);
  PPL_POOLS.hatB = new Pool(scene, g.hatB, 900, false);
  PPL_POOLS.hatD = new Pool(scene, g.hatD, 900, false);
  PPL_POOLS.trim = new Pool(scene, g.trim, cap, false);
  PPL_POOLS.pole = new Pool(scene, g.pole, 600, false);
  PPL_POOLS.hatF.mesh.count = 0;

  initAnimalPools(scene);
  initVehiclePools(scene);
}

// 更新单个人物到实例池（p.x,p.z,p.y,p.yaw 已在外部模拟更新）
function renderPerson(p) {
  const s = p.scale || 1;
  const t = S.simT;
  let x = p.x, y = p.y, z = p.z, yaw = p.yaw;
  let bob = 0, leanF = 0, roll = 0;
  let thL = 0, thR = 0, shL = 0, shR = 0; // 髋、膝角（正=向后/前按局部 X 旋转约定）
  let aL = 0, aR = 0, aLz = 0.08, aRz = -0.08; // 肩绕 X 摆角、外展角
  let headYaw = 0, headPitch = 0, torsoRx = 0;
  const walking = p.mode === 'walk' || p.mode === 'tow' || p.mode === 'lead' || p.mode === 'carry' || p.mode === 'push';
  const ph = p.phase;

  if (p.mode === 'walk' || p.mode === 'lead') {
    const w = clamp(p.speed / 1.2, 0, 1.4);
    thL = Math.sin(ph) * 0.52 * w; thR = -thL;
    shL = Math.max(0, -Math.sin(ph - 0.6)) * 0.65 * w; shR = Math.max(0, Math.sin(ph - 0.6)) * 0.65 * w;
    aL = -thR * 0.75; aR = -thL * 0.75;
    bob = Math.abs(Math.sin(ph)) * 0.075 * w;
    leanF = 0.06 * w;
    headYaw = Math.sin(t * 0.8 + p.seedPhase) * 0.18;
  } else if (p.mode === 'carry') {
    const w = clamp(p.speed / 1.0, 0.2, 1.2);
    thL = Math.sin(ph) * 0.42 * w; thR = -thL;
    shL = Math.max(0, -Math.sin(ph - 0.6)) * 0.5 * w; shR = Math.max(0, Math.sin(ph - 0.6)) * 0.5 * w;
    // 一手扶扁担，一手摆动
    aR = -0.85 + Math.sin(ph * 2) * 0.06; aRz = -0.35;
    aL = -thR * 0.5;
    bob = Math.abs(Math.sin(ph)) * 0.06; leanF = 0.12;
  } else if (p.mode === 'push') {
    const w = clamp(p.speed / 0.8, 0.2, 1.2);
    thL = Math.sin(ph) * 0.45 * w; thR = -thL;
    shL = 0.25; shR = 0.25;
    aL = -0.95; aR = -0.95; aLz = 0.16; aRz = -0.16;
    leanF = 0.34; bob = Math.abs(Math.sin(ph)) * 0.05;
  } else if (p.mode === 'tow') {
    const w = clamp(p.speed / 1.1, 0.3, 1.5);
    thL = Math.sin(ph) * 0.58 * w; thR = -thL;
    shL = Math.max(0, -Math.sin(ph - 0.6)) * 0.6 * w; shR = Math.max(0, Math.sin(ph - 0.6)) * 0.6 * w;
    aL = -0.62; aR = -0.46; aLz = 0.22; aRz = -0.15; // 双手前握纤绳、躬身前倾
    leanF = 0.48; bob = Math.abs(Math.sin(ph)) * 0.08;
  } else if (p.mode === 'row') {
    // 摇橹：身体前后俯仰、双臂推拉，与橹的相位一致
    const c = Math.sin(ph);
    torsoRx = 0.28 + c * 0.26;
    aL = -0.95 + c * 0.42; aR = -0.95 + c * 0.42; aLz = 0.2; aRz = -0.2;
    thL = 0.18; thR = -0.15; shL = 0.2; shR = 0.12;
    leanF = 0.12;
  } else if (p.mode === 'pole') {
    // 撑篙：双手交替握篙向后推
    const c = Math.sin(ph);
    torsoRx = 0.2 + c * 0.24;
    aL = -1.35 + c * 0.45; aR = -0.7 + c * 0.55;
    thL = 0.22; thR = -0.22; shL = 0.15;
  } else if (p.mode === 'sit' || p.mode === 'drink' || p.mode === 'fan') {
    // 坐姿：大腿前平举、小腿垂直落地，髋部降到凳面
    thL = -1.48; thR = -1.45; shL = 1.45; shR = 1.42;
    y += 0.02; // 髋部世界高度由 motion 放置到凳面
    if (p.mode === 'drink') {
      const sip = 0.5 + 0.5 * Math.sin(t * 1.2 + p.seedPhase);
      aR = -0.7 - sip * 0.95; aRz = -0.25; aL = -0.5; headPitch = -0.12 * sip + 0.1;
      headYaw = Math.sin(t * 0.5 + p.seedPhase) * 0.3;
    } else if (p.mode === 'fan') {
      aR = -1.1 + Math.sin(t * 5.2 + p.seedPhase) * 0.22; aRz = -0.35;
      aL = -0.55; headYaw = Math.sin(t * 0.7 + p.seedPhase) * 0.4;
    } else {
      aL = -0.6; aR = -0.6; aLz = 0.25; aRz = -0.25;
      headYaw = Math.sin(t * 0.65 + p.seedPhase) * 0.38;
    }
    bob = 0;
  } else if (p.mode === 'ride') {
    thL = -0.85; thR = -0.85; shL = 1.15; shR = 1.15;
    aL = -0.65; aR = -0.65; aLz = 0.2; aRz = -0.2;
    bob = Math.sin(ph * 2) * 0.04;
  } else if (p.mode === 'work') {
    // 装卸粮袋 / 搬货弯腰起身
    const lift = 0.5 + 0.5 * Math.sin(t * 1.8 + p.seedPhase);
    torsoRx = 0.2 + lift * 0.65;
    aL = -0.9 + lift * 0.6; aR = -0.9 + lift * 0.6;
    thL = 0.15 * lift; shL = 0.25 * lift;
    headPitch = 0.2;
  } else { // stand：站立闲谈、桥上看热闹（指向河中船只、摇扇、转头）
    const k = Math.sin(t * 0.9 + p.seedPhase);
    aL = -0.25 + k * 0.15; aR = p.gestures ? -1.25 + Math.sin(t * 1.7 + p.seedPhase) * 0.25 : -0.3 - k * 0.15;
    headYaw = Math.sin(t * 0.55 + p.seedPhase) * 0.5;
    headPitch = p.lookDown ? 0.32 : Math.sin(t * 0.4 + p.seedPhase) * 0.08;
    thL = 0.03; thR = -0.03;
  }

  if (p.sedanPole) {
    // 抬轿外侧臂放松、内侧手前抬握住轿杆
    aL = -0.45; aR = -0.45;
    if (p.x < 0) { /* 位置在下方变换后已知，简化双臂对称微弯 */ }
    aLz = 0.10; aRz = -0.10;
    leanF = 0.12;
  }
  const hipY = p.mode === 'sit' || p.mode === 'drink' || p.mode === 'fan' ? 0.86 : 1.32 + bob;
  const root = _mm[0]; composeM(root, x, y, z, 0, yaw, 0, s, s, s);
  const body = _mm[1]; childM(body, root, 0, hipY, 0, torsoRx + leanF * 0.4, 0, roll);

  PPL_POOLS.torso.push(body, p.robe);
  PPL_POOLS.trim.push(body);
  // 下裳（坐姿将袍摆前覆缩短，劳动短打也可略短）
  const skirtLen = (p.mode === 'sit' || p.mode === 'drink' || p.mode === 'fan') ? 0.55 : (p.shortRobe ? 0.72 : 1.0);
  childM(_mm[2], body, 0, 0.06, 0, (p.mode === 'sit' || p.mode === 'drink' || p.mode === 'fan') ? -1.0 : 0, 0, 0, 1, skirtLen, 1);
  PPL_POOLS.skirt.push(_mm[2], p.robeDark || p.robe);

  // 左右腿
  for (const side of [-1, 1]) {
    const th = side < 0 ? thL : thR, sh = side < 0 ? shL : shR;
    childM(_mm[3], body, side * 0.17, 0.02, 0, th, 0, side * (p.mode === 'ride' ? 0.38 : 0));
    PPL_POOLS.thigh.push(_mm[3], p.pants);
    childM(_mm[4], _mm[3], 0, -0.62, 0, sh, 0, 0);
    PPL_POOLS.shin.push(_mm[4], p.pants);
  }
  // 左右臂与手
  for (const side of [-1, 1]) {
    const a = side < 0 ? aL : aR, az = side < 0 ? aLz : aRz;
    childM(_mm[3], body, side * 0.40, 0.98, 0, a, 0, az);
    PPL_POOLS.arm.push(_mm[3], p.robe);
    PPL_POOLS.hand.push(_mm[3], p.skin);
  }
  // 头与帽
  childM(_mm[3], body, 0, 1.06, 0, headPitch, headYaw, 0);
  PPL_POOLS.head.push(_mm[3], p.skin);
  if (p.hat === 'futou') PPL_POOLS.hatF.push(_mm[3]);
  else if (p.hat === 'bun') PPL_POOLS.hatB.push(_mm[3]);
  else if (p.hat === 'douli') PPL_POOLS.hatD.push(_mm[3]);
  if (p.hasPack) PPL_POOLS.pack.push(body, p.packColor || 0xc4aa76);
  if (p.hasPole || p.mode === 'carry') {
    // 扁担随步伐轻颤
    childM(_mm[3], body, 0, 0.02 + Math.sin(ph * 2) * 0.03, 0, 0, 0, Math.sin(ph) * 0.05);
    PPL_POOLS.pole.push(_mm[3]);
  }
}

// ---------- 牲口（驴、马、牛、骆驼、猪、狗） ----------
const AN_POOLS = {};
const SPECIES_LIST = ['donkey', 'horse', 'ox', 'camel', 'pig', 'dog'];
function initAnimalPools(scene) {
  // 身体模板（沿 Z 向前后，中心在体高 h 处）
  const bodyG = {}, headG = {};
  {
    // 驴身：瘦小、有短鬃脊线
    const b = new GeoBuilder();
    b.sphere(0, 0, 0, 0.40, 0.42, 0.98, 0xffffff);
    b.box(0, 0.38, -0.1, 0.09, 0.10, 1.45, 0x7b746b); // 背线
    bodyG.donkey = b.build();
    const h = new GeoBuilder();
    h.cyl(0, 0, 0, 0, 0.58, 0.42, 0.24, 0.19, 0xffffff, 7); // 颈
    h.sphere(0, 0.66, 0.58, 0.20, 0.22, 0.34, 0xffffff); // 长脸
    h.sphere(0, 0.58, 0.84, 0.16, 0.14, 0.14, 0xd8d4ce); // 吻部
    h.cyl(-0.12, 0.8, 0.44, -0.19, 1.24, 0.40, 0.075, 0.03, 0xffffff, 5); // 长耳
    h.cyl(0.12, 0.8, 0.44, 0.19, 1.24, 0.40, 0.075, 0.03, 0xffffff, 5);
    h.sphere(-0.15, 0.72, 0.72, 0.03, 0.03, 0.03, 0x1e1915); h.sphere(0.15, 0.72, 0.72, 0.03, 0.03, 0.03, 0x1e1915);
    h.cyl(0, 0.2, -0.1, 0, 0.62, 0.26, 0.05, 0.06, 0x5e564c, 5); // 鬃毛
    headG.donkey = h.build();
  }
  {
    // 马身与颈头
    const b = new GeoBuilder();
    b.sphere(0, 0, 0, 0.45, 0.48, 1.16, 0xffffff);
    b.sphere(0, 0.05, 0.65, 0.46, 0.48, 0.5, 0xf5f5f5);
    bodyG.horse = b.build();
    const h = new GeoBuilder();
    h.cyl(0, -0.05, -0.05, 0, 0.85, 0.52, 0.30, 0.20, 0xffffff, 7);
    h.box(0, 0.55, 0.16, 0.10, 0.85, 0.24, 0x4a3a2c, -0.55); // 鬃毛
    h.sphere(0, 0.95, 0.74, 0.21, 0.23, 0.38, 0xffffff);
    h.sphere(0, 0.84, 1.02, 0.16, 0.14, 0.14, 0xe8e2d8);
    h.cyl(-0.11, 1.08, 0.55, -0.14, 1.34, 0.50, 0.06, 0.02, 0xffffff, 5);
    h.cyl(0.11, 1.08, 0.55, 0.14, 1.34, 0.50, 0.06, 0.02, 0xffffff, 5);
    h.sphere(-0.16, 1.02, 0.82, 0.032, 0.032, 0.032, 0x1b1714); h.sphere(0.16, 1.02, 0.82, 0.032, 0.032, 0.032, 0x1b1714);
    headG.horse = h.build();
  }
  {
    // 牛身：宽厚、肩峰；牛头有弯角
    const b = new GeoBuilder();
    b.sphere(0, 0, 0, 0.60, 0.62, 1.25, 0xffffff);
    b.sphere(0, 0.42, 0.62, 0.42, 0.34, 0.5, 0xf2f2f2); // 肩峰
    bodyG.ox = b.build();
    const h = new GeoBuilder();
    h.cyl(0, -0.05, 0, 0, 0.30, 0.38, 0.34, 0.28, 0xffffff, 7);
    h.sphere(0, 0.30, 0.56, 0.30, 0.28, 0.34, 0xffffff);
    h.sphere(0, 0.20, 0.86, 0.25, 0.18, 0.16, 0xe8dcd0);
    for (const s of [-1, 1]) {
      h.cyl(s * 0.22, 0.5, 0.46, s * 0.62, 0.72, 0.42, 0.075, 0.04, 0xe5dcc8, 5);
      h.cyl(s * 0.62, 0.72, 0.42, s * 0.52, 0.96, 0.50, 0.04, 0.015, 0xf0e8d8, 5);
      h.box(s * 0.33, 0.34, 0.5, 0.2, 0.08, 0.22, 0xffffff, 0, 0, s * 0.3); // 耳
      h.sphere(s * 0.24, 0.36, 0.78, 0.035, 0.035, 0.03, 0x1b1714);
    }
    headG.ox = h.build();
  }
  {
    // 骆驼：两个驼峰
    const b = new GeoBuilder();
    b.sphere(0, 0, 0, 0.52, 0.55, 1.18, 0xffffff);
    b.cyl(0, 0.35, 0.48, 0, 1.05, 0.52, 0.36, 0.06, 0xffffff, 7); // 前峰
    b.cyl(0, 0.35, -0.45, 0, 1.02, -0.42, 0.36, 0.06, 0xffffff, 7); // 后峰
    bodyG.camel = b.build();
    const h = new GeoBuilder();
    h.cyl(0, -0.05, 0, 0, 0.85, 0.28, 0.20, 0.16, 0xffffff, 7);
    h.cyl(0, 0.85, 0.28, 0, 1.28, 0.62, 0.16, 0.14, 0xffffff, 7); // 曲颈
    h.sphere(0, 1.32, 0.80, 0.17, 0.17, 0.30, 0xffffff);
    h.sphere(0, 1.25, 1.06, 0.13, 0.12, 0.14, 0xe8d8bd);
    h.sphere(-0.13, 1.38, 0.90, 0.028, 0.028, 0.028, 0x1e1915); h.sphere(0.13, 1.38, 0.90, 0.028, 0.028, 0.028, 0x1e1915);
    headG.camel = h.build();
  }
  {
    const b = new GeoBuilder();
    b.sphere(0, 0, 0, 0.40, 0.40, 0.75, 0xffffff);
    bodyG.pig = b.build();
    const h = new GeoBuilder();
    h.sphere(0, -0.05, 0.16, 0.26, 0.25, 0.28, 0xffffff);
    h.cyl(0, -0.08, 0.3, 0, -0.1, 0.48, 0.14, 0.16, 0xf2dfd8, 7);
    h.box(-0.17, 0.15, 0.12, 0.1, 0.2, 0.16, 0xffffff, 0, 0, 0.3);
    h.box(0.17, 0.15, 0.12, 0.1, 0.2, 0.16, 0xffffff, 0, 0, -0.3);
    h.sphere(-0.13, 0.03, 0.34, 0.03, 0.03, 0.03, 0x1b1714); h.sphere(0.13, 0.03, 0.34, 0.03, 0.03, 0.03, 0x1b1714);
    headG.pig = h.build();
  }
  {
    const b = new GeoBuilder();
    b.sphere(0, 0, 0, 0.22, 0.25, 0.56, 0xffffff);
    bodyG.dog = b.build();
    const h = new GeoBuilder();
    h.cyl(0, 0, 0, 0, 0.3, 0.2, 0.15, 0.13, 0xffffff, 6);
    h.sphere(0, 0.34, 0.28, 0.15, 0.15, 0.18, 0xffffff);
    h.sphere(0, 0.30, 0.48, 0.09, 0.08, 0.12, 0xd8d0c4);
    h.box(-0.11, 0.48, 0.22, 0.08, 0.18, 0.1, 0x8b7a66, 0, 0, 0.25);
    h.box(0.11, 0.48, 0.22, 0.08, 0.18, 0.1, 0x8b7a66, 0, 0, -0.25);
    headG.dog = h.build();
  }
  for (const k of SPECIES_LIST) {
    AN_POOLS['body_' + k] = new Pool(scene, bodyG[k], 90, true);
    AN_POOLS['head_' + k] = new Pool(scene, headG[k], 90, true);
  }
  // 通用腿（蹄子在底端烘焙深色）与尾、驮包
  {
    const b = new GeoBuilder();
    b.cyl(0, -0.78, 0, 0, 0.05, 0, 0.10, 0.13, 0xffffff, 6);
    b.cyl(0, -0.9, 0, 0, -0.78, 0, 0.11, 0.105, 0x2d2620, 6);
    AN_POOLS.leg = new Pool(scene, b.build(), 680, true);
  }
  {
    const b = new GeoBuilder();
    b.cyl(0, -0.75, -0.08, 0, 0.05, 0, 0.035, 0.06, 0xffffff, 5);
    b.sphere(0, -0.78, -0.1, 0.065, 0.1, 0.065, 0x5b4b3c);
    AN_POOLS.tail = new Pool(scene, b.build(), 120, true);
  }
  {
    const b = new GeoBuilder();
    b.box(0, 0.25, 0, 1.15, 0.12, 1.3, 0x9b4d3b); // 鞍垫（垫在背上）
    b.sphere(-0.62, -0.05, 0, 0.24, 0.34, 0.5, 0xc4ac7c); // 左右驮包
    b.sphere(0.62, -0.05, 0, 0.24, 0.34, 0.5, 0xc4ac7c);
    b.box(0, 0.42, 0, 0.75, 0.28, 0.85, 0xb59b6b); // 顶包
    AN_POOLS.pack = new Pool(scene, b.build(), 120, true);
  }
}

const AN_SPECS = {
  donkey: { hipH: 1.25, legY: 1.0, legX: 0.26, frontZ: 0.62, backZ: -0.62, headPos: [0, 0.05, 0.86], scale: 1, legR: 1 },
  horse: { hipH: 1.62, legY: 1.45, legX: 0.30, frontZ: 0.78, backZ: -0.78, headPos: [0, 0.25, 1.05], scale: 1.08, legR: 1.05 },
  ox: { hipH: 1.55, legY: 1.25, legX: 0.42, frontZ: 0.80, backZ: -0.82, headPos: [0, 0.12, 1.15], scale: 1.12, legR: 1.35 },
  camel: { hipH: 2.25, legY: 1.95, legX: 0.32, frontZ: 0.82, backZ: -0.82, headPos: [0, 0.32, 1.05], scale: 1.15, legR: 1.0 },
  pig: { hipH: 0.62, legY: 0.48, legX: 0.24, frontZ: 0.38, backZ: -0.38, headPos: [0, 0.12, 0.68], scale: 0.85, legR: 1.0 },
  dog: { hipH: 0.66, legY: 0.50, legX: 0.15, frontZ: 0.34, backZ: -0.34, headPos: [0, 0.12, 0.48], scale: 0.85, legR: 0.65 }
};

function renderAnimal(a) {
  const sp = AN_SPECS[a.sp], s = a.scale || 1;
  const ph = a.phase, w = clamp(a.speed / 1.2, 0, 1.5);
  const bob = Math.abs(Math.sin(ph)) * 0.05 * w;
  const root = _mm[0];
  composeM(root, a.x, a.y, a.z, 0, a.yaw, 0, s * sp.scale, s * sp.scale, s * sp.scale);
  const body = _mm[1];
  childM(body, root, 0, sp.hipH + bob, 0, 0, 0, 0);
  AN_POOLS['body_' + a.sp].push(body, a.color);
  // 颈头（吃草或低头时前倾）
  const graze = a.graze || 0;
  childM(_mm[2], body, sp.headPos[0], sp.headPos[1], sp.headPos[2], graze * 0.8 + Math.sin(ph) * 0.05 * w, Math.sin(S.simT * 0.7 + a.seedPhase) * 0.16, 0);
  AN_POOLS['head_' + a.sp].push(_mm[2], a.color);
  if (a.packs) AN_POOLS.pack.push(body, a.packTint || 0xffffff);
  // 四条腿：前后交错步态
  const offs = a.sp === 'camel' ? [0, 0.5, 0.5, 0] : [0, 0.5, 0.75, 0.25]; // FL, FR, BL, BR
  const posXZ = [[-sp.legX, sp.frontZ], [sp.legX, sp.frontZ], [-sp.legX, sp.backZ], [sp.legX, sp.backZ]];
  for (let k = 0; k < 4; k++) {
    const swing = Math.sin(ph + offs[k] * TAU) * 0.48 * w;
    childM(_mm[3], body, posXZ[k][0], -0.12, posXZ[k][1], swing, 0, 0, sp.legR, sp.legY, sp.legR);
    AN_POOLS.leg.push(_mm[3], a.color);
  }
  // 尾巴（驴马甩尾、狗摇尾）
  childM(_mm[3], body, 0, 0.25, -(a.sp === 'horse' ? 1.1 : 0.95), 0.25 + Math.sin(S.simT * 3 + a.seedPhase) * 0.25, 0, Math.sin(S.simT * 4 + a.seedPhase) * 0.3, 1, a.sp === 'ox' ? 1.1 : 0.9, 1);
  AN_POOLS.tail.push(_mm[3], a.color);
}

// ---------- 车轿（车轮辐条、席篷牛车、独轮车、轿子） ----------
const V_POOLS = {};
function makeSpokedWheelGeo(r) {
  const b = new GeoBuilder();
  // 轮辋（圆环沿局部 Y 轴 -> 轮面在 XZ？统一让轮轴沿局部 X：先在 XY 平面做圆环再绕 Y 转 90°）
  const tor = new THREE.TorusGeometry(r, r * 0.075, 6, 24);
  const m = new THREE.Matrix4().makeRotationY(Math.PI / 2);
  b.addGeo(tor, m, 0x4b3624);
  const tor2 = new THREE.TorusGeometry(r * 1.04, r * 0.035, 4, 24);
  b.addGeo(tor2, m, 0x33261b); // 铁箍外缘
  // 12 根辐条与轮毂
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU, y = Math.cos(a) * (r * 0.94), z = Math.sin(a) * (r * 0.94);
    b.cyl(0, 0, 0, 0, y, z, r * 0.035, r * 0.028, 0x8b6a43, 4);
  }
  b.cyl(-r * 0.18, 0, 0, r * 0.18, 0, 0, r * 0.16, r * 0.16, 0x6e5235, 8);
  return b.build();
}
function initVehiclePools(scene) {
  V_POOLS.wheel = new Pool(scene, makeSpokedWheelGeo(1), 80, false);
  // 牛车席篷车身（车轴在局部 y=0，车身底板 y=0.45，席篷拱顶）
  {
    const b = new GeoBuilder();
    b.box(0, 0.48, 0, 2.5, 0.2, 3.6, 0x7b5d3d); // 底板
    for (const s of [-1, 1]) {
      b.box(s * 1.2, 0.9, 0, 0.12, 0.75, 3.5, 0x8c6c47); // 侧板
      b.box(s * 1.1, 0.35, 0, 0.16, 0.2, 3.9, 0x523b27); // 车架纵梁
      // 车辕（伸向前的两根长杆）
      b.cyl(s * 0.85, 0.42, 1.7, s * 0.62, 0.75, 4.4, 0.09, 0.07, 0x6f5336, 5);
      // 席篷弯弓肋与席面
      for (let k = 0; k < 7; k++) {
        const z = -1.55 + k * 0.52;
        b.cyl(s * 1.15, 1.2, z, s * 0.78, 2.3, z, 0.045, 0.045, 0x5d4831, 4);
      }
    }
    // 拱形席篷面（用分段窄板拼出圆拱）
    for (let k = 0; k < 10; k++) {
      const a = (k + 0.5) / 10 * Math.PI;
      const x = -Math.cos(a) * 1.16, y = 1.25 + Math.sin(a) * 1.18;
      b.box(x, y, 0, 0.44, 0.08, 3.65, k % 2 ? 0xb59c6e : 0xa89061, 0, 0, a - Math.PI / 2);
    }
    b.box(0, 0.85, -1.72, 2.35, 0.7, 0.1, 0x866845); // 车尾板
    V_POOLS.oxCart = new Pool(scene, b.build(), 30, false);
  }
  // 平顶敞车/货车
  {
    const b = new GeoBuilder();
    b.box(0, 0.48, 0, 2.4, 0.2, 3.5, 0x7b5d3d);
    for (const s of [-1, 1]) {
      b.box(s * 1.15, 0.95, 0, 0.1, 0.8, 3.4, 0x8c6c47);
      b.cyl(s * 0.8, 0.42, 1.65, s * 0.58, 0.72, 4.1, 0.085, 0.07, 0x6f5336, 5);
    }
    // 车上的货包与箱笼
    b.sphere(-0.5, 1.05, -0.6, 0.55, 0.48, 0.65, 0xb8a078);
    b.sphere(0.55, 1.05, -0.4, 0.5, 0.45, 0.6, 0xa89067);
    b.box(0, 1.0, 0.75, 1.5, 0.85, 0.95, 0x8c6d48);
    V_POOLS.cart = new Pool(scene, b.build(), 30, false);
  }
  // 独轮车车架（一个大轮在中间，后有两根推手柄）
  {
    const b = new GeoBuilder();
    b.box(-0.62, 0.75, -0.2, 0.14, 0.14, 3.2, 0x7a5c3b, 0.06);
    b.box(0.62, 0.75, -0.2, 0.14, 0.14, 3.2, 0x7a5c3b, 0.06);
    b.box(-0.78, 0.86, -1.6, 0.12, 0.12, 1.4, 0x8c6c47, -0.18);
    b.box(0.78, 0.86, -1.6, 0.12, 0.12, 1.4, 0x8c6c47, -0.18);
    b.box(0, 0.82, 0.1, 1.45, 0.12, 1.7, 0x9b7a50);
    b.box(0, 1.08, 0.95, 1.4, 0.45, 0.1, 0x8c6c47);
    b.sphere(-0.38, 1.2, 0.05, 0.32, 0.32, 0.45, 0xbca578);
    b.sphere(0.38, 1.2, 0.05, 0.32, 0.32, 0.45, 0xb09a6f);
    V_POOLS.barrow = new Pool(scene, b.build(), 20, false);
  }
  // 轿子：格子窗、轿顶起翘、两根轿杆（沿 Z 贯穿）
  {
    const b = new GeoBuilder();
    b.box(0, 0.35, 0, 1.85, 0.16, 2.1, 0x5b412b); // 轿底
    b.box(0, 1.45, 0, 1.7, 2.1, 1.85, 0xd8caa8); // 轿身围布
    // 格子窗棂（前后与两侧窗）
    for (const s of [-1, 1]) {
      b.box(s * 0.86, 1.7, 0, 0.06, 1.15, 1.25, 0x362a20); // 深色窗框底
      b.box(s * 0.90, 1.7, 0, 0.03, 0.95, 1.05, 0xe6dac0); // 窗纸
      for (let k = -2; k <= 2; k++) b.box(s * 0.93, 1.7, k * 0.22, 0.03, 0.96, 0.04, 0x3d2e22);
      for (let k = -1; k <= 1; k++) b.box(s * 0.93, 1.7 + k * 0.3, 0, 0.03, 0.04, 1.06, 0x3d2e22);
      // 轿门帘与侧柱
      b.box(s * 0.86, 1.5, 0, 0.08, 2.3, 0.12, 0x4c3726);
    }
    b.box(0, 1.65, 0.94, 1.15, 1.2, 0.05, 0x3a2d22); // 前窗框
    b.box(0, 1.65, 0.97, 0.95, 1.0, 0.03, 0xe2d5b8);
    for (let k = -2; k <= 2; k++) b.box(k * 0.2, 1.65, 0.99, 0.04, 1.0, 0.03, 0x3d2e22);
    // 轿杆（前后伸出供轿夫抬扛）
    b.box(-0.72, 0.48, 0, 0.13, 0.13, 6.6, 0x7c5e3b);
    b.box(0.72, 0.48, 0, 0.13, 0.13, 6.6, 0x7c5e3b);
    // 轿顶（四角起翘的小歇山顶）
    b.box(0, 2.62, 0, 2.3, 0.22, 2.55, 0x3f3932);
    b.box(0, 2.82, 0, 1.85, 0.25, 2.05, 0x4c453c);
    b.box(0, 3.02, 0, 1.25, 0.22, 1.3, 0x595045);
    b.cyl(0, 3.05, -0.75, 0, 3.05, 0.75, 0.12, 0.12, 0x332d27, 6);
    V_POOLS.sedan = new Pool(scene, b.build(), 30, false);
  }
}

function renderVehicle(v) {
  const root = _mm[0];
  composeM(root, v.x, v.y, v.z, 0, v.yaw, 0, v.scale || 1, v.scale || 1, v.scale || 1);
  const pool = v.kind === 'oxcart' ? V_POOLS.oxCart : (v.kind === 'barrow' ? V_POOLS.barrow : (v.kind === 'sedan' ? V_POOLS.sedan : V_POOLS.cart));
  pool.push(root);
  // 车轮（轮轴沿局部 X，转动绕局部 X）
  for (const w of v.wheels) {
    childM(_mm[1], root, w[0], w[1], w[2], v.wheelAngle, 0, 0, w[3], w[3], w[3]);
    V_POOLS.wheel.push(_mm[1]);
  }
}
