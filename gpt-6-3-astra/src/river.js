function canopy(x, y, l, r) {
  for (let j = 0; j < 12; j++) {
    let pt = (i, t) => [t, y + r * sin((i * pi) / 12), r * cos((i * pi) / 12)];
    let a = pt(j, x),
      b = pt(j + 1, x);
    beam(a, b, l, j % 2 ? 0xb08a52 : 0xc19c64, 0.094);
    for (let t of [-0.5, -0.25, 0, 0.25, 0.5])
      beam(pt(j, x + l * t), pt(j + 1, x + l * t), 0.077, wood);
  }
}
function boat(x, z, a, k = 1, lower = false) {
  group(
    x,
    -1.09,
    z,
    a,
    () => {
      move(0.073, 0.076, 0.045, 1.04, rnd(0, 6));
      for (let i = -15; i <= 15; i++) {
        let u = i / 15,
          w = 3.53 - 2.14 * u ** 4,
          h = 0.76 + 0.94 * u ** 4;
        box(i * 0.5, h - 0.57, 0, 0.53, 1.12, w, wood);
        box(i * 0.5, h, 0, 0.54, 0.1, w + 0.04, 0xae814e);
        for (let s of [-1, 1]) {
          box(i * 0.5, h + 0.23, s * w * 0.49, 0.56, 0.36, 0.097, 0x815837);
          box(i * 0.5, h + 0.49, s * w * 0.49, 0.56, 0.072, 0.092, bamboo);
          if (i % 2 === 0)
            box(i * 0.5, h + 0.33, s * w * 0.49, 0.085, 0.49, 0.1, ink);
        }
      }
      box(-1, 1.25, 0, 6, 0.99, 2.76, 0x94653c);
      canopy(-1, 1.72, 6.2, 1.46);
      for (let s of [-1, 1]) {
        for (let j = -6; j < -4; j++) post(j, 2, s * 0.98, 0.12, 2, 0.12, wood);
        beam(
          [2.39, 1, s * 1.47],
          lower ? [-5, 3.68, 0] : [1.7, 9.5, 0],
          0.141,
          bamboo,
        );
        beam(
          [6.9, 2, s * 0.76],
          lower ? [-5, 3.68, 0] : [1.7, 9.5, 0],
          0.032,
          ink,
        );
      }
      box(-5.55, 3.08, 0, 2.37, 0.19, 2.5, slate);
      beam([-5.28, 2.35, 0], [-8.54, -0.46, 0], 0.24, wood);
      for (let i = 0; i < 4; i++) {
        let t = i === 0 ? -5.54 : 2.5 + i;
        person(
          t,
          0.85 + 0.94 * (t / 7.5) ** 4,
          ((i % 2) - 0.5) * 1.14,
          pi / 2,
          i % 2 ? "row" : "watch",
        );
        if (i % 2) {
          swing = [0.43, 0.18, 0];
          beam([t, 2.08, 0.51], [t - 1.7, -0.18, 3.2], 0.119, bamboo);
          swing = [0, 0, 0];
        }
      }
    },
    k,
  );
}
const arch = (t) => 4.94 * (1 - (t / 17) ** 2) + 0.14;
function bridge() {
  group(0, 0, 0, -0.54, () => {
    label("虹桥", 0, 8, 0);
    for (let j = -17; j < 17; j++) {
      let h = arch(j),
        v = arch(j + 1);
      for (let i = 0; i < 4; i++)
        box(
          0,
          h + ((v - h) * (i + 0.5)) / 4 - 0.13,
          j + (i + 0.5) / 4,
          8.5,
          0.25,
          0.253,
          i % 2 ? 0xaa7546 : 0xbc8b59,
        );
      for (let s of [-1, 1]) {
        let x = s * 4.14;
        post(x, h + 0.53, j, 0.15, 1.2, 0.15, wood);
        ball(x, h + 1.2, j, 0.21, 0.22, 0.21, bamboo);
        for (let r of [0.46, 1.04])
          beam([x, h + r, j], [x, v + r, j + 1], 0.12, wood);
        if (j % 3 === 0 && j < 14) {
          for (let b = 0; b < 4; b++)
            beam(
              [s * (4.1 - b * 1.07), h - 0.34, j],
              [s * (4.1 - b * 1.07), arch(j + 4) - 0.69, j + 4],
              0.33,
              wood,
            );
          beam([x, h - 1.25, j], [x, arch(j + 4) - 0.3, j + 4], 0.24, bamboo);
        }
        if (j % 2 === 0) person(s * 3.6, h, j, s > 0 ? 0 : pi, "watch");
      }
      if (j % 2 === 0)
        for (let i = -1; i <= 1; i++)
          person(
            i * 1.6 + rnd(-0.28, 0.28),
            h,
            j + rnd(-0.31, 0.31),
            (pick([-1, 1]) * pi) / 2,
            pick(["walk", "pack", "walk", "watch"]),
          );
    }
    for (let s of [-1, 1])
      for (let t of [-1, 1]) {
        let x = 4 * s,
          z = t * 12;
        post(x, 5.23, z, 0.174, 6, 0.174, red);
        cone(x, 8.31, z, 1.15, 0.41, 1.15, ink);
        ball(x, 8.73, z, 0.63, 0.28, 0.31, ivory);
      }
    for (let j of [-9, -4, 3, 8]) stall(-2.68, arch(j), j, false);
  });
}
