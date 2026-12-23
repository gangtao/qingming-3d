/* ============================================================
 * 20-crowd  行人、牲口、车轿的避让
 *   每个“行动体”由一到数个圆组成：空手的人 1 个，挑担的人 3 个，牛车、驼队更多，
 *   后面的车或牲口沿头一个走过的脚印跟着走（Crumb）。
 *   行人：先看前方几米，在能走的宽度里挑一条最空的道（超越、绕开、给车让路），
 *         再用互惠避让（ORCA 半平面）求不相撞的速度，桥上、门洞、十字街自动放慢；
 *   车马：守自己的道直走，前面有人有车就减速停下；路口、门洞、窄桥轮流过；
 *   落步：逐个试摆，新位置若与任何圆或障碍相碰，就减步、侧滑或原地等，绝不叠进去。
 *   固定步长 1/30 秒，画面在两步之间插值。
 * ============================================================ */
const Crowd = { dt: 1 / 30, time: 0, bodies: [], live: [], tick: 0, ready: false, pre: [], backs: 0 }; // pre：每步先跑的（纤夫、惊马、船）
const wrapA = a => {
  while (a > PI) a -= TAU;
  while (a < -PI) a += TAU;
  return a;
};
const RAND = new RNG(99173);

/* ---------- 动体圆的登记表与两米格网 ---------- */
const CG = {
  s: 2,
  x0: -330,
  z0: -90,
  nx: 332,
  nz: 82,
  cap: 4096,
  n: 0,
  init() {
    const c = this.cap;
    this.head = new Int32Array(this.nx * this.nz).fill(-1);
    this.X = new Float64Array(c);
    this.Z = new Float64Array(c);
    this.VX = new Float32Array(c);
    this.VZ = new Float32Array(c);
    this.R = new Float32Array(c);
    this.B = new Int32Array(c).fill(-1);
    this.nt = new Int32Array(c).fill(-1);
    this.pv = new Int32Array(c).fill(-1);
    this.cell = new Int32Array(c).fill(-1);
    this.n = 0;
  },
  ci(x) {
    const i = Math.floor((x - this.x0) / this.s);
    return i < 0 ? 0 : i >= this.nx ? this.nx - 1 : i;
  },
  cj(z) {
    const j = Math.floor((z - this.z0) / this.s);
    return j < 0 ? 0 : j >= this.nz ? this.nz - 1 : j;
  },
  unlink(k) {
    const c = this.cell[k];
    if (c < 0) return;
    const p = this.pv[k],
      n = this.nt[k];
    if (p >= 0) this.nt[p] = n;
    else this.head[c] = n;
    if (n >= 0) this.pv[n] = p;
    this.cell[k] = -1;
    this.VX[k] = this.VZ[k] = 0;
  },
  put(k, x, z) {
    this.X[k] = x;
    this.Z[k] = z;
    const c = this.cj(z) * this.nx + this.ci(x);
    if (c === this.cell[k]) return;
    const vx = this.VX[k],
      vz = this.VZ[k];
    this.unlink(k);
    this.VX[k] = vx;
    this.VZ[k] = vz;
    const h = this.head[c];
    this.nt[k] = h;
    this.pv[k] = -1;
    if (h >= 0) this.pv[h] = k;
    this.head[c] = k;
    this.cell[k] = c;
  },
  alloc(b, r) {
    const k = this.n++;
    if (k >= this.cap) throw new Error('圆太多');
    this.B[k] = b;
    this.R[k] = r + 0.01;
    return k;
  } // 半径留一厘米余量
};

/* ---------- 静态障碍：半米格网存净距，近处再做精确计算 ---------- */
const SDF = {
  s: 0.5,
  x0: -324,
  z0: -76,
  W: 648,
  D: 140,
  a: null,
  w: null,
  bk: null,
  build() {
    const s = this.s;
    this.nx = Math.round(this.W / s) + 1;
    this.nz = Math.round(this.D / s) + 1;
    const n = this.nx * this.nz,
      A = (this.a = new Float32Array(n).fill(4));
    this.bx = Math.ceil(this.W / 2) + 1;
    this.bz = Math.ceil(this.D / 2) + 1;
    const bk = (this.bk = new Array(this.bx * this.bz)),
      nn = [0, 0],
      cx = (v, m) => clamp(v, 0, m - 1);
    for (const o of Obst.list) {
      const R = o.r + 2.6,
        i0 = cx(Math.floor((o.x - R - this.x0) / s), this.nx),
        i1 = cx(Math.ceil((o.x + R - this.x0) / s), this.nx),
        j0 = cx(Math.floor((o.z - R - this.z0) / s), this.nz),
        j1 = cx(Math.ceil((o.z + R - this.z0) / s), this.nz);
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const d = obstDist(o, this.x0 + i * s, this.z0 + j * s, nn),
            k = j * this.nx + i;
          if (d < A[k]) A[k] = d;
        }
      const Q = o.r + 1.6;
      for (let j = cx(Math.floor((o.z - Q - this.z0) / 2), this.bz); j <= cx(Math.floor((o.z + Q - this.z0) / 2), this.bz); j++)
        for (let i = cx(Math.floor((o.x - Q - this.x0) / 2), this.bx); i <= cx(Math.floor((o.x + Q - this.x0) / 2), this.bx); i++) {
          const k = j * this.bx + i;
          (bk[k] || (bk[k] = [])).push(o);
        }
    }
    // 水边也是障碍，桥面除外
    const W = (this.w = new Float32Array(n).fill(4));
    for (let j = 0; j < this.nz; j++)
      for (let i = 0; i < this.nx; i++) W[j * this.nx + i] = Math.min(4, this.water(this.x0 + i * s, this.z0 + j * s));
  },
  water(x, z) {
    if (x > -75 && x < 180) {
      const [a, b] = RB.local(x, z);
      if (Math.abs(b) < RB.hw + 0.7 && Math.abs(a) < RB.half + 1) return 4;
      return riverSD(x, z) - 0.35;
    }
    if (x < -140 && x > -172) {
      if (Math.abs(x - FB.x) < FB.hx + 2 && Math.abs(z - FB.z) < FB.hz + 0.3) return 4;
      return moatSD(x, z) - 0.25;
    }
    if (x > 200) {
      if (Math.abs(x - SB.x) < SB.hx + 1.4 && Math.abs(z - SB.z) < SB.hz) return 4;
      return brookSD(x, z) - 0.15;
    }
    return 4;
  },
  smp(A, x, z) {
    const fx = (x - this.x0) / this.s,
      fz = (z - this.z0) / this.s;
    if (fx < 0 || fz < 0 || fx >= this.nx - 1 || fz >= this.nz - 1) return 4;
    const i = fx | 0,
      j = fz | 0,
      u = fx - i,
      v = fz - j,
      k = j * this.nx + i;
    return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + this.nx] * (1 - u) + A[k + this.nx + 1] * u) * v;
  },
  /* 到最近障碍的净距；n 返回外法线。r 为自身半径，远处直接返回 4 */
  dist(x, z, r, n) {
    const w = this.smp(this.w, x, z),
      g = this.smp(this.a, x, z);
    let d = 4;
    n[0] = 0;
    n[1] = 0;
    if (g < r + 1.4) {
      const i = clamp(Math.floor((x - this.x0) / 2), 0, this.bx - 1),
        j = clamp(Math.floor((z - this.z0) / 2), 0, this.bz - 1),
        L = this.bk[j * this.bx + i];
      if (L)
        for (let k = 0; k < L.length; k++) {
          const e = obstDist(L[k], x, z, _on);
          if (e < d) {
            d = e;
            n[0] = _on[0];
            n[1] = _on[1];
          }
        }
    }
    if (w < d && w < 2.5) {
      d = w;
      const e = 0.25,
        gx = this.smp(this.w, x + e, z) - this.smp(this.w, x - e, z),
        gz = this.smp(this.w, x, z + e) - this.smp(this.w, x, z - e),
        l = Math.sqrt(gx * gx + gz * gz) || 1;
      n[0] = gx / l;
      n[1] = gz / l;
    }
    return d;
  }
};
const _on = [0, 0],
  _sn = [0, 0],
  _on2 = [0, 0];

/* ---------- 路线：中线 + 每处的可走范围 ---------- */
const Routes = { list: [], by: {} };
/* 小路两边的草边也能踩：比画出来的路面多让出这些米 */
const VERGE = { country: 0.6, donkey: 0.45, tomb: 0.5, wnorth: 1.2, farw: 0.7, quay: 0.3, temple: 0.5 };
/* 取某条路上两点之间的一段（按离给定点最近的位置截取，可反向） */
function leg(name, from, to) {
  const c = leg.c[name] || (leg.c[name] = new Path(catmull(ROADS[name], 8), 0.5));
  const a = from ? c.proj(from[0], from[1])[0] : 0,
    b = to ? c.proj(to[0], to[1])[0] : c.len,
    n = Math.max(2, Math.round(Math.abs(b - a))),
    o = [];
  for (let i = 0; i <= n; i++) {
    const p = c.at(lerp(a, b, i / n));
    o.push([p[0], p[1], ROAD_HW[name] + (VERGE[name] || 0)]);
  }
  return o;
}
leg.c = {};
/* 连接几段：接头两边各削掉 trim 米，用一段贝塞尔弯接起来，再稍作平滑 */
function joinLegs(legs) {
  let P = null;
  for (const L0 of legs) {
    let L = L0.slice();
    const t = L0.trim === undefined ? 3 : L0.trim;
    if (!P) {
      P = L;
      P.t = L0.trimEnd === undefined ? t : L0.trimEnd;
      continue;
    }
    const te = P.t;
    if (te) P.length = Math.max(3, P.length - te);
    if (t) L = L.slice(Math.min(L.length - 3, t));
    const A = P[P.length - 1],
      A0 = P[P.length - 3],
      B = L[0],
      B1 = L[2],
      n1 = hypot(A[0] - A0[0], A[1] - A0[1]) || 1,
      n2 = hypot(B1[0] - B[0], B1[1] - B[1]) || 1,
      ta = [(A[0] - A0[0]) / n1, (A[1] - A0[1]) / n1],
      tb = [(B1[0] - B[0]) / n2, (B1[1] - B[1]) / n2],
      d = hypot(B[0] - A[0], B[1] - A[1]),
      ph = Math.acos(clamp(ta[0] * tb[0] + ta[1] * tb[1], -1, 1)),
      k = ph < 0.1 ? d / 3 : ((2 / 3) * Math.tan(ph / 4) * d) / Math.sin(ph / 2),
      m = Math.max(1, Math.round(d * 1.25));
    for (let i = 1; i < m; i++) {
      const u = i / m,
        v = 1 - u,
        a = v * v * v,
        b = 3 * v * v * u,
        c = 3 * v * u * u,
        e = u * u * u;
      P.push([
        a * A[0] + b * (A[0] + ta[0] * k) + c * (B[0] - tb[0] * k) + e * B[0],
        a * A[1] + b * (A[1] + ta[1] * k) + c * (B[1] - tb[1] * k) + e * B[1],
        lerp(A[2], B[2], u)
      ]);
    }
    P = P.concat(L);
    P.t = L0.trimEnd === undefined ? (L0.trim === undefined ? 3 : L0.trim) : L0.trimEnd;
  }
  for (let k = 0; k < 4; k++) {
    const Q = P.map(p => p.slice());
    for (let i = 1; i < P.length - 1; i++) for (let c = 0; c < 3; c++) Q[i][c] = P[i][c] * 0.5 + (P[i - 1][c] + P[i + 1][c]) * 0.25;
    P = Q;
  }
  return P;
}
function mkRoute(name, pts, o = {}) {
  const path = new Path(pts, 0.5),
    n = path.n,
    F = () => new Float32Array(n),
    hw = F(),
    lo = F(),
    hi = F(),
    lv = F(),
    hv = F(),
    sp = F();
  {
    let k = 0;
    const acc = [0];
    for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    for (let i = 0; i < n; i++) {
      const s = i * path.ds;
      while (k < pts.length - 2 && acc[k + 1] < s) k++;
      const t = clamp((s - acc[k]) / (acc[k + 1] - acc[k] || 1), 0, 1);
      hw[i] = lerp(pts[k][2], pts[k + 1][2], t);
    }
  }
  const q = [0, 0],
    scan = (need, L, H) => {
      // 逐点横扫，挑离路心近又宽的一段空当
      for (let i = 0; i < n; i++) {
        const w = hw[i],
          x = path.x[i],
          z = path.z[i],
          rx = -path.tz[i],
          rz = path.tx[i],
          st = 0.15,
          m = Math.floor(w / st);
        let best = null,
          a = null;
        for (let k = -m; k <= m + 1; k++) {
          const o1 = k * st,
            ok = k <= m && SDF.dist(x + rx * o1, z + rz * o1, need, q) > need;
          if (ok && a === null) a = o1;
          if (!ok && a !== null) {
            const b = o1 - st,
              sc = Math.min(3, b - a) - Math.max(0, a, -b) * 1.2 - Math.abs(a + b) * 0.06;
            if (!best || sc > best[2] + 1e-6) best = [a, b, sc];
            a = null;
          }
        }
        if (!best) best = [0, 0, 0];
        L[i] = best[0];
        H[i] = best[1];
      }
      const a = L.slice(),
        b = H.slice(),
        W = 3;
      for (let i = 0; i < n; i++) {
        let l = -99,
          h = 99;
        for (let k = -W; k <= W; k++) {
          const j = clamp(i + k, 0, n - 1);
          l = Math.max(l, a[j]);
          h = Math.min(h, b[j]);
        }
        if (l > h) l = h = (a[i] + b[i]) / 2;
        L[i] = l;
        H[i] = h;
      }
    }; // 前后各看一米半取最窄处
  scan(0.36, lo, hi);
  scan(1.08, lv, hv);
  const cv = F();
  {
    const c = F();
    for (let i = 0; i < n; i++) c[i] = hv[i] - lv[i] >= 3.32 ? clamp(0, lv[i] + 1.66, hv[i] - 1.66) : (lv[i] + hv[i]) / 2;
    for (let i = 0; i < n; i++) {
      let t = 0,
        w = 0;
      for (let k = -6; k <= 6; k++) {
        const j = i + k;
        if (j < 0 || j >= n) continue;
        const e = 7 - Math.abs(k);
        t += c[j] * e;
        w += e;
      }
      cv[i] = clamp(t / w, lv[i], hv[i]);
    }
  }
  for (let i = 0; i < n; i++) {
    const x = path.x[i],
      z = path.z[i];
    let f = 1;
    const [a, b] = RB.local(x, z);
    if (Math.abs(b) < 6 && Math.abs(a) < RB.half + 6) f = lerp(0.62, 1, sstep(RB.half - 2, RB.half + 6, Math.abs(a)));
    const [ga, gb] = GT.local(x, z);
    if (Math.abs(gb) < 6 && Math.abs(ga) < 14) f = Math.min(f, lerp(0.66, 1, sstep(8, 14, Math.abs(ga))));
    f = Math.min(f, lerp(0.8, 1, sstep(6, 12, hypot(x + 238.5, z - 7.4))));
    if (Math.abs(x - FB.x) < 12 && Math.abs(z - FB.z) < 8) f = Math.min(f, 0.84);
    sp[i] = f;
  }
  let door = -9; // 进门洞处的里程
  for (let i = 0; i < n && door < 0; i++) {
    const [a, b] = GT.local(path.x[i], path.z[i]);
    if (a > -GT.ht - 2.9 && a < GT.ht + 0.8 && Math.abs(b) < 4) door = i * path.ds; // 城里一侧人多，口子外头再让出两米
  }
  const r = Object.assign({ name, path, hw, lo, hi, lv, hv, cv, sp, len: path.len, closed: false, door, zones: zonePass(name, path) }, o);
  bakeLanes(r);
  bakeWalk(r);
  Routes.list.push(r);
  Routes.by[name] = r;
  return r;
}
/* 一条路正反两个方向 */
function twoWay(name, legs, o) {
  const P = joinLegs(legs);
  mkRoute(name + '>', P, o);
  mkRoute(name + '<', P.slice().reverse(), o);
}
/* 来回溜达的环：去程、回程各靠一边，两端绕半圈 */
function loopRoute(name, legs, o) {
  const P = joinLegs(legs),
    e = 0.9,
    T = new Path(P, 1),
    A = [],
    B = [],
    w = s => {
      let bd = 1e9,
        h = 3;
      const p = T.at(s);
      for (const q of P) {
        const d = hypot(q[0] - p[0], q[1] - p[1]);
        if (d < bd) {
          bd = d;
          h = q[2];
        }
      }
      return h;
    };
  for (let s = 0; s <= T.len + 0.01; s += 1) {
    const p = T.at(s, e),
      q = T.at(T.len - s, -e);
    A.push([p[0], p[1], w(s) - e]);
    B.push([q[0], q[1], w(T.len - s) - e]);
  }
  const arc = (s, dir) => {
    const c = T.at(s),
      O = [],
      tx = c[2] * dir,
      tz = c[3] * dir,
      rx = -tz,
      rz = tx;
    for (let i = 1; i < 6; i++) {
      const a = (i / 6) * PI;
      O.push([c[0] + (rx * Math.cos(a) + tx * Math.sin(a)) * e, c[1] + (rz * Math.cos(a) + tz * Math.sin(a)) * e, w(s) - e]);
    }
    return O;
  };
  const L = A.concat(arc(T.len, 1), B, arc(0, -1));
  L.push(L[0].slice());
  return mkRoute(name, L, Object.assign({ closed: true, loop: true }, o));
}

