// 70-view.js — 全手动镜头（鼠标/键盘/触屏单指与双指）、全卷缩略图范围导航条、视角面板、题签与段落说明

const VIEW_DEFAULT = { x: 886, z: 4, yaw: -0.46, pitch: 0.45, dist: 102, fov: 32 };
const PITCH_MIN = 0.045, PITCH_MAX = 1.48, DIST_MIN = 8, DIST_MAX = 2400;

const VIEW = {
  v: { ...VIEW_DEFAULT }, labelsOn: true, hintFaded: false, keys: {},
  pointers: new Map(), dragMode: null, lastX: 0, lastY: 0, pinchPrev: null,
  navDragging: false, tagsEls: [], panelSync: true, lastSecKey: ''
};

function makeRig() {
  const rig = {
    v: VIEW.v,
    setView(o) {
      if (o.x !== undefined) VIEW.v.x = clamp(+o.x, -60, 1860);
      if (o.z !== undefined) VIEW.v.z = clamp(+o.z, -175, 175);
      if (o.yaw !== undefined) VIEW.v.yaw = +o.yaw;
      if (o.pitch !== undefined) VIEW.v.pitch = clamp(+o.pitch, PITCH_MIN, PITCH_MAX);
      if (o.dist !== undefined) VIEW.v.dist = clamp(+o.dist, DIST_MIN, DIST_MAX);
      if (o.fov !== undefined) { VIEW.v.fov = clamp(+o.fov, 12, 75); S.camera.fov = VIEW.v.fov; S.camera.updateProjectionMatrix(); }
      applyCamera();
      syncSliders();
    },
    reset() { rig.setView({ ...VIEW_DEFAULT }); },
    apply: applyCamera
  };
  return rig;
}

function applyCamera() {
  const v = VIEW.v, cam = S.camera;
  if (!cam) return;
  const cp = Math.cos(v.pitch), sp = Math.sin(v.pitch);
  const ox = Math.sin(v.yaw) * cp * v.dist, oz = Math.cos(v.yaw) * cp * v.dist, oy = sp * v.dist;
  let cx = v.x + ox, cy = 0.85 + oy, cz = v.z + oz;
  // 相机不穿地（贴近街面时保持人眼以上高度）
  const gy = groundY(cx, cz);
  if (cy < gy + 2.1) cy = gy + 2.1;
  cam.position.set(cx, cy, cz);
  cam.lookAt(v.x, 0.85 + Math.max(0.4, v.dist * 0.015), v.z);
  if (cam.fov !== v.fov) { cam.fov = v.fov; cam.updateProjectionMatrix(); }
  cam.updateMatrixWorld();
  updateViewBox();
  updateSectionInfo();
  updateTagPositions();
}

function corridorZForX(x) {
  if (x < 265) return 24;
  if (x < 430) return 34;
  if (x < 835) return 44;
  if (x < 965) return 4;
  if (x < 1340) return riverZ(x);
  return 10;
}

function firstInteract() {
  if (!VIEW.hintFaded) {
    VIEW.hintFaded = true;
    const h = document.getElementById('hint');
    if (h) h.classList.add('fade');
  }
}

