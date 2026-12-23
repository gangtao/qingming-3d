/* ============================================================
 * 04-render  渲染骨架：
 *   静态场景按 X 分块合并（粗/细两级）；演员按模型实例化，姿态写进骨骼矩阵贴图；
 *   太阳阴影只算静态物，开场烘一次；会动的脚下铺一片淡墨影。
 * ============================================================ */
const Core = { gl: null, renderer: null, scene: null, cam: null, low: false };

/* 带硬件比较的深度目标 */
function makeShadowTarget(w, h) {
  const rt = new THREE.WebGLRenderTarget(w, h, {
    format: THREE.RGBAFormat,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: true,
    stencilBuffer: false
  });
  rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
  rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.LinearFilter;
  const R = Core.renderer,
    gl = R.getContext();
  R.setRenderTarget(rt);
  R.clear();
  R.setRenderTarget(null);
  const t = R.properties.get(rt.depthTexture).__webglTexture;
  R.state.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  R.state.bindTexture(gl.TEXTURE_2D, null);
  return rt;
}
/* 太阳正交相机：覆盖给定的世界包围盒 */
function fitSun(cam, x0, x1, z0, z1, y0, y1) {
  const s = U.uSun.value;
  cam.position.set((x0 + x1) / 2 + s.x * 200, s.y * 200, (z0 + z1) / 2 + s.z * 200);
  // 影图的横边顺着长卷的走向摆，画幅里不留空，影子的格子最细
  const ax = new THREE.Vector3(1, 0, 0).addScaledVector(s, -s.x).normalize();
  cam.up.crossVectors(s, ax);
  cam.lookAt((x0 + x1) / 2, 0, (z0 + z1) / 2);
  cam.updateMatrixWorld();
  const inv = cam.matrixWorldInverse.copy(cam.matrixWorld).invert(),
    v = new THREE.Vector3();
  let a = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (const x of [x0, x1])
    for (const y of [y0, y1])
      for (const z of [z0, z1]) {
        v.set(x, y, z).applyMatrix4(inv);
        a[0] = Math.min(a[0], v.x);
        a[1] = Math.min(a[1], v.y);
        a[2] = Math.min(a[2], v.z);
        a[3] = Math.max(a[3], v.x);
        a[4] = Math.max(a[4], v.y);
        a[5] = Math.max(a[5], v.z);
      }
  cam.left = a[0];
  cam.right = a[3];
  cam.bottom = a[1];
  cam.top = a[4];
  cam.near = -a[5] - 1;
  cam.far = -a[2] + 1;
  cam.updateProjectionMatrix();
}

