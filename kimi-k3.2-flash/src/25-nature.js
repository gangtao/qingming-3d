// 25-nature.js — 早春老柳（粗矮歪斜树干、放射细枝、稀疏垂枝）、枯枝杂树、松、田垄篱笆与芦苇

const TWIGS = { pos: [], col: [] };
function pushTwig(x0, y0, z0, x1, y1, z1, color, alpha = 1) {
  TWIGS.pos.push(x0, y0, z0, x1, y1, z1);
  const c = new THREE.Color(color);
  for (let k = 0; k < 2; k++) TWIGS.col.push(c.r, c.g, c.b);
}
function buildTwigLines(scene) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(TWIGS.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(TWIGS.col, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.88 }));
  m.frustumCulled = false; m.name = 'fine-twigs'; scene.add(m);
}

// 倾斜曲折的树干（分段圆台，带节疤凸起）
function addGnarlTrunk(batch, x, y, z, pts, r0, r1, color) {
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0, z0] = pts[i], [x1, y1, z1] = pts[i + 1];
    batch.cyl('matte', x + x0, y + y0, z + z0, x + x1, y + y1, z + z1, r0, r1, i % 2 ? color : PAL.barkLight, 7);
    total += r0;
  }
}

function addWillow(batch, x, z, scale = 1) {
  const _seedKeep = _seed; // 柳树内部枝叶细节消耗固定步数的随机序列，调枝叶不扰动全局布景种子
  const y0 = groundY(x, z);
  S.stats.trees++;
  const leanA = rr(0, TAU), leanR = rr(1.2, 3.0) * scale;
  const hTrunk = rr(4.2, 6.8) * scale;
  const r0 = rr(0.72, 1.05) * scale, r1 = r0 * 0.58;
  const p0 = [0, -0.2, 0], p1 = [Math.cos(leanA) * leanR * 0.35, hTrunk * 0.32, Math.sin(leanA) * leanR * 0.35];
  const p2 = [Math.cos(leanA) * leanR * 0.8, hTrunk * 0.7, Math.sin(leanA) * leanR * 0.8];
  const p3 = [Math.cos(leanA) * leanR, hTrunk, Math.sin(leanA) * leanR];
  addGnarlTrunk(batch, x, y0, z, [p0, p1, p2, p3], r0, r1, PAL.bark);
  // 根部紧贴地面的小根瘤（不悬空鼓包）
  batch.add(UNIT.sphere, matCompose(x, y0 + 0.12, z, 0, leanA, 0, r0 * 1.5, 0.55, r0 * 1.45), PAL.bark, 'matte');
  // 放射外展的老柳枝 + 茂密下垂的鹅黄嫩绿柳帘
  const nLimbs = ri(10, 14);
  const cx = x + p3[0], cy = y0 + p3[1], cz = z + p3[2];
  for (let i = 0; i < nLimbs; i++) {
    const a = i / nLimbs * TAU + rr(-0.2, 0.2);
    const spread = rr(4.2, 8.4) * scale, up = rr(5.8, 10.0) * scale;
    const mx = cx + Math.cos(a) * spread * 0.48, my = cy + up * 0.62, mz = cz + Math.sin(a) * spread * 0.48;
    const ex = cx + Math.cos(a) * spread, ey = cy + up * 0.86, ez = cz + Math.sin(a) * spread;
    batch.cyl('matte', cx + rr(-0.2, 0.2), cy - rr(0, 1.0), cz + rr(-0.2, 0.2), mx, my, mz, r1 * 0.26, 0.08 * scale, PAL.barkLight, 5);
    batch.cyl('matte', mx, my, mz, ex, ey, ez, 0.08 * scale, 0.035 * scale, PAL.twig, 4);
    // 细枝线 + 下垂柳条（新柳初绽，柔条密集成帘）
    for (let t = 0; t < 7; t++) {
      const tt = rr(0.12, 1), bx = lerp(cx, ex, tt), by = lerp(cy, ey, tt), bz = lerp(cz, ez, tt);
      const a2 = a + rr(-0.65, 0.65), l = rr(2.0, 4.4) * scale;
      const tx = bx + Math.cos(a2) * l, ty = by + rr(0.6, 2.4) * scale, tz = bz + Math.sin(a2) * l;
      pushTwig(bx, by, bz, tx, ty, tz, 0x86945a);
      for (let q = 0; q < 3; q++) {
        const u = q * 0.3 + rr(0.2, 0.45);
        const fx = lerp(bx, tx, u), fy = lerp(by, ty, u), fz = lerp(bz, tz, u);
        const drop = rr(3.4, 7.6) * scale, dx = rr(-1.6, 1.6), dz = rr(-1.6, 1.6);
        pushTwig(fx, fy, fz, fx + dx * 0.8, fy - drop, fz + dz * 0.8, 0x96a862);
        const wCol = pick([0x94ab63, 0xa5b975, 0x879c57, 0xb0c481, 0x9db36b]);
        pushWindStrip(fx, fy, fz, dx, -drop, dz, rr(0.28, 0.42), 0.5, wCol, 4);
      }
    }
  }
  addObCircle(x + p3[0] * 0.2, z + p3[2] * 0.2, Math.max(0.7, r0 * 0.85), 'tree');
  _seed = (_seedKeep + Math.imul(612, 0x6D2B79F5)) | 0;
}

