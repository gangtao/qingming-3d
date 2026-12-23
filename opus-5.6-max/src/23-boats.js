/* ============================================================
 * 23-boats  汴河行船
 *   两条航道：上水靠对岸（向左、再折向远处），下水靠近岸。船头船尾两点都压在航道线上，船身随弯转。
 *   三种走法，动作都按“船实际走过的路程”推进：
 *     牵挽：岸上五名纤夫走一步船进一步，纤绳长短不变；纤夫被挡住，绳一松船就慢下来
 *     摇橹：每走 ℓ 米橹来回一次，船停橹也停，一推一扳时船速略起伏
 *     撑篙：篙尖插定在河底不动，船走 2.75 米算一篙，再起篙
 *   过虹桥：先收纤、放桅，改用篙撑过桥洞；过了桥立起桅杆，重新挂纤。
 * ============================================================ */
const LANE_UP = [
  [154, 84],
  [150.5, 68],
  [144, 51],
  [133.5, 36],
  [120, 24.5],
  [102, 14.2],
  [86, 8],
  [71, 3.6],
  [57, 1.2],
  [45, -0.8],
  [33, -2.7],
  [23, -3.4],
  [14, -3.35],
  [5, -5.0],
  [-3, -7.6],
  [-12, -10.0],
  [-21, -10.8],
  [-29, -10.5],
  [-36, -10.6],
  [-42.4, -13.4],
  [-46.8, -19.4],
  [-48.2, -27],
  [-47.6, -38],
  [-46.8, -55],
  [-46.6, -96]
];
const LANE_DN = [
  [-55, -96],
  [-55, -60],
  [-54.8, -42],
  [-54.2, -32],
  [-52.7, -23],
  [-50.2, -13.5],
  [-45, -6.8],
  [-38, -3.0],
  [-30, -2.2],
  [-21, -3.5],
  [-12, -4.3],
  [-5, -1.9],
  [1, 1.2],
  [7, 2.9],
  [15, 3.1],
  [24, 3.6],
  [34, 5.4],
  [45, 7.8],
  [57, 10.8],
  [71, 14.6],
  [85, 18.6],
  [100, 24],
  [114, 31.4],
  [126, 41],
  [135, 53],
  [140.5, 68],
  [144, 84]
];
const ROPE_L = 27,
  PUSH = 2.75,
  LIFT = 0.95,
  TGAP = 1.15,
  BRN = new RNG(6161),
  _q0 = [0, 0, 0],
  _q1 = [0, 0, 0],
  _q2 = [0, 0, 0];

/* 船身当作一粒胶囊：两端各缩进半个船宽，半径为半宽 */
function hullOf(x, z, yaw, S) {
  const h = S.L / 2 - S.B / 2,
    s = Math.sin(yaw),
    c = Math.cos(yaw);
  return [x - s * h, z - c * h, x + s * h, z + c * h, S.B / 2];
}
function segPt(px, pz, ax, az, bx, bz) {
  const dx = bx - ax,
    dz = bz - az,
    t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return hypot(px - ax - dx * t, pz - az - dz * t);
}
function hullGap(A, B) {
  const f = (a, b, c, d, e, g) => (c - a) * (g - b) - (d - b) * (e - a),
    X =
      f(A[0], A[1], A[2], A[3], B[0], B[1]) * f(A[0], A[1], A[2], A[3], B[2], B[3]) < 0 &&
      f(B[0], B[1], B[2], B[3], A[0], A[1]) * f(B[0], B[1], B[2], B[3], A[2], A[3]) < 0;
  if (X) return -A[4] - B[4];
  return (
    Math.min(
      segPt(A[0], A[1], B[0], B[1], B[2], B[3]),
      segPt(A[2], A[3], B[0], B[1], B[2], B[3]),
      segPt(B[0], B[1], A[0], A[1], A[2], A[3]),
      segPt(B[2], B[3], A[0], A[1], A[2], A[3])
    ) -
    A[4] -
    B[4]
  );
}

