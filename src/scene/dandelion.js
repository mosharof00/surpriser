// A dandelion made of light. One touch, and its seeds drift away.
import { AdditiveBlending, BufferAttribute, BufferGeometry, CatmullRomCurve3, Group, LineSegments, Mesh, Points, ShaderMaterial, SphereGeometry, TubeGeometry, Vector3 } from 'three';

const N = 190;
const R = 0.36;

const DRIFT = /* glsl */ `
uniform float uBlow, uTime, uShow;
vec3 drift(vec3 base, float seed, vec3 dir, out float away){
  float t = max(0., uBlow - (.5 - dir.x * .5) * 1.5 - seed * .9);
  float go = t * t / (t + .9);
  away = t;
  vec3 p = base;
  p += vec3(.30 + seed * .22, .24 + fract(seed * 7.) * .26, .10 - seed * .3) * go;
  p += vec3(sin(t * 1.1 + seed * 30.), sin(t * .8 + seed * 50.) * .6, cos(t * .9 + seed * 20.)) * .13 * min(1., t * .6);
  p.x += sin(uTime * .8 + p.y * 1.5) * .012;
  return p;
}
`;

export function makeDandelion(shared) {
  const uniforms = { ...shared, uBlow: { value: 0 }, uShow: { value: 0 }, uTall: { value: 1 } };
  const dirs = new Float32Array(N * 3);
  const seeds = new Float32Array(N);
  const lineDirs = new Float32Array(N * 6);
  const lineEnds = new Float32Array(N * 2);
  const lineSeeds = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996;
    const d = [Math.cos(a) * r, y, Math.sin(a) * r];
    seeds[i] = Math.random();
    dirs.set(d, i * 3);
    lineDirs.set([...d, ...d], i * 6);
    lineEnds.set([0, 1], i * 2);
    lineSeeds.set([seeds[i], seeds[i]], i * 2);
  }

  const tufts = new BufferGeometry();
  tufts.setAttribute('position', new BufferAttribute(dirs, 3));
  tufts.setAttribute('aSeed', new BufferAttribute(seeds, 1));
  const points = new Points(
    tufts,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aSeed; uniform float uTall; varying float vA, vTurn, vWarm;
        ${DRIFT}
        void main(){
          float away;
          vec3 dir = normalize(position);
          vec3 p = drift(dir * ${R.toFixed(2)} * (.94 + aSeed * .1), aSeed, dir, away);
          vec4 v = modelViewMatrix * vec4(p, 1.);
          vA = uShow * (.28 + .72 * smoothstep(-.6, .95, dir.z)) * smoothstep(7.5, 4., away);
          vTurn = aSeed * 6.28 + away * .5;
          vWarm = smoothstep(0., 2., away);
          gl_PointSize = .215 * projectionMatrix[1][1] * uTall * .5 / -v.z;
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: /* glsl */ `
        precision highp float; varying float vA, vTurn, vWarm;
        void main(){
          vec2 q = gl_PointCoord * 2. - 1.;
          float r = length(q);
          if (r > 1.) discard;
          float a = atan(q.y, q.x) + vTurn;
          float sp = 6.28318 / 13.;
          float off = abs(mod(a, sp) - sp * .5) * r;
          float hair = smoothstep(.042, .0, off) * smoothstep(1., .35, r);
          float heart = exp(-r * r * 90.) * .9 + exp(-r * r * 5.) * .07;
          vec3 c = mix(vec3(.93, .93, 1.), vec3(1., .88, .76), vWarm);
          gl_FragColor = vec4(c * (hair * mix(.2, .4, vWarm) + heart * .5) * vA, 1.);
        }`,
    }),
  );

  const stalks = new BufferGeometry();
  stalks.setAttribute('position', new BufferAttribute(lineDirs, 3));
  stalks.setAttribute('aEnd', new BufferAttribute(lineEnds, 1));
  stalks.setAttribute('aSeed', new BufferAttribute(lineSeeds, 1));
  const lines = new LineSegments(
    stalks,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aEnd, aSeed; varying float vA;
        ${DRIFT}
        void main(){
          float away;
          vec3 dir = normalize(position);
          float full = ${R.toFixed(2)} * (.94 + aSeed * .1);
          vec3 p = drift(dir * full, aSeed, dir, away);
          // once free, the stalk hangs under its tuft
          vec3 tail = mix(dir * (full - .05), vec3(0., .15, 0.), smoothstep(0., 1.4, away));
          p -= tail * (1. - aEnd);
          vA = uShow * mix(.10, .34, aEnd) * smoothstep(7.5, 4., away);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
        }`,
      fragmentShader: /* glsl */ `precision highp float; varying float vA; void main(){ gl_FragColor = vec4(vec3(.92, .92, 1.) * vA, 1.); }`,
    }),
  );

  const solid = new ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vN; varying float vY; uniform float uTime;
      void main(){ vN = normalize(normalMatrix * normal); vY = position.y; vec3 p = position; p.x += sin(uTime * .8 + p.y * 1.5) * .012; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: /* glsl */ `
      precision highp float; varying vec3 vN; varying float vY; uniform vec3 uAmb, uHorizon, uGlow;
      void main(){
        float rim = pow(1. - abs(vN.z), 2.);
        vec3 c = mix(vec3(.34, .52, .50), vec3(.98, .80, .62), smoothstep(-.09, .03, vY)) * (uAmb * .75 + .12);
        gl_FragColor = vec4(c + uHorizon * rim * .55, 1.);
      }`,
  });
  const stem = new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 0, 0), new Vector3(0.012, -0.5, 0), new Vector3(0.07, -1.1, 0), new Vector3(0.2, -2, 0)]), 40, 0.0115, 10), solid);
  const core = new Mesh(new SphereGeometry(0.048, 24, 18), solid);

  const group = new Group();
  group.add(stem, core, lines, points);
  group.children.forEach((c) => {
    c.frustumCulled = false;
    c.renderOrder = 7;
  });
  return { group, uniforms };
}
