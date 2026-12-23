// 页面与操作检查：node check-page.js
// 离线打开、无外部请求、无报错；鼠标、键盘、导航条、滑杆、触屏逐项真的操作一遍，看镜头有没有按预期变。
const { open } = require('./common');
const near = (a, b, e) => Math.abs(a - b) <= e;
(async () => {
  let bad = 0;
  const ok = (name, v, more = '') => {
    if (!v) bad++;
    console.log((v ? '通过 ' : '不过 ') + name + (more ? '  ' + more : ''));
  };
  {
    // 桌面
    const { browser, page, errors, requests, ms } = await open();
    const cam = () => page.evaluate(() => QM.camera.get()),
      wait = t => page.waitForTimeout(t);
    const settle = async () => {
      let a = await cam();
      for (let i = 0; i < 60; i++) {
        await wait(250);
        const b = await cam();
        if (
          near(a.x, b.x, 0.01) &&
          near(a.z, b.z, 0.01) &&
          near(a.height, b.height, 0.01) &&
          near(a.yaw, b.yaw, 0.05) &&
          near(a.pitch, b.pitch, 0.05)
        )
          return b;
        a = b;
      }
      return a;
    };
    await page.evaluate(() => {
      QM.pause();
      QM.auto(false);
      QM.scale(0.45);
    });
    console.log('打开到就绪', ms, '毫秒（软件渲染）');
    const a = await settle();
    await wait(2500);
    const a2 = await cam();
    ok('不自动播放（放着不动，镜头不走）', near(a.x, a2.x, 0.001) && near(a.yaw, a2.yaw, 0.001));
    ok('开场提示可见', await page.evaluate(() => getComputedStyle(document.getElementById('hint')).opacity === '1'));
    const drag = async (x0, y0, x1, y1, o = {}) => {
      await page.mouse.move(x0, y0);
      if (o.shift) await page.keyboard.down('Shift');
      await page.mouse.down({ button: o.button || 'left' });
      for (let i = 1; i <= 8; i++) await page.mouse.move(x0 + ((x1 - x0) * i) / 8, y0 + ((y1 - y0) * i) / 8);
      await page.mouse.up({ button: o.button || 'left' });
      if (o.shift) await page.keyboard.up('Shift');
      return settle();
    };
    const b = await drag(600, 400, 800, 400);
    ok('左键左右拖：平移', b.x < a.x - 1 && near(b.yaw, a.yaw, 0.5), `x ${a.x.toFixed(1)} → ${b.x.toFixed(1)}`);
    const b2 = await drag(600, 300, 600, 460);
    ok('左键上下拖：前后移', Math.abs(b2.z - b.z) > 1, `z ${b.z.toFixed(1)} → ${b2.z.toFixed(1)}`);
    await wait(1200);
    ok('第一次操作后提示隐去', await page.evaluate(() => getComputedStyle(document.getElementById('hint')).opacity === '0'));
    const c = await drag(600, 400, 760, 400, { button: 'right' });
    ok('右键拖：转方位', Math.abs(c.yaw - b2.yaw) > 5, `${b2.yaw.toFixed(0)} → ${c.yaw.toFixed(0)} 度`);
    const c2 = await drag(600, 300, 600, 380, { button: 'right' });
    ok('右键上下拖：改俯仰', Math.abs(c2.pitch - c.pitch) > 3, `${c.pitch.toFixed(0)} → ${c2.pitch.toFixed(0)} 度`);
    const d = await drag(760, 400, 600, 400, { shift: true });
    ok('按住 Shift 拖：同样转视角', Math.abs(d.yaw - c2.yaw) > 5, `${c2.yaw.toFixed(0)} → ${d.yaw.toFixed(0)} 度`);
    await page.mouse.move(700, 400);
    for (let i = 0; i < 6; i++) {
      await page.mouse.wheel(0, -240);
      await wait(60);
    }
    const e = await settle();
    ok('滚轮向上：推近', e.height < d.height * 0.8, `${d.height.toFixed(1)} → ${e.height.toFixed(1)} 米`);
    for (let i = 0; i < 20; i++) {
      await page.mouse.wheel(0, -400);
      await wait(40);
    }
    const e1 = await settle();
    ok('推到最近：贴近街面', e1.height < 4, `${e1.height.toFixed(1)} 米，画面宽 ${e1.width.toFixed(0)} 米`);
    for (let i = 0; i < 34; i++) {
      await page.mouse.wheel(0, 400);
      await wait(40);
    }
    const e2 = await settle();
    ok('拉到最远：能看长长一段', e2.width > 120, `${e2.height.toFixed(0)} 米，画面宽 ${e2.width.toFixed(0)} 米`);
    await page.evaluate(() => document.getElementById('brst').click());
    const h = await settle();
    ok('复位', near(h.x, a.x, 0.5) && near(h.yaw, a.yaw, 0.5) && near(h.height, a.height, 0.5));
    await page.keyboard.down('ArrowLeft');
    await wait(900);
    await page.keyboard.up('ArrowLeft');
    const k = await settle();
    ok('方向键左：往卷尾走', k.x < h.x - 1, `${h.x.toFixed(1)} → ${k.x.toFixed(1)}`);
    await page.keyboard.down('ArrowUp');
    await wait(700);
    await page.keyboard.up('ArrowUp');
    const k1 = await settle();
    ok('方向键上：往前走', Math.abs(k1.z - k.z) > 0.5, `${k.z.toFixed(1)} → ${k1.z.toFixed(1)}`);
    await page.keyboard.down('+');
    await wait(700);
    await page.keyboard.up('+');
    const k2 = await settle();
    ok('加号：推近', k2.height < k1.height - 0.5);
    await page.keyboard.down('-');
    await wait(700);
    await page.keyboard.up('-');
    const k3 = await settle();
    ok('减号：拉远', k3.height > k2.height + 0.5);
    // 导航条
    const s = await page.evaluate(() => {
      const r = document.getElementById('strip').getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height, bottom: r.bottom, H: innerHeight, W: innerWidth };
    });
    ok('导航条在底部、通栏', near(s.w, s.W, 1) && near(s.bottom, s.H, 1), `高 ${s.h.toFixed(0)}`);
    const fr = () =>
      page.evaluate(() => {
        const f = document.getElementById('frame').getBoundingClientRect();
        return [f.left, f.width];
      });
    await page.mouse.click(s.x + s.w * 0.9, s.y + s.h / 2);
    const n1 = await settle(),
      f1 = await fr();
    ok('点导航条右端：跳到卷首', n1.x > 180 && f1[0] + f1[1] / 2 > s.w * 0.8, `x ${n1.x.toFixed(0)}`);
    await page.mouse.move(f1[0] + f1[1] / 2, s.y + s.h / 2);
    await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(s.w * (0.9 - (0.8 * i) / 12), s.y + s.h / 2);
    await page.mouse.up();
    const n2 = await settle();
    ok('按住取景框拖到左端：到卷尾', n2.x < -180, `x ${n2.x.toFixed(0)}`);
    const w0 = (await fr())[1];
    await page.evaluate(() => QM.camera.set({ height: 90 }));
    await settle();
    const w1 = (await fr())[1];
    ok('取景框宽度随缩放变', w1 > w0 * 1.5, `${w0.toFixed(0)} → ${w1.toFixed(0)} 像素`);
    const names = await page.evaluate(() => [...document.querySelectorAll('#secs button')].map(b => b.textContent));
    ok('三段名称', names.join() === '郊野春色,汴河虹桥,城门街市', names.join('、'));
    const T = [];
    for (let i = 0; i < 3; i++) {
      await page.evaluate(i => document.querySelectorAll('#secs button')[i].click(), i);
      await settle();
      await wait(500);
      T.push(await page.evaluate(() => [document.getElementById('wsec').textContent, document.getElementById('wtxt').textContent]));
    }
    ok(
      '点段名跳转，左上标题随之变',
      T.map(t => t[0]).join() === names.join() && new Set(T.map(t => t[1])).size === 3,
      T.map(t => t[1].slice(0, 12)).join(' / ')
    );
    // 面板
    const set = (id, v) =>
      page.evaluate(
        ([id, v]) => {
          const e = document.getElementById(id);
          e.value = v;
          e.dispatchEvent(new Event('input', { bubbles: true }));
        },
        [id, v]
      );
    await set('rz', 800);
    const z1 = await settle();
    await set('rz', 200);
    const z2 = await settle();
    ok('缩放滑杆', z1.height < z2.height, `${z1.height.toFixed(1)} / ${z2.height.toFixed(1)} 米`);
    await set('rp', 60);
    const p1 = await settle();
    ok('俯仰滑杆', near(p1.pitch, 60, 1), p1.pitch.toFixed(1));
    await set('rr', 45);
    const r1 = await settle();
    ok('旋转滑杆', near(r1.yaw, 45, 1), r1.yaw.toFixed(1));
    await page.click('#btag');
    await page.evaluate(() => QM.render());
    await wait(400);
    const tg = await page.evaluate(() => document.querySelectorAll('#tags span.on').length);
    ok('题签打开', tg > 0, tg + ' 枚');
    await page.click('#btag');
    await wait(300);
    ok('题签关闭', await page.evaluate(() => document.querySelectorAll('#tags span.on').length === 0));
    await page.click('#brst');
    const h2 = await settle();
    ok('面板上的复位', near(h2.x, a.x, 0.5) && near(h2.pitch, a.pitch, 0.5));
    await page.click('#ptog');
    ok('面板可收起', await page.evaluate(() => getComputedStyle(document.getElementById('pbody')).display === 'none'));
    const t = await page.evaluate(() => {
      const e = document.getElementById('title'),
        c = getComputedStyle(e),
        r = e.getBoundingClientRect();
      return [e.textContent, c.writingMode, innerWidth - r.right, r.top, document.fonts.check('40px QMKai', '清明上河图')];
    });
    ok('右上竖排题名、内嵌字体可用', t[0] === '清明上河图' && t[1].startsWith('vertical') && t[2] < 60 && t[4]);
    const text = await page.evaluate(() => document.body.innerText);
    ok('界面文字全中文（只留 Shift 一个键名）', !/[A-Za-z]/.test(text.replace(/Shift/g, '')));
    await page.setViewportSize({ width: 1024, height: 640 });
    await wait(700);
    ok(
      '改窗口大小后画布跟着变',
      await page.evaluate(() => {
        const f = QM.stats().frame;
        return Math.abs(f.width / f.height - innerWidth / innerHeight) < 0.02;
      })
    );
    ok('没有外部请求', requests.length === 0, requests.slice(0, 2).join());
    ok('没有报错', errors.length === 0, errors.slice(0, 2).join(' | '));
    await browser.close();
  }
  {
    // 手机触屏
    const { browser, page, context, errors, requests } = await open({ width: 390, height: 844, mobile: true });
    await page.evaluate(() => {
      QM.pause();
      QM.auto(false);
      QM.scale(0.5);
    });
    const cam = () => page.evaluate(() => QM.camera.get()),
      wait = t => page.waitForTimeout(t),
      settle = async () => {
        let a = await cam();
        for (let i = 0; i < 60; i++) {
          await wait(250);
          const b = await cam();
          if (near(a.x, b.x, 0.01) && near(a.height, b.height, 0.01) && near(a.yaw, b.yaw, 0.05) && near(a.pitch, b.pitch, 0.05)) return b;
          a = b;
        }
        return a;
      };
    ok('窄屏面板默认收起', await page.evaluate(() => getComputedStyle(document.getElementById('pbody')).display === 'none'));
    const cdp = await context.newCDPSession(page),
      T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p, i) => ({ x: p[0], y: p[1], id: i })) });
    const move = async (A, B) => {
      await T('touchStart', A);
      for (let k = 1; k <= 10; k++) {
        await T(
          'touchMove',
          A.map((p, i) => [p[0] + ((B[i][0] - p[0]) * k) / 10, p[1] + ((B[i][1] - p[1]) * k) / 10])
        );
        await wait(20);
      }
      await T('touchEnd', []);
      return settle();
    };
    const a = await settle(),
      b = await move([[200, 400]], [[290, 400]]);
    ok('单指拖：平移', b.x < a.x - 0.5, `x ${a.x.toFixed(1)} → ${b.x.toFixed(1)}`);
    const c = await move(
      [
        [170, 420],
        [220, 420]
      ],
      [
        [90, 420],
        [300, 420]
      ]
    );
    ok('双指张开：推近', c.height < b.height * 0.8, `${b.height.toFixed(1)} → ${c.height.toFixed(1)} 米`);
    const d = await move(
      [
        [195, 340],
        [195, 500]
      ],
      [
        [250, 350],
        [140, 490]
      ]
    );
    ok('双指拧：旋转', Math.abs(d.yaw - c.yaw) > 8, `${c.yaw.toFixed(0)} → ${d.yaw.toFixed(0)} 度`);
    const e = await move(
      [
        [150, 380],
        [240, 380]
      ],
      [
        [150, 480],
        [240, 480]
      ]
    );
    ok('双指同向上下：俯仰', Math.abs(e.pitch - d.pitch) > 3, `${d.pitch.toFixed(0)} → ${e.pitch.toFixed(0)} 度`);
    ok('手机上没有外部请求、没有报错', !requests.length && !errors.length, errors.slice(0, 2).join(' | '));
    await browser.close();
  }
  {
    // 显卡把画布收走（手机切到后台、驱动重启时会这样）以后，页面要能自己重开，停在原处
    const { browser, page } = await open({ width: 640, height: 360 });
    await page.evaluate(() => {
      QM.auto(false);
      QM.scale(0.4);
      QM.camera.set({ x: -180, z: 9, height: 18, pitch: 22, yaw: 33 });
    });
    await page.waitForTimeout(11000);
    await page.evaluate(() => {
      const e = document.getElementById('gl').getContext('webgl2').getExtension('WEBGL_lose_context');
      window.__old = 1;
      e.loseContext();
      setTimeout(() => e.restoreContext(), 600);
    });
    await page.waitForTimeout(1500);
    await page.waitForFunction(() => window.QM && QM.ready && !window.__old, null, { timeout: 120000 }).catch(() => {});
    const c = await page.evaluate(() => (window.__old ? null : QM.camera.get()));
    ok('画布被系统收走后自己重开，停在原处', c && near(c.x, -180, 0.1) && near(c.yaw, 33, 0.5) && near(c.height, 18, 0.1));
    await browser.close();
  }
  console.log(bad ? bad + ' 项不过' : '全部通过');
  process.exit(bad ? 1 : 0);
})();
