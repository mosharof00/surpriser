// Four kittens bring the new year. They turn around with the numbers in the wrong
// order, notice, and trade places: 2072 becomes 2027.
import { AdditiveBlending, BufferAttribute, BufferGeometry, CatmullRomCurve3, ConeGeometry, Mesh, Points, RingGeometry, ShaderMaterial, TubeGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { blob, dress, TOY } from './toy.js';

const BODY = 0;
const HEAD = 1;
const EYE = 2;
const JOY = 3; // only seen when happy
const PAD = 4;
const CALM = 5; // only seen before that
const FLAME = 6;

const CREAM = [1, 0.95, 0.84];
const PINK = [1, 0.36, 0.58];
const DARK = [0.16, 0.1, 0.2];
const NOSE = [0.98, 0.52, 0.58];

const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
const blend = (a, b, t) => a.map((x, i) => x + (b[i] - x) * clamp(t));
// how far inside a round patch a point is, with a soft edge
const patch = (x, y, z, px, py, pz, r) => clamp((r - Math.hypot(x - px, y - py, z - pz)) / 0.022 + 0.5);

function tube(points, radius, color, part, pivot = [0, 0, 0], closed = false, steps = 40) {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)), closed);
  const out = [dress(new TubeGeometry(curve, steps, radius, 10, closed), color, part, pivot)];
  if (!closed) for (const p of [points[0], points.at(-1)]) out.push(blob(color, part, p, [radius, radius, radius], [0, 0, 0], null, 10));
  if (part === JOY || part === CALM) out.forEach((g) => { for (let i = 0; i < g.attributes.aPivot.count; i++) g.attributes.aPivot.setXYZ(i, ...pivot); });
  return { parts: out, curve };
}

// ---- the numbers: pink cake with little drops of cream ----
const oval = Array.from({ length: 12 }, (_, i) => [Math.sin((i / 12) * Math.PI * 2) * 0.092, 0.168 + Math.cos((i / 12) * Math.PI * 2) * 0.158]);
const STROKES = {
  2: [[[-0.098, 0.245], [-0.066, 0.306], [0.004, 0.328], [0.076, 0.3], [0.098, 0.236], [0.066, 0.166], [-0.01, 0.092], [-0.098, 0.012]], [[-0.098, 0.012], [0, 0.012], [0.108, 0.012]]],
  0: [oval],
  7: [[[-0.1, 0.318], [0, 0.318], [0.102, 0.318]], [[0.102, 0.318], [0.052, 0.214], [0.012, 0.11], [-0.018, 0.008]]],
};

function cake(digit) {
  const x0 = 0;
  const y0 = 0.118;
  const z0 = 0.315;
  const parts = [blob([1, 0.985, 0.97], BODY, [x0, y0 - 0.05, z0], [0.185, 0.016, 0.12], [0, 0, 0], null, 14)];
  for (const stroke of STROKES[digit]) {
    const path = stroke.map(([x, y]) => [x0 + x, y0 + y, z0]);
    const { parts: line, curve } = tube(path, 0.043, PINK, BODY, [0, 0, 0], digit === 0);
    parts.push(...line);
    const drops = Math.round(curve.getLength() / 0.052);
    for (let i = 0; i < drops + (digit === 0 ? 0 : 1); i++) {
      const p = curve.getPointAt(i / drops);
      parts.push(blob(CREAM, BODY, [p.x, p.y, p.z + 0.038], [0.0175, 0.0175, 0.014], [0, 0, 0], null, 6));
    }
  }
  const top = y0 + 0.36;
  parts.push(...tube([[x0, top, z0], [x0, top + 0.025, z0], [x0, top + 0.05, z0]], 0.0125, (x, y) => (Math.sin(y * 210) > 0 ? [1, 1, 1] : [0.5, 0.74, 1]), BODY, [0, 0, 0], false, 28).parts);
  const flame = [x0, top + 0.103, z0];
  const drop = (v) => {
    const up = (v.y + 1) / 2;
    v.x *= 1 - up * 0.72;
    v.z *= 1 - up * 0.72;
  };
  parts.push(blob((x, y) => blend([1, 0.62, 0.2], [1, 0.9, 0.5], (y - flame[1] + 0.04) / 0.07), FLAME, flame, [0.026, 0.05, 0.026], [0, 0, 0], drop, 12));
  parts.push(blob([1, 0.99, 0.86], FLAME, [flame[0], flame[1] - 0.012, flame[2] + 0.014], [0.0125, 0.026, 0.0125], [0, 0, 0], drop, 8));
  return { parts, flame };
}