function addBareTree(batch, x, z, scale = 1, kind = 'bare') {
  const y0 = groundY(x, z);
  S.stats.trees++;
  const h = rr(9, 15) * scale, r0 = rr(0.42, 0.78) * scale;
  const leanX = rr(-1.5, 1.5) * scale, leanZ = rr(-1.5, 1.5) * scale;
  const mid = [x + leanX * 0.5, y0 + h * 0.45, z + leanZ * 0.5];
  const top = [x + leanX, y0 + h * 0.72, z + leanZ];
  batch.cyl('matte', x, y0 - 0.2, z, mid[0], mid[1], mid[2], r0, r0 * 0.72, PAL.bark, 6);
  batch.cyl('matte', mid[0], mid[1], mid[2], top[0], top[1], top[2], r0 * 0.72, r0 * 0.42, PAL.barkLight, 6);
  if (kind === 'pine') {
    for (let b = 0; b < 7; b++) {
      const a = b * 0.9 + rr(-0.3, 0.3), bh = y0 + h * rr(0.42, 0.95);
      const bx = x + leanX * 0.7 + Math.cos(a) * rr(2.5, 5.2) * scale, bz = z + leanZ * 0.7 + Math.sin(a) * rr(2.5, 5.2) * scale;
      batch.cyl('matte', x + leanX * 0.6, bh - 0.8, z + leanZ * 0.6, bx, bh + 0.3, bz, 0.18 * scale, 0.07, PAL.bark, 5);
      for (let q = 0; q < 3; q++) {
        const ox = rr(-1.1, 1.1) * scale, oz = rr(-1.1, 1.1) * scale;
        batch.add(UNIT.sphere, matCompose(bx + ox, bh + 0.35 + rr(-0.1, 0.3), bz + oz, 0, a + q, 0, rr(1.5, 2.5) * scale, 0.62 * scale, rr(1.4, 2.3) * scale), q === 0 ? 0x4b5842 : (b % 2 ? PAL.pine : 0x5b694e), 'matte');
      }
    }
  } else {
    const nB = ri(5, 8);
    for (let b = 0; b < nB; b++) {
      const a = b / nB * TAU + rr(-0.35, 0.35), spread = rr(3.5, 6.8) * scale, up = rr(4.2, 8.0) * scale;
      const ex = top[0] + Math.cos(a) * spread, ey = y0 + h * 0.55 + up, ez = top[2] + Math.sin(a) * spread;
      batch.cyl('matte', top[0], y0 + h * rr(0.5, 0.72), top[2], ex, ey, ez, r0 * 0.36, 0.08 * scale, PAL.barkLight, 5);
      for (let k = 0; k < 5; k++) {
        const t = rr(0.3, 1), sx = lerp(top[0], ex, t), sy = lerp(y0 + h * 0.62, ey, t), sz = lerp(top[2], ez, t);
        const a2 = a + rr(-1.0, 1.0), l = rr(2, 4.5) * scale;
        const fx = sx + Math.cos(a2) * l, fy = sy + rr(1.2, 3.0) * scale, fz = sz + Math.sin(a2) * l;
        pushTwig(sx, sy, sz, fx, fy, fz, PAL.twig);
        for (let q = 0; q < 2; q++) {
          pushTwig(lerp(sx, fx, 0.5 + q * 0.3), lerp(sy, fy, 0.5 + q * 0.3), lerp(sz, fz, 0.5 + q * 0.3), fx + rr(-1.4, 1.4), fy + rr(0.4, 1.8), fz + rr(-1.4, 1.4), 0x6b5a46);
        }
      }
    }
  }
  addObCircle(x, z, Math.max(0.4, r0 * 0.85), 'tree');
}

