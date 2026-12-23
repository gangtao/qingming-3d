/* ============================================================
 * 90-main  开场、主循环、画质自适应、调试接口
 * ============================================================ */
const App = {
  ready: false,
  paused: false,
  acc: 0,
  last: 0,
  pr: 1,
  prMax: 1,
  prMin: 0.5,
  ema: 16,
  cool: 90,
  frames: 0,
  stat: {},
  time: {},
  auto: true,
  debt: 0
};
const canvas = $('gl'),
  isMobile = matchMedia('(pointer:coarse)').matches || Math.min(screen.width, screen.height) < 600;
let renderer,
  scene,
  comp,
  edge,
  ink,
  quad,
  qScene,
  qCam,
  RT = null, // 实物（四倍采样，连深度）
  RE = null, // 墨线和雾
  RC = null; // 落了墨、罩了枝条的画面（单采样，深度借 RT 的）
const _fr = new THREE.Frustum(),
  _vp = new THREE.Matrix4(),
  _sph = new THREE.Sphere();

function resize() {
  const w = Math.max(1, innerWidth),
    h = Math.max(1, innerHeight);
  Cam.resize(w, h);
  const d = devicePixelRatio || 1;
  App.prMax = isMobile ? Math.min(d, 2) : Math.max(1.25, Math.min(d, 1.75));
  App.prMin = isMobile ? Math.min(d, 0.8) : 0.66;
  App.pr = clamp(App.pr, App.prMin, App.prMax);
  applySize();
}
function applySize() {
  const w = Math.round(innerWidth * App.pr),
    h = Math.round(innerHeight * App.pr);
  renderer.setSize(w, h, false);
  if (RT) {
    RT.depthTexture.dispose();
    RT.dispose();
  }
  RT = new THREE.WebGLMultisampleRenderTarget(w, h, { format: THREE.RGBAFormat });
  RT.samples = 4;
  RT.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
  if (RE) RE.dispose();
  RE = new THREE.WebGLRenderTarget(w, h, { format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false });
  if (RC) RC.dispose();
  RC = new THREE.WebGLRenderTarget(w, h, { format: THREE.RGBAFormat, stencilBuffer: false });
  RC.depthTexture = RT.depthTexture;
  edge.uniforms.tColor.value = ink.uniforms.tColor.value = RT.texture;
  comp.uniforms.tColor.value = RC.texture;
  edge.uniforms.tDepth.value = RT.depthTexture;
  edge.uniforms.uLine.value = clamp(h / 900, 0.8, 1.6);
  ink.uniforms.tEdge.value = RE.texture;
  RES.value.set(w, h);
  App.rw = w;
  App.rh = h;
}
/* 太阳影子：静态的房屋、树、桥、地面只在开场烘一次 */
function bakeShadow() {
  const W = Math.min(isMobile ? 4096 : 8192, renderer.capabilities.maxTextureSize),
    H = W / 4,
    sun = new THREE.OrthographicCamera(),
    S = new THREE.Scene(),
    M = makeStaticDepthMat();
  fitSun(sun, WORLD.x0, WORLD.x1, WORLD.z0, WORLD.z1, -2, 17);
  const eye = sun.position.clone();
  for (const m of Stat.meshes) {
    const q = new THREE.Mesh(m.geometry, M);
    q.frustumCulled = false;
    S.add(q);
  }
  const D = makeTreeDepthMat(eye);
  Trees.cull(null, eye, 0, true);
  for (const t of Trees.types)
    if (t.m.length) {
      const q = new THREE.Mesh(t.m[0].geometry, [D, D]);
      q.frustumCulled = false;
      S.add(q);
    }
  const rt = makeShadowTarget(W, H);
  renderer.setRenderTarget(rt);
  renderer.setClearColor(0xffffff, 1);
  renderer.clear();
  renderer.render(S, sun);
  renderer.setRenderTarget(null);
  U.uShadow.value = rt.depthTexture;
  rt.depthTexture = null; // 只留深度，陪着建的颜色图用不上，还给显卡
  rt.dispose();
  U.uShadowM.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse);
  U.uShPx.value.set(1 / W, 1 / H);
  U.uShOn.value = Math.max((sun.right - sun.left) / W, (sun.top - sun.bottom) / H); // 影图一格多少米：采样点按它离开墙面，斜着受光的墙才不会自己遮自己
  App.shadowTexel = U.uShOn.value;
  M.dispose();
  D.dispose();
}
/* 按屏上高度取细节级别；看不见的返回 -1 */
function lodOf(x, y, z, h, r) {
  _sph.center.set(x, y + h / 2, z);
  _sph.radius = r;
  if (!_fr.intersectsSphere(_sph)) return -1;
  const e = Cam.cam.position,
    dx = x - e.x,
    dy = y - e.y,
    dz = z - e.z,
    px = h / (Math.sqrt(dx * dx + dy * dy + dz * dz) * U.uPxA.value);
  return px > 86 ? 0 : px > 27 ? 1 : px > 1.2 ? 2 : -1;
}
View.lod = lodOf;