/* ---------- ORCA：二维线性规划求速度 ---------- */
const OL = { x: new Float64Array(64), z: new Float64Array(64), dx: new Float64Array(64), dz: new Float64Array(64), n: 0, rx: 0, rz: 0 };
const PL = { x: new Float64Array(64), z: new Float64Array(64), dx: new Float64Array(64), dz: new Float64Array(64) };
function lp1(L, i, rad, ox, oz, dirOpt) {
  const px = L.x[i],
    pz = L.z[i],
    dx = L.dx[i],
    dz = L.dz[i],
    dot = px * dx + pz * dz,
    disc = dot * dot + rad * rad - (px * px + pz * pz);
  if (disc < 0) return false;
  const sq = Math.sqrt(disc);
  let tl = -dot - sq,
    tr = -dot + sq;
  for (let j = 0; j < i; j++) {
    const den = dx * L.dz[j] - dz * L.dx[j],
      num = L.dx[j] * (pz - L.z[j]) - L.dz[j] * (px - L.x[j]);
    if (Math.abs(den) <= 1e-7) {
      if (num < 0) return false;
      continue;
    }
    const t = num / den;
    if (den >= 0) {
      if (t < tr) tr = t;
    } else if (t > tl) tl = t;
    if (tl > tr) return false;
  }
  let t;
  if (dirOpt) t = ox * dx + oz * dz > 0 ? tr : tl;
  else {
    t = dx * (ox - px) + dz * (oz - pz);
    t = t < tl ? tl : t > tr ? tr : t;
  }
  OL.rx = px + t * dx;
  OL.rz = pz + t * dz;
  return true;
}
function lp2(L, n, rad, ox, oz, dirOpt) {
  if (dirOpt) {
    OL.rx = ox * rad;
    OL.rz = oz * rad;
  } else {
    const q = ox * ox + oz * oz;
    if (q > rad * rad) {
      const k = rad / Math.sqrt(q);
      OL.rx = ox * k;
      OL.rz = oz * k;
    } else {
      OL.rx = ox;
      OL.rz = oz;
    }
  }
  for (let i = 0; i < n; i++)
    if (L.dx[i] * (L.z[i] - OL.rz) - L.dz[i] * (L.x[i] - OL.rx) > 0) {
      const tx = OL.rx,
        tz = OL.rz;
      if (!lp1(L, i, rad, ox, oz, dirOpt)) {
        OL.rx = tx;
        OL.rz = tz;
        return i;
      }
    }
  return n;
}
/* 无解时退一步：障碍线照守，对人的线取“最大违背最小” */
function lp3(n, no, begin, rad) {
  let dist = 0;
  for (let i = begin; i < n; i++) {
    if (OL.dx[i] * (OL.z[i] - OL.rz) - OL.dz[i] * (OL.x[i] - OL.rx) <= dist) continue;
    let m = 0;
    for (let j = 0; j < no; j++) {
      PL.x[m] = OL.x[j];
      PL.z[m] = OL.z[j];
      PL.dx[m] = OL.dx[j];
      PL.dz[m++] = OL.dz[j];
    }
    for (let j = no; j < i; j++) {
      const det = OL.dx[i] * OL.dz[j] - OL.dz[i] * OL.dx[j];
      let px, pz;
      if (Math.abs(det) <= 1e-7) {
        if (OL.dx[i] * OL.dx[j] + OL.dz[i] * OL.dz[j] > 0) continue;
        px = 0.5 * (OL.x[i] + OL.x[j]);
        pz = 0.5 * (OL.z[i] + OL.z[j]);
      } else {
        const t = (OL.dx[j] * (OL.z[i] - OL.z[j]) - OL.dz[j] * (OL.x[i] - OL.x[j])) / det;
        px = OL.x[i] + t * OL.dx[i];
        pz = OL.z[i] + t * OL.dz[i];
      }
      const ex = OL.dx[j] - OL.dx[i],
        ez = OL.dz[j] - OL.dz[i],
        l = Math.sqrt(ex * ex + ez * ez) || 1;
      PL.x[m] = px;
      PL.z[m] = pz;
      PL.dx[m] = ex / l;
      PL.dz[m++] = ez / l;
    }
    const tx = OL.rx,
      tz = OL.rz;
    if (lp2(PL, m, rad, -OL.dz[i], OL.dx[i], true) < m) {
      OL.rx = tx;
      OL.rz = tz;
    }
    dist = OL.dx[i] * (OL.z[i] - OL.rz) - OL.dz[i] * (OL.x[i] - OL.rx);
  }
}
/* 加一条对动体的半平面；w 为我方承担的那一份 */
function orcaAdd(px, pz, vx, vz, ox, oz, R, itau, w) {
  if (OL.n >= 60) return;
  const rx = vx - ox,
    rz = vz - oz,
    d2 = px * px + pz * pz,
    R2 = R * R;
  let dx, dz, ux, uz;
  if (d2 > R2) {
    const wx = rx - itau * px,
      wz = rz - itau * pz,
      w2 = wx * wx + wz * wz,
      dt = wx * px + wz * pz;
    if (dt < 0 && dt * dt > R2 * w2) {
      const wl = Math.sqrt(w2) || 1e-6,
        nx = wx / wl,
        nz = wz / wl;
      dx = nz;
      dz = -nx;
      const k = R * itau - wl;
      ux = k * nx;
      uz = k * nz;
    } else {
      const lg = Math.sqrt(d2 - R2);
      if (px * wz - pz * wx > 0) {
        dx = (px * lg - pz * R) / d2;
        dz = (px * R + pz * lg) / d2;
      } else {
        dx = -(px * lg + pz * R) / d2;
        dz = -(-px * R + pz * lg) / d2;
      }
      const k = rx * dx + rz * dz;
      ux = k * dx - rx;
      uz = k * dz - rz;
    }
  } else {
    const it = 6,
      wx = rx - it * px,
      wz = rz - it * pz,
      wl = Math.sqrt(wx * wx + wz * wz) || 1e-6,
      nx = wx / wl,
      nz = wz / wl;
    dx = nz;
    dz = -nx;
    const k = R * it - wl;
    ux = k * nx;
    uz = k * nz;
  }
  const i = OL.n++;
  OL.x[i] = vx + w * ux;
  OL.z[i] = vz + w * uz;
  OL.dx[i] = dx;
  OL.dz[i] = dz;
}

/* ---------- 行动体 ----------
 * segs[0] 是带头的一节，后面各节沿它的脚印走，D 为离头节的路程，e 为朝向取样距离；
 * 每节 circ: [[横, 纵, 半径]…]；parts（人、牲口、车）由 21-traffic 挂上去画 */
