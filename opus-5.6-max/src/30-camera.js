/* ============================================================
 * 30-camera  镜头
 *   一个“缩放”量管三件事：画面里一人多高到近百米高、焦距（近处有透视、远处近乎平行，像原画）、
 *   默认俯角（贴街平视 → 看长卷俯视）；用户的俯仰、旋转叠加在上面。
 * ============================================================ */
const Cam = {
  cam: null,
  w: 1,
  h: 1,
  H0: 2.5,
  H1: 96,
  /* tgt 是想去的地方，cur 是眼下的；x,z 看点，q 缩放 0 近 1 远，p 俯仰偏移，r 旋转（度） */
  tgt: { x: 3, z: 1.5, q: 0.7, p: 0, r: 0 },
  cur: null,
  home: { x: 3, z: 1.5, q: 0.7, p: 0, r: 0 },
  free: null,
  H: 30,
  D: 60,
  pitch: 30,
  fov: 30,
  ty: 1,
  hOf(q) {
    return this.H0 * Math.pow(this.H1 / this.H0, q);
  },
  qOf(h) {
    return clamp(Math.log(h / this.H0) / Math.log(this.H1 / this.H0), 0, 1);
  },
  baseP(q) {
    return q < 0.5 ? lerp(8, 25, sstep(0, 0.5, q)) : lerp(25, 37, sstep(0.5, 1, q));
  },
  fovOf(q) {
    return lerp(38, 22, sstep(0, 0.75, q));
  },
  pitchOf(c) {
    return clamp(this.baseP(c.q) + c.p, 3, 86);
  },
  init(w, h) {
    this.cam = new THREE.PerspectiveCamera(30, 1, 1, 900);
    this.cur = Object.assign({}, this.tgt);
    this.resize(w, h);
  },
  resize(w, h) {
    this.w = w;
    this.h = h;
    this.cam.aspect = w / h;
    if (w / h < 0.8 && !this.tall) {
      this.tall = 1;
      this.home.q = this.tgt.q = this.cur.q = 0.78;
    }
  },
  clamp(c) {
    c.q = clamp(c.q, 0, 1);
    const W = (this.hOf(c.q) * this.w) / this.h,
      m = 296 - Math.min(150, W * 0.42);
    c.x = clamp(c.x, -m, m);
    const s = lerp(1, 0.25, sstep(0.55, 1, c.q));
    c.z = clamp(c.z, -54 * s - 4, 46 * s + 2);
    c.p = clamp(c.p, 3 - this.baseP(c.q), 86 - this.baseP(c.q));
    while (c.r > 180) {
      c.r -= 360;
      if (c === this.tgt) this.cur.r -= 360;
    }
    while (c.r < -180) {
      c.r += 360;
      if (c === this.tgt) this.cur.r += 360;
    }
    return c;
  },
  /* 屏幕位移（像素）→ 看点在地面上的位移 */
  pan(dx, dy) {
    const t = this.tgt,
      H = this.hOf(t.q),
      k = H / this.h,
      p = (this.pitchOf(t) * PI) / 180,
      r = (t.r * PI) / 180,
      a = -dx * k,
      b = (-dy * k) / Math.max(0.34, Math.sin(p));
    t.x += a * Math.cos(r) + b * Math.sin(r);
    t.z += -a * Math.sin(r) + b * Math.cos(r);
    this.clamp(t);
  },
  /* 以屏上一点为中心缩放：那一点底下的东西不动 */
  zoom(f, sx = this.w / 2, sy = this.h / 2) {
    const t = this.tgt,
      h0 = this.hOf(t.q);
    t.q = clamp(this.qOf(h0 * f), 0, 1);
    const h1 = this.hOf(t.q),
      k = (h0 - h1) / this.h,
      p = (this.pitchOf(t) * PI) / 180,
      r = (t.r * PI) / 180,
      a = (sx - this.w / 2) * k,
      b = ((sy - this.h / 2) * k) / Math.max(0.34, Math.sin(p));
    t.x += a * Math.cos(r) + b * Math.sin(r);
    t.z += -a * Math.sin(r) + b * Math.cos(r);
    this.clamp(t);
  },
  orbit(dr, dp) {
    const t = this.tgt;
    t.r += dr;
    t.p += dp;
    this.clamp(t);
  },
  jump() {
    Object.assign(this.cur, this.tgt);
  },
  update(dt) {
    const c = this.cur,
      t = this.tgt,
      k = 1 - Math.exp(-dt * 8.5);
    this.moving = 0;
    for (const n in t) {
      const d = t[n] - c[n];
      c[n] += d * k;
      this.moving += Math.abs(d);
    }
    const cam = this.cam;
    if (this.free) {
      const f = this.free;
      this.set(f.x, f.z, f.D, f.pitch, f.yaw, f.fov, f.ty);
      this.H = 2 * f.D * Math.tan((f.fov * PI) / 360);
      return;
    }
    const H = (this.H = this.hOf(c.q)),
      fov = this.fovOf(c.q),
      D = H / 2 / Math.tan((fov * PI) / 360);
    this.pitch = this.pitchOf(c);
    this.fov = fov;
    const g = walkY(clamp(c.x, -300, 300), clamp(c.z, -64, 50));
    const y0 = lerp(1.0, 0.6, sstep(0, 0.5, c.q)) + Math.max(-1, g);
    const y = y0 + this.over(c.x, c.z, y0, D, this.pitch, c.r);
    if (this.ty < -50) this.ty = y;
    else this.ty += (y - this.ty) * Math.min(1, dt * 5 + (dt > 0.5 ? 1 : 0));
    this.set(c.x, c.z, D, this.pitch, c.r, fov, this.ty);
  },
  /* 视线若被土坡、城墙挡住，看点要抬高多少才越得过去 */
  over(x, z, y, D, pitch, yaw) {
    const p = (pitch * PI) / 180,
      r = (yaw * PI) / 180,
      L = Math.cos(p) * D,
      k = Math.tan(p);
    let up = 0;
    for (let i = 1; i <= 16; i++) {
      const d = (L * i) / 16,
        ex = x + Math.sin(r) * d,
        ez = z + Math.cos(r) * d;
      if (Math.abs(ex) > 300 || ez < -66 || ez > 54) break;
      up = Math.max(up, groundY(ex, ez) + 0.5 - y - d * k);
    }
    return Math.min(up, 8);
  },
  set(x, z, D, pitch, yaw, fov, ty) {
    const cam = this.cam,
      p = (pitch * PI) / 180,
      r = (yaw * PI) / 180;
    this.D = D;
    cam.fov = fov;
    let ey = ty + Math.sin(p) * D;
    const ex = x + Math.sin(r) * Math.cos(p) * D,
      ez = z + Math.cos(r) * Math.cos(p) * D;
    if (!this.free && Math.abs(ex) < 300 && ez > -66 && ez < 54) ey = Math.max(ey, groundY(ex, ez) + 0.9);
    cam.position.set(ex, ey, ez);
    cam.up.set(0, 1, 0);
    if (p > 1.55) cam.up.set(-Math.sin(r), 0, -Math.cos(r));
    cam.lookAt(x, ty, z);
    cam.near = Math.max(0.22, D * 0.07);
    cam.far = D + 620;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    this.tx = x;
    this.tz = z;
    this.tyy = ty;
  },
  /* 世界点 → 屏上像素；背面返回 null */
  project(x, y, z, o) {
    _pv.set(x, y, z).applyMatrix4(this.cam.matrixWorldInverse);
    if (_pv.z > -this.cam.near) return null;
    const d = -_pv.z;
    _pv.applyMatrix4(this.cam.projectionMatrix);
    o[0] = ((_pv.x + 1) / 2) * this.w;
    o[1] = ((1 - _pv.y) / 2) * this.h;
    o[2] = d;
    return o;
  },
  width() {
    return (this.H * this.w) / this.h;
  }
};
const _pv = new THREE.Vector3();

