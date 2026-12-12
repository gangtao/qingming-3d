const $ = (s) => document.querySelector(s),
  canvas = renderer.domElement,
  nav = $("nav"),
  sliders = document.querySelectorAll("input");
let x,
  z,
  d,
  yaw,
  pitch,
  tags = false,
  dirty = true;
const rad = pi / 180;
function reset() {
  x = z = 0;
  d = innerWidth < 720 ? 80 : 55;
  yaw = innerWidth < 720 ? -0.15 : 0.21;
  pitch = 36 * rad;
  dirty = true;
}
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(innerWidth, innerHeight);
  dirty = true;
}
reset();
resize();
window.onresize = resize;
matchMedia("(max-width: 720px)").onchange = (event) => {
  $("details").open = !event.matches;
};
$("details").open = innerWidth > 720;
let hide = () => ($("#tip").style.opacity = 0);
document.addEventListener("pointerdown", hide, { once: true });
if (navigator.maxTouchPoints)
  $("#tip").textContent = "单指游览　双指缩放、旋转和俯仰";
function zoom(v) {
  let n = clamp(v, 3, 175);
  pitch = clamp(pitch + 0.145 * Math.log(n / d), 0.09, 1.48);
  d = n;
  dirty = true;
}
sliders[0].oninput = (e) => zoom(175 * Math.pow(3 / 175, e.target.value / 100));
sliders[1].oninput = (e) => {
  pitch = e.target.value * rad;
  dirty = true;
};
sliders[2].oninput = (e) => {
  yaw = e.target.value * rad;
  dirty = true;
};
$("button").onclick = (e) => {
  tags = !tags;
  e.target.classList.toggle("active", tags);
  dirty = true;
};
$("button:last-child").onclick = reset;
function pan(a, b) {
  let u = (d * 0.75) / innerHeight,
    v = u / Math.max(0.35, sin(pitch));
  x -= a * u * cos(yaw) + b * v * sin(yaw);
  z += a * u * sin(yaw) - b * v * cos(yaw);
  dirty = true;
}
const fingers = new Map();
function pair() {
  let [a, b] = fingers.values(),
    dx = a.clientX - b.clientX,
    dy = a.clientY - b.clientY;
  return [Math.hypot(dx, dy), Math.atan2(dy, dx), (a.clientY + b.clientY) / 2];
}
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, e);
};
canvas.onlostpointercapture =
  canvas.onpointercancel =
  canvas.onpointerup =
    (e) => fingers.delete(e.pointerId);