const CRUMB = 0.12;
class Mover {
  constructor(o) {
    Object.assign(
      this,
      {
        kind: 'walker',
        x: 0,
        z: 0,
        yaw: 0,
        y: 0,
        vx: 0,
        vz: 0,
        v: 0,
        v0: 1.1,
        hol: true,
        turn: 3.2,
        give: 0.5,
        off: 0.5,
        route: null,
        s: 0,
        wait: 0,
        stuck: 0,
        vs: 0,
        mph: 0,
        bph: 0,
        dm: 0,
        db: 0,
        dd: 0,
        jam: 0,
        clrT: 0,
        by: -1,
        parts: [],
        dg: 0,
        dgT: 0,
        alt: 0,
        altT: 0,
        dist: 0,
        gen: 0,
        live: false,
        want: 0,
        tx: 0,
        tz: 1,
        co: 0,
        F: 0.3,
        moving: 0
      },
      o
    );
    this.veh = !this.hol;
    this.zin = [];
    if (!this.segs) this.segs = [{ D: 0, circ: o.circ || [[0, 0, 0.27]] }];
    this.id = Crowd.bodies.length;
    Crowd.bodies.push(this);
    this.hw = 0;
    this.R = 0;
    const C = [];
    this.segs.forEach((g, j) => {
      Object.assign(g, { x: 0, z: 0, yaw: 0, px: 0, pz: 0, pyaw: 0, tx: 0, tz: 0, tyaw: 0, y: 0, py: 0 });
      if (g.e === undefined) g.e = Math.min(g.D, 1.2);
      for (const c of g.circ) {
        C.push([j, c[0], c[1], c[2]]);
        this.hw = Math.max(this.hw, Math.abs(c[0]) + c[2]);
        if (!j) {
          this.R = Math.max(this.R, hypot(c[0], c[1]) + c[2]);
          this.F = Math.max(this.F, c[1] + c[2]);
        }
      }
    });
    this.n = C.length;
    this.cj = C.map(c => c[0]);
    this.cx = C.map(c => c[1]);
    this.cz = C.map(c => c[2]);
    this.r0 = C.map(c => c[3]);
    this.sq = 0;
    this.ck = C.map(c => CG.alloc(this.id, c[3]));
    this.n0 = this.segs[0].circ.length;
    this.nx = new Float64Array(this.n);
    this.nz = new Float64Array(this.n);
    this.tail = this.segs[this.segs.length - 1].D;
    this.chain = this.segs.length > 1;
    if (this.chain) {
      this.cn = Math.ceil(this.tail / CRUMB) + 6;
      this.kx = new Float64Array(this.cn);
      this.kz = new Float64Array(this.cn);
      this.kh = 0;
    }
  }
  /* 脚印上离头节 D 米处 */
  crumb(D, x, z, out) {
    const n = this.cn;
    let i = this.kh;
    const ax = this.kx[i],
      az = this.kz[i],
      l0 = Math.sqrt((x - ax) * (x - ax) + (z - az) * (z - az));
    if (D <= l0) {
      const t = l0 > 1e-6 ? D / l0 : 0;
      out[0] = lerp(x, ax, t);
      out[1] = lerp(z, az, t);
      return out;
    }
    const f = (D - l0) / CRUMB,
      k = Math.min(n - 2, Math.floor(f)),
      t = Math.min(1, f - k),
      a = (i + k) % n,
      b = (i + k + 1) % n;
    out[0] = lerp(this.kx[a], this.kx[b], t);
    out[1] = lerp(this.kz[a], this.kz[b], t);
    return out;
  }
  /* 试摆：头节在 (x,z,yaw)，算出各节与各圆的位置 */
  place(x, z, yaw) {
    const S = this.segs;
    S[0].tx = x;
    S[0].tz = z;
    S[0].tyaw = yaw;
    for (let j = 1; j < S.length; j++) {
      const g = S[j];
      this.crumb(g.D, x, z, _ca);
      this.crumb(g.D - g.e, x, z, _cb);
      g.tx = _ca[0];
      g.tz = _ca[1];
      g.tyaw = Math.atan2(_cb[0] - _ca[0], _cb[1] - _ca[1]);
    }
    for (let i = 0; i < this.n; i++) {
      const g = S[this.cj[i]],
        s = Math.sin(g.tyaw),
        c = Math.cos(g.tyaw),
        a = this.cx[i],
        b = this.cz[i];
      this.nx[i] = g.tx + a * c + b * s;
      this.nz[i] = g.tz - a * s + b * c;
    }
  }
  /* 落定 */
  commit(dt) {
    const C = this.ck,
      S = this.segs,
      k = dt ? 1 / dt : 0;
    for (let i = 0; i < C.length; i++) {
      const q = C[i];
      CG.VX[q] = (this.nx[i] - CG.X[q]) * k;
      CG.VZ[q] = (this.nz[i] - CG.Z[q]) * k;
      CG.put(q, this.nx[i], this.nz[i]);
    }
    for (let j = 0; j < S.length; j++) {
      const g = S[j];
      g.x = g.tx;
      g.z = g.tz;
      g.yaw = g.tyaw;
    }
    this.x = S[0].x;
    this.z = S[0].z;
    this.yaw = S[0].yaw;
    if (this.chain) {
      for (let q = 0; q < 9; q++) {
        const i = this.kh,
          dx = this.x - this.kx[i],
          dz = this.z - this.kz[i],
          l = Math.sqrt(dx * dx + dz * dz);
        if (l < CRUMB) break;
        const j = (i - 1 + this.cn) % this.cn;
        this.kx[j] = this.kx[i] + (dx / l) * CRUMB;
        this.kz[j] = this.kz[i] + (dz / l) * CRUMB;
        this.kh = j;
      }
    }
  }
  still() {
    const C = this.ck;
    for (let i = 0; i < C.length; i++) CG.VX[C[i]] = CG.VZ[C[i]] = 0;
  }
  /* 试摆的位置是否干净：与旁人、障碍都不相碰才行；原有的极小重叠只许变松 */
  ok() {
    const C = this.ck,
      me = this.id,
      veh = this.veh;
    for (let i = 0; i < C.length; i++) {
      const hy = this.segs[this.cj[i]].tyaw,
        hx = Math.sin(hy),
        hz = Math.cos(hy),
        k = C[i],
        x = this.nx[i],
        z = this.nz[i],
        r = CG.R[k],
        ox = CG.X[k],
        oz = CG.Z[k],
        on = CG.cell[k] >= 0,
        rs = i === 0 && this.chain ? Math.max(r, this.hw + 0.03) : r;
      if (SDF.smp(SDF.a, x, z) < rs + 0.42 || SDF.smp(SDF.w, x, z) < rs) {
        const d = SDF.dist(x, z, rs, _sn);
        if (d < rs) {
          if (!on) return false;
          const e = SDF.dist(ox, oz, rs, _on2);
          if (d < e - 1e-6 && (d < rs - 0.007 || e - d > 0.15 * Math.sqrt((x - ox) * (x - ox) + (z - oz) * (z - oz)))) return false;
        }
      }
      const i0 = CG.ci(x - r - 1.05),
        i1 = CG.ci(x + r + 1.05),
        j0 = CG.cj(z - r - 1.05),
        j1 = CG.cj(z + r + 1.05),
        nx = CG.nx;
      for (let j = j0; j <= j1; j++)
        for (let q = i0; q <= i1; q++)
          for (let m = CG.head[j * nx + q]; m >= 0; m = CG.nt[m]) {
            if (CG.B[m] === me) continue;
            const dx = x - CG.X[m],
              dz = z - CG.Z[m];
            let R = r + CG.R[m];
            const d2 = dx * dx + dz * dz;
            if (veh && Crowd.bodies[CG.B[m]].veh && -(dx * hx + dz * hz) > 0.25 * R) R += 0.2; /* 后车不贴前车 */
            const Q = R + 0.05;
            if (d2 >= Q * Q) continue;
            if (!on) {
              if (d2 < R * R) return false;
              continue;
            }
            const ex = ox - CG.X[m],
              ez = oz - CG.Z[m],
              e2 = ex * ex + ez * ez;
            if (d2 >= e2 - 1e-9) continue;
            const d = Math.sqrt(d2);
            if (d < R - 0.007) return false;
            if (veh && d >= R && !Crowd.bodies[CG.B[m]].veh) continue;
            if (Math.sqrt(e2) - d > Math.max(0.12, 10 * (d - R)) * Math.sqrt((x - ox) * (x - ox) + (z - oz) * (z - oz))) return false; // 五厘米以内只许擦着过，不许迎着顶
          }
    }
    return true;
  }
  /* 收起所有圆（换位置时用） */
  lift() {
    for (const c of this.ck) CG.unlink(c);
  }
  /* 在路线 r 的 s 处就位，脚印沿路线向后铺；被占则返回 false */
  spawnAt(r, s) {
    const n = r.path.n,
      i = clamp(Math.round(s / r.path.ds), 0, n - 1);
    this.route = r;
    const p = r.path.at(s, wantOff(this, i)),
      yaw = Math.atan2(p[2], p[3]),
      x = p[0],
      z = p[1];
    if (this.chain) {
      this.kh = 0;
      let px = x,
        pz = z,
        q = 0;
      this.kx[0] = x;
      this.kz[0] = z;
      for (let k = 1; k < this.cn; k++) {
        q += CRUMB;
        const m = clamp(Math.round((s - q) / r.path.ds), 0, n - 1),
          a = r.path.at(s - q, wantOff(this, m)),
          dx = a[0] - px,
          dz = a[1] - pz,
          l = Math.sqrt(dx * dx + dz * dz) || 1;
        px += (dx / l) * CRUMB;
        pz += (dz / l) * CRUMB;
        this.kx[k] = px;
        this.kz[k] = pz;
      }
    }
    this.lift();
    this.place(x, z, yaw);
    if (!this.ok()) return false;
    this.commit(0);
    this.still();
    this.s = s;
    this.vx = this.vz = this.v = 0;
    this.nvx = this.nvz = 0;
    this.wait = this.stuck = 0;
    this.altT = 0;
    this.plan = null;
    for (const g of this.segs) {
      g.px = g.x;
      g.pz = g.z;
      g.pyaw = g.yaw;
      g.y = g.py = walkY(g.x, g.z);
    }
    this.y = this.segs[0].y;
    return true;
  }
}
const _ca = [0, 0],
  _cb = [0, 0];

/* 车马走的道：靠右、离中线 1.6 米，两边都留得下一个人；路窄容不下就走当中，对头的轮流过。先按宽窄两档算好、抹平 */
function bakeLanes(r) {
  const n = r.path.n,
    P = r.path;
  for (const [key, hw] of [
    ['ln', 0.38],
    ['lw', 1]
  ]) {
    const big = hw > 0.62,
      A = new Float32Array(n),
      o = (r[key] = new Float32Array(n));
    for (let i = 0; i < n; i++) {
      const c = r.cv[i],
        h = big ? r.hv[i] : r.hi[i] - 0.08,
        X = Math.min(h - 0.6, c + 1.6),
        [a, b] = RB.local(P.x[i], P.z[i]),
        [ga, gb] = GT.local(P.x[i], P.z[i]),
        mid = (Math.abs(b) < 5 && Math.abs(a) < RB.half - 1.5) || (Math.abs(ga) < GT.ht + 2.5 && Math.abs(gb) < 5);
      A[i] = X >= c + (big ? 0.95 : 0.72) && !mid ? X : c;
    } // 虹桥、门洞里车走正中，行人各靠一边
    for (let i = 0; i < n; i++) {
      let t = 0,
        w = 0;
      for (let k = -9; k <= 9; k++) {
        const j = i + k;
        if (j < 0 || j >= n) continue;
        const e = 10 - Math.abs(k);
        t += A[j] * e;
        w += e;
      }
      o[i] = clamp(t / w, big ? r.lv[i] : r.lo[i], big ? r.hv[i] : r.hi[i]);
    }
  }
}
/* 桥上、门洞、平桥这些窄处，行人尽量走在车道外侧，当中留给车马 */
function bakeWalk(r) {
  const n = r.path.n,
    P = r.path,
    W = (r.pl = new Float32Array(n));
  for (let i = 0; i < n; i++) {
    const c = (r.lo[i] + r.hi[i]) / 2,
      h = r.hi[i],
      x = P.x[i],
      z = P.z[i],
      [a, b] = RB.local(x, z);
    const k = Math.max(
      Math.abs(b) < 6 ? 1 - sstep(RB.half + 1, RB.half + 6, Math.abs(a)) : 0,
      Math.abs(z - 12) < 14 ? sstep(-200, -194, x) * (1 - sstep(-146, -140, x)) : 0
    );
    W[i] = lerp(lerp(c, h, 0.08), Math.max(lerp(c, h, 0.08), Math.min(h - 0.12, r.ln[i] + 0.98)), k);
  }
}
/* 桥头、桥面、门洞、平桥：当中留给车马，行人各走右边一条，不到对面去挤。
 * 以“南路过桥”“南路至城”两条路为准，记下当中那条线和车道的位置，算出每条路线此处的左界 le */
function bakeHalf() {
  const near = (x, z) => {
      const [a, b] = RB.local(x, z);
      return Math.abs(b) < 7 && Math.abs(a) < RB.half + 3 ? 1 : Math.abs(z - 12) < 14 && x > -200 && x < -143.5 ? 2 : 0;
    },
    mid = (name, k) => {
      const r = Routes.by[name],
        P = r.path,
        L = [],
        V = [];
      for (let i = 0; i < P.n; i++)
        if (near(P.x[i], P.z[i]) === k) {
          const c = r.cv[i];
          L.push([P.x[i] - P.tz[i] * c, P.z[i] + P.tx[i] * c]);
          V.push(r.ln[i] - c);
        }
      return { p: new Path(L, 0.4), V };
    },
    C = [null, mid('南路过桥>', 1), mid('南路至城>', 2)];
  for (const r of Routes.list) {
    const P = r.path,
      L = (r.le = new Float32Array(P.n).fill(-99)),
      E = (r.me = new Float32Array(P.n).fill(-99));
    for (let i = 0; i < P.n; i++) {
      const k = near(P.x[i], P.z[i]);
      if (!k) continue;
      const c = C[k].p,
        [s, o] = c.proj(P.x[i], P.z[i]),
        q = c.at(s),
        dt = q[2] * P.tx[i] + q[3] * P.tz[i];
      if (Math.abs(dt) < 0.6 || s < 0.5 || s > c.len - 0.5) continue;
      const e = (E[i] = dt > 0 ? -o : o),
        V = C[k].V,
        big = e + V[clamp(Math.round((s / c.len) * (V.length - 1)), 0, V.length - 1)] + 0.74;
      L[i] = r.hi[i] - big > 0.4 ? big : Math.max(e + 0.06, r.hi[i] - 0.4);
    }
    const M = L.slice();
    for (let i = 0; i < P.n; i++)
      if (M[i] > -90) {
        let t = 0,
          w = 0;
        for (let j = Math.max(0, i - 5); j <= Math.min(P.n - 1, i + 5); j++)
          if (M[j] > -90) {
            t += M[j];
            w++;
          }
        L[i] = t / w;
      }
  }
}
const laneV = (r, i, hw) => (hw > 0.62 ? r.lw[i] : r.ln[i]);
/* 路口、门洞、窄桥：两条走线要是会碰，就轮流过 */
const Zones = [
  { name: '小木桥', c: [257, 3.4], r: 12.5 },
  { name: '村口', c: [148, 2.4], r: 7.5 },
  { name: '岸北口', c: [91, -27], r: 7 },
  { name: '桥北头', c: [13.8, -24.2], r: 5.4 },
  { name: '虹桥', c: [3, -2.3], r: 23.5, cap: 2, solo: 1 },
  { name: '南路口', c: [-23, 28.4], r: 10.5 },
  { name: '北路口', c: [-93, 9.4], r: 11 },
  { name: '寺前', c: [-127, 4.8], r: 8.5 },
  { name: '门洞', c: [GT.x, GT.z], r: 14.5 },
  { name: '十字街', c: [-238.5, 7.4], r: 8 }
].map(Z => Object.assign(Z, { inn: [], wq: [] }));
/* 某条路线穿过各处的起止里程 */
function zonePass(name, path) {
  const O = [];
  for (const Z of Zones) {
    let a = -1,
      b = -1;
    for (let i = 0; i < path.n; i++)
      if (hypot(path.x[i] - Z.c[0], path.z[i] - Z.c[1]) < Z.r) {
        if (a < 0) a = i;
        b = i;
      }
    if (a >= 0)
      O.push({
        Z,
        name,
        ia: a,
        ib: b,
        a: a * path.ds,
        b: b * path.ds,
        p: Math.atan2(path.x[a] - Z.c[0], path.z[a] - Z.c[1]),
        e: Math.atan2(path.x[b] - Z.c[0], path.z[b] - Z.c[1])
      });
  }
  O.sort((u, v) => u.a - v.a);
  for (let i = 1; i < O.length; i++) {
    O[i - 1].nx = O[i];
    O[i - 1].gap = O[i].a - O[i - 1].b;
  }
  return O;
}
/* 两处之间容不下整支队伍的，下一处要一并占到才走，免得头等着前一处、尾压着后一处，互相卡死 */
const nextZ = (b, q) => (q.nx && q.gap < b.tail + b.F + 2.6 ? q.nx : null);
const _cp = new Map();
/* 同一个口进来的前后跟着走就行；否则看两条走线（连车宽）在圈里会不会相交：不相交给 null，
 * 相交给出 [u 走过哪一处里程才算让开, v 的, u 从哪一处里程起会碰上, v 的] */
