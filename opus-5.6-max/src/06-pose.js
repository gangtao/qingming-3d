/* ============================================================
 * 06-pose  骨架求解与动作。每个动作函数往 P 里填参数，solve 统一算 13~16 根骨头。
 *   角度约定：fwd 向前为正，out 向外为正，elbow/knee 弯曲为正（弧度）。
 * ============================================================ */
const PM = new Float64Array(16 * 12),
  _R = new Float64Array(9),
  _IK = new Float64Array(8);
const P = {
  py: 0,
  px: 0,
  pz: 0,
  rp: 0,
  rr: 0,
  ry: 0,
  sx: 0,
  sy: 0,
  sz: 0,
  hx: 0,
  hy: 0,
  hz: 0,
  lf: 0,
  lo: 0,
  lt: 0,
  le: 0,
  rf: 0,
  ro: 0,
  rt: 0,
  re: 0,
  lIK: 0,
  lx: 0,
  ly: 0,
  lz: 0,
  rIK: 0,
  rx: 0,
  rY: 0,
  rz: 0,
  lh: 0,
  lk: 0,
  rh: 0,
  rk: 0,
  ls: 0,
  rs: 0,
  ground: 1,
  lhx: 0.55,
  lhy: -0.75,
  lhz: -0.45,
  rhx: 0.55,
  rhy: -0.75,
  rhz: -0.45
};
const P0 = Object.assign({}, P),
  PK = Object.keys(P);
function resetP() {
  for (let i = 0; i < PK.length; i++) P[PK[i]] = P0[PK[i]];
}
function eul(ex, ey, ez) {
  const a = Math.cos(ex),
    b = Math.sin(ex),
    c = Math.cos(ey),
    d = Math.sin(ey),
    e = Math.cos(ez),
    f = Math.sin(ez),
    r = _R;
  /* Ry*Rx*Rz */ r[0] = c * e + d * b * f;
  r[1] = -c * f + d * b * e;
  r[2] = d * a;
  r[3] = a * f;
  r[4] = a * e;
  r[5] = -b;
  r[6] = -d * e + c * b * f;
  r[7] = d * f + c * b * e;
  r[8] = c * a;
}
/* M_i = M_par · T(p) · R · T(-p)，R 取自 _R */
function pivot(i, par, px, py, pz) {
  const r = _R,
    tx = px - (r[0] * px + r[1] * py + r[2] * pz),
    ty = py - (r[3] * px + r[4] * py + r[5] * pz),
    tz = pz - (r[6] * px + r[7] * py + r[8] * pz),
    m = PM,
    a = par * 12,
    o = i * 12;
  for (let k = 0; k < 12; k += 4) {
    const x = m[a + k],
      y = m[a + k + 1],
      z = m[a + k + 2];
    m[o + k] = x * r[0] + y * r[3] + z * r[6];
    m[o + k + 1] = x * r[1] + y * r[4] + z * r[7];
    m[o + k + 2] = x * r[2] + y * r[5] + z * r[8];
    m[o + k + 3] = x * tx + y * ty + z * tz + m[a + k + 3];
  }
}
function setBasis(i, X0, X1, X2, Y0, Y1, Y2, tx, ty, tz, px, py, pz) {
  // 以列向量 X,Y,Z=X×Y 建旋转，把静止点 p 移到 t
  const Z0 = X1 * Y2 - X2 * Y1,
    Z1 = X2 * Y0 - X0 * Y2,
    Z2 = X0 * Y1 - X1 * Y0,
    m = PM,
    o = i * 12;
  m[o] = X0;
  m[o + 1] = Y0;
  m[o + 2] = Z0;
  m[o + 3] = tx - (X0 * px + Y0 * py + Z0 * pz);
  m[o + 4] = X1;
  m[o + 5] = Y1;
  m[o + 6] = Z1;
  m[o + 7] = ty - (X1 * px + Y1 * py + Z1 * pz);
  m[o + 8] = X2;
  m[o + 9] = Y2;
  m[o + 10] = Z2;
  m[o + 11] = tz - (X2 * px + Y2 * py + Z2 * pz);
}
const ap = (i, x, y, z, k) => {
  const m = PM,
    o = i * 12 + k * 4;
  return m[o] * x + m[o + 1] * y + m[o + 2] * z + m[o + 3];
};
function armIK(U, F, s, tx, ty, tz, hx, hy, hz) {
  const m = PM,
    c = B_CH * 12,
    sx = ap(B_CH, s * JT.shX, JT.shY, 0, 0),
    sy = ap(B_CH, s * JT.shX, JT.shY, 0, 1),
    sz = ap(B_CH, s * JT.shX, JT.shY, 0, 2),
    off = 0.028 * s;
  tx -= m[c] * off;
  ty -= m[c + 4] * off;
  tz -= m[c + 8] * off;
  let dx = tx - sx,
    dy = ty - sy,
    dz = tz - sz,
    L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5;
  dx /= L;
  dy /= L;
  dz /= L;
  const a = JT.UA,
    b = JT.FA;
  L = clamp(L, 0.06, a + b - 0.006);
  const ca = clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1),
    sa = Math.sqrt(1 - ca * ca);
  // 肘的去向（胸部坐标的提示向量）
  const hX = m[c] * hx * s + m[c + 1] * hy + m[c + 2] * hz,
    hY = m[c + 4] * hx * s + m[c + 5] * hy + m[c + 6] * hz,
    hZ = m[c + 8] * hx * s + m[c + 9] * hy + m[c + 10] * hz;
  const d = hX * dx + hY * dy + hZ * dz;
  let px = hX - d * dx,
    py = hY - d * dy,
    pz = hZ - d * dz;
  const pl = Math.sqrt(px * px + py * py + pz * pz) || 1e-5;
  px /= pl;
  py /= pl;
  pz /= pl;
  const ex = dx * ca + px * sa,
    ey = dy * ca + py * sa,
    ez = dz * ca + pz * sa,
    Ex = sx + ex * a,
    Ey = sy + ey * a,
    Ez = sz + ez * a,
    hxx = sx + dx * L,
    hyy = sy + dy * L,
    hzz = sz + dz * L;
  let fx = hxx - Ex,
    fy = hyy - Ey,
    fz = hzz - Ez;
  const fl = Math.sqrt(fx * fx + fy * fy + fz * fz) || 1;
  fx /= fl;
  fy /= fl;
  fz /= fl;
  let X = -(ey * fz - ez * fy),
    Y = -(ez * fx - ex * fz),
    Z = -(ex * fy - ey * fx),
    l = Math.sqrt(X * X + Y * Y + Z * Z);
  if (l < 0.02) {
    X = m[c];
    Y = m[c + 4];
    Z = m[c + 8];
    const q = X * ex + Y * ey + Z * ez;
    X -= q * ex;
    Y -= q * ey;
    Z -= q * ez;
    l = Math.sqrt(X * X + Y * Y + Z * Z) || 1;
  }
  X /= l;
  Y /= l;
  Z /= l;
  setBasis(U, X, Y, Z, -ex, -ey, -ez, sx, sy, sz, s * JT.shX, JT.shY, 0);
  setBasis(F, X, Y, Z, -fx, -fy, -fz, Ex, Ey, Ez, s * JT.shX, JT.elY, 0);
}
function solveP() {
  const m = PM;
  eul(P.rp, P.ry, P.rr);
  const r = _R;
  for (let k = 0; k < 3; k++) {
    m[k * 4] = r[k * 3];
    m[k * 4 + 1] = r[k * 3 + 1];
    m[k * 4 + 2] = r[k * 3 + 2];
  }
  m[3] = P.px;
  m[7] = P.py;
  m[11] = P.pz;
  if (P.rp || P.rr) {
    const hy = 0.9;
    m[3] += -(r[1] * hy);
    m[7] += hy - r[4] * hy;
    m[11] += -(r[7] * hy);
  }
  eul(P.sx, P.sy, P.sz);
  pivot(B_CH, B_HIP, 0, JT.spine, -0.01);
  eul(P.hx, P.hy, P.hz);
  pivot(B_HD, B_CH, 0, JT.neck, -0.012);
  const hip = (T, S, s, f, o, k) => {
    eul(-f, 0, o * s);
    pivot(T, B_HIP, s * JT.hipX, JT.hipY, 0);
    eul(k, 0, 0);
    pivot(S, T, s * JT.hipX, JT.knY, 0.008);
  };
  hip(B_LT, B_LS, 1, P.lh, P.ls, P.lk);
  hip(B_RT, B_RS, -1, P.rh, P.rs, P.rk);
  eul(-(P.lh + P.rh) / 2, 0, 0);
  pivot(B_MT, B_HIP, 0, JT.hipY, 0);
  eul((P.lk + P.rk) / 2, 0, 0);
  pivot(B_MS, B_MT, 0, JT.knY, 0.008);
  if (P.ground) {
    const f = (b, s) => Math.min(ap(b, s * 0.09, 0, -0.05, 1), ap(b, s * 0.09, 0, 0.13, 1));
    const d = Math.min(f(B_LS, 1), f(B_RS, -1));
    for (let i = 0; i <= B_MS; i++) m[i * 12 + 7] -= d;
    P._dy = -d;
  } else P._dy = 0;
  if (P.lIK) armIK(B_LU, B_LF, 1, P.lx, P.ly + P._dy * 0, P.lz, P.lhx, P.lhy, P.lhz);
  else {
    eul(-P.lf, P.lt, P.lo);
    pivot(B_LU, B_CH, JT.shX, JT.shY, 0);
    eul(-P.le, 0, 0);
    pivot(B_LF, B_LU, JT.shX, JT.elY, 0);
  }
  if (P.rIK) armIK(B_RU, B_RF, -1, P.rx, P.rY, P.rz, P.rhx, P.rhy, P.rhz);
  else {
    eul(-P.rf, -P.rt, -P.ro);
    pivot(B_RU, B_CH, -JT.shX, JT.shY, 0);
    eul(-P.re, 0, 0);
    pivot(B_RF, B_RU, -JT.shX, JT.elY, 0);
  }
}
/* 骨矩阵 × 根矩阵 → 贴图 */
function emitBones(root, base, nb) {
  const m = PM,
    a = Bones.a;
  let o = base * 4;
  const r0 = root[0],
    r1 = root[1],
    r2 = root[2],
    r3 = root[3],
    r4 = root[4],
    r5 = root[5],
    r6 = root[6],
    r7 = root[7],
    r8 = root[8],
    r9 = root[9],
    ra = root[10],
    rb = root[11];
  for (let i = 0; i < nb; i++) {
    const k = i * 12;
    for (let c = 0; c < 4; c++) {
      const x = m[k + c],
        y = m[k + 4 + c],
        z = m[k + 8 + c];
      a[o + c] = r0 * x + r1 * y + r2 * z;
      a[o + 4 + c] = r4 * x + r5 * y + r6 * z;
      a[o + 8 + c] = r8 * x + r9 * y + ra * z;
    }
    a[o + 3] += r3;
    a[o + 7] += r7;
    a[o + 11] += rb;
    o += 12;
  }
}
/* 自由道具骨：让静止时沿 +Y 的杆，从 a 指向 b（根空间） */
function shaft(i, ax, ay, az, bx, by, bz) {
  let Y0 = bx - ax,
    Y1 = by - ay,
    Y2 = bz - az;
  const l = Math.sqrt(Y0 * Y0 + Y1 * Y1 + Y2 * Y2) || 1;
  Y0 /= l;
  Y1 /= l;
  Y2 /= l;
  let X0 = Y1,
    X1 = -Y0,
    X2 = 0;
  let q = Math.sqrt(X0 * X0 + X1 * X1);
  if (q < 0.05) {
    X0 = 1;
    X1 = 0;
    q = 1;
  }
  X0 /= q;
  X1 /= q;
  setBasis(i, X0, X1, X2, Y0, Y1, Y2, ax, ay, az, 0, 0, 0);
}
const lH = (x, y, z) => {
    P.lIK = 1;
    P.lx = x;
    P.ly = y;
    P.lz = z;
  },
  rH = (x, y, z) => {
    P.rIK = 1;
    P.rx = x;
    P.rY = y;
    P.rz = z;
  };

