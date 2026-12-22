// 界面：真的用鼠标、键盘、触屏操作一遍，看镜头是否照着动；并记录报错与外部请求
const open = require('./lib'); const R = []; const ok = (n, c, d = '') => { R.push(c); console.log((c ? '通过 ' : '不通过 ') + n + (d ? '  ' + d : '')); };
const cam = p => p.evaluate(() => { const c = QM.getCam(); return { ...c, txt: document.getElementById('ttl').textContent + '·' + document.getElementById('sub').textContent }; });
(async () => {
  await open(async (p, L) => {
    await p.evaluate(() => { QM.manual(false); QM.pause(false); QM.SIM.lockQ = 1; }); const w = t => p.waitForTimeout(t); await w(1500);
    let a = await cam(p); await w(4000); let b = await cam(p); ok('不自动播放', Math.abs(a.u - b.u) < .01 && a.dist === b.dist);
    ok('操作提示先显示', await p.evaluate(() => !document.getElementById('hint').classList.contains('gone')));
    const drag = async (x0, y0, x1, y1, o = {}) => { await p.mouse.move(x0, y0); await p.mouse.down(o); for (let i = 1; i <= 6; i++) { await p.mouse.move(x0 + (x1 - x0) * i / 6, y0 + (y1 - y0) * i / 6); await w(60); } await w(250); await p.mouse.up(o); await w(700); };
    a = await cam(p); await drag(400, 300, 700, 300); b = await cam(p); ok('左键横拖平移', b.u < a.u - 50, `u ${a.u.toFixed(0)} → ${b.u.toFixed(0)}`); ok('提示已淡出', await p.evaluate(() => document.getElementById('hint').classList.contains('gone')));
    a = b; await drag(500, 400, 500, 300); b = await cam(p); ok('左键竖拖前后走', b.z > a.z + 1, `z ${a.z.toFixed(1)} → ${b.z.toFixed(1)}`);
    a = b; await drag(500, 300, 640, 300, { button: 'right' }); b = await cam(p); ok('右键拖动旋转', Math.abs(b.yaw - a.yaw) > .3 && Math.abs(b.u - a.u) < 1, `yaw ${b.yaw.toFixed(2)}`);
    a = b; await drag(500, 300, 500, 380, { button: 'right' }); b = await cam(p); ok('右键竖拖俯仰', b.pitch > a.pitch + .1, `${a.pitch.toFixed(2)} → ${b.pitch.toFixed(2)}`);
    a = b; await p.keyboard.down('Shift'); await drag(500, 300, 420, 300); await p.keyboard.up('Shift'); b = await cam(p); ok('Shift 加拖动旋转', Math.abs(b.yaw - a.yaw) > .2);
    a = b; await p.mouse.move(600, 350); for (let i = 0; i < 6; i++) { await p.mouse.wheel(0, -240); await w(80); } await w(900); b = await cam(p); ok('滚轮拉近', b.dist < a.dist * .5, `${a.dist.toFixed(1)} → ${b.dist.toFixed(1)}`);
    a = b; for (let i = 0; i < 20; i++) { await p.mouse.wheel(0, 240); await w(60); } await w(900); b = await cam(p); ok('滚轮推远', b.dist > 150, `${b.dist.toFixed(1)}`);
    await p.click('#reset'); await w(1200); b = await cam(p); ok('复位', Math.abs(b.yaw) < .01 && Math.abs(b.dist - 72) < 1);
    a = b; await p.keyboard.down('ArrowLeft'); await w(900); await p.keyboard.up('ArrowLeft'); await w(500); b = await cam(p); ok('方向键左', b.u < a.u - 20, `${a.u.toFixed(0)} → ${b.u.toFixed(0)}`);
    a = b; await p.keyboard.down('ArrowUp'); await w(900); await p.keyboard.up('ArrowUp'); await w(500); b = await cam(p); ok('方向键上', b.z < a.z - 1);
    a = b; for (let i = 0; i < 3; i++) await p.keyboard.press('+'); await w(700); b = await cam(p); ok('加号拉近', b.dist < a.dist * .8); a = b; for (let i = 0; i < 3; i++) await p.keyboard.press('-'); await w(700); b = await cam(p); ok('减号推远', b.dist > a.dist * 1.2);
    const n = await p.locator('#nav').boundingBox(), W0 = (await p.locator('#box').boundingBox()).width; const seen = [];
    for (const [f, s] of [[.95, '郊野春色'], [.5, '汴河虹桥'], [.1, '城门街市']]) { await p.mouse.click(n.x + n.width * f, n.y + n.height / 2); await w(1300); b = await cam(p); seen.push(b.txt); ok('导航条点到 ' + s, b.txt.startsWith(s), b.txt); }
    a = b; await p.mouse.move(n.x + n.width * .1, n.y + 20); await p.mouse.down(); await p.mouse.move(n.x + n.width * .4, n.y + 20, { steps: 5 }); await w(200); await p.mouse.up(); await w(900); b = await cam(p); ok('拖动取景框', b.u > a.u + 1200);
    await p.evaluate(() => QM.setCam({ dist: 180 }, false)); await w(1500); const W1 = (await p.locator('#box').boundingBox()).width; ok('取景框随缩放变宽', W1 > W0 * 1.6, `${W0.toFixed(0)} → ${W1.toFixed(0)} 像素`);
    const set = (id, v) => p.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input')); }, [id, v]); await set('zoom', 80); await set('pitch', 50); await set('yaw', 40); await w(1500); b = await cam(p); ok('三个滑杆', b.dist < 13 && Math.abs(b.pitch - 50 * Math.PI / 180) < .02 && Math.abs(b.yaw + 40 * Math.PI / 180) < .02, `dist ${b.dist.toFixed(1)} pitch ${b.pitch.toFixed(2)} yaw ${b.yaw.toFixed(2)}`);
    await p.click('#reset'); await w(1200); const cnt = () => p.evaluate(() => document.querySelectorAll('.tag.show').length); const c1 = await cnt(); await p.click('#tags'); await w(600); const c2 = await cnt(); await p.click('#tags'); await w(600); const c3 = await cnt(); ok('题签开关', c1 > 0 && c2 === 0 && c3 > 0, `${c1} / ${c2} / ${c3}`);
    await p.click('#ptoggle'); ok('面板可收起', await p.evaluate(() => document.getElementById('panel').classList.contains('shut')));
    ok('界面文字全是中文', await p.evaluate(() => !/[A-Za-z]/.test(document.body.innerText)));
    ok('没有报错', !L.errs.length, L.errs.slice(0, 3).join(' | ')); ok('没有外部请求', !L.reqs.length, L.reqs.join(' '));
  }, { viewport: { width: 1100, height: 640 } });
  await open(async (p, L) => {
    await p.evaluate(() => { QM.manual(false); QM.pause(false); QM.SIM.lockQ = 1; }); const w = t => p.waitForTimeout(t); await w(1500); ok('窄屏面板默认收起', await p.evaluate(() => document.getElementById('panel').classList.contains('shut'))); ok('窄屏不横向溢出', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const c = await p.context().newCDPSession(p), T = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    let a = await cam(p); await T('touchStart', [[100, 450]]); for (let i = 1; i <= 6; i++) { await T('touchMove', [[100 + i * 25, 450]]); await w(60); } await w(200); await T('touchEnd', []); await w(900); let b = await cam(p); ok('单指平移', b.u < a.u - 30, `u ${a.u.toFixed(0)} → ${b.u.toFixed(0)}`);
    a = b; await T('touchStart', [[170, 450], [230, 450]]); for (let i = 1; i <= 8; i++) { await T('touchMove', [[170 - i * 10, 450], [230 + i * 10, 450]]); await w(60); } await T('touchEnd', []); await w(900); b = await cam(p); ok('双指张开拉近', b.dist < a.dist * .6, `${a.dist.toFixed(1)} → ${b.dist.toFixed(1)}`);
    a = b; const q = (t, y) => [[195 - 70 * Math.cos(t), y - 70 * Math.sin(t)], [195 + 70 * Math.cos(t), y + 70 * Math.sin(t)]]; await T('touchStart', q(0, 420)); for (let i = 1; i <= 8; i++) { await T('touchMove', q(i * .08, 420 + i * 6)); await w(60); } await T('touchEnd', []); await w(900); b = await cam(p); ok('双指转动与俯仰', Math.abs(b.yaw - a.yaw) > .3 && b.pitch > a.pitch + .08, `yaw ${b.yaw.toFixed(2)} pitch ${a.pitch.toFixed(2)} → ${b.pitch.toFixed(2)}`);
    ok('触屏没有报错', !L.errs.length, L.errs.slice(0, 3).join(' | '));
  }, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  console.log(`共 ${R.length} 项，通过 ${R.filter(Boolean).length} 项`);
})();