function clash(u, hu, v, hv) {
  if (Math.abs(wrapA(u.p - v.p)) < 0.5) return null;
  const w = h => '/' + Math.ceil(h * 10),
    sw = u.name > v.name,
    key = (sw ? v.name + w(hv) + u.name + w(hu) : u.name + w(hu) + v.name + w(hv)) + '|' + u.Z.name;
  let c = _cp.get(key);
  if (c === undefined) {
    const pts = (q, h) => {
        const r = Routes.by[q.name],
          P = r.path,
          L = [];
        for (let i = Math.max(0, q.ia - 3); i <= Math.min(P.n - 1, q.ib + 3); i++) {
          const o = laneV(r, i, h > 0.62 ? 1 : 0.4);
          L.push([P.x[i] - P.tz[i] * o, P.z[i] + P.tx[i] * o, i * P.ds, P.tx[i], P.tz[i]]);
        }
        return L;
      },
      A = pts(u, hu),
      B = pts(v, hv),
      R = (hu > 0.62 ? 1 : 0.4) + (hv > 0.62 ? 1 : 0.4) + (hu > 0.62 || hv > 0.62 ? 0.5 : 0.15),
      Q = Math.max(R, Math.ceil(hu * 10) / 10 + Math.ceil(hv * 10) / 10 + 0.7); // 停下来等的地方离人家的道再远些，别把先进来的挡住
    let ea = -1,
      eb = -1,
      sa = 1e9,
      sb = 1e9;
    for (const a of A)
      for (const b of B) {
        const d = hypot(a[0] - b[0], a[1] - b[1]);
        if (d >= Q || (d < 0.5 && a[3] * b[3] + a[4] * b[4] > 0.9)) continue;
        sa = Math.min(sa, a[2]);
        sb = Math.min(sb, b[2]);
        if (d >= R) continue;
        ea = Math.max(ea, a[2]);
        eb = Math.max(eb, b[2]);
      } // 并成一道以后就是前后跟车，不算相交
    c = ea < 0 ? null : sw ? [eb, ea, sb, sa] : [ea, eb, sa, sb];
    _cp.set(key, c);
  }
  return c && sw ? [c[1], c[0], c[3], c[2]] : c;
}
/* 从同一个口出去 */
const sameExit = (u, v) => Math.abs(wrapA(u.e - v.e)) < 0.5;
/* 自己要走的道上，里程 s0 到 s1 之间有没有停着不动的车 */
function parked(b, s0, s1) {
  const r = b.route,
    P = r.path,
    hw = b.hw;
  for (let s = Math.max(0, s0); s <= Math.min(s1, r.len); s += 0.8) {
    const a = clamp(Math.round(s / P.ds), 0, P.n - 1),
      f = laneV(r, a, hw),
      px = P.x[a] - P.tz[a] * f,
      pz = P.z[a] + P.tx[a] * f,
      RR = hw + 1.05,
      i0 = CG.ci(px - RR),
      i1 = CG.ci(px + RR),
      j0 = CG.cj(pz - RR),
      j1 = CG.cj(pz + RR);
    for (let j = j0; j <= j1; j++)
      for (let q = i0; q <= i1; q++)
        for (let m = CG.head[j * CG.nx + q]; m >= 0; m = CG.nt[m]) {
          const o = Crowd.bodies[CG.B[m]];
          if (!o.veh || o === b || o.wait < 2) continue;
          const dx = CG.X[m] - px,
            dz = CG.Z[m] - pz;
          if (Math.abs(-dx * P.tz[a] + dz * P.tx[a]) < hw + CG.R[m] + 0.1 && Math.abs(dx * P.tx[a] + dz * P.tz[a]) < 0.5 + CG.R[m])
            return true;
        }
  }
  return false;
}
/* 出口外到下一处停车线之间还排得下自己才进，不然会把路口堵死、几处互相卡住。
 * 已经排在那一段里的、已经放进路口要往那边去的，都算上 */
function exitRoom(b, q) {
  const need = b.tail + b.F + 2.2;
  if (parked(b, q.b - 0.4, q.b + Math.min(need, q.nx ? Math.max(1, q.gap) : need))) return false;
  if (!q.nx || q.gap > 40) return true;
  const r = b.route,
    P = r.path,
    i0 = q.ib,
    i1 = q.nx.ia,
    mid = (i0 + i1) >> 1;
  let used = 0;
  for (const e of q.Z.inn) if (e.b !== b && sameExit(e.q, q)) used += e.b.tail + e.b.F + 1;
  for (const o of Crowd.live) {
    if (
      !o.veh ||
      o === b ||
      hypot(o.x - P.x[mid], o.z - P.z[mid]) > q.gap / 2 + 4 ||
      q.Z.inn.some(e => e.b === o) ||
      q.nx.Z.inn.some(e => e.b === o)
    )
      continue;
    const hx = Math.sin(o.yaw),
      hz = Math.cos(o.yaw);
    for (let i = i0; i <= i1; i += 2) {
      const l = laneV(r, i, b.hw);
      if (hypot(P.x[i] - P.tz[i] * l - o.x, P.z[i] + P.tx[i] * l - o.z) < b.hw + o.hw + 0.3 && P.tx[i] * hx + P.tz[i] * hz > 0.3) {
        used += o.tail + o.F + 1;
        break;
      }
    }
  }
  return used + need <= q.gap;
}
/* 前头那位的尾巴离让开还有几米：负数就是已经让开 */
const toClear = (e, end) => end + e.tail + 0.9 - e.s;
/* 前头那位正走着，等自己走到会碰上的地方它已经让开，就不必在圈外干等 */
function soon(e, c, b) {
  const D = c[3] - b.s - b.F - 0.5;
  return D > 0 && e.vs > 0.3 && toClear(e, c[0]) / e.vs < D / b.v0 + 1.2;
}
/* 里头的人让不让得开：名额、独占、走线相交 */
function vacant(b, q) {
  const Z = q.Z;
  if (Z.cap && Z.inn.length >= Z.cap) return false;
  for (const e of Z.inn) {
    if (e.b === b) continue;
    const c = clash(e.q, e.b.hw, q, b.hw);
    if (c ? toClear(e.b, c[0]) > 0 && !soon(e.b, c, b) : Z.solo && (e.b.hw > 0.62 || b.hw > 0.62) && toClear(e.b, e.q.a) > -10)
      return false; // 独木桥似的地方，同向的也要等前一乘走出十米再跟上
  }
  return true;
}
/* 还要让先到的先走：等了八秒以上、又跟自己抢道的，排在自己前头 */
function zoneFree(b, q, t0) {
  if (!vacant(b, q)) return false;
  const now = Crowd.time;
  for (const e of q.Z.wq)
    if (e.b !== b && !e.soft && now - e.t < 1 && now - e.t0 > 8 && e.t0 < t0 && (e.full ? sameExit(e.q, q) : clash(e.q, e.b.hw, q, b.hw)))
      return false;
  const e = nextZ(b, q);
  return e && !b.zin.includes(e) ? zoneFree(b, e, t0) : true;
}
/* 进出登记：返回离停车线还能走多远（可以过则为大数）。要连占几处的，在后面几处也挂上号，前头空了而后头被人一直占着时才轮得到 */
function zoneLimit(b, s) {
  let lim = 1e9;
  const now = Crowd.time;
  for (const q of b.route.zones) {
    const Z = q.Z,
      k = b.zin.indexOf(q);
    if (k >= 0) {
      if (s - b.tail - 1.2 > q.b) {
        b.zin.splice(k, 1);
        Z.inn.splice(
          Z.inn.findIndex(e => e.b === b),
          1
        );
        continue;
      }
      // 比自己先进来、走线相交又还没让开的，停在相交处外头等它；先进的从不等后进的，所以不会互相卡死
      for (const e of Z.inn) {
        if (e.b === b) break;
        if (e.b.wait > 2 && e.b.blk === 2 && e.b.by === b.id) continue; // 万一它倒被自己挡住了，就自己先走
        const c = clash(e.q, e.b.hw, q, b.hw),
          d = c && toClear(e.b, c[0]) > 0 ? c[3] - s - b.F - 0.4 : 1e9;
        if (d > -0.3) lim = Math.min(lim, Math.max(0, d));
      }
      continue;
    }
    const d = q.a - (s + b.F);
    if (d > 2.6 || s > q.b) continue;
    const w = Z.wq.find(e => e.b === b && e.q === q);
    let full = false;
    for (let e = q; e && !full; e = nextZ(b, e)) full = nextZ(b, e) ? parked(b, e.b - 0.4, e.b + Math.max(1, e.gap)) : !exitRoom(b, e);
    if (!full && zoneFree(b, q, w ? w.t0 : now)) {
      for (let e = q; e && !b.zin.includes(e); e = nextZ(b, e)) {
        e.Z.inn.push({ b, q: e });
        b.zin.push(e);
        const j = e.Z.wq.findIndex(u => u.b === b);
        if (j >= 0) e.Z.wq.splice(j, 1);
      }
    } else {
      lim = Math.min(lim, Math.max(0, d));
      let soft = false;
      for (let e = q; e && !b.zin.includes(e); e = nextZ(b, e)) {
        const W = e.Z.wq.find(u => u.b === b && u.q === e);
        if (W) {
          if (now - W.t > 1) W.t0 = now;
          W.t = now;
          W.full = full;
          W.soft = soft;
        } else e.Z.wq.push({ b, q: e, t0: now, t: now, full, soft });
        soft = soft || !vacant(b, e);
      }
    }
  }
  return lim;
}
function zoneLeave(b) {
  for (const q of b.zin) {
    const k = q.Z.inn.findIndex(e => e.b === b);
    if (k >= 0) q.Z.inn.splice(k, 1);
  }
  b.zin.length = 0;
}

/* 路线上某处本体可用的横向范围 */
function span(b, i) {
  const r = b.route,
    big = b.hw > 0.62 && b.veh,
    L = big ? r.lv[i] : r.lo[i],
    H = big ? r.hv[i] : r.hi[i],
    m = big ? Math.max(0, b.hw - 1.02) : Math.max(0, b.hw - 0.3);
  span.l = L + m;
  span.h = H - m;
  if (span.l > span.h) span.l = span.h = (L + H) / 2;
  if (!b.veh && r.le[i] > span.l) span.l = Math.min(r.le[i], Math.max(span.l, span.h - 0.3));
  return span;
}
/* 平常靠右走哪一道 */
function wantOff(b, i) {
  if (b.veh) return laneV(b.route, i, b.hw);
  span(b, i);
  const l = span.l,
    h = span.h,
    c = (l + h) / 2;
  if (b.route.loop) return lerp(Math.max(l, Math.min(h, -0.35)), h, b.off);
  return lerp(Math.min(h, Math.max(l, b.route.pl[i])), h, b.off);
}

/* 近旁的动体圆 */
const NB = { k: new Int32Array(64), d: new Float64Array(64), n: 0 };
/* 行人挑道：把路宽分成几条，按“走到那里时会不会碰上谁”打分 */
const LA = [0.9, 1.8, 3.0, 4.4],
  LW = [1.7, 1.25, 0.8, 0.5],
  NX = new Float64Array(80),
  NZ = new Float64Array(80),
  NU = new Float64Array(80),
  NV = new Float64Array(80),
  NR = new Float64Array(80);
function pickLane(b, r, s) {
  const P = r.path,
    me = b.id,
    x = b.x,
    z = b.z;
  let n = 0;
  const i0 = CG.ci(x - 6.5),
    i1 = CG.ci(x + 6.5),
    j0 = CG.cj(z - 6.5),
    j1 = CG.cj(z + 6.5),
    nx = CG.nx;
  for (let j = j0; j <= j1 && n < 80; j++)
    for (let q = i0; q <= i1 && n < 80; q++)
      for (let m = CG.head[j * nx + q]; m >= 0 && n < 80; m = CG.nt[m]) {
        if (CG.B[m] === me) continue;
        const dx = CG.X[m] - x,
          dz = CG.Z[m] - z;
        if (dx * b.tx + dz * b.tz < -0.5) continue;
        NX[n] = CG.X[m];
        NZ[n] = CG.Z[m];
        NU[n] = CG.VX[m];
        NV[n] = CG.VZ[m];
        NR[n++] = CG.R[m] + 0.27 + 0.3;
      }
  const i = clamp(Math.round((s + 1.8) / P.ds), 0, P.n - 1),
    pref = wantOff(b, i);
  span(b, i);
  const L = r.loop ? Math.max(span.l, Math.min(span.h, -1.1)) : span.l,
    H = span.h,
    W = H - L;
  if (!n || W < 0.25) {
    b.lane = pref;
    return;
  }
  const m = Math.min(12, Math.max(2, Math.round(W / 0.42))),
    cur = b.lane === undefined ? pref : b.lane,
    sp = Math.max(0.45, b.want);
  let bc = 1e9,
    bo = pref;
  for (let k = 0; k <= m; k++) {
    const o = L + (W * k) / m;
    let c = 0.2 * Math.abs(o - pref) + 0.26 * Math.abs(o - cur) + (o < (L + H) / 2 ? (r.sp[i] < 0.8 ? 0.4 : 0.12) : 0);
    for (let q = 0; q < 4 && c < bc; q++) {
      let s2 = s + LA[q];
      if (r.closed && s2 > r.len) s2 -= r.len;
      const a = clamp(Math.round(s2 / P.ds), 0, P.n - 1),
        f = clamp(o, Math.max(r.lo[a], Math.min(r.le[a], r.hi[a] - 0.3)), r.hi[a]);
      if (Math.abs(f - o) > 0.3) c += LW[q] * 0.35;
      const px = P.x[a] - P.tz[a] * f,
        pz = P.z[a] + P.tx[a] * f,
        t = LA[q] / sp;
      for (let e = 0; e < n; e++) {
        const dx = px - NX[e] - NU[e] * t,
          dz = pz - NZ[e] - NV[e] * t,
          R = NR[e],
          d2 = dx * dx + dz * dz;
        if (d2 < R * R) c += LW[q] * (R - Math.sqrt(d2)) * 1.7;
      }
    }
    if (c < bc) {
      bc = c;
      bo = o;
    }
  }
  b.lane = bo;
}
/* 车马前方还有多远是空的：沿自己要走的道逐段探 */
function corridor(b, r, s) {
  const P = r.path,
    me = b.id,
    F = b.F,
    o0 = b.co,
    La = F + 1.6 + (b.v * b.v) / 2.4,
    hw = b.hw;
  let free = 9;
  for (let d = Math.max(0.4, F - 0.5); d <= La + 0.01; d += 0.45) {
    const a = clamp(Math.round((s + d) / P.ds), 0, P.n - 1),
      f = lerp(o0, wantOff(b, a) + b.sh, Math.min(1, d / 4)),
      px = P.x[a] - P.tz[a] * f + (s + d > r.len ? P.tx[a] * (s + d - r.len) : 0),
      pz = P.z[a] + P.tx[a] * f + (s + d > r.len ? P.tz[a] * (s + d - r.len) : 0),
      RR = hw + 1.3,
      i0 = CG.ci(px - RR),
      i1 = CG.ci(px + RR),
      j0 = CG.cj(pz - RR),
      j1 = CG.cj(pz + RR),
      nx = CG.nx;
    for (let j = j0; j <= j1; j++)
      for (let q = i0; q <= i1; q++)
        for (let m = CG.head[j * nx + q]; m >= 0; m = CG.nt[m]) {
          if (CG.B[m] === me) continue;
          const o = Crowd.bodies[CG.B[m]],
            dx = CG.X[m] - px,
            dz = CG.Z[m] - pz,
            lat = Math.abs(-dx * P.tz[a] + dz * P.tx[a]),
            lon = dx * P.tx[a] + dz * P.tz[a],
            R = CG.R[m];
          if (lat > hw + R + (o.veh ? 0.16 : 0.06) || lon < -R || lon > 0.5 + R) continue;
          const rel = dx * b.tx + dz * b.tz;
          const g = d + Math.max(0, lon - R) - F - (o.veh ? 0.55 : 0.25),
            along = CG.VX[m] * b.tx + CG.VZ[m] * b.tz;
          const e = Math.max(0, g) + Math.max(0, along) * 1.1;
          if (e < free) {
            free = e;
            b.by = CG.B[m];
          }
        }
    if (free < d - F) break;
  }
  return free;
}