/* 担子撂在地上时：绳头离地多高（各种货的底在绳头下多少）、离人多远 */
const LOADH = { poleBasket: 0.86, poleBucket: 0.95, poleBox: 0.92, poleWood: 0.71, poleBundle: 0.895, poleRack: 0.97 };
const YOKE = 0.66;

/* 步幅：速度越慢步子越小；返回一步（半个周期）的长度 */
const gaitA = v => 0.43 * Math.min(1.12, 0.34 + (0.62 * v) / 1.1);
const strideOf = v => 1.62 * Math.sin(gaitA(v));
function gait(p, k = 1) {
  const v = p.sp,
    w = clamp(v / 0.28, 0, 1),
    A = gaitA(v) * w * k,
    s = Math.sin(p.ph),
    c = Math.cos(p.ph),
    K = (1.02 * A) / 0.43;
  P.lh = A * s + 0.03;
  P.rh = -A * s + 0.03;
  P.lk = 0.07 + K * Math.pow(Math.max(0, c), 1.25);
  P.rk = 0.07 + K * Math.pow(Math.max(0, -c), 1.25);
  P.sy = -0.13 * s * w * k;
  P.sz = 0.025 * c * w;
  P.sx = 0.045 + 0.03 * w;
  P.hy = -P.sy * 0.8;
  P.hx = -0.03;
  return [s * w, c * w, w, A];
}
const wob = (p, f, k = 1) => Math.sin(p.t * f + p.sd * 17 * k),
  nod = (p, f, e = 6) => Math.pow(Math.max(0, Math.sin(p.t * f + p.sd * 23)), e);
