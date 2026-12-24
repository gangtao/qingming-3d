/* 用 playwright-core 驱动本机 Chrome 做离线无头截图与页面求值。
 * 用法：node kimi-k3.2-flash/tools/capture.mjs [--out preview/bridge.jpg] [--w 1280] [--h 800] [--mobile] [--hash "pano=1"] [--eval "expr"] [--settle 500]
 * 也可被 selftest.mjs / preview.mjs 作为模块 import（仅命令行直接运行时执行截图）。
 */
import { createRequire } from 'node:module';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { existsSync, readdirSync } from 'node:fs';

const require = createRequire(import.meta.url);

export function loadChromium() {
  const candidates = ['playwright-core', '/tmp/qmtools/node_modules/playwright-core'];
  const home = process.env.HOME || '';
  if (home) {
    const npxDir = `${home}/.npm/_npx`;
    if (existsSync(npxDir)) for (const d of readdirSync(npxDir)) candidates.push(`${npxDir}/${d}/node_modules/playwright-core`);
  }
  for (const p of candidates) { try { return require(p).chromium; } catch (e) { } }
  throw new Error('playwright-core not found');
}

export const CHROME_PATH = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const CHROME_ARGS = [
  '--allow-file-access-from-files', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
  '--use-angle=swiftshader', '--hide-scrollbars'
];

async function main() {
  const chromium = loadChromium();
  const here = dirname(fileURLToPath(import.meta.url));
  const root = resolve(here, '..');
  const args = process.argv.slice(2), opt = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      const k = args[i].slice(2);
      if (k === 'mobile' || k === 'ui0') opt[k] = true; else { opt[k] = args[i + 1]; i++; }
    }
  }
  const W = +(opt.w || (opt.mobile ? 390 : 1280)), H = +(opt.h || (opt.mobile ? 844 : 800));
  const hash = opt.hash ? '#' + opt.hash : (opt.ui0 ? '#ui=0' : '');
  const url = opt.url || (pathToFileURL(resolve(root, 'index.html')).href + hash);

  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: CHROME_ARGS });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: +(opt.dpr || 1), isMobile: !!opt.mobile, hasTouch: !!opt.mobile, offline: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + (e.stack || e.message).split('\n').slice(0, 6).join(' | ')));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text().slice(0, 300)); });
  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  try { await page.waitForFunction('window.__QM !== undefined', null, { timeout: 60000 }); } catch (e) { errors.push('WAIT TIMEOUT'); }
  await page.waitForTimeout(+(opt.settle || 400));
  let result = null;
  if (opt.eval) {
    try { result = await page.evaluate(opt.eval); } catch (e) { result = 'EVAL ERR: ' + e.message; }
  }
  if (opt.out) {
    const outPath = opt.out.startsWith('/') ? opt.out : resolve(root, opt.out);
    await page.screenshot({ path: outPath, type: 'jpeg', quality: +(opt.q || 88) });
  }
  console.log(JSON.stringify({ ms: Date.now() - t0, result, errors }, null, 1));
  await browser.close();
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(err => { console.error(err); process.exit(1); });
}