/* 开道：车马被人群堵死几秒之后，前头和两旁的人先给它让——往外、顺着车走的方向退几步；一处只给一乘开道 */
Crowd.clr = [];
Crowd.revs = 0;
function clearing(dt) {
  const L = Crowd.clr;
  for (let i = L.length - 1; i >= 0; i--) {
    const b = L[i];
    b.clrT -= dt;
    if (b.jam > 0.5) b.clrT = Math.max(b.clrT, 2.5);
    if (b.clrT <= 0 || b.blk === 1) {
      b.clrT = 0;
      L.splice(i, 1);
    }
  }
  let c = null;
  for (const b of Crowd.live)
    if (b.veh && b.jam > 2.6 && !(b.clrT > 0) && (!c || b.jam > c.jam) && !L.some(e => hypot(e.x - b.x, e.z - b.z) < 11)) c = b;
  if (c) {
    c.clrT = 6;
    L.push(c);
  }
}
/* 门洞只有五米宽：里头人满了，后来的在门外自己那一边站一站；有大车要过，放进去的更少，免得两头的人顶死在里面 */
const Door = { n: 0, shut: false, cart: false };
function doorWatch() {
  let n = 0,
    cart = false;
  for (const b of Crowd.live) {
    if (Math.abs(b.x - GT.x) > 16) continue;
    const [a, c] = GT.local(b.x, b.z);
    if (Math.abs(c) > 3.6) continue;
    if (!b.veh) n += a > -GT.ht - 2.9 && a < GT.ht + 0.8 ? 1 : 0;
    else if (b.hw > 0.62 && Math.abs(a) < GT.ht + 6) cart = true;
  }
  const cap = cart ? 13 : 24;
  Door.n = n;
  Door.cart = cart;
  Door.shut = n >= cap || (Door.shut && n > cap - 4);
}
/* 从站的地方到路上最近的走道之间，隔着东西没有 */
function walled(b, r, i) {
  const P = r.path,
    j = clamp(i + Math.round(1.2 / P.ds), 0, P.n - 1),
    o = clamp(b.co, r.lo[j] + 0.1, r.hi[j] - 0.1),
    x = P.x[j] - P.tz[j] * o,
    z = P.z[j] + P.tx[j] * o,
    l = hypot(x - b.x, z - b.z),
    n = Math.ceil(l / 0.12);
  for (let k = 1; k < n; k++) if (SDF.dist(lerp(b.x, x, k / n), lerp(b.z, z, k / n), 0.16, _sn) < 0.1) return true;
  return false;
}
/* 被栏杆、摊子隔在路外头了（多半是桥头绕错了边）：别隔着栏杆往里挤，顺原路退回去，退到能并回来的地方再走 */
function retreat(b, r, s, co, i) {
  if (b.gbT > 0) {
    b.gbT -= Crowd.dt * 2;
    let clear = true;
    for (let q = 0; q <= 6 && clear; q++) {
      let a = s + q * 0.4;
      if (r.closed && a > r.len) a -= r.len;
      const c = clamp(Math.round(a / r.path.ds), 0, r.path.n - 1);
      clear = co < r.hi[c] + 0.05 && co > r.lo[c] - 0.05;
    }
    if (clear || (s < 1 && !r.closed) || b.gbT <= 0) {
      b.gbT = 0;
      b.gbN = Crowd.tick + 100;
      b.lane = clamp(co, r.lo[i], r.hi[i]);
      b.nl = Crowd.tick + 20;
    }
  } else if (b.stuck > 2.3 && Crowd.tick > (b.gbN || 0) && Math.max(co - r.hi[i], r.lo[i] - co) > 0.3 && walled(b, r, i)) b.gbT = 18;
  return b.gbT > 0;
}
/* 想走的方向与速度 */
const _tp = [0, 0, 0, 0];
function prefer(b) {
  const r = b.route,
    P = r.path;
  let [s, co] = P.proj(b.x, b.z, Math.min(b.s, r.len), 2.6);
  if (r.closed && b.s > r.len - 3 && s >= r.len - 1) s = 0.01;
  b.s = s;
  b.co = co;
  const i = clamp(Math.round(s / P.ds), 0, P.n - 1);
  let sp = b.v0 * (b.veh ? 1 - (1 - r.sp[i]) * 0.45 : r.sp[i]);
  const la = b.veh ? 0.9 + sp * 0.6 : 1.5 + sp * 0.5;
  let s2 = s + la;
  if (r.closed && s2 > r.len) s2 -= r.len;
  const j = clamp(Math.round(s2 / P.ds), 0, P.n - 1);
  let o;
  if (b.veh) {
    b.sh = (b.sh || 0) * 0.995;
    o = wantOff(b, j) + b.sh;
    const z = zoneLimit(b, s),
      c = corridor(b, r, s),
      m = Math.min(z, c);
    b.blk = z < c ? 1 : c < 0.3 ? 2 : 0;
    if (m < 9) sp = Math.min(sp, Math.sqrt(2 * 0.9 * m));
    if (m < 0.06) sp = 0;
  } else {
    if (b.nl === undefined || Crowd.tick >= b.nl) {
      b.want = sp;
      pickLane(b, r, s);
      b.nl = Crowd.tick + 10 + ((b.id * 7 + Crowd.tick) % 9);
    }
    span(b, j);
    o = b.altT > 0 ? lerp(span.l, span.h, b.alt) : clamp(b.lane, span.l, span.h);
    b.queue = Door.shut && s < r.door && s > r.door - (b.queue || b.v < 0.2 ? 9 : 3.4);
    if (b.queue) {
      // 门口候着：大车要过就先让到车道外头
      const n = r.ln[i] + 1.6 - co;
      if (Door.cart && n > 0.05 && co < r.hi[i] - 0.1) {
        o = Math.min(co + n, r.hi[i]);
        s2 = s + 0.3;
        sp = 0.4;
      } else sp = 0;
    }
    if (retreat(b, r, s, co, i)) {
      s2 = s - 1.5;
      if (s2 < 0) s2 = r.closed ? s2 + r.len : 0;
      o = co;
      sp *= 0.85;
    }
  }
  P.at(s2, o, _tp);
  const dx = _tp[0] - b.x,
    dz = _tp[1] - b.z,
    l = Math.sqrt(dx * dx + dz * dz) || 1;
  b.tx = dx / l;
  b.tz = dz / l;
  b.want = sp;
}