/* 站着的重心轻移、张望 */
function idle(p, k = 1) {
  const a = wob(p, 0.55) * 0.03 * k;
  P.sz = a;
  P.px = a * 0.35;
  P.lh = 0.03;
  P.rh = 0.03;
  P.lk = 0.05 + Math.max(0, a) * 1.6;
  P.rk = 0.05 + Math.max(0, -a) * 1.6;
  P.sx = 0.03 + 0.012 * wob(p, 1.6);
  P.hy = 0.42 * k * Math.sin(p.t * 0.37 + p.sd * 9) * nod(p, 0.29, 1);
  P.hx = 0.02 + 0.05 * wob(p, 0.8, 2);
}
const sway = (p, ex = 0) => {
  P.lf = 0.06 + ex;
  P.rf = 0.06 + ex;
  P.lo = 0.1;
  P.ro = 0.1;
  P.le = 0.26;
  P.re = 0.26;
};
/* 近旁有人迎面，侧身让路：p.dodge 由避让模块给出（正负为侧身方向） */
function dodge(p) {
  if (p.dodge) {
    const d = p.dodge;
    P.sy += d * 0.55;
    P.ry += d * 0.28;
    P.hy -= d * 0.5;
  }
}
/* 脸上一点（站姿坐标 y、z）眼下到了哪里：弯腰、低头都算进去，返回 [高, 前] */
const _fc = [0, 0];
function onFace(y, z) {
  const a = P.hx,
    b = P.sx,
    u = y - JT.neck,
    v = z + 0.012,
    Y = JT.neck + u * Math.cos(a) - v * Math.sin(a) - JT.spine,
    Z = v * Math.cos(a) + u * Math.sin(a) - 0.002;
  _fc[0] = JT.spine + Y * Math.cos(b) - Z * Math.sin(b) + P.py;
  _fc[1] = -0.01 + Z * Math.cos(b) + Y * Math.sin(b);
  return _fc;
}
/* 一条腿按脚踝的落点反算：y 高、z 前（根坐标），out 为大腿外撇；s=1 左 -1 右 */
function footAt(s, y, z, out = 0.1) {
  const a = JT.TH,
    b = JT.SH,
    dy = JT.hipY + P.py - y,
    d = clamp(Math.hypot(dy, z), 0.05, a + b - 0.004),
    f = Math.atan2(z, dy) + Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)),
    k = PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  if (s > 0) {
    P.lh = f;
    P.lk = k;
    P.ls = out;
  } else {
    P.rh = f;
    P.rk = k;
    P.rs = out;
  }
}
/* 坐：seat 为坐面高，脚掌落在地上 */
function sitOn(p, seat = 0.44, open = 0.16) {
  P.ground = 0;
  P.py = seat + 0.085 - JT.hipY + 0.01 * wob(p, 1.3) * 0.2;
  const z = 0.4 + 0.5 * Math.max(0, 0.42 - seat),
    y = 0.085;
  footAt(1, y, z + 0.09 * p.sd + 0.008 * wob(p, 0.3), open);
  footAt(-1, y, z + 0.07 - 0.12 * p.sd, open);
  P.sx = 0.06 + 0.02 * wob(p, 1.1);
  P.hy = 0.35 * Math.sin(p.t * 0.41 + p.sd * 11) * nod(p, 0.33, 1);
  P.hx = 0.06;
}