// ---- a kitten ----
function kitten({ fur, digit, side, paw, iris, hat }) {
  const at = (f) => (typeof f === 'function' ? f : () => f);
  const coat = at(fur);
  const sock = paw ?? ((x, y, z) => blend(coat(x, y, z), [1, 1, 1], 0.45));
  const H = [0, 0.83, 0.04];
  const ear = (v) => {
    const up = (v.y + 1) / 2;
    v.x *= 1 - Math.pow(up, 1.25) * 0.86;
    v.z *= 1 - up * 0.6;
  };
  const { parts: numbers, flame } = cake(digit);
  const body = [
    blob(coat, BODY, [0, 0.285, -0.02], [0.205, 0.275, 0.18], [0, 0, 0], (v) => { v.x *= 1 - (v.y + 1) * 0.12; v.z *= 1 - (v.y + 1) * 0.1; }, 30),
    // the tail
    ...tube([[side * 0.08, 0.1, -0.16], [side * 0.24, 0.09, -0.24], [side * 0.325, 0.2, -0.22], [side * 0.29, 0.33, -0.2]], 0.042, coat, BODY).parts,
  ];
  const head = [
    blob(coat, HEAD, H, [0.248, 0.205, 0.205], [0, 0, 0], (v) => { v.x *= 1 + 0.05 * (1 - Math.abs(v.y)); }, 34),
    // muzzle and nose
    blob([1, 0.985, 0.97], HEAD, [0.036, 0.772, 0.222], [0.047, 0.036, 0.032], [0, 0.2, 0], null, 14),
    blob([1, 0.985, 0.97], HEAD, [-0.036, 0.772, 0.222], [0.047, 0.036, 0.032], [0, -0.2, 0], null, 14),
    blob(NOSE, HEAD, [0, 0.8, 0.253], [0.02, 0.0135, 0.012], [0, 0, 0], (v) => { v.x *= 0.65 + (v.y + 1) * 0.25; }, 10),
    ...tube([[-0.036, 0.77, 0.255], [-0.02, 0.76, 0.259], [0, 0.774, 0.258], [0.02, 0.76, 0.259], [0.036, 0.77, 0.255]], 0.0048, DARK, CALM, [0, 0.768, 0.25]).parts,
    // the open, happy mouth
    blob([0.62, 0.16, 0.27], JOY, [0, 0.748, 0.24], [0.034, 0.034, 0.022], [0.15, 0, 0], (v) => { if (v.y > 0.25) v.y = 0.25 + (v.y - 0.25) * 0.2; }, 14),
    blob([1, 0.55, 0.62], JOY, [0, 0.733, 0.252], [0.02, 0.014, 0.013], [0.15, 0, 0], null, 10),
  ];
  // a party hat, a little crooked
  const cone = new ConeGeometry(0.082, 0.2, 28, 10);
  cone.translate(0, 0.1, 0).rotateZ(side * 0.16).translate(-side * 0.012, 1.012, 0.035);
  head.push(dress(cone, (x, y) => ((y - 1.0 - x * side * 0.16) * 26) % 2 < 1 ? hat[0] : hat[1], HEAD, [0, 0, 0]));
  head.push(blob([1, 0.97, 0.9], HEAD, [-side * 0.045, 1.215, 0.035], [0.034, 0.034, 0.034], [0, 0, 0], null, 12));
  for (const s of [1, -1]) {
    head.push(blob(coat, HEAD, [s * 0.148, 1.012, 0.02], [0.082, 0.1, 0.045], [0, -s * 0.12, -s * 0.3], ear, 16));
    head.push(blob([1, 0.72, 0.74], HEAD, [s * 0.146, 1.0, 0.045], [0.05, 0.072, 0.03], [0, -s * 0.12, -s * 0.3], ear, 12));
    // big round eyes
    const e = [s * 0.1, 0.842, 0.217];
    const turn = [0, s * 0.38, 0];
    head.push(blob(iris, EYE, e, [0.046, 0.052, 0.02], turn, null, 16));
    head.push(blob(DARK, EYE, [e[0] + s * 0.001, e[1], e[2] + 0.007], [0.035, 0.044, 0.019], turn, null, 16));
    head.push(blob([1, 1, 1], EYE, [e[0] + 0.014, e[1] + 0.017, e[2] + 0.027], [0.0125, 0.0135, 0.006], turn, null, 8));
    head.push(blob([1, 1, 1], EYE, [e[0] - 0.012, e[1] - 0.017, e[2] + 0.025], [0.006, 0.0065, 0.004], turn, null, 8));
    // and the same eyes, laughing
    const c = [e[0], e[1] - 0.002, e[2] + 0.02];
    head.push(...tube([[c[0] - 0.04, c[1] - 0.012, c[2] - (s < 0 ? 0.014 : -0.002)], [c[0], c[1] + 0.024, c[2] + 0.006], [c[0] + 0.04, c[1] - 0.012, c[2] - (s > 0 ? 0.014 : -0.002)]], 0.0085, DARK, JOY, c, false, 20).parts);
    head.push(blob([1, 0.6, 0.64], HEAD, [s * 0.158, 0.782, 0.17], [0.034, 0.02, 0.016], [0, s * 0.75, 0], null, 10));
    // arms around the plate, and two small feet
    body.push(...tube([[s * 0.13, 0.37, 0.05], [s * 0.198, 0.24, 0.15], [s * 0.165, 0.115, 0.275]], 0.052, coat, BODY).parts);
    body.push(blob(sock, BODY, [s * 0.165, 0.1, 0.31], [0.052, 0.045, 0.05], [0, 0, 0], null, 12));
    body.push(blob(sock, BODY, [s * 0.1, 0.045, 0.11], [0.068, 0.045, 0.09], [0, s * 0.15, 0], null, 14));
  }
  // a little floe of ice, a different shape for each of them
  const floe = new RingGeometry(0.001, 0.335, 60, 8);
  floe.rotateX(-Math.PI / 2);
  for (let i = 0; i < floe.attributes.position.count; i++) {
    const p = floe.attributes.position;
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const r = Math.hypot(p.getX(i), p.getZ(i)) / 0.335;
    const k = 1 + (Math.sin(a * 3 + digit * 2) * 0.04 + Math.sin(a * 5 + side) * 0.025) * r;
    p.setXYZ(i, p.getX(i) * k, r > 0.99 ? -0.02 : 0.03, p.getZ(i) * k);
  }
  const ice = (x, _, z) => {
    const r = Math.hypot(x, z) / 0.335;
    return blend(blend([0.62, 0.8, 0.92], [0.93, 0.98, 1], (r - 0.3) / 0.45), [0.55, 0.84, 0.95], (r - 0.88) / 0.1);
  };
  // a bigger head on a smaller body: that is most of what makes a kitten
  const big = 1.16;
  for (const g of head) {
    for (const name of ['position', 'aPivot']) {
      const p = g.attributes[name];
      for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * big, 0.735 + (p.getY(i) - H[1]) * big, 0.05 + (p.getZ(i) - H[2]) * big);
    }
  }
  const parts = [...body, ...head, dress(floe, ice, PAD, [0, 0, 0]), ...numbers];
  const all = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return { geo: all, flame };
}