function initViewUI() {
  const stage = document.getElementById('stage');
  VIEW.rig = makeRig();

  // 鼠标与触屏统一 Pointer 事件
  stage.addEventListener('contextmenu', e => e.preventDefault());
  stage.addEventListener('pointerdown', e => {
    firstInteract();
    try { stage.setPointerCapture(e.pointerId); } catch (err) { }
    VIEW.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, button: e.button, shift: e.shiftKey });
    if (VIEW.pointers.size === 1) {
      VIEW.dragMode = (e.pointerType === 'mouse' && (e.button === 2 || e.shiftKey)) ? 'rotate' : 'pan';
      VIEW.lastX = e.clientX; VIEW.lastY = e.clientY;
    } else if (VIEW.pointers.size === 2) {
      VIEW.dragMode = 'pinch';
      VIEW.pinchPrev = twoPointerSnapshot();
    }
  });
  stage.addEventListener('pointermove', e => {
    if (!VIEW.pointers.has(e.pointerId)) return;
    const prev = VIEW.pointers.get(e.pointerId);
    VIEW.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, button: prev.button, shift: e.shiftKey });
    const v = VIEW.v;
    if (VIEW.pointers.size >= 2 && VIEW.dragMode === 'pinch') {
      const cur = twoPointerSnapshot();
      if (VIEW.pinchPrev) {
        // 双指捏合缩放
        if (VIEW.pinchPrev.dist > 5) v.dist = clamp(v.dist * (VIEW.pinchPrev.dist / Math.max(5, cur.dist)), DIST_MIN, DIST_MAX);
        // 双指旋转（绕中心扭动改变 yaw，同时横向移动也微调视角）
        let da = cur.ang - VIEW.pinchPrev.ang;
        while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
        v.yaw += da;
        // 双指整体平移：横移转旋转、纵移改俯仰，前后移动平移视野
        const mdx = cur.cx - VIEW.pinchPrev.cx, mdy = cur.cy - VIEW.pinchPrev.cy;
        const pScale = (v.dist * 1.2 / Math.max(400, window.innerHeight)) / Math.max(0.35, Math.sin(v.pitch));
        const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
        v.x += (-mdx * rx + mdy * fx) * pScale; v.z += (-mdx * rz + mdy * fz) * pScale;
        v.pitch = clamp(v.pitch + mdy * 0.0022, PITCH_MIN, PITCH_MAX);
        v.x = clamp(v.x, -60, 1860); v.z = clamp(v.z, -175, 175);
      }
      VIEW.pinchPrev = cur;
    } else if (VIEW.pointers.size === 1 && (VIEW.dragMode === 'pan' || VIEW.dragMode === 'rotate')) {
      const dx = e.clientX - VIEW.lastX, dy = e.clientY - VIEW.lastY;
      VIEW.lastX = e.clientX; VIEW.lastY = e.clientY;
      if (VIEW.dragMode === 'pan' && !e.shiftKey) {
        const fovRad = v.fov * Math.PI / 180;
        const sX = 2 * v.dist * Math.tan(fovRad / 2) / Math.max(300, window.innerHeight);
        const sZ = sX / Math.max(0.25, Math.sin(v.pitch));
        const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
        v.x += (-dx * sX * rx + dy * sZ * fx); v.z += (-dx * sX * rz + dy * sZ * fz);
        v.x = clamp(v.x, -60, 1860); v.z = clamp(v.z, -175, 175);
      } else {
        v.yaw -= dx * 0.0052;
        v.pitch = clamp(v.pitch + dy * 0.0042, PITCH_MIN, PITCH_MAX);
      }
    }
    applyCamera();
  });
  const endPtr = (e) => {
    VIEW.pointers.delete(e.pointerId);
    if (VIEW.pointers.size === 0) { VIEW.dragMode = null; VIEW.pinchPrev = null; }
    else if (VIEW.pointers.size === 1) {
      const rem = Array.from(VIEW.pointers.values())[0];
      VIEW.dragMode = 'pan'; VIEW.lastX = rem.x; VIEW.lastY = rem.y; VIEW.pinchPrev = null;
    }
  };
  stage.addEventListener('pointerup', endPtr);
  stage.addEventListener('pointercancel', endPtr);
  stage.addEventListener('wheel', e => {
    e.preventDefault(); firstInteract();
    const k = Math.exp(clamp(e.deltaY, -240, 240) * 0.00125);
    VIEW.v.dist = clamp(VIEW.v.dist * k, DIST_MIN, DIST_MAX);
    applyCamera();
  }, { passive: false });

  // 键盘方向键与加减号（持续按住平滑移动）
  window.addEventListener('keydown', e => {
    if (document.activeElement && document.activeElement.tagName === 'INPUT' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'ArrowUp' || e.code === 'ArrowDown')) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Equal', 'Minus', 'NumpadAdd', 'NumpadSubtract'].includes(e.code)) {
      e.preventDefault(); firstInteract(); VIEW.keys[e.code] = true;
    }
  });
  window.addEventListener('keyup', e => { VIEW.keys[e.code] = false; });
  window.addEventListener('blur', () => { VIEW.keys = {}; });

  // 底部全卷缩略图范围选择条（点击与拖动跳转，视野框宽随缩放变化）
  const thumb = document.getElementById('thumb');
  const navJump = (clientX, drag) => {
    const r = thumb.getBoundingClientRect();
    const f = clamp((clientX - r.left) / Math.max(1, r.width), 0, 1);
    const nx = -40 + f * 1880;
    if (!drag || VIEW.v.dist < 900) {
      VIEW.v.z = lerp(VIEW.v.z, corridorZForX(nx), drag ? 0.12 : 0.65);
      if (drag) VIEW.v.z = lerp(VIEW.v.z, corridorZForX(nx), 0.15);
    }
    VIEW.v.x = clamp(nx, -60, 1860);
    applyCamera();
  };
  thumb.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); firstInteract();
    VIEW.navDragging = true;
    try { thumb.setPointerCapture(e.pointerId); } catch (err) { }
    navJump(e.clientX, false);
  });
  thumb.addEventListener('pointermove', e => { if (VIEW.navDragging) navJump(e.clientX, true); });
  const endNav = () => { VIEW.navDragging = false; };
  thumb.addEventListener('pointerup', endNav);
  thumb.addEventListener('pointercancel', endNav);

  // 三段段名与分隔刻度：左城门街市、中间汴河虹桥、右郊野春色
  const segs = [
    { name: '城门街市', x0: 0, x1: 430, xc: 215 },
    { name: '汴河虹桥', x0: 430, x1: 1340, xc: 886 },
    { name: '郊野春色', x0: 1340, x1: 1800, xc: 1570 }
  ];
  const segContainer = document.getElementById('segLabels');
  const tickContainer = document.getElementById('navTicks');
  VIEW.segEls = segs.map(s => {
    const d = document.createElement('div');
    d.className = 'nav-seg'; d.textContent = s.name;
    d.style.left = ((s.xc + 40) / 1880 * 100) + '%';
    segContainer.appendChild(d); return { el: d, s };
  });
  for (const sx of [430, 1340]) {
    const t = document.createElement('div');
    t.className = 'nav-tick'; t.style.left = ((sx + 40) / 1880 * 100) + '%';
    tickContainer.appendChild(t);
  }

  // 右下角视角面板
  const panel = document.getElementById('viewPanel');
  const setPanelClosed = (closed) => {
    panel.classList.toggle('closed', closed);
    document.getElementById('panelArrow').textContent = closed ? '展开' : '收起';
  };
  setPanelClosed(window.innerWidth <= 760); // 窄屏默认收起
  document.getElementById('panelToggle').addEventListener('click', e => {
    e.stopPropagation(); firstInteract();
    setPanelClosed(!panel.classList.contains('closed'));
  });
  document.getElementById('rngZoom').addEventListener('input', e => {
    firstInteract();
    const t = +e.target.value / 1000; // 往右越近（对数刻度，近看调节细）
    VIEW.v.dist = Math.exp(lerp(Math.log(DIST_MAX), Math.log(DIST_MIN), t));
    applyCamera();
  });
  document.getElementById('rngPitch').addEventListener('input', e => {
    firstInteract(); VIEW.v.pitch = lerp(PITCH_MIN, PITCH_MAX, +e.target.value / 1000); applyCamera();
  });
  document.getElementById('rngYaw').addEventListener('input', e => {
    firstInteract(); VIEW.v.yaw = lerp(-Math.PI, Math.PI, +e.target.value / 1000); applyCamera();
  });
  document.getElementById('btnTags').addEventListener('click', e => {
    e.stopPropagation();
    VIEW.labelsOn = !VIEW.labelsOn;
    document.getElementById('btnTags').classList.toggle('active', VIEW.labelsOn);
    updateTagPositions();
  });
  document.getElementById('btnReset').addEventListener('click', e => {
    e.stopPropagation(); VIEW.rig.reset();
  });

  // 题签 DOM
  const labelRoot = document.getElementById('labels');
  VIEW.tagsEls = S.labels.map(l => {
    const d = document.createElement('div');
    d.className = 'tag' + (l.major ? ' major' : '');
    d.textContent = l.text;
    labelRoot.appendChild(d);
    return { el: d, l };
  });

  window.addEventListener('resize', onResize);
  applyCamera();
  syncSliders();
}

