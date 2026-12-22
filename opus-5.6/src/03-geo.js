// ───────── 几何拼装器与着色器 ─────────
class Buf { constructor(C, n) { this.C = C; this.a = new C(n); this.n = 0; } need(k) { if (this.n + k > this.a.length) { const b = new this.C(max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b; } } done() { const r = this.a.slice(0, this.n); this.a = null; return r; } }
const NOE = 65535;
class Geo {
  constructor(skin = false, size = 1024) { this.p = new Buf(Float32Array, size * 3); this.nm = new Buf(Int8Array, size * 4); this.cl = new Buf(Uint8Array, size * 4); this.uv = new Buf(Float32Array, size * 2); this.ed = new Buf(Uint16Array, size * 4); this.la = new Buf(Uint8Array, size * 4); this.ix = new Buf(Uint32Array, size * 6); this.sk = skin ? new Buf(Uint8Array, size * 4) : null;
    this.nv = 0; this.M = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; this.st = []; this.c = [1, 1, 1]; this.L = 0; this.sw = 0; this.b = [0, 0, 0, 0]; this.ts = 1; this.jit = 0; this.flat = false; }
  // 变换：M 按列存 3×3 + 平移
  push() { this.st.push(this.M.slice()); return this; } pop() { this.M = this.st.pop(); return this; }
  mul(m) { const a = this.M, r = new Array(12); for (let c = 0; c < 4; c++) for (let i = 0; i < 3; i++) r[c * 3 + i] = a[i] * m[c * 3] + a[3 + i] * m[c * 3 + 1] + a[6 + i] * m[c * 3 + 2] + (c === 3 ? a[9 + i] : 0); this.M = r; return this; }
  tr(x, y, z) { return this.mul([1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z]); }
  ry(a) { const c = cos(a), s = sin(a); return this.mul([c, 0, -s, 0, 1, 0, s, 0, c, 0, 0, 0]); }
  rx(a) { const c = cos(a), s = sin(a); return this.mul([1, 0, 0, 0, c, s, 0, -s, c, 0, 0, 0]); }
  rz(a) { const c = cos(a), s = sin(a); return this.mul([c, s, 0, -s, c, 0, 0, 0, 1, 0, 0, 0]); }
  sc(x, y = x, z = x) { return this.mul([x, 0, 0, 0, y, 0, 0, 0, z, 0, 0, 0]); }
  pt(x, y, z) { const m = this.M; return [m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]]; }
  col(h, L, ts) { this.c = typeof h === 'number' ? hexRGB(h) : h; if (L !== undefined) this.L = L; if (ts !== undefined) this.ts = ts; return this; }
  v(x, y, z, nx, ny, nz, u, w, e0 = NOE, e1 = NOE, e2 = NOE, e3 = NOE, k = 1) { const m = this.M, P = this.p, N = this.nm, C = this.cl, UV = this.uv, E = this.ed, A = this.la; P.need(3); N.need(4); C.need(4); UV.need(2); E.need(4); A.need(4);
    P.a[P.n++] = m[0] * x + m[3] * y + m[6] * z + m[9]; P.a[P.n++] = m[1] * x + m[4] * y + m[7] * z + m[10]; P.a[P.n++] = m[2] * x + m[5] * y + m[8] * z + m[11];
    let a = m[0] * nx + m[3] * ny + m[6] * nz, b = m[1] * nx + m[4] * ny + m[7] * nz, c = m[2] * nx + m[5] * ny + m[8] * nz; const l = hypot(a, b, c) || 1; N.a[N.n++] = a / l * 127; N.a[N.n++] = b / l * 127; N.a[N.n++] = c / l * 127; N.a[N.n++] = 0;
    const q = 255 * k, cc = this.c; C.a[C.n++] = clamp(cc[0] * q, 0, 255); C.a[C.n++] = clamp(cc[1] * q, 0, 255); C.a[C.n++] = clamp(cc[2] * q, 0, 255); C.a[C.n++] = this.sw * 255;
    UV.a[UV.n++] = u; UV.a[UV.n++] = w; E.a[E.n++] = min(NOE, e0); E.a[E.n++] = min(NOE, e1); E.a[E.n++] = min(NOE, e2); E.a[E.n++] = min(NOE, e3); A.a[A.n++] = this.L; A.n += 3;
    if (this.sk) { const S = this.sk; S.need(4); S.a[S.n++] = this.b[0]; S.a[S.n++] = this.b[1]; S.a[S.n++] = this.b[2] * 255; S.a[S.n++] = this.b[3]; } return this.nv++; }
  tri3(a, b, c) { const I = this.ix; I.need(3); I.a[I.n++] = a; I.a[I.n++] = b; I.a[I.n++] = c; }
  // 四边形：a b c d 逆时针；uv 以米计
  quad(a, b, c, d, { uv, k0 = 1, k1 = 1, edge = true } = {}) { const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = d[0] - a[0], by = d[1] - a[1], bz = d[2] - a[2]; const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, w = hypot(ax, ay, az), h = hypot(bx, by, bz), s = this.ts, W = w * 1000, H = h * 1000, w2 = hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]) * 1000;
    const j = this.jit ? 1 + (hash2(this.nv, 7) - .5) * this.jit : 1; k0 *= j; k1 *= j; const e = edge ? 0 : NOE;
    const [u0, v0, u1, v1] = uv || [0, 0, w / s, h / s];
    const i = edge ? this.v(...a, nx, ny, nz, u0, v0, 0, W, 0, H, k0) : this.v(...a, nx, ny, nz, u0, v0, e, e, e, e, k0);
    if (edge) { this.v(...b, nx, ny, nz, u1, v0, W, 0, 0, H, k0); this.v(...c, nx, ny, nz, u1, v1, w2, 0, H, 0, k1); this.v(...d, nx, ny, nz, u0, v1, 0, w2, H, 0, k1); } else { this.v(...b, nx, ny, nz, u1, v0, e, e, e, e, k0); this.v(...c, nx, ny, nz, u1, v1, e, e, e, e, k1); this.v(...d, nx, ny, nz, u0, v1, e, e, e, e, k1); }
    this.tri3(i, i + 1, i + 2); this.tri3(i, i + 2, i + 3); return this; }
  tri(a, b, c, k = 1) { const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = c[0] - a[0], by = c[1] - a[1], bz = c[2] - a[2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, A = hypot(nx, ny, nz), s = this.ts, L = hypot(ax, ay, az), T0 = (ax * bx + ay * by + az * bz) / L; const ha = A / hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) * 1000, hb = A / hypot(bx, by, bz) * 1000, hc = A / L * 1000;
    const i = this.v(...a, nx, ny, nz, 0, 0, ha, 0, 0, NOE, k); this.v(...b, nx, ny, nz, L / s, 0, 0, hb, 0, NOE, k); this.v(...c, nx, ny, nz, T0 / s, A / L / s, 0, 0, hc, NOE, k); this.tri3(i, i + 1, i + 2); return this; }
  // 方盒：中心 x,z，底 y；k0 底部明度 k1 顶部明度
  box(x, y, z, sx, sy, sz, { k0 = 1, k1 = 1, bottom = false, top = true, edge = true } = {}) { const a = x - sx / 2, b = x + sx / 2, c = z - sz / 2, d = z + sz / 2, e = y + sy, o = { k0, k1, edge }, q = { k0: k1, k1, edge };
    this.quad([a, y, d], [b, y, d], [b, e, d], [a, e, d], o); this.quad([b, y, c], [a, y, c], [a, e, c], [b, e, c], o); this.quad([b, y, d], [b, y, c], [b, e, c], [b, e, d], o); this.quad([a, y, c], [a, y, d], [a, e, d], [a, e, c], o);
    if (top) this.quad([a, e, d], [b, e, d], [b, e, c], [a, e, c], q); if (bottom) this.quad([a, y, c], [b, y, c], [b, y, d], [a, y, d], { k0: k0 * .7, k1: k0 * .7, edge }); return this; }
  // 任意两点间的方木
  beam(a, b, w, h = w, o = {}) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = hypot(dx, dy, dz) || .001; const ux = dx / L, uy = dy / L, uz = dz / L; let sx = uz, sy = 0, sz = -ux; let sl = hypot(sx, sz); if (sl < .001) { sx = 1; sz = 0; sl = 1; } sx /= sl; sz /= sl; const vx = uy * sz - uz * sy, vy = uz * sx - ux * sz, vz = ux * sy - uy * sx;
    this.push().mul([sx, sy, sz, vx, vy, vz, ux, uy, uz, a[0], a[1], a[2]]); if (o.r) { this.cyl(0, 0, 0, w / 2, L, o.n || 5, { r1: o.r1 ?? w / 2, axis: 'z', caps: o.caps ?? true }); } else this.box(0, -h / 2, L / 2, w, h, L, { bottom: true, ...o }); return this.pop(); }
  // 圆柱（axis y 或 z）
  cyl(x, y, z, r, h, n = 8, { r1 = r, caps = true, axis = 'y', k0 = 1, k1 = 1, vs = 1 } = {}) { const s = this.ts, st = this.nv, sl = (r - r1) / h; for (let i = 0; i <= n; i++) { const a = i / n * TAU, c = cos(a), q = sin(a), u = i / n * max(1, round(TAU * max(r, r1) / s)); if (axis === 'y') { this.v(x + c * r, y, z - q * r, c, sl, -q, u, 0, NOE, NOE, NOE, NOE, k0); this.v(x + c * r1, y + h, z - q * r1, c, sl, -q, u, h / s * vs, NOE, NOE, NOE, NOE, k1); } else { this.v(x + c * r, y + q * r, z, c, q, sl, u, 0); this.v(x + c * r1, y + q * r1, z + h, c, q, sl, u, h / s * vs); } if (i) { const k = st + i * 2; this.tri3(k - 2, k, k + 1); this.tri3(k - 2, k + 1, k - 1); } }
    if (caps) { const cap = (yy, rr, up) => { if (rr < .004) return; const c0 = axis === 'y' ? this.v(x, y + yy, z, 0, up, 0, .5, .5, NOE, NOE, NOE, NOE, up > 0 ? k1 : k0) : this.v(x, y, z + yy, 0, 0, up, .5, .5); for (let i = 0; i <= n; i++) { const a = i / n * TAU, c = cos(a) * rr, q = sin(a) * rr; axis === 'y' ? this.v(x + c, y + yy, z - q, 0, up, 0, .5 + c / s, .5 + q / s, rr * 1000 * .02, NOE, NOE, NOE, up > 0 ? k1 : k0) : this.v(x + c, y + q, z + yy, 0, 0, up, .5 + c / s, .5 + q / s); if (i) up > 0 ? this.tri3(c0, c0 + i, c0 + i + 1) : this.tri3(c0, c0 + i + 1, c0 + i); } }; cap(h, r1, 1); cap(0, r, -1); } return this; }
  // 放样：rings = [{x,y,z,rx,rz}]，沿 y 或任意方向，n 边；平滑法线
  loft(R, n = 8, { cap0 = true, cap1 = true, a0 = 0, a1 = TAU, k } = {}) { const st = this.nv, m = R.length, full = abs(a1 - a0 - TAU) < 1e-6, s = this.ts, pts = R.map(r => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, sq = r.sq || 0; let c = cos(a), q = sin(a); if (sq) { const f = 1 / pow8(c, q, sq); c *= f; q *= f; } o.push([r.x + c * r.rx + (r.sx || 0) * q, r.y + (r.ty || 0) * q, r.z + q * r.rz]); } return o; }); let vv = 0;
    for (let j = 0; j < m; j++) { if (j) vv += hypot(R[j].x - R[j - 1].x, R[j].y - R[j - 1].y, R[j].z - R[j - 1].z); for (let i = 0; i <= n; i++) { const p = pts[j][i], pa = pts[j][i === 0 ? (full ? n - 1 : 0) : i - 1], pb = pts[j][i === n ? (full ? 1 : n) : i + 1], qa = pts[max(0, j - 1)][i], qb = pts[min(m - 1, j + 1)][i]; const ax = pb[0] - pa[0], ay = pb[1] - pa[1], az = pb[2] - pa[2], bx = qb[0] - qa[0], by = qb[1] - qa[1], bz = qb[2] - qa[2]; let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax; if (hypot(nx, ny, nz) < 1e-9) { nx = p[0] - R[j].x; ny = .001; nz = p[2] - R[j].z; } this.v(p[0], p[1], p[2], nx, ny, nz, i / n * max(1, round(TAU * max(R[j].rx, R[j].rz) / s)), vv / s, NOE, NOE, NOE, NOE, (R[j].k ?? 1) * (k ? k(i / n, j) : 1)); } }
    const w = n + 1; for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = st + j * w + i, b = a + 1, c = a + w, d = c + 1; this.tri3(a, c, b); this.tri3(b, c, d); }
    const cap = (j, f) => { const r = R[j], nb = R[f > 0 ? j - 1 : j + 1]; const dx = r.x - nb.x, dy = r.y - nb.y, dz = r.z - nb.z, c0 = this.v(r.x, r.y, r.z, dx, dy, dz, .5, .5, NOE, NOE, NOE, NOE, r.k ?? 1); for (let i = 0; i <= n; i++) { this.v(...pts[j][i], dx, dy, dz, .5, .5, NOE, NOE, NOE, NOE, r.k ?? 1); if (i) f > 0 ? this.tri3(c0, c0 + i + 1, c0 + i) : this.tri3(c0, c0 + i, c0 + i + 1); } }; if (cap0) cap(0, -1); if (cap1) cap(m - 1, 1); return this; }
  ball(x, y, z, rx, ry = rx, rz = rx, n = 8, m = 5, { v0 = 0, v1 = 1, k0 = 1, k1 = 1 } = {}) { const st = this.nv; for (let j = 0; j <= m; j++) { const t = lerp(v0, v1, j / m) * PI, q = sin(t), c = -cos(t); for (let i = 0; i <= n; i++) { const a = i / n * TAU, ca = cos(a) * q, sa = sin(a) * q; this.v(x + ca * rx, y + c * ry, z + sa * rz, ca / rx, c / ry, sa / rz, i / n * 2, j / m, NOE, NOE, NOE, NOE, lerp(k0, k1, j / m)); if (i && j) { const w = n + 1, d = st + j * w + i, b = d - w; this.tri3(b - 1, d - 1, d); this.tri3(b - 1, d, b); } } } return this; }
  // 参数曲面 f(u,v)->[x,y,z]
  sheet(f, nu, nv, { us = 1, vs = 1, k, edge = false, skip, uvf } = {}) { const st = this.nv, e = 1e-3, P0 = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P0.push(f(i / nu, j / nv)); const w = nu + 1; let Lu = 0, Lv = 0; const mid = floor(nv / 2) * w; for (let i = 0; i < nu; i++) Lu += hypot(...[0, 1, 2].map(q => P0[i + 1][q] - P0[i][q])); for (let j = 0; j < nv; j++) { const a = P0[j * w], b = P0[(j + 1) * w]; Lv += hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); }
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = P0[j * w + i], a = P0[j * w + max(0, i - 1)], b = P0[j * w + min(nu, i + 1)], c = P0[max(0, j - 1) * w + i], d = P0[min(nv, j + 1) * w + i]; const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = d[0] - c[0], by = d[1] - c[1], bz = d[2] - c[2]; const u = i / nu, v = j / nv; if (uvf) { const q = uvf(p, u, v); this.v(...p, ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx, q[0], q[1], NOE, NOE, NOE, NOE, k ? k(u, v) : 1); continue; } edge ? this.v(...p, ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx, u * us, v * vs, u * Lu * 1000, (1 - u) * Lu * 1000, v * Lv * 1000, (1 - v) * Lv * 1000, k ? k(u, v) : 1) : this.v(...p, ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx, u * us, v * vs, NOE, NOE, NOE, NOE, k ? k(u, v) : 1); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (skip && skip(i, j)) continue; const a = st + j * w + i; this.tri3(a, a + 1, a + w + 1); this.tri3(a, a + w + 1, a + w); } return this; }
  // 招牌面（写字的四边形）
  sign(s, a, b, c, d) { const L = this.L, q = this.c; this.L = T.SIGN; this.c = [1, 1, 1]; this.quad(a, b, c, d, { uv: s.uv, edge: false }); this.L = L; this.c = q; return this; }
  // 双面木牌：中心 x,z，底 y，朝 +z
  board(s, x, y, z, w, h, frame = 0x5a4430, t = .06) { this.col(frame, T.WOOD); this.box(x, y, z, w + .08, h + .08, t); this.sign(s, [x - w / 2, y + .04, z + t / 2 + .012], [x + w / 2, y + .04, z + t / 2 + .012], [x + w / 2, y + .04 + h, z + t / 2 + .012], [x - w / 2, y + .04 + h, z + t / 2 + .012]); this.sign(s, [x + w / 2, y + .04, z - t / 2 - .012], [x - w / 2, y + .04, z - t / 2 - .012], [x - w / 2, y + .04 + h, z - t / 2 - .012], [x + w / 2, y + .04 + h, z - t / 2 - .012]); return this; }
  build() { const g = new THREE.BufferGeometry(), A = (b, n, norm) => { const at = new THREE.BufferAttribute(b.done(), n, norm); at.onUpload(function () { this.array = null; }); return at; }; this.tris = this.ix.n / 3; this.verts = this.nv;
    const pa = this.p.a, box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < this.p.n; i += 3) for (let k = 0; k < 3; k++) { const q = pa[i + k]; if (q < box[k]) box[k] = q; if (q > box[k + 3]) box[k + 3] = q; }
    g.setAttribute('position', A(this.p, 3)); g.setAttribute('normal', A(this.nm, 4, true)); g.setAttribute('aCol', A(this.cl, 4, true)); g.setAttribute('uv', A(this.uv, 2)); g.setAttribute('aEdge', A(this.ed, 4)); g.setAttribute('aLay', A(this.la, 4)); if (this.sk) g.setAttribute('aSkin', A(this.sk, 4)); const ia = this.ix.done(); g.setIndex(new THREE.BufferAttribute(this.nv < 65536 ? new Uint16Array(ia) : ia, 1)); g.index.onUpload(function () { this.array = null; });
    g.boundingBox = new THREE.Box3(new THREE.Vector3(...box.slice(0, 3)), new THREE.Vector3(...box.slice(3))); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); g.userData = { tris: this.tris, verts: this.verts }; return g; }
}
const pow8 = (c, s, q) => Math.pow(Math.pow(abs(c), q) + Math.pow(abs(s), q), 1 / q);

