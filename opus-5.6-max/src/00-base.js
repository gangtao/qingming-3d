/* ============================================================
 * 00-base  基础零件：数学、随机数、噪声、几何构建器
 * 所有模块在构建时拼进同一个闭包，顶层名字全局共享。
 * ============================================================ */
const PI = Math.PI,
  TAU = Math.PI * 2;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => {
  x = clamp((x - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};
const hypot = (x, y) => Math.sqrt(x * x + y * y);

/* 可复现的随机数（mulberry32） */
class RNG {
  constructor(seed) {
    this.s = (seed * 2654435761) >>> 0 || 1;
  }
  f() {
    let t = (this.s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  r(a, b) {
    return a + (b - a) * this.f();
  }
  i(n) {
    return Math.floor(this.f() * n);
  }
  pick(a) {
    return a[Math.floor(this.f() * a.length)];
  }
  sgn() {
    return this.f() < 0.5 ? -1 : 1;
  }
  chance(p) {
    return this.f() < p;
  }
  g() {
    return (this.f() + this.f() + this.f() - 1.5) / 1.5;
  }
}
/* 二维值噪声 */
const _nh = (x, y) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise2(x, y) {
  const xi = Math.floor(x),
    yi = Math.floor(y);
  let fx = x - xi,
    fy = y - yi;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = _nh(xi, yi),
    b = _nh(xi + 1, yi),
    c = _nh(xi, yi + 1),
    d = _nh(xi + 1, yi + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function fbm2(x, y, o = 4) {
  let s = 0,
    a = 0.5,
    n = 0;
  for (let i = 0; i < o; i++) {
    s += a * noise2(x, y);
    n += a;
    a *= 0.5;
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 9.7;
  }
  return s / n;
}

/* 颜色：统一用 0..1 的 sRGB 三元组，直接当“颜料”用 */
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const shade = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
const varyc = (c, R, k = 0.08) => {
  const f = 1 + (R.f() - 0.5) * 2 * k,
    w = (R.f() - 0.5) * k * 0.5;
  return [clamp(c[0] * f + w, 0, 1), clamp(c[1] * f, 0, 1), clamp(c[2] * f - w, 0, 1)];
};

/* 贴图层编号（与 01-textures 的绘制顺序一致）及一张贴图铺多少米 */
const TX = {
  plain: 0,
  tile: 1,
  thatch: 2,
  wood: 3,
  plank: 4,
  brick: 5,
  earth: 6,
  lattice: 7,
  mullion: 8,
  mat: 9,
  basket: 10,
  cloth: 11,
  bark: 12,
  hull: 13,
  reed: 14,
  rib: 15,
  fur: 16,
  straw: 17,
  stone: 18,
  goods: 19
};
const TXS = [2.4, 1.12, 1.6, 1.2, 1.6, 1.2, 3.2, 0.62, 0.62, 0.9, 0.42, 0.9, 1.0, 1.9, 0.8, 1.0, 0.5, 0.8, 1.7, 0.6];
const GRAIN = { 3: 1, 4: 1 }; // 木纹：u 顺着长边

/* ------------------------------------------------------------
 * Geo：可增长的网格构建器。顶点格式：
 *   P 位置  N 法线(int8)  C 颜色rgb+a(墨线强度或槽位)  T uv  L (层, b0, b1, w)
 * ------------------------------------------------------------ */
class Geo {
  constructor(cap = 1024) {
    this.nv = 0;
    this.ni = 0;
    this.vc = cap;
    this.ic = cap * 3;
    this.P = new Float32Array(cap * 3);
    this.N = new Int8Array(cap * 4);
    this.C = new Uint8Array(cap * 4);
    this.T = new Float32Array(cap * 2);
    this.L = new Uint8Array(cap * 4);
    this.I = new Uint32Array(this.ic);
    this.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
    this.st = [];
    this.cr = 200;
    this.cg = 200;
    this.cb = 200;
    this.ca = 255;
    this.l0 = 0;
    this.l1 = 0;
    this.l2 = 0;
    this.l3 = 255;
    this.us = 1;
    this.vs = 1;
    this.uo = 0;
    this.vo = 0;
  }
  _gv(n) {
    if (this.nv + n <= this.vc) return;
    let c = this.vc;
    while (c < this.nv + n) c = Math.ceil(c * 1.7) + 64;
    const g = (A, k, T) => {
      const B = new T(c * k);
      B.set(A.subarray(0, this.nv * k));
      return B;
    };
    this.P = g(this.P, 3, Float32Array);
    this.N = g(this.N, 4, Int8Array);
    this.C = g(this.C, 4, Uint8Array);
    this.T = g(this.T, 2, Float32Array);
    this.L = g(this.L, 4, Uint8Array);
    this.vc = c;
  }
  _gi(n) {
    if (this.ni + n <= this.ic) return;
    let c = this.ic;
    while (c < this.ni + n) c = Math.ceil(c * 1.7) + 64;
    const B = new Uint32Array(c);
    B.set(this.I.subarray(0, this.ni));
    this.I = B;
    this.ic = c;
  }
  /* 状态 */
  col(c, f = 1) {
    this.cr = clamp(c[0] * f, 0, 1) * 255;
    this.cg = clamp(c[1] * f, 0, 1) * 255;
    this.cb = clamp(c[2] * f, 0, 1) * 255;
    return this;
  }
  edge(a) {
    this.ca = Math.round(a * 255);
    return this;
  }
  slot(s) {
    this.ca = s;
    return this;
  }
  /* 让 tube 的贴图横过来：条纹绕着管子一圈圈走（钱串） */
  ringed(b) {
    this.gu = b;
    return this;
  }
  /* 特别用途的层号：uv 原样写入 */
  raw(l) {
    this.l0 = l;
    this.us = this.vs = 1;
    this.uo = this.vo = 0;
    return this;
  }
  tex(l, k = 1) {
    this.l0 = l;
    const s = 1 / (TXS[l] * k);
    this.us = s;
    this.vs = s;
    return this;
  }
  bone(a, b = a, w = 1) {
    this.l1 = a;
    this.l2 = b;
    this.l3 = Math.round(w * 255);
    return this;
  }
  push() {
    this.st.push(this.m.slice());
    return this;
  }
  pop() {
    this.m = this.st.pop();
    return this;
  }
  reset() {
    this.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
    return this;
  }
  tr(x, y, z) {
    const m = this.m;
    m[9] += m[0] * x + m[3] * y + m[6] * z;
    m[10] += m[1] * x + m[4] * y + m[7] * z;
    m[11] += m[2] * x + m[5] * y + m[8] * z;
    return this;
  }
  _r(a, b, t) {
    const m = this.m,
      c = Math.cos(t),
      s = Math.sin(t);
    for (let i = 0; i < 3; i++) {
      const p = m[a + i],
        q = m[b + i];
      m[a + i] = p * c + q * s;
      m[b + i] = q * c - p * s;
    }
    return this;
  }
  rx(t) {
    return this._r(3, 6, t);
  }
  ry(t) {
    return this._r(6, 0, t);
  }
  rz(t) {
    return this._r(0, 3, t);
  }
  sc(x, y = x, z = x) {
    const m = this.m;
    for (let i = 0; i < 3; i++) {
      m[i] *= x;
      m[3 + i] *= y;
      m[6 + i] *= z;
    }
    return this;
  }
  /* 顶点、三角 */
  v(x, y, z, nx, ny, nz, u, v) {
    this._gv(1);
    const m = this.m,
      i = this.nv++,
      p = i * 3,
      q = i * 4,
      P = this.P,
      N = this.N,
      C = this.C,
      L = this.L;
    P[p] = m[0] * x + m[3] * y + m[6] * z + m[9];
    P[p + 1] = m[1] * x + m[4] * y + m[7] * z + m[10];
    P[p + 2] = m[2] * x + m[5] * y + m[8] * z + m[11];
    let a = m[0] * nx + m[3] * ny + m[6] * nz,
      b = m[1] * nx + m[4] * ny + m[7] * nz,
      c = m[2] * nx + m[5] * ny + m[8] * nz;
    const l = 127 / (Math.sqrt(a * a + b * b + c * c) || 1);
    N[q] = a * l;
    N[q + 1] = b * l;
    N[q + 2] = c * l;
    C[q] = this.cr;
    C[q + 1] = this.cg;
    C[q + 2] = this.cb;
    C[q + 3] = this.ca;
    this.T[i * 2] = u * this.us + this.uo;
    this.T[i * 2 + 1] = v * this.vs + this.vo;
    L[q] = this.l0;
    L[q + 1] = this.l1;
    L[q + 2] = this.l2;
    L[q + 3] = this.l3;
    return i;
  }
  t(a, b, c) {
    this._gi(3);
    const I = this.I;
    I[this.ni++] = a;
    I[this.ni++] = b;
    I[this.ni++] = c;
  }
  q(a, b, c, d) {
    this.t(a, b, c);
    this.t(a, c, d);
  }
  /* 四边形：a b c d 逆时针，自动法线；uv 以米为单位 */
  quad(a, b, c, d, two = false, uv = null) {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      vx = d[0] - a[0],
      vy = d[1] - a[1],
      vz = d[2] - a[2];
    let nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    if (Math.abs(nx) + Math.abs(ny) + Math.abs(nz) < 1e-12) {
      const wx = c[0] - a[0],
        wy = c[1] - a[1],
        wz = c[2] - a[2];
      nx = uy * wz - uz * wy;
      ny = uz * wx - ux * wz;
      nz = ux * wy - uy * wx;
    }
    const lu = Math.hypot(ux, uy, uz),
      lv = Math.hypot(vx, vy, vz);
    const T = uv || (GRAIN[this.l0] && lv > lu ? [0, 0, 0, lu, lv, lu, lv, 0] : [0, 0, lu, 0, lu, lv, 0, lv]);
    const f = s => {
      const A = this.v(a[0], a[1], a[2], nx * s, ny * s, nz * s, T[0], T[1]),
        B = this.v(b[0], b[1], b[2], nx * s, ny * s, nz * s, T[2], T[3]),
        Cc = this.v(c[0], c[1], c[2], nx * s, ny * s, nz * s, T[4], T[5]),
        D = this.v(d[0], d[1], d[2], nx * s, ny * s, nz * s, T[6], T[7]);
      if (s > 0) this.q(A, B, Cc, D);
      else this.q(A, D, Cc, B);
    };
    f(1);
    if (two) f(-1);
    return this;
  }
  tri(a, b, c, two = false) {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      vx = c[0] - a[0],
      vy = c[1] - a[1],
      vz = c[2] - a[2];
    const nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx,
      lu = Math.hypot(ux, uy, uz),
      lv = Math.hypot(vx, vy, vz);
    this.t(this.v(...a, nx, ny, nz, 0, 0), this.v(...b, nx, ny, nz, lu, 0), this.v(...c, nx, ny, nz, lu * 0.5, lv));
    if (two) this.t(this.v(...a, -nx, -ny, -nz, 0, 0), this.v(...c, -nx, -ny, -nz, lu * 0.5, lv), this.v(...b, -nx, -ny, -nz, lu, 0));
    return this;
  }
  /* 长方体：x,z 为中心，y 为底；skip 位掩码 1底 2顶 4前(+z) 8后 16左 32右 */
  box(x, y, z, w, h, d, skip = 0) {
    const x0 = x - w / 2,
      x1 = x + w / 2,
      y1 = y + h,
      z0 = z - d / 2,
      z1 = z + d / 2;
    if (!(skip & 4)) this.quad([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1]);
    if (!(skip & 8)) this.quad([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0]);
    if (!(skip & 16)) this.quad([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0]);
    if (!(skip & 32)) this.quad([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1]);
    if (!(skip & 2)) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
    if (!(skip & 1)) this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]);
    return this;
  }
  /* 沿任意轴的方木：a→b，截面 w(水平)×h(竖直) */
  beam(ax, ay, az, bx, by, bz, w, h = w, skip = 0) {
    const dx = bx - ax,
      dy = by - ay,
      dz = bz - az,
      L = Math.hypot(dx, dy, dz) || 1e-6;
    const ex = dx / L,
      ey = dy / L,
      ez = dz / L;
    let sx = ez,
      sy = 0,
      sz = -ex;
    let l = Math.hypot(sx, sz);
    if (l < 1e-4) {
      sx = 1;
      sz = 0;
      l = 1;
    }
    sx /= l;
    sz /= l; // 侧向
    const ux = ey * sz - ez * sy,
      uy = ez * sx - ex * sz,
      uz = ex * sy - ey * sx;
    const c = (t, a, b) => [
      ax + dx * t + (sx * a * w) / 2 + (ux * b * h) / 2,
      ay + dy * t + (sy * a * w) / 2 + (uy * b * h) / 2,
      az + dz * t + (sz * a * w) / 2 + (uz * b * h) / 2
    ];
    const A = [c(0, -1, -1), c(0, 1, -1), c(0, 1, 1), c(0, -1, 1)],
      B = [c(1, -1, -1), c(1, 1, -1), c(1, 1, 1), c(1, -1, 1)];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) & 3;
      if (!(skip & (1 << i))) this.quad(A[j], B[j], B[i], A[i]);
    }
    if (!(skip & 16)) this.quad(A[3], A[2], A[1], A[0]);
    if (!(skip & 32)) this.quad(B[0], B[1], B[2], B[3]);
    return this;
  }
  /* 圆柱/圆台 */
  cyl(x, y0, z, r0, y1, r1 = r0, n = 8, caps = 3) {
    const h = y1 - y0,
      ny = (r0 - r1) / (h || 1),
      pu = TAU * Math.max(r0, r1);
    let a = -1,
      b = -1;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * TAU,
        c = Math.cos(t),
        s = Math.sin(t);
      const gr = GRAIN[this.l0];
      const p = this.v(x + c * r0, y0, z + s * r0, c, ny, s, gr ? 0 : (i / n) * pu, gr ? (i / n) * pu : 0),
        q = this.v(x + c * r1, y1, z + s * r1, c, ny, s, gr ? h : (i / n) * pu, gr ? (i / n) * pu : h);
      if (i) {
        this.t(a, b, q);
        this.t(a, q, p);
      }
      a = p;
      b = q;
    }
    if (caps & 2 && r1 > 1e-4) this.disc(x, y1, z, r1, n, 1);
    if (caps & 1 && r0 > 1e-4) this.disc(x, y0, z, r0, n, -1);
    return this;
  }
  disc(x, y, z, r, n = 10, s = 1, rz = r) {
    const c = this.v(x, y, z, 0, s, 0, 0, 0);
    let f = -1;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * TAU,
        p = this.v(x + Math.cos(t) * r, y, z + Math.sin(t) * rz, 0, s, 0, Math.cos(t) * r, Math.sin(t) * rz);
      if (i) s > 0 ? this.t(c, p, f) : this.t(c, f, p);
      f = p;
    }
    return this;
  }
  /* 任意两点间的圆杆 */
  rod(a, b, r0, r1 = r0, n = 6, caps = 3) {
    return this.tube([a, b], [r0, r1], n, caps);
  }
  /* 沿折线扫掠的管子；r 可为数组或函数 */
  tube(pts, r, n = 6, caps = 3, squash = 1) {
    const k = pts.length;
    const R = i => (typeof r === 'number' ? r : r[Math.min(i, r.length - 1)]);
    let px = 0,
      py = 0,
      pz = 1,
      len = 0;
    const rows = [];
    for (let i = 0; i < k; i++) {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(k - 1, i + 1)];
      let tx = b[0] - a[0],
        ty = b[1] - a[1],
        tz = b[2] - a[2];
      const l = Math.hypot(tx, ty, tz) || 1;
      tx /= l;
      ty /= l;
      tz /= l;
      if (i === 0) {
        if (Math.abs(ty) > 0.9) {
          px = 1;
          py = 0;
          pz = 0;
        } else {
          px = 0;
          py = 1;
          pz = 0;
        }
      }
      let d = px * tx + py * ty + pz * tz;
      px -= d * tx;
      py -= d * ty;
      pz -= d * tz;
      const pl = Math.hypot(px, py, pz) || 1;
      px /= pl;
      py /= pl;
      pz /= pl;
      const qx = ty * pz - tz * py,
        qy = tz * px - tx * pz,
        qz = tx * py - ty * px;
      if (i) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
      const row = [],
        rr = R(i),
        gr = GRAIN[this.l0] || this.gu;
      for (let j = 0; j <= n; j++) {
        const t = (j / n) * TAU,
          c = Math.cos(t),
          s = Math.sin(t) * squash;
        const nx = px * c + qx * s,
          ny = py * c + qy * s,
          nz = pz * c + qz * s;
        const uu = (j / n) * TAU * rr;
        row.push(this.v(pts[i][0] + nx * rr, pts[i][1] + ny * rr, pts[i][2] + nz * rr, nx, ny, nz, gr ? len : uu, gr ? uu : len));
      }
      rows.push(row);
      if (i) {
        const q = rows[i - 1];
        for (let j = 0; j < n; j++) {
          this.t(q[j], q[j + 1], row[j + 1]);
          this.t(q[j], row[j + 1], row[j]);
        }
      }
      if (((i === 0 && caps & 1) || (i === k - 1 && caps & 2)) && rr > 1e-4) {
        const s = i === 0 ? -1 : 1,
          c = this.v(...pts[i], tx * s, ty * s, tz * s, 0, 0);
        let f = -1;
        for (let j = 0; j <= n; j++) {
          const t = (j / n) * TAU,
            cc = Math.cos(t),
            ss = Math.sin(t) * squash;
          const p = this.v(
            pts[i][0] + (px * cc + qx * ss) * rr,
            pts[i][1] + (py * cc + qy * ss) * rr,
            pts[i][2] + (pz * cc + qz * ss) * rr,
            tx * s,
            ty * s,
            tz * s,
            cc * rr,
            ss * rr
          );
          if (j) s > 0 ? this.t(c, f, p) : this.t(c, p, f);
          f = p;
        }
      }
    }
    return this;
  }
  /* 旋转体：prof=[[r,y],...] 自下而上 */
  lathe(prof, n = 12, x = 0, z = 0, sx = 1, sz = 1, a0 = 0, a1 = TAU) {
    const k = prof.length;
    let prev = null,
      len = 0;
    for (let i = 0; i < k; i++) {
      const a = prof[Math.max(0, i - 1)],
        b = prof[Math.min(k - 1, i + 1)];
      let ty = b[1] - a[1],
        tr = b[0] - a[0];
      const row = [];
      if (i) len += Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]);
      for (let j = 0; j <= n; j++) {
        const t = a0 + ((a1 - a0) * j) / n,
          c = Math.cos(t),
          s = Math.sin(t);
        row.push(
          this.v(x + c * prof[i][0] * sx, prof[i][1], z + s * prof[i][0] * sz, c * ty, -tr, s * ty, t * Math.max(prof[i][0], 0.02), len)
        );
      }
      if (prev)
        for (let j = 0; j < n; j++) {
          this.t(prev[j], row[j], row[j + 1]);
          this.t(prev[j], row[j + 1], prev[j + 1]);
        }
      prev = row;
    }
    return this;
  }
  /* 椭球 */
  ball(x, y, z, rx, ry = rx, rz = rx, nu = 10, nv = 7, v0 = 0, v1 = 1) {
    let prev = null;
    for (let i = 0; i <= nv; i++) {
      const p = (v0 + ((v1 - v0) * i) / nv) * PI,
        sp = Math.sin(p),
        cp = -Math.cos(p),
        row = [];
      for (let j = 0; j <= nu; j++) {
        const t = (j / nu) * TAU,
          c = Math.cos(t),
          s = Math.sin(t);
        row.push(this.v(x + rx * sp * c, y + ry * cp, z + rz * sp * s, (sp * c) / rx, cp / ry, (sp * s) / rz, (j / nu) * TAU * rx, p * ry));
      }
      if (prev)
        for (let j = 0; j < nu; j++) {
          this.t(prev[j], row[j], row[j + 1]);
          this.t(prev[j], row[j + 1], prev[j + 1]);
        }
      prev = row;
    }
    return this;
  }
  /* 放样：rings 为等点数的环，自动平滑法线。闭合环：out=true 外表面、false 内表面（与环的走向无关）；开放环：out 即翻面 */
  loft(rings, closed = true, caps = 0, out = false, uvf = null, bonef = null) {
    let flip = out;
    if (closed) {
      const r = rings[0].length > 2 ? rings[Math.min(1, rings.length - 1)] : rings[0],
        z = rings[rings.length - 1],
        a0 = [0, 0, 0],
        a1 = [0, 0, 0];
      let N0 = 0,
        N1 = 0,
        N2 = 0;
      const w = r.length;
      for (let i = 0; i < w; i++) {
        const p = r[i],
          q = r[(i + 1) % w];
        N0 += p[1] * q[2] - p[2] * q[1];
        N1 += p[2] * q[0] - p[0] * q[2];
        N2 += p[0] * q[1] - p[1] * q[0];
        for (let c = 0; c < 3; c++) {
          a0[c] += rings[0][i][c];
          a1[c] += z[i][c];
        }
      }
      const nat = N0 * (a1[0] - a0[0]) + N1 * (a1[1] - a0[1]) + N2 * (a1[2] - a0[2]) > 0;
      flip = out ? !nat : nat;
    }
    const k = rings.length,
      n = rings[0].length,
      s = flip ? -1 : 1,
      idx = [];
    let vl = 0;
    const at = (i, j) => rings[i][closed ? (j + n) % n : clamp(j, 0, n - 1)];
    for (let i = 0; i < k; i++) {
      const row = [];
      let ul = 0;
      if (i)
        vl += Math.hypot(rings[i][0][0] - rings[i - 1][0][0], rings[i][0][1] - rings[i - 1][0][1], rings[i][0][2] - rings[i - 1][0][2]);
      const m = closed ? n : n - 1;
      for (let j = 0; j <= m; j++) {
        const p = at(i, j),
          a = at(i, j - 1),
          b = at(i, j + 1),
          c = rings[Math.max(0, i - 1)][closed ? j % n : j],
          d = rings[Math.min(k - 1, i + 1)][closed ? j % n : j];
        const ux = b[0] - a[0],
          uy = b[1] - a[1],
          uz = b[2] - a[2],
          vx = d[0] - c[0],
          vy = d[1] - c[1],
          vz = d[2] - c[2];
        let nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx;
        if (nx * nx + ny * ny + nz * nz < 1e-14) {
          ny = i === 0 ? -1 : 1;
        }
        if (j) {
          const o = at(i, j - 1);
          ul += Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]);
        }
        if (bonef) bonef(i, j % n, p);
        const uv = uvf ? uvf(i, j, ul, vl, p) : null;
        row.push(this.v(p[0], p[1], p[2], nx * s, ny * s, nz * s, uv ? uv[0] : ul, uv ? uv[1] : vl));
      }
      idx.push(row);
      if (i)
        for (let j = 0; j < m; j++) {
          const a = idx[i - 1][j],
            b = idx[i - 1][j + 1],
            c = row[j + 1],
            d = row[j];
          flip ? (this.t(a, c, b), this.t(a, d, c)) : (this.t(a, b, c), this.t(a, c, d));
        }
    }
    const cap = (i, up) => {
      const r = rings[i];
      let cx = 0,
        cy = 0,
        cz = 0;
      for (const p of r) {
        cx += p[0];
        cy += p[1];
        cz += p[2];
      }
      cx /= n;
      cy /= n;
      cz /= n;
      const a = r[0],
        b = r[1];
      let nx = (a[1] - cy) * (b[2] - cz) - (a[2] - cz) * (b[1] - cy),
        ny = (a[2] - cz) * (b[0] - cx) - (a[0] - cx) * (b[2] - cz),
        nz = (a[0] - cx) * (b[1] - cy) - (a[1] - cy) * (b[0] - cx);
      const f = (up ? 1 : -1) * s;
      nx *= f;
      ny *= f;
      nz *= f;
      if (bonef) bonef(i, 0, r[0]);
      const c = this.v(cx, cy, cz, nx, ny, nz, 0, 0);
      let pv = -1;
      for (let j = 0; j <= n; j++) {
        const p = r[j % n];
        if (bonef) bonef(i, j % n, p);
        const q = this.v(p[0], p[1], p[2], nx, ny, nz, p[0] - cx, p[2] - cz);
        if (j) f > 0 ? this.t(c, pv, q) : this.t(c, q, pv);
        pv = q;
      }
    };
    if (caps & 1) cap(0, false);
    if (caps & 2) cap(k - 1, true);
    return this;
  }
  /* 参数曲面 fn(u,v)->[x,y,z]，双面可选 */
  surf(nu, nv, fn, two = false, uvs = [1, 1], flip = false) {
    const e = 1e-3,
      g = [];
    for (let i = 0; i <= nv; i++)
      for (let j = 0; j <= nu; j++) {
        const u = j / nu,
          v = i / nv,
          p = fn(u, v),
          a = fn(Math.min(1, u + e), v),
          b = fn(Math.max(0, u - e), v),
          c = fn(u, Math.min(1, v + e)),
          d = fn(u, Math.max(0, v - e));
        const ux = a[0] - b[0],
          uy = a[1] - b[1],
          uz = a[2] - b[2],
          vx = c[0] - d[0],
          vy = c[1] - d[1],
          vz = c[2] - d[2];
        g.push([p, uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx, u * uvs[0], v * uvs[1]]);
      }
    const put = s => {
      const base = this.nv;
      for (const q of g) this.v(q[0][0], q[0][1], q[0][2], q[1] * s, q[2] * s, q[3] * s, q[4], q[5]);
      const w = nu + 1;
      for (let i = 0; i < nv; i++)
        for (let j = 0; j < nu; j++) {
          const a = base + i * w + j,
            b = a + 1,
            c = b + w,
            d = a + w;
          s > 0 ? (this.t(a, b, c), this.t(a, c, d)) : (this.t(a, c, b), this.t(a, d, c));
        }
    };
    put(flip ? -1 : 1);
    if (two) put(flip ? 1 : -1);
    return this;
  }
  /* 把另一个 Geo 以当前变换并入；tint 可整体染色 */
  add(g, tint = null, keepL = true) {
    this._gv(g.nv);
    this._gi(g.ni);
    const m = this.m,
      b = this.nv,
      P = this.P,
      N = this.N;
    const tr = tint ? tint[0] : 1,
      tg = tint ? tint[1] : 1,
      tb = tint ? tint[2] : 1;
    for (let i = 0; i < g.nv; i++) {
      const p = i * 3,
        q = i * 4,
        o = (b + i) * 3,
        r = (b + i) * 4,
        x = g.P[p],
        y = g.P[p + 1],
        z = g.P[p + 2],
        a = g.N[q],
        c = g.N[q + 1],
        d = g.N[q + 2];
      P[o] = m[0] * x + m[3] * y + m[6] * z + m[9];
      P[o + 1] = m[1] * x + m[4] * y + m[7] * z + m[10];
      P[o + 2] = m[2] * x + m[5] * y + m[8] * z + m[11];
      const nx = m[0] * a + m[3] * c + m[6] * d,
        ny = m[1] * a + m[4] * c + m[7] * d,
        nz = m[2] * a + m[5] * c + m[8] * d,
        l = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
      N[r] = nx * l;
      N[r + 1] = ny * l;
      N[r + 2] = nz * l;
    }
    for (let i = 0, r = b * 4, n = g.nv * 4; i < n; i += 4, r += 4) {
      this.C[r] = Math.min(255, g.C[i] * tr);
      this.C[r + 1] = Math.min(255, g.C[i + 1] * tg);
      this.C[r + 2] = Math.min(255, g.C[i + 2] * tb);
      this.C[r + 3] = g.C[i + 3];
      this.L[r] = g.L[i];
      if (keepL) {
        this.L[r + 1] = g.L[i + 1];
        this.L[r + 2] = g.L[i + 2];
        this.L[r + 3] = g.L[i + 3];
      } else {
        this.L[r + 1] = this.l1;
        this.L[r + 2] = this.l2;
        this.L[r + 3] = this.l3;
      }
    }
    this.T.set(g.T.subarray(0, g.nv * 2), b * 2);
    for (let i = 0; i < g.ni; i++) this.I[this.ni + i] = g.I[i] + b;
    this.nv += g.nv;
    this.ni += g.ni;
    return this;
  }
  /* 转成 three 的 BufferGeometry */
  toBuffer(inst = false) {
    const G = inst ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(),
      n = this.nv;
    G.setAttribute('position', new THREE.BufferAttribute(this.P.slice(0, n * 3), 3));
    G.setAttribute('aN', new THREE.BufferAttribute(this.N.slice(0, n * 4), 4, true));
    G.setAttribute('aC', new THREE.BufferAttribute(this.C.slice(0, n * 4), 4, true));
    G.setAttribute('aT', new THREE.BufferAttribute(this.T.slice(0, n * 2), 2));
    G.setAttribute('aL', new THREE.BufferAttribute(this.L.slice(0, n * 4), 4, false));
    G.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(this.I.subarray(0, this.ni)) : this.I.slice(0, this.ni), 1));
    return G;
  }
  bbox() {
    const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (let i = 0; i < this.nv; i++)
      for (let k = 0; k < 3; k++) {
        const v = this.P[i * 3 + k];
        if (v < b[k]) b[k] = v;
        if (v > b[k + 3]) b[k + 3] = v;
      }
    return b;
  }
}
/* 折线/样条工具 */
function catmull(pts, per = 8, closed = false) {
  const out = [],
    n = pts.length,
    d = pts[0].length;
  const at = i => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1),
      b = at(i),
      c = at(i + 1),
      e = at(i + 2);
    for (let k = 0; k < per; k++) {
      const t = k / per,
        t2 = t * t,
        t3 = t2 * t,
        q = [];
      for (let j = 0; j < d; j++)
        q.push(
          0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t3)
        );
      out.push(q);
    }
  }
  if (!closed) out.push(pts[n - 1].slice());
  return out;
}
/* 以弧长为参数的平面曲线（x,z），支持投影、偏移、切线 */
class Path {
  constructor(pts, step = 0.5) {
    let acc = 0;
    const S = [0];
    for (let i = 1; i < pts.length; i++) {
      acc += hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      S.push(acc);
    }
    this.len = acc;
    this.n = Math.max(2, Math.ceil(acc / step) + 1);
    this.ds = acc / (this.n - 1);
    this.x = new Float32Array(this.n);
    this.z = new Float32Array(this.n);
    this.tx = new Float32Array(this.n);
    this.tz = new Float32Array(this.n);
    let k = 0;
    for (let i = 0; i < this.n; i++) {
      const s = Math.min(acc, i * this.ds);
      while (k < S.length - 2 && S[k + 1] < s) k++;
      const t = (s - S[k]) / (S[k + 1] - S[k] || 1);
      this.x[i] = lerp(pts[k][0], pts[k + 1][0], t);
      this.z[i] = lerp(pts[k][1], pts[k + 1][1], t);
    }
    for (let i = 0; i < this.n; i++) {
      const a = Math.max(0, i - 2),
        b = Math.min(this.n - 1, i + 2);
      let dx = this.x[b] - this.x[a],
        dz = this.z[b] - this.z[a];
      const l = hypot(dx, dz) || 1;
      this.tx[i] = dx / l;
      this.tz[i] = dz / l;
    }
  }
  /* o 为右侧偏移（沿行进方向的右手边） */
  at(s, o = 0, out = [0, 0, 0, 0]) {
    let f = clamp(s / this.ds, 0, this.n - 1.0001);
    const i = Math.floor(f);
    f -= i;
    let tx = lerp(this.tx[i], this.tx[i + 1], f),
      tz = lerp(this.tz[i], this.tz[i + 1], f);
    const l = hypot(tx, tz) || 1;
    tx /= l;
    tz /= l;
    const ex = s < 0 ? s : s > this.len ? s - this.len : 0;
    out[0] = lerp(this.x[i], this.x[i + 1], f) - tz * o + tx * ex;
    out[1] = lerp(this.z[i], this.z[i + 1], f) + tx * o + tz * ex;
    out[2] = tx;
    out[3] = tz;
    return out;
  }
  /* 在 [s0-w, s0+w] 内找最近点，返回 [s, 右偏移] */
  proj(x, z, s0 = -1, w = 1e9) {
    let a = 0,
      b = this.n - 1;
    if (s0 >= 0) {
      a = clamp(Math.floor((s0 - w) / this.ds), 0, b);
      b = clamp(Math.ceil((s0 + w) / this.ds), 0, b);
    }
    let bi = a,
      bd = 1e18;
    for (let i = a; i <= b; i++) {
      const dx = x - this.x[i],
        dz = z - this.z[i],
        d = dx * dx + dz * dz;
      if (d < bd) {
        bd = d;
        bi = i;
      }
    }
    const dx = x - this.x[bi],
      dz = z - this.z[bi];
    return [bi * this.ds + dx * this.tx[bi] + dz * this.tz[bi], -dx * this.tz[bi] + dz * this.tx[bi]];
  }
}