/* ---------- 挡在镜头和看点之间的房子、树：贴近看时让它们变淡 ---------- */
const Fader = {
  tex: null,
  a: null,
  init() {
    this.a = new Uint8Array(256 * 8 * 4).fill(255);
    this.tex = new THREE.DataTexture(this.a, 256, 8, THREE.RGBAFormat);
    this.tex.needsUpdate = true;
    U.uFade.value = this.tex;
  },
  keep: new Set(['虹桥', '平桥', '小桥', '灯箱', '招牌', '酒旗', '立木', '草垛', '酒坛', '串车']), // 本来就细、或是实心的，不揭
  hit(x, y, z, r, h) {
    // 该物体是否挡住看点附近
    const e = Cam.cam.position,
      ax = e.x - Cam.tx,
      az = e.z - Cam.tz,
      L = Math.sqrt(ax * ax + az * az) || 1,
      ux = ax / L,
      uz = az / L,
      dx = x - Cam.tx,
      dz = z - Cam.tz,
      f = dx * ux + dz * uz,
      lat = Math.abs(-dx * uz + dz * ux);
    if (f < Math.max(0.4, r * 0.35) || f > L + r) return false;
    const t = Math.min(1, Math.max(0, f - r * 0.5) / L),
      sight = lerp(Cam.tyy - 0.2, e.y, t);
    if (y + h < sight - 0.3) return false;
    return lat < r * 0.82 + Math.min(Cam.H * 0.3, 4) * (1 - t * 0.8);
  },
  /* 城台厚十二米多，看点常落在门洞里头，当圆来试就漏了。贴近看时沿视线（左右各再让一点）逐段取样：
   * 扎进台身、城楼就算挡着；顺着门洞直直望出去的不算 */
  gate() {
    const e = Cam.cam.position,
      ax = e.x - Cam.tx,
      az = e.z - Cam.tz,
      L = Math.sqrt(ax * ax + az * az) || 1,
      m = Math.min(Cam.H * 0.3, 4) * 0.7;
    for (const s of [0, 1, -1])
      for (let i = s ? 5 : 1; i <= 30; i++) {
        const t = i / 30,
          k = (s * m * (1 - 0.8 * t)) / L,
          [a, b] = GT.local(Cam.tx + ax * t - az * k, Cam.tz + az * t + ax * k),
          y = lerp(Cam.tyy - 0.2, e.y, t);
        if (Math.abs(a) < GT.ht && Math.abs(b) < GT.hl && y < 15 && (Math.abs(b) > GT.door - 0.2 || y > 3.4)) return true;
      }
    return false;
  },
  update(dt) {
    const on = Cam.H < 13.5,
      onT = Cam.H < 24, // 树枝蓬得开，镜头高一些时也照样遮眼
      k = Math.min(1, dt * 7),
      lo = 0;
    let ch = false; // 挡在镜头和看点之间的：房屋齐腰以上揭掉，树整棵隐去
    for (const o of Stat.objs) {
      if (!o) continue;
      const near = on && o.h > 1.6 && !this.keep.has(o.name) && Math.abs(o.x - Cam.tx) < 40,
        t = near && (o.name === '城楼' && Cam.H < 10 ? this.gate() : this.hit(o.x, o.y, o.z, o.r, o.h)) ? lo : 1;
      if (Math.abs(o.f - t) > 0.004) {
        o.f += (t - o.f) * k;
        if (Math.abs(o.f - t) < 0.03) o.f = t;
        const v = Math.round(o.f * 255),
          i = o.id * 4;
        if (this.a[i] !== v) {
          this.a[i] = v;
          this.a[i + 1] = clamp(Math.round(((o.y + 4) / 12) * 255), 0, 255); // 揭到离它地基一米三：桌面、坐着的人都留得住
          ch = true;
        }
      }
    }
    if (ch) this.tex.needsUpdate = true;
    for (const I of Trees.inst) {
      const t = onT && Math.abs(I.x - Cam.tx) < 60 && I.h > 2.5 && this.hit(I.x, I.y, I.z, I.r, I.h) ? lo : 1;
      if (I.f !== t) {
        I.f += (t - I.f) * k;
        if (Math.abs(I.f - t) < 0.03) I.f = t;
      }
    }
  }
};

