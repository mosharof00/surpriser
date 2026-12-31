// What the ducklings and the kittens share: soft round shapes, and the light on them.
import { Euler, Float32BufferAttribute, Matrix4, Quaternion, SphereGeometry, Vector3 } from 'three';
import { DITHER } from './glsl.js';

// Gives a shape its colour (one colour, or a colour for each point), its part number,
// and the point it shrinks toward when a face changes.
export function dress(g, color, part, pivot) {
  const p = g.attributes.position;
  const n = p.count;
  const paint = [];
  const parts = [];
  const pivots = [];
  for (let i = 0; i < n; i++) {
    paint.push(...(typeof color === 'function' ? color(p.getX(i), p.getY(i), p.getZ(i)) : color));
    parts.push(part);
    pivots.push(...pivot);
  }
  g.setAttribute('aColor', new Float32BufferAttribute(paint, 3));
  g.setAttribute('aPart', new Float32BufferAttribute(parts, 1));
  g.setAttribute('aPivot', new Float32BufferAttribute(pivots, 3));
  g.deleteAttribute('uv');
  return g;
}

export function blob(color, part, [x, y, z], [rx, ry, rz], turn = [0, 0, 0], bend, detail = 20) {
  const g = new SphereGeometry(1, detail + 6, detail);
  if (bend) {
    const p = g.attributes.position;
    const v = new Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      bend(v);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
  }
  return dress(g.applyMatrix4(new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(rx, ry, rz))), color, part, [x, y, z]);
}

// Parts: 2 is a shiny eye, 6 is a flame. uClear lets the water show through the reflection. vWarm is candlelight falling on the fur.
export const TOY = /* glsl */ `
  precision highp float;
  varying vec3 vN, vW, vC; varying float vPart, vY, vWarm;
  uniform vec3 uAmb, uKey, uGlow, uSunDir, uHorizon, uDeep;
  uniform float uDay, uMirror, uClear;
  ${DITHER}
  void main(){
    if (uMirror > .5 ? vW.y > 0. : vW.y < 0.) discard;
    bool eye = abs(vPart - 2.) < .5;
    vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
    vec3 L = normalize(vec3(-.45, .75, .55));
    vec3 back = normalize(vec3(uSunDir.x, .25, uSunDir.z));
    float wrap = pow(max((dot(N, L) + .6) / 1.6, 0.), 1.3);
    float sky = .5 + .5 * N.y;
    vec3 c = vC * (mix(uAmb, vec3(1.), .28) * (.44 + .34 * sky) + mix(uKey, vec3(1.), .3) * wrap * .5);
    c *= mix(.72, 1., smoothstep(-.02, .22, vY));
    float fres = pow(1. - max(dot(N, V), 0.), 2.6);
    c += (uGlow * .5 + uHorizon * .3) * fres * (.35 + .75 * max(dot(N, back), 0.));
    float shine = pow(max(dot(reflect(-L, N), V), 0.), eye ? 60. : 26.);
    c += shine * (eye ? .5 : .12);
    c += vC * vec3(1., .62, .3) * vWarm;
    if (vPart > 5.5) c = vC;
    float a = 1.;
    if (uClear > .5) a = uMirror > .5 ? .42 * smoothstep(-.95, 0., vW.y) : 1.;
    else if (uMirror > .5) c = mix(mix(uDeep, uHorizon, .45), c, .5 * smoothstep(-.85, -.02, vW.y));
    gl_FragColor = vec4(dither(c), a);
  }`;
