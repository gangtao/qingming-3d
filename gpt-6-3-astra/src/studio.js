"use strict";
const T = THREE,
  V = T.Vector3,
  M = T.Matrix4,
  pi = Math.PI,
  { sin, cos, abs, sqrt } = Math;
let seed = 731;
function rnd(a = 0, b = 1) {
  seed = (seed * 16807) % 2147483647;
  return a + ((b - a) * seed) / 2147483647;
}
const pick = (a) => a[Math.floor(rnd() * a.length)],
  clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ink = 0x352a27,
  wood = 0x69452f,
  bamboo = 0xb98950,
  ivory = 0xf2dfb5,
  red = 0x983d2d,
  slate = 0x545353;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(41, 1, 0.09, 440);
const renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
document.body.prepend(renderer.domElement);
scene.background = new T.Color(0xecd9b5);
scene.fog = new T.Fog(0xecd9b5, 45, 120);
scene.add(new T.HemisphereLight(0xfff6e9, 0xead4bb, 0.69));
const sun = new T.DirectionalLight(0xffedcf, 0.6);
scene.add(sun, sun.target);
sun.castShadow = true;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.far = 310;
const focus = { value: new V() },
  time = { value: 0 },
  mat = new T.MeshLambertMaterial();
mat.onBeforeCompile = (s) => {
  s.uniforms.clock = time;
  s.uniforms.focus = focus;
  s.uniforms.eye = { value: camera.position };
  s.vertexShader =
    "uniform float clock;attribute float building;varying float cut;attribute vec4 drift;attribute vec4 swing; varying vec3 worldP;\n" +
    s.vertexShader.replace(
      "#include <project_vertex>",
      `
 vec4 wp=instanceMatrix*vec4(transformed,1.);
 cut=building;
 float stepCycle=sin(clock*drift.w+swing.w);
 if(swing.z>500.){
   vec2 center=vec2(swing.x,swing.y);
   float a=-1.5*stepCycle;
   wp.xy=center+mat2(cos(a),sin(a),-sin(a),cos(a))*(wp.xy-center);
 }else wp.xyz+=swing.xyz*sin(clock*3.6+swing.w);
 wp.xyz+=drift.xyz*stepCycle;
 worldP=wp.xyz;
 vec4 mvPosition=modelViewMatrix*wp;
 gl_Position=projectionMatrix*mvPosition;`,
    );
  s.fragmentShader =
    "uniform vec3 focus,eye; varying float cut; varying vec3 worldP;\n" +
    s.fragmentShader.replace(
      "#include <fog_fragment>",
      `
 #include <fog_fragment>
 vec3 ray=focus-eye;
 float along=dot(worldP-eye,normalize(ray));
 if(cut>.5 && length(ray)<25. && along<length(ray)-4.5 )discard;
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 float wash=sin(worldP.x*2.+sin(worldP.z*3.))*cos(worldP.z*2.5+worldP.y);
 gl_FragColor.rgb+=.046*(grain-.5)+.014*wash;`,
    );
};
const shapes = {
  box: new T.BoxGeometry(),
  round: new T.SphereGeometry(0.5, 7, 5),
  pole: new T.CylinderGeometry(0.5, 0.5, 1, 5),
  cone: new T.CylinderGeometry(0.06, 0.5, 1, 12),
  ring: new T.TorusGeometry(0.46, 0.04, 5, 20),
};
// Use the same displacement for the sun's depth pass and the visible pass.
const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
depth.onBeforeCompile = (shader) => {
  const fragment = shader.fragmentShader;
  mat.onBeforeCompile(shader);
  shader.fragmentShader = fragment;
};
let building = 0;
let frame = new M(),
  drift = [0, 0, 0, 0],
  swing = [0, 0, 0],
  phase = 0;
const batches = new Map(),
  chunks = [],
  labels = [];
function group(x, y, z, a, fn, k = 1) {
  let old = [frame, drift, swing, phase];
  frame = frame.clone().multiply(
    new M()
      .makeRotationY(a)
      .scale(new V(k, k, k))
      .setPosition(x, y, z),
  );
  fn();
  [frame, drift, swing, phase] = old;
}
function move(x, y, z, speed, p) {
  let v = new V(x, y, z).applyMatrix3(new T.Matrix3().setFromMatrix4(frame));
  drift = [v.x, v.y, v.z, speed];
  phase = p;
}
function put(type, x, y, z, w, h, d, c, q) {
  const m = new M();
  if (q) m.makeRotationFromQuaternion(q);
  m.scale(new V(w, h, d))
    .setPosition(x, y, z)
    .premultiply(frame);
  let i = Math.floor(m.elements[12] / 32),
    key = i + type;
  if (!batches.has(key)) batches.set(key, { i, type, rows: [] });
  batches.get(key).rows.push([m, c, drift, swing, phase, building]);
}
const box = (...a) => put("box", ...a),
  ball = (...a) => put("round", ...a),
  post = (...a) => put("pole", ...a),
  cone = (...a) => put("cone", ...a);
function beam(a, b, r, c, flat = 0) {
  let v = new V(...b).sub(new V(...a)),
    l = v.length();
  if (l < 0.00001) return;
  let mid = new V(...a).addScaledVector(v, 0.5);
  put(
    flat ? "box" : "pole",
    ...mid.toArray(),
    r,
    l,
    flat || r,
    c,
    new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), v.normalize()),
  );
}
function flush() {
  for (let { i, type, rows } of batches.values()) {
    let g = shapes[type].clone(),
      o = new T.InstancedMesh(g, mat, rows.length);
    let a = [],
      b = [],
      flags = [];
    rows.forEach(([m, c, v, u, p, flag], j) => {
      flags.push(flag);
      o.setMatrixAt(j, m);
      o.setColorAt(j, new T.Color(c));
      a.push(...v);
      b.push(...u, p);
    });
    g.setAttribute(
      "building",
      new T.InstancedBufferAttribute(new Float32Array(flags), 1),
    );
    g.setAttribute(
      "drift",
      new T.InstancedBufferAttribute(new Float32Array(a), 4),
    );
    g.setAttribute(
      "swing",
      new T.InstancedBufferAttribute(new Float32Array(b), 4),
    );
    o.customDepthMaterial = depth;
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    let bounds = new T.Box3();
    for (let [m] of rows) {
      let center = new V().setFromMatrixPosition(m);
      let radius = m.getMaxScaleOnAxis() * 0.9 + 2;
      bounds.expandByPoint(center.clone().addScalar(radius));
      bounds.expandByPoint(center.addScalar(-radius));
    }
    scene.add(o);
    chunks.push([i * 32 + 16, o, bounds]);
  }
  batches.clear();
}
function label(name, x, y, z) {
  let el = document.createElement("aside");
  el.textContent = name;
  document.body.append(el);
  labels.push([el, new V(x, y, z).applyMatrix4(frame)]);
}
