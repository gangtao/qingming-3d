// 60-motion.js — 人群避让（PBD 不穿透约束 + 预测侧让超车）、牲口车轿行进、船沿河航行落桅拉纤

const SIM = {
  inited: false, sBridge: 0, creekEndZ: 0,
  grid: new Map(), bucketsUsed: [], BUCKETS: 8192,
  colliders: [], crowdEntries: [], animalEntries: [],
  overlapResidual: 0, minPairD: 9
};

function initMotion() {
  // 虹桥中心对应的河道弧长
  let bestS = 0, bestD = 1e9;
  for (let s = 0; s <= RARC.L; s += 1) {
    const p = riverAtS(s), d = Math.hypot(p.x - BR_C.x, p.z - BR_C.z);
    if (d < bestD) { bestD = d; bestS = s; }
  }
  SIM.sBridge = bestS; S.sBridge = bestS;
  // 小溪入河口 Z
  SIM.creekEndZ = riverZ(1442) - riverW(1442) + 1;

  const addCol = (o) => { SIM.colliders.push(o); return o; };
  for (const p of S.peds) {
    if (p.attached || p.leadAnimal) continue;
    if (p.route) {
      p.vx = 0; p.vz = 0; p.dynOff = p.dynOff || 0; p.sideBias = rnd() < 0.5 ? -1 : 1;
      const e = addCol({ kind: 'ped', ref: p, x: p.x, z: p.z, vx: 0, vz: 0, r: 0.38, w: 1 });
      SIM.crowdEntries.push(e);
    } else {
      // 静止在栏杆边/摊后/码头劳作的人：位置固定但参与避障（行人绕开他们）
      const e = addCol({ kind: 'fixed', ref: p, x: p.x, z: p.z, vx: 0, vz: 0, r: 0.42, w: 0 });
    }
  }
  for (const a of S.animals) {
    if (a.attachedTo) continue;
    const r = a.sp === 'camel' ? 1.05 : a.sp === 'horse' || a.sp === 'ox' ? 0.95 : a.sp === 'donkey' ? 0.72 : a.sp === 'pig' ? 0.48 : 0.34;
    a.rCol = r; a.vx = 0; a.vz = 0;
    const e = addCol({ kind: 'animal', ref: a, x: a.x, z: a.z, vx: 0, vz: 0, r, w: 0.35 });
    SIM.animalEntries.push(e);
  }
  for (const h of S.peds.filter(p => p.leadAnimal)) {
    addCol({ kind: 'fixed', ref: h, x: h.x, z: h.z, vx: 0, vz: 0, r: 0.4, w: 0 });
  }
  // 车辆碰撞圆（一辆车沿纵轴布置 2~3 个圆，行人不能穿车而过）
  SIM.vehicleCols = [];
  for (const v of S.vehicles) {
    const n = v.kind === 'sedan' ? 2 : 3;
    for (let k = 0; k < n; k++) {
      const zOff = n === 2 ? (k - 0.5) * 1.4 : (k - 1) * (v.len * 0.34);
      const c = { kind: 'veh', ref: v, zOff, x: v.x, z: v.z, vx: 0, vz: 0, r: v.kind === 'sedan' ? 1.12 : (v.kind === 'barrow' ? 0.95 : 1.38), w: 0 };
      SIM.colliders.push(c); SIM.vehicleCols.push(c);
    }
  }
  // 船工和纤夫位置（纤夫在岸上，不能被人叠）
  for (const b of S.boats) for (const p of b.trackers) {
    SIM.colliders.push({ kind: 'fixed', ref: p, x: p.x, z: p.z, vx: 0, vz: 0, r: 0.4, w: 0 });
  }
  SIM.inited = true;
}

// 网格散列（固定桶数组，子步内零 GC）
function hashCell(ix, iz) { return ((ix * 73856093) ^ (iz * 19349663)) & (SIM.BUCKETS - 1); }
function rebuildColGrid() {
  for (const b of SIM.bucketsUsed) b.length = 0;
  SIM.bucketsUsed.length = 0;
  const cs = 2.6;
  for (const c of SIM.colliders) {
    // 跳过无半径或离群项
    const k = hashCell(Math.floor(c.x / cs), Math.floor(c.z / cs));
    let b = SIM.grid.get(k);
    if (!b) { b = []; SIM.grid.set(k, b); }
    if (b.length === 0 && SIM.bucketsUsed.indexOf(b) === -1) SIM.bucketsUsed.push(b);
    b.push(c);
  }
}

