/* 交互与仿真自查：拖动、转视角、缩放、导航条、滑杆、题签、复位、键盘，以及行人避让统计。
 * 用法：node tools/selftest.mjs [--w 1280] [--h 800] */
import { createRequire } from 'node:module';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
for (const p of ['playwright-core', '/tmp/qmtools/node_modules/playwright-core']) {
  try { chromium = require(p).chromium; break; } catch (e) { }
}
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const args = process.argv.slice(2), opt = {};
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) { opt[args[i].slice(2)] = args[i + 1]; i++; }
const W = +(opt.w || 1280), H = +(opt.h || 800);

const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: ['--allow-file-access-from-files', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--hide-scrollbars']
});
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push('PAGEERROR: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | ')));
page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text().slice(0, 300)); });
await page.goto(pathToFileURL(resolve(root, 'index.html')).href + '#t=6', { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction('window.__QM !== undefined', null, { timeout: 90000 });
await page.waitForTimeout(1200);

const results = {};
const view = () => page.evaluate('JSON.stringify(window.__QM.rig.v)').then(JSON.parse);
results.stats = await page.evaluate('JSON.stringify(window.__QM.stats)').then(JSON.parse);

const crowdExpr = `(() => {
  const peds = window.__QM.people.peds.filter(p => !p.attached);
  const cell = 1.2, grid = new Map();
  for (const p of peds) { const k = Math.floor(p.x / cell) + ',' + Math.floor(p.z / cell); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); }
  let overlaps = 0, minD = 9;
  for (const p of peds) {
    const ix = Math.floor(p.x / cell), iz = Math.floor(p.z / cell);
    for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
      const l = grid.get((ix + ox) + ',' + (iz + oz)); if (!l) continue;
      for (const o of l) { if (o.index <= p.index) continue; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < minD) minD = d; if (d < 0.45) overlaps++; }
    }
  }
  const movers = window.__QM.boats.list.filter(b => !b.moored);
  const underBridge = movers.filter(b => Math.abs(b.x - 523) < 30);
  const trackers = window.__QM.boats.list.reduce((a, b) => a + b.trackers.length, 0);
  const animals = window.__QM.animals.list;
  return JSON.stringify({
    peds: peds.length, overlaps, minD: +minD.toFixed(2), simT: +window.__QM.simT.toFixed(1),
    movingBoats: movers.length, underBridge: underBridge.length, mastDown: underBridge.filter(b => b.mastAngle > 0.9).length,
    moored: window.__QM.boats.list.length - movers.length, trackers, animals: animals.length,
    steer: window.__QM.sim.steerCount
  });
})()`;
results.crowd0 = await page.evaluate(crowdExpr).then(JSON.parse);
await page.evaluate('window.__QM.advance(12)');
results.crowd1 = await page.evaluate(crowdExpr).then(JSON.parse);

// 1) 左键拖动平移
let v0 = await view();
await page.mouse.move(W / 2, H / 2);
await page.mouse.down();
await page.mouse.move(W / 2 + 140, H / 2 + 50, { steps: 4 });
await page.mouse.up();
await page.waitForTimeout(500);
let v1 = await view();
results.pan = { dx: +(v1.x - v0.x).toFixed(1), dz: +(v1.z - v0.z).toFixed(1), ok: Math.abs(v1.x - v0.x) > 1 };

// 2) Shift 拖动转视角
v0 = v1;
await page.keyboard.down('Shift');
await page.mouse.move(W / 2, H / 2);
await page.mouse.down();
await page.mouse.move(W / 2 + 120, H / 2 + 40, { steps: 4 });
await page.mouse.up();
await page.keyboard.up('Shift');
await page.waitForTimeout(500);
v1 = await view();
results.rotate = { dyaw: +(v1.yaw - v0.yaw).toFixed(3), dpitch: +(v1.pitch - v0.pitch).toFixed(3), ok: Math.abs(v1.yaw - v0.yaw) > 0.1 };

// 3) 滚轮缩放
v0 = v1;
await page.mouse.move(W / 2, H / 2);
await page.mouse.wheel(0, -400);
await page.waitForTimeout(500);
v1 = await view();
results.zoom = { d0: +v0.dist.toFixed(1), d1: +v1.dist.toFixed(1), ok: v1.dist < v0.dist - 1 };

// 4) 导航条点击跳转
const box = await page.locator('#thumb').boundingBox();
await page.mouse.click(box.x + box.width * 0.25, box.y + box.height / 2);
await page.waitForTimeout(500);
v1 = await view();
results.nav = { x: +v1.x.toFixed(1), expect: 275, ok: Math.abs(v1.x - 275) < 25 };

// 5) 滑杆
await page.locator('#rngZoom').evaluate(el => { el.value = 85; el.dispatchEvent(new Event('input', { bubbles: true })); });
await page.locator('#rngPitch').evaluate(el => { el.value = 80; el.dispatchEvent(new Event('input', { bubbles: true })); });
await page.locator('#rngYaw').evaluate(el => { el.value = 70; el.dispatchEvent(new Event('input', { bubbles: true })); });
await page.waitForTimeout(400);
v1 = await view();
results.sliders = { dist: +v1.dist.toFixed(1), pitch: +v1.pitch.toFixed(2), yaw: +v1.yaw.toFixed(2), ok: v1.dist < 30 && v1.pitch > 1.0 && Math.abs(v1.yaw - 1.26) < 0.05 };

// 6) 题签开关（先复位到默认机位）
await page.locator('#btnReset').click();
await page.waitForTimeout(500);
const tagsBefore = await page.evaluate('Array.from(document.querySelectorAll(".tag")).filter(e => getComputedStyle(e).display !== "none").length');
await page.locator('#btnTags').click();
await page.waitForTimeout(400);
const tagsOff = await page.evaluate('Array.from(document.querySelectorAll(".tag")).filter(e => getComputedStyle(e).display !== "none").length');
await page.locator('#btnTags').click();
await page.waitForTimeout(300);
results.tags = { before: tagsBefore, off: tagsOff, ok: tagsBefore > 0 && tagsOff === 0 };

// 7) 复位
await page.locator('#btnReset').click();
await page.waitForTimeout(500);
v1 = await view();
results.reset = { x: +v1.x.toFixed(1), dist: +v1.dist.toFixed(1), ok: Math.abs(v1.x - 520) < 1 && Math.abs(v1.dist - 108) < 1 };

// 8) 键盘方向键与加减号
v0 = v1;
await page.locator('#stage canvas').click({ position: { x: 40, y: 40 } });
await page.keyboard.down('ArrowRight'); await page.waitForTimeout(700); await page.keyboard.up('ArrowRight');
await page.keyboard.down('Equal'); await page.waitForTimeout(1200); await page.keyboard.up('Equal'); await page.waitForTimeout(300);
v1 = await view();
results.keys = { dx: +(v1.x - v0.x).toFixed(1), d0: +v0.dist.toFixed(1), d1: +v1.dist.toFixed(1), ok: v1.x > v0.x + 1 && v1.dist < v0.dist };

// 9) 标题随位置变化
await page.evaluate('window.__QM.rig.setView({x:1030})');
await page.waitForTimeout(700);
results.title = await page.evaluate('document.getElementById("secTitle").textContent + " | " + document.getElementById("secDesc").textContent.slice(0, 18)');

results.errors = errors;
console.log(JSON.stringify(results, null, 1));
await browser.close();
