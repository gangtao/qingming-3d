/* ============================================================
 * 19-scene-grass  野草：树根、溪岸、壕边、河滩、土墙和土坡上一撮撮短草（原画树下水边的碎点子）
 *   只是看的，不算树也不算障碍；随机数自成一套，种多种少都不牵动别处。走近了才画。
 * ============================================================ */
function sowGrass() {
  const R = new RNG(4711),
    roads = [];
  for (const k in ROADS) if (k !== 'bridge') roads.push([catmull(ROADS[k], 6), ROAD_HW[k]]);
  // 离房屋、树干、摊子、水面和路面都让开一点
  const free = (x, z, gap = 0.25) => {
    if (x < -197 || x > 299 || z < -60 || z > 41) return false;
    if (SDF.smp(SDF.a, x, z) < gap) return false;
    if (x < 180 && x > -75 && riverSD(x, z) < 0.25) return false;
    if (x < -140 && x > -172 && moatSD(x, z) < 0.12) return false;
    if (x > 200 && brookSD(x, z) < 0.12) return false;
    for (const [p, w] of roads) if (polyDist(p, x, z) < w + 0.35) return false;
    return true;
  };
  const put = (x, z, s, gap) => {
    if (free(x, z, gap)) Trees.sow('grass' + R.i(3), x, z, s, R.r(0.88, 1.16), R.f() * TAU);
  };
  // 一处长一丛：中间高、边上矮
  const clump = (x, z, n, r, s) => {
    for (let i = 0; i < n; i++) {
      const a = R.f() * TAU,
        q = Math.sqrt(R.f());
      put(x + Math.cos(a) * q * r, z + Math.sin(a) * q * r * 0.6, s * R.r(0.75, 1.15) * (1.12 - 0.4 * q));
    }
  };
  // 树根下
  for (const I of Trees.inst) {
    if (I.x < -196 || I.h < 3) continue;
    const n = I.x > 96 ? R.i(5) + 4 : I.x < -172 ? R.i(4) + 3 : R.i(4) + 1;
    for (let i = 0; i < n; i++) {
      const a = R.f() * TAU,
        d = 0.55 + R.f() * R.f() * 1.9;
      put(I.x + Math.cos(a) * d, I.z + Math.sin(a) * d * 0.8, R.r(0.7, 1.15), 0.02);
    }
  }
  // 沿岸：out 为离水边多远，den 为每米几撮，疏密随噪声一段一段的
  const along = (pts, hw, sides, out, den, seed) => {
    const p = new Path(pts, 0.5);
    for (let s = 0; s < p.len; s += 1 / den) {
      const c = noise2(s * 0.16, seed);
      if (R.f() > (c - 0.34) * 3.2) continue;
      const g = R.pick(sides),
        a = p.at(s + R.r(-0.4, 0.4), g * (hw(s / p.len) + R.r(out[0], out[1])));
      put(a[0], a[1], R.r(0.75, 1.25));
    }
  };
  for (const B of BROOK_D) along(B, f => B[Math.min(B.length - 1, Math.round(f * (B.length - 1)))][2], [1, -1], [0.3, 1.5], 2.6, 5);
  along(catmull(MOAT, 6), () => MOAT_HW, [1, -1], [0.4, 2.6], 2.2, 17);
  along(BANK_F, () => 0, [1, -1], [1.6, 3.4], 0.9, 29);
  along(BANK_N, () => 0, [1, -1], [0.7, 3.0], 1.1, 41);
  // 土墙的坡上、脚下
  RAMPART.forEach((L, i) => along(L, () => 0, [1, -1], [0.2, 8.6], 13, 60 + i));
  // 郊野：坡上路边，三五丛一处
  for (let i = 0; i < 620; i++) {
    const x = R.r(104, 298),
      z = R.r(-46, 39),
      k = noise2(x * 0.11 + 3, z * 0.17 + 7);
    if (k > 0.52 && R.f() < sstep(100, 150, x) && !(z < -23 && R.f() < 0.7)) clump(x, z, R.i(4) + 2, 1.5, R.r(0.8, 1.2));
  }
}