function addReeds(batch, x, z, count = 10) {
  const y0 = groundY(x, z);
  for (let i = 0; i < count; i++) {
    const ox = rr(-1.2, 1.2), oz = rr(-1.2, 1.2), h = rr(1.2, 2.4);
    pushTwig(x + ox, y0, z + oz, x + ox + rr(-0.3, 0.3), y0 + h, z + oz + rr(-0.3, 0.3), 0x7f7751);
  }
}

function addBush(batch, x, z, r = 1.6) {
  const y0 = groundY(x, z);
  for (let k = 0; k < 4; k++) {
    batch.add(UNIT.sphere, matCompose(x + rr(-0.7, 0.7), y0 + r * 0.45, z + rr(-0.7, 0.7), 0, rr(0, 3), 0, r * rr(0.55, 0.85), r * rr(0.38, 0.58), r * rr(0.55, 0.85)), k % 2 ? 0x7b7d59 : 0x8b8760, 'matte');
  }
}

// 农田田垄与篱笆（郊野春耕地块）
function addField(batch, cx, cz, w, d, ry = 0) {
  // 贴地分段起伏的田垄色带（不悬空的薄土垄，颜色接近绢底田土）
  const rows = Math.floor(d / 1.9), segs = Math.max(4, Math.ceil(w / 5));
  for (let r = 0; r < rows; r++) {
    const lz = -d / 2 + (r + 0.5) * (d / rows);
    const col = r % 2 ? 0xa8946d : 0xb09d77, hw = 0.42;
    const pos = [], uv = [];
    for (let s = 0; s < segs; s++) {
      const lx0 = -w / 2 + w * s / segs, lx1 = -w / 2 + w * (s + 1) / segs;
      const [ax, az] = rotXZ(cx, cz, ry, lx0, lz - hw), [bx, bz] = rotXZ(cx, cz, ry, lx0, lz + hw);
      const [cx1, cz1] = rotXZ(cx, cz, ry, lx1, lz - hw), [dx1, dz1] = rotXZ(cx, cz, ry, lx1, lz + hw);
      const ya0 = groundY(ax, az) + 0.06, yb0 = groundY(bx, bz) + 0.06, ya1 = groundY(cx1, cz1) + 0.06, yb1 = groundY(dx1, dz1) + 0.06;
      pos.push(ax, ya0, az, bx, yb0, bz, cx1, ya1, cz1, bx, yb0, bz, dx1, yb1, dz1, cx1, ya1, cz1);
      for (let k = 0; k < 6; k++) uv.push(0, 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    batch.add(g, null, col, 'matte', 0.2);
  }
  // 田边篱笆
  for (const side of [-1, 1]) {
    for (let lx = -w / 2; lx <= w / 2; lx += 2.6) {
      const [px, pz] = rotXZ(cx, cz, ry, lx, side * (d / 2 + 0.8));
      const y0 = groundY(px, pz);
      batch.box('wood', px, y0 + 0.75, pz, 0.09, 1.5, 0.09, PAL.woodLight, ry);
      const [nx, nz] = rotXZ(cx, cz, ry, Math.min(w / 2, lx + 2.6), side * (d / 2 + 0.8));
      batch.cyl('wood', px, y0 + 1.2, pz, nx, groundY(nx, nz) + 1.2, nz, 0.04, 0.04, PAL.wood, 4);
    }
  }
}