/* ---------------- 静态分块 ---------------- */
const CHUNK = 31;
const Stat = {
  coarse: new Map(),
  fine: new Map(),
  meshes: [],
  base: new Map(),
  mats: null,
  oid: 1,
  objs: [null],
  key: x => Math.floor((x - WORLD.x0) / CHUNK),
  geo(x, fine) {
    const M = fine ? this.fine : this.coarse,
      k = this.key(x);
    let g = M.get(k);
    if (!g) {
      g = new Geo(16384);
      M.set(k, g);
    }
    return g;
  },
  /* 登记一个可单独淡出的物体（挡住镜头时变透），返回编号 */
  obj(x, z, r, h, name = '', y = 0) {
    const id = this.oid++;
    this.objs.push({ id, x, y, z, r, h, name, f: 1, t: 1 });
    return id;
  },
  /* mats：[细件没画时的粗件，细件和贴着细件的粗件] */
  build(scene, mats) {
    this.mats = mats;
    for (const [M, fine] of [
      [this.coarse, false],
      [this.fine, true]
    ])
      for (const [k, g] of M) {
        if (!g.ni) continue;
        const G = g.toBuffer();
        const b = g.bbox();
        G.boundingSphere = new THREE.Sphere(
          new THREE.Vector3((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2),
          Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2
        );
        const m = new THREE.Mesh(G, mats[fine ? 1 : 0]);
        m.matrixAutoUpdate = false;
        if (!fine) this.base.set(k, m);
        m.userData = { kind: 'static', fine, k, tris: g.ni / 3, verts: g.nv, cx: (b[0] + b[3]) / 2, cz: (b[2] + b[5]) / 2 };
        scene.add(m);
        this.meshes.push(m);
      }
    this.coarse.clear();
    this.fine.clear();
  }
};
/* 一次造型的画笔：coarse/fine 两个 Geo 同步变换 */
class Pen {
  constructor(x, y, z, yaw, r = 6, h = 6, name = '', id = null) {
    this.c = Stat.geo(x, false);
    this.f = Stat.geo(x, true);
    this.id = id === null ? Stat.obj(x, z, r, h, name, y) : id;
    this.x = x;
    this.y = y;
    this.z = z;
    this.yaw = yaw;
    for (const g of [this.c, this.f]) {
      g.reset();
      g.st.length = 0;
      g.tr(x, y, z)
        .ry(yaw)
        .bone(this.id & 255, this.id >> 8, 1)
        .edge(1);
      g.uo = g.vo = 0;
    }
    this.cs = Math.cos(yaw);
    this.sn = Math.sin(yaw);
  }
  /* 局部坐标 → 世界 */
  w(lx, lz) {
    return [this.x + lx * this.cs + lz * this.sn, this.z - lx * this.sn + lz * this.cs];
  }
  use() {
    for (const g of [this.c, this.f]) {
      g.reset();
      g.tr(this.x, this.y, this.z)
        .ry(this.yaw)
        .bone(this.id & 255, this.id >> 8, 1);
    }
    return this;
  }
}
const wave = (g, w) => {
  g.l3 = 255 - Math.round(clamp(w, 0, 1) * 63);
  return g;
}; // 静态件的飘动权重（着色器里 ×4）

/* ---------------- 骨骼矩阵贴图 ---------------- */
const Bones = {
  W: 1024,
  H: 96,
  a: null,
  tex: null,
  n: 0,
  init() {
    this.a = new Float32Array(this.W * this.H * 4);
    this.tex = new THREE.DataTexture(this.a, this.W, this.H, THREE.RGBAFormat, THREE.FloatType);
    this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter;
    this.tex.generateMipmaps = false;
    this.tex.needsUpdate = true;
    U.uBones.value = this.tex;
  },
  begin() {
    this.n = 0;
  },
  alloc(nb) {
    const b = this.n;
    if (b + nb * 3 > this.W * this.H) return -1;
    this.n += nb * 3;
    return b;
  },
  /* 只上传本帧用到的行 */
  flush() {
    const R = Core.renderer,
      gl = Core.gl,
      p = R.properties.get(this.tex);
    if (!p.__webglTexture) {
      this.tex.needsUpdate = true;
      return;
    }
    const rows = Math.ceil(this.n / this.W);
    if (!rows) return;
    R.state.activeTexture(gl.TEXTURE0);
    R.state.bindTexture(gl.TEXTURE_2D, p.__webglTexture);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, rows, gl.RGBA, gl.FLOAT, this.a.subarray(0, rows * this.W * 4));
    R.state.unbindTexture();
  }
};

