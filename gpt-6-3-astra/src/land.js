// One reference tile spans 50 units. Positive X points toward the beginning.
const river = (x) => 12 * Math.tanh(x / 29) + 3 * sin(x / 28);
const width = (x) =>
  clamp(Math.min((x + 146) * 0.32, (207 - x) * 0.23), 0, 14) +
  0.65 * cos(x / 11);
const bank = (x, s) => river(x) + s * Math.max(0, width(x));
const road = (x) =>
  x > 195
    ? 4 + 6 * sin(x / 19)
    : x > 18
      ? bank(x, -1) - 6
      : x > -155
        ? bank(x, 1) + 6
        : 2 + 2 * sin((x + 250) / 15);
shapes.path = new T.CylinderGeometry(0.5, 0.5, 1, 24);
function land() {
  for (let x = -460; x < 460; x += 2) {
    let wet = width(x) > 0 && x > -146 && x < 207;
    if (wet) {
      box(x, -1.35, river(x), 2.01, 0.4, 2 * width(x) + 2, 0x83948a);
      for (let i = 0; i < 12; i++) {
        group(x, -1.125, rnd(bank(x, -1), bank(x, 1)), 0, () => {
          move(0.18, 0.008, 0, 1.2, rnd(0, 6));
          box(
            0,
            0,
            0,
            rnd(0.3, 2),
            0.012,
            rnd(0.018, 0.07),
            pick([0xcac5a2, 0xa8b29a, 0x647d74]),
          );
        });
      }
    }
    for (let s of [-1, 1]) {
      let z = wet ? bank(x, s) : 0;
      box(
        x,
        -1.51,
        z + s * 65,
        2.002,
        3,
        130,
        pick([0xb79f71, 0xb9a073, 0xb8a071]),
      );
      if (wet)
        for (let j = 0; j < 5; j++)
          ball(
            x + rnd(-1, 1),
            -0.68,
            z + rnd(-0.3, 0.3),
            rnd(0.6, 2.2),
            rnd(0.9, 1.4),
            1.35,
            pick([0x887659, 0x9d8b68, 0xad976c]),
          );
    }
    if (abs(x) > 17) {
      put("path", x, -0.034, road(x), 9, 0.11, x < -155 ? 12 : 8, 0xdec391);
      for (let j = 0; j < 8; j++)
        box(
          x + rnd(-1, 1),
          0.024,
          road(x) + rnd(-3, 3),
          rnd(0.15, 1.3),
          0.008,
          0.037,
          0xc8a977,
        );
    }
  }
}
land();
flush();
// Break up the banks with low sedges, scree and mooring posts.
group(0, 0, 0, 0, () => {
  let saved = seed;
  for (let s of [-1, 1])
    for (let x = -141; x < 201; x += rnd(0.65, 2.3)) {
      let z = bank(x, s) + s * 0.56;
      if (rnd() < 0.14) post(x, 0.41, z, 0.21, 0.96, 0.21, wood);
      for (let j = 0; j < 9; j++) {
        let a = x + rnd(-0.82, 0.82),
          b = z + rnd(-0.34, 0.44);
        beam(
          [a, 0, b],
          [a + rnd(-0.28, 0.28), rnd(0.12, 0.58), b + 0.11],
          0.044,
          pick([0x7b763a, 0x918b4e, 0xac975a]),
        );
      }
    }
  seed = saved;
});
flush();
