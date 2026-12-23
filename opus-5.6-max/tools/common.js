// 检查脚本共用：起浏览器、打开成品页、等它就绪。需要本机装有 Playwright 和 Chromium。
const path = require('path');
const { chromium } = require('playwright');
const PAGE = 'file://' + path.resolve(__dirname, '..', 'index.html');
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

/* o: { width, height, mobile, scale } → { browser, context, page, errors, requests, ms } */
async function open(o = {}) {
  const browser = await chromium.launch({ args: ARGS });
  const context = await browser.newContext({
    viewport: { width: o.width || 1440, height: o.height || 810 },
    deviceScaleFactor: o.scale || (o.mobile ? 2 : 1),
    hasTouch: !!o.mobile,
    isMobile: !!o.mobile
  });
  const page = await context.newPage(),
    errors = [],
    requests = [];
  page.on('pageerror', e => errors.push('页面报错 ' + e.stack.slice(0, 400)));
  // 软件渲染时驱动会提醒“读像素拖慢了 GPU”，不是页面的错，略过
  page.on('console', m => {
    if ((m.type() === 'error' || m.type() === 'warning') && !/GPU stall due to ReadPixels/.test(m.text()))
      errors.push(m.type() + ' ' + m.text().slice(0, 300));
  });
  page.on('request', r => {
    if (!/^(file|data|blob):/.test(r.url())) requests.push(r.url());
  });
  const t0 = Date.now();
  await page.goto(PAGE);
  await page.waitForFunction(() => window.QM && QM.ready, null, { timeout: 180000 });
  return { browser, context, page, errors, requests, ms: Date.now() - t0 };
}
module.exports = { open, PAGE };
