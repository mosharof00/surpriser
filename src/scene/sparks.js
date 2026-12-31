// Small sparkles in screen space: touches, shooting stars and fireworks.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial, Vector2 } from 'three';

const MAX = 760;

export function makeSparks(shared) {
  const at = new Float32Array(MAX * 2);
  const look = new Float32Array(MAX * 3); // alpha, size, how star-shaped
  const tint = new Float32Array(MAX * 3);
  const parts = Array.from({ length: MAX }, () => ({ life: 0, max: 1, vx: 0, vy: 0, size: 0, drag: 1, grav: 0 }));
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(MAX * 3), 3));
  geo.setAttribute('aAt', new BufferAttribute(at, 2));
  geo.setAttribute('aLook', new BufferAttribute(look, 3));
  geo.setAttribute('aTint', new BufferAttribute(tint, 3));
  const uniforms = { ...shared, uRes: { value: new Vector2(1, 1) } };
  const points = new Points(
    geo,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec2 aAt; attribute vec3 aLook, aTint; uniform vec2 uRes; uniform float uPixel;
        varying vec3 vC; varying float vStar;
        void main(){
          vC = aTint * aLook.x; vStar = aLook.z;
          gl_PointSize = aLook.x > .001 ? aLook.y * uPixel : 0.;
          gl_Position = vec4(aAt.x / uRes.x * 2. - 1., 1. - aAt.y / uRes.y * 2., aLook.x > .001 ? 0. : 2., 1.);
        }`,
      fragmentShader: /* glsl */ `
        precision highp float; varying vec3 vC; varying float vStar;
        void main(){
          vec2 q = abs(gl_PointCoord * 2. - 1.);
          float d = length(q);
          float glow = exp(-d * d * 16.) * .5 + exp(-d * d * 4.5) * .16;
          float core = smoothstep(.17, .04, d);
          // a soft four-pointed star
          float star = smoothstep(.0, .5, pow(max(0., 1. - pow(q.x, .5) - pow(q.y, .5)), 1.2) * 3.);
          float a = (mix(core, max(core * .6, star), vStar) + glow) * smoothstep(1., .7, d);
          gl_FragColor = vec4(vC * a, 1.);
        }`,
    }),
  );
  points.frustumCulled = false;
  points.renderOrder = 9;

  let slot = 0;
  const paint = (i, c) => tint.set(c, i * 3);

  return {
    points,
    resize: (w, h) => uniforms.uRes.value.set(w, h),
    emit(x, y, { vx = 0, vy = 0, size = 10, life = 1.4, color = [1, 0.95, 0.85], star = 0, drag = 1.2, grav = 0 } = {}) {
      const i = slot;
      slot = (slot + 1) % MAX;
      Object.assign(parts[i], { life, max: life, vx, vy, size, drag, grav });
      at[i * 2] = x;
      at[i * 2 + 1] = y;
      look[i * 3 + 2] = star;
      paint(i, color);
    },
    burst(x, y, count, { speed = 70, size = 16, life = 1.8, colors = [[1, 0.9, 0.75], [1, 0.72, 0.85], [0.75, 0.85, 1]], grav = -12 } = {}) {
      for (let k = 0; k < count; k++) {
        const a = (k / count) * Math.PI * 2 + Math.random() * 0.7;
        const v = speed * (0.35 + Math.random() * 0.8);
        this.emit(x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, size: size * (0.5 + Math.random() * 0.9), life: life * (0.6 + Math.random() * 0.6), color: colors[k % colors.length], star: k % 3 ? 1 : 0, grav });
      }
    },
    update(dt) {
      for (let i = 0; i < MAX; i++) {
        const p = parts[i];
        if (p.life <= 0) {
          look[i * 3] = 0;
          continue;
        }
        p.life -= dt;
        const k = Math.exp(-dt * p.drag);
        p.vx *= k;
        p.vy = p.vy * k + p.grav * dt;
        at[i * 2] += p.vx * dt;
        at[i * 2 + 1] += p.vy * dt;
        const t = Math.max(0, p.life / p.max);
        look[i * 3] = Math.min(1, (1 - t) * 8 + 0.15) * t;
        look[i * 3 + 1] = p.size * (0.45 + 0.55 * t);
      }
      for (const name of ['aAt', 'aLook', 'aTint']) geo.attributes[name].needsUpdate = true;
    },
  };
}
