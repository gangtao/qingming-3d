// 20-arch.js — 房屋、二层酒楼与平座栏杆、彩楼欢门、店招幌子、摊子、大伞、茶桌与院落

// 统一局部坐标 -> 世界坐标（与 addObBox 逆变换一致）
function rotXZ(cx, cz, ry, lx, lz) {
  const c = Math.cos(ry), s = Math.sin(ry);
  return [cx + lx * c + lz * s, cz - lx * s + lz * c];
}
function localBox(batch, bucket, cx, yBase, cz, ry, lx, ly, lz, sx, sy, sz, color, dRy = 0, rz = 0) {
  const [wx, wz] = rotXZ(cx, cz, ry, lx, lz);
  batch.box(bucket, wx, yBase + ly, wz, sx, sy, sz, color, ry + dRy, 0, rz);
}
function localCyl(batch, bucket, cx, yBase, cz, ry, x1, y1, z1, x2, y2, z2, r1, r2, color, seg = 6) {
  const [wx1, wz1] = rotXZ(cx, cz, ry, x1, z1), [wx2, wz2] = rotXZ(cx, cz, ry, x2, z2);
  batch.cyl(bucket, wx1, yBase + y1, wz1, wx2, yBase + y2, wz2, r1, r2, color, seg);
}

function addSignBoard(batch, x, y, z, id, ry, scale = 1) {
  const cell = S.signCells[id];
  if (!cell) return;
  const aspect = cell.w / cell.h;
  const h = (cell.h === 112 ? 1.65 : 6.2) * scale, w = h * aspect;
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, lerp(cell.u0, cell.u1, uv.getX(i)), lerp(cell.v0, cell.v1, uv.getY(i)));
  }
  // 正面字牌贴在木框外表面之前（离框面 0.03，避免被木框盖住）
  const nx = Math.sin(ry), nz = Math.cos(ry);
  batch.add(g, matCompose(x + nx * 0.10, y, z + nz * 0.10, 0, ry, 0, 1, 1, 1), 0xffffff, 'sign', 1, true);
  // 木框与背板（居中厚度 0.14，正面在 +0.07，字牌在 +0.10）
  batch.box('wood', x, y, z, w + 0.22, h + 0.22, 0.14, PAL.timberDark, ry);
  // 背面也挂一块正向可读的字牌（吊挂招牌两面可见）
  const g2 = g.clone();
  batch.add(g2, matCompose(x - nx * 0.10, y, z - nz * 0.10, 0, ry + Math.PI, 0, 1, 1, 1), 0xffffff, 'sign', 1, true);
  // 顶部挑出的招牌横杆
  batch.cyl('wood', x, y + h / 2 + 0.25, z, x + Math.sin(ry) * 0.4, y + h / 2 + 0.25, z + Math.cos(ry) * 0.4, 0.08, 0.08, PAL.timber, 5);
}

// 竖招牌（挂在出挑的木杆上，向街面伸出）
function addHangingSign(batch, cx, y0, cz, ry, lx, lz, h, id, scale = 1) {
  const [px, pz] = rotXZ(cx, cz, ry, lx, lz);
  batch.cyl('wood', px, y0, pz, px, y0 + h, pz, 0.13, 0.11, PAL.timberDark, 6);
  const cell = S.signCells[id];
  const bh = (cell && cell.h === 256 ? 6.0 : 4.5) * scale, bw = bh * (cell ? cell.w / cell.h : 0.25);
  // 挑杆沿局部 X 或 Z 朝街心伸
  const dir = (lx >= 0 ? 1 : -1);
  localCyl(batch, 'wood', cx, y0, cz, ry, lx, h - 0.3, lz, lx + dir * 2.4, h - 0.3, lz, 0.08, 0.07, PAL.wood, 5);
  const [sx, sz] = rotXZ(cx, cz, ry, lx + dir * 1.35, lz);
  addSignBoard(batch, sx, y0 + h - 0.6 - bh / 2, sz, id, ry + Math.PI / 2, scale);
}

