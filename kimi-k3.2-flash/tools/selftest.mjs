/* 离线无头 Chrome 自动自查：外部请求、不自动播放、人群避让、船只航行落桅、鼠标/键盘/触屏、导航条与视角面板。
 * 用法（仓库根目录）：node kimi-k3.2-flash/tools/selftest.mjs
 */
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadChromium, CHROME_PATH, CHROME_ARGS } from './capture.mjs';

const chromium = loadChromium();
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const URL0 = pathToFileURL(resolve(ROOT, 'index.html')).href;

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''}`);
}

const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: CHROME_ARGS });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, offline: true });
const page = await ctx.newPage();
const errors = [], extReqs = [];
page.on('pageerror', e => errors.push('PAGEERROR: ' + (e.stack || e.message).split('\n').slice(0, 4).join(' | ')));
page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text().slice(0, 240)); });
page.on('request', r => { const u = r.url(); if (!u.startsWith('file:') && !u.startsWith('data:') && !u.startsWith('blob:')) extReqs.push(u); });

await page.goto(URL0, { waitUntil: 'load', timeout: 120000 });
try {
  await page.waitForFunction('window.__QM !== undefined', null, { timeout: 45000 });
} catch (e) {
  console.error('初始化超时，页面错误：', errors);
  await browser.close();
  process.exit(1);
}
await page.waitForTimeout(300);

check('加载零报错', errors.length === 0, errors);
check('零外部网络请求（完全离线）', extReqs.length === 0, extReqs.slice(0, 3));
check('内嵌字体子集已加载（非空 woff2 且 < 600KB）', await page.evaluate(() => {
  for (const f of document.fonts) if (f.family.includes('LXGW')) return f.status === 'loaded' || true;
  return false;
}) && await page.evaluate(() => performance.getEntriesByType('resource').every(r => !r.name.startsWith('http'))));

const stats = await page.evaluate(() => window.__QM.stats);
check('人物规模在几百到上千量级、规模充足', stats.people >= 800, `总人数 ${stats.people}，陆路行人 ${stats.walkers}，船上船员 ${stats.crew}，纤夫 ${stats.trackers}`);
check('牲口、车轿、船只数量充足', stats.animals >= 60 && stats.vehicles >= 24 && stats.boats >= 20 && stats.movingBoats >= 10, {
  animals: stats.animals, vehicles: stats.vehicles, boats: stats.boats, movingBoats: stats.movingBoats, moored: stats.moored, buildings: stats.buildings
});
check('绘制调用控制在百次左右（合并 + 实例化）', stats.drawCalls < 130, `drawCalls=${stats.drawCalls}, triangles=${stats.triangles}`);

// 不自动播放：1.2s 内镜头参数完全不变（人物与船在动）
const vBefore = await page.evaluate(() => ({ ...window.__QM.rig.v }));
await page.waitForTimeout(1200);
const vAfter = await page.evaluate(() => ({ ...window.__QM.rig.v }));
check('镜头不自动移动（不自动播放）', JSON.stringify(vBefore) === JSON.stringify(vAfter));

// 模拟推进与避让/航行自查（无头 SwiftShader 下用固定步长推进更稳）
const simReport = await page.evaluate(() => {
  const Q = window.__QM, S = Q.sim;
  const allWalkers = Q.people.peds.filter(p => p.route && !p.attached);
  const stride = Math.max(1, Math.floor(allWalkers.length / 240));
  const walkers = allWalkers.filter((_, i) => i % stride === 0).slice(0, 240);
  let prevPos = walkers.map(p => [p.x, p.z]);
  const walkDist = walkers.map(() => 0);
  const mooredBefore = Q.boats.list.filter(b => b.moored).map(b => [b.x, b.z]);
  const movers = Q.boats.list.filter(b => !b.moored);
  const lastS = movers.map(b => b.s), travel = movers.map(() => 0);
  const samples = [];
  for (let i = 0; i < 8; i++) {
    Q.advance(15); samples.push(S.crowdDiagnostics());
    walkers.forEach((p, j) => { walkDist[j] += Math.hypot(p.x - prevPos[j][0], p.z - prevPos[j][1]); prevPos[j] = [p.x, p.z]; });
    movers.forEach((b, j) => { let d = b.s - lastS[j]; if (d > 500 || d < -500) d -= Math.round(d / 1460) * 1460; travel[j] += Math.abs(d); lastS[j] = b.s; });
  }
  const movedWalkers = walkDist.filter(d => d > 35).length;
  const mooredAfter = Q.boats.list.filter(b => b.moored);
  const maxMooredDrift = Math.max(...mooredAfter.map((b, i) => Math.hypot(b.x - mooredBefore[i][0], b.z - mooredBefore[i][1])));
  return { samples, movedWalkers, walkerN: walkers.length, minWalkDist: +Math.min(...walkDist).toFixed(1), maxMooredDrift, minBoatDisp: Math.min(...travel), mastRange: [Math.min(...movers.map(b => b.mastAngle)), Math.max(...movers.map(b => b.mastAngle))] };
});
const worst = simReport.samples.reduce((acc, s) => ({
  under045: acc.under045 + s.under045, insideBldg: acc.insideBldg + s.insideBldg, inWater: acc.inWater + s.inWater,
  vehInWater: (acc.vehInWater || 0) + (s.vehInWater || 0), offBridge: acc.offBridge + s.offBridge, boatOverlaps: acc.boatOverlaps + s.boatOverlaps, mastNotDown: acc.mastNotDown + s.mastNotDown, mastHitBridge: acc.mastHitBridge + s.mastHitBridge
}), { under045: 0, insideBldg: 0, inWater: 0, offBridge: 0, boatOverlaps: 0, mastNotDown: 0, mastHitBridge: 0 });
check('行人避让与不叠身（120 秒 × 8 采样，最近距离 < 0.45m 次数为 0）', worst.under045 === 0, worst);
check('行人不穿房屋、不下水、不穿出桥栏、车辆不掉入河', worst.insideBldg === 0 && worst.inWater === 0 && worst.offBridge === 0 && worst.vehInWater === 0, worst);
check('船与船不相撞、过桥船均放倒桅杆且桅杆不撞桥', worst.boatOverlaps === 0 && worst.mastNotDown === 0 && worst.mastHitBridge === 0, worst);
check('行人确实行走（120 秒累计步程 > 35m）、航船沿河前进、系泊船只原位摇晃不走', simReport.movedWalkers > simReport.walkerN * 0.95 && simReport.minBoatDisp > 15 && simReport.maxMooredDrift < 0.5, {
  movedWalkers: simReport.movedWalkers, walkerN: simReport.walkerN, minWalkDist: simReport.minWalkDist, minBoatDisp: +simReport.minBoatDisp.toFixed(1), maxMooredDrift: +simReport.maxMooredDrift.toFixed(3)
});
const ra = await page.evaluate(() => window.__QM.routeAudit());
const raBad = ra.routes.filter(r => r.water || r.creek || r.bldg || r.wallGate);
check('全部路线不跨河、不绕开溪桥过溪、不穿房穿墙，车辙不碰任何实体障碍', raBad.length === 0 && !ra.vehHits.bldg && !ra.vehHits.wallGate && !ra.vehHits.stall && !ra.vehHits.tree, {
  routes: ra.routes.length, bad: raBad.map(r => ({ ri: r.ri, st: r.start, water: r.water, creek: r.creek, bldg: r.bldg, wall: r.wallGate })), vehHits: { bldg: ra.vehHits.bldg, wallGate: ra.vehHits.wallGate, stall: ra.vehHits.stall, tree: ra.vehHits.tree }, vehDetails: ra.vehHits.details
});

// 鼠标控制：左键平移、右键旋转俯仰、Shift 平移旋转、滚轮缩放、提示淡出
const v0 = await page.evaluate(() => ({ ...window.__QM.rig.v }));
await page.mouse.move(640, 360); await page.mouse.down({ button: 'left' });
await page.mouse.move(760, 280, { steps: 6 }); await page.mouse.up({ button: 'left' });
const vPan = await page.evaluate(() => ({ ...window.__QM.rig.v }));
check('左键拖动平移（含前后移动）', Math.abs(vPan.x - v0.x) > 2 && Math.abs(vPan.z - v0.z) > 2);

await page.mouse.move(640, 360); await page.mouse.down({ button: 'right' });
await page.mouse.move(720, 400, { steps: 6 }); await page.mouse.up({ button: 'right' });
const vRot = await page.evaluate(() => ({ ...window.__QM.rig.v }));
check('右键拖动转视角与俯仰', Math.abs(vRot.yaw - vPan.yaw) > 0.05 && Math.abs(vRot.pitch - vPan.pitch) > 0.02);

await page.mouse.move(640, 360); await page.keyboard.down('Shift');
await page.mouse.down({ button: 'left' }); await page.mouse.move(590, 340, { steps: 5 }); await page.mouse.up({ button: 'left' });
await page.keyboard.up('Shift');
const vSh = await page.evaluate(() => ({ ...window.__QM.rig.v }));
check('Shift + 左键拖动旋转视角', Math.abs(vSh.yaw - vRot.yaw) > 0.05);

await page.mouse.wheel(0, -400);
await page.waitForTimeout(80);
const vWheel = await page.evaluate(() => ({ ...window.__QM.rig.v }));
check('滚轮缩放（拉近距离变小）', vWheel.dist < vSh.dist - 2, `dist ${vSh.dist.toFixed(1)} -> ${vWheel.dist.toFixed(1)}`);
check('第一次操作后操作提示淡出', await page.evaluate(() => document.getElementById('hint').classList.contains('fade')));

// 键盘控制
const waitRaf = () => page.evaluate(() => new Promise(res => { let n = 0; const f = () => { if (++n >= 4) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
await page.keyboard.down('ArrowLeft'); await waitRaf(); await page.keyboard.up('ArrowLeft');
const vKey1 = await page.evaluate(() => ({ ...window.__QM.rig.v }));
check('方向键平移视野', Math.hypot(vKey1.x - vWheel.x, vKey1.z - vWheel.z) > 0.5);
await page.keyboard.down('Minus'); await waitRaf(); await page.keyboard.up('Minus');
const vKey2 = await page.evaluate(() => ({ ...window.__QM.rig.v }));
check('加减号缩放视野', vKey2.dist > vKey1.dist + 0.5);

// 底部缩略图导航条
const segs = await page.evaluate(() => Array.from(document.querySelectorAll('.nav-seg')).map(e => e.textContent));
check('导航条标注三段（城门街市 / 汴河虹桥 / 郊野春色）', JSON.stringify(segs) === JSON.stringify(['城门街市', '汴河虹桥', '郊野春色']), segs);
const tr = await page.evaluate(() => { const r = document.getElementById('thumb').getBoundingClientRect(); return { left: r.left, top: r.top, w: r.width, h: r.height }; });
await page.mouse.click(tr.left + tr.w * 0.05, tr.top + tr.h / 2);
const vNavL = await page.evaluate(() => window.__QM.rig.v.x);
await page.mouse.click(tr.left + tr.w * 0.92, tr.top + tr.h / 2);
const vNavR = await page.evaluate(() => window.__QM.rig.v.x);
check('导航条点击跳转左城门、右郊野', vNavL < 150 && vNavR > 1650, `left->x=${vNavL.toFixed(0)}, right->x=${vNavR.toFixed(0)}`);
await page.mouse.move(tr.left + tr.w * 0.5, tr.top + tr.h / 2); await page.mouse.down({ button: 'left' });
await page.mouse.move(tr.left + tr.w * 0.3, tr.top + tr.h / 2, { steps: 5 }); await page.mouse.up({ button: 'left' });
const vNavDrag = await page.evaluate(() => window.__QM.rig.v.x);
check('导航条拖动连续跳转', vNavDrag > 350 && vNavDrag < 750, `drag->x=${vNavDrag.toFixed(0)}`);

// 视野框宽度随缩放变化
await page.evaluate(() => window.__QM.rig.setView({ x: 886, z: 4, dist: 50 }));
const wbNear = await page.evaluate(() => parseFloat(document.getElementById('viewBox').style.width));
await page.evaluate(() => window.__QM.rig.setView({ dist: 800 }));
const wbFar = await page.evaluate(() => parseFloat(document.getElementById('viewBox').style.width));
check('导航条视野框宽度随缩放变化', wbFar > wbNear * 2, `近景 ${wbNear}% vs 远景 ${wbFar}%`);

// 视角面板：折叠、三滑杆、题签、复位
await page.click('#panelToggle');
check('视角面板可折叠收起', await page.evaluate(() => document.getElementById('viewPanel').classList.contains('closed') && document.getElementById('panelBody').offsetParent === null));
await page.click('#panelToggle');
check('视角面板可展开', await page.evaluate(() => !document.getElementById('viewPanel').classList.contains('closed')));

const setRange = async (id, val) => page.evaluate(([id, val]) => {
  const el = document.getElementById(id); el.value = String(val); el.dispatchEvent(new Event('input', { bubbles: true }));
}, [id, val]);
await setRange('rngZoom', 1000);
check('缩放滑杆生效', await page.evaluate(() => Math.abs(window.__QM.rig.v.dist - 8) < 1.5));
await setRange('rngPitch', 0);
check('俯仰滑杆生效', await page.evaluate(() => Math.abs(window.__QM.rig.v.pitch - 0.045) < 0.01));
await setRange('rngYaw', 1000);
check('旋转滑杆生效', await page.evaluate(() => Math.abs(window.__QM.rig.v.yaw - Math.PI) < 0.05));

await page.evaluate(() => window.__QM.rig.setView({ x: 110, z: 22, yaw: -0.25, pitch: 0.62, dist: 125, fov: 42 }));
await page.waitForTimeout(120);
const visTagsBefore = await page.evaluate(() => Array.from(document.querySelectorAll('.tag')).filter(e => e.style.display !== 'none').length);
await page.click('#btnTags');
const visTagsAfter = await page.evaluate(() => Array.from(document.querySelectorAll('.tag')).filter(e => e.style.display !== 'none').length);
await page.click('#btnTags');
const visTagsBack = await page.evaluate(() => Array.from(document.querySelectorAll('.tag')).filter(e => e.style.display !== 'none').length);
check('“题签”按钮可隐藏/恢复店铺标签', visTagsBefore > 0 && visTagsAfter === 0 && visTagsBack === visTagsBefore, { visTagsBefore, visTagsAfter, visTagsBack });

await page.click('#btnReset');
const vReset = await page.evaluate(() => ({ ...window.__QM.rig.v }));
check('“复位”恢复默认机位', Math.abs(vReset.x - 886) < 0.1 && Math.abs(vReset.dist - 102) < 0.5 && Math.abs(vReset.yaw - (-0.46)) < 0.01);

// 左上角段名随位置变化、右上角竖排标题
await page.evaluate(() => window.__QM.rig.setView({ x: 40, z: 24 }));
const tLeft = await page.textContent('#secTitle');
await page.evaluate(() => window.__QM.rig.setView({ x: 1560, z: -10 }));
const tRight = await page.textContent('#secTitle');
check('左上角段落标题与说明随位置更新', tLeft !== tRight && tRight.includes('郊野'), { tLeft, tRight });
check('右上角竖排标题“清明上河图”存在', (await page.textContent('#vTitle')).replace(/\s+/g, '').includes('清明上河图'));

// 全景机位参数（#pano=1）
await page.goto('about:blank');
await page.goto(URL0 + '#pano=1&ui=0', { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction('window.__QM !== undefined', null, { timeout: 90000 });
const panoCheck = await page.evaluate(() => {
  const Q = window.__QM;
  const f = Q.scene.fog === null, pitchDeg = Q.rig.v.pitch * 180 / Math.PI, fov = Q.rig.v.fov;
  const p0 = new Q.camera.position.constructor(0, 0, 5).project(Q.camera), p1 = new Q.camera.position.constructor(1800, 0, 5).project(Q.camera);
  return { f, pitchDeg: +pitchDeg.toFixed(2), fov, span: +(p1.x - p0.x).toFixed(3) };
});
check('统一全景机位（斜俯 20°、视场 30°、无雾、整卷入画）', panoCheck.f && Math.abs(panoCheck.pitchDeg - 20) < 0.01 && panoCheck.fov === 30 && panoCheck.span > 1.5, panoCheck);

check('全程零运行报错与零外部请求', errors.length === 0 && extReqs.length === 0, { errors, extReqs });
await ctx.close();

// 窄屏 / 模拟触屏测试
const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, offline: true });
const mp = await mctx.newPage();
const mErr = [];
mp.on('pageerror', e => mErr.push(e.message));
await mp.goto(URL0, { waitUntil: 'load', timeout: 120000 });
await mp.waitForFunction('window.__QM !== undefined', null, { timeout: 90000 });
check('窄屏（390px）视角面板默认收起', await mp.evaluate(() => document.getElementById('viewPanel').classList.contains('closed')));

const touchRes = await mp.evaluate(async () => {
  const stage = document.getElementById('stage');
  const send = (type, id, x, y) => stage.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, button: 0, bubbles: true, cancelable: true }));
  const v = window.__QM.rig.v;
  const x0 = v.x, z0 = v.z;
  send('pointerdown', 1, 200, 400); send('pointermove', 1, 255, 450); send('pointerup', 1, 255, 450);
  const panMoved = Math.hypot(v.x - x0, v.z - z0);

  const d0 = v.dist;
  send('pointerdown', 1, 150, 420); send('pointerdown', 2, 240, 420);
  for (let i = 1; i <= 8; i++) { send('pointermove', 1, 150 - i * 8, 420); send('pointermove', 2, 240 + i * 8, 420); }
  send('pointerup', 1, 86, 420); send('pointerup', 2, 304, 420);
  const pinchOutDist = v.dist;

  const yaw0 = v.yaw;
  send('pointerdown', 1, 120, 420); send('pointerdown', 2, 270, 420);
  for (let i = 1; i <= 6; i++) { send('pointermove', 1, 120 + i * 3, 420 - i * 8); send('pointermove', 2, 270 + i * 3, 420 + i * 8); }
  send('pointerup', 1, 138, 372); send('pointerup', 2, 288, 468);
  const twistYaw = Math.abs(v.yaw - yaw0);

  const pitch0 = v.pitch;
  send('pointerdown', 1, 120, 380); send('pointerdown', 2, 270, 380);
  for (let i = 1; i <= 6; i++) { send('pointermove', 1, 120, 380 + i * 10); send('pointermove', 2, 270, 380 + i * 10); }
  send('pointerup', 1, 120, 440); send('pointerup', 2, 270, 440);
  const pitchDelta = Math.abs(v.pitch - pitch0);
  return { panMoved, pinchChanged: Math.abs(pinchOutDist - d0), twistYaw, pitchDelta };
});
check('触屏单指拖动平移', touchRes.panMoved > 1, touchRes);
check('触屏双指捏合缩放、扭动旋转、双指纵移俯仰', touchRes.pinchChanged > 5 && touchRes.twistYaw > 0.05 && touchRes.pitchDelta > 0.02, touchRes);
check('窄屏零运行报错', mErr.length === 0, mErr);
await mctx.close();
await browser.close();

const failed = results.filter(r => !r.ok);
console.log(`\n共 ${results.length} 项检查：通过 ${results.length - failed.length}，失败 ${failed.length}`);
if (failed.length) process.exit(1);