/* ---------- 纤夫 ---------- */
class Haul {
  constructor(v) {
    this.v = v;
    this.P = Boats.tow;
    this.s = 0;
    this.on = 1;
    this.k = 1;
    this.slack = 0;
    this.men = [];
    for (let i = 0; i < 5; i++) {
      const m = pc.man('worker', 'tow', { props: ['strap'], hat: ['douli', '', 'cap', '', 'douli'][i] || undefined, body: 'coat' }),
        b = new Mover({ kind: '纤夫', kin: 1, hol: true, give: 0, circ: m.circ, parts: m.parts });
      b.haul = this;
      b.route = { name: '纤道' };
      b.sh = [0, 0, 0];
      this.men.push(b);
    }
  }
  at(i, s) {
    return this.P.at(s + i * TGAP);
  }
  far(s) {
    const p = this.P.at(s),
      M = this.v.tip;
    return hypot(p[0] - M[0], p[1] - M[2]);
  }
  /* 就位：找到离桅顶正好一纤长的地方 */
  settle() {
    const v = this.v,
      M = v.tip,
      a = this.P.proj(v.b.x, v.b.z)[0];
    let s = a;
    while (s < this.P.len - 7 && this.far(s) < ROPE_L) s += 0.05;
    this.s = s;
    for (let i = 0; i < 5; i++) {
      const b = this.men[i],
        q = this.at(i, s);
      b.lift();
      b.place(q[0], q[1], Math.atan2(q[2], q[3]));
      b.commit(0);
      b.still();
      const g = b.segs[0];
      g.px = g.x;
      g.pz = g.z;
      g.pyaw = g.yaw;
      g.y = g.py = b.y = groundY(g.x, g.z);
      b.low = 0;
      if (!b.live) {
        b.live = true;
        Crowd.live.push(b);
      }
      this.layer(b);
    }
  }
  /* 走到桥面底下时，不再和桥上的人相互挡 */
  layer(b) {
    const [a, c] = RB.local(b.x, b.z),
      under = Math.abs(c) < RB.hw + 0.8 && Math.abs(a) < RB.half - 3;
    if (under && !b.low) {
      b.low = 1;
      b.lift();
    } else if (!under && b.low) {
      b.low = 0;
      b.commit(0);
      b.still();
    }
  }
  free(s) {
    for (let i = 0; i < 5; i++) {
      const b = this.men[i],
        q = this.at(i, s);
      b.place(q[0], q[1], Math.atan2(q[2], q[3]));
      if (!b.low && !clearOf(b)) return false;
    }
    return true;
  }
  move(d, dt) {
    const go = d > 1e-5 && this.free(this.s + d);
    if (go) this.s += d;
    for (const b of this.men) {
      for (const g of b.segs) {
        g.px = g.x;
        g.pz = g.z;
        g.pyaw = g.yaw;
        g.py = g.y;
      }
      const g = b.segs[0];
      if (go) {
        const x = b.x,
          z = b.z;
        if (b.low) {
          g.x = g.tx;
          g.z = g.tz;
          g.yaw = g.tyaw;
          b.x = g.x;
          b.z = g.z;
          b.yaw = g.yaw;
          CG.X[b.ck[0]] = b.x;
          CG.Z[b.ck[0]] = b.z;
        } else b.commit(dt);
        const m = hypot(b.x - x, b.z - z);
        b.v = m / dt;
        b.dist += m;
      } else {
        b.v = 0;
        if (!b.low) b.still();
      }
      g.y = b.y = groundY(b.x, b.z);
      b.tx = Math.sin(b.yaw);
      b.tz = Math.cos(b.yaw);
      b.moving = b.v > 0.05 ? 1 : 0;
      b.wait = b.v < 0.06 ? b.wait + dt : 0;
      stride(b, dt);
      this.layer(b);
    }
    return go;
  }
  step(dt) {
    const v = this.v,
      M = v.tip;
    this.d0 = this.far(this.s);
    if (this.on) {
      const need = ROPE_L - this.d0;
      let d = 0;
      if (need > 0.0005) {
        d = Math.min(need * 1.6, (0.55 + clamp(need * 1.6, 0, 0.75)) * dt);
      }
      this.k = Math.min(1, this.k + dt / 3);
      this.move(d, dt);
      this.slack = Math.max(0, ROPE_L - this.far(this.s));
    } // 绳绷直：桅顶到末一名纤夫的平距始终是一纤长
    else {
      this.k = Math.max(0, this.k - dt / 2.6);
      const w = v.rejoin;
      const d = clamp((w - this.s) * 1.2, 0, 0.92 * dt);
      this.move(d > 0.0008 ? d : 0, dt);
      this.slack = ROPE_L;
    }
    const act = this.on && this.k > 0.5 ? 'tow' : null;
    for (const b of this.men) b.parts[0].m.act = act || (b.vs > 0.12 ? 'walk' : 'stand');
  }
}
/* 只看会动的圆（纤夫、脚夫走的是早就查验过的固定小道，不必再查房屋树木） */
function clearOf(b) {
  for (let i = 0; i < b.n; i++) {
    const x = b.nx[i],
      z = b.nz[i],
      k = b.ck[i],
      r = CG.R[k],
      i0 = CG.ci(x - r - 1.05),
      i1 = CG.ci(x + r + 1.05),
      j0 = CG.cj(z - r - 1.05),
      j1 = CG.cj(z + r + 1.05);
    for (let j = j0; j <= j1; j++)
      for (let q = i0; q <= i1; q++)
        for (let m = CG.head[j * CG.nx + q]; m >= 0; m = CG.nt[m]) {
          const o = Crowd.bodies[CG.B[m]];
          if (o === b || (b.haul && o.haul === b.haul)) continue;
          const dx = x - CG.X[m],
            dz = z - CG.Z[m],
            R = r + CG.R[m] + 0.02,
            d2 = dx * dx + dz * dz;
          if (d2 >= R * R) continue;
          const ex = CG.X[k] - CG.X[m],
            ez = CG.Z[k] - CG.Z[m];
          if (CG.cell[k] >= 0 && d2 >= ex * ex + ez * ez) continue;
          return false;
        }
  }
  return true;
}