// ───────── 着色器 ─────────
const SUN = new THREE.Vector3(-.44, .78, .45).normalize();
const PAPER = [0.757, 0.655, 0.478];
const UNI = {      // 全体材质共用的 uniform
  uTex: { value: null }, uSign: { value: null }, uShadow: { value: null }, uShadowM: { value: new THREE.Matrix4() }, uShadowOn: { value: 0 }, uShadowPx: { value: new THREE.Vector2(1 / 8192, 1 / 2048) },
  uTime: { value: 0 }, uSun: { value: SUN }, uPaper: { value: new THREE.Vector3(...PAPER) }, uFocus: { value: 60 }, uCam: { value: new THREE.Vector3() }, uCut: { value: 0 }, uHi: { value: 0 }, uFwd: { value: new THREE.Vector3(0, 0, -1) }, uRes: { value: new THREE.Vector2(1, 1) }, uPx: { value: .001 }, uB: { value: new THREE.Vector4(BX, BZ0, BZ1, 0) }, uDepth: { value: 0 },
};
const GL_COMMON = `
uniform vec3 uSun,uPaper,uCam,uFwd; uniform vec4 uB; uniform float uFocus,uTime,uCut,uHi,uShadowOn,uDepth; uniform vec2 uRes,uShadowPx; uniform mat4 uShadowM; uniform highp sampler2D uShadow; uniform highp sampler2DArray uTex;
float silkEdge(vec3 w){ float n=sin(w.x*.31+w.z*.17)*1.4+sin(w.x*.83-w.z*.6)*.8+sin(w.z*.45)*1.2; float a=smoothstep(uB.x-9.,uB.x+1.,abs(w.x)+n); float b=smoothstep(uB.z-7.,uB.z+3.,w.z+n); float c=smoothstep(uB.y+9.,uB.y-3.,w.z+n); return 1.-(1.-a)*(1.-b)*(1.-c); }
float shade(vec3 w,vec3 n){ if(uShadowOn<.5) return 1.; vec4 q=uShadowM*vec4(w+n*.09+uSun*.05,1.); vec3 s=q.xyz*.5+.5; if(s.x<0.||s.x>1.||s.y<0.||s.y>1.) return 1.; float z=s.z-.0007; vec2 t=s.xy/uShadowPx-.5; vec2 f=fract(t),b=(floor(t)+.5)*uShadowPx; float r=0.; for(int j=-1;j<=2;j++) for(int i=-1;i<=2;i++){ vec2 o=vec2(float(i),float(j)); vec2 k=max(vec2(0.),1.-abs(o-f)*.5); r+=step(z,texture2D(uShadow,b+o*uShadowPx).r)*k.x*k.y; } return r*.25; }
vec3 lit(vec3 base,vec3 n,vec3 w,float sh){ float d=dot(n,uSun); float amb=.64+.17*n.y; vec3 A=vec3(.98,.97,1.0)*amb; vec3 S=vec3(1.03,.94,.76)*max(0.,d*.92+.08)*sh*.56; return base*(A+S); }
vec3 finish(vec3 c,vec3 w){ float dist=length(w-uCam); float hz=1.-exp(-max(0.,dist-uFocus*1.25)*.0052); float g=dot(c,vec3(.32,.5,.18)); vec3 silk=uPaper*(g*1.62); c=mix(c,silk,.3); vec3 wv=texture(uTex,vec3(gl_FragCoord.xy/uRes.y*3.4,0.)).rgb; c*=.9+.115*wv.r; c=mix(c,uPaper,clamp(hz*.72,0.,.72)); return mix(c,uPaper*(.925+.08*wv.r),silkEdge(w)); }
`;
const V_STATIC = `
attribute vec4 aCol,aEdge,aLay; varying vec4 vCol,vEdge; varying vec3 vN,vW; varying vec2 vUv; varying float vLay; uniform float uTime;
#ifdef SKIN
attribute vec4 aSkin; attribute float iBase; attribute vec3 iA,iB; uniform highp sampler2D uBones; uniform float uBW;
mat4 bone(float b){ int i=int(iBase+b*3.+.5); int W=int(uBW); ivec2 q=ivec2(i%W,i/W); vec4 a=texelFetch(uBones,q,0),c=texelFetch(uBones,q+ivec2(1,0),0),d=texelFetch(uBones,q+ivec2(2,0),0); return transpose(mat4(a,c,d,vec4(0,0,0,1))); }
#endif
void main(){ vec3 p=position,n=normal; vCol=aCol; vEdge=aEdge*.001; vUv=uv; vLay=aLay.x;
#ifdef SKIN
 mat4 m=bone(aSkin.x); if(aSkin.z>0.) m=m*(1.-aSkin.z/255.)+bone(aSkin.y)*(aSkin.z/255.); vec4 w=m*vec4(p,1.); n=normalize(mat3(m)*n); float cm=aSkin.w; if(cm>.5&&cm<1.5) vCol.rgb*=iA*1.25; else if(cm>1.5) vCol.rgb*=iB*1.25; vCol.a=0.;
#else
 vec4 w=modelMatrix*vec4(p,1.); n=mat3(modelMatrix)*n; if(aCol.a>0.){ float s=aCol.a; float a=uTime*2.3+w.x*1.1+w.z*.9; w.x+=(sin(a+w.y*1.7)*.16+.06)*s; w.z+=sin(a*.83+w.y*2.1)*.2*s; }
#endif
 vN=n; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const F_STATIC = GL_COMMON + `
