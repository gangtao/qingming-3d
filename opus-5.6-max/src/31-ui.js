/* ============================================================
 * 31-ui  题名、地段说明、题签、导航条、视角面板
 * ============================================================ */
const $ = id => document.getElementById(id);
/* 从卷首（右，X 大）到卷尾（左，X 小）；go 是点段名后去的看点，tall 是竖屏用的（画面窄，挪到人和房子多的一边） */
const SECTIONS = [
  { name: '郊野春色', x1: 300, x0: 134, go: [239, 4, 0.62], tall: [254, 1] },
  { name: '汴河虹桥', x1: 134, x0: -40, go: [3, 1.5, 0.7], tall: [3, 1.5] },
  { name: '城门街市', x1: -40, x0: -300, go: [-182, 10, 0.68], tall: [-189.5, 7] }
];
const PLACES = [
  [238, '卷首', '薄雾里枯树疏疏落落，一队毛驴驮着炭，过小木桥慢慢往城里去。'],
  [186, '郊野村路', '茅屋、柳林、打麦场。踏青扫墓的人挑着担、骑着驴，陆续往回走。'],
  [134, '村口', '轿顶插满柳枝的一行人扫墓归来；空地上一匹马受了惊，几个人正在后面追。'],
  [64, '汴河码头', '粮船靠岸，脚夫扛着粮包过跳板；岸上的食店酒家一间挨着一间。'],
  [24, '汴河', '重船逆水而行，纤夫在岸上拽着长长的纤绳，船上的人撑篙摇橹。'],
  [-20, '虹桥', '一座木拱桥跨过汴河，河心没有桥柱。大船放倒桅杆过桥，桥上桥下都是看热闹的人。'],
  [-62, '桥南脚店', '十千脚店门前扎着高高的彩楼欢门，伙计端着食盘往外送菜。'],
  [-100, '城外街市', '茶肆、修车铺、算命棚沿街排开，牛车、骡车、串车来来往往。'],
  [-143, '寺前', '寺门、官署和饭铺都在这一带，树下停着歇脚的牲口。'],
  [-168, '护城河', '平桥架在护城河上，行人倚着栏杆看水。'],
  [-200, '城门', '高大的城楼底下，一队骆驼驮着货正走出城门。'],
  [-230, '孙羊正店', '城里最气派的酒楼，彩楼欢门高过屋檐，门前车马不断。'],
  [-252, '十字街', '四面的人在这里汇合，轿子、骡车、说书的、卖饮子的挤在一处。'],
  [-999, '赵太丞家', '药铺门前立着高大的招牌，旁边是深宅大院，画卷到这里收尾。']
];
const NAVX = 273; // 导航图左右两端对应的 X
const UI = {
  tags: false,
  sec: null,
  place: null,
  list: [],
  init() {
    $('navimg').src = NAV_IMG;
    const S = $('secs'),
      st = $('strip');
    this.btn = SECTIONS.map(s => {
      const a = Math.min(NAVX, s.x1),
        b = Math.max(-NAVX, s.x0),
        B = document.createElement('button');
      B.textContent = s.name;
      B.style.left = this.u((a + b) / 2) * 100 + '%';
      B.onclick = () => {
        const t = Cam.tgt;
        [t.x, t.z] = Cam.tall ? s.tall : s.go;
        if (t.q > 0.9 || t.q < 0.3) t.q = s.go[2];
        Cam.clamp(t);
        this.used();
      };
      S.appendChild(B);
      return B;
    });
    for (const s of SECTIONS.slice(0, -1)) {
      const e = document.createElement('em');
      e.style.left = this.u(s.x0) * 100 + '%';
      st.insertBefore(e, $('dl'));
    }
    // 导航条：点一下跳过去，按住拖着走
    let grab = null;
    const at = e => (e.clientX - st.getBoundingClientRect().left) / st.clientWidth,
      go = u => {
        Cam.tgt.x = (u - 0.5) * 2 * NAVX;
        Cam.clamp(Cam.tgt);
      };
    st.addEventListener('pointerdown', e => {
      st.setPointerCapture(e.pointerId);
      const u = at(e),
        c = this.u(Cam.tgt.x),
        w = Math.max(0.012, Cam.width() / NAVX / 4);
      grab = Math.abs(u - c) < w ? u - c : 0;
      go(u - grab);
      this.used();
      e.preventDefault();
    });
    st.addEventListener('pointermove', e => {
      if (grab !== null) go(at(e) - grab);
    });
    for (const k of ['pointerup', 'pointercancel'])
      st.addEventListener(k, () => {
        grab = null;
      });
    // 面板
    const P = $('panel'),
      tg = $('ptog'),
      shut = v => {
        P.classList.toggle('shut', v);
        tg.setAttribute('aria-expanded', String(!v));
      };
    shut(innerWidth < 720 || innerHeight < 480);
    tg.onclick = () => {
      shut(!P.classList.contains('shut'));
      this.used();
    };
    $('rz').oninput = e => {
      Cam.tgt.q = 1 - e.target.value / 1000;
      Cam.clamp(Cam.tgt);
      this.used();
    };
    $('rp').oninput = e => {
      Cam.tgt.p = e.target.value - Cam.baseP(Cam.tgt.q);
      Cam.clamp(Cam.tgt);
      this.used();
    };
    $('rr').oninput = e => {
      Cam.tgt.r = +e.target.value;
      this.used();
    };
    $('btag').onclick = () => {
      this.tags = !this.tags;
      $('btag').setAttribute('aria-pressed', String(this.tags));
      if (!this.tags) for (const L of this.list) L.el.classList.remove('on');
      this.used();
    };
    $('brst').onclick = () => {
      Object.assign(Cam.tgt, Cam.home);
      Cam.cur.r = ((((Cam.cur.r + 180) % 360) + 360) % 360) - 180;
      this.used();
    };
    $('hint').textContent = matchMedia('(pointer:coarse)').matches
      ? '单指拖动平移，双指缩放、旋转、俯仰'
      : '左键拖动平移，右键或按住 Shift 拖动转视角，滚轮缩放；方向键和加减号也能用';
    const T = $('tags');
    for (const L of Labels) {
      const e = document.createElement('span');
      e.textContent = L.text;
      if (L.pri > 2) e.className = 'big';
      T.appendChild(e);
      this.list.push({ L, el: e, on: false, w: 0, h: 0 });
    }
    this.list.sort((a, b) => b.L.pri - a.L.pri);
  },
  u: x => 0.5 + x / NAVX / 2,
  used() {
    $('hint').classList.add('off');
  },
  update() {
    const x = Cam.cur.x,
      S = SECTIONS.find(s => x >= s.x0) || SECTIONS[2],
      P = PLACES.find(p => x >= p[0]);
    if (P !== this.place) {
      const first = !this.place,
        W = $('where');
      this.place = P;
      const set = () => {
        $('wsec').textContent = S.name;
        const t = $('wtxt');
        t.textContent = '';
        const b = document.createElement('b');
        b.textContent = P[1];
        t.append(b, P[2]);
        W.classList.remove('out');
      };
      if (first) set();
      else {
        W.classList.add('out');
        clearTimeout(this._t);
        this._t = setTimeout(set, 260);
      }
    }
    if (S !== this.sec) {
      this.sec = S;
      SECTIONS.forEach((s, i) => this.btn[i].classList.toggle('on', s === S));
    }
    const sw = $('strip').clientWidth,
      r = Math.abs(Math.cos((Cam.cur.r * PI) / 180)),
      w = Math.max(12, ((Cam.width() * lerp(0.75, 1, r)) / (2 * NAVX)) * sw),
      c = this.u(x) * sw,
      a = clamp(c - w / 2, 0, sw - 8),
      b = clamp(c + w / 2, 8, sw),
      f = $('frame').style;
    f.left = a + 'px';
    f.width = b - a + 'px';
    $('dl').style.width = a + 'px';
    $('dr').style.width = sw - b + 'px';
    if (!$('panel').classList.contains('shut')) {
      const t = Cam.tgt,
        z = $('rz'),
        p = $('rp'),
        q = $('rr');
      if (document.activeElement !== z || !z.matches(':active')) z.value = Math.round((1 - t.q) * 1000);
      const pp = Math.round(Cam.pitchOf(t)),
        rr = Math.round(t.r);
      if (!p.matches(':active')) p.value = pp;
      if (!q.matches(':active')) q.value = rr;
      const H = Cam.hOf(t.q);
      $('oz').textContent = H < 10 ? H.toFixed(1) + '米' : Math.round(H) + '米';
      $('op').textContent = pp + '度';
      $('or').textContent = rr + '度';
    }
    if (this.tags) this.place_();
  },
  /* 题签：按重要程度依次摆，压住别人的就不显示；离得太远的小铺子不显示 */
  place_() {
    const o = [0, 0, 0],
      base = [0, 0, 0],
      B = [],
      H = Cam.H,
      mn = H > 62 ? 2 : 1;
    for (const e of this.list) {
      const L = e.L;
      let on = L.pri >= mn && Math.abs(L.x - Cam.tx) < Cam.width() * 0.75 + 8 && Cam.project(L.x, L.y, L.z, o);
      if (on) {
        if (!e.w) {
          e.w = e.el.offsetWidth;
          e.h = e.el.offsetHeight + 14;
        }
        const x = o[0] - e.w / 2;
        let y = o[1] - e.h;
        if (y < 6 && Cam.project(L.x, 0.5, L.z, base) && base[1] > 120 && base[1] < Cam.h - 60) y = 6;
        /* 屋顶高出画面、门脸还看得见的，签子贴着上沿 */ on =
          x > 4 && x + e.w < Cam.w - 4 && y > 4 && o[1] < Cam.h - 90 && o[2] < Cam.D * 1.9 + 14;
        if (on && this.box(x, y, e.w, e.h)) on = false;
        if (on)
          for (const b of B)
            if (x < b[2] + 5 && x + e.w > b[0] - 5 && y < b[3] + 4 && y + e.h > b[1] - 4) {
              on = false;
              break;
            }
        if (on) {
          B.push([x, y, x + e.w, y + e.h]);
          e.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
        }
      }
      if (!!on !== e.on) {
        e.on = !!on;
        e.el.classList.toggle('on', e.on);
      }
    }
  },
  /* 避开左上说明和右上题名 */
  box(x, y, w, h) {
    if (!this.bx || Cam.w !== this.bw) {
      this.bw = Cam.w;
      this.bx = ['where', 'title', 'panel'].map(i => $(i));
    }
    for (const e of this.bx) {
      const r = e.getBoundingClientRect();
      if (x < r.right + 6 && x + w > r.left - 6 && y < r.bottom + 6 && y + h > r.top - 6) return true;
    }
    return false;
  }
};