/* ---------- 鼠标、触摸、键盘 ---------- */
const Input = {
  used: null,
  keys: new Set(),
  pts: new Map(),
  init(el, onUse) {
    const P = this.pts,
      use = () => {
        if (!this.used) {
          this.used = 1;
          onUse();
        }
      };
    let mode = 0;
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('pointerdown', e => {
      el.focus({ preventScroll: true });
      try {
        el.setPointerCapture(e.pointerId);
      } catch (_) {}
      P.set(e.pointerId, [e.clientX, e.clientY]);
      mode = e.pointerType === 'mouse' && (e.button === 2 || e.shiftKey) ? 2 : 1;
      el.classList.add(mode === 2 ? 'orbit' : 'drag');
      e.preventDefault();
    });
    el.addEventListener('pointermove', e => {
      const a = P.get(e.pointerId);
      if (!a) return;
      const x = e.clientX,
        y = e.clientY;
      if (P.size === 1) {
        const dx = x - a[0],
          dy = y - a[1];
        if (dx || dy) use();
        if (mode === 2 || (e.pointerType === 'mouse' && e.shiftKey)) Cam.orbit(-dx * 0.28, dy * 0.22);
        else Cam.pan(dx, dy);
      } else if (P.size === 2) {
        const [i, j] = [...P.keys()],
          A = P.get(i),
          B = P.get(j),
          n = e.pointerId === i ? [[x, y], B] : [A, [x, y]],
          d0 = Math.hypot(A[0] - B[0], A[1] - B[1]) || 1,
          d1 = Math.hypot(n[0][0] - n[1][0], n[0][1] - n[1][1]) || 1,
          a0 = Math.atan2(B[1] - A[1], B[0] - A[0]),
          a1 = Math.atan2(n[1][1] - n[0][1], n[1][0] - n[0][0]),
          cx = (n[0][0] + n[1][0]) / 2,
          cy = (n[0][1] + n[1][1]) / 2,
          ox = (A[0] + B[0]) / 2,
          oy = (A[1] + B[1]) / 2;
        use();
        Cam.zoom(d0 / d1, cx, cy);
        let da = a1 - a0;
        while (da > PI) da -= TAU;
        while (da < -PI) da += TAU;
        Cam.orbit((da * 180) / PI, (cy - oy) * 0.3);
        Cam.pan(cx - ox, 0);
      }
      a[0] = x;
      a[1] = y;
    });
    const up = e => {
      P.delete(e.pointerId);
      if (!P.size) {
        mode = 0;
        el.classList.remove('orbit', 'drag');
      }
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
    el.addEventListener(
      'wheel',
      e => {
        e.preventDefault();
        use();
        const d = clamp(e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 400 : 1), -260, 260);
        Cam.zoom(Math.exp(d * 0.00125), e.clientX, e.clientY);
      },
      { passive: false }
    );
    const K = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, '+': 1, '=': 1, '-': 1, _: 1 };
    addEventListener('keydown', e => {
      if (!K[e.key] || e.ctrlKey || e.metaKey || e.altKey || (e.target && e.target.type === 'range')) return;
      this.keys.add(e.key);
      use();
      e.preventDefault();
    });
    addEventListener('keyup', e => this.keys.delete(e.key));
    addEventListener('blur', () => {
      this.keys.clear();
      P.clear();
    });
  },
  update(dt) {
    const K = this.keys;
    if (!K.size) return;
    const v = Cam.h * 0.9 * dt,
      g = (a, b) => (K.has(a) ? 1 : 0) - (K.has(b) ? 1 : 0),
      x = g('ArrowLeft', 'ArrowRight'),
      y = g('ArrowUp', 'ArrowDown'),
      z = (K.has('-') || K.has('_') ? 1 : 0) - (K.has('+') || K.has('=') ? 1 : 0);
    if (x || y) Cam.pan(x * v, y * v * 0.7);
    if (z) Cam.zoom(Math.exp(z * dt * 1.5));
  }
};
