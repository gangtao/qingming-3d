// 公用：打开成品页，停掉渲染，只推进模拟
const { chromium } = require('playwright'); const path = require('path');
module.exports = async (fn, opt = {}) => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 }, ...opt }); const errs = [], reqs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); }); p.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) reqs.push(r.url()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction('window.QM', null, { timeout: 300000 });
  await p.evaluate(() => { QM.manual(true); QM.pause(true); });
  try { return await fn(p, { errs, reqs }); } finally { await b.close(); }
};
