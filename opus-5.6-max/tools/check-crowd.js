// 行人、牲口、车轿的避让检查：node check-crowd.js [模拟分钟数=10] [每几步查一次=5]
// 在成品页里推时间、取坐标，查法见 crowd-rules.js
const { open } = require('./common'),
  rules = require('./crowd-rules');
(async () => {
  const MIN = +process.argv[2] || 10,
    EVERY = +process.argv[3] || 5;
  const { browser, page, errors } = await open({ width: 640, height: 360 });
  await page.evaluate(`QM.pause(); window.__chk = (${rules})(QM, ${EVERY}); 0`);
  const total = Math.round((MIN * 60 * 30) / EVERY),
    chunk = Math.round((30 * 30) / EVERY),
    t0 = Date.now();
  for (let k = 0; k < total; k += chunk) {
    await page.evaluate(n => __chk.run(n), Math.min(chunk, total - k));
    if ((k / chunk) % 10 === 9)
      process.stderr.write(`模拟 ${(((k + chunk) * EVERY) / 1800).toFixed(0)} 分，用时 ${((Date.now() - t0) / 1000).toFixed(0)} 秒\n`);
  }
  const r = await page.evaluate(() => __chk.report());
  console.log(JSON.stringify(r, null, 1));
  if (errors.length) console.log('页面报错', errors.slice(0, 5));
  await browser.close();
  process.exit(r.互相重叠次数 || r.穿过障碍次数 || r.下水次数 || r.瞬移次数 ? 1 : 0);
})();
