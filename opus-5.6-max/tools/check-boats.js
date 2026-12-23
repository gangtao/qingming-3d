// 汴河行船检查：node check-boats.js [模拟分钟数=20]
// 查：船是不是真的走、橹和篙的次数与走过的路程对不对得上、船与船、船与岸的净距、过桥是否放桅、纤绳长短、泊船的缆绳。
const { open } = require('./common');
(async () => {
  const MIN = +process.argv[2] || 20,
    EVERY = 6;
  const { browser, page, errors } = await open({ width: 640, height: 360 });
  await page.evaluate(() => {
    QM.pause();
  });
  await page.evaluate(EVERY => {
    const S = (window.__b = {
      n: 0,
      V: new Map(),
      hull: 9,
      hullAt: '',
      moor: 9,
      moorAt: '',
      bank: 9,
      bankAt: '',
      mastMax: 0,
      under: 0,
      ropeMin: 99,
      ropeMax: 0,
      ropeN: 0,
      haulers: 0,
      haulWet: 0,
      sync: 0,
      tie: [99, 0],
      tieBoats: 0,
      drift: 0,
      ties0: null
    });
    const gap = (A, B) => {
      let m = 99;
      for (const a of A.circles)
        for (const b of B.circles) {
          const d = Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r;
          if (d < m) m = d;
        }
      return m;
    };
    window.__bs = () => {
      const L = QM.boats(),
        T = QM.time,
        run = L.filter(b => !b.moored),
        still = L.filter(b => b.moored);
      S.n++;
      for (const b of run) {
        const v = S.V.get(b.id) || {
          name: b.name,
          mode: b.direction + ' ' + b.mode,
          path: 0,
          odo: 0,
          st: 0,
          time: 0,
          stop: 0,
          stopMax: 0,
          trips: 0,
          modes: {},
          vmax: 0
        };
        S.V.set(b.id, v);
        v.modes[b.mode] = (v.modes[b.mode] || 0) + 1;
        if (v.p && v.gen === b.gen) {
          const d = Math.hypot(b.x - v.p[0], b.z - v.p[1]),
            o = b.odometer - v.o,
            st = b.stroke - v.s;
          v.path += d;
          v.odo += o;
          v.st += st;
          v.time += T - v.T;
          v.vmax = Math.max(v.vmax, d / (T - v.T));
          if (d < 0.004) {
            v.stop += T - v.T;
            v.stopMax = Math.max(v.stopMax, v.stop);
            if (Math.abs(st) > 0.01) S.sync++;
          } else v.stop = 0; // 船停了橹还在摇，就算不合拍
        } else if (v.p) v.trips++;
        v.p = [b.x, b.z];
        v.o = b.odometer;
        v.s = b.stroke;
        v.T = T;
        v.gen = b.gen;
        for (const c of b.circles) {
          const e = -QM.river(c.x, c.z) - c.r;
          if (e < S.bank && Math.abs(c.z) < 62) {
            S.bank = e;
            S.bankAt = b.name + ' @' + c.x.toFixed(0) + ',' + c.z.toFixed(0);
          }
        }
        if (b.mast !== null && Math.abs(b.toBridge) < 5) {
          S.under++;
          S.mastMax = Math.max(S.mastMax, b.mast);
        }
        if (b.rope && b.rope.attached && b.rope.taut) {
          S.ropeN++;
          S.ropeMin = Math.min(S.ropeMin, b.rope.length);
          S.ropeMax = Math.max(S.ropeMax, b.rope.length);
          for (const h of b.rope.haulers) {
            S.haulers++;
            if (QM.river(h.x, h.z) < 0) S.haulWet++;
          }
        }
      }
      for (let i = 0; i < run.length; i++) {
        for (let j = i + 1; j < run.length; j++) {
          const g = gap(run[i], run[j]);
          if (g < S.hull) {
            S.hull = g;
            S.hullAt = run[i].name + '×' + run[j].name;
          }
        }
        for (const m of still) {
          if (Math.hypot(m.x - run[i].x, m.z - run[i].z) > 30) continue;
          const g = gap(run[i], m);
          if (g < S.moor) {
            S.moor = g;
            S.moorAt = run[i].name + ' @' + m.x.toFixed(0) + ',' + m.z.toFixed(0);
          }
        }
      }
      if (!S.ties0) {
        S.ties0 = still.map(m => [m.x, m.z]);
        S.tieBoats = still.filter(m => m.ties.length >= 2).length;
        S.still = still.length;
      }
      still.forEach((m, i) => {
        S.drift = Math.max(S.drift, Math.hypot(m.x - S.ties0[i][0], m.z - S.ties0[i][1]));
        for (const t of m.ties) {
          S.tie[0] = Math.min(S.tie[0], t.length);
          S.tie[1] = Math.max(S.tie[1], t.length);
        }
      });
    };
    window.__run = n => {
      for (let i = 0; i < n; i++) {
        QM.step(EVERY, false);
        __bs();
      }
    };
  }, EVERY);
  const total = Math.round((MIN * 60 * 30) / EVERY),
    chunk = 150;
  for (let k = 0; k < total; k += chunk) await page.evaluate(n => __run(n), Math.min(chunk, total - k));
  const r = await page.evaluate(() => {
    const S = __b,
      f = v => +v.toFixed(3);
    return {
      模拟秒数: +QM.time.toFixed(0),
      行船: [...S.V.values()].map(v => ({
        船: v.name,
        走法: Object.entries(v.modes)
          .map(e => e[0] + ' ' + ((e[1] / S.n) * 100).toFixed(0) + '%')
          .join('，'),
        走过的米: +v.path.toFixed(0),
        里程表: +v.odo.toFixed(0),
        平均速度: f(v.path / v.time),
        动作次数: +v.st.toFixed(0),
        每次动作走的米: f(v.odo / v.st),
        最久停船秒: +v.stopMax.toFixed(0),
        走完趟数: v.trips
      })),
      行船之间最小净距: f(S.hull),
      出在: S.hullAt,
      行船与泊船最小净距: f(S.moor),
      出在2: S.moorAt,
      船舷离岸最小净距: f(S.bank),
      出在3: S.bankAt,
      船停橹不停的次数: S.sync,
      在桥下取样: S.under,
      桥下桅杆最高时: f(S.mastMax),
      绷紧的纤绳长: [f(S.ropeMin), f(S.ropeMax)],
      纤夫取样: S.haulers,
      纤夫下水: S.haulWet,
      泊船: S.still,
      系了两根缆的: S.tieBoats,
      缆绳长: S.tie.map(f),
      泊船最大晃动: f(S.drift)
    };
  });
  console.log(JSON.stringify(r, null, 1));
  if (errors.length) console.log('页面报错', errors.slice(0, 5));
  await browser.close();
  process.exit(
    r.行船之间最小净距 < 0 ||
      r.行船与泊船最小净距 < 0 ||
      r.船舷离岸最小净距 < 0 ||
      r.船停橹不停的次数 ||
      r.桥下桅杆最高时 > 0.05 ||
      r.纤夫下水
      ? 1
      : 0
  );
})();
