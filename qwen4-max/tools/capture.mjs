/* 用 playwright-core 驱动本机 Chrome 做无头自查与截图。
 * 用法：node tools/capture.mjs [--out preview/xxx.jpg] [--w 1280] [--h 800] [--mobile] [--hash "x=610&..."] [--eval "expr"] [--settle 800]
 * 依赖：playwright-core（全局或 NODE_PATH 可找到即可）。 */
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
for (const p of ['playwright-core', '/tmp/qmtools/node_modules/playwright-core']) {
  try { chromium = require(p).chromium; break; } catch (e) { }
}
if (!chromium) { console.error('playwright-core not found'); process.exit(1); }

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const args = process.argv.slice(2);
const opt = {};
for (let i = 0; i < args.length; i++) {
  if (args[i].startsWith('--')) {
    const k = args[i].slice(2);
    if (k === 'mobile') opt.mobile = true; else { opt[k] = args[i + 1]; i++; }
  }
}
const W = +(opt.w || 1280), H = +(opt.h || 800);
const hash = opt.hash ? '#' + opt.hash : '';
const url = opt.url || (pathToFileURL(resolve(root, 'index.html')).href + hash);

const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--allow-file-access-from-files', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--hide-scrollbars']
});
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: +(opt.dpr || 1), isMobile: !!opt.mobile, hasTouch: !!opt.mobile });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push('PAGEERROR: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | ')));
page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text().slice(0, 300)); });
const t0 = Date.now();
await page.goto(url, { waitUntil: 'load', timeout: 120000 });
try { await page.waitForFunction('window.__QM !== undefined', null, { timeout: +(opt.wait || 90000) }); } catch (e) { errors.push('WAIT TIMEOUT'); }
await page.waitForTimeout(+(opt.settle || 500));
let result = null;
if (opt.eval) {
  try { result = await page.evaluate(opt.eval); } catch (e) { result = 'EVAL ERR: ' + e.message; }
}
if (opt.out) {
  await page.screenshot({ path: opt.out, type: 'jpeg', quality: +(opt.q || 86) });
}
console.log(JSON.stringify({ ms: Date.now() - t0, result, errors }, null, 1));
await browser.close();