function twoPointerSnapshot() {
  const a = Array.from(VIEW.pointers.values());
  if (a.length < 2) return null;
  const dx = a[1].x - a[0].x, dy = a[1].y - a[0].y;
  return { cx: (a[0].x + a[1].x) / 2, cy: (a[0].y + a[1].y) / 2, dist: Math.hypot(dx, dy), ang: Math.atan2(dy, dx) };
}

function onResize() {
  if (!S.renderer || !S.camera) return;
  const w = window.innerWidth, h = window.innerHeight;
  S.camera.aspect = w / h; S.camera.updateProjectionMatrix();
  S.renderer.setSize(w, h);
  applyCamera();
}

function updateViewBox() {
  const v = VIEW.v, vb = document.getElementById('viewBox');
  if (!vb) return;
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const halfSpan = v.dist / Math.cos(v.pitch * 0.4) * Math.tan(v.fov * Math.PI / 360) * aspect;
  const spanW = clamp((halfSpan * 2) / 1880, 0.018, 1);
  const centerF = clamp((v.x + 40) / 1880, 0, 1);
  const leftF = clamp(centerF - spanW / 2, 0, 1 - spanW);
  vb.style.left = (leftF * 100).toFixed(2) + '%';
  vb.style.width = (spanW * 100).toFixed(2) + '%';
}