/* ---------- 行船 ---------- */
class Vessel {
  constructor(type, dir, mode, v0, x, z, o = {}) {
    const b = (this.b = mkBoat(BRN, type, { mast: o.mast === undefined ? 1 : o.mast })),
      S = (this.S = b.S);
    Object.assign(this, { dir, mode, v0, v: v0, odo: BRN.f() * 3, gen: 0, big: S.L > 12, rowK: 0, poleK: 0, ex: 0, wait: 0 });
    this.lane = dir > 0 ? Boats.up : Boats.dn;
    this.s = this.lane.proj(x, z)[0];
    this.ds = 0;
    this.name = o.name || '';
    this.tip = [0, 0, 0];
    this.ell = o.ell || 2.4;
    this.sc = [];
    this.pol = [];
    this.pull = [];
    this.wave = [];
    this.pose(this.s);
    this.crew(o);
    cabinFolk(b, 760 + Boats.list.length);
    this.u = this.bridgeU();
    if (mode === 'tow') {
      this.haul = new Haul(this);
      this.rejoin = 0;
    }
  }
  man(role, act, lx, lz, lyaw, o = {}) {
    const p = mkMan(BRN, Object.assign({ role, act }, o)),
      S = this.S;
    p.M = this.b.M;
    p.lx = lx;
    p.lz = lz;
    p.lyaw = lyaw;
    p.ly = o.roof ? S.roof(lx, lz) : S.deck(lz) + 0.01;
    p.boat = this.b;
    this.b.crew.push(p);
    return p;
  }
  crew(o) {
    const S = this.S,
      l = S.L / 2,
      big = this.big,
      sculls = e => {
        const rows = big ? (e < 0 ? [0, 1, 2, 3] : [0, 1, 3]) : [0];
        for (const i of rows)
          for (const s of big ? [1, -1] : [1]) {
            const r = big ? 1.1 + i * 0.92 : 1.05,
              z = e * (l - r),
              m = this.man('boatman', 'scull', s * (big ? 0.52 : 0.46), z, (-s * PI) / 2);
            this.sc.push({ m, r, s, e, D: S.deck(z) });
          }
      };
    if (this.mode === 'scull') {
      sculls(-1);
      if (o.bow) sculls(1);
    }
    if (this.mode === 'tow') {
      // 篙手六名、掌舵一名、收放桅索两名
      const w = big ? l * 0.7 : 0,
        z1 = l * 0.845,
        z2 = (S.cabin[1] + w) / 2 + 0.1,
        z3 = S.cabin[0] - 1.9;
      [
        [z1, 1, 0],
        [z2, -1, 0.33],
        [z1, -1, 0.5],
        [z2, 1, 0.83],
        [z3, 1, 0.2],
        [z3, -1, 0.7]
      ].forEach(([z, s, f]) => {
        const m = this.man('boatman', 'punt', s * (S.hb(z) - 0.32), z, 0, { props: ['punt'], sx: s * 1.45 });
        this.pol.push({ m, f });
      });
      this.man('boatman', 'steer', -0.42, -l + 1.35, 0, { hat: 'douli' });
      for (const s of [1, -1]) this.pull.push(this.man('boatman', 'stand', s * 0.55, S.cabin[1] - 0.8, PI, { roof: 1 }));
    }
    if (big) {
      this.wave.push(
        this.man('boatman', 'stand', 0.35, S.cabin[0] + 1.6, 0.2, { roof: 1, sd: 0.2 }),
        this.man('boatman', 'stand', -0.7, S.cabin[0] + 3.0, -0.4, { roof: 1, sd: 0.8 })
      );
      if (this.mode === 'tow' || !o.bow) this.wave.push(this.man('boatman', 'stand', 0.0, l * 0.93, 0.1, { sd: 0.7 }));
      this.man('merchant', 'gaze', 0.9, S.cabin[0] + 0.9, 1.2, { roof: 1 });
      if (o.bow === undefined && this.mode === 'scull') {
        this.man('man', 'gaze', -0.7, l * 0.6, -0.5);
        this.man('boatman', 'squat', 0.8, l * 0.52, 1.0);
      }
    } else {
      this.man(BRN.pick(['man', 'merchant', 'scholar']), 'ground', 0.1, l * 0.52, BRN.r(-0.6, 0.6));
      if (this.dir > 0) {
        const z = l * 0.8;
        this.pol.push({ m: this.man('boatman', 'punt', S.hb(z) - 0.28, z, 0, { props: ['punt'], sx: 1.35 }), f: 0.3 });
      } else this.man('boatman', 'stand', -0.2, l * 0.74, -0.2);
    }
  }
  /* 船位：航道上 s 处，船头船尾两点定向 */
  pose(s) {
    const L = this.lane,
      l = this.S.L * 0.36,
      a = L.at(s + l),
      b = L.at(s - l),
      B = this.b;
    B.x = (a[0] + b[0]) / 2;
    B.z = (a[1] + b[1]) / 2;
    B.yaw = Math.atan2(a[0] - b[0], a[1] - b[1]);
    return B;
  }
  hullAt(s) {
    const L = this.lane,
      l = this.S.L * 0.36,
      a = L.at(s + l),
      b = L.at(s - l);
    return hullOf((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(a[0] - b[0], a[1] - b[1]), this.S);
  }
  bridgeU() {
    return RB.local(this.b.x, this.b.z)[1] * -this.dir;
  } // 离虹桥中线的路程：未到为负
  tipAt() {
    const b = this.b,
      S = this.S;
    if (!S.mast) {
      this.tip[0] = b.x;
      this.tip[2] = b.z;
      return;
    }
    const c = Math.cos(b.yaw),
      s = Math.sin(b.yaw);
    this.tip[0] = b.x + s * S.mast.z;
    this.tip[1] = b.y + S.mast.y + S.mast.h;
    this.tip[2] = b.z + c * S.mast.z;
  }
  step(dt) {
    const b = this.b,
      S = this.S,
      F = Boats.list;
    this.pose(this.s);
    this.u = this.bridgeU();
    let lim = this.v0;
    this.why = '';
    for (const o of F)
      if (o !== this && o.dir === this.dir && o.s > this.s) {
        const g = o.s - this.s - (o.S.L + S.L) / 2;
        const m = this.v0 * clamp((g - 9) / 7, 0, 1);
        if (m < lim) {
          lim = m;
          this.why = '前船';
        }
      }
    if (this.dir < 0) {
      if (Crowd.tick % 10 === this.b.id % 10 || this.yv === undefined) this.yv = this.yieldTo();
      if (this.yv < lim) {
        lim = this.yv;
        this.why = '会船';
      }
    }
    // 桅杆：桥前放倒，过了桥再立
    if (S.mast) {
      const down = this.u > -27 && this.u < 13.4,
        m = b.mast,
        w = down ? Math.max(0, m - dt / 12) : Math.min(1, m + dt / 10);
      this.mv = w !== m;
      b.mast = w;
      if (down && this.u > -(RB.hw + 3 + S.mast.z) - 6 && this.u < 0 && w > 0.02) {
        lim = Math.min(lim, 0.12);
        this.why = '放桅';
      }
    }
    this.tipAt();
    const H = this.haul;
    if (H) {
      // 收纤、挂纤
      if (H.on && this.u < 0 && (this.u > -31 || (this.u > -39 && H.slack > 0.2))) {
        H.on = 0;
        this.rejoin = Boats.rejoin(this);
      } else if (!H.on && this.u > 20 && b.mast > 0.99 && H.far(H.s) <= ROPE_L) {
        H.on = 1;
        H.k = 0;
      }
      H.step(dt);
      this.towing = H.on && H.k > 0.9;
      if (this.towing && H.slack > 0.1) {
        lim = Math.min(lim, this.v0 * clamp(1 - (H.slack - 0.1) / 0.5, 0, 1));
        this.why = '等纤夫';
      }
    }
    let tg = lim;
    if (this.mode === 'scull') tg *= 1 + 0.16 * Math.cos((2 * TAU * this.odo) / this.ell + 2.4);
    this.v += clamp(tg - this.v, -0.16 * dt, 0.11 * dt) * (this.mode === 'scull' ? 3 : 1);
    if (this.v < 0.004 && lim < 0.004) this.v = 0;
    const d = this.v * dt;
    this.ds = d;
    this.s += d;
    this.odo += d;
    this.wait = this.v < 0.05 ? this.wait + dt : 0;
    this.poleK += ((H ? !this.towing : this.pol.length > 0) && this.v > 0.02 ? 1 : -1) * dt * 1.2;
    this.poleK = clamp(this.poleK, 0, 1);
    this.ex = sstep(-34, -14, this.u) * (1 - sstep(4, 16, this.u));
    this.pose(this.s);
    if (this.s > this.lane.len - 7 - (H ? 0 : 0)) this.renew();
  }
  /* 下水船让上水船：照现在的速度往前推演一分多钟，若会蹭上就先慢下来 */
  yieldTo() {
    const U = Boats.list.filter(
      o => o.dir > 0 && o.S.L + this.S.L > 24 && Math.abs(o.b.x - this.b.x) < 90 && Math.abs(o.b.z - this.b.z) < 90
    );
    if (!U.length) return 9;
    let best = 0,
      bm = -9;
    for (const f of [1, 0.7, 0.45, 0.2, 0]) {
      let m = 9;
      for (let t = 0; t <= 80 && m > 0.4; t += 1) {
        const A = this.hullAt(this.s + this.v0 * f * t);
        for (const o of U) m = Math.min(m, hullGap(A, o.hullAt(o.s + Math.min(o.v0, o.v + 0.05) * t)));
      }
      if (m > 0.5) return this.v0 * f + (f === 1 ? 9 : 0);
      if (m > bm) {
        bm = m;
        best = f;
      }
    }
    return this.v0 * best;
  }
  /* 走进雾里，从航道另一头重新进来 */
  renew() {
    for (const o of Boats.list)
      if (o !== this && o.dir === this.dir && o.s < 14 + (o.S.L + this.S.L) / 2 + 12) {
        this.v = 0;
        this.s = Math.min(this.s, this.lane.len - 6.9);
        return;
      }
    if (this.haul && !this.haul.on) return;
    this.s = 6;
    this.ds = 0;
    this.gen++;
    this.v = this.v0;
    this.b.mast = 1;
    this.pose(this.s);
    this.tipAt();
    this.u = this.bridgeU();
    if (this.haul) {
      this.haul.k = 1;
      this.haul.on = 1;
      this.haul.settle();
      for (const m of this.haul.men) m.gen++;
    }
  }
  /* ---- 画 ---- */
  draw() {
    const b = this.b,
      S = this.S,
      al = View.al,
      T = View.T,
      s = this.s - this.ds * (1 - al),
      odo = this.odo - this.ds * (1 - al);
    this.pose(s);
    const sd = b.sd * 20;
    b.heave = 0.035 * Math.sin(T * 0.9 + sd);
    b.pitch = 0.007 * Math.sin(T * 0.7 + sd * 2);
    const ph = (TAU * odo) / this.ell;
    b.roll = 0.01 * Math.sin(T * 0.8 + sd) + (this.mode === 'scull' ? 0.012 * Math.sin(ph) : 0);
    const l = View.lod(b.x, b.y, b.z, S.mast ? 9 : 4, S.L * 0.7);
    b.vis = l;
    if (l < 0) return;
    const A = 0.105 * clamp(this.v / (this.v0 * 0.4), 0.15, 1);
    if (this.mode === 'scull') {
      b.sc1 = A * Math.sin(ph);
      if (this.sc.some(q => q.e > 0)) b.sc2 = A * Math.sin(ph + 1.3);
    }
    const k = this.lane,
      c1 = k.at(s + 8),
      c0 = k.at(s - 8);
    b.rud = clamp(wrapA(Math.atan2(c1[2], c1[3]) - Math.atan2(c0[2], c0[3])) * -1.1, -0.6, 0.6);
    boatMatrix(b);
    drawBoat(b, l, 1);
    Boats.shade(b);
    Boats.drawn++;
    for (const q of this.sc) {
      const a = q.e < 0 ? b.sc1 : b.sc2,
        d = -q.e * Math.sin(a) * q.r;
      q.m.hz = 0.52 - q.s * d;
      q.m.hh = S.scY(q.e, q.r) + 0.03 - q.D;
    }
    for (const q of this.pol) {
      const C = PUSH + LIFT,
        w = ((odo / C + q.f) % 1) * C,
        m = q.m;
      if (this.poleK > 0.5) {
        if (w < PUSH) {
          m.act = 'punt';
          m.osc = w / PUSH;
        } else {
          m.act = 'puntUp';
          m.osc = (w - PUSH) / LIFT;
        }
      } else m.act = 'poleRest';
    }
    for (const m of this.pull) m.act = this.mv ? 'hauler' : 'stand';
    for (const m of this.wave) {
      m.act = this.ex > 0.3 ? (m.sd > 0.6 ? 'shout' : 'wavearm') : m.sd > 0.6 ? 'gaze' : 'stand';
      m.ex = this.ex;
    }
    Boats.crew(b);
    if (S.mast && l < 2) {
      mastTop(b, _q0);
      mulPt(b.M, _q0[0], _q0[1], _q0[2], _q0);
      mulPt(b.M, 0, S.gun(S.L * 0.47) + 0.1, S.L * 0.47, _q1);
      Ropes.add(_q0[0], _q0[1], _q0[2], _q1[0], _q1[1], _q1[2], this.mv ? 0.1 : b.mast > 0.9 ? 0.15 : 0.5, 0.016, 8);
      // 桅顶往两舷立柱拉的一把支索；桅一放就松掉收走
      const w = 0.013 * sstep(0.55, 0.95, b.mast);
      if (w > 0.001)
        for (const z of S.stay)
          for (const e of [1, -1]) {
            const q = S.tie(z);
            mulPt(b.M, e * q[0], q[1], z, _q1);
            Ropes.add(_q0[0], _q0[1], _q0[2], _q1[0], _q1[1], _q1[2], 0.06 + 0.5 * (1 - b.mast), w, 5);
          }
      if (this.mv)
        for (const m of this.pull) {
          mulPt(b.M, m.lx, m.ly + 1.25, m.lz - 0.4, _q1);
          Ropes.add(_q0[0], _q0[1], _q0[2], _q1[0], _q1[1], _q1[2], 0.05, 0.012, 5);
        }
    }
    Boats.wake(this, s);
  }
  /* 纤绳：桅顶 → 末一名纤夫的肩 → 一个个往前 */
  rope() {
    const H = this.haul;
    if (!H || H.k <= 0.02 || (this.b.vis === -1 && View.lod(H.men[0].x, H.men[0].y, H.men[0].z, 2, 2) < 0)) return;
    const b = this.b;
    boatMatrix(b);
    mastTop(b, _q0);
    mulPt(b.M, _q0[0], _q0[1], _q0[2], _q0);
    const p = H.men.map(m => {
      const g = m.segs[0],
        al = View.al,
        x = lerp(g.px, g.x, al),
        z = lerp(g.pz, g.z, al),
        y = lerp(g.py, g.y, al),
        w = g.yaw;
      return [x + Math.sin(w) * 0.1, y + 1.24, z + Math.cos(w) * 0.1];
    });
    const far = hypot(p[0][0] - _q0[0], p[0][2] - _q0[2]),
      sl = Math.max(0, ROPE_L - far),
      sag = H.on ? 0.3 + 1.6 * Math.min(1.2, sl) + (1 - H.k) * 3.2 : 0.3 + (1 - H.k) * 6;
    H.sag = sag;
    if (H.on || H.k > 0.05) Ropes.add(_q0[0], _q0[1], _q0[2], p[0][0], p[0][1], p[0][2], Math.min(sag, 5.2), 0.02, 18);
    for (let i = 1; i < 5; i++) Ropes.add(p[i - 1][0], p[i - 1][1], p[i - 1][2], p[i][0], p[i][1], p[i][2], 0.02, 0.016, 3);
  }
}

const Boats = {
  list: [],
  ties: [],
  drawn: 0,
  wk: null,
  /* 泊船的缆桩、卸粮的跳板和粮堆要赶在静态场景合并、障碍登记之前摆好 */
  prep() {
    const taken = [];
    for (const b of Moored) {
      const S = b.S,
        l = S.L / 2;
      cabinFolk(b, 720 + Moored.indexOf(b));
      b.ties = [];
      b.vis = -1;
      for (const e of b.perp ? [1, 1] : [1, -1]) {
        const i = b.ties.length,
          lz = b.perp ? l * 0.92 : e * l * 0.84,
          sd = b.perp ? (i ? 1 : -1) : 0,
          o = mulPt(b.M, 1, 0, 0, [0, 0, 0]),
          side = b.perp ? sd : (o[0] - b.x) * b.bank[0] + (o[2] - b.z) * b.bank[1] > 0 ? 1 : -1,
          lx = side * (S.hb(lz) - 0.08),
          p = mulPt(b.M, lx, S.gun(lz) + 0.08, lz, [0, 0, 0]);
        let q = null;
        if (b.row) {
          let bd = 9;
          for (const c of Moored)
            if (c !== b && !c.row)
              for (const f of [-0.84, -0.4, 0, 0.4, 0.84])
                for (const s of [1, -1]) {
                  const w = mulPt(c.M, s * (c.S.hb((f * c.S.L) / 2) - 0.08), c.S.gun((f * c.S.L) / 2) + 0.08, (f * c.S.L) / 2, [0, 0, 0]),
                    d = hypot(w[0] - p[0], w[2] - p[2]);
                  if (d < bd) {
                    bd = d;
                    q = w;
                  }
                }
        } else {
          const fx = Math.sin(b.yaw) * (b.perp ? 0 : e),
            fz = Math.cos(b.yaw) * (b.perp ? 0 : e),
            rx = Math.cos(b.yaw) * sd,
            rz = -Math.sin(b.yaw) * sd;
          for (let d = 0.2; d < 7 && !q; d += 0.1) {
            const x = p[0] + b.bank[0] * d + fx * Math.min(1.6, d * 0.7) + rx * Math.min(1.1, d * 0.6),
              z = p[2] + b.bank[1] * d + fz * Math.min(1.6, d * 0.7) + rz * Math.min(1.1, d * 0.6);
            if (riverSD(x, z) > 0.55 && !taken.some(t => hypot(t[0] - x, t[1] - z) < 0.8) && this.offPath(x, z)) {
              const y = groundY(x, z);
              q = [x, y + 0.42, z];
              taken.push([x, z]);
              const P = new Pen(x, y, z, 0, 1, 1, '缆桩', 0);
              P.c.tex(TX.wood).col([0.46, 0.33, 0.21]).edge(1);
              P.c.rod([0, -0.3, 0], [0, 0.52, 0], 0.075, 0.065, 7, 3);
              Obst.circle(x, z, 0.09, '缆桩');
            }
          }
        }
        if (q) b.ties.push({ lx, ly: S.gun(lz) + 0.08, lz, q });
      }
    }
    this.ports = [];
    const M1 = Moored.find(b => b.unload === 1),
      M2 = Moored.find(b => b.unload === 2);
    if (M1)
      this.ports.push(
        new PorterLine(M1, {
          n: 9,
          side: -1,
          pile: [132.7, 0.35],
          dx: 0.42, // 货堆画得往里让一点，放下包转身的人腿不蹭着
          r: 0.95,
          kind: 'sack',
          out: [
            [123.9, -0.5],
            [125.4, 0.15],
            [127.6, 0.75],
            [129.7, 0.85],
            [131.25, 0.75]
          ],
          back: [
            [131.1, -0.35],
            [129.6, -0.55],
            [127.2, -0.75],
            [124.9, -1.75],
            [123.0, -1.75],
            [122.2, -0.55]
          ],
          boss: [
            [131.7, -1.35, 0.5, 'write'],
            [130.2, -1.75, 0.9, 'point']
          ]
        })
      );
    if (M2)
      this.ports.push(
        new PorterLine(M2, {
          n: 1,
          side: 1,
          pile: [-68.45, -19.75],
          dx: 0.36,
          dz: -0.42,
          r: 0.6,
          kind: 'pole',
          out: [
            [-68.35, -15.7],
            [-68.75, -17.0],
            [-68.62, -18.55]
          ],
          back: [
            [-67.95, -18.45],
            [-67.85, -17.2],
            [-67.65, -16.0]
          ],
          boss: []
        })
      );
  },
  offPath(x, z) {
    const T = this.tow || (this.tow = new Path(catmull(TOWPATH, 6), 0.5)),
      q = T.proj(x, z);
    return Math.abs(q[1]) > 0.5;
  },
  init(scene) {
    this.up = new Path(catmull(LANE_UP, 8), 0.4);
    this.dn = new Path(catmull(LANE_DN, 8), 0.4);
    this.tow = this.tow || new Path(catmull(TOWPATH, 6), 0.5);
    const A = (...a) => {
      const v = new Vessel(...a);
      this.list.push(v);
      return v;
    };
    A('ke2', 1, 'tow', 0.56, -47.6, -38, { name: '上水客船甲' });
    A('ke', 1, 'tow', 0.56, 18, -4.3, { name: '过桥客船', mast: 0.9 });
    A('ke', 1, 'tow', 0.56, 78, 5.6, { name: '上水客船乙' });
    A('peng', 1, 'scull', 0.56, 131, 33, { name: '上水篷船', ell: 1.5 });
    A('ke2', -1, 'scull', 0.92, -50.6, -14.6, { name: '摇橹客船', ell: 2.5 });
    A('cao', -1, 'scull', 0.92, 1, 1.2, { name: '前后摇橹漕船', bow: 1, ell: 2.4, mast: 0 });
    A('peng', -1, 'scull', 0.86, 60, 11.6, { name: '下水篷船甲', ell: 1.7 });
    A('peng', -1, 'scull', 0.86, 109, 28.6, { name: '下水篷船乙', ell: 1.7 });
    for (const v of this.list) {
      v.tipAt();
      if (v.haul) {
        const u = v.u;
        if (u > -31 && u < 20) {
          v.haul.on = 0;
          v.haul.k = 0;
          v.rejoin = this.rejoin(v);
        }
        v.haul.settle();
      }
    }
    if (this.ports) for (const p of this.ports) p.init();
    Crowd.pre.push(dt => {
      for (const v of this.list) v.step(dt);
      if (this.ports) for (const p of this.ports) p.step(dt);
    });
    if (scene) {
      this.wk = new Wakes(scene);
    }
  },
  /* 过桥之后重新挂纤的地方：桅顶离此正好一纤 */
  rejoin(v) {
    const L = v.lane,
      l = v.S.L * 0.36;
    let c = v.s;
    for (; c < L.len - 9; c += 0.1) {
      const q = L.at(c);
      if (RB.local(q[0], q[1])[1] < -21) break;
    }
    const a = L.at(c + l),
      b = L.at(c - l),
      yaw = Math.atan2(a[0] - b[0], a[1] - b[1]),
      x = (a[0] + b[0]) / 2 + Math.sin(yaw) * v.S.mast.z,
      z = (a[1] + b[1]) / 2 + Math.cos(yaw) * v.S.mast.z,
      T = this.tow;
    let s = T.proj(x, z)[0];
    while (s < T.len - 8) {
      const p = T.at(s);
      if (hypot(p[0] - x, p[1] - z) >= ROPE_L) break;
      s += 0.05;
    }
    return s;
  },
  crew(b) {
    const o = _q2;
    for (const p of b.crew) {
      mulPt(b.M, p.lx, p.ly, p.lz, o);
      const k = View.lod(o[0], o[1], o[2], 1.7, 2.6);
      if (k < 0) continue;
      Show.t(p);
      drawMan(p, k, 1);
      Show.man++;
    }
  },
  moored(b) {
    const T = View.T,
      sd = b.sd * 20,
      calm = b.unload ? 0.3 : 1;
    b.x = b.x0 + b.bank[0] * 0.05 * calm * Math.sin(T * 0.35 + sd);
    b.z = b.z0 + b.bank[1] * 0.05 * calm * Math.sin(T * 0.35 + sd);
    b.yaw = b.yaw0 + 0.006 * calm * Math.sin(T * 0.27 + sd);
    b.heave = 0.04 * calm * Math.sin(T * 0.85 + sd * 1.7);
    b.roll = 0.016 * calm * Math.sin(T * 0.75 + sd);
    b.pitch = 0.007 * calm * Math.sin(T * 0.6 + sd * 1.3);
    const l = View.lod(b.x, b.y, b.z, 4, b.S.L * 0.62);
    b.vis = l;
    if (l < 0) return;
    boatMatrix(b);
    drawBoat(b, l, 1);
    this.shade(b);
    this.drawn++;
    this.crew(b);
    if (l < 2)
      for (const t of b.ties) {
        mulPt(b.M, t.lx, t.ly, t.lz, _q0);
        const d = hypot(_q0[0] - t.q[0], _q0[2] - t.q[2]);
        Ropes.add(_q0[0], _q0[1], _q0[2], t.q[0], t.q[1], t.q[2], Math.min(0.35, 0.05 + d * 0.06), 0.02, 7);
      }
  },
  draw() {
    this.drawn = 0;
    if (this.wk) this.wk.begin();
    for (const b of Moored) this.moored(b);
    for (const v of this.list) v.draw();
    for (const v of this.list) v.rope();
    if (this.wk) this.wk.end();
    let e = 0;
    for (const v of this.list) if (v.dir > 0) e = Math.max(e, v.ex);
    this.ex = e;
  },
  shade(b) {
    const S = b.S,
      s = Math.sin(b.yaw),
      c = Math.cos(b.yaw);
    for (const z of [-0.26, 0.26])
      Blobs.s.add(b.x + s * z * S.L, WORLD.river - 0.01, b.z + c * z * S.L, b.yaw, S.B * 0.74, S.L * 0.34, 0.62, 0, 0, 0);
  },
  wake(v, s) {
    if (this.wk && v.b.vis < 2) this.wk.add(v, s);
  },
  people() {
    const O = [];
    for (const b of Moored.concat(this.list.map(v => v.b))) {
      boatMatrix(b);
      for (const p of b.crew) {
        mulPt(b.M, p.lx, p.ly, p.lz, _q2);
        O.push({ id: p.id, group: 'boat' + b.id, role: p.role, act: p.act, x: _q2[0], y: _q2[1], z: _q2[2], r: 0.25, walking: false });
      }
    }
    return O;
  },
  info() {
    const cir = (b, S) => {
      const h = S.L / 2 - S.B / 2,
        n = Math.max(2, Math.ceil((2 * h) / (S.B * 0.45))),
        o = [];
      for (let i = 0; i <= n; i++) {
        const t = lerp(-h, h, i / n);
        o.push({ x: b.x + Math.sin(b.yaw) * t, z: b.z + Math.cos(b.yaw) * t, r: S.B / 2 });
      }
      return o;
    };
    return this.list
      .map(v => {
        v.pose(v.s);
        v.tipAt();
        const H = v.haul;
        return {
          id: v.b.id,
          name: v.name,
          type: v.S.name,
          moored: false,
          direction: v.dir > 0 ? '上水' : '下水',
          mode: H ? (v.towing ? '纤挽' : '撑篙') : '摇橹',
          x: v.b.x,
          z: v.b.z,
          y: WORLD.river,
          yaw: v.b.yaw,
          length: v.S.L,
          beam: v.S.B,
          r: v.S.L / 2,
          circles: cir(v.b, v.S),
          speed: v.v,
          odometer: v.odo,
          strokeLength: H ? PUSH + LIFT : v.ell,
          stroke: H ? v.odo / (PUSH + LIFT) : v.odo / v.ell,
          mast: v.S.mast ? v.b.mast : null,
          toBridge: v.u,
          why: v.why,
          gen: v.gen,
          rope: H
            ? {
                attached: !!H.on,
                taut: !!v.towing,
                length: H.far(H.s),
                nominal: ROPE_L,
                sag: H.sag || 0,
                from: v.tip.slice(),
                haulers: H.men.map(m => ({ x: m.x, y: m.y, z: m.z, speed: m.v }))
              }
            : null
        };
      })
      .concat(
        Moored.map(b => ({
          id: b.id,
          type: b.S.name,
          moored: true,
          x: b.x,
          z: b.z,
          y: WORLD.river,
          yaw: b.yaw,
          length: b.S.L,
          beam: b.S.B,
          r: b.S.L / 2,
          circles: cir(b, b.S),
          speed: 0,
          ties: (b.ties || []).map(t => {
            mulPt(boatMatrix(b), t.lx, t.ly, t.lz, _q0);
            return { from: _q0.slice(), to: t.q.slice(), length: hypot(_q0[0] - t.q[0], _q0[2] - t.q[2]) };
          })
        }))
      );
  },
  count() {
    let n = 0;
    for (const b of Moored) n += b.crew.length;
    for (const v of this.list) n += v.b.crew.length;
    return { people: n, sailing: this.list.length, moored: Moored.length };
  }
};

/* ---------- 船后水痕：贴着航道的两条渐宽的带 ---------- */
class Wakes {
  constructor(scene) {
    const c = (this.cap = 1400);
    this.P = new Float32Array(c * 3);
    this.S = new Float32Array(c * 4);
    this.I = new Uint16Array(c * 6);
    const G = (this.G = new THREE.BufferGeometry()),
      at = (a, n) => {
        const A = new THREE.BufferAttribute(a, n);
        A.setUsage(THREE.DynamicDrawUsage);
        return A;
      };
    G.setAttribute('position', at(this.P, 3));
    G.setAttribute('aS', at(this.S, 4));
    G.setIndex(at(this.I, 1));
    this.m = new THREE.Mesh(G, makeWakeMat());
    this.m.frustumCulled = false;
    this.m.matrixAutoUpdate = false;
    this.m.renderOrder = 1;
    scene.add(this.m);
  }
  begin() {
    this.n = 0;
    this.k = 0;
  }
  add(v, s) {
    const S = v.S,
      N = 22,
      B = v.b,
      str = clamp(v.v / 0.5, 0, 1);
    if (str < 0.03) return;
    const y = WORLD.river + 0.02,
      L = v.lane;
    for (const g of [1, -1]) {
      if (this.n + (N + 1) * 2 > this.cap) return;
      const n0 = this.n;
      for (let i = 0; i <= N; i++) {
        const u = i / N,
          back = u * S.L * 2.1 - 0.5,
          z = S.L / 2 - back;
        let x0, z0, tx, tz, hb;
        if (z > -S.L / 2) {
          hb = S.hb(z) * 0.93;
          x0 = B.x + Math.sin(B.yaw) * z;
          z0 = B.z + Math.cos(B.yaw) * z;
          tx = Math.sin(B.yaw);
          tz = Math.cos(B.yaw);
        } else {
          hb = S.hb(-S.L / 2) * 0.93 + (-S.L / 2 - z) * 0.06;
          const q = L.at(s + z);
          const w = sstep(0, 6, -S.L / 2 - z),
            bx = B.x + Math.sin(B.yaw) * z,
            bz = B.z + Math.cos(B.yaw) * z;
          x0 = lerp(bx, q[0], w);
          z0 = lerp(bz, q[1], w);
          tx = q[2];
          tz = q[3];
        }
        const wd = 0.3 + u * 2.3;
        for (const e of [0, 1]) {
          const o = g * (hb + e * wd),
            a = this.n++;
          this.P[a * 3] = x0 - tz * o * -1;
          this.P[a * 3 + 1] = y;
          this.P[a * 3 + 2] = z0 - tx * o;
          this.S[a * 4] = s + z;
          this.S[a * 4 + 1] = e;
          this.S[a * 4 + 2] = str * Math.pow(1 - u, 0.8) * Math.min(1, u * 14 + 0.2);
          this.S[a * 4 + 3] = 0;
        }
        if (i) {
          const a = n0 + (i - 1) * 2,
            I = this.I;
          I[this.k++] = a;
          I[this.k++] = a + 1;
          I[this.k++] = a + 3;
          I[this.k++] = a;
          I[this.k++] = a + 3;
          I[this.k++] = a + 2;
        }
      }
    }
  }
  end() {
    const G = this.G;
    G.setDrawRange(0, this.k);
    this.m.visible = this.k > 0;
    for (const k of ['position', 'aS']) {
      G.attributes[k].updateRange.count = this.n * G.attributes[k].itemSize;
      G.attributes[k].needsUpdate = true;
    }
    G.index.updateRange.count = this.k;
    G.index.needsUpdate = true;
  }
}

/* ---------- 脚夫过跳板卸粮：从舱口扛起粮包，走一块跳板上岸，放到粮堆，再走另一块跳板回船 ---------- */
class PorterLine {
  constructor(b, o) {
    this.b = b;
    this.o = o;
    const S = b.S,
      l = S.L / 2,
      big = S.B > 3;
    b.ties = b.ties || [];
    const Y = (x, z) => groundY(x, z),
      dk = (lx, lz) => {
        const q = mulPt(b.M, lx, S.deck(lz) + 0.02, lz, [0, 0, 0]);
        return [q[0], q[2], q[1]];
      },
      px = big ? 0.72 : 0.42,
      pz = l * 0.955,
      len = big ? 2.35 : 2.0;
    const plank = s => {
      const a = mulPt(b.M, s * px, S.gun(pz) + 0.13, pz, [0, 0, 0]),
        e = [a[0] + Math.sin(b.yaw) * len, 0, a[2] + Math.cos(b.yaw) * len];
      e[1] = Y(e[0], e[2]) + 0.07;
      const P = new Pen(0, 0, 0, 0, 1, 1, '跳板', 0),
        g = P.c;
      g.reset();
      g.edge(1).tex(TX.plank).col([0.68, 0.53, 0.35]);
      g.beam(a[0] - Math.sin(b.yaw) * 0.5, a[1] + 0.03, a[2] - Math.cos(b.yaw) * 0.5, e[0], e[1] - 0.04, e[2], 0.5, 0.07);
      for (let i = 1; i < 7; i++) {
        const t = i / 7;
        g.beam(
          lerp(a[0], e[0], t) - Math.cos(b.yaw) * 0.24,
          lerp(a[1], e[1], t) + 0.03,
          lerp(a[2], e[2], t) + Math.sin(b.yaw) * 0.24,
          lerp(a[0], e[0], t) + Math.cos(b.yaw) * 0.24,
          lerp(a[1], e[1], t) + 0.03,
          lerp(a[2], e[2], t) - Math.sin(b.yaw) * 0.24,
          0.05,
          0.035
        );
      }
      return [a, e];
    };
    const g = o.side,
      A = plank(g),
      B = plank(-g),
      c1 = S.cabin[1],
      T = o.pile,
      mid = big ? l * 0.7 : 0,
      wide = (big ? S.hb(mid) - 0.46 : S.hb(l * 0.55) - 0.36) * g,
      nd = [];
    const add = (p, load, k) => nd.push([p[0], p[1], p[2], load, k]);
    // 船上：舱口取货 → 沿一侧船舷到跳板；岸上：到粮堆放下 → 折回另一块跳板 → 沿另一侧船舷回舱口
    add(dk(0.0, c1 + 0.62), 1, 'd');
    add(dk(wide * 0.8, c1 + 0.95), 1, 'd');
    if (big) {
      add(dk(wide, mid - 0.5), 1, 'd');
      add(dk(wide * 0.98, mid + 0.5), 1, 'd');
    }
    add(dk(px * g * 1.02, pz - 0.9), 1, 'd');
    add([A[0][0], A[0][2], A[0][1] + 0.07], 1, 'p');
    add([A[1][0], A[1][2], A[1][1]], 1, 's');
    for (const p of o.out) add([p[0], p[1], Y(p[0], p[1])], 1, 's');
    const iD = nd.length - 1;
    for (const p of o.back) add([p[0], p[1], Y(p[0], p[1])], 0, 's');
    add([B[1][0], B[1][2], B[1][1]], 0, 's');
    add([B[0][0], B[0][2], B[0][1] + 0.07], 0, 'p');
    add(dk(-px * g * 1.02, pz - 0.9), 0, 'd');
    if (big) {
      add(dk(-wide * 0.98, mid + 0.5), 0, 'd');
      add(dk(-wide, mid - 0.5), 0, 'd');
    }
    add(dk(-wide * 0.8, c1 + 0.95), 0, 'd');
    nd.push(nd[0].slice());
    this.nd = nd;
    const D = catmull(
        nd.map(p => [p[0], p[1], p[2]]),
        8
      ),
      acc = [0];
    for (let i = 1; i < D.length; i++) acc.push(acc[i - 1] + hypot(D[i][0] - D[i - 1][0], D[i][1] - D[i - 1][1]));
    this.len = acc[acc.length - 1];
    this.D = D;
    this.acc = acc;
    const node = i => acc[Math.min(D.length - 1, i * 8)],
      sDrop0 = 0;
    this.sDrop = node(iD);
    this.sPick = 0;
    const sho = nd.map((p, i) => (p[4] === 's' ? i : -1)).filter(i => i >= 0);
    this.sh0 = node(sho[0]);
    this.sh1 = node(sho[sho.length - 1]);
    {
      const P = pen(T[0] + (o.dx || 0), T[1] + (o.dz || 0), 0.3, 2, 1.2, '粮堆');
      K.goods(P, 0, 0, 0, 'bales', big ? 13 : 5, big ? 1.0 : 0.6, 5);
      Obst.circle(T[0], T[1], o.r, '粮堆');
      for (const [x, z, yaw, act] of o.boss)
        act === 'write'
          ? man('merchant', x, z, yaw, act, { ob: 1, seat: 0.3, props: ['perch', 'book', 'brush'] }) // 坐在货包上点数
          : man('official', x, z, yaw, act, { ob: 1 });
    }
  }
  at(s) {
    const A = this.acc,
      D = this.D;
    s = ((s % this.len) + this.len) % this.len;
    let lo = 0,
      hi = A.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (A[m] <= s) lo = m;
      else hi = m;
    }
    const t = (s - A[lo]) / (A[hi] - A[lo] || 1),
      p = D[lo],
      q = D[hi];
    return [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t), Math.atan2(q[0] - p[0], q[1] - p[1])];
  }
  init() {
    this.men = [];
    const n = this.o.n,
      T = Boats.tow;
    this.near = [];
    for (let s = 0; s < this.len; s += 0.1) {
      const p = this.at(s),
        q = T.proj(p[0], p[1]);
      this.near.push(
        s >= this.sh0 - 1.6 &&
          s <= this.sh1 + 1.6 &&
          Math.abs(q[1]) < 0.8 &&
          Math.abs(q[1]) > -1 &&
          hypot(T.at(q[0])[0] - p[0], T.at(q[0])[1] - p[1]) < 1
          ? q[0]
          : -1
      );
    }
    for (let i = 0; i < n; i++) {
      const pole = this.o.kind === 'pole',
        a = pole ? pc.porter('poleBasket') : pc.man('worker', 'sack', { props: ['sack'] }),
        m0 = a.parts[0].m,
        m1 = mkMan(TR, { role: 'worker', act: pole ? 'bundle' : 'walk', props: pole ? ['stick'] : [], body: m0.body, hat: m0.hat });
      m1.c0 = m0.c0;
      m1.c1 = m0.c1;
      m1.c2 = m0.c2;
      m1.sc = m0.sc;
      const q = mkPart('man', m1);
      const b = new Mover({ kind: '脚夫', kin: 1, hol: true, give: 0, v0: pole ? 0.8 : 0.72, circ: a.circ, parts: [a.parts[0], q] });
      b.route = { name: '跳板' };
      b.s = (this.len * i) / n;
      b.pause = 0;
      b.live = true;
      const p = this.at(b.s);
      b.place(p[0], p[1], p[3]);
      b.commit(0);
      b.still();
      const g = b.segs[0];
      g.px = g.x;
      g.pz = g.z;
      g.pyaw = g.yaw;
      g.y = g.py = b.y = p[2];
      Crowd.live.push(b);
      this.men.push(b);
      this.load(b);
    }
  }
  load(b) {
    const on = b.s >= 0.1 && b.s < this.sDrop;
    b.parts[0].off = !on;
    b.parts[1].off = on;
    b.loaded = on;
  }
  step(dt) {
    const L = this.len,
      M = this.men;
    for (let i = 0; i < M.length; i++) {
      const b = M[i],
        f = M[(i + 1) % M.length],
        g = b.segs[0],
        own = b.n > 1 ? 2.4 : 1.15;
      g.px = g.x;
      g.pz = g.z;
      g.pyaw = g.yaw;
      g.py = g.y;
      let v = b.v0 * (b.loaded ? 1 : 1.12);
      const gap = M.length > 1 ? (((f.s - b.s) % L) + L) % L : 99;
      v = Math.min(v, Math.max(0, (gap - own) * 1.6));
      if (b.pause > 0) {
        b.pause -= dt;
        v = 0;
      }
      b.v += clamp(v - b.v, -2.4 * dt, 1.5 * dt);
      let d = b.v * dt,
        ok = false;
      if (d > 1e-5) {
        const s = b.s + d,
          k = Math.floor((((s % L) + L) % L) / 0.1) % this.near.length,
          k0 = Math.floor((((b.s % L) + L) % L) / 0.1) % this.near.length;
        let hold = false;
        if (this.near[k] >= 0 && this.near[k0] < 0)
          for (const w of Boats.list)
            if (w.haul)
              for (const h of w.haul.men) {
                const q = this.near[k] - (w.haul.s + w.haul.men.indexOf(h) * TGAP);
                if (q > -1.6 && q < 6.5) hold = true;
              }
        const p = this.at(s);
        b.place(p[0], p[1], p[3]);
        if (!hold && clearOf(b)) {
          ok = true;
          const x = b.x,
            z = b.z;
          b.commit(dt);
          const m = hypot(b.x - x, b.z - z);
          b.dist += m;
          if (b.s < this.sDrop && s >= this.sDrop) b.pause = 1.1 + (b.id % 3) * 0.25;
          b.s = s;
          if (b.s >= L) {
            b.s -= L;
            b.pause = 1.5 + (b.id % 4) * 0.2;
          }
          g.y = b.y = p[2];
        }
      }
      if (!ok) {
        b.v = 0;
        b.still();
      }
      b.tx = Math.sin(b.yaw);
      b.tz = Math.cos(b.yaw);
      b.moving = b.v > 0.05 ? 1 : 0;
      b.wait = b.v < 0.06 ? b.wait + dt : 0;
      stride(b, dt);
      this.load(b);
    }
  }
}
