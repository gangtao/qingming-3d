// 重拍 preview/ 里的截图：node shots.js
const path = require('path'), open = require('./lib'), dir = path.resolve(__dirname, '../preview');
const take = async (p, name, cam, ms = 1500) => { await p.evaluate(c => { if (typeof c === 'string') c = eval('(' + c + ')')(); QM.setCam({ yaw: 0, pitch: null, ...c }); QM.render(); document.getElementById('hint').classList.add('gone'); }, typeof cam === 'function' ? cam.toString() : cam); await p.waitForTimeout(ms); await p.evaluate(() => QM.render()); await p.screenshot({ path: path.join(dir, name + '.jpg'), type: 'jpeg', quality: 90, timeout: 120000 }); console.log(name); };
(async () => {
  await open(async p => { await p.evaluate(() => { QM.SIM.lockQ = 1; QM.step(1200); });
    await take(p, 'country', { u: 5540, v: 135, dist: 38 }); await take(p, 'bridge', { u: 3010, v: 125, dist: 50, yaw: .25 });
    await take(p, 'boat', () => { for (let i = 0; i < 200; i++) { const s = QM.ships().find(s => s.mode === 'scull' && Math.abs(QM.U(s.x) - 3420) < 60); if (s) return { x: s.x, z: s.z, dist: 21, yaw: -.5, pitch: .36 }; QM.step(60); } return { u: 3400, v: 120, dist: 24 }; });
    await take(p, 'tow', () => { for (let i = 0; i < 400; i++) { const t = QM.teams().find(t => t.state === 'tow' && t.s > 14 && QM.U(t.lead[0]) > 3300); if (t) { const s = QM.ships().find(s => s.id === t.ship); return { x: (s.x + t.lead[0]) / 2 + 2, z: (s.z + t.lead[1]) / 2 + 1, dist: 36, pitch: .46 }; } QM.step(60); } return { u: 3600, v: 100, dist: 40 }; });
    await take(p, 'figures', { u: 462, v: 168, dist: 8.5 }); await take(p, 'city', { u: 1010, v: 165, dist: 84, yaw: .45 }); await take(p, 'street', { u: 640, v: 146, dist: 25 }); await take(p, 'names', { u: 560, v: 130, dist: 56 }); await take(p, 'cart', () => { const g = QM.GROUPS.find(g => g.id === 'g24'), c = g.circ[4]; return { x: c.x, z: c.z, dist: 11, yaw: .3 }; }); await take(p, 'overview', { u: 3000, v: 140, dist: 215 }); await take(p, 'gate', { u: 1235, v: 190, dist: 44, yaw: .95 });
  }, { viewport: { width: 1440, height: 810 } });
  await open(async p => { await p.evaluate(() => { QM.SIM.lockQ = 1; QM.step(900); }); await take(p, 'mobile', { u: 3010, v: 130, dist: 74 }); }, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
})();