/* 往前推若干固定步 */
function simulate(n) {
  for (let i = 0; i < n; i++) Crowd.step();
}
function draw(dt) {
  Input.update(dt);
  Cam.update(dt);
  Fader.update(dt);
  const cam = Cam.cam;
  _vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  _fr.setFromProjectionMatrix(_vp);
  U.uPxA.value = (2 * Math.tan((cam.fov * PI) / 360)) / App.rh;
  U.uFocus.value = Cam.D;
  const T = (View.T = Crowd.time - Crowd.dt * (1 - View.al));
  U.uTime.value = T % 3600;
  Trees.cull(_fr, cam.position, U.uPxA.value, false);
  for (const m of Stat.meshes)
    if (m.userData.fine) {
      const b = m.geometry.boundingSphere,
        e = cam.position,
        k = Math.max(1, Math.hypot(b.center.x - e.x, b.center.y - e.y, b.center.z - e.z) - b.radius * 0.5);
      m.visible = 1 / (k * U.uPxA.value) > 15;
      const c = Stat.base.get(m.userData.k);
      if (c) c.material = Stat.mats[m.visible ? 1 : 0];
    }
  Bones.begin();
  Pools.begin();
  Blobs.s.begin();
  Ropes.begin();
  Show.all();
  Boats.draw();
  Ambient.draw(T, dt);
  Bones.flush();
  Pools.end();
  Blobs.s.end();
  Ropes.end();
  const u = edge.uniforms;
  u.uCamP.value.set(cam.near, cam.far, 0, 0);
  u.uEye.value.copy(cam.position);
  u.uInvVP.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
  renderer.info.reset();
  renderer.setRenderTarget(RT);
  renderer.setClearColor(0xc0a06f, 1);
  renderer.clear();
  renderer.render(scene, cam);
  renderer.setRenderTarget(RE);
  quad.material = edge;
  renderer.render(qScene, qCam);
  renderer.setRenderTarget(RC);
  renderer.clear(true, false, false);
  renderer.render(Trees.twigs, cam); // 头一件是整幅落墨，接着是枝条
  App.stat = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
  renderer.setRenderTarget(null);
  quad.material = comp;
  renderer.render(qScene, qCam);
}
/* 画质自适应：稳在满帧就试着提高一档分辨率，一慢就退回并记住上限；偏慢就逐档降。
   降到底（或连降四档）还是慢，就从试过的档位里挑“帧时一样、最清楚”的那档停住：
   屏幕本来只刷三十帧、或瓶颈不在像素时，不会白白把画面弄糊。 */
