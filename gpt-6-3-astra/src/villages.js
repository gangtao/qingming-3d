const smoke = [];
function crowd(lo, hi, n, spread = 3) {
  for (let i = 0; i < n; i++) {
    let x = rnd(lo, hi);
    person(
      x,
      0.048,
      road(x) + rnd(-spread, spread),
      pick([0, pi]),
      pick(["walk", "walk", "pack", "carry", "watch"]),
      rnd(0.48, 1.92),
    );
  }
}
for (let x = 210; x < 410; x += 13) {
  for (let j = 0; j < 5; j++) {
    let z = rnd(-43, 40);
    if (abs(z - road(x)) > 9)
      tree(x + rnd(-5, 5), z, rnd(0.7, 1.64), rnd() < 0.44);
  }
  for (let s of [-1, 1])
    for (let i = 0; i < 8; i++)
      box(x, 0.013, road(x) + s * (10 + i * 1.53), 12, 0.06, 0.21, 0x9f935e);
}
for (let x of [217, 231, 248, 289, 302, 318, 348]) {
  house(x, road(x) - 13, rnd(-0.4, 0.4), rnd(7, 11), 1, "", true);
  group(x, 6, road(x) - 14, 0, () => {
    let puff = new T.MeshBasicMaterial({
      color: 0xf8eedc,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    for (let i = 0; i < 9; i++) {
      let o = new T.Mesh(shapes.round, puff);
      o.position.set(x, 6, road(x) - 14);
      scene.add(o);
      smoke.push({ o, x, i });
    }
  });
}
for (let i = 0; i < 4; i++)
  animal(361 - i * 3, road(361 - i * 3), pi, "donkey", i === 0);
cart(254, road(254), "chair");
cart(292, road(292), "ox");
crowd(203, 379, 53);
label("郊野春色", 256, 6, road(256));
flush();
