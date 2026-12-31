// Two small ducklings, built from soft rounded shapes like vinyl toys.
import { Mesh, ShaderMaterial, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { blob, TOY } from './toy.js';

const BODY = 0;
const HEAD = 1;
const EYE = 2;

function duckling({ down, wing, flower }) {
  const orange = [1, 0.56, 0.26];
  const parts = [
    // the body, with a little raised tail
    blob(down, BODY, [0, 0.165, -0.02], [0.295, 0.205, 0.36], [0, 0, 0], (v) => {
      const back = Math.max(0, -v.z - 0.35);
      v.y += back * back * 2.1;
      v.x *= 1 - back * 0.75;
    }, 28),
    blob(wing, BODY, [0.262, 0.2, -0.06], [0.05, 0.1, 0.185], [0.28, -0.1, 0.3]),
    blob(wing, BODY, [-0.262, 0.2, -0.06], [0.05, 0.1, 0.185], [0.28, 0.1, -0.3]),
    blob(down, HEAD, [0, 0.52, 0.15], [0.225, 0.205, 0.21], [0, 0, 0], null, 28),
    blob(orange, HEAD, [0, 0.482, 0.368], [0.082, 0.026, 0.075], [-0.1, 0, 0]),
    blob([0.94, 0.45, 0.22], HEAD, [0, 0.455, 0.35], [0.058, 0.018, 0.055], [0.12, 0, 0]),
    blob([1, 0.6, 0.62], HEAD, [0.15, 0.468, 0.29], [0.04, 0.024, 0.02], [0, 0.55, 0]),
    blob([1, 0.6, 0.62], HEAD, [-0.15, 0.468, 0.29], [0.04, 0.024, 0.02], [0, -0.55, 0]),
    blob(down, HEAD, [0.012, 0.735, 0.13], [0.018, 0.05, 0.018], [0.5, 0, -0.35], null, 10),
    blob(down, HEAD, [-0.014, 0.73, 0.12], [0.016, 0.042, 0.016], [0.1, 0, 0.4], null, 10),
  ];
  for (const side of [1, -1]) {
    parts.push(blob([0.13, 0.09, 0.2], EYE, [side * 0.096, 0.55, 0.327], [0.027, 0.034, 0.016], [0, side * 0.35, 0], null, 14));
    parts.push(blob([1, 1, 1], EYE, [side * 0.096 + 0.009, 0.564, 0.343], [0.009, 0.01, 0.006], [0, 0, 0], null, 8));
  }
  if (flower) {
    const at = new Vector3(0.135, 0.685, 0.23);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      parts.push(blob([1, 0.5, 0.68], HEAD, [at.x + Math.cos(a) * 0.036, at.y + Math.sin(a) * 0.036, at.z + 0.004], [0.031, 0.031, 0.014], [-0.35, 0.35, 0], null, 10));
    }
    parts.push(blob([1, 0.86, 0.4], HEAD, [at.x + 0.004, at.y + 0.004, at.z + 0.014], [0.02, 0.02, 0.014], [-0.35, 0.35, 0], null, 10));
  }
  const all = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return all;
}

function duckMesh(geo, shared, own, mirror) {
  const mat = new ShaderMaterial({
    uniforms: { ...shared, ...own, uMirror: { value: mirror ? 1 : 0 } },
    vertexShader: /* glsl */ `
      attribute vec3 aColor; attribute float aPart;
      uniform vec3 uAt; uniform float uYaw, uTilt, uNod, uBlink, uHop, uSquash, uSize, uTime, uMirror, uPhase;
      varying vec3 vN, vW, vC; varying float vPart, vY, vWarm;
      mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
      void main(){
        vec3 p = position, n = normal;
        if (aPart > 1.5) p.y = .55 + (p.y - .55) * uBlink;
        if (aPart > .5) {
          vec3 o = vec3(0., .36, .1);
          p -= o;
          p.xy = rot(uTilt) * p.xy; n.xy = rot(uTilt) * n.xy;
          p.yz = rot(uNod) * p.yz; n.yz = rot(uNod) * n.yz;
          p += o;
        }
        p *= vec3(1. + uSquash * .5, 1. - uSquash, 1. + uSquash * .5);
        float roll = sin(uTime * 1.1 + uPhase) * .045, pitch = sin(uTime * .9 + uPhase * 2.) * .035;
        p.xy = rot(roll) * p.xy; n.xy = rot(roll) * n.xy;
        p.yz = rot(pitch) * p.yz; n.yz = rot(pitch) * n.yz;
        p.xz = rot(-uYaw) * p.xz; n.xz = rot(-uYaw) * n.xz;
        vY = p.y;
        p = p * uSize + uAt;
        p.y += uHop + sin(uTime * 1.3 + uPhase) * .012 - .03;
        if (uMirror > .5) {
          p.y = -p.y; n.y = -n.y;
          p.x += (sin(p.y * 22. + uTime * 1.9) * .022 + sin(p.y * 43. - uTime * 1.3) * .009) * clamp(-p.y * 4., 0., 1.);
        }
        vN = n; vW = p; vC = aColor; vPart = aPart; vWarm = 0.;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: TOY,
  });
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = mirror ? 2 : 4;
  return mesh;
}

export function makeDucks(shared) {
  const looks = [
    { down: [1, 0.86, 0.45], wing: [1, 0.81, 0.38] },
    { down: [1, 0.965, 0.93], wing: [1, 0.92, 0.91], flower: true },
  ];
  return looks.map((look, i) => {
    const own = {
      uAt: { value: new Vector3() }, uYaw: { value: 0 }, uTilt: { value: 0 }, uNod: { value: 0 }, uBlink: { value: 1 },
      uHop: { value: 0 }, uSquash: { value: 0 }, uSize: { value: 0.86 }, uPhase: { value: i * 2.1 },
    };
    const geo = duckling(look);
    const meshes = [duckMesh(geo, shared, own, true), duckMesh(geo, shared, own, false)];
    let hop = -1;
    let blink = 2 + i * 1.3;
    return {
      meshes,
      own,
      hop: () => hop < 0 && (hop = 0),
      // moves the small things: blinking, hopping, squashing. Returns true on landing.
      live(dt, t) {
        let landed = false;
        if (hop >= 0) {
          hop += dt / 0.85;
          const k = Math.min(1, hop);
          own.uHop.value = Math.sin(k * Math.PI) * 0.42;
          own.uSquash.value = k < 1 ? -Math.sin(k * Math.PI) * 0.1 : 0.16;
          if (hop >= 1) {
            hop = -1;
            own.uHop.value = 0;
            landed = true;
          }
        } else own.uSquash.value *= Math.exp(-dt * 6);
        const b = (t - blink) / 0.16;
        own.uBlink.value = b > 0 && b < 1 ? Math.max(0.08, Math.abs(b * 2 - 1)) : 1;
        if (b > 1) blink = t + 2.2 + Math.random() * 3.4;
        return landed;
      },
    };
  });
}
