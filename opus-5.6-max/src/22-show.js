/* ============================================================
 * 22-show  把人物、牲口、车辆画出来
 *   View 由主循环每帧填好：仿真时间、两步之间的插值系数、按屏上高度取细节级别的函数
 * ============================================================ */
const View = { T: 0, al: 1, lod: () => 1, near: 0 };
const Blobs = {
  s: null,
  sl: [0, 0],
  init(scene) {
    this.s = new QuadSet(makeBlobMat(), 2400, true);
    this.s.m.renderOrder = 2;
    scene.add(this.s.m);
  },
  /* 地面坡度：只有桥上、桥头要紧 */
  slope(x, z) {
    const o = this.sl;
    o[0] = o[1] = 0;
    if (x > -16 && x < 22 && z > -26 && z < 22) {
      const [a, b] = RB.local(x, z);
      if (Math.abs(b) < RB.hw + 1 && Math.abs(a) < RB.half + 4) {
        const k = (walkY(x + RB.d[0] * 0.3, z + RB.d[1] * 0.3) - walkY(x - RB.d[0] * 0.3, z - RB.d[1] * 0.3)) / 0.6;
        o[0] = k * RB.d[0];
        o[1] = k * RB.d[1];
      }
    } else if (Math.abs(x - SB.x) < 7 && Math.abs(z - SB.z) < 3) o[0] = (walkY(x + 0.3, z) - walkY(x - 0.3, z)) / 0.6;
    return o;
  },
  add(x, y, z, yaw, a, b, k) {
    const q = this.slope(x, z);
    this.s.add(x, y, z, yaw, a, b, k, 0, -q[0], -q[1]);
  }
};
const lerpA = (a, b, t) => a + wrapA(b - a) * t;
const HAND = [0, 0, 0],
  HALT = [0, 0, 0],
  BACK = [0, 0, 0],
  TRACE = [
    [0, 0, 0],
    [0, 0, 0]
  ]; // 牲口两肋的套绳头
