/* 预览截图生成：在本机无头 Chrome 断网模式下渲染最终 preview/*.jpg（场景代码不改动，仅摆机位与推模拟）。
 * 用法（仓库根目录）：node kimi-k3.2-flash/tools/preview.mjs
 */
import { resolve, dirname } from 'node:path';
import { mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadChromium, CHROME_PATH, CHROME_ARGS } from './capture.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'preview');
mkdirSync(OUT, { recursive: true });
const URL0 = pathToFileURL(resolve(ROOT, 'index.html')).href;

const browser = await loadChromium().launch({ executablePath: CHROME_PATH, headless: true, args: CHROME_ARGS });

async function openScene(width = 1280, height = 800, hash = 'fog=0', dpr = 1) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, offline: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(URL0 + '#' + hash, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction('window.__QM !== undefined', null, { timeout: 90000 });
  await page.waitForTimeout(300);
  return { ctx, page, errs };
}

// 注入机位工具：检查眼位与视线走廊是否避开树冠/屋顶/摊子，并用 lookAt 精确控制垂直构图
const CAM_HELPERS = () => {
  window.__qmCam = {
    setEye(ex, ey, ez, tx, tz, fov = 38) {
      const Q = window.__QM;
      const dx = ex - tx, dz = ez - tz, rh = Math.hypot(dx, dz) || 1;
      const dist = Math.hypot(rh, ey - 0.85), pitch = Math.atan2(ey - 0.85, rh), yaw = Math.atan2(dx, dz);
      Q.rig.setView({ x: tx, z: tz, yaw, pitch, dist, fov });
    },
    clear(ex, ey, ez, treeDist = 11) {
      const Q = window.__QM;
      if (ex < -40 || ex > 1850 || ez < -110 || ez > 140 || ey < 2.5) return false;
      for (const ob of Q.obstacles) {
        if (ob.type === 'circle') {
          const d = Math.hypot(ex - ob.x, ez - ob.z), pad = ob.tag === 'tree' ? (ey < 24 ? treeDist : 3.0) : 2.0;
          if (d < ob.r + pad) return false;
        } else {
          const dx = ex - ob.x, dz = ez - ob.z, lx = dx * ob.cos - dz * ob.sin, lz = dx * ob.sin + dz * ob.cos;
          if (Math.abs(lx) < ob.hw + 2.4 && Math.abs(lz) < ob.hd + 2.4) return false;
        }
      }
      return true;
    },
    // 视线走廊前半段不穿柳树冠帘与屋顶（柳树冠幅按半径约 11m 避让）
    corridor(ex, ey, ez, tx, ty, tz) {
      const Q = window.__QM;
      for (let s = 1; s <= 13; s++) {
        const t = s * 0.04; // 4%..52% 近镜头段（目标附近的房屋本身是拍摄主体，不算遮挡）
        const px = ex + (tx - ex) * t, py = ey + (ty - ey) * t, pz = ez + (tz - ez) * t;
        for (const ob of Q.obstacles) {
          if (ob.type === 'circle') {
            if (ob.tag === 'tree' && py < 25 && Math.hypot(px - ob.x, pz - ob.z) < (ob.r > 2 ? ob.r + 3 : 8.5)) return false;
          } else if (ob.tag === 'bldg' || ob.tag === 'wall' || ob.tag === 'gate' || ob.tag === 'stall') {
            if (py < 19) {
              const dx = px - ob.x, dz = pz - ob.z, lx = dx * ob.cos - dz * ob.sin, lz = dx * ob.sin + dz * ob.cos;
              if (Math.abs(lx) < ob.hw + 1.4 && Math.abs(lz) < ob.hd + 1.4) return false;
            }
          }
        }
      }
      return true;
    },
    place(ex, ey, ez, tx, ty, tz, fov = 38, labels = false) {
      const Q = window.__QM;
      Q.view.labelsOn = labels;
      this.setEye(ex, ey, ez, tx, tz, fov);
      Q.camera.position.set(ex, ey, ez);
      Q.camera.lookAt(tx, ty, tz);
      Q.camera.updateMatrixWorld();
    },
    pickView(tx, ty, tz, prefYaw, dists, pitches, fov = 38, treeDist = 13, labels = false, offs = null) {
      offs = offs || [0, -0.08, 0.08, -0.16, 0.16, -0.26, 0.26, -0.38, 0.38];
      for (const d of dists) for (const p of pitches) for (const o of offs) {
        const yaw = prefYaw + o, rh = Math.cos(p) * d, ey = 0.85 + Math.sin(p) * d;
        const ex = tx + Math.sin(yaw) * rh, ez = tz + Math.cos(yaw) * rh;
        if (this.clear(ex, ey, ez, treeDist) && this.corridor(ex, ey, ez, tx, ty, tz)) {
          this.place(ex, ey, ez, tx, ty, tz, fov, labels);
          return { ex: +ex.toFixed(1), ey: +ey.toFixed(1), ez: +ez.toFixed(1), yaw: +yaw.toFixed(2), dist: d };
        }
      }
      return null;
    },
    hideUI() {
      for (const id of ['secCard', 'vTitle', 'hint', 'viewPanel', 'navBar']) { const el = document.getElementById(id); if (el) el.style.display = 'none'; }
    }
  };
};