function syncSliders() {
  const v = VIEW.v;
  const z = document.getElementById('rngZoom'), p = document.getElementById('rngPitch'), y = document.getElementById('rngYaw');
  if (!z || !p || !y) return;
  const zt = Math.log(v.dist / DIST_MAX) / Math.log(DIST_MIN / DIST_MAX);
  z.value = Math.round(clamp(zt, 0, 1) * 1000);
  p.value = Math.round(clamp((v.pitch - PITCH_MIN) / (PITCH_MAX - PITCH_MIN), 0, 1) * 1000);
  let yawN = ((v.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI;
  y.value = Math.round((yawN + Math.PI) / TAU * 1000);
}

const SECTION_INFO = [
  { maxX: 58, key: 'zhao', title: '卷尾 · 赵太丞家街', desc: '内城十字街西段的药铺与门屋院落，行人挑担、轿子往来，街旁大伞下摆满杂货。' },
  { maxX: 166, key: 'cross', title: '城门街市 · 十字街', desc: '孙羊正店与久住王员外家隔街相望，彩楼欢门、正店牌匾与酒楼平座栏杆高耸。' },
  { maxX: 300, key: 'gate', title: '城门街市 · 城门楼', desc: '砖砌拱券城台托起木构重檐城楼，登城马道沿墙而上，驮包骆驼与车马穿门出入。' },
  { maxX: 430, key: 'out', title: '城外长街', desc: '出城大道连着河岸市街，席篷牛车、独轮车与驮货驴队在路旁店铺和柳树间穿行。' },
  { maxX: 818, key: 'inn', title: '汴河虹桥 · 十千脚店', desc: '脚店门前竹木彩楼直插空中，酒旗与彩绸迎风摆动，桥头大伞下茶客摊贩云集。' },
  { maxX: 968, key: 'bridge', title: '汴河虹桥', desc: '贯木拱梁交织的虹桥斜跨汴河，桥上行人靠右侧让看热闹，桥下漕船放倒人字桅穿洞。' },
  { maxX: 1340, key: 'dock', title: '汴河漕运码头', desc: '河面豁然开阔，北岸仓栈邸店与木栈桥连绵，摇橹的橹声节奏推着船走，纤夫拉绳前行。' },
  { maxX: 99999, key: 'country', title: '郊野春色', desc: '老柳粗干歪斜、细枝抽芽，茅屋草垛掩映在田垄篱笆之间，驮货驴队沿溪桥小路缓行。' }
];
function updateSectionInfo() {
  const x = VIEW.v.x;
  const info = SECTION_INFO.find(s => x < s.maxX);
  if (info.key !== VIEW.lastSecKey) {
    VIEW.lastSecKey = info.key;
    document.getElementById('secTitle').textContent = info.title;
    document.getElementById('secDesc').textContent = info.desc;
  }
  const mainKey = x < 430 ? 0 : (x < 1340 ? 1 : 2);
  if (VIEW.segEls) VIEW.segEls.forEach((o, i) => o.el.classList.toggle('on', i === mainKey));
}

function updateTagPositions() {
  if (!S.camera || !VIEW.tagsEls.length) return;
  const w = window.innerWidth, h = window.innerHeight;
  const cam = S.camera;
  for (const { el, l } of VIEW.tagsEls) {
    if (!VIEW.labelsOn) { el.style.display = 'none'; continue; }
    _v3.set(l.x, l.y, l.z);
    const dCam = cam.position.distanceTo(_v3);
    _v3.project(cam);
    const maxD = l.major ? 300 : (VIEW.v.dist < 58 ? 95 : 0);
    const sx = (_v3.x * 0.5 + 0.5) * w, sy = (-_v3.y * 0.5 + 0.5) * h;
    const ok = _v3.z > -1 && _v3.z < 1 && sx > 20 && sx < w - 20 && sy > 40 && sy < h - 95 && dCam < maxD && dCam > 9;
    if (!ok) { el.style.display = 'none'; continue; }
    el.style.display = '';
    el.style.left = sx.toFixed(1) + 'px';
    el.style.top = sy.toFixed(1) + 'px';
    el.style.opacity = dCam > maxD * 0.78 ? String(1 - (dCam - maxD * 0.78) / (maxD * 0.22) * 0.7) : '1';
  }
}

// 键盘持续按键处理（由主循环按真实 dt 调用）
function tickViewInput(dt) {
  const k = VIEW.keys, v = VIEW.v;
  if (!k.ArrowLeft && !k.ArrowRight && !k.ArrowUp && !k.ArrowDown && !k.Equal && !k.Minus && !k.NumpadAdd && !k.NumpadSubtract) return;
  const sp = clamp(v.dist * 0.75, 6, 700) * dt;
  const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
  if (k.ArrowLeft) { v.x -= rx * sp; v.z -= rz * sp; }
  if (k.ArrowRight) { v.x += rx * sp; v.z += rz * sp; }
  if (k.ArrowUp) { v.x += fx * sp; v.z += fz * sp; }
  if (k.ArrowDown) { v.x -= fx * sp; v.z -= fz * sp; }
  if (k.Equal || k.NumpadAdd) v.dist = clamp(v.dist * Math.exp(-1.8 * dt), DIST_MIN, DIST_MAX);
  if (k.Minus || k.NumpadSubtract) v.dist = clamp(v.dist * Math.exp(1.8 * dt), DIST_MIN, DIST_MAX);
  v.x = clamp(v.x, -60, 1860); v.z = clamp(v.z, -175, 175);
  applyCamera();
}
