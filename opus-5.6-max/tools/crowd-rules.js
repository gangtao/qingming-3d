// 行人、牲口、车轿避让的查法。check-crowd.js 拿到成品页里跑，check-seeds.js 在 Node 里跑，用的是同一份。
// 只向 QM 要 movers()、obstacles()、river()、time、step()；碰撞由这里另写的几何重新算，不借用页面里的判断。
module.exports = function rules(QM, EVERY) {
  const S = {
    samples: 0,
    pairs: 0,
    pairMax: 0,
    obs: 0,
    obsMax: 0,
    wet: 0,
    wetMax: 0,
    jump: 0,
    where: {},
    minGap: 9,
    long: new Map(),
    last: new Map(),
    dist: 0,
    n: 0,
    bodies: 0,
    moved: new Map(),
    under: 0
  };
  const O = QM.obstacles(),
    cell = 4,
    key = (i, j) => i * 100003 + j,
    G = new Map();
  // 障碍按外接圆登记进四米格
  O.forEach((o, k) => {
    const R = o.type === 'circle' ? o.r : o.type === 'box' ? Math.hypot(o.hx, o.hz) : Math.hypot(o.x2 - o.x1, o.z2 - o.z1) / 2 + o.r;
    const x = o.type === 'segment' ? (o.x1 + o.x2) / 2 : o.x,
      z = o.type === 'segment' ? (o.z1 + o.z2) / 2 : o.z;
    for (let i = Math.floor((x - R - 1) / cell); i <= Math.floor((x + R + 1) / cell); i++)
      for (let j = Math.floor((z - R - 1) / cell); j <= Math.floor((z + R + 1) / cell); j++) {
        const q = key(i, j);
        if (!G.has(q)) G.set(q, []);
        G.get(q).push(k);
      }
  });
  const gap = (o, x, z) => {
    if (o.type === 'circle') return Math.hypot(x - o.x, z - o.z) - o.r;
    if (o.type === 'segment') {
      const ex = o.x2 - o.x1,
        ez = o.z2 - o.z1,
        t = Math.max(0, Math.min(1, ((x - o.x1) * ex + (z - o.z1) * ez) / (ex * ex + ez * ez || 1)));
      return Math.hypot(x - o.x1 - ex * t, z - o.z1 - ez * t) - o.r;
    }
    const c = Math.cos(o.yaw),
      s = Math.sin(o.yaw),
      dx = x - o.x,
      dz = z - o.z,
      qx = Math.abs(dx * c - dz * s) - o.hx,
      qz = Math.abs(dx * s + dz * c) - o.hz;
    return qx > 0 && qz > 0 ? Math.hypot(qx, qz) : Math.max(qx, qz);
  };
  const note = (k, d) => {
    const w = S.where[k] || (S.where[k] = [0, 0]);
    w[0]++;
    w[1] = Math.max(w[1], d);
  };
  const sample = () => {
    const M = QM.movers(),
      T = QM.time,
      H = new Map();
    S.samples++;
    S.n = M.length;
    for (const m of M) {
      const q = key(Math.floor(m.x / 3), Math.floor(m.z / 3));
      if (!H.has(q)) H.set(q, []);
      H.get(q).push(m);
    }
    for (const m of M) {
      // 1 两两不相碰（同一队自己的圆不算；桥面上的人和桥底下的纤夫不在一层）
      const ci = Math.floor(m.x / 3),
        cj = Math.floor(m.z / 3);
      for (let i = ci - 1; i <= ci + 1; i++)
        for (let j = cj - 1; j <= cj + 1; j++)
          for (const q of H.get(key(i, j)) || []) {
            if (q.id <= m.id || q.group === m.group || ((q.level === 'under') !== (m.level === 'under') && Math.abs(q.y - m.y) > 1))
              continue;
            const d = Math.hypot(q.x - m.x, q.z - m.z) - q.r - m.r;
            S.minGap = Math.min(S.minGap, d);
            if (d < -0.001) {
              S.pairs++;
              S.pairMax = Math.max(S.pairMax, -d);
              note('相碰 ' + m.kind + '×' + q.kind + ' @' + m.x.toFixed(0) + ',' + m.z.toFixed(0), -d);
            }
          }
      // 2 不穿房屋、摊子、树、栏杆（桥面上的障碍只管桥面上的人；脚夫走跳板上下船，走的是固定小道）
      if (m.kind !== '脚夫')
        for (const k of G.get(key(Math.floor(m.x / cell), Math.floor(m.z / cell))) || []) {
          const o = O[k];
          if (o.level === 'deck' && m.level !== 'deck') continue;
          const d = gap(o, m.x, m.z) - m.r;
          if (d < -0.001) {
            S.obs++;
            S.obsMax = Math.max(S.obsMax, -d);
            note('穿 ' + m.kind + '×' + o.name + ' @' + m.x.toFixed(0) + ',' + m.z.toFixed(0), -d);
          }
        }
      // 3 不下水：不在桥上的，脚下不能是河面
      if (m.level !== 'deck' && m.kind !== '脚夫') {
        const w = -QM.river(m.x, m.z);
        if (w > 0.05) {
          S.wet++;
          S.wetMax = Math.max(S.wetMax, w);
          note('下水 ' + m.kind + ' @' + m.x.toFixed(0) + ',' + m.z.toFixed(0), w);
        }
      }
      if (m.level === 'under') S.under++;
      // 4 不瞬移；八十厘米以内打转超过二十秒的算久等，记下来
      const L = S.last.get(m.id);
      if (L && L.gen === m.gen) {
        const v = Math.hypot(m.x - L.x, m.z - L.z) / Math.max(1e-6, T - L.T);
        if (v > (m.kind === '惊马' ? 6 : 4.2)) {
          S.jump++;
          note('瞬移 ' + m.kind, v);
        }
      }
      if (!L || L.gen !== m.gen || Math.hypot(m.x - L.ax, m.z - L.az) > 0.8)
        S.last.set(m.id, { x: m.x, z: m.z, T, gen: m.gen, ax: m.x, az: m.z, aT: T });
      else {
        L.x = m.x;
        L.z = m.z;
        L.T = T;
        const w = T - L.aT;
        if (w > 20 && m.id % 64 === 0) {
          const e = S.long.get(m.group);
          if (!e || w > e.w) S.long.set(m.group, { w, kind: m.kind, x: m.x, z: m.z, T });
        }
      }
    }
    const g = new Map();
    for (const m of M) if (!g.has(m.group)) g.set(m.group, m);
    S.bodies = g.size;
    let mv = 0;
    for (const m of g.values()) if (m.moving) mv++;
    S.dist += mv / g.size;
  };
  return {
    /* 推 n 回，每回 EVERY 步，推完查一次 */
    run(n) {
      for (let i = 0; i < n; i++) {
        QM.step(EVERY, false);
        sample();
      }
    },
    report() {
      return {
        模拟秒数: +QM.time.toFixed(0),
        取样次数: S.samples,
        行动体: S.bodies,
        圆: S.n,
        互相重叠次数: S.pairs,
        最深重叠米: +S.pairMax.toFixed(3),
        最近一对的空隙米: +S.minGap.toFixed(4),
        穿过障碍次数: S.obs,
        最深米: +S.obsMax.toFixed(3),
        下水次数: S.wet,
        瞬移次数: S.jump,
        平均在走的比例: +(S.dist / S.samples).toFixed(3),
        桥底纤夫取样: S.under,
        问题明细: Object.entries(S.where)
          .sort((a, b) => b[1][0] - a[1][0])
          .slice(0, 12),
        等得最久的: [...S.long.values()]
          .sort((a, b) => b.w - a.w)
          .slice(0, 8)
          .map(e => `${e.kind} ${e.w.toFixed(0)} 秒 @${e.x.toFixed(0)},${e.z.toFixed(0)}`),
        等过二十秒以上的行动体: S.long.size
      };
    }
  };
};
