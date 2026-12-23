/* ============================================================
 * 24-ambient  炊烟与飞鸟（柳条、旗幌、酒帘随风摆动在着色器里做）
 * ============================================================ */
const Ambient = {
  birds: [],
  flocks: [],
  sm: null,
  init(scene) {
    this.sm = new QuadSet(makeSmokeMat(), 420, false);
    this.sm.m.renderOrder = 4;
    if (scene) scene.add(this.sm.m);
    const R = new RNG(515),
      F = (n, v, wing, pts, o = {}) => {
        const p = new Path(
            catmull(
              pts.map(q => [q[0], q[2]]),
              10,
              o.open !== 1
            ).concat(o.open ? [] : [[pts[0][0], pts[0][2]]]),
            1
          ),
          H = pts.map(q => q[1]);
        const f = { n, v, wing, path: p, H, open: !!o.open, vee: !!o.vee, s0: R.r(0, p.len) };
        for (let i = 0; i < n; i++) {
          const k = o.vee ? (i & 1 ? 1 : -1) * Math.ceil(i / 2) : 0;
          f.birds = f.birds || [];
          const b = {
            f,
            ds: o.vee ? -Math.abs(k) * 1.5 : R.r(-5, 5),
            dx: o.vee ? k * 1.3 : R.r(-3.2, 3.2),
            dy: o.vee ? 0 : R.r(-1.3, 1.6),
            ph: R.r(0, TAU),
            fq: R.r(0.9, 1.12),
            sz: R.r(0.9, 1.12),
            x: 0,
            y: 0,
            z: 0
          };
          f.birds.push(b);
          this.birds.push(b);
        }
        this.flocks.push(f);
      };
    F(9, 7.2, 0.46, [
      [64, 11, -6],
      [30, 9, -8],
      [4, 13, -3],
      [-24, 10, -10],
      [-46, 12, -34],
      [-22, 15, -30],
      [14, 16, -26],
      [48, 13, -20]
    ]); // 汴河上掠过的水鸟
    F(7, 6.4, 0.52, [
      [214, 12, -20],
      [194, 10, -4],
      [176, 12, 8],
      [186, 14, 26],
      [212, 12, 30],
      [232, 13, 10],
      [230, 15, -12]
    ]); // 郊野绕着枯树的寒鸦
    F(10, 7.8, 0.4, [
      [-154, 20, 0],
      [-168, 22, -14],
      [-192, 21, -12],
      [-206, 20, 6],
      [-196, 22, 28],
      [-172, 21, 30],
      [-156, 19, 18]
    ]); // 绕城楼的雨燕
    F(8, 7.0, 0.46, [
      [-214, 16, -8],
      [-238, 14, -20],
      [-266, 16, -8],
      [-270, 15, 16],
      [-242, 17, 26],
      [-216, 15, 14]
    ]); // 街市上空的鸽群
    F(
      9,
      9.0,
      0.74,
      [
        [318, 27, -34],
        [220, 25, -30],
        [110, 27, -38],
        [0, 26, -36],
        [-110, 28, -40],
        [-220, 27, -36],
        [-318, 28, -42]
      ],
      { open: 1, vee: 1 }
    ); // 北归的雁阵，从雾里来，到雾里去
    const n = this.birds.length * 33;
    this.P = new Float32Array(n * 3);
    this.C = new Float32Array(n);
    const G = (this.G = new THREE.BufferGeometry());
    this.pa = new THREE.BufferAttribute(this.P, 3);
    this.pa.setUsage(THREE.DynamicDrawUsage);
    G.setAttribute('position', this.pa);
    for (let i = 0; i < n; i++) {
      const k = i % 33;
      this.C[i] = k < 15 ? 0.0 : k % 3 === 2 && (k < 18 || (k > 23 && k < 27)) ? 0.16 : 0.06;
    }
    G.setAttribute('aS', new THREE.BufferAttribute(this.C, 1));
    this.m = new THREE.Mesh(
      G,
      mkMat(
        GLSL_COMMON +
          `attribute float aS; varying float vS; void main(){ vS=aS; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
        `precision highp float; varying float vS; void main(){ gl_FragColor=vec4(vec3(.215,.175,.135)+vS,.0); }`,
        shUni(),
        { side: THREE.DoubleSide }
      )
    );
    this.m.frustumCulled = false;
    this.m.matrixAutoUpdate = false;
    if (scene) scene.add(this.m);
  },
  smoke(T) {
    const S = this.sm,
      wx = U.uWind.value.x,
      wz = U.uWind.value.y;
    S.begin();
    for (const q of Smokes) {
      if (View.lod(q.x, q.y, q.z, 5, 5) < 0) continue;
      const N = 11;
      for (let i = 0; i < N; i++) {
        const u = (((T * 0.085 + q.ph + i / N) % 1) + 1) % 1,
          a = Math.sin(T * 0.5 + q.ph * 3 + u * 5) * 0.22 * u,
          h = 3.6 * u * q.k;
        S.add(
          q.x + wx * (1.9 * u * u + a) * q.k,
          q.y + h + 0.12,
          q.z + wz * (1.9 * u * u + a) * q.k,
          (0.13 + 0.72 * u) * q.k,
          0,
          0.42 * sstep(0, 0.1, u) * Math.pow(1 - u, 1.25),
          q.ph + i * 1.7 + u * 0.6,
          0
        );
      }
    }
    S.end();
  },
  fly(T) {
    let k = 0;
    const P = this.P,
      put = (x, y, z) => {
        P[k++] = x;
        P[k++] = y;
        P[k++] = z;
      },
      q = [0, 0, 0, 0],
      q2 = [0, 0, 0, 0];
    for (const f of this.flocks)
      for (const b of f.birds) {
        const L = f.path.len,
          s = (((f.s0 + b.ds + f.v * T) % L) + L) % L,
          wob = Math.sin(T * 0.6 + b.ph) * 0.7;
        f.path.at(s, b.dx + wob, q);
        f.path.at(Math.min(L, s + 4), b.dx, q2);
        const n = f.H.length,
          u = (s / L) * (f.open ? n - 1 : n),
          i = Math.floor(u),
          y = lerp(f.H[i % n], f.H[(i + 1) % n], sstep(0, 1, u - i)) + b.dy + Math.sin(T * 0.9 + b.ph * 2) * 0.35;
        b.x = q[0];
        b.y = y;
        b.z = q[1];
        const c = q[3],
          sn = q[2],
          bank = clamp(wrapA(Math.atan2(q2[2], q2[3]) - Math.atan2(q[2], q[3])) * -1.4, -0.6, 0.6),
          gl = Math.sin(T * 0.8 + b.ph * 3),
          fl = f.vee ? 0.8 : gl > 0.55 ? 0.15 : 1,
          w = Math.sin(T * TAU * (f.vee ? 1.9 : 3.3) * b.fq + b.ph) * fl,
          W = f.wing * b.sz,
          cb = Math.cos(bank),
          sb = Math.sin(bank);
        const pt = (x, yy, z) => {
            const X = x * cb - yy * sb,
              Y = x * sb + yy * cb;
            put(b.x + X * c + z * sn, y + Y, b.z - X * sn + z * c);
          },
          B = W * 0.95;
        pt(0, 0, B * 0.55);
        pt(B * 0.11, 0, 0);
        pt(0, B * 0.1, 0.02);
        pt(0, 0, B * 0.55);
        pt(0, B * 0.1, 0.02);
        pt(-B * 0.11, 0, 0);
        pt(0, 0, -B * 0.5);
        pt(0, B * 0.1, 0.02);
        pt(B * 0.11, 0, 0);
        pt(0, 0, -B * 0.5);
        pt(-B * 0.11, 0, 0);
        pt(0, B * 0.1, 0.02);
        pt(0, 0.01, -B * 0.3);
        pt(B * 0.13, 0, -B * 0.74);
        pt(-B * 0.13, 0, -B * 0.74);
        const a1 = w * 0.62 + 0.16,
          a2 = w * 0.95 - 0.12;
        for (const g of [1, -1]) {
          const x1 = g * W * 0.5 * Math.cos(a1),
            y1 = W * 0.5 * Math.sin(a1),
            x2 = x1 + g * W * 0.62 * Math.cos(a2),
            y2 = y1 + W * 0.62 * Math.sin(a2),
            r = g * B * 0.09;
          pt(r, 0.02, B * 0.24);
          pt(x1, y1, B * 0.32);
          pt(r, 0.02, -B * 0.16);
          pt(x1, y1, B * 0.32);
          pt(x1, y1, -B * 0.1);
          pt(r, 0.02, -B * 0.16);
          pt(x1, y1, B * 0.32);
          pt(x2, y2, -B * 0.06);
          pt(x1, y1, -B * 0.1);
        }
      }
    this.pa.needsUpdate = true;
  },
  draw(T) {
    this.smoke(T);
    this.fly(T);
  }
};