const Show = {
  man: 0,
  beast: 0,
  cart: 0,
  begin() {
    this.man = this.beast = this.cart = 0;
  },
  t(m) {
    if (m.t0 === undefined) m.t0 = m.t;
    m.t = m.t0 + View.T;
  },
  /* 一个往来的行动体：各节按两步之间插值，步相也退回相应的一点 */
  body(b) {
    const S = b.segs,
      al = View.al,
      n = S.length,
      e = S[n - 1];
    if (View.lod((b.x + e.x) / 2, b.y, (b.z + e.z) / 2, 2.2, b.tail * 0.5 + 2.6) < 0) return;
    const v = b.vs,
      mp = b.mph - b.dm * (1 - al),
      bp = b.bph - b.db * (1 - al),
      dist = b.dist - b.dd * (1 - al);
    let hand = false,
      back = false,
      trace = false;
    for (const p of b.parts) {
      if (p.off) continue;
      const g = S[p.j],
        yaw = lerpA(g.pyaw, g.yaw, al),
        c = Math.cos(yaw),
        s = Math.sin(yaw),
        gx = lerp(g.px, g.x, al),
        gz = lerp(g.pz, g.z, al),
        gy = lerp(g.py, g.y, al),
        x = gx + p.lx * c + p.lz * s,
        z = gz - p.lx * s + p.lz * c,
        m = p.m;
      if (p.t === 'man') {
        const h = 1.7 * m.sc;
        if (p.on) {
          const o = p.on;
          if (o.cul) continue;
          const q = o.pitch || 0,
            cp = Math.cos(q),
            sp = Math.sin(q),
            hy = p.ly * cp - p.lz * sp,
            hz = p.ly * sp + p.lz * cp;
          m.x = o.x + hz * s;
          m.z = o.z + hz * c;
          m.y = o.y + hy + o.dy;
        } else {
          m.x = x;
          m.z = z;
          m.y = p.lx || p.lz ? walkY(x, z) : gy;
        }
        const l = View.lod(m.x, m.y, m.z, h, 1.5);
        if (l < 0) {
          hand = false;
          continue;
        }
        this.t(m);
        m.yaw = yaw + p.lyaw;
        m.sp = p.on ? 0 : v;
        m.ph = p.ph0 + mp / m.sc;
        m.dodge = b.hol ? lerp(b.pdg, b.dg, al) : 0;
        if (m.act === 'pole') {
          const q = Blobs.slope(x, z);
          m.slp = -Math.atan(q[0] * s + q[1] * c);
        }
        drawMan(m, l, 1);
        this.man++;
        if (m.act === 'lead' && l < 2) {
          const L = m.ls > 0;
          bonePt(L ? B_RF : B_LF, L ? -JT.haX : JT.haX, JT.haY, 0.02, HAND);
          hand = true;
        }
        if (!p.on) Blobs.add(m.x, m.y, m.z, 0, 0.4 * m.sc, 0.36 * m.sc, 0.5);
        if (m.act === 'pull' && l < 2) {
          bonePt(B_CH, -0.1, 1.3, 0.02, HAND);
          const N = b.segs[p.j + 1],
            w = lerpA(N.pyaw, N.yaw, al),
            nx = lerp(N.px, N.x, al),
            nz = lerp(N.pz, N.z, al),
            ny = lerp(N.py, N.y, al),
            W = Math.sin(w),
            C = Math.cos(w);
          for (const k of [-0.13, 0.13])
            Ropes.add(HAND[0], HAND[1], HAND[2], nx + k * C + 0.78 * W, ny + 0.62, nz - k * W + 0.78 * C, 0.05, 0.012, 5);
          // 前头有驴拉套的，两根套绳从人两边过去，拴在车帮头上
          if (trace)
            for (const [q, k] of [
              [TRACE[0], 0.5],
              [TRACE[1], -0.5]
            ])
              Ropes.add(q[0], q[1], q[2], nx + k * C + 0.74 * W, ny + 0.61, nz - k * W + 0.74 * C, 0.05, 0.013, 7);
          hand = trace = false;
        }
      } else if (p.t === 'beast') {
        const l = View.lod(x, gy, z, m.S.h * 1.25, 2.0);
        if (l < 0) {
          m.cul = 1;
          hand = back = trace = false;
          continue;
        }
        m.cul = 0;
        this.t(m);
        m.x = x;
        m.z = z;
        const f = 0.55,
          y1 = walkY(x + s * f, z + c * f),
          y0 = walkY(x - s * f, z - c * f);
        m.y = (y0 + y1) / 2;
        m.pitch = -Math.atan((y1 - y0) / (2 * f));
        m.yaw = yaw;
        m.sp = v;
        m.ph = p.ph0 + bp / m.sc;
        m.pull = 0;
        drawBeast(m, l, 1);
        this.beast++;
        m.dy = PM[7] * m.sc;
        Blobs.add(x, m.y, z, yaw, m.hw * 1.9, m.S.len * 0.66, 0.55);
        if (l < 2) {
          const H = m.S.head;
          if (hand || back) {
            bonePt(BB.HEAD, 0, lerp(H[1], H[3], 0.72) - 0.06 * m.S.h, lerp(H[0], H[2], 0.72), HALT);
            const A = hand ? HAND : BACK;
            Ropes.add(A[0], A[1], A[2], HALT[0], HALT[1], HALT[2], hand ? 0.14 : 0.22, 0.009, 7);
          }
          bonePt(BB.BODY, 0, m.S.body[3][1] + m.S.body[3][3] + 0.1, -m.S.len * 0.45, BACK);
        }
        trace = l < 2 && m.load.includes('harness');
        if (trace) for (const i of [0, 1]) bonePt(BB.BODY, m.S.body[4][2] * (i ? -1.08 : 1.08), m.S.body[4][1], -0.02, TRACE[i]);
        hand = false;
        back = l < 2;
      } else {
        const l = View.lod(x, gy, z, 2.3, 3.0);
        if (l < 0) continue;
        const f = 0.7,
          y1 = walkY(x + s * f, z + c * f),
          y0 = walkY(x - s * f, z - c * f);
        m.x = x;
        m.z = z;
        m.y = (y0 + y1) / 2;
        m.pitch = -Math.atan((y1 - y0) / (2 * f));
        m.yaw = yaw;
        const C = CartSpec[m.type];
        if (C.r) m.roll = dist / C.r;
        else {
          m.lift = 0.012 * Math.abs(Math.cos(mp));
          m.tilt = 0.012 * Math.sin(mp) * Math.min(1, v * 2);
        }
        drawCart(m, l, 1);
        this.cart++;
        Blobs.add(x, m.y, z, yaw, C.hw * 1.05, 1.15, 0.6);
        back = false;
      }
    }
  },
  /* 楼上的人记下自己在哪座楼里：贴近看时楼上揭开了，人也跟着不画，免得悬在半空 */
  prep() {
    for (const m of Fix) {
      if (m.y < 2.4) continue;
      let k = 1.02;
      for (const o of Stat.objs) {
        const d = o && o.h > 4 ? hypot(o.x - m.x, o.z - m.z) / o.r : 9;
        if (d < k) {
          k = d;
          m.up = o;
        }
      }
    }
  },
  /* 定点的人、牲口、车 */
  fixed() {
    for (const m of Fix) {
      if (m.up && m.up.f < 0.5) continue;
      const l = View.lod(m.x, m.y, m.z, 1.7 * m.sc, 1.5);
      if (l < 0) continue;
      this.t(m);
      drawMan(m, l, 1);
      this.man++;
      Blobs.add(m.x, m.y, m.z, 0, 0.42 * m.sc, 0.38 * m.sc, 0.5);
    }
    for (const b of FixBeast) {
      const l = View.lod(b.x, b.y, b.z, b.S.h * 1.25, 2);
      if (l < 0) continue;
      this.t(b);
      drawBeast(b, l, 1);
      this.beast++;
      Blobs.add(b.x, b.y, b.z, b.yaw, b.hw * 1.9, b.S.len * 0.62, 0.55);
    }
    for (const c of FixCart) {
      const l = View.lod(c.x, c.y, c.z, 2.3, 3);
      if (l < 0) continue;
      drawCart(c, l, 1);
      this.cart++;
      const S = CartSpec[c.type];
      Blobs.add(c.x, c.y, c.z, c.yaw, S.hw * 1.05, 1.1, 0.55);
    }
  },
  all() {
    this.begin();
    this.fixed();
    for (const b of Crowd.live) this.body(b);
  }
};

