/* 18-ui.js — 界面：左上段落标题与说明、右上竖排标题、底部全卷缩略图导航条、右下“视角”面板、题签、操作提示。
 * 画面完全由观看者手动浏览，这里不做任何自动播放。 */
(function () {
'use strict';
var QM = window.QM, D2R = Math.PI / 180, clamp = QM.clamp;
var U0 = 128, U1 = 5874, VH = 281;
/* 各段各处的说明：按原画横坐标 u 划分（卷首在右，u 大） */
var CAPS = [
  [5300, 5874, '郊野春色', '卷首。薄雾疏林，一队驮炭的毛驴沿小路往城里走，溪上横着一座木板小桥。'],
  [4880, 5300, '郊野春色', '老柳成行的村口，茅舍、打麦场和菜畦散在路旁，农人正在田里忙活。'],
  [4420, 4880, '郊野春色', '踏青扫墓归来的轿子插满柳枝；前头一匹惊马狂奔，路边的人慌忙躲闪。'],
  [3900, 4420, '汴河虹桥', '汴河码头。漕船靠岸，脚夫扛着粮包踩跳板上下，岸上饭铺酒肆一字排开。'],
  [3300, 3900, '汴河虹桥', '逆水而上的大船靠岸上一队纤夫拉拽，船工摇橹撑篙，河面上舟楫往来。'],
  [2760, 3300, '汴河虹桥', '虹桥。一艘大船放倒了桅杆正要穿过桥洞，船上岸上一片呼喊，桥上挤满看热闹的人。'],
  [2380, 2760, '汴河虹桥', '桥南的十千脚店门前扎着彩楼欢门；河湾里泊着歇脚的客船货船。'],
  [1700, 2380, '城门街市', '城外街市。车坊的木匠在修车轮，算命摊前围着人，官署门口的兵卒懒洋洋地歇晌。'],
  [1150, 1700, '城门街市', '护城河上的平桥人来车往，凭栏的人看着河水；一支驼队正穿过城门出城。'],
  [700, 1150, '城门街市', '进城便是税务所。再往前是孙羊正店，彩楼欢门高出屋檐，楼上楼下坐满酒客。'],
  [128, 700, '城门街市', '十字街口最热闹：说书的、卖香的、算账的、看病的赵太丞家，井边有人打水。画卷至此而止。']
];
var SEC = [['城门街市', 128, 2380], ['汴河虹桥', 2380, 4420], ['郊野春色', 4420, 5874]];
var el = {}, labelsOn = true, capIdx = -1, hinted = false, navDrag = false, sliding = null, lab = [], frameNo = 0, narrow = false;
function mk(tag, cls, html, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; (parent || el.ui).appendChild(e); return e; }
function fu(u) { return (u - U0) / (U1 - U0); }

QM.initUI = function () {
  el.ui = document.getElementById('ui'); var C = QM.cam, touch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  narrow = window.innerWidth < 760;
  /* 右上：竖排标题 */
  el.title = mk('div', 'qtitle', '<span class="qt-main">清明上河图</span><span class="qt-sub">北宋 张择端 · 三维长卷</span>');
  /* 左上：段落标题与说明 */
  el.cap = mk('div', 'qcap', '<div class="qcap-h"></div><div class="qcap-p"></div>'); el.capH = el.cap.firstChild; el.capP = el.cap.lastChild;
  /* 题签层 */
  el.labs = mk('div', 'qlabs');
  var L = QM.labels || [], i;
  for (i = 0; i < L.length; i++) { var d = mk('div', 'qlab' + (L[i].big ? ' big' : ''), '<i></i><b>' + L[i].text + '</b>', el.labs); lab.push({ e: d, o: L[i], on: false, w: 0, h: 0 }); }
  /* 操作提示 */
  el.hint = mk('div', 'qhint', touch ? '单指拖动平移 · 双指捏合缩放、旋转 · 双指上下推改俯仰' : '左键拖动平移 · 右键或 Shift 加拖动转视角 · 滚轮缩放 · 方向键与加减号亦可');
  /* 右下：视角面板 */
  el.panel = mk('div', 'qpanel' + (narrow ? ' shut' : ''),
    '<button class="qp-head" type="button" aria-expanded="' + (!narrow) + '">视角<i></i></button>' +
    '<div class="qp-body">' +
    '<label><span>缩放</span><input type="range" min="0" max="1000" step="1" data-k="zoom" aria-label="缩放"></label>' +
    '<label><span>俯仰</span><input type="range" min="4" max="88" step="0.5" data-k="pitch" aria-label="俯仰"></label>' +
    '<label><span>旋转</span><input type="range" min="-180" max="180" step="1" data-k="yaw" aria-label="旋转"></label>' +
    '<div class="qp-btns"><button type="button" data-a="labels" class="on">题签</button><button type="button" data-a="reset">复位</button></div>' +
    '</div>');
  el.head = el.panel.querySelector('.qp-head'); el.rng = {}; var ins = el.panel.querySelectorAll('input');
  for (i = 0; i < ins.length; i++) (function (inp) {
    var k = inp.getAttribute('data-k'); el.rng[k] = inp;
    inp.addEventListener('input', function () { sliding = k; var v = +inp.value; if (k === 'zoom') C.set({ dist: C.maxD * Math.pow(C.minD / C.maxD, v / 1000) }); else if (k === 'pitch') C.set({ pitch: v }); else C.set({ yaw: v }); interact(); });
    inp.addEventListener('change', function () { sliding = null; }); inp.addEventListener('pointerup', function () { sliding = null; }); inp.addEventListener('touchend', function () { sliding = null; });
  })(ins[i]);
  el.head.addEventListener('click', function () { var s = el.panel.classList.toggle('shut'); el.head.setAttribute('aria-expanded', String(!s)); });
  el.btnLab = el.panel.querySelector('[data-a=labels]');
  el.btnLab.addEventListener('click', function () { labelsOn = !labelsOn; el.btnLab.classList.toggle('on', labelsOn); el.labs.classList.toggle('off', !labelsOn); });
  el.panel.querySelector('[data-a=reset]').addEventListener('click', function () { var h = QM.home; if (h) { C.gx = h.x; C.gz = h.z; C.set({ dist: h.dist, yaw: 0, po: 0 }); } });
  /* 底部：全卷缩略图导航条 */
  el.nav = mk('div', 'qnav', '<div class="qnav-tabs"></div><div class="qnav-img"><div class="qnav-box"></div></div>');
  el.tabs = el.nav.firstChild; el.img = el.nav.lastChild; el.box = el.img.firstChild;
  for (i = 0; i < SEC.length; i++) { var t = mk('span', '', SEC[i][0], el.tabs); t.style.left = fu(SEC[i][1]) * 100 + '%'; t.style.width = (fu(SEC[i][2]) - fu(SEC[i][1])) * 100 + '%'; (function (s) { t.addEventListener('click', function () { C.set({ u: (s[1] + s[2]) / 2 }); interact(); }); })(SEC[i]); }
  el.img.style.backgroundImage = 'url(' + (window.QM_NAV_SRC || 'assets/nav.jpg') + ')';
  function jump(e) { var r = el.img.getBoundingClientRect(), fx = clamp((e.clientX - r.left) / r.width, 0, 1), fy = clamp((e.clientY - r.top) / r.height, 0, 1); C.set({ u: U0 + fx * (U1 - U0), v: clamp(fy * VH, 40, 246) }); interact(); }
  el.img.addEventListener('pointerdown', function (e) { navDrag = true; try { el.img.setPointerCapture(e.pointerId); } catch (x) {} jump(e); e.preventDefault(); });
  el.img.addEventListener('pointermove', function (e) { if (navDrag) { jump(e); e.preventDefault(); } });
  el.img.addEventListener('pointerup', function () { navDrag = false; }); el.img.addEventListener('pointercancel', function () { navDrag = false; });
  el.img.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });
  C.onInteract = interact; el.panel.addEventListener('pointerdown', interact); el.nav.addEventListener('pointerdown', interact);
  QM.onResize = function (w) { var nw = w < 760; if (nw !== narrow) { narrow = nw; el.panel.classList.toggle('shut', narrow); el.head.setAttribute('aria-expanded', String(!narrow)); } measured = false; fixed = null; };
  if (QM.Q && QM.Q.ui === '0') el.ui.style.display = 'none';
};
function interact() { if (!hinted) { hinted = true; setTimeout(function () { el.hint.classList.add('gone'); }, 900); } }