// where a point of the kitten ends up, shared with the light of its candle
const POSE = /* glsl */ `
  attribute vec3 aPivot; attribute float aPart;
  uniform vec3 uAt; uniform float uYaw, uLook, uTilt, uNod, uBlink, uJoy, uHop, uSquash, uSize, uTime, uPhase;
  mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
  bool part(float k){ return abs(aPart - k) < .5; }
  void pose(inout vec3 p, inout vec3 n){
    if (part(2.)) p = aPivot + (p - aPivot) * vec3(1. - uJoy, uBlink * (1. - uJoy), 1. - uJoy);
    if (part(3.)) p = aPivot + (p - aPivot) * uJoy;
    if (part(5.)) p = aPivot + (p - aPivot) * (1. - uJoy);
    if (part(1.) || part(2.) || part(3.) || part(5.)) {
      vec3 o = vec3(0., .54, 0.);
      p -= o;
      p.xy = rot(uTilt) * p.xy; n.xy = rot(uTilt) * n.xy;
      p.yz = rot(uNod) * p.yz; n.yz = rot(uNod) * n.yz;
      p.xz = rot(-uLook) * p.xz; n.xz = rot(-uLook) * n.xz;
      p += o;
    }
    if (part(6.)) p.x += sin(uTime * 7. + uPhase * 3.) * .06 * max(0., p.y - .54);
    if (!part(4.)) {
      p *= vec3(1. + uSquash * .5, 1. - uSquash, 1. + uSquash * .5);
      float sway = sin(uTime * 1.2 + uPhase) * .022;
      p.xy = rot(sway) * p.xy; n.xy = rot(sway) * n.xy;
      p.y += uHop + .02;
    }
    p.xz = rot(-uYaw) * p.xz; n.xz = rot(-uYaw) * n.xz;
    p = p * uSize + uAt;
    p.y += sin(uTime * 1.1 + uPhase) * .006;
  }`;