// 静态约束：推出建筑/摊子/树木障碍、河道水面、小溪，限制在桥栏杆内，计算脚下高度
function constrainAgentPosition(o, rad, x, z) {
  let p = pushOutObstacles(x, z, rad);
  x = p[0]; z = p[1];
  let y;
  const [u2, v2] = bridgeLocal(x, z);
  // 桥栏杆约束：摊位摆于桥侧（|v|=3.85）时人不可挤进摊与栏杆夹缝，|u|≤27.5 段限在中间净通道（|v|≤2.35），近桥头渐变放宽到栏杆内侧
  if (Math.abs(u2) <= BR_HALF) {
    const vLim = Math.abs(u2) <= 27.5 ? 3.15 : lerp(3.15, BR_W / 2 - 1.05, smoothstep(27.5, BR_HALF - 2, Math.abs(u2)));
    const vc = clamp(v2, -vLim, vLim);
    x = BR_C.x + u2 * BX + vc * NVX; z = BR_C.z + u2 * BZ + vc * NVZ;
    o.x = x; o.z = z; o.y = bridgeDeckY(u2);
    return;
  }
  // 桥头坡道段同样限宽并做高度平滑过渡
  if (Math.abs(u2) <= BR_HALF + 3.0 && Math.abs(v2) <= BR_W / 2 + 0.5) {
    const vc = clamp(v2, -(BR_W / 2 - 1.05), BR_W / 2 - 1.05);
    x = BR_C.x + u2 * BX + vc * NVX; z = BR_C.z + u2 * BZ + vc * NVZ;
    const endY = u2 > 0 ? bridgeDeckY(BR_HALF) : bridgeDeckY(-BR_HALF);
    const gy = groundY(x, z), blend = 1 - smoothstep(BR_HALF, BR_HALF + 3.0, Math.abs(u2));
    o.x = x; o.z = z; o.y = lerp(gy, endY, blend);
    return;
  }
  // 河道水面限制（非桥区）
  const zc = riverZ(x), w = riverW(x), dz = z - zc;
  if (x >= RIVER_XMIN - 1 && x <= RIVER_XMAX + 1 && Math.abs(dz) < w + rad + 4.8) {
    z = zc + (dz >= 0 ? 1 : -1) * (w + rad + 4.85);
  }
  // 小溪限制（除非在溪木桥上）
  if (z < SIM.creekEndZ + 1) {
    const cx = 1442 + Math.sin(z * 0.06) * 4;
    const sb = S.streamBridge;
    const onSb = sb && Math.abs(x - sb.x) < sb.hw && Math.abs(z - sb.z) < sb.hd;
    if (!onSb && Math.abs(x - cx) < 4.3 + rad) x = cx + (x >= cx ? 1 : -1) * (4.3 + rad + 0.05);
  }
  y = groundY(x, z);
  const sb = S.streamBridge;
  if (sb && Math.abs(x - sb.x) < sb.hw && Math.abs(z - sb.z) < sb.hd) y = Math.max(y, sb.y);
  // 二次推出邻近树干/摊角，消除岸线或障碍边界与前一条约束来回拉锯造成的原地卡死
  const p2 = pushOutObstacles(x, z, rad);
  x = p2[0]; z = p2[1]; y = groundY(x, z);
  if (sb && Math.abs(x - sb.x) < sb.hw && Math.abs(z - sb.z) < sb.hd) y = Math.max(y, sb.y);
  o.x = x; o.z = z; o.y = y;
}

// 寻找路线上参考点与切线
function routeAnchor(R, s) {
  return sampleRoute(R, s, 0);
}
// 由行人当前位置重新校正 routeS 弧长（局部窗口搜索最近点，防止被挤出路线后跑偏）
function reanchorRouteS(p) {
  const R = p.route;
  let bestS = p.routeS, bestD = 1e9;
  for (let ds = -8; ds <= 8; ds += 1.0) {
    const q = sampleRoute(R, p.routeS + ds, 0), d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d < bestD) { bestD = d; bestS = p.routeS + ds; }
  }
  p.routeS = ((bestS % R.L) + R.L) % R.L;
  return bestD;
}