async function shot(name, hash, fn, size = [1280, 800], clipFn = null) {
  const { ctx, page, errs } = await openScene(size[0], size[1], hash);
  try {
    await page.evaluate(CAM_HELPERS);
    const meta = await page.evaluate(fn);
    await page.waitForTimeout(250);
    const file = resolve(OUT, name);
    const clip = clipFn ? await page.evaluate(clipFn) : undefined;
    await page.screenshot(clip ? { path: file, type: 'jpeg', quality: 90, clip } : { path: file, type: 'jpeg', quality: 90 });
    console.log(`saved preview/${name}`, errs.length ? `ERRORS=${JSON.stringify(errs)}` : '', meta ? JSON.stringify(meta).slice(0, 280) : '');
  } finally {
    await ctx.close();
  }
}

// 1) 汴河虹桥：河面东侧上方无树机位看贯木拱券、桥市人群、两岸桥头与往来漕船（卡片封面）
await shot('bridge.jpg', 'fog=0', () => {
  const Q = window.__QM, C = window.__qmCam;
  C.hideUI();
  Q.advance(20);
  C.place(988, 37, 42, 886, 7, -1, 36, false);
  return { eye: [988, 37, 42] };
});

// 2) 漕船落桅过桥：全向搜索闭环校图——整船与放倒人字桅完整在画内、虹桥拱券完整在背景、近处无他船遮挡目标船、视线不穿柳帘
await shot('boat.jpg', 'fog=0', () => {
  const Q = window.__QM, cam = Q.camera;
  C_hide();
  function C_hide() {
    for (const id of ['secCard', 'vTitle', 'hint', 'viewPanel', 'navBar']) document.getElementById(id).style.display = 'none';
    Q.view.labelsOn = false; document.querySelectorAll('.tag').forEach(e => e.style.display = 'none');
  }
  const V3 = cam.position.constructor;
  const proj = (x, y, z) => { const v = new V3(x, y, z).project(cam); return { x: v.x, y: v.y }; };
  const setCam = (ex, ey, ez, tx, ty, tz, fov) => {
    cam.position.set(ex, ey, ez); cam.lookAt(tx, ty, tz); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  };
  const trees = Q.obstacles.filter(o => o.type === 'circle' && o.tag === 'tree');
  const boxes = Q.obstacles.filter(o => o.type === 'box');
  const nearClear = (ex, ey, ez, tx, ty, tz) => {
    for (const ob of trees) if (ey < 24 && Math.hypot(ex - ob.x, ez - ob.z) < ob.r + 4.5) return false;
    for (const ob of boxes) {
      const dx = ex - ob.x, dz = ez - ob.z;
      if (Math.abs(dx) > 20 || Math.abs(dz) > 20) continue;
      const lx = dx * ob.cos - dz * ob.sin, lz = dx * ob.sin + dz * ob.cos;
      if (Math.abs(lx) < ob.hw + 2 && Math.abs(lz) < ob.hd + 2) return false;
    }
    for (let s = 1; s <= 10; s++) {
      const t = s * 0.055, px = ex + (tx - ex) * t, py = ey + (ty - ey) * t, pz = ez + (tz - ez) * t;
      for (const ob of trees) if (py < 23 && Math.hypot(px - ob.x, pz - ob.z) < ob.r + 6.5) return false;
      for (const ob of boxes) {
        if (ob.tag !== 'bldg' && ob.tag !== 'stall' && ob.tag !== 'wall' || py > 20) continue;
        const dx = px - ob.x, dz = pz - ob.z;
        if (Math.abs(dx) > ob.hw + 8 || Math.abs(dz) > ob.hw + 8) continue;
        const lx = dx * ob.cos - dz * ob.sin, lz = dx * ob.sin + dz * ob.cos;
        if (Math.abs(lx) < ob.hw + 1 || Math.abs(lz) < ob.hd + 1) return false;
      }
    }
    return true;
  };
  for (let s = 0; s < 240; s++) {
    Q.advance(1.5);
    const cands = Q.boats.list.filter(x => !x.moored && x.mastAngle >= 1.36 && x.bridgeTP < -18 && x.bridgeTP > -95);
    cands.sort((a, b) => (a.kind === 'tow' ? -1 : 0) - (b.kind === 'tow' ? -1 : 0));
    for (const pick of cands) {
      pick.group.updateMatrixWorld(true);
      const tipW = new V3(0, pick.mastH || 23.5, 0).applyMatrix4(pick.mastPivot.matrixWorld);
      const fwdLen = Math.hypot(tipW.x - pick.x, tipW.z - pick.z) || 1, ux = (tipW.x - pick.x) / fwdLen, uz = (tipW.z - pick.z) / fwdLen;
      const mx = pick.x * 0.55 + 886 * 0.45, mz = pick.z * 0.55 + 1 * 0.45;
      for (let ai = 0; ai < 40; ai++) {
        const az = ai / 40 * Math.PI * 2;
        for (const R of [80, 98, 118]) for (const ey of [20, 28, 36]) {
          const ex = mx + Math.sin(az) * R, ez = mz + Math.cos(az) * R;
          setCam(ex, ey, ez, mx, 8.5, mz, 38);
          const bow = proj(pick.x + ux * pick.len * 0.48, 3, pick.z + uz * pick.len * 0.48);
          const stern = proj(pick.x - ux * pick.len * 0.48, 3, pick.z - uz * pick.len * 0.48);
          const tip = proj(tipW.x, tipW.y, tipW.z), bc = proj(pick.x, 3, pick.z);
          const brT = proj(886, 11.8, 1), brL = proj(886 - 34 * 0.7826, 4, 1 + 34 * 0.6225), brR = proj(886 + 34 * 0.7826, 4, 1 - 34 * 0.6225);
          if (![bow, stern, tip, bc].every(q => Math.abs(q.x) < 0.86 && q.y > -0.82 && q.y < 0.82)) continue;
          if (!(Math.abs(brT.x) < 0.85 && brT.y > 0.05 && brT.y < 0.92 && Math.abs(brL.x) < 0.92 && Math.abs(brR.x) < 0.92 && brL.y < brT.y && brR.y < brT.y)) continue;
          const hullSpan = Math.hypot(bow.x - stern.x, bow.y - stern.y) * 640;
          if (hullSpan < 170 || !nearClear(ex, ey, ez, mx, 8.5, mz)) continue;
          const dc = Math.hypot(cam.position.x - pick.x, cam.position.z - pick.z);
          let other = false;
          for (const o of Q.boats.list) {
            if (o === pick || o.moored || Math.hypot(cam.position.x - o.x, cam.position.z - o.z) >= dc * 0.95) continue;
            const op = proj(o.x, 3, o.z);
            if (Math.hypot(op.x - bc.x, (op.y - bc.y) * 1.6) < 0.26) { other = true; break; }
          }
          if (other) continue;
          setCam(ex, ey, ez, mx, 8.5, mz, 38);
          return { kind: pick.kind, tp: +pick.bridgeTP.toFixed(1), mastAngle: +pick.mastAngle.toFixed(2), hullSpan: Math.round(hullSpan), boat: [Math.round(pick.x), Math.round(pick.z)] };
        }
      }
    }
  }
  setCam(1031, 36, 88, 936, 8.5, 19, 38);
  return { fallbackCam: true };
});