varying vec4 vCol,vEdge; varying vec3 vN,vW; varying vec2 vUv; varying float vLay; uniform sampler2D uSign;
void main(){ if(uDepth>.5){ gl_FragColor=vec4(1.); return; }
 vec3 V=normalize(uCam-vW); vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n;
#ifndef SKIN
 if(uCut>0.||uFocus<60.){ float d=dot(vW-uCam,uFwd)/uFocus; float h=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))); if(d+(h-.5)*.012<max(uCut,.34*(1.-smoothstep(30.,60.,uFocus)))||(d<uHi&&vW.y>uCam.y+uFwd.y*uFocus+1.5)) discard; }
#endif
 vec3 base; if(vLay>30.) base=texture2D(uSign,vUv).rgb; else base=vCol.rgb*texture(uTex,vec3(vUv,floor(vLay+.5))).rgb*1.12;
 vec4 fw=fwidth(vEdge)+1e-5; vec4 e=vEdge; float px=1e3; vec4 q=e/fw; float ln=min(min(q.x,q.y),min(q.z,q.w)); float sz=min(vEdge.x+vEdge.y<64.?(vEdge.x+vEdge.y)/max(fw.x,fw.y):1e3, vEdge.z+vEdge.w<64.?(vEdge.z+vEdge.w)/max(fw.z,fw.w):1e3); float wd=max(.45,.009/max(max(fw.x,fw.y),1e-4)); float ink=(1.-smoothstep(wd,wd+1.,ln))*smoothstep(2.5,11.,sz)*step(.0005,sz);
