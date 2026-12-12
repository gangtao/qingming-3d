function roof(y, w, d, straw = false) {
  let tile = straw ? 0xb59056 : pick([0x565453, 0x635b50, 0x514e48, 0x706453]);
  let N = Math.ceil(w / 0.32);
  for (let i = 0; i <= N; i++) {
    let u = (i / N) * 2 - 1,
      x = (u * w) / 2,
      lift = 0.61 * u ** 8;
    for (let s of [-1, 1]) {
      let A = [x, y + 1.87 + lift * 0.46, 0],
        B = [x, y + 0.48 + lift * 0.6, d * s * 0.26],
        C = [x, y + lift, s * d * 0.5];
      for (let [a, b] of [
        [A, B],
        [B, C],
      ]) {
        beam(a, b, w / N + 0.026, tile, 0.18);
        a[1] += 0.1;
        b[1] += 0.1;
        beam(
          a,
          b,
          straw ? 0.085 : 0.089,
          straw ? pick([bamboo, 0xc9a465, 0xa88349]) : 0x878071,
        );
        a[1] -= 0.1;
        b[1] -= 0.1;
      }
    }
  }
  beam([-w / 2, y + 1.99, 0], [w / 2, y + 1.99, 0], 0.3, ink);
  for (let s of [-1, 1])
    beam(
      [s * w * 0.41, y + 2, 0],
      [s * (w * 0.5 + 0.32), y + 2.57, 0],
      0.25,
      ink,
    );
}
function sign(text, x, y, z) {
  let cv = document.createElement("canvas");
  cv.width = 128;
  cv.height = 128 * text.length;
  let ctx = cv.getContext("2d");
  ctx.fillStyle = "#ebcf92";
  ctx.fillRect(0, 0, 128, cv.height);
  ctx.fillStyle = "#342319";
  ctx.font = "106px KaiTi, STKaiti, serif";
  ctx.textAlign = "center";
  Array.from(text).forEach((c, i) => ctx.fillText(c, 64, 109 + 128 * i));
  let plane = new T.Mesh(
    new T.PlaneGeometry(0.8, 0.8 * text.length),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(cv),
      side: T.DoubleSide,
    }),
  );
  plane.position.set(x, y, z);
  plane.applyMatrix4(frame);
  scene.add(plane);
  label(text, x, y + 0.46 * text.length, z);
}
function house(x, z, a = 0, w = 9, levels = 1, name = "", straw = false) {
  building = 1;
  group(x, 0, z, a, () => {
    box(0, 0.15, 0, w, 0.34, 6.4, 0x94816b);
    for (let j = 0; j < levels; j++) {
      group(0, j * 3.46, 0, 0, () => {
        box(0, 1.8, -2.45, w, 3.22, 0.16, 0xdec392);
        box(0, 3.41, 0, w + 0.35, 0.25, 5.83, wood);
        for (let s of [-1, 1]) {
          box(s * w * 0.49, 1.85, 0, 0.18, 3.35, 5, 0xd4b987);
          for (let i = -3; i <= 3; i++)
            post((i * w) / 6, 1.91, s * 2.55, 0.19, 3.5, 0.19, wood);
          box(0, 3.1, s * 2.58, w + 0.5, 0.21, 0.23, wood);
          for (let i = 0; i < 2; i++) {
            let xx = s * w * (0.25 + i / 6);
            box(xx, 1.64, 2.43, w / 6, 2.65, 0.13, wood);
            box(xx, 1.98, 2.53, w / 6 - 0.16, 1.46, 0.08, 0xc3a879);
            for (let k = -2; k <= 2; k++) {
              box(xx + (k * w) / 36, 1.98, 2.59, 0.043, 1.55, 0.065, ink);
              box(xx, 1.98 + k * 0.32, 2.59, w / 6, 0.045, 0.066, ink);
            }
          }
        }
        if (j) {
          box(0, 0.26, 3.04, w, 0.21, 1.41, wood);
          box(0, 1.26, 3.65, w, 0.107, 0.11, red);
          for (let i = 0; i <= 24; i++)
            post(w * (i / 24 - 0.5), 0.77, 3.65, 0.081, 1, 0.081, wood);
        }
        if (!straw && rnd() < 0.78) {
          box(0, 0.95, 1.59, 1.71, 0.14, 0.9, bamboo);
          for (let s of [-1, 1]) {
            box(0.98 * s, 0.55, 1.54, 0.51, 0.52, 0.54, wood);
            person(s * 0.96, 0.76, 1.53, s > 0 ? pi : 0, "sit");
            post(s * 0.39, 1.1, 1.6, 0.16, 0.2, 0.16, ivory);
          }
        }
      });
    }
    roof(levels * 3.46 + 0.08, w + 1.52, 7.8, straw);
    if (name) {
      sign(name, -w * 0.24, 3.57, 4.38);
      beam([w * 0.4, 3, 3], [w * 0.4, 6.6, 4.5], 0.085, wood);
      for (let j = 0; j < 11; j++)
        group(w * 0.4 + 0.07 * j, 6.44 - j * 0.027, 4.5, 0, () => {
          move(0, 0.05, j * 0.029, 2.8, -j * 0.38);
          box(
            0,
            0,
            0,
            0.093,
            j === 10 ? 0.53 : 0.94,
            0.049,
            j === 0 || j === 10 ? bamboo : red,
          );
        });
    }
    if (levels > 1)
      for (let s of [-1, 1]) {
        post(s * w * 0.34, 3, 4.48, 0.21, 6, 0.21, red);
        for (let j = 0; j < 6; j++)
          ball(
            s * w * 0.34,
            4 + 0.34 * j,
            4.48,
            0.53,
            0.51,
            0.53,
            j % 2 ? red : bamboo,
          );
        beam([0, 5.94, 4.48], [s * w * 0.34, 4.52, 4.48], 0.22, red);
        cone(s * w * 0.34, 6.29, 4.48, 1.43, 0.91, 1.43, slate);
      }
  });
  building = 0;
}
function tree(x, z, k = 1, willow = true) {
  group(
    x,
    0,
    z,
    rnd(0, 6),
    () => {
      let bark = 0x554234;
      beam([0, 0, 0], [0.53, 2.5, 0], 0.79, bark);
      for (let j = 0; j < 8; j++) {
        let u = j * 2.4,
          r = rnd(1.4, 3.51),
          X = cos(u) * r,
          Z = sin(u) * r,
          Y = rnd(4, 6.7);
        beam([0, 0.67, 0], [X * 0.39, 0.04, Z * 0.39], 0.24, bark);
        let a = [0.52, 2.27, 0],
          b = [0.58 + X * 0.5, Y * 0.61, Z * 0.4],
          c = [X, Y, Z];
        beam(a, b, 0.32, bark);
        beam(b, c, 0.17, bark);
        for (let t = 0; t < 5; t++) {
          let tip = [X + rnd(-1, 1), Y + rnd(0.2, 1.41), Z + rnd(-1, 1)];
          beam(t % 2 ? c : b, tip, 0.057, bark);
          if (willow) {
            group(...tip, 0, () => {
              move(0.104, 0.017, 0.04, 1.44, rnd(0, 2));
              let l = rnd(0.69, 2.86);
              beam([0, 0, 0], [0.24, -l, 0.03], 0.036, 0x716735);
              for (let i = 0; i < 3; i++)
                ball(
                  i * 0.09,
                  -l * i * 0.37,
                  0,
                  0.23,
                  0.47,
                  0.18,
                  pick([0x949044, 0x828241, 0xa39857]),
                );
            });
          } else
            for (let n of [-1, 1])
              beam(
                tip,
                [
                  tip[0] + 0.55 * n + 0.21 * sin(j),
                  tip[1] + 0.6 + 0.25 * cos(t),
                  tip[2] + 0.45 * cos(j + n),
                ],
                0.032,
                bark,
              );
        }
      }
    },
    k,
  );
}
function stall(x, y, z, shade = true) {
  group(x, y, z, 0, () => {
    box(0, 0.81, 0, 2.2, 0.14, 0.94, bamboo);
    for (let s of [-1, 1]) box(s * 0.85, 0.4, 0, 0.14, 0.82, 0.78, wood);
    let c = pick([0xab5733, 0x869159, 0xcf903a, ivory]);
    for (let i = 0; i < 15; i++)
      ball(
        ((i % 5) - 2) * 0.36,
        0.99,
        Math.floor(i / 5) * 0.25 - 0.25,
        0.3,
        rnd(0.22, 0.47),
        0.26,
        c,
      );
    if (shade) {
      post(0, 1.32, -0.5, 0.075, 2.7, 0.075, wood);
      cone(
        0,
        2.74,
        -0.5,
        3.56,
        0.68,
        3.56,
        pick([0xb86742, 0xd8ab64, 0xdccb95, 0x837558]),
      );
      for (let j = 0; j < 12; j++)
        beam(
          [0, 3.1, -0.5],
          [1.74 * sin((j * pi) / 6), 2.41, 1.74 * cos((j * pi) / 6) - 0.5],
          0.034,
          wood,
        );
    }
    person(0.55, 0, -0.73, -pi / 2, "watch");
  });
}