// 3) 街上人物与摊肆细部（衣领袖巾、腰带、挑担、茶客）
await shot('figures.jpg', 'fog=0', () => {
  const Q = window.__QM, C = window.__qmCam; C.hideUI(); Q.advance(6);
  C.place(110, 12.5, 38, 95, 2.8, 25, 40, false);
  return null;
});

// 4) 城门内街市（屋脊群落、孙羊正店与王员外家题签、城楼背景、驼队）
await shot('city.jpg', 'fog=0', () => {
  const Q = window.__QM, C = window.__qmCam; C.hideUI(); Q.advance(8);
  Q.view.labelsOn = true;
  Q.rig.setView({ x: 120, z: 24, yaw: -0.95, pitch: 0.52, dist: 135, fov: 38 });
  return null;
});

// 5) 孙羊正店店招与字：从十字街心开阔街面正对偏侧看店面红匾孙羊正店、彩楼欢门竖牌与二层楼阁
await shot('names.jpg', 'fog=0', () => {
  const C = window.__qmCam, Q = window.__qmCam ? window.__QM : null; C.hideUI();
  // 街面走廊 z≈30–34 无任何建筑遮挡
  const cands = [[111, 11, 33], [106, 12, 34], [116, 10, 32], [108, 14, 37]];
  for (const [ex, ey, ez] of cands) {
    if (C.clear(ex, ey, ez, 12) && C.corridor(ex, ey, ez, 141, 12, 7)) {
      C.place(ex, ey, ez, 141, 12.5, 7, 48, false);
      return { eye: [ex, ey, ez], clear: true };
    }
  }
  C.place(111, 11, 33, 141, 12.5, 7, 48, false);
  return { fallback: true };
});

