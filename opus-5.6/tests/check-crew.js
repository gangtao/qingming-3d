// 船上的人：量同一条船上任意两人的最近距离、有没有走出船舷
// 用法：node check-crew.js [模拟秒数=300]
const open = require('./lib'); const T = +process.argv[2] || 300;
open(async p => console.log(JSON.stringify(await p.evaluate(T => { const near = {}, out = {}; let n = 0, m = 0;
  for (let k = 0; k < T * 5; k++) { QM.step(6); const C = QM.crew(), S = new Map(QM.ships().map(s => [s.id, s])); n++; m = C.length; const by = {}; for (const c of C) (by[c.ship] = by[c.ship] || []).push(c);
    for (const id in by) { const L = by[id], s = S.get(id); L.forEach((a, i) => { const dx = a.x - s.x, dz = a.z - s.z, f = dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw), l = dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw); if (Math.abs(l) > s.B / 2 || Math.abs(f) > s.L / 2) out[a.id + ' ' + a.pose] = [+l.toFixed(2), +f.toFixed(2)]; for (let j = 0; j < i; j++) { const b = L[j]; if (Math.abs(a.y - b.y) > 1) continue; const d = Math.hypot(a.x - b.x, a.z - b.z), key = b.id + ' ' + b.pose + ' / ' + a.id + ' ' + a.pose; if (d < .4) near[key] = Math.min(near[key] ?? 9, +d.toFixed(2)); } }); } }
  return { 模拟秒: T, 采样次数: n, 船上人数: m, 近于四十厘米: near, 出船舷: out }; }, T), null, 1)));