const ACT = {
  /* ===== 行走 ===== */
  walk(p) {
    const g = gait(p);
    P.lf = -0.5 * g[0] + 0.04;
    P.rf = 0.5 * g[0] + 0.04;
    P.le = 0.28 + 0.16 * Math.max(0, -g[0]);
    P.re = 0.28 + 0.16 * Math.max(0, g[0]);
    P.lo = 0.09;
    P.ro = 0.09;
    if (g[2] < 0.9) {
      P.sz += 0.02 * wob(p, 0.6) * (1 - g[2]);
      P.hy += 0.3 * wob(p, 0.5) * (1 - g[2]);
    }
    dodge(p);
  },
  sleeves(p) {
    const g = gait(p, 0.85);
    lH(0.045, 1.07, 0.19 + 0.008 * g[1]);
    rH(-0.045, 1.05, 0.2 + 0.008 * g[1]);
    dodge(p);
  },
  behind(p) {
    // 背着手踱步：两手在腰后相搭，肘朝外
    gait(p, 0.88);
    P.sx -= 0.03;
    const u = P.sy * 0.16;
    lH(0.03 - u, 0.985, -0.185);
    rH(-0.035 - u, 0.95, -0.2);
    P.lhx = P.rhx = 1;
    P.lhy = P.rhy = -0.25;
    P.lhz = P.rhz = -0.35;
    dodge(p);
  },
  fan(p) {
    const g = gait(p, 0.9);
    P.lf = -0.4 * g[0] + 0.05;
    P.le = 0.3;
    P.lo = 0.08;
    rH(-0.1, 1.2, 0.27 + 0.02 * wob(p, 4.2));
    P.rt = 0.2 * wob(p, 4.2);
    dodge(p);
  },
  cane(p) {
    const g = gait(p, 0.85);
    P.lf = -0.4 * g[0] + 0.05;
    P.le = 0.3;
    P.lo = 0.08;
    const z = 0.3 + 0.16 * g[0];
    rH(-0.24, 0.98, z * 0.8);
    shaft(B_P0, -0.27, 0.02, z * 1.15, -0.24, 1.02, z * 0.78);
    P.prop1 = 1;
    dodge(p);
  },
  carry(p) {
    gait(p, 0.9);
    lH(0.13, 1.02, 0.27);
    rH(-0.13, 1.02, 0.27);
    P.sx -= 0.05;
    dodge(p);
  }, // 双手捧物
  tray(p) {
    gait(p, 0.85);
    lH(0.13, 1.7, 0.06);
    rH(-0.13, 1.7, 0.06);
    P.lhx = P.rhx = 1;
    P.lhy = P.rhy = -0.2;
    P.lhz = P.rhz = 0.3;
    P.hy *= 0.2;
    dodge(p);
  }, // 顶盘
  pole(p) {
    // 挑担：扁担压在肩头，随步子起伏，筐前后摆；一手往上搭着扁担
    const g = gait(p, 0.95);
    P.sx += 0.06;
    const b = 0.018 * Math.abs(g[1]) * g[2];
    P.rhy = -1;
    P.lf = -0.55 * g[0] + 0.06;
    P.le = 0.35;
    P.lo = 0.16;
    solveP();
    P._done = 1;
    const sx = ap(B_CH, -0.14, 1.34, 0, 0),
      sy = ap(B_CH, -0.14, 1.34, 0, 1),
      sz = ap(B_CH, -0.14, 1.34, 0, 2),
      pt = 0.03 * g[1] + (p.slp || 0),
      yaw = 0.05 * g[0];
    eul(pt, yaw, 0);
    const m = PM,
      r = _R,
      o = B_P0 * 12;
    for (let k = 0; k < 3; k++) {
      m[o + k * 4] = r[k * 3];
      m[o + k * 4 + 1] = r[k * 3 + 1];
      m[o + k * 4 + 2] = r[k * 3 + 2];
    }
    m[o + 3] = sx;
    m[o + 7] = sy + b * 0.35;
    m[o + 11] = sz;
    armIK(B_RU, B_RF, -1, ap(B_P0, -0.012, 0, 0.27, 0), ap(B_P0, 0, 0, 0.27, 1), ap(B_P0, 0, 0, 0.27, 2), P.rhx, P.rhy, P.rhz);
    for (const e of [1, -1]) {
      const i = e > 0 ? B_P1 : B_P2,
        x = ap(B_P0, 0, 0, e * 0.78, 0),
        y = ap(B_P0, 0, 0, e * 0.78, 1) - 0.03 - b * 0.5,
        z = ap(B_P0, 0, 0, e * 0.78, 2);
      eul(0.11 * Math.sin(p.ph + e * 0.8 - 0.7) * g[2] + 0.012 * wob(p, 1.4), 0, 0.05 * Math.sin(p.ph * 0.5 + e) * g[2]);
      const q = i * 12;
      for (let k = 0; k < 3; k++) {
        m[q + k * 4] = r[k * 3];
        m[q + k * 4 + 1] = r[k * 3 + 1];
        m[q + k * 4 + 2] = r[k * 3 + 2];
      }
      m[q + 3] = x;
      m[q + 7] = y;
      m[q + 11] = z;
    }
  },
  poleRest(p) {
    // 篙子立在手里
    idle(p);
    P.lf = 0.1;
    P.le = 0.3;
    P.lo = 0.1;
    rH(-0.25, 1.12, 0.18);
    shaft(B_P0, -0.29, 0.0, 0.2, -0.25, 1.6, 0.17);
  },
  yokeRest(p) {
    // 歇担：两头的货撂在身前身后的地上，扁担立在手里
    idle(p);
    P.lf = 0.1;
    P.le = 0.3;
    P.lo = 0.1;
    rH(-0.25, 1.12, 0.18);
    setBasis(B_P0, 1, 0, 0, 0, 0.03, -1, -0.27, 0.8, 0.2, 0, 0, 0);
    const h = LOADH[p.props[0]] || 0.9;
    for (const e of [1, -1]) setBasis(e > 0 ? B_P1 : B_P2, 1, 0, 0, 0, 1, 0, -0.06, h, e * YOKE, 0, 0, 0);
  },
  sack(p) {
    // 扛包：弓着身，粮包压在背上，两手反上去揪住袋角
    gait(p, 0.8);
    P.sx += 0.52;
    P.hx = -0.14;
    dodge(p);
    solveP();
    P._done = 1;
    for (const e of [1, -1]) {
      const x = 0.155 * e;
      armIK(
        e > 0 ? B_LU : B_RU,
        e > 0 ? B_LF : B_RF,
        e,
        ap(B_CH, x, 1.56, -0.13, 0),
        ap(B_CH, x, 1.56, -0.13, 1),
        ap(B_CH, x, 1.56, -0.13, 2),
        0.9,
        -0.5,
        0.6
      );
    }
  },
  pack(p) {
    const g = gait(p, 0.95);
    P.sx += 0.15;
    P.hx = -0.12;
    lH(0.11, 1.2, 0.15);
    rH(-0.11, 1.2, 0.15);
    dodge(p);
    return g;
  }, // 背架
  bundle(p) {
    const g = gait(p);
    P.lf = -0.45 * g[0];
    P.le = 0.3;
    P.lo = 0.1;
    rH(-0.14, 1.22, 0.24);
    P.rhy = -1;
    dodge(p);
  }, // 杖挑包袱
  push(p) {
    const g = gait(p, 1.05);
    P.sx += 0.24;
    P.hx = -0.16;
    lH(p.hw || 0.26, p.hh || 0.86, p.hz || 0.4);
    rH(-(p.hw || 0.26), p.hh || 0.86, p.hz || 0.4);
  }, // 推车
  pull(p) {
    gait(p, 1.05);
    P.sx += 0.32;
    P.hx = -0.22;
    lH(0.1, 1.17, 0.2);
    rH(-0.13, 1.1, 0.22);
  }, // 拽索
  tow(p) {
    const g = gait(p, 1.0);
    P.sx += 0.52;
    P.hx = -0.42;
    P.lf = 0.55 - 0.28 * g[0];
    P.le = 0.35;
    P.lo = 0.1;
    rH(-0.05, 1.1, 0.26);
    P.rhy = -1;
  }, // 纤夫：身子前倾
  lead(p) {
    const g = gait(p, 0.95);
    P.lf = -0.45 * g[0];
    P.le = 0.3;
    P.lo = 0.08;
    const s = p.ls || 1;
    if (s > 0) rH(-0.33, 1.0, -0.12);
    else {
      lH(0.33, 1.0, -0.12);
      P.rIK = 0;
      P.rf = 0.45 * g[0];
      P.re = 0.3;
    }
  }, // 牵牲口
  bearer(p) {
    const g = gait(p, 0.9);
    P.sx += 0.05;
    const s = p.ls || 1;
    if (s > 0) {
      lH(0.24, 1.36, 0.2);
      P.lhy = -1;
      P.rf = 0.5 * g[0];
      P.re = 0.4;
      P.ro = 0.1;
    } else {
      rH(-0.24, 1.36, 0.2);
      P.rhy = -1;
      P.lf = -0.5 * g[0];
      P.le = 0.4;
      P.lo = 0.1;
    }
  }, // 轿夫
  whip(p) {
    const g = gait(p, 0.95);
    P.lf = -0.45 * g[0];
    P.le = 0.3;
    P.lo = 0.1;
    const k = nod(p, 0.7, 10);
    rH(-0.24, 1.22 + 0.28 * k, 0.28);
  }, // 执鞭
  run(p) {
    const g = gait(p, 1.35);
    P.sx += 0.22;
    P.lf = -0.9 * g[0];
    P.rf = 0.9 * g[0];
    P.le = 1.3;
    P.re = 1.3;
    P.lo = P.ro = 0.2;
    dodge(p);
  },
  babe(p) {
    gait(p, 0.85);
    lH(0.06, 1.12, 0.24);
    rH(-0.1, 1.02, 0.24);
    P.sx -= 0.04;
    dodge(p);
  },
  umbrella(p) {
    const g = gait(p, 0.9);
    P.lf = -0.4 * g[0];
    P.le = 0.3;
    P.lo = 0.1;
    rH(-0.13, 1.2, 0.22);
    solveP();
    P._done = 1;
    shaft(B_P0, -0.13, 0.86, 0.2, -0.1, 1.9, 0.14);
  },
  /* ===== 立 ===== */
  stand(p) {
    idle(p);
    sway(p);
    P.lf += 0.05 * wob(p, 0.7);
    if (p.sd > 0.6) {
      rH(-0.05, 1.06, 0.2);
      lH(0.05, 1.04, 0.19);
    }
  },
  talk(p) {
    idle(p, 0.5);
    P.lf = 0.2;
    P.le = 0.6;
    P.lo = 0.1;
    const k = 0.5 + 0.5 * Math.sin(p.t * 1.7 + p.sd * 8) * Math.sin(p.t * 0.63 + p.sd * 3);
    rH(-0.2 - 0.1 * k, 1.12 + 0.2 * k, 0.3 + 0.06 * k);
    P.hx = 0.04 + 0.07 * nod(p, 1.9, 2);
    P.hy *= 0.3;
  },
  listen(p) {
    idle(p, 0.4);
    lH(0.05, 1.1, 0.19);
    rH(-0.06, 1.13, 0.2);
    P.hx = 0.03 + 0.1 * nod(p, 0.9, 4);
  },
  point(p) {
    idle(p, 0.5);
    P.lf = 0.1;
    P.le = 0.3;
    P.lo = 0.1;
    const k = sstep(-0.3, 0.4, Math.sin(p.t * 0.6 + p.sd * 9));
    rH(lerp(-0.22, -0.34, k), lerp(1.0, 1.36, k), lerp(0.2, 0.5, k));
    P.sy = 0.14 * k;
    P.hy = -0.1 * k;
  },
  wavearm(p) {
    // 高声招呼、挥手
    idle(p, 0.6);
    const e = p.ex === undefined ? 1 : p.ex;
    const k = 0.5 + 0.5 * Math.sin(p.t * 4.6 + p.sd * 9);
    if (p.sd > 0.5) {
      rH(-0.3 - 0.1 * k, lerp(1.05, 1.72, e), 0.24 + 0.06 * k);
      lH(0.16, lerp(1.0, 1.4, e * 0.7), 0.28);
    } else {
      lH(0.3 + 0.12 * k, lerp(1.05, 1.68, e), 0.22);
      rH(-0.24 - 0.1 * k, lerp(1.05, 1.62, e), 0.26);
    }
    P.sx += 0.08 * e;
    P.hx = -0.12 * e;
    P.sy = 0.1 * Math.sin(p.t * 2.3 + p.sd * 5) * e;
  },
  lean(p) {
    // 倚栏，五种样子：0 伏在栏上，1 托腮，2 侧身搭一只手，3 扶栏直身，4 肘撑着探头往下看。左右手随人互换
    idle(p, 0.3);
    const y = (p.rail || 1.02) + 0.07,
      e = p.ex || 0,
      q = p.sd * 61,
      v = p.lv === undefined ? Math.floor(q) % 5 : p.lv,
      m = q % 1 > 0.5 ? 1 : -1,
      A = m > 0 ? lH : rH,
      B = m > 0 ? rH : lH,
      look = Math.sin(p.t * 0.31 + p.sd * 7),
      k = e * (0.5 + 0.5 * Math.sin(p.t * 3.1 + p.sd * 9));
    P.lh = -0.06;
    P.rh = -0.02;
    if (v === 0) {
      P.pz = -0.05;
      P.sx = 0.7 + 0.02 * wob(p, 0.6);
      A(-0.06 * m, y, 0.39);
      B(0.08 * m, y + 0.03, 0.36);
      P.lhx = P.rhx = 1;
      P.lhy = P.rhy = -0.4;
      P.lhz = P.rhz = 0.3;
      P.hx = -0.24 + 0.1 * wob(p, 0.37) - 0.12 * e;
      P.hy = 0.35 * look;
    } else if (v === 1) {
      P.pz = -0.07;
      P.sx = 0.5 + 0.02 * wob(p, 0.6);
      A(-0.02 * m, y, 0.38);
      B(-0.055 * m, 1.3 + 0.01 * wob(p, 0.8), 0.3);
      const a = m > 0 ? 'l' : 'r',
        b = m > 0 ? 'r' : 'l';
      P[a + 'hx'] = 1;
      P[a + 'hy'] = -0.4;
      P[a + 'hz'] = 0.3;
      P[b + 'hx'] = 0.5;
      P[b + 'hy'] = -1;
      P[b + 'hz'] = 0.35;
      P.sz = 0.05 * m;
      P.hz = 0.09 * m;
      P.hx = -0.2 + 0.05 * wob(p, 0.37);
      P.hy = 0.12 * look;
    } else if (v === 2) {
      P.ry = (0.85 + 0.08 * wob(p, 0.23)) * m;
      P.sx = 0.1;
      P.sz = -0.07 * m;
      B(-0.14 * m, y, 0.37);
      const a = m > 0 ? 'l' : 'r';
      P[a + 'f'] = -0.12 + 0.05 * wob(p, 0.7);
      P[a + 'e'] = 0.5;
      P[a + 'o'] = 0.12;
      P.hy = (-0.55 + 0.35 * look) * m;
      P.hx = 0.1 + 0.05 * wob(p, 0.5);
    } else if (v === 3) {
      P.pz = -0.06;
      P.sx = 0.13 + 0.02 * wob(p, 0.6);
      lH(0.25, y, 0.36);
      rH(-0.23, y, 0.37);
      P.hx = 0.1 + 0.08 * wob(p, 0.37) - 0.12 * e;
      P.hy = 0.55 * look;
    } else {
      P.pz = -0.12;
      P.sx = 0.44 + 0.03 * wob(p, 0.6);
      lH(0.17, y, 0.35);
      rH(-0.15, y, 0.37);
      P.lhx = P.rhx = 0.75;
      P.lhy = P.rhy = -0.65;
      P.lhz = P.rhz = 0;
      P.hx = 0.08 + 0.12 * wob(p, 0.37) - 0.15 * e;
      P.hy = 0.45 * look;
    }
    // 船到跟前，有人腾出一只手指着喊
    if (e > 0.3 && v > 2 && p.sd > 0.4) rH(-0.26, y - 0.02 + 0.45 * k, 0.42 + 0.1 * k);
  },
  arms(p) {
    idle(p);
    lH(-0.07, 1.17, 0.17);
    rH(0.07, 1.21, 0.19);
    P.lhx = P.rhx = 0.9;
  }, // 抱臂
  gaze(p) {
    idle(p, 0.5);
    P.hx = -0.22;
    P.lf = -0.5;
    P.rf = -0.5;
    P.le = 0.75;
    P.re = 0.75;
    P.lt = -1.1;
    P.rt = -1.1;
  }, // 仰看
  vend(p) {
    idle(p, 0.4);
    const a = p.t * 0.8 + p.sd * 7,
      k = 0.5 + 0.5 * Math.sin(a),
      q = 0.5 + 0.5 * Math.sin(a * 1.7 + 1);
    lH(0.2 + 0.08 * q, 0.99 + 0.07 * k, 0.34 + 0.05 * k);
    rH(-0.2 - 0.1 * k, 0.99 + 0.1 * q, 0.36 + 0.06 * q);
    P.sx = 0.14;
    P.hx = 0.16;
  },
  offer(p) {
    idle(p, 0.4);
    const k = 0.5 + 0.5 * Math.sin(p.t * 0.7 + p.sd * 5);
    rH(-0.16, 1.08 + 0.08 * k, 0.36 + 0.1 * k);
    lH(0.12, 1.05, 0.26);
    P.sx = 0.1;
    P.hx = 0.08;
  },
  meal(p) {
    // 左手托盘，右手垂着攥一把筷子
    idle(p, 0.8);
    lH(0.17, 1.13 + 0.01 * wob(p, 1.7), 0.35);
    P.sy = 0.08 * wob(p, 0.4);
    P.hy = 0.3 * wob(p, 0.3);
  },
  serve(p) {
    idle(p, 0.4);
    lH(0.13, 1.13, 0.28);
    rH(-0.13, 1.13, 0.28);
    P.sx = 0.05;
  },
  cook(p) {
    idle(p, 0.3);
    const a = p.t * 2.2 + p.sd * 6;
    rH(-0.1 + 0.09 * Math.cos(a), 1.05, 0.38 + 0.07 * Math.sin(a));
    lH(0.22, 1.0, 0.3);
    P.sx = 0.2;
    P.hx = 0.22;
  },
  chop(p) {
    idle(p, 0.2);
    const k = Math.pow(0.5 + 0.5 * Math.sin(p.t * 5.2 + p.sd * 6), 2);
    rH(-0.12, 1.0 + 0.24 * k, 0.36);
    lH(0.12, 0.98, 0.36);
    P.sx = 0.22;
    P.hx = 0.24;
  },
  hammer(p) {
    // 单膝点地敲打（修车轮）：左脚踏实，右膝和右脚尖着地
    P.lh = 1.62;
    P.lk = 1.77;
    P.rh = 0.15;
    P.rk = 1.83;
    P.ls = 0.2;
    P.rs = 0.1;
    P.sx = 0.38;
    P.hx = 0.12;
    const k = Math.pow(0.5 + 0.5 * Math.sin(p.t * 4.4 + p.sd * 6), 2.2);
    P.rIK = 1;
    P._t = 1;
    P.rx = -0.14;
    P.rY = 1.1 + 0.34 * k;
    P.rz = 0.42;
    P.lIK = 1;
    P.lx = 0.16;
    P.ly = 0.98;
    P.lz = 0.44;
  },
  bow(p) {
    // 张弓试力：左手推弓，右手扣着弦一拉一送；弓身随两手的方向转，弦的中点挂在右手上
    P.lh = 0.22;
    P.rh = -0.2;
    P.lk = 0.12;
    P.rk = 0.12;
    P.ls = 0.1;
    P.rs = 0.1;
    const k = sstep(-0.5, 0.7, Math.sin(p.t * 0.75 + p.sd * 5));
    P.sy = 0.9;
    P.hy = -0.75;
    P.sx = -0.05;
    lH(0.34, 1.36, 0.42);
    rH(lerp(0.12, -0.22, k), 1.38, lerp(0.33, 0.16, k));
    P.rhx = 1.4;
    P.rhy = 0.1;
    solveP();
    P._done = 1;
    const L = [0, 1, 2].map(i => ap(B_LF, JT.haX, JT.haY, 0.015, i)),
      R = [0, 1, 2].map(i => ap(B_RF, 0.016 - JT.haX, 0.752, 0.022, i)),
      l = Math.hypot(L[0] - R[0], L[2] - R[2]) || 1,
      ux = (L[0] - R[0]) / l,
      uz = (L[2] - R[2]) / l;
    setBasis(B_P0, uz, 0, -ux, 0, 1, 0, L[0], L[1], L[2], 0, 0, 0);
    setBasis(B_P1, 1, 0, 0, 0, 1, 0, R[0], R[1], R[2], 0, 0, 0);
  },
  haul(p) {
    // 井边提水：两手交替；绳子一头在井里，一头搭下来盘在脚边
    idle(p, 0.2);
    const a = p.t * 1.9 + p.sd * 5,
      k = Math.sin(a),
      y = p.stoop ? 0.8 : 1.02,
      z = p.stoop ? 0.52 : 0.4;
    P.ls = P.rs = p.wide ? 0.3 : 0.14;
    P.sx = (p.stoop ? 0.62 : 0.3) + 0.05 * k;
    P.hx = p.stoop ? 0.1 : 0.25;
    lH(0.035, y + 0.2 * k, z);
    rH(-0.035, y - 0.2 * k, z);
    solveP();
    P._done = 1;
    const u = k > 0 ? 1 : 0;
    for (const e of [0, 1]) {
      const s = e === u ? 1 : -1,
        b = s > 0 ? B_LF : B_RF;
      setBasis(e ? B_P2 : B_P1, 1, 0, 0, 0, 1, 0, ...[0, 1, 2].map(i => ap(b, s * (JT.haX - 0.014), 0.772, 0.014, i)), 0, 0, 0);
    }
    setBasis(B_P0, 1, 0, 0, 0, 1, 0, 0, -0.34, z, 0, 0, 0);
  },
  sweep(p) {
    idle(p, 0.2);
    const a = Math.sin(p.t * 1.6 + p.sd * 5),
      A = [0.02 + 0.5 * a, 0.02, 0.85],
      B = [0.1 + 0.1 * a, 1.25, 0.16],
      at = k => [0, 1, 2].map(i => lerp(A[i], B[i], k)); // 两手一上一下握在帚柄上
    P.sx = 0.22;
    P.sy = 0.2 * a;
    P.hx = 0.2;
    lH(...at(0.86));
    rH(...at(0.62));
    shaft(B_P0, ...A, ...B);
  },
  bend(p) {
    P.lh = 0.15;
    P.rh = -0.1;
    P.lk = 0.3;
    P.rk = 0.25;
    const k = wob(p, 1.5);
    P.sx = 0.95 + 0.06 * k;
    P.hx = -0.15;
    lH(0.14 + 0.04 * k, 0.62, 0.52);
    rH(-0.14, 0.6 + 0.05 * k, 0.54);
  },
  shout(p) {
    idle(p, 0.5);
    const e = p.ex === undefined ? 1 : p.ex;
    const k = Math.sin(p.t * 1.1 + p.sd * 8) > 0;
    if (k) {
      lH(0.09, 1.435, 0.175);
      rH(-0.09, 1.435, 0.175);
      P.hx = -0.1;
    } else ACT.wavearm(p);
    P.sx += 0.06 * e;
  },
  /* ===== 坐蹲卧 ===== */
  sit(p) {
    sitOn(p, p.seat);
    lH(0.12, 0.55 + p.seat + 0.0 - 0.32, 0.26);
    rH(-0.12, 0.55 + p.seat - 0.32, 0.26);
    P.ly = P.rY = p.seat + 0.22;
  },
  leanwall(p) {
    sitOn(p, p.seat);
    const k = nod(p, 0.9, 3);
    lH(0.12, p.seat + 0.54, 0.56 + 0.02 * wob(p, 0.7));
    P.lhx = 0.8;
    P.lhy = -0.5;
    rH(-0.13, p.seat + 0.22 + 0.03 * k, 0.27);
    P.sx = 0.13 + 0.02 * wob(p, 0.8);
    P.hy = 0.5 * Math.sin(p.t * 0.35 + p.sd * 5);
  }, // 坐着，一条胳膊搭在土埂上
  eat(p) {
    // 左手端碗在颔下，右手执箸，在碗口与嘴边来回
    sitOn(p, p.seat);
    const k = sstep(0.1, 0.8, Math.sin(p.t * 0.95 + p.sd * 9));
    P.sx = 0.17 - 0.03 * k;
    P.hx = 0.2 - 0.07 * k;
    P.hy *= 0.3 * (1 - k);
    const m = onFace(1.455, 0.09),
      bx = 0.035,
      by = m[0] - 0.165 + 0.03 * k,
      bz = m[1] + 0.15,
      tx = lerp(bx - 0.012, -0.004, k),
      ty = lerp(by + 0.018, m[0], k),
      tz = lerp(bz, m[1] + 0.004, k),
      gx = tx - lerp(0.075, 0.1, k),
      gy = ty + lerp(0.1, -0.045, k),
      gz = tz + lerp(0.05, 0.085, k);
    lH(bx + 0.06, by - 0.012, bz - 0.01);
    rH(gx - 0.02, gy - 0.036, gz - 0.012);
    shaft(B_P0, gx, gy, gz, tx, ty, tz);
    setBasis(B_P1, 1, 0, 0, 0, 0.985, -0.17, bx, by, bz, 0, 0, 0);
  },
  drink(p) {
    // 右手执杯，搁在案上；端起来杯沿就着嘴，杯子和头一起往后仰
    sitOn(p, p.seat);
    const k = sstep(0.45, 0.95, Math.sin(p.t * 0.5 + p.sd * 9)),
      h = 0.95 * k * k;
    P.sx = 0.12 - 0.05 * k;
    P.hx = 0.1 - 0.2 * k;
    P.hy *= 1 - k;
    const m = onFace(1.457, 0.09),
      c = Math.cos(h),
      s = Math.sin(h),
      x = lerp(-0.06, 0, k),
      y = lerp(p.seat + 0.327, m[0] - 0.022 * c + 0.034 * s, k),
      z = lerp(0.39, m[1] + 0.022 * s + 0.034 * c, k);
    rH(x - 0.05, y - 0.012, z - 0.004);
    lH(0.18, p.seat + 0.36, 0.34);
    setBasis(B_P0, 1, 0, 0, 0, c, -s, x, y, z, 0, 0, 0);
  },
  chat(p) {
    sitOn(p, p.seat);
    const y = p.seat + 0.37,
      k = 0.5 + 0.5 * Math.sin(p.t * 1.5 + p.sd * 7) * Math.sin(p.t * 0.47 + p.sd * 3);
    lH(0.2, y, 0.34);
    rH(-0.22 - 0.08 * k, y + 0.2 * k, 0.36 + 0.06 * k);
    P.hx = 0.02 + 0.06 * nod(p, 1.6, 2);
  },
  write(p) {
    sitOn(p, p.seat);
    const a = p.t * 3 + p.sd * 5;
    rH(-0.08 + 0.03 * Math.sin(a), p.seat + 0.39, 0.4 + 0.02 * Math.cos(a * 1.3));
    lH(0.16, p.seat + 0.36, 0.36);
    P.sx = 0.24;
    P.hx = 0.26;
    P.hy = 0;
    if (p.perch) setBasis(B_P0, 1, 0, 0, 0, 1, 0, 0, 0, -0.03, 0, 0, 0);
  },
  tell(p) {
    // 说书
    sitOn(p, p.seat);
    const a = p.t * 1.9 + p.sd * 5,
      k = Math.sin(a),
      q = Math.sin(a * 0.53 + 1);
    rH(-0.31 - 0.08 * k, 1.03 + p.seat - 0.44 + 0.2 * q, 0.3 + 0.08 * k);
    lH(0.24 + 0.1 * q, 0.95 + p.seat - 0.44 + 0.18 * k, 0.32);
    P.sx = 0.06 + 0.05 * q;
    P.sy = 0.14 * k;
    P.hx = -0.04;
    P.hy = 0.3 * Math.sin(a * 0.31);
  },
  ground(p) {
    // 席地盘腿：大腿平撇，小腿在身前交叠（膝要绕大腿自己的轴转，单靠屈伸做不到，直接摆骨头）
    P.ground = 0;
    P.py = 0.125 - JT.hipY;
    P.lh = P.rh = 1.5;
    P.lk = P.rk = 2.9;
    const a = 0.5 + 0.5 * Math.sin(p.t * 1.1 + p.sd * 9) * Math.sin(p.t * 0.37 + p.sd * 4);
    P.sx = 0.2 + 0.02 * wob(p, 1);
    P.hx = 0.04;
    P.hy = 0.3 * wob(p, 0.4);
    lH(0.29, 0.19, 0.29);
    rH(-0.2 - 0.06 * a, 0.2 + 0.26 * a, 0.3 + 0.05 * a);
    solveP();
    P._done = 1;
    for (const s of [1, -1]) {
      const T = s > 0 ? B_LT : B_RT,
        S = s > 0 ? B_LS : B_RS,
        hx = s * JT.hipX,
        hy = JT.hipY + P.py,
        d = [s * 0.817, -0.06, 0.573],
        kx = hx + d[0] * JT.TH,
        ky = hy + d[1] * JT.TH,
        kz = d[2] * JT.TH,
        e = s > 0 ? [-0.951, -0.06, 0.303] : [0.994, -0.071, -0.079];
      // 膝轴竖直：左腿的外侧、右腿的外侧都朝下
      const put = (i, v, x, y, z, py) => {
        const l = s / Math.sqrt(1 - v[1] * v[1]);
        setBasis(i, v[1] * v[0] * l, (v[1] * v[1] - 1) * l, v[1] * v[2] * l, -v[0], -v[1], -v[2], x, y, z, hx, py, 0);
      };
      put(T, d, hx, hy, 0, JT.hipY);
      put(S, e, kx, ky, kz, JT.knY);
    }
  },
  squat(p) {
    P.lh = 1.95;
    P.rh = 1.85;
    P.lk = 2.3;
    P.rk = 2.22;
    P.ls = 0.2;
    P.rs = 0.2;
    P.sx = 0.3;
    P.hx = -0.12;
    P._sq = 1;
    const k = wob(p, 1.3);
    lH(0.16 + 0.03 * k, 0.92, 0.46);
    rH(-0.14, 0.9 + 0.03 * k, 0.48);
    P.hy = 0.25 * wob(p, 0.45);
  },
  nurse(p) {
    sitOn(p, p.seat);
    lH(-0.02, p.seat + 0.45, 0.2);
    rH(0.04, p.seat + 0.38, 0.22);
    P.lhx = P.rhx = 0.9;
    P.hx = 0.3;
    P.sx = 0.05 + 0.03 * wob(p, 1.2);
  },
  sleepy(p) {
    // 席地打盹：蜷着腿，胳膊抱着膝，脸埋下去；有的把一条腿伸直了
    P.ground = 0;
    P.py = 0.125 - JT.hipY;
    const b = wob(p, 0.8);
    P.sx = 0.38 + 0.02 * b;
    P.hx = 0.6 + 0.05 * b;
    if (p.sd < 0.45) {
      footAt(1, 0.095, 0.7, 0.2);
      footAt(-1, 0.085, 0.31, 0.12);
      lH(-0.1, 0.5, 0.33);
      rH(-0.05, 0.46, 0.36);
      P.hz = 0.12;
    } else {
      footAt(1, 0.085, 0.33, 0.2);
      footAt(-1, 0.085, 0.3, 0.22);
      lH(0.02, 0.4, 0.42);
      rH(-0.03, 0.36, 0.41);
      P.lhx = P.rhx = 1.3;
      P.lhy = P.rhy = -0.2;
      P.hz = 0.1 - 0.2 * p.sd;
    }
  },
  prone(p) {
    // 趴在地上睡：脸侧着枕在胳膊上
    P.ground = 0;
    P.rp = 1.5;
    P.py = 0.115 - 0.9 + 0.004 * wob(p, 1);
    P.lk = 0.22;
    P.rk = 0.34;
    P.lh = 0.02;
    P.rh = 0.05;
    P.ls = 0.1;
    P.rs = 0.2;
    P.sx = -0.1;
    P.hx = -0.1;
    P.hy = 1.15;
    lH(0.06, 0.075, 0.76);
    rH(-0.09, 0.075, 0.72);
    P.lhx = P.rhx = 1;
    P.lhy = P.rhy = 0.25;
    P.lhz = P.rhz = 0.1;
  },
  knee(p) {
    // 坐在石墩上，一只脚蹬上来，两手抱着那条膝
    sitOn(p, p.seat);
    const b = wob(p, 0.7);
    footAt(-1, p.seat + 0.085, 0.31, 0.1);
    P.sx = 0.2 + 0.02 * b;
    P.hx = 0.06;
    P.hy = 0.45 * wob(p, 0.23);
    lH(-0.06, p.seat + 0.25, 0.42);
    rH(-0.13, p.seat + 0.2, 0.42);
    P.rhx = 1.2;
    P.rhy = -0.2;
  },
  shave(p) {
    sitOn(p, p.seat);
    P.hx = -0.16;
    P.hy = 0.1 * wob(p, 0.5);
    lH(0.1, p.seat + 0.2, 0.28);
    rH(-0.1, p.seat + 0.2, 0.28);
  },
  barber(p) {
    idle(p, 0.2);
    const k = wob(p, 1.9);
    lH(0.07, 1.17, 0.32);
    rH(-0.1, 1.12 + 0.05 * k, 0.33);
    P.sx = 0.3;
    P.hx = 0.24;
  },
  /* ===== 骑乘、驾车、行船 ===== */
  ride(p) {
    P.ground = 0;
    P.py = -JT.hipY + 0.06;
    P.lh = 1.02;
    P.rh = 1.02;
    P.lk = 1.02;
    P.rk = 1.02;
    P.ls = 0.46;
    P.rs = 0.46;
    const b = p.bob || 0;
    P.sx = 0.03 + 0.05 * b;
    P.hx = -0.04 * b;
    P.hy = 0.3 * wob(p, 0.33);
    rH(-0.07, 1.03 + P.py, 0.3);
    lH(0.07, 1.01 + P.py, 0.3);
  },
  rideFan(p) {
    ACT.ride(p);
    rH(-0.16, 1.24 + P.py, 0.26 + 0.03 * wob(p, 3));
  },
  scull(p) {
    // 摇橹：面朝橹柄站，手跟着橹走，身子随推拉前倾后仰。hz 为橹柄离身的远近，hh 为高低
    const zz = p.hz === undefined ? 0.42 + 0.16 * (p.osc || 0) : p.hz,
      k = clamp((zz - 0.42) / 0.2, -1.3, 1.3),
      y = p.hh || 1.02;
    P.lh = 0.16 + 0.2 * Math.max(0, k);
    P.rh = -0.1 + 0.12 * k;
    P.lk = 0.3 - 0.14 * k;
    P.rk = 0.2 + 0.16 * k;
    P.ls = P.rs = 0.12;
    P.sx = 0.2 + 0.34 * k;
    P.hx = -0.14 - 0.16 * k;
    lH(0.16, y, zz);
    rH(-0.16, y + 0.02, zz);
    P.lhy = P.rhy = -0.6;
  },
  punt(p) {
    // 撑篙：p.osc 0→1，篙尖插定不动，船往前走，人越蹬越俯；p.sx 为篙尖向舷外的距离（带正负号）
    const k = p.osc || 0,
      e = Math.sin(k * PI),
      o = p.sx || 1.45,
      g = Math.sign(o);
    P.lh = lerp(0.34, -0.22, k);
    P.rh = lerp(-0.12, 0.3, k);
    P.lk = 0.22 + 0.3 * e;
    P.rk = 0.22 + 0.2 * e;
    P.sx = lerp(0.12, 0.62, sstep(0, 0.8, k));
    P.sz = -0.1 * g;
    P.hx = -0.18;
    const y0 = lerp(1.42, 1.02, k),
      z = lerp(0.3, 0.1, k),
      x = 0.15 * g;
    lH(x + 0.05, y0, z);
    rH(x - 0.07, y0 - 0.34, z + 0.1);
    solveP();
    P._done = 1;
    shaft(B_P0, o, -2.9, lerp(0.45, -2.3, k), x, y0 + 0.02, z);
  },
  puntUp(p) {
    // 起篙：篙从身后提起，向前换到船头一侧
    const k = p.osc || 0,
      e = Math.sin(k * PI),
      o = p.sx || 1.45,
      g = Math.sign(o),
      q = sstep(0.05, 0.95, k);
    P.lh = lerp(-0.22, 0.34, q);
    P.rh = lerp(0.3, -0.12, q);
    P.lk = 0.22 + 0.2 * e;
    P.rk = 0.22 + 0.25 * e;
    P.sx = lerp(0.62, 0.12, q);
    P.sz = -0.1 * g;
    P.hx = -0.12;
    const y0 = lerp(1.02, 1.42, q),
      z = lerp(0.1, 0.3, q),
      x = 0.15 * g;
    lH(x + 0.05, y0 + 0.12 * e, z);
    rH(x - 0.07, y0 - 0.34 + 0.16 * e, z + 0.1);
    solveP();
    P._done = 1;
    shaft(B_P0, o, -2.9 + 2.3 * e, lerp(-2.3, 0.45, q), x, y0 + 0.02 + 0.12 * e, z);
  },
  steer(p) {
    idle(p, 0.4);
    const k = p.osc || 0;
    rH(-0.3 + 0.1 * k, 1.0, 0.16);
    lH(0.1, 1.02, 0.3);
    P.sy = 0.15 * k;
  },
  hauler(p) {
    // 船上拽索放桅
    const k = Math.sin(p.t * 1.5 + p.sd * 2);
    P.lh = 0.3;
    P.rh = -0.18;
    P.lk = 0.32;
    P.rk = 0.22;
    P.sx = -0.2 + 0.12 * k;
    P.hx = -0.12;
    const z = 0.4 - 0.1 * k;
    lH(0.03, 1.3 + 0.05 * k, z);
    rH(-0.04, 1.12 + 0.05 * k, z - 0.06);
  },
  child(p) {
    gait(p, 1.1);
    if (p.sp < 0.1) idle(p, 1.4);
    lH(0.3, 1.12 + 0.12 * wob(p, 2.2), 0.22);
    rH(-0.3, 1.1 + 0.12 * wob(p, 2.5, 2), 0.2);
  }
};
/* 蹲姿、敲打等先算腿再落手：手的目标是“站姿高度”，按骨盆下沉量修正 */
const LOWER = { squat: 1, hammer: 1, bend: 0 };
function posePerson(p) {
  resetP();
  P._done = 0;
  P.prop1 = 0;
  (ACT[p.act] || ACT.stand)(p);
  if (!P._done) {
    if (LOWER[p.act]) {
      const l = P.lIK,
        r = P.rIK;
      P.lIK = P.rIK = 0;
      solveP();
      const d = P._dy;
      P.lIK = l;
      P.rIK = r;
      P.ly += d * 0.98;
      P.rY += d * 0.98;
    }
    solveP();
  }
  if (P.prop1) {
    const s = P;
    const z = 0.3 + 0.16 * Math.sin(p.ph) * clamp(p.sp / 0.28, 0, 1);
    shaft(B_P0, -0.27, 0.02, z * 1.15, -0.24, 1.02, z * 0.78);
  }
}