function addFlagPole(batch, x, z, poleH, color, w = 1.7, h = 4.8) {
  const y0 = groundY(x, z);
  batch.cyl('wood', x, y0, z, x, y0 + poleH, z, 0.12, 0.07, PAL.woodLight, 6);
  batch.cyl('wood', x, y0 + poleH - 0.4, z, x + 1.2, y0 + poleH - 0.4, z, 0.06, 0.05, PAL.wood, 5);
  // 旗布在风里摆动
  pushWindStrip(x + 0.15, y0 + poleH - 0.55, z, 0, -h, 0, w, 0.85, color, 6);
  pushWindStrip(x + 1.05, y0 + poleH - 0.55, z + 0.04, 0, -h * 0.85, 0, w * 0.22, 0.9, PAL.cream, 5);
  addObCircle(x, z, 0.28, 'pole');
}

// 彩楼欢门：原画中十千脚店与孙羊正店门前高耸的竹木彩楼、欢门彩绸
function addHuaLou(batch, cx, y0, cz, ry, lx, lz, towerH, signId) {
  const [wx, wz] = rotXZ(cx, cz, ry, lx, lz);
  const yBase = y0 || groundY(wx, wz);
  const s = 3.1;
  // 四根主立柱与多层横枋、斜撑（脚手架）
  for (const ox of [-s / 2, s / 2]) for (const oz of [-s / 2, s / 2]) {
    const [px, pz] = rotXZ(wx, wz, ry, ox, oz);
    batch.cyl('wood', px, yBase, pz, px, yBase + towerH, pz, 0.14, 0.11, PAL.wood, 6);
  }
  const tiers = 5;
  for (let t = 0; t <= tiers; t++) {
    const y = yBase + t * towerH / tiers;
    for (const side of [-1, 1]) {
      localCyl(batch, 'wood', wx, yBase, wz, ry, -s / 2 - 0.2, y - yBase, side * s / 2, s / 2 + 0.2, y - yBase, side * s / 2, 0.08, 0.08, PAL.woodLight, 5);
      localCyl(batch, 'wood', wx, yBase, wz, ry, side * s / 2, y - yBase, -s / 2 - 0.2, side * s / 2, y - yBase, s / 2 + 0.2, 0.08, 0.08, PAL.woodLight, 5);
    }
    if (t < tiers) {
      localCyl(batch, 'wood', wx, yBase, wz, ry, -s / 2, y - yBase, s / 2 + 0.05, s / 2, y + towerH / tiers - yBase, s / 2 + 0.05, 0.055, 0.055, PAL.wood, 4);
      localCyl(batch, 'wood', wx, yBase, wz, ry, s / 2 + 0.05, y - yBase, -s / 2, s / 2 + 0.05, y + towerH / tiers - yBase, s / 2, 0.055, 0.055, PAL.wood, 4);
    }
  }
  // 顶部小瓦顶与翘起的竹木尖角（原画脚手架顶端林立的细杆）
  addCurvedRoof(batch, wx, yBase + towerH, wz, s + 0.4, s + 0.4, 1.8, 1.1, true, false, ry, false);
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * TAU, r = s * 0.48;
    localCyl(batch, 'wood', wx, yBase, wz, ry, Math.cos(a) * r, towerH + 0.5, Math.sin(a) * r, Math.cos(a) * r * 0.65, towerH + rr(3.2, 5.6), Math.sin(a) * r * 0.65, 0.055, 0.03, PAL.woodLight, 4);
  }
  // 彩楼彩绸与竖幌
  const silkCols = [PAL.red, PAL.ochre, PAL.cream, PAL.teal, PAL.redDark];
  for (let i = 0; i < 6; i++) {
    const lx0 = -s * 0.42 + i * (s * 0.84 / 5);
    pushWindStrip(...(() => { const [px, pz] = rotXZ(wx, wz, ry, lx0, s / 2 + 0.1); return [px, yBase + towerH - 0.4, pz]; })(),
      Math.sin(ry) * 0.25, -rr(5.5, towerH * 0.62), Math.cos(ry) * 0.25, 0.42, 0.65, silkCols[i % silkCols.length], 6);
  }
  if (signId) addSignBoard(batch, ...(() => { const [px, pz] = rotXZ(wx, wz, ry, 0, s / 2 + 0.45); return [px, yBase + towerH * 0.56, pz]; })(), signId, ry, 1.05);
  addObBox(wx, wz, s / 2 + 0.2, s / 2 + 0.2, ry, 'stall');
}

// 人物茶具/酒瓶/碗碟等小物件
function addJar(batch, x, y, z, scale, color = 0x6e4f36) {
  const g = new THREE.SphereGeometry(0.5 * scale, 8, 6);
  batch.add(g, matCompose(x, y + 0.45 * scale, z, 0, 0, 0, 1, 1.05, 1), color, 'matte', 0.3);
  batch.cyl('matte', x, y + 0.85 * scale, z, x, y + 1.12 * scale, z, 0.22 * scale, 0.2 * scale, color, 6);
}

