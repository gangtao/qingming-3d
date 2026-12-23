// 成品截图：node shots.js [名字,名字…]
// 仿真每次都从同一个状态起步，所以“开页后第几秒”就能定下画面，重跑得到的是同一刻。
const path = require('path');
const { open } = require('./common');
const SHOTS = [
  { name: 'country', time: 40, cam: { x: 247.6, z: -0.6, height: 16, pitch: 20, yaw: 16 } },
  { name: 'bridge', time: 42, cam: { x: 4, z: -2, height: 24, pitch: 22, yaw: 28 } },
  { name: 'boat', time: 12, cam: { x: 70, z: 0.6, height: 24, pitch: 25, yaw: 0 } },
  { name: 'figures', time: 58, cam: { x: -227.6, z: 4, height: 4.9, pitch: 10, yaw: -24 } },
  { name: 'city', time: 48, cam: { x: -181, z: 9, height: 23.6, pitch: 18, yaw: 54 } },
  { name: 'street', time: 60, cam: { x: -221.5, z: -5, height: 22, pitch: 25, yaw: 11 } },
  { name: 'names', time: 60, cam: { x: -226, z: 4, height: 38, pitch: 38, yaw: 0 }, labels: true },
  { name: 'mobile', time: 42, cam: { x: 3, z: -1, height: 26, pitch: 28, yaw: 16 }, width: 390, height: 844, mobile: true, scale: 1 }
];
(async () => {
  const want = (process.argv[2] || '').split(',').filter(Boolean),
    out = path.resolve(__dirname, '..', 'preview');
  for (const s of SHOTS) {
    if (want.length && !want.includes(s.name)) continue;
    const { browser, page, errors } = await open({ width: s.width, height: s.height, mobile: s.mobile, scale: s.scale });
    await page.evaluate(s => {
      QM.pause();
      QM.auto(false);
      QM.scale(s.mobile ? 2 : 1.25);
      QM.step(Math.max(0, Math.round((s.time - QM.time) * 30)), false);
      QM.labels(!!s.labels);
      QM.camera.set(s.cam);
      document.getElementById('hint').classList.add('off');
      QM.render();
      QM.render();
    }, s);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(out, s.name + '.jpg'), type: 'jpeg', quality: 92, timeout: 180000 });
    console.log(s.name, errors.length ? errors[0] : '');
    await browser.close();
  }
})();
