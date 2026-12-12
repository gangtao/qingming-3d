bridge();
for (let s of [-1, 1]) {
  tree(-s * 22, s * 9, 1.15);
  tree(-s * 29, s * 7, 1.3);
  for (let j = 0; j < 3; j++)
    stall(-s * (13 + j * 4.2), 0.04, s * (18 - j * 1.51));
}
boat(9.3, 3, 0.04, 1, true);
boat(-15, -9, -0.26, 0.91, true);
for (let [x, s, k] of [
  [28, -1, 0.83],
  [47, 1, 0.94],
  [68, -1, 1],
  [89, -1, 1.06],
  [110, 1, 0.94],
  [126, -1, 0.84],
  [146, 0, 0.8],
  [166, 0, 0.57],
  [184, 0, 0.41],
  [-35, -1, 0.91],
  [-54, -1, 1],
  [-81, 1, 0.85],
  [-99, -1, 0.88],
  [-123, 0, 0.52],
]) {
  boat(x, river(x) + s * width(x) * 0.54, -0.08, k);
}
let inn = false;
for (let s of [-1, 1]) {
  for (let x = -139; x < 196; x += rnd(10.6, 14)) {
    let z = bank(x, s) + s * rnd(12, 15);
    if (abs(x) < 14 || (x > 121 && s === 1) || (x < -70 && s < 0)) continue;
    house(
      x,
      z,
      s === 1 ? pi : 0,
      rnd(7.1, 9.1),
      x > 53 ? 1 : pick([1, 1, 2]),
      x > -47 && s === 1 && !inn ? ((inn = true), "十千脚店") : "",
      x > 96,
    );
    if (rnd() < 0.54) tree(x + 5.35, z + s * 2, rnd(0.75, 1.15), rnd() > 0.33);
  }
  for (let x = -160; x < 208; x += rnd(6, 13))
    tree(x, s * rnd(36, 54), rnd(0.95, 1.9), rnd() < 0.34);
  for (let i = 0; i < 19; i++) {
    let x = -s * (12 + i * 4.45),
      z = bank(x, s) + s * 2.3;
    if (i % 3 !== 1) stall(x, 0.03, z, i % 4 !== 0);
  }
  for (let i = 0; i < 16; i++)
    person(s * 9 + rnd(-3, 3), 0, -s * rnd(15, 23), rnd(0, 6), "watch");
}
for (let i = 0; i < 7; i++) {
  let x = 66 + i * 2.6,
    z = bank(x, -1) - 1.5;
  person(x, 0, z, 0, "pull", 0.66, 1);
  beam([51, 2, river(51) - 8], [x, 1.1, z], 0.031, wood);
}
crowd(-151, -14, 132);
crowd(15, 201, 97);
cart(-57, road(-57), "barrow");
animal(37, road(37), 0, "horse", true);
label("汴河", 71, 5, river(71));
flush();

// Opposite quay, behind the moored grain boats.
for (let i = 0; i < 4; i++) {
  let x = -13 - i * 10.3,
    z = bank(x, -1);
  house(x, z - 6, 0, 8.4, 1, "", i === 1);
  stall(x + 1, 0, z - 1.91, i % 2 === 0);
  for (let j = 0; j < 4; j++) person(x - 4 + j, 0, z - 1.61, 0, "walk", 0.54);
}
tree(-5, -21, 1.34);
tree(8, 24, 1.22);
flush();
