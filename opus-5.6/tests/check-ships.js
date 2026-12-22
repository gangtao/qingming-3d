// 行船：是否真的走、沿河走、不碰岸不碰船、过桥前放倒桅、纤夫与船同步、泊船贴岸
// 用法：node check-ships.js [模拟秒数=600]
const open = require('./lib'); const T = +process.argv[2] || 600;
open(async p => {
  const out = await p.evaluate(T => {
    const S0 = QM.ships(), R = {}, bad = { shore: {}, hit: {}, mast: {}, telIn: [] }; let worstShore = 9, worstHit = 9; const strokes = {}; const team = { tow: 0, len: [], dv: [], dvPeak: 0 }; let prev = null, pT = null;
    for (const s of S0) R[s.id] = { kind: s.kind, moving: s.moving, mode: s.mode, lane: s.lane, path: 0, v: [], phase: 0, tel: 0, bridge: 0 };
    for (let k = 0; k < T * 5; k++) { QM.step(6); const A = QM.ships(), t = k / 5;
      for (let i = 0; i < A.length; i++) { const a = A[i], r = R[a.id], b = prev && prev[i];
        if (b && a.moving) { const d = Math.hypot(a.x - b.x, a.z - b.z); if (a.tel !== b.tel) { r.tel++; bad.telIn.push([a.id, Math.round(QM.U(b.x)), Math.round(QM.V(b.z)), Math.round(QM.U(a.x)), Math.round(QM.V(a.z))]); } else { r.path += d; r.v.push(d * 5); r.phase += a.phase - b.phase; if (Math.sign(a.toBridge) !== Math.sign(b.toBridge)) r.bridge++; } }
        const vis = a.z < 42 && a.z > -48 && Math.abs(a.x) < 241; if (vis) for (const c of a.circles) { if (QM.onBridge(c.x, c.z) && a.moving) { if (a.mastDown < .97) bad.mast[a.id] = +a.mastDown.toFixed(2); } const w = -QM.waterDist(c.x, c.z) - c.r; if (w < worstShore) worstShore = w; if (w < (a.moving ? 0 : -.25)) { const q = bad.shore[a.id] || (bad.shore[a.id] = [9]); if (w < q[0]) bad.shore[a.id] = [+w.toFixed(2), Math.round(QM.U(c.x)), Math.round(QM.V(c.z))]; } }
        for (let j = 0; j < i; j++) { const e = A[j]; if (Math.hypot(a.x - e.x, a.z - e.z) > 26 || (!a.moving && !e.moving && k)) continue; let g = 9; for (const c of a.circles) for (const d of e.circles) g = Math.min(g, Math.hypot(c.x - d.x, c.z - d.z) - c.r - d.r); if (g < worstHit) worstHit = g; if (g < 0) { const key = e.id + '/' + a.id; if (!bad.hit[key] || bad.hit[key][0] > g) bad.hit[key] = [+g.toFixed(2), Math.round(QM.U(a.x)), Math.round(QM.V(a.z)), Math.round(t)]; } } }
      const TT = QM.teams(); TT.forEach((m, i) => { if (m.state === 'tow' && pT && pT[i].state === 'tow') { const s = A.find(q => q.id === m.ship), b = prev.find(q => q.id === m.ship); const vs = Math.hypot(s.x - b.x, s.z - b.z) * 5, vt = Math.hypot(m.lead[0] - pT[i].lead[0], m.lead[1] - pT[i].lead[1]) * 5; team.tow += .2; team.len.push(Math.hypot(m.lead[0] - s.x, m.lead[1] - s.z)); team.dv.push(vt - vs); } }); pT = TT; prev = A; }
    const mv = Object.entries(R).filter(([, r]) => r.moving).map(([id, r]) => { r.v.sort((a, b) => a - b); return { 船: id, 类: r.kind, 法: r.mode, 道: r.lane, 走了米: Math.round(r.path), 平均速: +(r.path / (r.v.length / 5)).toFixed(2), 慢: +r.v[Math.floor(r.v.length * .05)].toFixed(2), 快: +r.v[Math.floor(r.v.length * .95)].toFixed(2), 每橹行米: +(r.path / (r.phase / 2 / Math.PI)).toFixed(2), 过桥次: r.bridge, 绕回: r.tel }; });
    const q = team.len.sort((a, b) => a - b), dv = team.dv.sort((a, b) => a - b), pc = (a, f) => +a[Math.floor(a.length * f)].toFixed(2);
    return { 模拟秒: T, 行船: mv, 离岸最小余量米: +worstShore.toFixed(2), 触岸: bad.shore, 船间最小余量米: +worstHit.toFixed(2), 相碰: bad.hit, 桥下桅未放平: bad.mast, 绕回位置: bad.telIn, 纤夫拉纤累计秒: Math.round(team.tow), 绳长分位: q.length ? [pc(q, .02), pc(q, .5), pc(q, .98)] : null, 纤夫与船速差分位: dv.length ? [pc(dv, .05), pc(dv, .5), pc(dv, .95)] : null };
  }, T);
  // 泊船离岸：船腹到岸线
  const moor = await p.evaluate(() => QM.ships().filter(s => !s.moving).map(s => { let g = 9; for (const c of s.circles) g = Math.min(g, -QM.waterDist(c.x, c.z) - c.r); return [s.id, +g.toFixed(2)]; }));
  console.log(JSON.stringify({ ...out, 泊船最近处离岸米: moor }, null, 1).replace(/\n\s+(?=[-\d"\]][^:]*,?\n)/g, ' '));
});