function kittenMesh(geo, shared, own, mirror) {
  const mesh = new Mesh(
    geo,
    new ShaderMaterial({
      uniforms: { ...shared, ...own, uMirror: { value: mirror ? 1 : 0 }, uClear: { value: 1 } },
      transparent: mirror,
      side: 2,
      vertexShader: /* glsl */ `
        attribute vec3 aColor; uniform float uMirror; uniform vec3 uFlame;
        varying vec3 vN, vW, vC; varying float vPart, vY, vWarm;
        ${POSE}
        void main(){
          vec3 p = position, n = normal;
          vec3 toFlame = uFlame - position;
          float d = length(toFlame);
          float flick = .9 + .1 * sin(uTime * 6. + uPhase * 5.) * sin(uTime * 3.7 + uPhase);
          vWarm = part(4.) ? 0. : exp(-d * d * 14.) * (.35 + .65 * max(0., dot(normal, toFlame / (d + .001)))) * .42 * flick;
          pose(p, n);
          vY = part(4.) ? 1. : position.y + .06;
          if (uMirror > .5) {
            p.y = -p.y; n.y = -n.y;
            p.x += (sin(p.y * 22. + uTime * 1.9) * .022 + sin(p.y * 43. - uTime * 1.3) * .009) * clamp(-p.y * 4., 0., 1.);
          }
          vN = n; vW = p; vC = aColor; vPart = aPart;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        }`,
      fragmentShader: TOY,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = mirror ? 2 : 4;
  return mesh;
}

// the soft round glow of a candle
function halo(flame, shared, own) {
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(flame), 3));
  geo.setAttribute('aPivot', new BufferAttribute(new Float32Array(3), 3));
  geo.setAttribute('aPart', new BufferAttribute(new Float32Array([0]), 1));
  const points = new Points(
    geo,
    new ShaderMaterial({
      uniforms: { ...shared, ...own },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
        uniform float uPixel, uTall; varying float vA;
        ${POSE}
        void main(){
          vec3 p = position, n = vec3(0., 1., 0.);
          pose(p, n);
          vec4 v = viewMatrix * vec4(p, 1.);
          v.z += .07; // just in front of its own flame
          vA = .9 + .1 * sin(uTime * 6. + uPhase * 5.) * sin(uTime * 3.7 + uPhase);
          gl_PointSize = uTall * uSize * .82 / max(1., -v.z);
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: /* glsl */ `
        precision highp float; varying float vA;
        void main(){
          float d = length(gl_PointCoord * 2. - 1.);
          gl_FragColor = vec4(vec3(1., .66, .3) * (exp(-d * d * 30.) * .55 + exp(-d * d * 6.) * .2) * vA * smoothstep(1., .6, d), 1.);
        }`,
    }),
  );
  points.frustumCulled = false;
  points.renderOrder = 7;
  return points;
}

// ---- who they are ----
const LOOKS = [
  // soft grey
  { digit: 2, side: -1, iris: [1, 0.8, 0.36], hat: [[1, 0.8, 0.32], [1, 0.97, 0.88]], fur: (x, y, z) => blend([0.6, 0.65, 0.8], [0.84, 0.87, 0.96], patch(x, y, z, 0, 0.3, 0.24, 0.2)) },
  // white with ginger and dark patches
  {
    digit: 0, side: -1, iris: [0.55, 0.85, 0.62], hat: [[0.94, 0.3, 0.36], [1, 0.95, 0.9]], paw: [1, 0.97, 0.95],
    fur: (x, y, z) => {
      const c = blend([1, 0.965, 0.94], [1, 0.68, 0.38], Math.max(patch(x, y, z, 0.17, 0.98, 0.04, 0.155), patch(x, y, z, -0.12, 0.42, -0.2, 0.15), patch(x, y, z, 0.16, 0.12, -0.12, 0.13)));
      return blend(c, [0.36, 0.3, 0.4], Math.max(patch(x, y, z, -0.18, 0.98, 0.0, 0.16), patch(x, y, z, 0.12, 0.52, -0.18, 0.13), patch(x, y, z, 0.05, 0.86, -0.22, 0.12)));
    },
  },
  // ginger, with stripes
  {
    digit: 7, side: 1, iris: [0.6, 0.88, 0.55], hat: [[0.2, 0.72, 0.7], [0.93, 1, 0.97]],
    fur: (x, y, z) => {
      const crown = y > 0.9 ? clamp((Math.cos(x * 62) - 0.35) * 2.2) * clamp((y - 0.93) / 0.05) : 0;
      const back = z < 0.06 && y < 0.7 ? clamp((Math.sin(y * 44) - 0.3) * 2) * clamp((0.06 - z) / 0.08) : 0;
      return blend(blend([1, 0.76, 0.46], [1, 0.93, 0.82], patch(x, y, z, 0, 0.3, 0.24, 0.2)), [0.95, 0.55, 0.27], Math.max(crown, back));
    },
  },
  // cream, with a cocoa face and ears
  {
    digit: 2, side: 1, iris: [0.45, 0.74, 1], hat: [[0.42, 0.56, 1], [0.95, 0.97, 1]], paw: [0.5, 0.36, 0.36],
    fur: (x, y, z) => blend([1, 0.92, 0.82], [0.5, 0.36, 0.36], Math.max(patch(x, y, z, 0, 0.835, 0.25, 0.135) * 0.55, clamp((y - 1.0) / 0.05), clamp((Math.abs(x) - 0.245) / 0.05) * (y < 0.6 ? 1 : 0))),
  },
];

const GAP = 0.585;
const FRONT = 2.1;
// seconds after they have arrived
const TURN = 0.5;
const OOPS = 2.7;
const NOTICE = 4.3;
const TRADE = 5.3;
const TRADE_LONG = 2.7;

export function makeKittens(shared, { calm, onStep }) {
  const all = LOOKS.map((look, i) => {
    const { geo, flame } = kitten(look);
    const own = {
      uAt: { value: new Vector3() }, uYaw: { value: Math.PI }, uLook: { value: 0 }, uTilt: { value: 0 }, uNod: { value: 0 }, uBlink: { value: 1 }, uJoy: { value: 0 },
      uHop: { value: 0 }, uSquash: { value: 0 }, uSize: { value: 0.92 }, uPhase: { value: i * 1.9 }, uFlame: { value: new Vector3(...flame) },
    };
    return { own, flame, hop: -1, wait: 0, blink: 1.5 + i * 0.9, joy: 0, meshes: [kittenMesh(geo, shared, own, true), kittenMesh(geo, shared, own, false), halo(flame, shared, own)] };
  });
  let clock = 0;
  let step = 0;
  const say = (n) => {
    if (n === step) return;
    step = n;
    onStep(n);
  };
  const home = (slot) => (slot - 1.5) * GAP;
  const hop = (k, wait = 0) => {
    if (k.hop >= 0) return;
    k.hop = 0;
    k.wait = wait;
  };

  return {
    all,
    meshes: all.flatMap((k) => k.meshes),
    // a touch: first it helps them notice, later they just hop
    touch(i) {
      if (clock > OOPS && clock < NOTICE) clock = NOTICE;
      hop(all[i]);
    },
    // r is 0 in their own scene, -1 in the one before and 1 at the card. half is how much water fits the screen.
    // Returns the kittens that have just landed.
    update(r, dt, t, half, joyful) {
      const here = r > -0.88;
      all.forEach((k) => k.meshes.forEach((m) => (m.visible = here)));
      if (!here) {
        if (clock) {
          clock = 0;
          all.forEach((k) => ((k.joy = 0), (k.hop = -1)));
          say(0);
        }
        return [];
      }
      if (r > -0.22 || clock > 0) clock += dt * (calm ? 40 : 1);
      const trade = smooth((clock - TRADE) / TRADE_LONG);
      const right = clock > TRADE + TRADE_LONG;
      if (clock > OOPS && !right) say(1);
      if (right && step !== 2) {
        say(2);
        all.forEach((k, i) => hop(k, i * 0.14));
        joyful();
      }
      const off = half + 1.4;
      const landed = [];
      all.forEach((k, i) => {
        const o = k.own;
        // they come in one behind the other, like a little train, and at the end they drift back to watch the sunrise with us
        const come = smooth((r + 0.8 - i * 0.07) / 0.55);
        const back = smooth((r - 0.2) / 0.75);
        const slot = i < 2 ? home(i) : (home(2) + home(3)) / 2 + (i === 2 ? -1 : 1) * Math.cos(trade * Math.PI) * (GAP / 2);
        const around = i < 2 ? 0 : Math.sin(trade * Math.PI) * (i === 2 ? 0.62 : -0.5);
        o.uAt.value.set(slot + (1 - come) * (off + home(3)), 0.012, FRONT - back * 3.9 + around + Math.sin(t * 0.5 + i) * 0.012);

        const turned = calm ? 1 : smooth((clock - TURN - i * 0.22) / 1.5);
        o.uYaw.value = Math.PI * (1 - turned) * (i % 2 ? 1 : -1) - home(i) * 0.14 * turned + (i < 2 ? 0 : Math.sin(trade * Math.PI) * (i === 2 ? 0.75 : -0.6));

        // the last two look at each other first, then the others look over to see
        const see = smooth((clock - NOTICE + 0.3) / 0.6) * (1 - smooth((clock - TRADE - 0.5) / 0.7));
        const watch = smooth((clock - NOTICE - 0.4) / 0.7) * (1 - smooth((clock - TRADE - TRADE_LONG + 0.4) / 0.6));
        o.uLook.value = (i === 2 ? 0.75 : i === 3 ? -0.75 : 0) * see + (i < 2 ? 0.55 : 0) * watch + Math.sin(t * 0.45 + i * 2) * 0.05;
        k.joy += ((right ? 1 : 0) - k.joy) * Math.min(1, dt * 7);
        o.uJoy.value = k.joy;
        o.uTilt.value = Math.sin(t * 0.8 + i * 1.4) * (0.045 + k.joy * 0.05);
        o.uNod.value = Math.sin(t * 0.7 + i * 1.7) * 0.03 - k.joy * 0.07;

        if (k.hop >= 0) {
          k.wait -= dt;
          if (k.wait <= 0) k.hop += dt / 0.8;
          const h = Math.min(1, k.hop);
          o.uHop.value = Math.sin(h * Math.PI) * 0.26;
          o.uSquash.value = h < 1 ? -Math.sin(h * Math.PI) * 0.08 : 0.13;
          if (h >= 1) {
            k.hop = -1;
            o.uHop.value = 0;
            landed.push(k);
          }
        } else o.uSquash.value *= Math.exp(-dt * 6);
        const b = (t - k.blink) / 0.16;
        o.uBlink.value = b > 0 && b < 1 ? Math.max(0.08, Math.abs(b * 2 - 1)) : 1;
        if (b > 1) k.blink = t + 2 + Math.random() * 3.4;
      });
      return landed;
    },
    // while they glide, the water should show it
    happy: () => step === 2,
    gliding: (r) => (r > -0.8 && r < -0.15) || (r > 0.25 && r < 0.9) || (clock > TRADE && clock < TRADE + TRADE_LONG),
  };
}
