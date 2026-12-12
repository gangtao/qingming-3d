function gate() {
  group(-248, 0, 2, pi / 2, () => {
    for (let s of [-1, 1]) {
      box(s * 27, 4, 0, 44, 8, 9, 0x93826d);
      for (let i = 0; i < 28; i++) {
        box(s * (5.54 + i * 1.55), 8.47, 0, 1.13, 1, 9, 0x85735c);
        for (let j = 0; j < 13; j++)
          for (let t of [-1, 1])
            box(
              s * (5.74 + i * 1.55 + (j % 2) * 0.55),
              0.32 + j * 0.61,
              t * 4.51,
              1.49,
              0.56,
              0.11,
              pick([0x96846e, 0xa28d73, 0x897d70]),
            );
      }
      box(s * 4.92, 3.46, 0, 0.41, 7, 9.4, wood);
    }
    box(0, 7.49, 0, 11, 2, 9.21, 0x8c795f);
    group(0, 8.4, 0, 0, () => {
      house(0, 0, pi, 16, 2);
      roof(3.51, 18.5, 9.4);
      for (let s of [-1, 1])
        for (let j = -8; j <= 8; j++) {
          post(j, 1.1, s * 4.21, 0.126, 1.4, 0.126, red);
          box(j, 1.79, s * 4.21, 1, 0.13, 0.15, wood);
        }
    });
    label("城门", 0, 19, 0);
  });
}
box(-324, 0.018, 0, 11, 0.031, 78, 0xd7bb89);
for (let i = -18; i <= 18; i += 2)
  person(-324 + 2 * sin(i), 0.04, i, pi / 2, "walk", 0.9);
for (let x = -382; x < -153; x += 12) {
  if (abs(x + 248) < 11 || abs(x + 324) < 8) continue;
  for (let s of [-1, 1]) {
    let name =
      s < 0
        ? { [-286]: "孙羊正店", [-346]: "赵太丞家", [-370]: "久住王员外家" }[x]
        : "";
    if (x > -226 && rnd() < 0.58) continue;
    house(
      x,
      road(x) + s * 11.5,
      s < 0 ? 0 : pi,
      rnd(8, 10.1),
      name ? 2 : 1,
      name,
    );
    if (rnd() < 0.47) stall(x, 0, road(x) + s * 5.2);
  }
}
for (let i = 0; i < 78; i++)
  tree(
    rnd(-391, -151),
    pick([-1, 1]) * rnd(21, 48),
    rnd(0.8, 1.84),
    rnd() < 0.32,
  );
for (let z = -34; z <= 34; z += 11)
  if (abs(z) > 13) for (let s of [-1, 1]) house(-324 + s * 9, z, (-s * pi) / 2);
gate();
crowd(-381, -154, 216, 4.2);
for (let i = 0; i < 5; i++) animal(-257 - i * 4, 2, 0, "camel");
for (let i = 0; i < 5; i++)
  animal(-337 + i * 1.81, road(-337) + 2, pi, i === 4 ? "dog" : "pig");
cart(-300, road(-300), "chair");
cart(-206, road(-206), "ox");
animal(-315, road(-315), 0, "horse", true);
for (let x = -380; x < 373; x += 32)
  group(x, 12, rnd(-20, 4), 0, () => {
    move(4, 0.43, 1, 0.48, x);
    for (let s of [-1, 1]) {
      swing = [0, 0.24, 0];
      beam([0, 0, 0], [0.18, 0.21, s * 0.64], 0.073, ink);
    }
  });
flush();