const Adapt = {
  cap: 9,
  up: 0,
  log: [],
  base: 0,
  lag: false,
  set(v, cool) {
    App.pr = v;
    applySize();
    App.cool = cool;
    App.ema = Math.min(App.ema, 22);
  },
  tick(ms) {
    const lag = ms > 250,
      once = lag && !this.lag;
    this.lag = lag;
    if (!App.auto || once) return;
    ms = Math.min(ms, 500);
    App.ema += (ms - App.ema) * (1 - Math.exp(-ms / 260));
    App.cool -= Math.max(1, ms / 33);
    if (App.cool > 0) return;
    const e = App.ema,
      L = this.log;
    if (this.base) {
      if (e < this.base * 1.4) return;
      this.base = 0;
    }
    if (e > (this.up ? 20.5 : 25)) {
      if (this.up) {
        this.up = 0;
        this.cap = App.pr * 0.87;
        this.set(this.cap, 50);
        return;
      }
      if (L.length > 3 || App.pr <= App.prMin + 0.01) {
        const g = L.find(a => a[1] <= e * 1.08);
        this.base = e;
        L.length = 0;
        if (g) this.set(g[0], 50);
        return;
      }
      L.push([App.pr, e]);
      this.set(Math.max(App.prMin, App.pr * 0.84), 50);
    } else if (e < 18.4) {
      this.up = 0;
      L.length = 0;
      const top = Math.min(App.prMax, this.cap);
      if (App.pr < top - 0.02) {
        this.up = 1;
        this.set(Math.min(top, App.pr * 1.15), 100);
      }
    }
  }
};
function frame(now) {
  requestAnimationFrame(frame);
  if (!App.ready || App.lost) return;
  const ms = App.last ? now - App.last : 16;
  App.last = now;
  const dt = Math.min(0.1, ms / 1000);
  if (!App.paused) {
    App.acc = Math.min(App.acc + dt, Crowd.dt * 3);
    const n = Math.floor(App.acc / Crowd.dt);
    App.acc -= n * Crowd.dt;
    simulate(n);
    View.al = App.acc / Crowd.dt;
    Adapt.tick(ms);
  }
  if (App.hold) return;
  draw(dt);
  UI.update();
  App.frames++;
}

/* 显卡把画布收走时（手机切到后台、驱动重启都会这样）记下镜头，等它还回来就重新展卷，停在原处。
   刚打开就被收走多半是内存不够，不自动重来，免得没完没了 */
const Keep = {
  lost() {
    App.lost = true;
    this.live = App.ready && performance.now() - this.t0 > 1e4;
    try {
      sessionStorage.setItem('qm-cam', JSON.stringify(Cam.tgt));
    } catch (e) {}
    const d = $('load') || document.createElement('div');
    d.id = 'load';
    d.className = '';
    d.innerHTML = '<b>清明上河图</b><i>画面被系统收回去了，正在重新展卷；久等不来就点一下。</i>';
    d.onclick = () => location.reload();
    document.body.appendChild(d);
  },
  back() {
    if (this.live) location.reload();
  },
  load() {
    this.t0 = performance.now();
    try {
      const o = JSON.parse(sessionStorage.getItem('qm-cam'));
      sessionStorage.removeItem('qm-cam');
      if (!o) return;
      for (const n in Cam.tgt) if (Number.isFinite(o[n])) Cam.tgt[n] = o[n];
      Cam.clamp(Cam.tgt);
      Cam.jump();
    } catch (e) {}
  }
};