function buildHouse(batch, o) {
  const { x, z, w, d, stories = 1, ry = 0, roof = 'tile', hip = true, sign = null, shop = false, restaurant = false, huamen = false, balcony = true, signScale = 1 } = o;
  const thatch = roof === 'thatch';
  const y0 = groundY(x, z), plH = thatch ? 0.38 : 0.62;
  const wallCol = o.wallColor || (thatch ? 0xc2ad86 : (rnd() < 0.4 ? PAL.plasterWarm : PAL.plaster));
  const timberCol = o.redWood ? PAL.redDark : PAL.timber;
  const bucket = thatch ? 'thatch' : 'roof';
  S.stats.buildings++;

  // 台基与正面台阶
  localBox(batch, 'brick', x, y0, z, ry, 0, plH / 2, 0, w + 1.1, plH, d + 1.1, PAL.stone);
  for (let s = 0; s < 3; s++) {
    localBox(batch, 'brick', x, y0, z, ry, 0, plH * (s + 0.5) / 3, d / 2 + 0.65 + (2 - s) * 0.42, Math.min(4.6, w * 0.34), plH / 3, 0.45, PAL.stoneDark);
  }

  const H1 = stories === 2 ? 5.4 : (thatch ? 4.0 : 4.5);
  // 柱子（带柱础）、额枋
  const bays = Math.max(3, Math.round(w / 3.4));
  for (let i = 0; i <= bays; i++) {
    const lx = -w / 2 + w * i / bays;
    for (const lz of [-d / 2, d / 2]) {
      const [px, pz] = rotXZ(x, z, ry, lx, lz);
      batch.cyl('brick', px, y0 + plH, pz, px, y0 + plH + 0.25, pz, 0.36, 0.34, PAL.stone, 8);
      batch.cyl('wood', px, y0 + plH + 0.2, pz, px, y0 + plH + H1, pz, 0.24, 0.21, timberCol, 7);
    }
  }
  // 山墙与后墙抹灰（前檐铺板门/格扇）
  localBox(batch, 'matte', x, y0 + plH, z, ry, 0, H1 / 2, -d / 2 + 0.15, w - 0.4, H1 - 0.25, 0.3, wallCol);
  for (const s of [-1, 1]) localBox(batch, 'matte', x, y0 + plH, z, ry, s * (w / 2 - 0.15), H1 / 2, 0, 0.3, H1 - 0.25, d - 0.4, wallCol);
  // 前立面：若开店铺则留出敞口柜台，其余做格子门窗
  const bayW = w / bays;
  for (let i = 0; i < bays; i++) {
    const lx = -w / 2 + (i + 0.5) * bayW;
    const [bx, bz] = rotXZ(x, z, ry, lx, d / 2 - 0.05);
    const isDoor = (i === Math.floor(bays / 2));
    if (shop && !isDoor) {
      // 铺板门：半墙 + 柜台 + 上方叠起的铺板
      localBox(batch, 'wood', x, y0 + plH, z, ry, lx, 0.7, d / 2 - 0.05, bayW - 0.3, 1.4, 0.2, PAL.plank);
      localBox(batch, 'wood', x, y0 + plH, z, ry, lx, 1.55, d / 2 + 0.35, bayW - 0.4, 0.22, 0.95, PAL.woodLight);
      for (let k = 0; k < 4; k++) localBox(batch, 'wood', x, y0 + plH, z, ry, lx - bayW * 0.36 + k * bayW * 0.24, H1 - 1.05, d / 2 + 0.18, bayW * 0.22, 1.7, 0.08, PAL.wood, 0);
      // 柜台上摆放货物（罐、匣、布卷）
      for (let g = 0; g < 3; g++) {
        const [gx, gz] = rotXZ(x, z, ry, lx - bayW * 0.25 + g * bayW * 0.25, d / 2 + 0.35);
        if (restaurant || sign === 'cha') addJar(batch, gx, y0 + plH + 1.66, gz, 0.62, g % 2 ? 0x6d4f37 : 0x7d6548);
        else localBox(batch, 'matte', x, y0 + plH, z, ry, lx - bayW * 0.25 + g * bayW * 0.25, 2.0, d / 2 + 0.35, 0.55, 0.55, 0.55, [0x8a6f52, 0x65706b, 0x8b5b49][g]);
      }
    } else {
      addLatticeWall(batch, bx, y0 + plH + 0.05, bz, bayW - 0.28, H1 - 0.65, ry);
    }
  }
  // 檐口额枋与斗拱
  localBox(batch, 'wood', x, y0 + plH, z, ry, 0, H1 - 0.2, d / 2, w + 0.5, 0.38, 0.42, timberCol);
  localBox(batch, 'wood', x, y0 + plH, z, ry, 0, H1 - 0.2, -d / 2, w + 0.5, 0.38, 0.42, timberCol);
  for (let i = 0; i <= bays; i++) {
    const [px, pz] = rotXZ(x, z, ry, -w / 2 + w * i / bays, d / 2);
    addBracketSet(batch, px, y0 + plH + H1 - 0.05, pz);
  }

  if (stories === 1) {
    const rh = thatch ? 3.4 : 4.2;
    addCurvedRoof(batch, x, y0 + plH + H1, z, w, d, rh, thatch ? 1.8 : 2.1, hip, !thatch && (w > 9 || restaurant || shop), ry, thatch);
  } else {
    // 一层腰檐 + 二层平座栏杆 + 二层身 + 大屋顶
    addCurvedRoof(batch, x, y0 + plH + H1, z, w, d, 2.0, 2.2, true, false, ry, false);
    const y1 = y0 + plH + H1 + 1.7;
    const uW = w - 2.4, uD = d - 2.0, H2 = 4.6;
    if (balcony) {
      localBox(batch, 'wood', x, y1, z, ry, 0, 0.0, 0.7, w + 1.6, 0.32, d + 2.6, PAL.timber);
      addBalustradeRect(batch, x, y1 + 0.15, z + 0, uW + 3.8, uD + 3.6, 1.35, ry);
    }
    // 二层柱与格扇
    for (let i = 0; i <= bays; i++) {
      const lx = -uW / 2 + uW * i / bays;
      localCyl(batch, 'wood', x, y1, z, ry, lx, 0.2, uD / 2, lx, H2, uD / 2, 0.2, 0.18, timberCol, 6);
      localCyl(batch, 'wood', x, y1, z, ry, lx, 0.2, -uD / 2, lx, H2, -uD / 2, 0.2, 0.18, timberCol, 6);
    }
    for (let i = 0; i < bays; i++) {
      const lx = -uW / 2 + (i + 0.5) * (uW / bays);
      const [bx, bz] = rotXZ(x, z, ry, lx, uD / 2);
      addLatticeWall(batch, bx, y1 + 0.2, bz, uW / bays - 0.25, H2 - 0.5, ry);
    }
    localBox(batch, 'matte', x, y1, z, ry, 0, H2 / 2, -uD / 2 + 0.1, uW, H2 - 0.2, 0.24, wallCol);
    for (const s of [-1, 1]) localBox(batch, 'matte', x, y1, z, ry, s * (uW / 2 - 0.1), H2 / 2, 0, 0.24, H2 - 0.2, uD, wallCol);
    addCurvedRoof(batch, x, y1 + H2, z, uW + 0.6, uD + 0.4, 4.8, 2.2, true, true, ry, false);

    // 酒楼前廊茶桌（二层凭栏也能看到人影由 actors 放置）
  }

  // 门口挂灯（酒楼门口成排红灯笼，色彩压暗偏暖）
  if (restaurant || shop) {
    for (const lx of [-w * 0.42, w * 0.42]) {
      localCyl(batch, 'wood', x, y0, z, ry, lx, H1 - 0.3, d / 2 + 1.4, lx, H1 - 1.3, d / 2 + 1.4, 0.04, 0.04, PAL.timber, 4);
      localBox(batch, 'matte', x, y0, z, ry, lx, H1 - 1.85, d / 2 + 1.4, 0.78, 0.95, 0.78, 0xa44432);
      localBox(batch, 'matte', x, y0, z, ry, lx, H1 - 1.32, d / 2 + 1.4, 0.5, 0.12, 0.5, PAL.ochre);
    }
  }
  // 店招
  if (sign) {
    const cell = S.signCells[sign];
    if (cell && cell.h === 112) addSignBoard(batch, ...(() => { const [px, pz] = rotXZ(x, z, ry, 0, d / 2 + 1.2); return [px, y0 + plH + H1 - 0.2, pz]; })(), sign, ry, signScale);
    else addHangingSign(batch, x, y0, z, ry, w * 0.46, d / 2 + 1.6, H1 + 3.2, sign, signScale);
  }
  if (restaurant && sign !== 'zheng') {
    const [fx, fz] = rotXZ(x, z, ry, -w * 0.48, d / 2 + 3.2);
    addFlagPole(batch, fx, fz, 11.5, PAL.cream, 1.8, 5.0);
  }
  if (huamen) {
    addHuaLou(batch, x, y0, z, ry, w * 0.5 + 4.2, d / 2 + 2.5, restaurant ? 19.5 : 17.5, restaurant ? 'sunyang' : 'shiqian');
  }

  // 题签标签（有名铺面之外的通用店招也生成中文名称标签，近看时可开关）
  if (sign && typeof SIGN_DEFS !== 'undefined') {
    const def = SIGN_DEFS.find(d => d.id === sign);
    const named = ['sunyang', 'wang', 'zhao', 'shiqian', 'hengZheng', 'hengShi'];
    if (def && !named.includes(sign) && sign !== 'jiu') {
      const fp = rotXZ(x, z, ry, 0, d * 0.5 + 1.6);
      S.labels.push({ text: def.text, x: fp[0], y: y0 + plH + (stories === 2 ? H1 + 5.2 : H1) + 4.6, z: fp[1], major: false });
    }
  }

  // 静态碰撞：建筑外轮廓（含台基）
  addObBox(x, z, w / 2 + 0.65, d / 2 + 0.65, ry, 'bldg');
  return { x, z, y0, w, d, ry, stories, topY: y0 + (stories === 2 ? 19 : 8) };
}