#ifdef SKIN
 float rim=1.-abs(dot(n,V)); float dist=length(vW-uCam); base*=mix(1.,.42,smoothstep(.62,.98,rim)*(1.-smoothstep(40.,140.,dist)*.6));
#endif
 float sh=shade(vW,n); vec3 c=lit(base,n,vW,sh); c=mix(c,vec3(.17,.125,.085),ink*.62); gl_FragColor=vec4(finish(c,vW),1.); }`;
const V_TREE = `
attribute vec4 aCol,aRib,aLay; attribute vec4 iPos,iRot; varying vec3 vCol,vN,vW; varying vec2 vUv; varying float vLay; uniform float uTime,uPx; uniform vec3 uCam,uSun; uniform float uDepth;
void main(){ float c=iRot.x,s=iRot.y,k=iRot.z; vec3 p=position*k; vec3 q=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c); float sw=aCol.a; vec3 w=q+iPos.xyz; float t=uTime+iPos.w*7.; w.x+=sin(t*1.1+position.y*.7)*sw*sw*.22+sin(t*2.7+position.x*2.+position.z)*sw*sw*.1; w.z+=sin(t*.9+position.x*.8)*sw*sw*.16; vec3 n=normal; n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);
 vCol=aCol.rgb*(.86+.28*iPos.w); if(aRib.w!=0.){ vec3 d=aRib.xyz; d=vec3(d.x*c+d.z*s,d.y,-d.x*s+d.z*c); vec3 V=uDepth>.5?uSun:normalize(uCam-w); vec3 sd=normalize(cross(d,V)+1e-5); float hw=aRib.w*k; float mn=uDepth>.5?.028:uPx*length(uCam-w)*.42; float r=min(1.,abs(hw)/mn); w+=sd*sign(hw)*max(abs(hw),mn); n=normalize(V+vec3(0.,.6,0.)); vCol=mix(vec3(.62,.53,.375),vCol,clamp(r*1.12,0.,1.)); }
 vN=n; vW=w; vUv=uv; vLay=aLay.x; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const F_TREE = GL_COMMON + `varying vec3 vCol,vN,vW; varying vec2 vUv; varying float vLay;
void main(){ if(uDepth>.5){ gl_FragColor=vec4(1.); return; } if(uCut>0.||uFocus<60.){ float d=dot(vW-uCam,uFwd)/uFocus; float h=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))); if(d+(h-.5)*.012<max(uCut,.55*(1.-smoothstep(30.,60.,uFocus)))||(d<uHi&&vW.y>uCam.y+uFwd.y*uFocus+1.5)) discard; }
 vec3 n=normalize(vN); vec3 b=vCol*texture(uTex,vec3(vUv,floor(vLay+.5))).rgb*1.12; vec3 V=normalize(uCam-vW); if(vLay>.5) b*=mix(1.,.5,smoothstep(.6,1.,1.-abs(dot(n,V)))); vec3 c=lit(b,n,vW,vLay>.5?shade(vW,n):1.); gl_FragColor=vec4(finish(c,vW),1.); }`;