function stepSimulation(dt) {
  if (!SIM.inited) initMotion();
  S.simT += dt;
  const t = S.simT;
  S.timeUniform.value = t;
  const L = RARC.L, sBr = SIM.sBridge;

  // ---------- 1) 船只航行与桅杆收放、橹相位 ----------
  const movers = S.boats.filter(b => !b.moored);
  for (const b of movers) {
    let delta = b.s - sBr; delta -= Math.round(delta / L) * L;
    const tp = b.dir * delta; // 沿行进方向相对桥心位置（负=尚未到桥，正=已过桥）
    b.bridgeTP = tp;
    // 距桥心 118 单位开始放倒人字桅，距桥心 4.5~5.5 秒前已完全放倒；过桥后 76 单位再竖起
    const wantDown = tp > -118 && tp < 76;
    b.mastTarget = wantDown ? 1.38 : 0;
    const rate = wantDown ? 0.27 : 0.19;
    if (b.mastAngle < b.mastTarget) b.mastAngle = Math.min(b.mastTarget, b.mastAngle + rate * dt);
    else if (b.mastAngle > b.mastTarget) b.mastAngle = Math.max(b.mastTarget, b.mastAngle - rate * dt);

    // 摇橹/撑篙动作相位与推进速度脉动
    const strokeRate = b.kind === 'tow' ? 1.6 : (b.kind === 'punt' ? 1.9 : 2.6 + b.speed * 0.28);
    b.oarPhase = (b.oarPhase + strokeRate * dt) % TAU;
    const pulse = b.kind === 'tow' ? 1.0 : (b.kind === 'punt' ? (0.62 + 0.55 * Math.max(0, Math.sin(b.oarPhase))) : (0.52 + 0.72 * Math.pow(Math.max(0, Math.sin(b.oarPhase)), 2)));
    let targetV = b.baseSpeed * pulse * (Math.abs(tp) < 75 ? 0.84 : 1.0);

    // 船与船的间距（同车道保持船距）与超越慢船（向河心侧让）
    b.laneTarget = b.laneBase;
    for (const o of movers) {
      if (o === b) continue;
      const dx = o.x - b.x, dz = o.z - b.z, fx = Math.sin(b.yaw), fz = Math.cos(b.yaw);
      const ahead = dx * fx + dz * fz, lat = dx * fz - dz * fx;
      const beamSum = (b.beam + o.beam) * 0.5, lenSum = (b.len + o.len) * 0.5;
      if (Math.abs(lat) < beamSum + 2.2 && ahead > -lenSum && ahead < lenSum + 42) {
        const gap = ahead - lenSum;
        if (b.dir === o.dir) {
          if (gap < 9) targetV = Math.min(targetV, Math.max(0.2, o.speed * 0.8));
          else if (gap < 28) targetV = Math.min(targetV, o.speed + (gap - 9) * 0.06);
          // 快船超越慢船：检查对向车道无来船后向河心侧偏移 3.0 单位
          if (b.baseSpeed > o.baseSpeed + 0.7 && gap < 26) {
            const cand = b.laneBase * 0.66;
            let clearOncoming = true;
            for (const p2 of movers) {
              if (p2.dir === b.dir) continue;
              const ddx = p2.x - b.x, ddz = p2.z - b.z;
              if (Math.hypot(ddx, ddz) < 55) { clearOncoming = false; break; }
            }
            if (clearOncoming) b.laneTarget = cand;
          }
        } else if (gap < 14 && Math.abs(lat) < beamSum * 0.75) {
          targetV *= 0.75; // 极接近的交错微调
        }
      }
    }
    b.speed += (targetV - b.speed) * Math.min(1, dt * 2.5);
    b.s = ((b.s + b.dir * b.speed * dt) % L + L) % L;
    b.laneCur += clamp(b.laneTarget - b.laneCur, -dt * 1.8, dt * 1.8);
  }
  // 船体间硬防撞（极近距离时沿河道弧长推开同向重叠船）
  for (let iter = 0; iter < 2; iter++) {
    for (let i = 0; i < movers.length; i++) for (let j = i + 1; j < movers.length; j++) {
      const a = movers[i], c = movers[j];
      const dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot(dx, dz), minD = (a.beam + c.beam) * 0.62;
      if (d < minD && d > 0.001) {
        // 同车道前后相顶沿弧长分离；不同车道横向拉开
        if (a.dir === c.dir) {
          const push = (minD - d) * 0.5;
          a.s = ((a.s - a.dir * push) % L + L) % L; c.s = ((c.s + c.dir * push) % L + L) % L;
        } else {
          const rpA = riverAtS(a.s), off = (minD - d) * 0.2;
          a.laneCur = clamp(a.laneCur - Math.sign(a.laneCur) * off, -14, 14);
          c.laneCur = clamp(c.laneCur - Math.sign(c.laneCur) * off, -14, 14);
        }
      }
    }
  }
  // 船身与帆桅姿态、船员与纤夫位置
  for (const b of S.boats) {
    placeBoatTransform(b, t);
    if (!b.moored) {
      // 纤夫在岸上纤道行进：领头纤夫在船头前方，后面依次排开
      if (b.trackers.length) {
        const leadArc = b.s + b.dir * (b.len * 0.43 + 14.5);
        for (let k = 0; k < b.trackers.length; k++) {
          const arc = leadArc - b.dir * (k * 2.55);
          const q = towpathAtS(arc), q2 = towpathAtS(arc + b.dir * 1.5);
          const p = b.trackers[k];
          p.x = q.x; p.z = q.z;
          p.y = Math.max(0.5, groundY(q.x, q.z));
          const dx = q2.x - q.x, dz = q2.z - q.z;
          if (Math.hypot(dx, dz) > 1e-4) p.yaw = angLerp(p.yaw, Math.atan2(dx, dz), Math.min(1, dt * 8));
          p.speed = b.speed; p.phase = (p.phase + b.speed * dt * 3.2) % TAU;
        }
        // 纤绳跟随领头纤夫更新
        placeBoatTransform(b, t);
      }
    }
    // 船员站在甲板上（精确贴船体甲板局部高度并随船俯仰摇晃）
    for (const cr of b.crew) {
      const p = cr.p, lz = cr.lz, lx = cr.lx;
      const deckY = 2.35 + 2.55 * Math.pow(Math.abs(lz / (b.len / 2)), 2.8) + 0.04;
      _v3.set(lx, deckY, lz).applyMatrix4(b.group.matrixWorld);
      p.x = _v3.x; p.y = _v3.y; p.z = _v3.z;
      p.yaw = b.yaw + (cr.role === 'pole' ? 0.1 : 0);
      if (cr.role === 'scull' || cr.role === 'pole') p.phase = b.oarPhase;
      p.speed = b.moored ? 0 : b.speed;
    }
  }

  // ---------- 2) 车轿沿环路行进、车轮转动、牛马牵引与轿夫同步 ----------
  for (const v of S.vehicles) {
    const R = v.route;
    let targetV = v.baseSpeed;
    const q0 = sampleRoute(R, v.routeS, v.laneOff);
    if (isOnBridge(q0.x, q0.z, 5.0)) targetV *= 0.62; // 过桥放慢
    // 同路线前车车距
    for (const o of S.vehicles) {
      if (o === v || o.route !== v.route) continue;
      let ds = (o.routeS - v.routeS) % R.L; if (ds < 0) ds += R.L;
      const minGap = (v.len + o.len) * 0.5 + 3.5;
      if (ds > 0.1 && ds < minGap + 12) {
        const ratio = clamp((ds - minGap) / 10, 0, 1);
        targetV = Math.min(targetV, o.speed * ratio);
      }
    }
    // 前方有行人时减速礼让（行人同时被车圈推开）
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
    for (const e of SIM.crowdEntries) {
      const dx = e.ref.x - v.x, dz = e.ref.z - v.z, d2 = dx * dx + dz * dz;
      if (d2 < 42) {
        const ahead = dx * fx + dz * fz;
        if (ahead > 1.5 && ahead < 6.2 && Math.abs(dx * fz - dz * fx) < 1.8) targetV = Math.min(targetV, 0.15);
      }
    }
    v.speed += (targetV - v.speed) * Math.min(1, dt * 3.5);
    const ds = v.speed * dt;
    v.routeS = (v.routeS + ds) % R.L;
    const q = sampleRoute(R, v.routeS, v.laneOff), qNext = sampleRoute(R, v.routeS + 2.2, v.laneOff);
    v.x = q.x; v.z = q.z;
    if (Math.hypot(qNext.x - q.x, qNext.z - q.z) > 0.05) v.yaw = angLerp(v.yaw, Math.atan2(qNext.x - q.x, qNext.z - q.z), Math.min(1, dt * 5));
    v.y = surfaceYAt(v.x, v.z);
    v.wheelAngle = (v.wheelAngle + ds / v.wheelR) % TAU;

    // 拉车的牛/驴挂在车辕间
    for (const av of v.animals) {
      const [ax, az] = rotXZ(v.x, v.z, v.yaw, av.ox, av.oz);
      const a = av.a;
      const moved = Math.hypot(ax - a.x, az - a.z);
      a.x = ax; a.z = az; a.y = surfaceYAt(ax, az); a.yaw = v.yaw; a.speed = v.speed;
      a.phase = (a.phase + moved * 3.8) % TAU; a.graze = 0;
    }
    for (const rv of v.riders) {
      const [px, pz] = rotXZ(v.x, v.z, v.yaw, rv.ox, rv.oz);
      const p = rv.p;
      p.x = px; p.z = pz;
      if (v.kind === 'barrow') {
        p.y = surfaceYAt(px, pz); p.phase = (p.phase + v.speed * dt * 3.4) % TAU; p.speed = v.speed;
      } else {
        p.y = v.y + rv.oy; p.phase = v.wheelAngle * 1.6; p.speed = v.speed;
      }
      p.yaw = v.yaw;
    }
    for (const bv of v.bearers) {
      const [px, pz] = rotXZ(v.x, v.z, v.yaw, bv.ox, bv.oz);
      const p = bv.p;
      p.x = px; p.z = pz; p.y = surfaceYAt(px, pz); p.yaw = v.yaw; p.speed = v.speed;
      p.phase = (v.wheelAngle * 1.85) % TAU; // 四名轿夫步调一致
    }
    if (v.kind === 'sedan') v.y = surfaceYAt(v.x, v.z) + 1.08; // 轿底随桥面抬高，轿杆落在轿夫手部肩高
  }
  // 同步车辆碰撞圆位置与速度
  for (const c of SIM.vehicleCols) {
    const v = c.ref, [cx, cz] = rotXZ(v.x, v.z, v.yaw, 0, c.zOff);
    c.vx = (cx - c.x) / dt; c.vz = (cz - c.z) / dt;
    // 限制瞬时速度尖峰
    c.vx = clamp(c.vx, -5, 5); c.vz = clamp(c.vz, -5, 5);
    c.x = cx; c.z = cz;
  }

  // ---------- 3) 散走牲口沿路线行进（避让与河岸约束在人群 PBD 之后统一施加） ----------
  for (const e of SIM.animalEntries) {
    const a = e.ref, R = a.route;
    let vDes = a.baseSpeed;
    // 同路线前兽间距
    for (const o of SIM.animalEntries) {
      const b = o.ref;
      if (b === a || b.route !== R) continue;
      let ds = (b.routeS - a.routeS) % R.L; if (ds < 0) ds += R.L;
      if (ds > 0.1 && ds < 3.6) vDes = Math.min(vDes, b.speed * clamp((ds - 1.8) / 1.8, 0.1, 1));
    }
    const look = sampleRoute(R, a.routeS + Math.max(2.0, a.speed * 1.5), a.laneOff);
    const dxT = look.x - a.x, dzT = look.z - a.z, dl = Math.hypot(dxT, dzT) || 1;
    let dvx = dxT / dl * vDes, dvz = dzT / dl * vDes;
    // 邻近排斥与侧身
    const cs = 2.6, gx = Math.floor(a.x / cs), gz = Math.floor(a.z / cs);
    for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
      const bArr = SIM.grid.get(hashCell(gx + ox, gz + oz));
      if (!bArr) continue;
      for (const c of bArr) {
        const ob = c.ref;
        if (ob === a || c.kind === 'veh' || c.kind === 'fixed') continue;
        const rx = ob.x - a.x, rz = ob.z - a.z, d = Math.hypot(rx, rz), rr2 = a.rCol + (c.r || 0.4);
        if (d < rr2 * 2.6 && d > 0.001) {
          const push = (1 - d / (rr2 * 2.6)) * 2.4;
          dvx -= rx / d * push; dvz -= rz / d * push;
        }
      }
    }
    // 前方静态障碍提前绕开
    const nx = a.x + dvx * dt * 8, nz = a.z + dvz * dt * 8;
    const out = pushOutObstacles(nx, nz, a.rCol + 0.3);
    if (out[2] > 0) { dvx += (out[0] - nx) * 1.8; dvz += (out[1] - nz) * 1.8; }
    a.vx += (dvx - a.vx) * Math.min(1, dt * 4); a.vz += (dvz - a.vz) * Math.min(1, dt * 4);
    const px0 = a.x, pz0 = a.z;
    a.x += a.vx * dt; a.z += a.vz * dt;
    constrainAgentPosition(a, a.rCol, a.x, a.z);
    const moved = Math.hypot(a.x - px0, a.z - pz0);
    a.speed = moved / dt;
    a.phase = (a.phase + moved * (a.sp === 'dog' || a.sp === 'pig' ? 5.5 : 3.9)) % TAU;
    if (a.speed > 0.12) a.yaw = angLerp(a.yaw, Math.atan2(a.x - px0, a.z - pz0), Math.min(1, dt * 6));
    // 将实际位移投影回路线弧长
    const qa = sampleRoute(R, a.routeS, a.laneOff);
    a.routeS = ((a.routeS + (a.x - qa.x) * qa.tx + (a.z - qa.z) * qa.tz) % R.L + R.L) % R.L;
    e.x = a.x; e.z = a.z; e.vx = a.vx; e.vz = a.vz;
  }

  // ---------- 4) 行人局部避让（靠右分道、迎面侧让、慢者被超、拥挤减速） ----------
  for (const e of SIM.crowdEntries) {
    const p = e.ref, R = p.route;
    // 定期将弧长参考重新锚定在行人附近
    const curPt = sampleRoute(R, p.routeS, 0);
    const dev = Math.hypot(p.x - curPt.x, p.z - curPt.z);
    if (dev > 7.5) reanchorRouteS(p);

    const onBridgeNow = isOnBridge(p.x, p.z, 5.4);
    let vDes = p.baseSpeed * (onBridgeNow ? 0.62 : 1.0); // 桥上拥挤放慢
    // 桥上横向活动范围收窄在两条车道内（避开桥侧摊位与栏杆）
    const maxOff = onBridgeNow ? 1.85 : 2.2;

    const lookDist = clamp(2.0 + p.speed * 0.9, 1.8, 3.2); // 小于回头弯弧长，防切弯振荡
    const off = onBridgeNow ? clamp(p.laneOff + p.dynOff, -maxOff, maxOff) : clamp(p.laneOff + p.dynOff, -maxOff - 0.5, maxOff + 0.5);
    const look = sampleRoute(R, p.routeS + lookDist, off);
    let dxT = look.x - p.x, dzT = look.z - p.z;
    const dl = Math.hypot(dxT, dzT) || 1;
    let dirX = dxT / dl, dirZ = dzT / dl;

    // 邻近查询（社会力 + 预测碰撞时间 TTC）
    let avoidX = 0, avoidZ = 0, slowFactor = 1.0, neighborDensity = 0;
    const cs = 2.6, gx = Math.floor(p.x / cs), gz = Math.floor(p.z / cs);
    const hdx = dirX, hdz = dirZ;
    for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
      const arr = SIM.grid.get(hashCell(gx + ox, gz + oz));
      if (!arr) continue;
      for (let k = 0; k < arr.length; k++) {
        const c = arr[k];
        if (c.kind === 'ped' && c.ref === p) continue;
        if (c.kind === 'veh') continue; // 车辆由 PBD 车圈硬推开，这里只轻微预让
        const ox0 = c.x, oz0 = c.z;
        const rx = ox0 - p.x, rz = oz0 - p.z, d = Math.hypot(rx, rz);
        if (d > 4.8) continue;
        const rSum = 0.38 + (c.r || 0.4);
        neighborDensity++;
        if (d > 1e-4) {
          // 排斥（近距离迅速增强）
          if (d < rSum * 3.2) {
            const wPush = Math.pow(1 - d / (rSum * 3.2), 2) * 4.2;
            avoidX -= rx / d * wPush; avoidZ -= rz / d * wPush;
          }
          // 前向减速：前方锥内有更近的人则收脚（保留 0.42 蠕行速度以便横向绕行不脱力停死）
          const forwardDot = (rx * hdx + rz * hdz) / d;
          if (forwardDot > 0.62 && d < rSum * 4.2) {
            slowFactor = Math.min(slowFactor, clamp((d - rSum * 1.05) / (rSum * 2.6), 0.42, 1));
          }
          // 迎面靠右让行：前方偏右给稳定横向侧让分量（右法向与路线 offset 正方向一致 (-dirZ, dirX)）
          if (forwardDot > 0.25 && d < 5.0) {
            const latBias = (1 - d / 5.0) * (forwardDot > 0.82 ? 1.5 : 0.8);
            avoidX += (-dirZ) * latBias; avoidZ += dirX * latBias;
          }
          // 预测碰撞：计算相对最近接近时刻与横向侧让方向（vrel 取对方相对自身速度，接近时 r·vrel < 0）
          const vrx = (c.vx || 0) - p.vx, vrz = (c.vz || 0) - p.vz, vv = vrx * vrx + vrz * vrz;
          if (vv > 0.04 && d < 5.0) {
            const tc = -(rx * vrx + rz * vrz) / vv;
            if (tc > 0 && tc < 1.5) {
              const fx2 = rx + ( (c.vx || 0) - p.vx ) * tc, fz2 = rz + ( (c.vz || 0) - p.vz ) * tc;
              const dFuture = Math.hypot(fx2, fz2);
              if (dFuture < rSum * 2.2) {
                // 侧让方向：统一沿右侧法向 (-hdz, hdx) 绕行，迎面双方各走各的右侧从而顺利错车
                avoidX += (-hdz) * (1 - tc / 1.5) * 2.1;
                avoidZ += (hdx) * (1 - tc / 1.5) * 2.1;
              }
            }
          }
        } else {
          avoidX += (p.index % 2 ? 1 : -1) * 2;
        }
      }
    }
    // 静态障碍触角预判（前 1.6 单位探针）
    const probeX = p.x + dirX * 1.7, probeZ = p.z + dirZ * 1.7;
    const obOut = pushOutObstacles(probeX, probeZ, 0.46);
    if (obOut[2] > 0) {
      const ox = obOut[0] - probeX, oz = obOut[1] - probeZ, ol = Math.hypot(ox, oz) || 1;
      avoidX += ox / ol * 3.4; avoidZ += oz / ol * 3.4;
    }
    if (neighborDensity > 9) vDes *= clamp(1 - (neighborDensity - 9) * 0.05, 0.68, 1); // 桥头城门十字街随人群密度放慢

    vDes = Math.max(vDes * slowFactor, p.baseSpeed * (onBridgeNow ? 0.34 : 0.38));
    let wantVX = dirX * vDes + avoidX, wantVZ = dirZ * vDes + avoidZ;
    // 把期望速度分解为沿路线前进分量与横向绕行分量：横向侧让再强也不能吃掉前进分量或横向推死贴栏杆
    const rawF = wantVX * dirX + wantVZ * dirZ;
    const fwd = Math.max(rawF, vDes * 0.62);
    let latVX = wantVX - rawF * dirX, latVZ = wantVZ - rawF * dirZ;
    const latL = Math.hypot(latVX, latVZ), latMax = Math.max(0.75, fwd * 0.85);
    if (latL > latMax) { latVX = latVX / latL * latMax; latVZ = latVZ / latL * latMax; }
    wantVX = dirX * fwd + latVX; wantVZ = dirZ * fwd + latVZ;
    const wl = Math.hypot(wantVX, wantVZ), wMax = Math.max(vDes * 1.4, 1.55);
    if (wl > wMax) { wantVX = wantVX / wl * wMax; wantVZ = wantVZ / wl * wMax; }
    const blend = Math.min(1, dt * 6.5);
    p.vx += (wantVX - p.vx) * blend; p.vz += (wantVZ - p.vz) * blend;
    // 动态横向偏置随避让平滑回正（桥上窄路限幅更小）
    p.dynOff = clamp(p.dynOff * (1 - dt * 1.2) + (avoidX * (-dirZ) + avoidZ * dirX) * dt * 0.9, -2.2, 2.2);
  }

  // 行人积分位移
  for (const e of SIM.crowdEntries) {
    const p = e.ref, ox = p.x, oz = p.z, R = p.route;
    p.x += p.vx * dt; p.z += p.vz * dt;
    constrainAgentPosition(p, 0.34, p.x, p.z);
    const moved = Math.hypot(p.x - ox, p.z - oz);
    p.speed = moved / dt;
    // 局部窗口最近弧长锚定 routeS：急弯处不会被切线投影带成往返振荡
    let bestS = p.routeS, bestD2 = 1e9;
    for (let ds = -1.5; ds <= 5; ds += 0.5) {
      const sT = ((p.routeS + ds) % R.L + R.L) % R.L;
      const q = sampleRoute(R, sT, 0), ddx = q.x - p.x, ddz = q.z - p.z, d2 = ddx * ddx + ddz * ddz;
      if (d2 < bestD2) { bestD2 = d2; bestS = sT; }
    }
    if (bestD2 > 36) {
      for (let sT = 0; sT < R.L; sT += 2.0) { const q = sampleRoute(R, sT, 0), ddx = q.x - p.x, ddz = q.z - p.z, d2 = ddx * ddx + ddz * ddz; if (d2 < bestD2) { bestD2 = d2; bestS = sT; } }
    }
    p.routeS = ((bestS % R.L) + R.L) % R.L;
    e.x = p.x; e.z = p.z; e.vx = p.vx; e.vz = p.vz;
  }

  // 同步车辆碰撞圆与固定障碍项位置入网格，再跑两轮 PBD 硬不穿透投影
  for (const c of SIM.colliders) { if (c.kind !== 'ped' && c.kind !== 'animal') { c.vx = c.vx || 0; } }
  rebuildColGrid();

  const cs = 2.6;
  for (let pass = 0; pass < 3; pass++) {
    let overlapSum = 0;
    for (const e of SIM.colliders) {
      if (e.w === 0) continue; // 只移动可移动项；重物稍后统一反向处理（两轮权重都非零才动重物）
      const gx = Math.floor(e.x / cs), gz = Math.floor(e.z / cs);
      for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
        const arr = SIM.grid.get(hashCell(gx + ox, gz + oz));
        if (!arr) continue;
        for (let k = 0; k < arr.length; k++) {
          const o = arr[k];
          if (o === e) continue;
          const dx = e.x - o.x, dz = e.z - o.z, d2 = dx * dx + dz * dz;
          const minD = e.r + o.r;
          if (d2 < minD * minD) {
            const d = Math.sqrt(d2);
            let nx, nz;
            if (d < 1e-5) { const a = (e.x * 13.7 + o.z * 7.1) % TAU; nx = Math.cos(a); nz = Math.sin(a); }
            else { nx = dx / d; nz = dz / d; }
            const wSum = e.w + o.w;
            const wSelf = wSum > 0 ? e.w / wSum : 0;
            // 对称处理所有可动项：此处移动自己 e.w/wSum 份额
            const pen = minD - d;
            e.x += nx * pen * wSelf; e.z += nz * pen * wSelf;
            if (pass === 2 && pen > 0.02) overlapSum++;
          }
        }
      }
      if (e.kind === 'ped') { e.ref.x = e.x; e.ref.z = e.z; }
      else if (e.kind === 'animal') { e.ref.x = e.x; e.ref.z = e.z; }
    }
    // 每轮后把网格位置更新（重建桶内引用位置在对象上，下次查询读到最新 x/z）
    for (const e of SIM.colliders) {
      if (e.kind === 'ped' || e.kind === 'animal') { e.ref.x = e.x; e.ref.z = e.z; }
      if (e.w > 0) constrainAgentPosition(e.ref, e.kind === 'ped' ? 0.34 : e.r, e.ref.x, e.ref.z);
      if (e.kind === 'ped' || e.kind === 'animal') { e.x = e.ref.x; e.z = e.ref.z; }
    }
  }
  // 约束收敛后再做两轮纯分离投影（消除约束夹推把两名行人挤到 0.45m 以内的瞬时残余重叠）
  for (let fin = 0; fin < 2; fin++) {
    for (const e of SIM.colliders) {
      if (e.w <= 0 || (e.kind !== 'ped' && e.kind !== 'animal')) continue;
      const gx = Math.floor(e.x / cs), gz = Math.floor(e.z / cs);
      for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
        const arr = SIM.grid.get(hashCell(gx + ox, gz + oz)); if (!arr) continue;
        for (let k = 0; k < arr.length; k++) {
          const o = arr[k];
          if (o === e || o.w <= 0) continue;
          const dx = e.x - o.x, dz = e.z - o.z, d2 = dx * dx + dz * dz, minD = e.r + o.r;
          if (d2 < minD * minD && d2 > 1e-10) {
            const d = Math.sqrt(d2), pen = minD - d, wSum = e.w + o.w;
            e.x += dx / d * pen * (e.w / wSum); e.z += dz / d * pen * (e.w / wSum);
            if (o.kind === 'ped' || o.kind === 'animal') { o.x -= dx / d * pen * (o.w / wSum); o.z -= dz / d * pen * (o.w / wSum); o.ref.x = o.x; o.ref.z = o.z; }
          }
        }
      }
    }
    for (const e of SIM.colliders) if (e.w > 0 && (e.kind === 'ped' || e.kind === 'animal')) { e.ref.x = e.x; e.ref.z = e.z; }
  }
  // 最后保证所有行人步态相位、朝向与脚下高度一致
  for (const e of SIM.crowdEntries) e.ref.y = surfaceYAt(e.ref.x, e.ref.z);
  for (const e of SIM.crowdEntries) {
    const p = e.ref;
    p.phase = (p.phase + p.speed * dt * 3.0) % TAU;
    if (p.speed > 0.14) p.yaw = angLerp(p.yaw, Math.atan2(p.vx, p.vz), Math.min(1, dt * 8));
  }

  // 牵骆驼的驼夫随骆驼侧旁行走
  for (const p of S.peds) {
    if (!p.leadAnimal) continue;
    const a = p.leadAnimal;
    const [hx, hz] = rotXZ(a.x, a.z, a.yaw, p.leadSide * 1.55, 0.85);
    p.x = hx; p.z = hz; p.y = surfaceYAt(hx, hz); p.yaw = a.yaw;
    p.speed = a.speed; p.phase = a.phase;
  }
  // 牲口骑手下鞍高度与步幅同步
  for (const item of S.attachedRiders) {
    const a = item.a, p = item.p;
    const backH = a.sp === 'horse' ? 2.05 : a.sp === 'camel' ? 2.62 : 1.66;
    p.x = a.x + Math.sin(a.yaw) * 0.05; p.z = a.z + Math.cos(a.yaw) * 0.05;
    p.y = surfaceYAt(a.x, a.z) + backH * (a.scale || 1) - 1.32;
    p.yaw = a.yaw; p.phase = a.phase; p.speed = a.speed;
  }

  // 统计残余小距离对数（调试用）
  if ((S.frameCounter = (S.frameCounter || 0) + 1) % 30 === 0) {
    let close = 0, minD = 99;
    const peds = S.peds.filter(p => !p.attached && p.route);
    for (let i = 0; i < peds.length; i++) {
      for (let j = i + 1; j < peds.length; j++) {
        const d = Math.hypot(peds[i].x - peds[j].x, peds[i].z - peds[j].z);
        if (d < minD) minD = d;
        if (d < 0.45) close++;
      }
    }
    SIM.overlapResidual = close; SIM.minPairD = minD;
  }
  S.timeUniform.value = S.simT;
}

// 每帧渲染前把所有实例矩阵写进 InstancedMesh（模拟与渲染解耦）
function renderDynamicActors() {
  for (const k of Object.keys(PPL_POOLS)) PPL_POOLS[k].reset();
  for (const k of Object.keys(AN_POOLS)) AN_POOLS[k].reset();
  for (const k of Object.keys(V_POOLS)) V_POOLS[k].reset();
  for (const p of S.peds) renderPerson(p);
  for (const a of S.animals) renderAnimal(a);
  for (const v of S.vehicles) renderVehicle(v);
  for (const k of Object.keys(PPL_POOLS)) PPL_POOLS[k].flush();
  for (const k of Object.keys(AN_POOLS)) AN_POOLS[k].flush();
  for (const k of Object.keys(V_POOLS)) V_POOLS[k].flush();
  updateAmbientFX();
}