// 摊贩：木柱布棚或草席棚 + 货摊柜台 + 各色货物
function addStall(batch, x, z, ry, kind = 0, awningCol = null) {
  const y0 = groundY(x, z), w = 4.6, d = 3.0, h = 3.3;
  S.stats.stalls++;
  const col = awningCol || pick([PAL.cream, 0xcdb98f, 0xa9956d, 0x9d8c6a, 0xb59b6b]);
  for (const ox of [-w / 2, w / 2]) for (const oz of [-d / 2, d / 2]) {
    localCyl(batch, 'wood', x, y0, z, ry, ox, 0, oz, ox, oz < 0 ? h : h - 0.45, oz, 0.08, 0.07, PAL.woodLight, 5);
  }
  // 斜布棚（用两段斜板形成人字小棚）
  localBox(batch, 'matte', x, y0, z, ry, 0, h - 0.12, -d * 0.24, w + 0.6, 0.1, d * 0.62, col, 0, 0);
  // 顶棚面（自定义平行四边形略带斜度）
  localBox(batch, 'matte', x, y0, z, ry, 0, h - 0.3, 0, w + 0.7, 0.12, d + 0.6, col);
  // 柜台与货堆
  localBox(batch, 'wood', x, y0, z, ry, 0, 0.6, d * 0.18, w - 0.3, 1.2, 1.25, PAL.wood);
  localBox(batch, 'wood', x, y0, z, ry, 0, 1.24, d * 0.18, w, 0.1, 1.45, PAL.woodLight);
  for (let k = 0; k < 8; k++) {
    const lx = -w * 0.38 + (k % 4) * (w * 0.25), lz = d * 0.05 + Math.floor(k / 4) * 0.6;
    const [gx, gz] = rotXZ(x, z, ry, lx, lz);
    if (kind === 0) {
      // 瓜果菜蔬
      batch.add(UNIT.sphere, matCompose(gx, y0 + 1.46, gz, 0, 0, 0, 0.26, 0.24, 0.26), [0x9a8750, 0x7c8a4f, 0xb58745, 0xa56a3f][k % 4], 'matte');
    } else if (kind === 1) {
      // 布帛成卷
      localBox(batch, 'matte', x, y0, z, ry, lx, 1.48, lz, 0.75, 0.38, 0.42, [0x6f7b7c, 0x9c6d56, 0xb6a57d, 0x7b6655][k % 4]);
    } else if (kind === 2) {
      // 碗碟陶瓷
      batch.cyl('matte', gx, y0 + 1.28, gz, gx, y0 + 1.52, gz, 0.18, 0.28, 0xd8ccb0, 7);
    } else {
      // 食摊蒸笼/炊饼
      batch.cyl('matte', gx, y0 + 1.28, gz, gx, y0 + 1.7, gz, 0.34, 0.34, 0xb8a174, 8);
    }
  }
  addObBox(x, z, w / 2, d / 2 - 0.2, ry, 'stall');
  return { x, z, ry };
}