/* ---------- 惊马：村口空地上一匹马脱了缰绕圈狂奔，三个人在后面追 ---------- */
const Runaway = {
  L: [],
  path: null,
  init() {
    const R = RUNAWAY,
      pts = [];
    for (let i = 0; i < 28; i++) {
      const a = (-i / 28) * TAU,
        k = 1 + 0.07 * Math.sin(a * 3 + 1);
      pts.push([R.cx + Math.cos(a) * R.rx * k, R.cz + Math.sin(a) * R.rz * k]);
    }
    pts.push(pts[0].slice());
    this.path = new Path(pts, 0.25);
    const P = this.path;
    const add = (o, s, run) => {
      const b = new Mover(Object.assign({ kin: 1, hol: true, give: 0, v0: 2.4, run }, o));
      b.s = s;
      const q = P.at(s);
      b.place(q[0], q[1], Math.atan2(q[2], q[3]));
      b.commit(0);
      b.still();
      b.segs[0].y = b.segs[0].py = b.y = walkY(b.x, b.z);
      b.live = true;
      b.route = { name: '惊马', closed: true };
      Crowd.live.push(b);
      this.L.push(b);
      return b;
    };
    const h = pc.beast('horse', { load: ['halter'] });
    h.parts[0].m.act = 'run';
    add({ kind: '惊马', circ: h.circ, parts: h.parts, bS: h.beast.S }, 12, 1.75);
    for (const [s, a, hat] of [
      [8.6, 'run'],
      [6.4, 'run'],
      [3.6, 'run']
    ]) {
      const m = pc.man('worker', a, { hat });
      add({ kind: '追马人', circ: m.circ, parts: m.parts }, s, 0);
    }
    Crowd.pre.push(dt => this.step(dt));
  },
  step(dt) {
    const P = this.path,
      t = Crowd.time,
      L = P.len;
    let lead = null;
    for (const b of this.L) {
      for (const g of b.segs) {
        g.px = g.x;
        g.pz = g.z;
        g.pyaw = g.yaw;
        g.py = g.y;
      }
      const horse = !lead;
      let v = horse
        ? 2.75 + 0.55 * Math.sin(t * 0.37) + 0.25 * Math.sin(t * 0.91)
        : lead.v + clamp((((((lead.s - b.s) % L) + L) % L) - lead.gap) * 0.8, -0.8, 0.8);
      v = clamp(v, 0, 3.6);
      b.want = v;
      b.v += clamp(v - b.v, -3 * dt, 1.6 * dt);
      let ok = false;
      for (const k of [1, 0.5, 0.2]) {
        const s = b.s + b.v * dt * k,
          q = P.at(s % L),
          yaw = Math.atan2(q[2], q[3]);
        b.place(q[0], q[1], yaw);
        if (b.ok()) {
          b.s = s;
          b.v *= k;
          ok = true;
          break;
        }
      }
      if (!ok) b.v = 0;
      if (ok) b.commit(dt);
      else b.still();
      const d = b.v * dt;
      b.dist += d;
      b.dd = d;
      b.tx = Math.sin(b.yaw);
      b.tz = Math.cos(b.yaw);
      b.moving = b.v > 0.1 ? 1 : 0;
      b.wait = b.v < 0.06 ? b.wait + dt : 0;
      b.vs = b.v;
      b.dm = (PI * d) / 0.86;
      b.mph += b.dm;
      b.db = (PI * d) / 1.7;
      b.bph += b.db;
      b.y = b.segs[0].y = walkY(b.x, b.z);
      b.gap = horse ? 3.2 : 1.7;
      lead = b;
    }
  }
};