/* 给行动体算新速度（每两步算一次） */
function steer(b) {
  prefer(b);
  if (b.veh) {
    b.nvx = b.tx * b.want;
    b.nvz = b.tz * b.want;
    b.dgT = 0;
    return;
  }
  let pvx = b.tx * b.want,
    pvz = b.tz * b.want;
  const C = b.ck,
    me = b.id,
    n0 = b.n0;
  OL.n = 0;
  const vmax = b.queue ? 0.8 : Math.max(0.25, b.want * 1.32),
    rng = 3.4;
  // 静态障碍：朝它的分速度不许大过净距 / 0.55 秒
  for (let i = 0; i < n0; i++) {
    const k = C[i],
      x = CG.X[k],
      z = CG.Z[k],
      r = CG.R[k];
    if (SDF.smp(SDF.a, x, z) < r + 1.3 || SDF.smp(SDF.w, x, z) < r + 0.9) {
      const d = SDF.dist(x, z, r, _sn) - r - 0.03;
      if (d < 0.95 && OL.n < 24) {
        const c = Math.max(d, -0.02) / 0.55,
          q = OL.n++;
        OL.x[q] = -c * _sn[0];
        OL.z[q] = -c * _sn[1];
        OL.dx[q] = _sn[1];
        OL.dz[q] = -_sn[0];
      }
    }
  }
  const no = OL.n;
  let face = 0,
    crowd = 0;
  for (let i = 0; i < n0; i++) {
    const k = C[i],
      x = CG.X[k],
      z = CG.Z[k],
      r = CG.R[k],
      RR = rng + r,
      i0 = CG.ci(x - RR),
      i1 = CG.ci(x + RR),
      j0 = CG.cj(z - RR),
      j1 = CG.cj(z + RR),
      nx = CG.nx,
      cap = 11;
    NB.n = 0;
    for (let j = j0; j <= j1; j++)
      for (let q = i0; q <= i1; q++)
        for (let m = CG.head[j * nx + q]; m >= 0; m = CG.nt[m]) {
          if (CG.B[m] === me) continue;
          const dx = CG.X[m] - x,
            dz = CG.Z[m] - z,
            d = Math.sqrt(dx * dx + dz * dz) - r - CG.R[m];
          if (d > rng) continue;
          let p = NB.n;
          if (p >= cap) {
            if (d >= NB.d[cap - 1]) continue;
            p = cap - 1;
          } else NB.n++;
          while (p > 0 && NB.d[p - 1] > d) {
            NB.d[p] = NB.d[p - 1];
            NB.k[p] = NB.k[p - 1];
            p--;
          }
          NB.d[p] = d;
          NB.k[p] = m;
        }
    for (let q = 0; q < NB.n; q++) {
      const m = NB.k[q],
        o = Crowd.bodies[CG.B[m]],
        dx = CG.X[m] - x,
        dz = CG.Z[m] - z;
      let w = b.give / (b.give + o.give),
        tau = 1.6;
      if (o.veh) {
        w = 1;
        tau = 2.0;
      } else if (o.v < 0.05 && o.wait > 1) w = Math.max(w, 0.8);
      if (NB.d[q] < 0.62 && dx * b.tx + dz * b.tz > -0.25) {
        const lat = -dx * b.tz + dz * b.tx,
          k2 = 1 - NB.d[q] / 0.62;
        crowd = Math.max(crowd, k2);
        face += (lat > 0 ? 1 : -1) * k2;
      } // 近身相错：记下侧身的方向
      {
        const R0 = r + CG.R[m],
          dd = NB.d[q] + R0;
        orcaAdd(dx, dz, b.vx, b.vz, CG.VX[m], CG.VZ[m], Math.min(R0 + (o.veh ? 0.09 : 0.045), Math.max(R0 - 0.01, dd - 0.004)), 1 / tau, w);
      }
      if (o.veh && o.moving > 0) {
        const ax = b.x - o.x,
          az = b.z - o.z,
          f = ax * o.tx + az * o.tz,
          lat = -ax * o.tz + az * o.tx;
        if (f > 0 && f < o.F + 2.6 && Math.abs(lat) < o.hw + b.hw + 0.3) {
          const sd = lat > 0 ? 1 : -1,
            k3 = 0.75 * (1 - Math.abs(lat) / (o.hw + b.hw + 0.3)) + 0.2;
          pvx = pvx * 0.55 - o.tz * sd * k3;
          pvz = pvz * 0.55 + o.tx * sd * k3;
        }
      } // 正挡在车马前头：往旁边闪
    }
  }
  for (const c of Crowd.clr) {
    const ax = b.x - c.x,
      az = b.z - c.z,
      f = ax * c.tx + az * c.tz,
      lat = -ax * c.tz + az * c.tx,
      w = Math.abs(lat) - c.hw;
    if (f < -0.6 || f > c.F + 6 || w > 2.4) continue;
    const sd = lat > 0 ? 1 : -1,
      opp = b.tx * c.tx + b.tz * c.tz < 0.2;
    if (f < c.F && opp) continue; // 已经到车旁的，照走自己的
    const o = w < 0.75 ? 0.8 : 0.28,
      k = w < 0.75 ? 0.5 : opp ? 0.42 : 0.7;
    pvx = c.tx * k - c.tz * sd * o;
    pvz = c.tz * k + c.tx * sd * o;
    b.lane = b.co;
    b.nl = Crowd.tick + 12;
    break;
  }
  b.dgT = clamp(face, -1, 1) * Math.min(1, crowd * 1.5);
  if (b.sq > Math.abs(b.dgT)) b.dgT = b.dgT < 0 || (!b.dgT && b.dg < 0) ? -b.sq : b.sq;
  // 堵成一团时别一味往前拱：隔一阵退让两三步，外圈松了里圈才转得开
  if (b.bkT > 0) {
    b.bkT -= Crowd.dt * 2;
    pvx = -b.tx * 0.4;
    pvz = -b.tz * 0.4;
    if (b.bkT <= 0) b.stuck = Math.min(b.stuck, 2.6);
  } else if (b.stuck > 7 && RAND.f() < 0.012) b.bkT = 1.8 + RAND.f() * 1.6;
  else if (b.stuck > 2.2) {
    const a = b.id * 2.399 + Math.floor(b.stuck * 0.7) * 1.7,
      k = Math.min(0.5, (b.stuck - 2) * 0.1);
    pvx += Math.cos(a) * k;
    pvz += Math.sin(a) * k;
  }
  const f = lp2(OL, OL.n, vmax, pvx, pvz, false);
  if (f < OL.n) lp3(OL.n, no, f, vmax);
  b.nvx = OL.rx;
  b.nvz = OL.rz;
}
/* 落一步。mode: 0 正常，1 不转身只平移，±2 向侧面让一小步 */
function tryStep(b, k, mode, dt) {
  let x,
    z,
    yaw = b.yaw;
  if (b.hol) {
    const mx = 3.2 * dt;
    let ax = b.nvx - b.vx,
      az = b.nvz - b.vz;
    const l = Math.sqrt(ax * ax + az * az);
    if (l > mx) {
      ax *= mx / l;
      az *= mx / l;
    }
    let ux = b.vx + ax,
      uz = b.vz + az;
    if (mode === 2 || mode === -2) {
      const n = (mode / 2) * 0.42;
      ux = -b.tz * n;
      uz = b.tx * n;
    }
    const u = Math.sqrt(ux * ux + uz * uz);
    x = b.x + ux * dt * k;
    z = b.z + uz * dt * k;
    if (mode !== 1) {
      const want = u > 0.16 && mode === 0 ? Math.atan2(ux, uz) : Math.atan2(b.tx, b.tz);
      yaw = b.yaw + clamp(wrapA(want - b.yaw) * 5 * dt, -b.turn * dt, b.turn * dt);
    }
  } else {
    const u = Math.sqrt(b.nvx * b.nvx + b.nvz * b.nvz),
      a = u > 0.05 ? Math.atan2(b.nvx, b.nvz) : b.yaw,
      dy = wrapA(a - b.yaw);
    let f = u * Math.max(0.12, Math.cos(clamp(dy * 1.15, -1.5, 1.5)));
    f = Math.max(0, clamp(f, b.v - 2.0 * dt, b.v + 0.9 * dt)) * k;
    yaw = b.yaw + (mode === 1 ? 0 : clamp(dy * 2.2, -b.turn, b.turn) * dt * clamp(f / 0.35, 0, 1));
    x = b.x + Math.sin(yaw) * f * dt;
    z = b.z + Math.cos(yaw) * f * dt;
  }
  b.place(x, z, yaw);
  return b.ok();
}
/* 车轿顶着人堵久了：顺着来路倒退半步，两边松开了再走。脚印也跟着往回收，尾上缺的一截顺势补直 */
function reverse(b, dt) {
  const d = 0.24 * dt;
  if (!b.chain) {
    b.place(b.x - Math.sin(b.yaw) * d, b.z - Math.cos(b.yaw) * d, b.yaw);
    if (!b.ok()) return false;
    b.commit(dt);
    return true;
  }
  const n = b.cn,
    k0 = b.kh,
    x = b.x,
    z = b.z;
  b.crumb(d, x, z, _ca);
  const hx = _ca[0],
    hz = _ca[1],
    l0 = hypot(x - b.kx[k0], z - b.kz[k0]);
  let e = -1,
    ex = 0,
    ez = 0;
  if (d >= l0) {
    e = k0;
    ex = b.kx[e];
    ez = b.kz[e];
    b.kh = (k0 + 1) % n;
    const u = (b.kh + n - 2) % n,
      v = (b.kh + n - 3) % n;
    b.kx[e] = 2 * b.kx[u] - b.kx[v];
    b.kz[e] = 2 * b.kz[u] - b.kz[v];
  }
  b.crumb(0.6, hx, hz, _cb);
  const yaw = b.yaw + clamp(wrapA(Math.atan2(hx - _cb[0], hz - _cb[1]) - b.yaw), -b.turn * dt * 0.5, b.turn * dt * 0.5);
  b.place(hx, hz, yaw);
  if (b.ok()) {
    b.commit(dt);
    return true;
  }
  if (e >= 0) {
    b.kh = k0;
    b.kx[e] = ex;
    b.kz[e] = ez;
  }
  return false;
}
/* 被挤住了：四周十二个方向里挑一个最松快的挪开（宁可往旁、往后退半步） */
function room(b) {
  let m = 1.2;
  for (let i = 0; i < b.n; i++) {
    const x = b.nx[i],
      z = b.nz[i],
      r = CG.R[b.ck[i]];
    if (SDF.smp(SDF.a, x, z) < r + 1.2) m = Math.min(m, SDF.dist(x, z, r, _sn) - r);
    const i0 = CG.ci(x - 2),
      i1 = CG.ci(x + 2),
      j0 = CG.cj(z - 2),
      j1 = CG.cj(z + 2);
    for (let j = j0; j <= j1; j++)
      for (let q = i0; q <= i1; q++)
        for (let k = CG.head[j * CG.nx + q]; k >= 0; k = CG.nt[k]) {
          if (CG.B[k] === b.id) continue;
          const dx = x - CG.X[k],
            dz = z - CG.Z[k],
            d = Math.sqrt(dx * dx + dz * dz) - r - CG.R[k];
          if (d < m) m = d;
        }
  }
  return m;
}
function escape(b, dt, pick) {
  const sp = 0.52;
  if (pick) {
    let best = -1e9,
      ba = null,
      wt = b.yaw + PI / 2;
    for (let i = 0; i < b.n; i++) {
      const x = CG.X[b.ck[i]],
        z = CG.Z[b.ck[i]],
        r = CG.R[b.ck[i]];
      if (SDF.dist(x, z, r, _sn) < r + 0.06) wt = Math.atan2(_sn[1], -_sn[0]);
    }
    for (let k = 0; k < 16; k++) {
      const a = k < 12 ? (k / 12) * TAU : k < 14 ? b.yaw + (k - 12) * PI : wt + (k - 14) * PI,
        sx = Math.sin(a),
        sz = Math.cos(a);
      b.place(b.x + sx * sp * dt, b.z + sz * sp * dt, b.yaw);
      if (!b.ok()) continue;
      b.place(b.x + sx * 0.28, b.z + sz * 0.28, b.yaw);
      const c =
        Math.min(0.6, room(b)) + 0.1 * (sx * b.tx + sz * b.tz) + 0.06 * RAND.f() + (b.ea !== undefined ? 0.05 * Math.cos(a - b.ea) : 0);
      if (c > best) {
        best = c;
        ba = a;
      }
    }
    if (ba === null) {
      if (b.n < 2) return false;
      for (const w of [0.035, -0.035]) {
        b.place(b.x, b.z, b.yaw + w);
        if (b.ok()) {
          b.ea = undefined;
          return true;
        }
      }
      return false;
    }
    b.ea = ba;
  }
  if (b.ea === undefined) return false;
  const sx = Math.sin(b.ea),
    sz = Math.cos(b.ea);
  b.place(b.x + sx * sp * dt, b.z + sz * sp * dt, b.yaw);
  return b.ok();
}
/* 借过：o 往 (ux,uz) 挪 st 米；被人挡着就请挡路的人也挪一点，最多传三层。墙和车挪不动 */
const _bz = [];
function shove(o, ux, uz, st, dt, depth) {
  const go = () => {
    o.place(o.x + ux * st, o.z + uz * st, o.yaw);
    if (!o.ok()) return false;
    o.commit(dt);
    o.dist += st;
    o.y = o.segs[0].y = walkY(o.x, o.z);
    o.vx = (ux * st) / dt;
    o.vz = (uz * st) / dt;
    return true;
  };
  if (go()) return true;
  if (!depth) return false;
  const L = [];
  for (let i = 0; i < o.n; i++) {
    const x = o.nx[i],
      z = o.nz[i],
      r = CG.R[o.ck[i]],
      i0 = CG.ci(x - 1.6),
      i1 = CG.ci(x + 1.6),
      j0 = CG.cj(z - 1.6),
      j1 = CG.cj(z + 1.6);
    for (let j = j0; j <= j1; j++)
      for (let q = i0; q <= i1; q++)
        for (let k = CG.head[j * CG.nx + q]; k >= 0; k = CG.nt[k]) {
          if (CG.B[k] === o.id) continue;
          const dx = CG.X[k] - x,
            dz = CG.Z[k] - z,
            d = Math.sqrt(dx * dx + dz * dz) || 1e-6;
          if (d > r + CG.R[k] + 0.012) continue;
          const p = Crowd.bodies[CG.B[k]];
          if (dx * ux + dz * uz < 0) continue;
          if (p.veh || p.kin) return false;
          if (_bz.includes(p.id) || L.some(e => e[0] === p)) continue;
          L.push([p, dx / d, dz / d]);
        }
  }
  if (!L.length || L.length > 3) return false;
  _bz.push(o.id);
  for (const [p, dx, dz] of L) {
    const vx = dx * 0.75 + ux * 0.5,
      vz = dz * 0.75 + uz * 0.5,
      l = Math.sqrt(vx * vx + vz * vz) || 1;
    if (!shove(p, vx / l, vz / l, st, dt, depth - 1)) {
      const s = dx * uz - dz * ux > 0 ? 1 : -1;
      shove(p, uz * s, -ux * s, st, dt, 0);
    }
  }
  _bz.pop();
  return go();
}
/* 车马被人堵得走不动：把贴着的人轻轻带开——先往外，再顺着车走的方向，最后往后 */
const _nd = [
  [1, 0],
  [0.8, 0.6],
  [0.3, 0.95],
  [0, 1],
  [0.8, -0.6],
  [0, -1]
];
function nudge(b, dt) {
  const st = 0.032,
    seen = nudge.s;
  seen.length = 0;
  for (let i = 0; i < b.n; i++) {
    const g = b.segs[b.cj[i]],
      hx = Math.sin(g.yaw),
      hz = Math.cos(g.yaw),
      x = CG.X[b.ck[i]],
      z = CG.Z[b.ck[i]],
      r = CG.R[b.ck[i]],
      i0 = CG.ci(x - 2),
      i1 = CG.ci(x + 2),
      j0 = CG.cj(z - 2),
      j1 = CG.cj(z + 2),
      near = [];
    for (let j = j0; j <= j1; j++) for (let q = i0; q <= i1; q++) for (let k = CG.head[j * CG.nx + q]; k >= 0; k = CG.nt[k]) near.push(k);
    for (const k of near) {
      const o = Crowd.bodies[CG.B[k]];
      if (o.veh || o.kin || seen.includes(o.id) || (o.plan && o.plK < o.plan.length)) continue; // 正照着搜出来的路往外走的，别去推他，一推又回到原处
      const dx = CG.X[k] - x,
        dz = CG.Z[k] - z,
        d = Math.sqrt(dx * dx + dz * dz) || 1e-6;
      if (d > r + CG.R[k] + 0.07) continue;
      seen.push(o.id);
      const nx = dx / d,
        nz = dz / d,
        s = nx * hx + nz * hz;
      if (s > 0.15) o.blkT = Crowd.tick;
      let tx = hx - nx * s,
        tz = hz - nz * s;
      const l = Math.sqrt(tx * tx + tz * tz);
      if (l > 0.05) {
        tx /= l;
        tz /= l;
      } else {
        tx = -nz;
        tz = nx;
      }
      for (const w of _nd) {
        const ux = nx * w[0] + tx * w[1],
          uz = nz * w[0] + tz * w[1];
        if (shove(o, ux, uz, st, dt, w === _nd[0] || w === _nd[1] ? 2 : 0)) {
          o.escT = 0;
          break;
        }
        if (o.n > 1 && w === _nd[2]) {
          let done = false;
          for (const y of [0.05, -0.05]) {
            o.place(o.x, o.z, o.yaw + y);
            if (o.ok()) {
              o.commit(dt);
              done = true;
              break;
            }
          }
          if (done) break;
        }
      }
    }
  }
}
nudge.s = [];
/* 车轿被旁边的人蹭住：往另一侧让出一点 */
function sideShift(b) {
  let bd = 0.12,
    sg = 0;
  for (let i = 0; i < b.n; i++) {
    const x = CG.X[b.ck[i]],
      z = CG.Z[b.ck[i]],
      r = CG.R[b.ck[i]],
      i0 = CG.ci(x - 2),
      i1 = CG.ci(x + 2),
      j0 = CG.cj(z - 2),
      j1 = CG.cj(z + 2);
    for (let j = j0; j <= j1; j++)
      for (let q = i0; q <= i1; q++)
        for (let k = CG.head[j * CG.nx + q]; k >= 0; k = CG.nt[k]) {
          if (CG.B[k] === b.id) continue;
          const dx = CG.X[k] - x,
            dz = CG.Z[k] - z,
            d = Math.sqrt(dx * dx + dz * dz) - r - CG.R[k];
          if (d < bd) {
            bd = d;
            sg = -dx * b.tz + dz * b.tx > 0 ? -1 : 1;
          }
        }
  }
  if (sg) b.sh = clamp((b.sh || 0) + sg * 0.015, -0.5, 0.5);
}
/* 车马实在卡住时，整队向空的一侧挪几毫米（每秒十来厘米），免得擦肩卡死 */
function slip(b, dt) {
  const sg = Math.sign(b.sh || 0);
  if (!sg) return false;
  const dx = -b.tz * sg * 0.004,
    dz = b.tx * sg * 0.004;
  if (b.chain)
    for (let i = 0; i < b.cn; i++) {
      b.kx[i] += dx;
      b.kz[i] += dz;
    }
  b.place(b.x + dx, b.z + dz, b.yaw);
  if (b.ok()) return true;
  if (b.chain)
    for (let i = 0; i < b.cn; i++) {
      b.kx[i] -= dx;
      b.kz[i] -= dz;
    }
  return false;
}
/* 夹住了就找路：挑担的横在摊子和车头之间、几个人互相别住时，光靠一步步试是出不来的。
 * 在身边两米见方里按 15 厘米、22.5 度一格搜一条能挪出去的路（可以转身），再照着走。每六步最多替一个人搜一次 */