// 6) 十千脚店与彩楼欢门（虹桥西首，门前两座竹木彩楼高耸）
await shot('inn.jpg', 'fog=0', () => {
  const C = window.__qmCam; C.hideUI();
  // 十千脚店在 (770,78) 面朝 -Z，欢门彩楼在 (772,64) 与 (764,64)
  const r = C.pickView(769, 14, 68, Math.PI, [62, 70, 56, 78], [0.26, 0.32, 0.2, 0.38], 43, 16, false, [0, -0.06, 0.06, -0.12, 0.12, -0.18, 0.18]);
  return r || { fallback: true };
});

// 7) 城门楼与门洞驼队（完整重檐城楼屋脊不裁切，固定街道走廊机位）
await shot('gate.jpg', 'fog=0', () => {
  const Q = window.__QM, C = window.__qmCam; C.hideUI(); Q.advance(10);
  C.place(162, 18, 26.5, 272, 15.5, 24, 42, false);
  return { eye: [162, 18, 26.5] };
});

// 8) 郊野春色：草屋场院、草垛田垄、乡路驴队与溪桥（视线避开柳帘遮挡）
await shot('country.jpg', 'fog=0', () => {
  const Q = window.__QM, C = window.__qmCam; C.hideUI(); Q.advance(12);
  return C.pickView(1552, 3.5, -12, 0.42, [96, 108, 84, 118], [0.36, 0.42, 0.3], 38, 14, false, [0, -0.12, 0.12, -0.24, 0.24, -0.38, 0.38])
      || C.pickView(1535, 3.5, -16, Math.PI - 0.3, [96, 108, 86, 118], [0.38, 0.44, 0.32], 38, 14, false, [0, -0.15, 0.15, -0.3, 0.3, -0.5, 0.5])
      || { fallback: true };
});

