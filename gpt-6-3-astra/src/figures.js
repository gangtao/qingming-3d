let population = 0;
const robes = [
  0x536766, 0x47505b, 0x998368, 0xd5ba8e, 0x8f5140, 0x746458, 0xb1aa90,
  0xe7d6b6,
];
function person(x, y, z, a = 0, job = "walk", travel = 0, p = rnd(0, 6)) {
  population++;
  group(
    x,
    y,
    z,
    a,
    () => {
      let cloth = pick(robes),
        skin = 0xc58e62,
        sit = job === "sit" || job === "ride",
        hat = job === "carry" || job === "pull" || rnd() < 0.18;
      if (travel) move(travel, 0, 0, 1.2, p);
      else if (!drift[3]) move(0.022, 0.013, 0, 1.8, p);
      const h = sit ? -0.42 : 0;
      group(0, h, 0, 0, () => {
        swing = [0.019, 0.019, 0];
        cone(0, 0.68, 0, 0.59, 0.82, 0.53, cloth);
        ball(0, 1.06, 0, 0.43, 0.59, 0.51, cloth);
        post(0, 0.91, 0, 0.45, 0.085, 0.49, ink);
        for (let s of [-1, 1]) {
          beam([0.12, 1.32, 0.135 * s], [0.22, 1.07, -0.04 * s], 0.047, ivory);
        }
        ball(0.025, 1.48, 0, 0.31, 0.39, 0.32, skin);
        ball(0, 1.62, 0, 0.36, 0.19, 0.36, ink);
        if (hat) cone(0, 1.73, 0, 0.7, 0.23, 0.7, bamboo);
        else if (rnd() > 0.5) ball(-0.06, 1.76, 0, 0.15, 0.17, 0.15, ink);
        else box(-0.13, 1.67, 0, 0.12, 0.052, 0.55, ink);
        ball(0.177, 1.465, 0, 0.07, 0.07, 0.062, skin);
        for (let s of [-1, 1])
          ball(0.161, 1.51, s * 0.068, 0.026, 0.026, 0.024, ink);
        if (job === "carry") {
          beam([-0.92, 1.31, 0], [0.92, 1.31, 0], 0.05, bamboo);
          for (let s of [-1, 1]) {
            for (let t of [-1, 1])
              beam([s * 0.84, 1.31, 0], [s * 0.84, 0.5, t * 0.21], 0.017, wood);
            post(s * 0.84, 0.45, 0, 0.48, 0.38, 0.48, bamboo);
            post(s * 0.84, 0.6, 0, 0.5, 0.04, 0.5, wood);
          }
        }
        if (job === "pack") post(-0.32, 1, 0, 0.44, 0.69, 0.46, bamboo);
        for (let s of [-1, 1]) {
          let reach =
            job === "watch" && s === 1
              ? 1.61
              : job === "carry"
                ? 1.32
                : sit || job === "pull" || job === "row"
                  ? 1.13
                  : 0.8;
          swing = [s * 0.09, job === "sit" ? 0.15 : 0.04, 0];
          beam([0, 1.21, s * 0.235], [0.31, reach, s * 0.27], 0.204, cloth);
          ball(0.36, reach, s * 0.27, 0.137, 0.135, 0.126, skin);
          swing = [sit || !travel ? 0.015 : s * 0.22, 0.035, 0];
          beam(
            [0, 0.52, s * 0.123],
            [sit ? 0.33 : s * 0.1, 0.13, s * 0.14],
            0.145,
            cloth,
          );
          ball(
            sit ? 0.39 : s * 0.1 + 0.05,
            0.085,
            s * 0.14,
            0.29,
            0.14,
            0.155,
            ink,
          );
        }
      });
    },
    rnd(0.92, 1.05),
  );
}
function animal(x, z, a, kind, rider = false, p = rnd(0, 6), travel = 1.2) {
  group(
    x,
    0,
    z,
    a,
    () => {
      move(travel, 0, 0, 1.2, p);
      let camel = kind === "camel",
        ox = kind === "ox",
        c =
          kind === "pig"
            ? 0xc49078
            : pick([0x855b3f, 0x554436, 0xa97b50, 0x705241]);
      ball(0, 0.99, 0, 1.94, 0.78, 0.76, c);
      beam([0.59, 1, 0], [0.97, 1.61, 0], 0.45, c);
      ball(1.13, 1.57, 0, 0.68, 0.43, 0.4, c);
      ball(1.41, 1.49, 0, 0.27, 0.3, 0.38, ink);
      beam([-0.86, 1.13, 0], [-1.14, 0.47, 0], 0.087, ink);
      beam([0.55, 1.21, 0], [0.85, 1.79, 0], 0.16, ink);
      for (let s of [-1, 1]) {
        if (camel) ball(0.36 * s, 1.31, 0, 0.62, 0.83, 0.56, c);
        if (ox) beam([1, 1.72, s * 0.12], [0.93, 1.94, s * 0.44], 0.067, ivory);
        cone(
          0.98,
          1.82,
          s * 0.127,
          0.145,
          kind === "donkey" ? 0.45 : 0.24,
          0.12,
          c,
        );
        ball(1.19, 1.64, s * 0.18, 0.061, 0.063, 0.053, ink);
        for (let t of [-1, 1]) {
          swing = [s * t * 0.17, 0.031, 0];
          beam([s * 0.6, 0.94, t * 0.2], [s * 0.65, 0.12, t * 0.23], 0.165, c);
          ball(s * 0.65, 0.089, t * 0.23, 0.25, 0.18, 0.19, ink);
        }
      }
      swing = [0, 0, 0];
      if (rider) {
        box(0, 1.34, 0, 0.84, 0.17, 0.85, red);
        person(0, 0.86, 0, 0, "ride");
      } else if (camel || kind === "donkey")
        for (let s of [-1, 1])
          ball(0, 1.16, s * 0.39, 0.89, 0.69, 0.46, bamboo);
    },
    { camel: 1.23, pig: 0.51, dog: 0.36, donkey: 0.82 }[kind] || 1,
  );
}
function cart(x, z, kind) {
  let p = rnd(0, 6);
  group(x, 0, z, 0, () => {
    move(1, 0, 0, 1.2, p);
    let chair = kind === "chair",
      single = kind === "barrow";
    box(0, 0.85, 0, 2, 0.16, 1.42, wood);
    for (let s of [-1, 1]) {
      box(0.35, 0.93, 0.57 * s, 4.8, 0.09, 0.09, bamboo);
      if (chair) person(2 * s, 0, 0, 0, "walk", 1, p);
      else if (!single || s === 1) {
        let zz = single ? 0 : s * 0.81;
        put("ring", 0, 0.68, zz, 1.38, 1.38, 1.38, ink);
        post(0, 0.68, zz, 0.23, 0.2, 0.23, wood);
        for (let j = 0; j < 12; j++) {
          let u = (j * pi) / 6;
          swing = [x, 0.68, 999];
          beam(
            [0, 0.68, zz],
            [0.64 * cos(u), 0.68 + 0.64 * sin(u), zz],
            0.054,
            bamboo,
          );
        }
        swing = [0, 0, 0];
      }
    }
    if (chair) {
      box(0, 1.59, 0, 1.43, 1.34, 1.28, red);
      cone(0, 2.46, 0, 2.45, 0.54, 2.28, wood);
      for (let s of [-1, 1]) {
        box(0, 1.78, s * 0.65, 0.84, 0.55, 0.035, ivory);
        for (let i = -3; i <= 3; i++)
          box(i * 0.12, 1.78, s * 0.68, 0.037, 0.57, 0.04, wood);
      }
    } else if (single) {
      person(-1.5, 0, 0, 0, "pull", 1, p);
      ball(0, 1.22, 0, 1.58, 0.86, 1.44, bamboo);
    } else {
      animal(2.32, 0, 0, "ox", false, p, 1);
      canopy(0, 1.35, 2.25, 0.81);
    }
  });
}