async function boot() {
  const T0 = performance.now(),
    wait = () => new Promise(r => setTimeout(r, 0)),
    step = async (p, t, f) => {
      $('loadt').textContent = t;
      $('loadb').style.width = p * 100 + '%';
      await wait();
      const a = performance.now();
      f();
      App.time[t] = Math.round(performance.now() - a);
    };
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.autoClear = false;
  renderer.info.autoReset = false;
  if (!renderer.capabilities.isWebGL2) throw new Error('webgl2');
  canvas.addEventListener('webglcontextlost', () => Keep.lost());
  canvas.addEventListener('webglcontextrestored', () => Keep.back());
  Core.renderer = renderer;
  Core.gl = renderer.getContext();
  U.uShadow.value = makeShadowTarget(4, 4).depthTexture; // 先占位，烘好影子再换
  scene = new THREE.Scene();
  await step(0.05, '铺绢……', () => {
    U.uTex.value = buildTextureArray(8);
    U.uSilk.value = buildSilkTexture();
    U.uSpray.value = buildSprayTexture();
  });
  await step(0.15, '定河岸……', () => {
    bakeHeights();
    U.uGround.value = buildGroundMap(4096, 872);
    const gm = makeGroundMat();
    buildTerrain(scene, gm);
    buildBanks(scene, gm);
    buildWater(scene, makeWaterMat());
  });
  await step(0.3, '画人物牲口……', () => {
    Bones.init();
    Pools.mat = makeActorMat();
    Pools.build(scene);
    definePeoplePools();
    defineBeastPools();
    defineCartPools();
    defineBoatPools();
    Ropes.init(scene);
    Blobs.init(scene);
  });
  await step(0.45, '起屋架桥……', () => {
    Trees.defAll();
    buildScenes();
    Boats.prep();
  });
  await step(0.6, '开市……', () => {
    Show.prep();
    Crowd.init();
    seedCrowd();
    Runaway.init();
    Boats.init(scene);
    Traffic.build();
    Strays.init();
    Ambient.init(scene);
  });
  await step(0.72, '勾线……', () => {
    Stat.build(scene, [makeStaticMat(0), makeStaticMat(1)]);
  });
  await step(0.82, '栽柳……', () => {
    sowGrass();
    Trees.build(scene, makeTreeMat());
    bakeShadow();
  });
  $('loadt').textContent = '题字……';
  try {
    await document.fonts.load('40px QMKai', '清明上河图');
  } catch (e) {}
  U.uSign.value = Signs.texture();
  comp = makeCompositeMat();
  edge = makeEdgeMat();
  ink = makeInkMat();
  qScene = new THREE.Scene();
  qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    quad = new THREE.Mesh(g, comp);
    quad.frustumCulled = false;
    qScene.add(quad);
    const q = new THREE.Mesh(g, ink);
    q.frustumCulled = false;
    q.renderOrder = -9;
    Trees.twigs.add(q);
  }
  Fader.init();
  Cam.init(innerWidth, innerHeight);
  App.pr = Math.min(devicePixelRatio || 1, isMobile ? 1.5 : 1.25);
  resize();
  Keep.load();
  addEventListener('resize', resize);
  Input.init(canvas, () => UI.used());
  UI.init();
  await step(0.95, '展卷……', () => {
    simulate(6);
    draw(1);
    UI.update();
  });
  App.ready = true;
  App.time.total = Math.round(performance.now() - T0);
  $('loadb').style.width = '100%';
  $('load').classList.add('gone');
  setTimeout(() => App.lost || $('load').remove(), 900);
  requestAnimationFrame(frame);
}