/* ---------------- 实例池：一种模型一个池，最多三级（0 近 / 1 中 / 2 远） ---------------- */
const Pools = {
  map: new Map(),
  list: [],
  mat: null,
  dmat: null,
  stat: { inst: 0, tris: 0, calls: 0 },
  /* gs: 由近到远的 Geo 数组；缺的级别沿用前一级 */
  def(name, gs, cap = 24) {
    const L = gs.length,
      p = {
        name,
        L,
        lv: [0, Math.min(1, L - 1), Math.min(2, L - 1)],
        cap: gs.map(() => cap),
        n: gs.map(() => 0),
        g: gs,
        m: [],
        tri: gs.map(g => g.ni / 3),
        iA: [],
        iC: [],
        buf: []
      };
    this.map.set(name, p);
    this.list.push(p);
    return p;
  },
  _mk(p, l) {
    const G = p.buf[l] || (p.buf[l] = p.g[l].toBuffer(false));
    p.g[l] = null;
    const c = p.cap[l];
    p.iA[l] = new Float32Array(c * 4);
    p.iC[l] = [0, 1, 2, 3].map(() => new Uint8Array(c * 4));
    const at = (a, n, norm) => {
      const A = new THREE.InstancedBufferAttribute(a, n, norm);
      A.setUsage(THREE.DynamicDrawUsage);
      return A;
    };
    const G2 = new THREE.InstancedBufferGeometry();
    for (const k of ['position', 'aN', 'aC', 'aT', 'aL']) G2.setAttribute(k, G.getAttribute(k));
    G2.setIndex(G.index);
    G2.setAttribute('iA', at(p.iA[l], 4, false));
    for (let i = 0; i < 4; i++) G2.setAttribute('iC' + i, at(p.iC[l][i], 4, true));
    G2.instanceCount = 0;
    if (p.m[l]) {
      const o = p.m[l].geometry;
      p.m[l].geometry = G2;
      for (const k of ['iA', 'iC0', 'iC1', 'iC2', 'iC3']) o.deleteAttribute(k);
    } else {
      const m = new THREE.Mesh(G2, this.mat);
      m.frustumCulled = false;
      m.matrixAutoUpdate = false;
      m.userData = { kind: 'actor', name: p.name, lod: l };
      m.visible = false;
      this.scene.add(m);
      p.m[l] = m;
    }
  },
  build(scene) {
    this.scene = scene;
  },
  begin() {
    for (const p of this.list) for (let l = 0; l < p.L; l++) p.n[l] = 0;
  },
  add(p, lod, base, fade, c0, c1, c2, c3) {
    lod = p.lv[lod];
    if (!p.m[lod]) this._mk(p, lod);
    let i = p.n[lod];
    if (i >= p.cap[lod]) {
      const A = p.iA[lod],
        C = p.iC[lod];
      p.cap[lod] = Math.ceil(p.cap[lod] * 1.8) + 8;
      this._mk(p, lod);
      p.iA[lod].set(A);
      for (let k = 0; k < 4; k++) p.iC[lod][k].set(C[k]);
    }
    p.n[lod] = i + 1;
    const a = p.iA[lod];
    a[i * 4] = base;
    a[i * 4 + 1] = fade;
    const C = p.iC[lod];
    i *= 4;
    C[0].set(c0, i);
    C[1].set(c1, i);
    C[2].set(c2, i);
    C[3].set(c3, i);
  },
  end() {
    let inst = 0,
      tris = 0,
      calls = 0;
    for (const p of this.list)
      for (let l = 0; l < p.L; l++) {
        const m = p.m[l];
        if (!m) continue;
        const n = p.n[l],
          G = m.geometry;
        m.visible = n > 0;
        G.instanceCount = n;
        if (!n) continue;
        inst += n;
        tris += n * p.tri[l];
        calls++;
        const A = G.attributes;
        for (const k of ['iA', 'iC0', 'iC1', 'iC2', 'iC3']) {
          A[k].updateRange.offset = 0;
          A[k].updateRange.count = n * 4;
          A[k].needsUpdate = true;
        }
      }
    this.stat.inst = inst;
    this.stat.tris = tris;
    this.stat.calls = calls;
  }
};
const c8 = c => Uint8Array.of(clamp(c[0], 0, 1) * 255, clamp(c[1], 0, 1) * 255, clamp(c[2], 0, 1) * 255, 255);
const WHITE8 = Uint8Array.of(255, 255, 255, 255);