const V_GROUND = `attribute vec3 aC; varying vec3 vN,vW,vC; void main(){ vN=normal; vW=position; vC=aC; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
const F_GROUND = GL_COMMON + `uniform sampler2D uPaint; uniform vec4 uPR; varying vec3 vN,vW,vC;
void main(){ if(uDepth>.5){ gl_FragColor=vec4(1.); return; } vec3 n=normalize(vN); vec2 uv=(vW.xz-uPR.xy)/uPR.zw; vec3 p=texture2D(uPaint,vec2(uv.x,uv.y)).rgb; float near=1.-smoothstep(25.,110.,length(vW-uCam)); vec3 t1=texture(uTex,vec3(vW.xz*.21,12.)).rgb,t2=texture(uTex,vec3(vW.zx*.77+3.,12.)).rgb; vec3 b=p*vC*vec3(.84,.85,.88)*mix(vec3(.93),t1*t2*1.16,.35+.55*near); float sl=smoothstep(.93,.6,n.y); b=mix(b,b*vec3(.74,.70,.66)*(.8+.4*t2.r),sl); b=mix(b,b*vec3(.6,.6,.58),smoothstep(-.9,-1.75,vW.y)); gl_FragColor=vec4(finish(lit(b,n,vW,shade(vW,n)),vW),1.); }`;
const V_WATER = `attribute vec2 aFlow; varying vec2 vF; varying vec3 vW; void main(){ vF=aFlow; vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
const F_WATER = GL_COMMON + `varying vec2 vF; varying vec3 vW; uniform float uWT;
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float waves(vec2 f,float freq,float t){ float a=ns(vec2(f.x*.32+t*.22,f.y*.55))*2.6+ns(vec2(f.x*.9+t*.4,f.y*1.4))*.9+sin(f.x*.55+t*.5+f.y*.4)*.25; float q=f.y*freq+a*freq*.42; float d=abs(fract(q)-.5); float w=fwidth(q); float gate=smoothstep(.36,.6,ns(vec2(f.x*.42+t*.25,floor(q)*1.7+3.))); return (1.-smoothstep(.012+w*.3,.022+w*1.2,d))*gate*(1.-smoothstep(.25,.75,w)); }
void main(){ if(uDepth>.5) discard; float t=uWT; vec3 V=normalize(uCam-vW); vec2 f=vF; float big=ns(f*vec2(.06,.16)+vec2(t*.03,0.)); float fr=pow(1.-max(0.,V.y),3.); vec3 c=mix(vec3(.60,.525,.385),vec3(.70,.61,.445),big); c=mix(c,vec3(.77,.685,.52),fr*.55); float l=waves(f,1.15,t)*.85+waves(f+vec2(31.,17.),2.7,t*1.15)*.5*(1.-smoothstep(18.,70.,length(vW-uCam))); c=mix(c,vec3(.29,.225,.15),clamp(l,0.,1.)*.62); float rip=sin(f.x*3.1+t*1.7+ns(f)*6.)*sin(f.y*4.3-t*.6); vec3 n=normalize(vec3(rip*.05,1.,rip*.04)); float sh=shade(vW,vec3(0,1,0)); c*=mix(.80,1.,sh); float sp=pow(max(0.,dot(reflect(-V,n),uSun)),60.); c+=vec3(1.,.9,.65)*sp*.12*sh; gl_FragColor=vec4(finish(c,vW),1.); }`;
const mkMat = (v, f, extra = {}, defs = {}) => new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: { ...UNI, ...extra }, defines: defs, side: THREE.DoubleSide, extensions: { derivatives: true } });