var measured = false, V3 = null, rects = [], fixed = null;
QM.updateUI = function () {
  if (!el.ui) return; var C = QM.cam, cam = QM.camera, i; frameNo++;
  /* 段落说明 */
  var u = QM.xu(C.tx), ci = 0; for (i = 0; i < CAPS.length; i++) if (u >= CAPS[i][0] && u < CAPS[i][1]) { ci = i; break; } if (u >= U1) ci = 0; if (u < U0) ci = CAPS.length - 1;
  if (ci !== capIdx) { capIdx = ci; var c = CAPS[ci]; el.cap.classList.add('swap'); setTimeout(function () { el.capH.textContent = c[2]; el.capP.textContent = c[3]; el.cap.classList.remove('swap'); }, capIdx < 0 ? 0 : 180); if (!el.capH.textContent) { el.capH.textContent = c[2]; el.capP.textContent = c[3]; } }
  /* 导航条上的视野框 */
  var f = C.footprint(), a = clamp(fu(f.u0), 0, 1), b = clamp(fu(f.u1), 0, 1), t = clamp(f.v0 / VH, 0, 1), d = clamp(f.v1 / VH, 0, 1);
  if (b - a < 0.004) { var m = (a + b) / 2; a = m - 0.002; b = m + 0.002; }
  el.box.style.left = (a * 100).toFixed(3) + '%'; el.box.style.width = ((b - a) * 100).toFixed(3) + '%'; el.box.style.top = (t * 100).toFixed(2) + '%'; el.box.style.height = (Math.max(0.12, d - t) * 100).toFixed(2) + '%';
  for (i = 0; i < SEC.length; i++) el.tabs.children[i].classList.toggle('cur', u >= SEC[i][1] && u < SEC[i][2]);
  /* 滑杆跟随镜头 */
  if (sliding !== 'zoom') el.rng.zoom.value = Math.round(1000 * Math.log(C.gd / C.maxD) / Math.log(C.minD / C.maxD));
  if (sliding !== 'pitch') el.rng.pitch.value = (C.pitchOf(C.gd, C.gpo) / D2R).toFixed(1);
  if (sliding !== 'yaw') el.rng.yaw.value = Math.round(QM.wrapPi(C.gyaw) / D2R);
  /* 题签：投影到屏幕，远了隐去，互相遮挡时只留要紧的 */
  if (!labelsOn || !lab.length) return;
  if (!V3) V3 = new THREE.Vector3();
  if (!measured) { for (i = 0; i < lab.length; i++) { lab[i].w = lab[i].e.offsetWidth || 60; lab[i].h = lab[i].e.offsetHeight || 22; } measured = true; }
  var W = C.vw, H = C.vh, far = Math.max(60, C.dist * 2.6), navH = el.nav.offsetHeight || 80; rects.length = 0;
  if (!fixed || frameNo % 45 === 0) { fixed = []; var bs = [el.cap, el.title, el.panel], bi; for (bi = 0; bi < bs.length; bi++) { var br = bs[bi].getBoundingClientRect(); fixed.push([br.left - 8, br.top - 8, br.right + 8, br.bottom + 8]); } }
  for (i = 0; i < fixed.length; i++) rects.push(fixed[i]);
  for (i = 0; i < lab.length; i++) {
    var L = lab[i], o = L.o, show = false, sx = 0, sy = 0;
    V3.set(o.x, o.y, o.z); var dx = o.x - cam.position.x, dy = o.y - cam.position.y, dz = o.z - cam.position.z, dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist < (o.big ? 520 : Math.min(150, far)) && Math.abs(o.z) < 26) {
      V3.project(cam);
      if (V3.z < 1 && V3.z > -1) { sx = (V3.x * 0.5 + 0.5) * W; sy = (-V3.y * 0.5 + 0.5) * H; show = sx - L.w / 2 > 4 && sx + L.w / 2 < W - 4 && sy > 40 && sy < H - navH - 24; }
    }
    if (show) { var x0 = sx - L.w / 2, y0 = sy - L.h - 8, k; for (k = 0; k < rects.length; k++) { var r = rects[k]; if (x0 < r[2] && x0 + L.w > r[0] && y0 < r[3] && y0 + L.h > r[1]) { show = false; break; } } if (show) rects.push([x0 - 4, y0 - 3, x0 + L.w + 4, y0 + L.h + 3]); }
    if (show) { L.e.style.transform = 'translate3d(' + Math.round(sx - L.w / 2) + 'px,' + Math.round(sy - L.h - 8) + 'px,0)'; if (!L.on) { L.e.classList.add('on'); L.on = true; } }
    else if (L.on) { L.e.classList.remove('on'); L.on = false; }
  }
};
})();