const WG = {
  N: 14,
  S: 0.15,
  A: 16,
  X: new Float64Array(400),
  Z: new Float64Array(400),
  R: new Float64Array(400),
  n: 0,
  runs: 0,
  ok: 0,
  cost: null,
  from: null,
  heap: null
};
function wgGather(b) {
  const L = 3.6;
  let n = 0;
  const i0 = CG.ci(b.x - L),
    i1 = CG.ci(b.x + L),
    j0 = CG.cj(b.z - L),
    j1 = CG.cj(b.z + L);
  for (let j = j0; j <= j1; j++)
    for (let q = i0; q <= i1; q++)
      for (let k = CG.head[j * CG.nx + q]; k >= 0 && n < 400; k = CG.nt[k]) {
        if (CG.B[k] === b.id) continue;
        WG.X[n] = CG.X[k];
        WG.Z[n] = CG.Z[k];
        WG.R[n++] = CG.R[k];
      }
  WG.n = n;
}
/* 摆在 (x,z,yaw) 时离最近的东西还有多少；小于 need 就提前返回 */
function wgRoom(b, x, z, yaw, need) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw);
  let m = 0.5;
  for (let i = 0; i < b.n; i++) {
    const a = b.cx[i],
      e = b.cz[i],
      px = x + a * c + e * s,
      pz = z - a * s + e * c,
      r = CG.R[b.ck[i]];
    if (SDF.smp(SDF.a, px, pz) < r + 0.9 || SDF.smp(SDF.w, px, pz) < r + 0.5) {
      const d = SDF.dist(px, pz, r, _sn) - r;
      if (d < m) {
        m = d;
        if (m < need) return m;
      }
    }
    for (let k = 0; k < WG.n; k++) {
      const dx = px - WG.X[k],
        dz = pz - WG.Z[k],
        R = r + WG.R[k] + m,
        d2 = dx * dx + dz * dz;
      if (d2 < R * R) {
        m = Math.sqrt(d2) - r - WG.R[k];
        if (m < need) return m;
      }
    }
  }
  return m;
}
/* 离开堵住的那辆车（连它后面跟着的几截）要走的道还差多少；没有车就看能不能朝自己的方向走出去 */
function wgCar(c) {
  if (c.wgT === Crowd.tick) return c.wg;
  c.wgT = Crowd.tick;
  return (c.wg = c.segs.map((g, j) => {
    let h = 0,
      f = -9,
      k = 9;
    for (let i = 0; i < c.n; i++)
      if (c.cj[i] === j) {
        const r = CG.R[c.ck[i]];
        h = Math.max(h, Math.abs(c.cx[i]) + r);
        f = Math.max(f, c.cz[i] + r);
        k = Math.min(k, c.cz[i] - r);
      }
    const y = j ? g.yaw : Math.atan2(c.tx, c.tz);
    return [g.x, g.z, Math.sin(y), Math.cos(y), h, j ? f + 0.3 : f + 3.2, k - 0.3];
  }));
}
function wgGoal(b, c, x, z, yaw) {
  if (!c) return Math.max(0, 0.9 - (x - b.x) * b.tx - (z - b.z) * b.tz);
  const s = Math.sin(yaw),
    o = Math.cos(yaw);
  let need = 0;
  const G = wgCar(c);
  for (let i = 0; i < b.n; i++) {
    const a = b.cx[i],
      e = b.cz[i],
      px = x + a * o + e * s,
      pz = z - a * s + e * o,
      r = CG.R[b.ck[i]];
    for (const g of G) {
      const dx = px - g[0],
        dz = pz - g[1],
        f = dx * g[2] + dz * g[3],
        l = Math.abs(-dx * g[3] + dz * g[2]);
      if (f > g[6] && f < g[5]) {
        const n = g[4] + r + 0.12 - l;
        if (n > need) need = n;
      }
    }
  }
  if (need > 0 && b.tx * c.tx + b.tz * c.tz > 0.5 && (b.x - c.x) * c.tx + (b.z - c.z) * c.tz > c.F - 0.3)
    need = Math.min(need, Math.max(0, 1.4 - (x - b.x) * c.tx - (z - b.z) * c.tz));
  return need; // 与车同向又在车前的，往前走开也行
}
function wriggle(b) {
  const { N, S, A } = WG,
    W = 2 * N + 1,
    na = b.n > 1 ? A : 1,
    tot = W * W * A;
  if (!WG.cost) {
    WG.cost = new Float32Array(tot);
    WG.from = new Int32Array(tot);
    WG.heap = [];
  }
  const C = WG.cost.fill(1e9),
    F = WG.from,
    H = WG.heap;
  H.length = 0;
  WG.runs++;
  wgGather(b);
  let c = null,
    cn = 0;
  for (const v of Crowd.live)
    if (v.veh && v.jam > 0.8 && hypot(v.x - b.x, v.z - b.z) < v.tail + 7) {
      const g = wgGoal(b, v, b.x, b.z, b.yaw);
      if (g > cn) {
        cn = g;
        c = v;
      }
    }
  const e1x = b.tx,
    e1z = b.tz,
    e2x = -b.tz,
    e2z = b.tx,
    PX = (i, j) => b.x + ((i - N) * e2x + (j - N) * e1x) * S,
    PZ = (i, j) => b.z + ((i - N) * e2z + (j - N) * e1z) * S; // 格子顺着自己要走的方向摆，贴着栏杆、摊子也能直走
  const push = (k, v) => {
      let i = H.length;
      H.push([v, k]);
      while (i) {
        const p = (i - 1) >> 1;
        if (H[p][0] <= v) break;
        H[i] = H[p];
        i = p;
      }
      H[i] = [v, k];
    },
    pop = () => {
      const t = H[0],
        e = H.pop();
      if (H.length) {
        let i = 0;
        for (;;) {
          let q = 2 * i + 1;
          if (q >= H.length) break;
          if (q + 1 < H.length && H[q + 1][0] < H[q][0]) q++;
          if (H[q][0] >= e[0]) break;
          H[i] = H[q];
          i = q;
        }
        H[i] = e;
      }
      return t;
    };
  const st = (N * W + N) * A;
  C[st] = 0;
  F[st] = -1;
  push(st, 0);
  const g0 = wgGoal(b, c, b.x, b.z, b.yaw);
  let best = -1,
    bg = g0 - 0.2,
    it = 0;
  if (g0 <= 0) return false;
  while (H.length && it++ < 9000) {
    const [v, k] = pop();
    if (v > C[k] + 1e-6) continue;
    const a = k % A,
      cell = (k - a) / A,
      i = cell % W,
      j = (cell - i) / W,
      x = PX(i, j),
      z = PZ(i, j),
      yaw = b.yaw + (a * TAU) / A,
      g = wgGoal(b, c, x, z, yaw);
    if (g < bg) {
      bg = g;
      best = k;
    }
    if (g <= 0) break;
    if (v > 5) break;
    const go = (i2, j2, a2, w) => {
      if (i2 < 0 || j2 < 0 || i2 >= W || j2 >= W) return;
      const k2 = (j2 * W + i2) * A + a2;
      if (C[k2] <= v + w) return;
      const x2 = PX(i2, j2),
        z2 = PZ(i2, j2),
        y2 = b.yaw + (a2 * TAU) / A,
        nd = k === st ? -0.002 : 0.006;
      if (a2 !== a && wgRoom(b, x, z, yaw + wrapA(y2 - yaw) / 2, nd) < nd) return;
      const m = wgRoom(b, x2, z2, y2, nd);
      if (m < nd) return;
      const u = v + w + (m < 0.06 ? 0.05 : 0);
      if (u < C[k2]) {
        C[k2] = u;
        F[k2] = k;
        push(k2, u);
      }
    };
    for (let q = 0; q < 8; q++) {
      const dx = [1, 1, 0, -1, -1, -1, 0, 1][q],
        dz = [0, 1, 1, 1, 0, -1, -1, -1][q];
      go(i + dx, j + dz, a, S * (q & 1 ? 1.414 : 1));
    }
    if (na > 1) {
      go(i, j, (a + 1) % A, 0.09);
      go(i, j, (a + A - 1) % A, 0.09);
    }
  }
  if (best < 0) return worm(b, c, g0);
  const P = [];
  for (let k = best; k >= 0; k = F[k]) {
    const a = k % A,
      cell = (k - a) / A,
      i = cell % W,
      j = (cell - i) / W;
    P.push([PX(i, j), PZ(i, j), b.yaw + (a * TAU) / A]);
  }
  P.reverse();
  P.shift();
  if (!P.length) return false;
  b.plan = P;
  b.plK = 0;
  b.plW = 0;
  b.plC = c;
  WG.ok++;
  return true;
}
/* 格子太粗、搜不到出路时（扁担头别在轿杠和墙之间那种）：从眼下的姿势起，每次只挪五厘米、转六度，随机长一棵树，把缝摸出来 */
function worm(b, c, g0) {
  const T = [[b.x, b.z, b.yaw, -1, wgRoom(b, b.x, b.z, b.yaw, -1)]],
    one = b.n < 2;
  let best = 0,
    bg = g0 - 0.12;
  for (let it = 0; it < 520; it++) {
    const x1 = b.x + (RAND.f() - 0.5) * 3.4,
      z1 = b.z + (RAND.f() - 0.5) * 3.4,
      y1 = one ? b.yaw : b.yaw + (RAND.f() - 0.5) * 3.6;
    let q = 0,
      qd = 1e9;
    for (let i = 0; i < T.length; i++) {
      const n = T[i],
        dx = n[0] - x1,
        dz = n[1] - z1,
        dy = one ? 0 : wrapA(n[2] - y1),
        d = dx * dx + dz * dz + 0.3 * dy * dy;
      if (d < qd) {
        qd = d;
        q = i;
      }
    }
    const n = T[q],
      dx = x1 - n[0],
      dz = z1 - n[1],
      k = Math.min(1, 0.05 / (Math.sqrt(dx * dx + dz * dz) || 1)),
      x = n[0] + dx * k,
      z = n[1] + dz * k,
      y = one ? b.yaw : n[2] + clamp(wrapA(y1 - n[2]), -0.105, 0.105),
      nd = Math.min(0.005, n[4]),
      m = wgRoom(b, x, z, y, nd);
    if (m < nd) continue;
    T.push([x, z, y, q, m]);
    const g = wgGoal(b, c, x, z, y);
    if (g < bg) {
      bg = g;
      best = T.length - 1;
    }
    if (g <= 0) break;
  }
  if (!best) return false;
  const P = [];
  for (let k = best; k > 0; k = T[k][3]) P.push([T[k][0], T[k][1], T[k][2]]);
  P.reverse();
  b.plan = P;
  b.plK = 0;
  b.plW = 0;
  b.plC = c;
  WG.ok++;
  WG.worm = (WG.worm || 0) + 1;
  return true;
}
/* 照着搜出来的路挪；走完了在旁边歇一两秒，让车先过 */
function follow(b, dt) {
  const P = b.plan,
    p = P[b.plK];
  if (!p) {
    b.rest -= dt;
    const c = b.plC,
      away = !c || !c.live || (b.x - c.x) * c.tx + (b.z - c.z) * c.tz < -c.tail - 0.3 || hypot(b.x - c.x, b.z - c.z) > c.F + 4.5;
    if (b.rest <= 0 || away) {
      b.plan = null;
      b.stuck = 0;
      b.nl = 0;
      b.plT = Crowd.tick + 60;
    }
    return false;
  }
  const dx = p[0] - b.x,
    dz = p[1] - b.z,
    l = Math.sqrt(dx * dx + dz * dz),
    dy = wrapA(p[2] - b.yaw),
    k = Math.min(1, l > 1e-6 ? (0.5 * dt) / l : 1, Math.abs(dy) > 1e-6 ? (1.9 * dt) / Math.abs(dy) : 1),
    m = l * k,
    w = dy * k;
  b.place(b.x + dx * k, b.z + dz * k, b.yaw + w);
  if (!fit(b)) {
    b.plW += dt;
    if (b.plW > 0.5) {
      b.plan = null;
      b.plT = Crowd.tick + 12;
    }
    return false;
  }
  b.plW = 0;
  if (l - m < 0.004 && Math.abs(dy - w) < 0.01) {
    if (++b.plK >= P.length) b.rest = b.plC && b.tx * b.plC.tx + b.tz * b.plC.tz < 0.5 ? 4 : b.plC ? 0.6 : 0;
  }
  return true;
}
/* 只查不相碰（原有的极小重叠只许变松） */
function fit(b) {
  for (let i = 0; i < b.n; i++) {
    const x = b.nx[i],
      z = b.nz[i],
      k = b.ck[i],
      r = CG.R[k],
      ox = CG.X[k],
      oz = CG.Z[k];
    if (SDF.smp(SDF.a, x, z) < r + 0.42 || SDF.smp(SDF.w, x, z) < r) {
      const d = SDF.dist(x, z, r, _sn);
      if (d < r && d < SDF.dist(ox, oz, r, _on2) - 1e-6) return false;
    }
    const i0 = CG.ci(x - r - 1.05),
      i1 = CG.ci(x + r + 1.05),
      j0 = CG.cj(z - r - 1.05),
      j1 = CG.cj(z + r + 1.05);
    for (let j = j0; j <= j1; j++)
      for (let q = i0; q <= i1; q++)
        for (let m = CG.head[j * CG.nx + q]; m >= 0; m = CG.nt[m]) {
          if (CG.B[m] === b.id) continue;
          const dx = x - CG.X[m],
            dz = z - CG.Z[m],
            R = r + CG.R[m],
            d2 = dx * dx + dz * dz;
          if (d2 >= R * R) continue;
          const ex = ox - CG.X[m],
            ez = oz - CG.Z[m];
          if (d2 < ex * ex + ez * ez - 1e-9) return false;
        }
  }
  return true;
}
/* 挑一个最该挪的：先是堵在车头前面的，再是卡得最久的 */
function planOne() {
  let c = null,
    bp = 0;
  const V = Crowd.live.filter(v => v.veh && v.jam > 1.6);
  for (const b of Crowd.live) {
    if (!b.hol || b.kin || b.plan || Crowd.tick < (b.plT || 0)) continue;
    const k = Crowd.tick - (b.blkT || -99) < 30;
    if (b.stuck < 2.4 && !(b.wait > 3) && !(k && (b.wait > 0.7 || b.stuck > 0.7))) continue;
    let p = Math.min(b.stuck, 20) + (b.n > 1 ? 6 : 0) + (k ? 40 : 0);
    for (const v of V) {
      const dx = b.x - v.x,
        dz = b.z - v.z,
        f = dx * v.tx + dz * v.tz,
        l = Math.abs(-dx * v.tz + dz * v.tx);
      if (f > -0.6 && f < v.F + 1.6 && l < v.hw + b.R + 0.1) p += 30;
    }
    if (p > bp) {
      bp = p;
      c = b;
    }
  }
  if (c && !wriggle(c)) c.plT = Crowd.tick + 45 + (c.id % 20);
}
/* 步子跟着实际走的路走：走多远、迈几步 */
function stride(b, dt) {
  b.vs += (b.v - b.vs) * Math.min(1, dt * 5);
  const d = b.v * dt,
    m = (PI * d) / strideOf(b.vs);
  b.dm = m;
  b.mph += m;
  b.dd = d;
  if (b.bS) {
    const q = (PI * d) / strideB(b.bS, b.vs);
    b.db = q;
    b.bph += q;
  }
}
function land(b, ok, x0, z0, dt) {
  const S = b.segs;
  if (ok) {
    b.commit(dt);
    const mx = b.x - x0,
      mz = b.z - z0,
      m = Math.sqrt(mx * mx + mz * mz);
    b.vx = mx / dt;
    b.vz = mz / dt;
    b.v = m / dt;
    b.dist += m;
    for (let j = 0; j < S.length; j++) S[j].y = walkY(S[j].x, S[j].z);
    b.y = S[0].y;
    const g = (mx * b.tx + mz * b.tz) / dt;
    if (b.queue || g > b.want * 0.28) b.stuck = Math.max(0, b.stuck - dt * 3);
    else b.stuck += dt;
  } else {
    b.vx *= 0.5;
    b.vz *= 0.5;
    b.v = 0;
    b.still();
    if (!b.hold) b.stuck += dt;
  }
  stride(b, dt);
  b.wait = b.v < 0.06 ? b.wait + dt : 0;
  if (b.veh)
    b.jam = b.v < 0.06 && b.blk !== 1 && !(b.blk === 2 && b.by >= 0 && Crowd.bodies[b.by].veh) ? b.jam + dt : Math.max(0, b.jam - dt * 2);
  b.moving = b.v > 0.05 || b.want > 0.3 ? 1 : 0;
  if (b.altT > 0) b.altT -= dt;
  b.dg += (b.dgT - b.dg) * Math.min(1, dt * 5);
}
/* 倒退时的记账：步子倒着数 */
function back(b, x0, z0, dt) {
  const m = hypot(b.x - x0, b.z - z0);
  b.vx = (b.x - x0) / dt;
  b.vz = (b.z - z0) / dt;
  b.v = 0;
  for (const g of b.segs) g.y = walkY(g.x, g.z);
  b.y = b.segs[0].y;
  b.vs += (m / dt - b.vs) * Math.min(1, dt * 5);
  b.dm = (-PI * m) / strideOf(b.vs);
  b.mph += b.dm;
  b.dd = -m;
  b.dist -= m;
  if (b.bS) {
    b.db = (-PI * m) / strideB(b.bS, b.vs);
    b.bph += b.db;
  }
  b.wait = 0;
  b.moving = 0;
  b.dg += (b.dgT - b.dg) * Math.min(1, dt * 5);
}
/* 挤得紧了就侧过身子：所占的圆从半径 26 厘米收到 20 厘米，四周松快了再转正 */
const SLIM = 0.24;
function slim(b, q) {
  b.sq = q;
  for (let i = 0; i < b.n; i++) CG.R[b.ck[i]] = b.r0[i] * (1 - SLIM * q);
}
function roomy(b, q) {
  for (let i = 0; i < b.n; i++) {
    const k = b.ck[i],
      x = CG.X[k],
      z = CG.Z[k],
      r = b.r0[i] * (1 - SLIM * q) + 0.012;
    if ((SDF.smp(SDF.a, x, z) < r + 0.42 || SDF.smp(SDF.w, x, z) < r) && SDF.dist(x, z, r, _sn) < r) return false;
    const i0 = CG.ci(x - r - 1.05),
      i1 = CG.ci(x + r + 1.05),
      j0 = CG.cj(z - r - 1.05),
      j1 = CG.cj(z + r + 1.05);
    for (let j = j0; j <= j1; j++)
      for (let c = i0; c <= i1; c++)
        for (let m = CG.head[j * CG.nx + c]; m >= 0; m = CG.nt[m]) {
          if (CG.B[m] === b.id) continue;
          const dx = x - CG.X[m],
            dz = z - CG.Z[m],
            R = r + CG.R[m];
          if (dx * dx + dz * dz < R * R) return false;
        }
  }
  return true;
}
function squeeze(b, dt) {
  let q = b.sq;
  if (b.stuck > 2.2 || (b.wait > 2.5 && !b.queue) || Crowd.tick - (b.blkT || -99) < 15) {
    if (q >= 1) return;
    q = Math.min(1, q + dt * 1.2);
  } else {
    if (!q || (Crowd.tick + b.id) % 6) return;
    q = Math.max(0, q - 0.15);
    if (!roomy(b, q)) return;
  }
  slim(b, q);
}
/* 窄处走到了对面来人的那一边，又被车和人夹住：顺着人流掉头走，别顶着 */
function wrongSide(b) {
  const r = b.route,
    i = clamp(Math.round(b.s / r.path.ds), 0, r.path.n - 1);
  return r.me && r.me[i] > -90 && b.co < r.me[i] - 0.55;
}
/* 实在挤不过去（干等四十多秒）就不等了，掉头往回走 */
function turnBack(b) {
  const n = b.route.name,
    r = Routes.by[n.slice(0, -1) + (n.endsWith('>') ? '<' : '>')];
  if (!r || r === b.route) {
    b.wait = 0;
    return;
  }
  b.s = clamp(r.len - b.s, 0, r.len);
  b.co = -b.co;
  b.route = r;
  b.lane = undefined;
  b.nl = b.wait = b.stuck = b.escT = b.altT = 0;
  b.plan = null;
  Crowd.backs++;
}
function advance(b, dt) {
  const S = b.segs;
  for (let j = 0; j < S.length; j++) {
    const g = S[j];
    g.px = g.x;
    g.pz = g.z;
    g.pyaw = g.yaw;
    g.py = g.y;
  }
  b.pdg = b.dg;
  const x0 = b.x,
    z0 = b.z;
  b.hold = b.veh && b.want < 0.01 && b.v < 0.02;
  let ok = false;
  if (b.plan) {
    ok = follow(b, dt);
    if (b.plan) {
      land(b, ok, x0, z0, dt);
      return;
    }
  }
  if (b.escT > 0) {
    b.escT -= dt;
    ok = escape(b, dt, false);
    if (!ok) b.escT = 0;
  }
  if (b.revT > 0) {
    b.revT -= dt;
    if (reverse(b, dt)) {
      Crowd.revs += dt;
      back(b, x0, z0, dt);
      return;
    }
    b.revT = 0;
  } else if (b.veh && b.jam > 9 && Crowd.tick >= (b.revN || 0)) {
    b.revT = 1.4 + RAND.f() * 1.6;
    b.revN = Crowd.tick + 270;
  }
  if (!ok && !b.hold) {
    ok = tryStep(b, 1, 0, dt) || tryStep(b, 0.45, 0, dt) || (b.n > 1 && tryStep(b, 1, 1, dt));
    if (b.hol && b.stuck > 1.4 && !(b.escT > 0) && Crowd.tick >= (b.escN || 0)) {
      b.escN = Crowd.tick + 12 + (b.id % 7);
      const k = escape(b, dt, true);
      if (k) {
        ok = true;
        b.escT = 0.55 + 0.1 * (b.id % 5);
      } else if (ok) ok = tryStep(b, 1, 0, dt) || tryStep(b, 0.45, 0, dt);
    }
  }
  if (!ok && b.veh && !b.hold) {
    sideShift(b);
    if (b.stuck > 0.7) nudge(b, dt);
    if (b.stuck > 1.5) ok = slip(b, dt);
  }
  if (!ok && b.hol && b.stuck > 2.4 && (Crowd.tick + b.id) % 3 === 0) {
    _bz.length = 0;
    shove(b, b.tx, b.tz, 0.02, dt, 2);
    b.place(b.x, b.z, b.yaw);
  }
  land(b, ok, x0, z0, dt);
  if (b.hol && b.stuck > 6 && b.altT <= 0) {
    b.alt = RAND.f();
    b.altT = 4;
  }
  if (b.hol) squeeze(b, dt);
  if (b.hol && !b.route.loop && (b.wait > 45 || (b.stuck > 5 && Crowd.tick % 15 === b.id % 15 && wrongSide(b)))) turnBack(b);
}