/* ---------- 散放的猪和狗：在各自那一小片地方走走停停，这里拱拱、那里闻闻，见人就绕，不上车马走的道 ---------- */
const Strays = {
  L: [],
  R: new RNG(7331),
  lanes: null,
  /* 离车马走的道还有多远 */
  off(x, z) {
    let m = 9;
    for (const p of this.lanes) {
      const d = hypot(p[0] - x, p[1] - z);
      if (d < m) m = d;
    }
    return m;
  },
  /* 从站的地方直走过去，中途不踏上车道、不蹭墙根树脚，也不往同伴身上挤 */
  open(b, x, z) {
    const l = hypot(x - b.x, z - b.z),
      n = [0, 0],
      m = Math.min(1.35, this.off(b.x, b.z));
    for (let d = 0.3; d <= l; d += 0.3) {
      const px = lerp(b.x, x, d / l),
        pz = lerp(b.z, z, d / l);
      if (this.off(px, pz) < m - 1e-6 || (d > 0.7 && SDF.dist(px, pz, 0.4, n) < 0.5)) return false;
      for (const o of this.L) if (o !== b && hypot(o.x - px, o.z - pz) < Math.min(1.25, hypot(o.x - b.x, o.z - b.z) - 0.02)) return false;
    }
    return true;
  },
  init() {
    const R = this.R;
    this.lanes = [];
    for (const r of Routes.list) {
      if (r.closed) continue;
      const P = r.path;
      for (let i = 0; i < P.n; i += 2) {
        const x = P.x[i] - P.tz[i] * r.ln[i],
          z = P.z[i] + P.tx[i] * r.ln[i];
        if (hypot(x + 132.2, z + 12.6) < 9 || hypot(x - 233.2, z + 0.4) < 9) this.lanes.push([x, z]);
      }
    }
    const add = (kind, n, x, z, r, v) => {
      for (let i = 0; i < n; i++) {
        const q = pc.beast(kind),
          b = new Mover({
            kind: kind === 'pig' ? '猪' : '狗',
            kin: 1,
            hol: true,
            give: 0,
            v0: v,
            circ: q.circ,
            parts: q.parts,
            bS: q.beast.S,
            home: [x, z, r],
            rest: R.r(0, 5),
            goal: null,
            late: 0,
            miss: 0,
            backT: 0
          });
        for (let k = 0; k < 300; k++) {
          const a = R.r(0, TAU),
            d = Math.sqrt(R.f()) * r;
          b.place(x + Math.sin(a) * d, z + Math.cos(a) * d, R.r(-PI, PI));
          if (this.off(b.segs[0].tx, b.segs[0].tz) > 1.4 && b.ok()) break;
        }
        b.commit(0);
        b.still();
        b.segs[0].y = b.segs[0].py = b.y = walkY(b.x, b.z);
        b.live = true;
        b.route = { name: '散放', closed: true };
        Crowd.live.push(b);
        this.L.push(b);
      }
    };
    add('pig', 5, -132.2, -12.6, 4.6, 0.46);
    add('dog', 1, 233.2, -0.4, 4.6, 0.95);
    Crowd.pre.push(dt => this.step(dt));
  },
  step(dt) {
    const R = this.R,
      n = [0, 0];
    for (const b of this.L) {
      const g = b.segs[0],
        m = b.parts[0].m;
      g.px = g.x;
      g.pz = g.z;
      g.pyaw = g.yaw;
      g.py = g.y;
      b.rest -= dt;
      if (!b.goal && b.rest <= 0 && b.backT <= 0)
        for (let k = 0; k < 8 && !b.goal; k++) {
          const a = R.r(0, TAU),
            d = Math.sqrt(R.f()) * b.home[2],
            x = b.home[0] + Math.sin(a) * d,
            z = b.home[1] + Math.cos(a) * d;
          if (SDF.dist(x, z, 0.8, n) > 0.55 && this.off(x, z) > 1.35 && this.open(b, x, z)) {
            b.goal = [x, z];
            b.late = 0;
          }
        }
      let want = 0,
        yaw = b.yaw;
      if (b.goal) {
        const dx = b.goal[0] - b.x,
          dz = b.goal[1] - b.z;
        b.late += dt;
        if (dx * dx + dz * dz < 0.09 || b.late > 16) {
          b.goal = null;
          b.rest = R.r(1.5, 7);
          b.sniff = R.chance(0.7);
        } else {
          const e = wrapA(Math.atan2(dx, dz) - b.yaw);
          yaw += clamp(e, -1.5 * dt, 1.5 * dt);
          want = Math.abs(e) > 1 ? 0.12 : b.v0 * (1 - 0.55 * Math.abs(e));
        }
      }
      let ok = false;
      if (b.backT > 0) {
        // 拱进死角、跟同伴挤到一处了：往最松快的方向挪开一两步，再换个去处
        b.backT -= dt;
        b.want = 0;
        ok = escape(b, dt * 0.5, b.ea === undefined || Crowd.tick % 12 === 0);
        b.v = ok ? 0.26 : 0;
        if (b.backT <= 0) b.ea = undefined;
      } else {
        b.want = want;
        b.v += clamp(want - b.v, -1.4 * dt, 0.9 * dt);
        const d = b.v * dt;
        b.place(b.x + Math.sin(yaw) * d, b.z + Math.cos(yaw) * d, yaw);
        ok = b.ok();
        if (!ok) {
          // 顶着别的了：原地转一转试试，一直不通就倒退
          b.v = 0;
          b.place(b.x, b.z, yaw);
          ok = b.ok();
          if (++b.miss > 24) {
            b.miss = 0;
            b.goal = null;
            b.rest = R.r(0.2, 1.2);
            b.backT = R.r(1.2, 2.8);
          }
        } else b.miss = Math.max(0, b.miss - 1);
      }
      if (ok) b.commit(dt);
      else b.still();
      b.dist += b.v * dt;
      b.tx = Math.sin(b.yaw);
      b.tz = Math.cos(b.yaw);
      b.moving = b.v > 0.05 ? 1 : 0;
      b.wait = 0;
      stride(b, dt);
      g.y = b.y = walkY(b.x, b.z);
      m.act = b.v > 0.06 ? 'walk' : b.sniff ? 'graze' : 'stand';
    }
  }
};