// 大伞：竹伞骨、油纸伞面（伞下净空可容行人穿行，只有伞杆作障碍）
function addUmbrella(batch, x, z, radius = 3.0) {
  const y0 = groundY(x, z), hubY = 4.35, rimY = 3.35;
  S.stats.umbrellas++;
  batch.cyl('wood', x, y0, z, x, hubY + 0.25, z, 0.1, 0.09, PAL.timber, 6);
  const R = 12, pos = [], col = [], idx = [];
  const c1 = new THREE.Color(0xe8dbbc), c2 = new THREE.Color(0xd8c59d);
  // 伞顶圆盖 + 12 瓣辐射伞面
  for (let i = 0; i < R; i++) {
    const a0 = i / R * TAU, a1 = (i + 1) / R * TAU;
    const base = pos.length / 3;
    pos.push(x, hubY, z, x + Math.cos(a0) * radius, rimY, z + Math.sin(a0) * radius, x + Math.cos(a1) * radius, rimY, z + Math.sin(a1) * radius);
    const c = i % 2 ? c1 : c2;
    for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
    idx.push(base, base + 1, base + 2);
    batch.cyl('wood', x, hubY - 0.08, z, x + Math.cos(a0) * radius, rimY - 0.05, z + Math.sin(a0) * radius, 0.035, 0.03, PAL.timberDark, 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  if (!batch.buckets.has('umbrella')) batch.buckets.set('umbrella', []);
  // 双面材质单独建 bucket
  batch.buckets.get('umbrella').push(g.toNonIndexed());
  batch.cyl('matte', x, hubY + 0.05, z, x, hubY + 0.45, z, 0.16, 0.1, PAL.timberDark, 6);
  addObCircle(x, z, 0.32, 'pole');
}

// 茶桌与条凳：记录座位供店中喝茶的人使用
function addTableSet(batch, x, z, seats = 3) {
  const y0 = groundY(x, z);
  batch.box('wood', x, y0 + 1.35, z, 2.1, 0.14, 1.7, PAL.woodLight, 0);
  for (const ox of [-0.8, 0.8]) for (const oz of [-0.6, 0.6]) batch.box('wood', x + ox, y0 + 0.65, z + oz, 0.14, 1.3, 0.14, PAL.timber, 0);
  // 茶碗与提梁壶
  for (let k = 0; k < 3; k++) batch.cyl('matte', x - 0.5 + k * 0.5, y0 + 1.42, z, x - 0.5 + k * 0.5, y0 + 1.58, z, 0.13, 0.17, 0xe5dac0, 6);
  addJar(batch, x + 0.3, y0 + 1.42, z + 0.35, 0.38, 0x6f553d);
  const angs = [[0, -1.45, 0], [0, 1.45, Math.PI], [-1.65, 0, Math.PI / 2], [1.65, 0, -Math.PI / 2]];
  for (let i = 0; i < seats; i++) {
    const [ox, oz, face] = angs[i];
    const sx = x + ox, sz = z + oz;
    batch.box('wood', sx, y0 + 0.78, sz, Math.abs(ox) > 1 ? 0.5 : 1.4, 0.14, Math.abs(ox) > 1 ? 1.4 : 0.5, PAL.wood, 0);
    batch.box('wood', sx, y0 + 0.38, sz, 0.32, 0.76, 0.32, PAL.timberDark, 0);
    S.tables.push({ x: sx, z: sz, yaw: face, x0: x, z0: z });
  }
  addObBox(x, z, 1.2, 1.0, 0, 'table');
}

// 院落围墙（带瓦压顶）与门屋
function addCourtyardWall(batch, x1, z1, x2, z2, h = 3.0) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  if (len < 0.5) return;
  const ry = Math.atan2(-(z2 - z1), x2 - x1);
  const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2, y0 = (groundY(x1, z1) + groundY(x2, z2)) / 2;
  batch.box('matte', mx, y0 + h / 2, mz, len, h, 0.45, PAL.plasterWarm, ry);
  batch.box('roof', mx, y0 + h + 0.16, mz, len + 0.3, 0.26, 0.95, PAL.tile, ry);
  addObBox(mx, mz, len / 2, 0.3, ry, 'wall');
}