/* 走到雾里（路线尽头）就从另一头的雾里重新进来；进口有人就等一等 */
function recycle(b) {
  const r = b.route;
  if (r.closed || b.s < r.len - 1.6 + b.tail) return;
  const nr = b.next ? b.next(b) : r,
    o = b.segs.map(g => [g.x, g.z, g.yaw]),
    sv = b.ck.map(c => [CG.X[c], CG.Z[c]]),
    kx = b.chain && b.kx.slice(),
    kz = b.chain && b.kz.slice(),
    kh = b.kh,
    s0 = b.s,
    of = b.off;
  const q0 = b.sq;
  if (q0) slim(b, 0);
  for (let k = 0; k < 4; k++) {
    if (b.off0 === undefined) b.off = RAND.f();
    if (b.spawnAt(nr, 0.6 + RAND.f() * 2)) {
      b.gen++;
      zoneLeave(b);
      b.lane = undefined;
      b.nl = 0;
      return;
    }
  }
  if (q0) slim(b, q0);
  b.route = r;
  b.s = s0;
  b.off = of;
  b.segs.forEach((g, j) => {
    g.x = g.tx = o[j][0];
    g.z = g.tz = o[j][1];
    g.yaw = g.tyaw = o[j][2];
  });
  b.x = o[0][0];
  b.z = o[0][1];
  b.yaw = o[0][2];
  if (b.chain) {
    b.kx = kx;
    b.kz = kz;
    b.kh = kh;
  }
  b.ck.forEach((c, q) => CG.put(c, sv[q][0], sv[q][1]));
  b.still();
}
/* 初次摆放：在路线上随机找空位（s0 给出大概位置） */
function scatter(b, r, s0 = null) {
  for (let k = 0; k < 1500; k++) {
    const s = s0 === null || k > 90 ? RAND.f() * (r.len - 4) + 2 : clamp(s0 + (RAND.f() - 0.5) * k * 0.3, 1, r.len - 2);
    if (b.off0 === undefined) {
      if (k > 6 || b.offR) b.off = RAND.f();
    } else b.off = b.off0;
    if (b.veh && k < 1200 && r.zones.some(q => s + b.F + 0.5 > q.a && s - b.tail - 1 < q.b)) continue;
    if (b.spawnAt(r, s)) {
      b.live = true;
      Crowd.live.push(b);
      return true;
    }
  }
  b.lift();
  return false;
}
/* 逐体轮转次序，免得总是同一批人先走 */
Crowd.step = function () {
  const dt = this.dt,
    B = this.live,
    n = B.length,
    p = this.tick & 1;
  this.time += dt;
  this.tick++;
  clearing(dt);
  if (this.tick % 6 === 0) planOne();
  if (this.tick % 6 === 3) doorWatch();
  for (const f of this.pre) f(dt);
  for (let i = p; i < n; i += 2) if (!B[i].kin) steer(B[i]);
  const q = (this.tick * 7) % (n || 1);
  for (let i = 0; i < n; i++) {
    const b = B[(i + q) % n];
    if (b.kin) continue;
    if (b.nvx === undefined) steer(b);
    advance(b, dt);
    recycle(b);
  }
};
/* 准备：定点站立的人也算障碍，再建净距图 */
Crowd.init = function () {
  CG.init();
  for (const p of Fix) if (p.ob) Obst.circle(p.x, p.z, 0.25 * p.sc, '立着的人', p.lay || null);
  bridgeSides();
  SDF.build();
};
/* 三座桥的栏杆外侧再补一道宽挡：人只能走桥面，不会被挤到栏外的水面上 */
function bridgeSides() {
  for (const s of [-1, 1]) {
    Obst.box(FB.x, FB.z + s * (FB.hz + 0.62), FB.hx + 0.3, 0.5, 0, '桥外');
    Obst.box(SB.x, SB.z + s * (SB.hz + 0.54), SB.hx, 0.5, 0, '桥外');
    let a0 = 99,
      a1 = -99;
    for (let a = -RB.half - 1; a <= RB.half + 1; a += 0.25) {
      const p = RB.world(a, s * (RB.hw + 0.6));
      if (riverSD(p[0], p[1]) < 0.7) {
        a0 = Math.min(a0, a);
        a1 = Math.max(a1, a);
      }
    }
    const m = RB.world((a0 + a1) / 2, s * (RB.hw + 0.62));
    Obst.box(m[0], m[1], 0.5, (a1 - a0) / 2 + 0.2, RB.yaw, '桥外', 'hi');
  }
}
/* 所有会动的人、牲口、车轿，一圆一条：同一 group 是一个整体（挑担的人三个圆，牛车、驼队更多）。
   level：'deck' 在桥面，'under' 是正从虹桥底下的纤道走过的纤夫，其余为 'ground'；gen 变了表示这一位走进雾里、换作新人重新入画 */
function moverList() {
  const O = [];
  for (const b of Crowd.live)
    for (let i = 0; i < b.n; i++) {
      const k = b.ck[i],
        g = b.segs[b.cj[i]];
      if (CG.cell[k] < 0 && !b.low) continue;
      const [u, w] = RB.local(CG.X[k], CG.Z[k]),
        deck = !b.low && Math.abs(u) < RB.half && Math.abs(w) < RB.hw;
      O.push({
        id: b.id * 64 + i,
        group: b.id,
        kind: b.kind,
        x: CG.X[k],
        y: g.y,
        z: CG.Z[k],
        r: CG.R[k] - 0.01,
        moving: b.v > 0.05,
        speed: b.v,
        heading: g.yaw,
        gen: b.gen,
        level: b.low ? 'under' : deck ? 'deck' : 'ground'
      });
    }
  return O;
}