canvas.onpointermove = (e) => {
  let o = fingers.get(e.pointerId);
  if (!o) return;
  if (fingers.size === 2) {
    let [l, a, y] = pair();
    fingers.set(e.pointerId, e);
    let [m, b, t] = pair();
    zoom((d * Math.max(l, 1)) / Math.max(m, 1));
    yaw += a - b;
    pitch += (t - y) * 0.005;
  } else {
    let u = e.clientX - o.clientX,
      v = e.clientY - o.clientY;
    if (e.shiftKey || e.buttons === 2) {
      yaw -= u * 0.006;
      pitch += v * 0.005;
    } else pan(u, v);
    fingers.set(e.pointerId, e);
  }
  dirty = true;
};
canvas.onwheel = (e) => {
  e.preventDefault();
  hide();
  zoom(d * Math.exp(e.deltaY * 0.0014));
};
window.onkeydown = (e) => {
  if (e.target.tagName === "INPUT") return;
  let delta = {
    ArrowLeft: [55, 0],
    ArrowRight: [-55, 0],
    ArrowUp: [0, 55],
    ArrowDown: [0, -55],
  }[e.key];
  if (delta) pan(...delta);
  else if (["+", "=", "-"].includes(e.key))
    zoom(d * (e.key === "-" ? 1.13 : 0.88));
  else return;
  hide();
  e.preventDefault();
};
function jump(e) {
  x = clamp((e.clientX / innerWidth - 0.5) * 800, -382, 382);
  z = abs(x) < 18 ? 0 : road(x);
  dirty = true;
}
nav.onpointerdown = (e) => {
  nav.setPointerCapture(e.pointerId);
  jump(e);
};
nav.onpointermove = (e) => {
  if (nav.hasPointerCapture(e.pointerId)) jump(e);
};
function update() {
  dirty = false;
  x = clamp(x, -389, 389);
  z = clamp(z, -54, 54);
  pitch = clamp(pitch, 5 * rad, 85 * rad);
  yaw = Math.atan2(sin(yaw), cos(yaw));
  let h = 1.18;
  if (abs(x * cos(0.54) + z * sin(0.54)) < 4.3 && abs(z) < 15)
    h += Math.max(0, arch(z / cos(0.54))) * clamp((38 - d) / 22, 0, 1);
  camera.position.set(
    x + d * cos(pitch) * sin(yaw),
    h + d * sin(pitch),
    z + d * cos(pitch) * cos(yaw),
  );
  focus.value.set(x, h, z);
  camera.lookAt(x, h, z);
  camera.updateMatrixWorld();
  scene.fog.near = d * 0.79;
  scene.fog.far = d * 1.5 + 49;
  const size = clamp(d * 0.76, 17, 93);
  sun.position.set(x - 58, 102, z + 48);
  sun.target.position.set(x, 0, z);
  Object.assign(sun.shadow.camera, {
    left: -size,
    right: size,
    top: size,
    bottom: -size,
  });
  sun.shadow.camera.updateProjectionMatrix();
  renderer.shadowMap.needsUpdate = true;
  const frustum = new T.Frustum().setFromProjectionMatrix(
    new M().multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    ),
  );
  for (let [cx, obj, bounds] of chunks)
    obj.visible = abs(cx - x) < d * 1.52 + 52 && frustum.intersectsBox(bounds);
  let [title, desc] =
    x > 194
      ? ["郊野春色", "疏柳掩茅舍，驮队沿着田间小路入京。"]
      : x < -145
        ? ["城门街市", "驼队穿过城门，酒楼与茶肆沿街相接。"]
        : ["汴河虹桥", "漕船落桅过桥，桥上行人倚栏相望。"];
  $("h2").textContent = title;
  $("p").textContent = desc;
  let w =
    (d * 0.75 * (camera.aspect * abs(cos(yaw)) + abs(sin(yaw)) / sin(pitch))) /
    8;
  $("#range").style.cssText =
    "width:" + w + "%;left:" + (50 + x / 8 - w / 2) + "%";
  sliders[0].value = (100 * Math.log(d / 175)) / Math.log(3 / 175);
  sliders[1].value = pitch / rad;
  sliders[2].value = yaw / rad;
  for (let [el, pos] of labels) {
    let pt = pos.clone().project(camera);
    el.style.cssText =
      tags && abs(pt.z) < 1 && abs(pt.x) < 1
        ? "display:block;left:" +
          (50 + pt.x * 50) +
          "%;top:" +
          (50 - pt.y * 50) +
          "%"
        : "";
  }
}
let lastShadow = 0;
function render(now) {
  time.value = now * 0.001;
  for (let { o, x: origin, i } of smoke) {
    let t = (time.value * 0.72 + i * 0.61) % 5.49;
    o.visible = abs(origin - x) < 100;
    o.position.x = origin + t * 0.33 + 0.28 * sin(t * 2 + origin);
    o.position.y = 5.45 + t;
    o.scale.setScalar(0.44 + t * 0.32);
  }
  if (dirty) update();
  if (now - lastShadow > (d < 28 ? 60 : 190)) {
    renderer.shadowMap.needsUpdate = true;
    lastShadow = now;
  }
  renderer.render(scene, camera);
  requestAnimationFrame(render);
}
render(0);