/* ---------------- 脚下淡影 / 炊烟：小实例集 ---------------- */
class QuadSet {
  constructor(mat, cap, extra) {
    this.cap = cap;
    this.n = 0;
    this.a = new Float32Array(cap * 4);
    this.b = new Float32Array(cap * 4);
    this.c = extra ? new Float32Array(cap * 2) : null;
    const G = new THREE.InstancedBufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
    G.setIndex([0, 2, 1, 0, 3, 2]);
    const at = (a, n) => {
      const A = new THREE.InstancedBufferAttribute(a, n);
      A.setUsage(THREE.DynamicDrawUsage);
      return A;
    };
    G.setAttribute('iB0', at(this.a, 4));
    G.setAttribute('iB1', at(this.b, 4));
    if (extra) G.setAttribute('iB2', at(this.c, 2));
    G.instanceCount = 0;
    this.m = new THREE.Mesh(G, mat);
    this.m.frustumCulled = false;
    this.m.matrixAutoUpdate = false;
  }
  begin() {
    this.n = 0;
  }
  add(x, y, z, w, p, q, r, s, nx = 0, nz = 0) {
    if (this.n >= this.cap) return;
    const i = this.n++ * 4;
    this.a[i] = x;
    this.a[i + 1] = y;
    this.a[i + 2] = z;
    this.a[i + 3] = w;
    this.b[i] = p;
    this.b[i + 1] = q;
    this.b[i + 2] = r;
    this.b[i + 3] = s;
    if (this.c) {
      this.c[i / 2] = nx;
      this.c[i / 2 + 1] = nz;
    }
  }
  end() {
    const G = this.m.geometry;
    G.instanceCount = this.n;
    this.m.visible = this.n > 0;
    for (const k in G.attributes)
      if (k[0] === 'i') {
        G.attributes[k].updateRange.count = this.n * G.attributes[k].itemSize;
        G.attributes[k].needsUpdate = true;
      }
  }
}

/* ---------------- 绳索 ---------------- */
const Ropes = {
  cap: 6000,
  n: 0,
  m: null,
  init(scene) {
    const c = this.cap;
    this.P = new Float32Array(c * 3);
    this.T = new Float32Array(c * 3);
    this.W = new Float32Array(c * 2);
    this.I = new Uint16Array(c * 3);
    const G = (this.G = new THREE.BufferGeometry());
    const at = (a, n) => {
      const A = new THREE.BufferAttribute(a, n);
      A.setUsage(THREE.DynamicDrawUsage);
      return A;
    };
    G.setAttribute('position', at(this.P, 3));
    G.setAttribute('aTan', at(this.T, 3));
    G.setAttribute('aW', at(this.W, 2));
    G.setIndex(at(this.I, 1));
    this.m = new THREE.Mesh(G, makeRopeMat());
    this.m.frustumCulled = false;
    this.m.matrixAutoUpdate = false;
    scene.add(this.m);
  },
  begin() {
    this.n = 0;
    this.k = 0;
  },
  /* 从 a 到 b，下垂 sag，半径 w */
  add(ax, ay, az, bx, by, bz, sag = 0, w = 0.02, seg = 8) {
    if (this.n + (seg + 1) * 2 > this.cap) return;
    const s0 = this.n;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg,
        d = sag * 4 * t * (1 - t);
      for (const s of [1, -1]) {
        const v = this.n++;
        this.P[v * 3] = ax + (bx - ax) * t;
        this.P[v * 3 + 1] = ay + (by - ay) * t - d;
        this.P[v * 3 + 2] = az + (bz - az) * t;
        this.T[v * 3] = bx - ax;
        this.T[v * 3 + 1] = by - ay - sag * 4 * (1 - 2 * t);
        this.T[v * 3 + 2] = bz - az;
        const l = Math.hypot(this.T[v * 3], this.T[v * 3 + 1], this.T[v * 3 + 2]) || 1;
        this.T[v * 3] /= l;
        this.T[v * 3 + 1] /= l;
        this.T[v * 3 + 2] /= l;
        this.W[v * 2] = w;
        this.W[v * 2 + 1] = s;
      }
      if (i) {
        const a = s0 + (i - 1) * 2,
          I = this.I;
        I[this.k++] = a;
        I[this.k++] = a + 1;
        I[this.k++] = a + 3;
        I[this.k++] = a;
        I[this.k++] = a + 3;
        I[this.k++] = a + 2;
      }
    }
  },
  end() {
    const G = this.G;
    G.setDrawRange(0, this.k);
    this.m.visible = this.k > 0;
    for (const k of ['position', 'aTan', 'aW']) {
      G.attributes[k].updateRange.count = this.n * G.attributes[k].itemSize;
      G.attributes[k].needsUpdate = true;
    }
    G.index.updateRange.count = this.k;
    G.index.needsUpdate = true;
  }
};
