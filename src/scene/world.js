// Sky, water, floating light and snow.
import { BufferAttribute, BufferGeometry, AdditiveBlending, Mesh, PlaneGeometry, Points, ShaderMaterial, Vector4 } from 'three';
import { DITHER, NOISE, SKY } from './glsl.js';

export function makeSky(shared) {
  const mat = new ShaderMaterial({
    uniforms: shared,
    depthTest: false,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main(){
        vec4 far = inverse(projectionMatrix) * vec4(position.xy, 1., 1.);
        vDir = mat3(inverse(viewMatrix)) * (far.xyz / far.w);
        gl_Position = vec4(position.xy, 1., 1.);
      }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec3 vDir;
      ${NOISE}${SKY}${DITHER}

      float starLayer(vec3 d, float scale, float cut){
        vec2 uv = vec2(atan(d.x, -d.z), asin(clamp(d.y, -1., 1.))) * scale;
        vec2 id = floor(uv), f = fract(uv) - .5;
        float r = hash21(id);
        if (r < cut) return 0.;
        vec2 off = (vec2(hash21(id + 7.1), hash21(id + 3.7)) - .5) * .5;
        float size = mix(.035, .1, hash21(id + 1.3));
        float tw = .62 + .38 * sin(uTime * (.4 + r * 1.3) + r * 90.);
        float m = length(f - off);
        return (smoothstep(size, 0., m) + .14 * smoothstep(size * 2.4, 0., m)) * tw * (r - cut) / (1. - cut);
      }

      void main(){
        vec3 d = normalize(vDir);
        vec3 c = skyGradient(d);

        // long, slow clouds that catch the morning first
        vec2 cp = vec2(atan(d.x, -d.z) * 2.4 + d.y * 5.5 + uTime * .006, d.y * 15. + sin(d.x * 5.) * .35);
        float cl = vnoise(cp) * .55 + vnoise(cp * vec2(2.3, 2.1) + 4.) * .3 + vnoise(cp * vec2(5.1, 4.) - uTime * .01) * .15;
        cl = smoothstep(.5, .86, cl) * smoothstep(.015, .12, d.y) * smoothstep(.62, .2, d.y);
        vec3 lit = mix(uMid * 1.25, uGlow * .75 + uHorizon * .35, clamp(uDay * 1.2, 0., 1.) * smoothstep(.55, .05, d.y));
        c = mix(c, lit, cl * mix(.3, .55, uDay));

        c = screen(c, sunLight(d) * (1. - cl * .5));

        float band = exp(-pow((d.y - .38 - d.x * .5) * 4.5, 2.)) * (.5 + .5 * vnoise(d.xy * 9.));
        c += vec3(.10, .13, .22) * band * uStars * .55;
        float st = starLayer(d, 34., .72) + starLayer(d, 74., .78) * .6;
        c += vec3(.86, .93, 1.) * st * uStars * smoothstep(.02, .2, d.y);

        c = screen(c, aurora(d));

        // a full, soft moon
        vec3 mr = normalize(cross(uMoonDir, vec3(0,1,0)));
        vec3 mu = cross(mr, uMoonDir);
        vec2 m = vec2(dot(d, mr), dot(d, mu)) / .034;
        float ml = length(m);
        float disc = smoothstep(1.02, .97, ml) * step(0., dot(d, uMoonDir));
        float spots = 0.;
        spots += smoothstep(.34, .22, length(m - vec2(-.30, .30))) * .8;
        spots += smoothstep(.24, .14, length(m - vec2(.34, .44))) * .6;
        spots += smoothstep(.40, .26, length(m - vec2(.26, -.22))) * .7;
        spots += smoothstep(.20, .11, length(m - vec2(-.42, -.32))) * .7;
        spots += smoothstep(.13, .06, length(m - vec2(-.02, -.66))) * .6;
        spots += smoothstep(.12, .05, length(m - vec2(.66, .10))) * .5;
        vec3 face = mix(vec3(1., .975, .90), vec3(.90, .86, .93), spots * .75);
        face *= 1. - .12 * smoothstep(.2, 1.3, length(m - vec2(-.25, .3)));
        c = mix(c, screen(c, face * uMoon), disc);
        c = screen(c, vec3(.62, .66, 1.) * (exp(-ml * .55) * .5 + exp(-ml * .17) * .16) * uMoon * (1. - disc));

        c = hills(c, d, 1.);
        c = mix(c, uHorizon, exp(-abs(d.y) * 90.) * .55);
        gl_FragColor = vec4(dither(c), 1.);
      }`,
  });
  const mesh = new Mesh(new PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 0;
  return mesh;
}

export const RINGS = 5;

export function makeWater(shared) {
  const uniforms = {
    ...shared,
    uRings: { value: Array.from({ length: RINGS }, () => new Vector4(0, 0, -99, 0)) },
  };
  const mat = new ShaderMaterial({
    uniforms,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vW;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec3 vW;
      uniform vec4 uRings[${RINGS}];
      ${NOISE}${SKY}${DITHER}
      float swell(vec2 p){
        return vnoise(p * vec2(.9, 2.1) + vec2(uTime * .10, uTime * .16)) * .62
             + vnoise(p * vec2(1.9, 3.6) - vec2(uTime * .14, uTime * .09)) * .26;
      }
      void main(){
        vec3 V = normalize(vW - cameraPosition);
        float dist = length(vW - cameraPosition);
        vec2 p = vW.xz;
        float e = .06;
        float h = swell(p);
        vec2 g = vec2(swell(p + vec2(e, 0.)) - h, swell(p + vec2(0., e)) - h) / e;
        g *= .05 / (1. + dist * .03 + dist * dist * .006);
        for (int i = 0; i < ${RINGS}; i++) {
          vec2 r = p - uRings[i].xy;
          float age = uTime - uRings[i].z;
          float l = length(r) + .0001;
          float w = l - age * .62;
          float a = uRings[i].w * exp(-w * w * 9.) * exp(-age * .75) * step(0., age);
          g += r / l * cos(w * 17.) * a;
        }
        vec3 N = normalize(vec3(-g.x, 1., -g.y));
        vec3 R = reflect(V, N);
        R.y = abs(R.y) + .002;
        R = normalize(R);

        vec3 c = skyGradient(R);
        c = hills(c, R, mix(.3, .65, smoothstep(6., 30., dist)));
        c = screen(c, aurora(R) * .8);
        float sd = max(dot(R, uSunDir), 0.);
        float up = smoothstep(-.06, .05, uSunDir.y);
        c += vec3(.8, .84, 1.) * smoothstep(.996, .9998, dot(R, uMoonDir)) * .6 * uMoon;

        float fres = .34 + .66 * pow(1. - max(dot(-V, N), 0.), 2.4);
        c = mix(uDeep, c, fres);
        c = screen(c, (uGlow * pow(sd, 60.) * .3 + vec3(1., .74, .42) * smoothstep(.9966, .9998, sd) * .85) * up);

        c = mix(c, uHorizon, smoothstep(14., 90., dist) * .75);
        gl_FragColor = vec4(dither(c), 1.);
      }`,
  });
  const mesh = new Mesh(new PlaneGeometry(500, 260), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.z = -120;
  mesh.renderOrder = 1;
  return mesh;
}

export function makeMotes(shared) {
  const n = 90;
  const pos = new Float32Array(n * 3);
  const seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 9;
    pos[i * 3 + 1] = 0.1 + Math.pow(Math.random(), 1.5) * 3.2;
    pos[i * 3 + 2] = 2.6 - Math.random() * 7;
    seed[i] = Math.random();
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new BufferAttribute(seed, 1));
  const mat = new ShaderMaterial({
    uniforms: shared,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aSeed; varying float vA;
      uniform float uTime, uDay, uPixel;
      void main(){
        float t = uTime * (.10 + aSeed * .12) + aSeed * 60.;
        vec3 p = position + vec3(sin(t * 1.3), sin(t * 1.9 + aSeed * 9.) * .5, cos(t)) * .42;
        p.y += uDay * aSeed * .7;
        vec4 v = viewMatrix * vec4(p, 1.);
        vA = (.35 + .65 * pow(.5 + .5 * sin(uTime * (.5 + aSeed) + aSeed * 50.), 2.)) * smoothstep(.04, .3, p.y);
        gl_PointSize = uPixel * (16. + aSeed * 26.) / max(.8, -v.z);
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: /* glsl */ `
      precision highp float; varying float vA; uniform float uDay;
      void main(){
        float d = length(gl_PointCoord - .5) * 2.;
        float g = exp(-d * d * 7.) * .45 + smoothstep(.2, 0., d);
        vec3 c = mix(vec3(1., .83, .48), vec3(1., .9, .72), uDay);
        gl_FragColor = vec4(c * g * vA * mix(.6, .75, uDay) * smoothstep(1., .7, d), 1.);
      }`,
  });
  const points = new Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 5;
  return points;
}

// slow snow, some of it close enough to see its six arms
export function makeSnow(shared) {
  const n = 170;
  const seed = new Float32Array(n * 4).map(() => Math.random());
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('aRand', new BufferAttribute(seed, 4));
  const mat = new ShaderMaterial({
    uniforms: shared,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec4 aRand; varying float vA, vTurn, vArms;
      uniform float uTime, uPixel;
      void main(){
        float life = fract(uTime * (.02 + aRand.x * .022) + aRand.y);
        float near = pow(aRand.w, 3.);
        vec3 p = vec3((aRand.z - .5) * 9. + sin(uTime * .4 + aRand.w * 40.) * .4 + life * .7, 5.4 - life * 5.6, mix(-3., 4.6, near));
        vec4 v = viewMatrix * vec4(p, 1.);
        vA = smoothstep(0., .08, life) * smoothstep(1., .9, life) * mix(.5, .85, aRand.x);
        vTurn = uTime * (.12 + aRand.w * .3) + aRand.y * 30.;
        vArms = smoothstep(.45, .7, near);
        gl_PointSize = uPixel * mix(34. + aRand.x * 34., 58., vArms) / max(1., -v.z);
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: /* glsl */ `
      precision highp float; varying float vA, vTurn, vArms;
      void main(){
        vec2 q = gl_PointCoord * 2. - 1.;
        float r = length(q), a = atan(q.y, q.x) + vTurn;
        float soft = smoothstep(.85, .1, r);
        float s = abs(mod(a, 1.0472) - .5236);
        float arm = smoothstep(.11, .03, sin(s) * r) * smoothstep(.95, .8, r);
        float tw = smoothstep(.1, .03, abs(sin(s) * r - (cos(s) * r - .42) * .8)) * step(.42, cos(s) * r) * smoothstep(.72, .6, r);
        gl_FragColor = vec4(1., 1., 1., mix(soft * .85, max(arm, tw), vArms) * vA);
      }`,
  });
  const points = new Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 6;
  return points;
}