// 9) 窄屏手机界面（390×844，视角面板默认收起、三段标签在缩略图上方的标题栏内）
const mobileMeta = await (async () => {
  const { ctx, page, errs } = await openScene(390, 844, '');
  try {
    await page.evaluate(CAM_HELPERS);
    await page.evaluate(() => { window.__QM.rig.setView({ x: 886, z: 4, yaw: 1.35, pitch: 0.32, dist: 96, fov: 36 }); });
    await page.waitForTimeout(250);
    await page.screenshot({ path: resolve(OUT, 'mobile.jpg'), type: 'jpeg', quality: 90 });
    const segs = await page.evaluate(() => {
      const th = document.getElementById('thumb').getBoundingClientRect();
      return [...document.querySelectorAll('.nav-seg')].map(el => {
        const r = el.getBoundingClientRect();
        return { text: el.textContent, top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), thumbTop: +th.top.toFixed(1), fits: r.bottom <= th.top + 0.5 && r.top >= th.bottom - 62 };
      });
    });
    console.log('saved preview/mobile.jpg', errs.length ? JSON.stringify(errs) : '', JSON.stringify(segs));
    return segs;
  } finally { await ctx.close(); }
})();

// 10) 全卷全景：与根目录对照一致（页面自身 Q.pano()，斜俯 20°、视场 30°、正对卷心、关闭远景雾），按投影外接框裁掉上下空白
await (async () => {
  const { ctx, page, errs } = await openScene(3600, 1100, 'pano=1&ui=0', 2);
  try {
    const meta = await page.evaluate(() => {
      const Q = window.__QM;
      Q.advance(14);
      Q.pano();
      const hi = Q.rig.v.dist;
      const cam = Q.camera, w = window.innerWidth, h = window.innerHeight;
      let x0 = w, x1 = 0, y0 = h, y1 = 0;
      const probe = [];
      for (let ix = 0; ix <= 20; ix++) for (const z of [-86, -40, 10, 55, 98]) for (const y of [0, 16, 32]) probe.push([-25 + ix / 20 * 1870, y, z]);
      for (const [x, y, z] of probe) {
        const p = new cam.position.constructor(x, y, z).project(cam);
        const sx = (p.x * 0.5 + 0.5) * w, sy = (-p.y * 0.5 + 0.5) * h;
        x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
      }
      const cx0 = Math.max(0, Math.floor(x0 - 10)), cx1 = Math.min(w, Math.ceil(x1 + 10));
      const cy0 = Math.max(0, Math.floor(y0 - 8)), cy1 = Math.min(h, Math.ceil(y1 + 8));
      return { clip: { x: cx0, y: cy0, width: cx1 - cx0, height: cy1 - cy0 }, dist: +hi.toFixed(1) };
    });
    await page.waitForTimeout(250);
    await page.screenshot({ path: resolve(OUT, 'panorama.jpg'), type: 'jpeg', quality: 88, clip: meta.clip });
    console.log('saved preview/panorama.jpg', errs.length ? JSON.stringify(errs) : '', JSON.stringify(meta.clip), 'dist', meta.dist);
  } finally { await ctx.close(); }
})();

await browser.close();
console.log('All previews written to', OUT);