/* ---------- 调试接口（README 有说明） ---------- */
const QM = (window.QM = {
  get ready() {
    return App.ready;
  },
  get time() {
    return Crowd.time;
  },
  get paused() {
    return App.paused;
  },
  camera: {
    get() {
      const c = Cam.cur;
      return {
        x: c.x,
        z: c.z,
        height: Cam.hOf(c.q),
        pitch: Cam.pitchOf(c),
        yaw: c.r,
        width: Cam.width(),
        eye: Cam.cam.position.toArray(),
        fov: Cam.cam.fov
      };
    },
    set(o, smooth) {
      const t = Cam.tgt;
      if (o.height !== undefined) t.q = Cam.qOf(o.height);
      if (o.x !== undefined) t.x = o.x;
      if (o.z !== undefined) t.z = o.z;
      if (o.pitch !== undefined) t.p = o.pitch - Cam.baseP(t.q);
      if (o.yaw !== undefined) t.r = o.yaw;
      Cam.clamp(t);
      if (!smooth) {
        // 跳得远就直接落到新地面的高度；一帧帧挪的（录像）仍平滑过渡
        if (Math.hypot(t.x - Cam.cur.x, t.z - Cam.cur.z) > 3) Cam.ty = -99;
        Cam.jump();
        Cam.update(0);
      }
      return this.get();
    },
    project(x, y, z) {
      const o = [0, 0, 0];
      return Cam.project(x, y, z, o) ? { x: o[0], y: o[1] } : null;
    }
  },
  pause() {
    App.paused = true;
  },
  resume() {
    App.paused = false;
    App.acc = 0;
    App.last = 0;
  },
  /* 停住时间，推 n 个固定步（每步 1/30 秒），画一帧 */
  step(n = 1, render = true) {
    App.paused = true;
    simulate(n);
    View.al = 1;
    if (render) {
      draw(clamp(n * Crowd.dt, 0.016, 1));
      UI.update();
    }
    return Crowd.time;
  },
  render() {
    draw(1);
    UI.update();
  },
  movers: moverList,
  people() {
    const O = [];
    for (const b of Crowd.live) {
      for (const p of b.parts) {
        if (p.t !== 'man' || p.off) continue;
        const g = b.segs[p.j],
          c = Math.cos(g.yaw),
          s = Math.sin(g.yaw),
          m = p.m;
        O.push({
          id: m.id,
          group: b.id,
          role: m.role,
          act: m.act,
          x: g.x + p.lx * c + p.lz * s,
          y: g.y + (p.ly || 0),
          z: g.z - p.lx * s + p.lz * c,
          r: (b.hol && !p.j ? CG.R[b.ck[0]] : 0.265) - 0.01,
          walking: true,
          speed: b.v,
          phase: b.mph,
          gen: b.gen
        });
      }
    }
    for (const m of Fix) O.push({ id: m.id, group: -1, role: m.role, act: m.act, x: m.x, y: m.y, z: m.z, r: 0.25, walking: false });
    return O.concat(Boats.people());
  },
  boats() {
    return Boats.info();
  },
  obstacles: () => Obst.report(),
  birds() {
    return Ambient.birds.map(b => ({ x: b.x, y: b.y, z: b.z }));
  },
  distance(x, z) {
    const n = [0, 0];
    return SDF.dist(x, z, 3, n);
  },
  ground: (x, z) => walkY(x, z),
  river: (x, z) => riverSD(x, z),
  stats() {
    const c = Traffic.count(),
      b = Boats.count();
    return {
      people: { moving: c.people, fixed: Fix.length, onBoats: b.people, total: c.people + Fix.length + b.people },
      beasts: c.beasts + FixBeast.length,
      vehicles: c.carts + FixCart.length,
      boats: { sailing: b.sailing, moored: b.moored },
      trees: Trees.inst.length,
      houses: Houses.n,
      signs: Signs.used,
      labels: Labels.length,
      birds: Ambient.birds.length,
      smokes: Smokes.length,
      kinds: Traffic.kinds(),
      frame: Object.assign(
        {
          boot: App.time.total,
          width: App.rw,
          height: App.rh,
          pixelRatio: +App.pr.toFixed(2),
          frameMs: +App.ema.toFixed(1),
          actors: Pools.stat.inst,
          actorTris: Math.round(Pools.stat.tris)
        },
        App.stat
      ),
      drawn: { man: Show.man, beast: Show.beast, cart: Show.cart, boat: Boats.drawn }
    };
  },
  labels(v) {
    if (UI.tags !== !!v) $('btag').click();
  },
  auto(v) {
    App.auto = !!v;
  },
  scale(v) {
    App.auto = false;
    App.pr = v;
    applySize();
  },
  /* 自由机位（截图用）：看点、距离、俯角、方位、视角、看点高；传 null 复原 */
  view(x, z, D, pitch, yaw, fov = 28, ty = 1) {
    Cam.free = x === null ? null : { x, z, D, pitch, yaw, fov, ty };
  }
});
boot().catch(e => {
  console.error(e);
  $('loadt').textContent =
    String(e && e.message) === 'webgl2' ? '这台设备的浏览器不支持 WebGL2，画卷展不开。' : '画卷没能展开：' + ((e && e.message) || e);
});
