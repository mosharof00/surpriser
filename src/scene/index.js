import { PerspectiveCamera, Raycaster, Plane, Scene, Vector2, Vector3, WebGLRenderer } from 'three';
import { makeDandelion } from './dandelion.js';
import { makeDucks } from './ducks.js';
import { makeKittens } from './kittens.js';
import { makeNameStars } from './nameStars.js';
import { moodAt } from './palette.js';
import { makeSparks } from './sparks.js';
import { makeMotes, makeSky, makeSnow, makeWater, RINGS } from './world.js';

const FOV = 45;
const HALF = Math.tan((FOV * Math.PI) / 360);
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
const glide = (rate, dt) => 1 - Math.exp(-rate * dt);

// one value per scene, blended with an ease between neighbours
function track(values, s) {
  const i = Math.min(values.length - 2, Math.max(0, Math.floor(s)));
  return values[i] + (values[i + 1] - values[i]) * smooth(s - i);
}

//               name  sleep wish  ducks year  pass
const HORIZON = [0.9, 0.84, 0.86, 0.46, 0.46, 0.67]; // from the top of the screen
const FAR_TALL = [8.2, 7.4, 7.4, 6.5, 9, 7.2];
const FAR_WIDE = [7.4, 6.2, 6.4, 6.6, 7.4, 6.2];
const HEIGHT = [1.5, 1.5, 1.5, 1.75, 1.75, 1.95];

const FIREWORKS = [
  [[1, 0.78, 0.36], [1, 0.94, 0.74]],
  [[1, 0.42, 0.5], [1, 0.8, 0.72]],
  [[0.36, 0.86, 0.84], [0.8, 1, 0.94]],
  [[0.56, 0.62, 1], [0.92, 0.88, 1]],
];

export function createScene(canvas, { calm, onYear }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 600);

  const v = () => ({ value: new Vector3() });
  const f = (x = 0) => ({ value: x });
  const u = {
    uZenith: v(), uMid: v(), uHorizon: v(), uGlow: v(), uDeep: v(), uAmb: v(), uKey: v(),
    uSunDir: v(), uMoonDir: v(),
    uStars: f(1), uMoon: f(1), uAurora: f(1), uDay: f(0), uTime: f(0), uPixel: f(1),
  };
  const tall = f(1);

  const water = makeWater(u);
  const name = makeNameStars(u);
  const ducks = makeDucks(u);
  const kittens = makeKittens({ ...u, uTall: tall }, { calm, onStep: onYear });
  const wish = makeDandelion(u);
  const sparks = makeSparks(u);
  scene.add(makeSky(u), water, ...ducks.flatMap((d) => d.meshes), ...kittens.meshes, makeMotes(u), makeSnow(u), wish.group, name.points, sparks.points);

  let W = 1;
  let H = 1;
  let ratio = Math.min(window.devicePixelRatio || 1, 2);
  const rings = water.material.uniforms.uRings.value;
  const ray = new Raycaster();
  const flat = new Plane(new Vector3(0, 1, 0), 0);
  const hit = new Vector3();
  const spot = new Vector3();
  const ndc = new Vector2();
  const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  let ringAt = 0;
  let nextDrop = 5;
  let nextShot = 8;
  let shot = null;
  let duckRing = 0;
  let kittenRing = 0;
  let blown = false;
  let rockets = [];
  let nextRocket = 0;
  let rocketCount = 0;

  function resize() {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    u.uPixel.value = ratio;
    wish.uniforms.uTall.value = tall.value = H * ratio;
    sparks.resize(W, H);
    // on wide screens the moon moves out to the side, clear of her name
    const side = clamp((camera.aspect - 0.5) / 0.9);
    u.uMoonDir.value.set(0.14 + side * 0.38, 0.8 - side * 0.1, -1).normalize();
  }

  function aim(x, y) {
    ndc.set((x / W) * 2 - 1, 1 - (y / H) * 2);
    ray.setFromCamera(ndc, camera);
  }

  function toScreen(p) {
    spot.copy(p).project(camera);
    return { x: ((spot.x + 1) / 2) * W, y: ((1 - spot.y) / 2) * H };
  }

  function ring(x, z, strength) {
    rings[ringAt].set(x, z, u.uTime.value, strength);
    ringAt = (ringAt + 1) % RINGS;
  }

  // Phones that cannot hold the frame rate get fewer pixels, not fewer details.
  let slow = 0;
  let frames = 0;
  function watchSpeed(dt) {
    if (dt > 0.2) return;
    frames++;
    if (dt > 0.024) slow++;
    if (frames < 70) return;
    if (slow > 40 && ratio > 1) {
      ratio = Math.max(1, ratio - 0.35);
      resize();
    }
    slow = frames = 0;
  }

  function moveShootingStar(s, dt, t) {
    if (!shot && t > nextShot && s < 2.6 && !calm) shot = { x: W * (0.1 + Math.random() * 0.45), y: H * (0.05 + Math.random() * 0.14), life: 1 };
    if (!shot) return;
    const step = Math.max(W, 520) * dt * 0.62;
    for (let k = 0; k < 3; k++) sparks.emit(shot.x + (step * k) / 3, shot.y + (step * 0.42 * k) / 3, { size: 9 * shot.life, life: 0.75, color: [0.85, 0.94, 1] });
    shot.x += step;
    shot.y += step * 0.42;
    shot.life -= dt * 0.95;
    if (shot.life <= 0) {
      shot = null;
      nextShot = t + 6 + Math.random() * 6;
    }
  }

  // ---- the ducklings come in from two far sides, and meet ----
  function moveDucks(s, dt, t) {
    const come = smooth((s - 2.25) / 0.75);
    const settle = smooth((s - 3.15) / 0.8);
    const narrow = clamp((0.75 - camera.aspect) / 0.25);
    const here = s > 2.2;
    ducks.forEach((d, i) => {
      d.meshes.forEach((m) => (m.visible = here));
      if (!here) return;
      const side = i ? 1 : -1;
      // in front for their own scene, then back to let the kittens through
      const x0 = side * (3.6 - 3.26 * come);
      const x1 = -2.1 + narrow * 0.85 + side * 0.29;
      const z0 = 1.55 - (1 - come) * 1.2 + i * 0.05;
      const z1 = -4 + i * 0.12;
      d.own.uAt.value.set(x0 + (x1 - x0) * settle, 0, z0 + (z1 - z0) * settle);
      d.own.uYaw.value = -side * (1.25 * (1 - come) + 0.34) * (1 - settle) + settle * (0.55 - side * 0.12);
      d.own.uTilt.value = side * 0.13 * come + Math.sin(t * 0.7 + i) * 0.03;
      d.own.uNod.value = Math.sin(t * 0.8 + i * 1.7) * 0.05;
      if (d.live(dt, t)) ring(d.own.uAt.value.x, d.own.uAt.value.z, 0.2);
    });
    if (here && t > duckRing && !calm) {
      const swimming = come < 0.98;
      duckRing = t + (swimming ? 0.55 : 1.9);
      const at = ducks[Math.random() < 0.5 ? 0 : 1].own.uAt.value;
      ring(at.x, at.z, swimming ? 0.09 : 0.055);
    }
  }

  // ---- fireworks over the mountains ----
  function launch(x, y, after = 0) {
    rockets.push({ x: x * W, y: H * 0.5, from: H * 0.5, to: y * H, after, age: 0, colors: FIREWORKS[rocketCount++ % FIREWORKS.length] });
  }
  function celebrate() {
    if (calm) return;
    launch(0.24, 0.3);
    launch(0.78, 0.36, 0.5);
    launch(0.52, 0.34, 1.2);
    launch(0.14, 0.4, 2);
    launch(0.88, 0.27, 2.5);
    nextRocket = u.uTime.value + 5;
  }
  function moveRockets(s, dt, t) {
    if (s < 3.4) rockets = [];
    if (kittens.happy() && !calm && s > 3.7 && s < 4.35 && t > nextRocket) {
      nextRocket = t + 1.9 + Math.random() * 1.6;
      launch(0.1 + Math.random() * 0.8, 0.28 + Math.random() * 0.12);
    }
    rockets = rockets.filter((r) => {
      if ((r.after -= dt) > 0) return true;
      r.age += dt / 0.95;
      const k = 1 - (1 - Math.min(1, r.age)) ** 2;
      const y = r.from + (r.to - r.from) * k;
      if (r.age < 1) {
        sparks.emit(r.x + (Math.random() - 0.5) * 2, y, { vx: (Math.random() - 0.5) * 8, vy: 12, size: 11, life: 0.7, color: [1, 0.86, 0.62] });
        return true;
      }
      const wide = Math.min(W, H, 620);
      sparks.burst(r.x, r.to, 46, { speed: wide * 0.56, size: 18, life: 2.3, grav: 20, colors: r.colors });
      sparks.burst(r.x, r.to, 18, { speed: wide * 0.22, size: 13, life: 1.6, grav: 14, colors: [[1, 1, 0.94]] });
      return false;
    });
  }

  // ---- the kittens, and the new year ----
  function moveKittens(s, dt, t) {
    const half = HALF * (camera.position.z - 2.1) * camera.aspect;
    for (const k of kittens.update(s - 4, dt, t, half, celebrate)) ring(k.own.uAt.value.x, k.own.uAt.value.z, 0.16);
    if (kittens.all[0].meshes[0].visible && t > kittenRing && !calm) {
      const quick = kittens.gliding(s - 4);
      kittenRing = t + (quick ? 0.4 : 1.7);
      const at = kittens.all[quick ? 2 + Math.floor(Math.random() * 2) : Math.floor(Math.random() * 4)].own.uAt.value;
      ring(at.x, at.z, quick ? 0.08 : 0.045);
    }
  }

  // ---- the dandelion ----
  function moveWish(s, dt) {
    const show = smooth((s - 1.45) / 0.45) * (1 - smooth((s - 2.35) / 0.4));
    wish.group.visible = show > 0.001;
    if (s < 1.3 || s > 3) {
      blown = false;
      wish.uniforms.uBlow.value = 0;
    }
    if (!wish.group.visible) return;
    if (blown) wish.uniforms.uBlow.value += dt * (calm ? 3 : 1);
    wish.uniforms.uShow.value = show;
    const depth = 3.3;
    // its head sits just under the middle of the screen
    spot.set(0, (1 - 2 * 0.585) * HALF * depth - (1 - show) * 0.9, -depth);
    wish.group.position.copy(spot.applyMatrix4(camera.matrixWorld));
    wish.group.quaternion.copy(camera.quaternion);
  }

  resize();

  return {
    resize,
    dispose() {
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      renderer.dispose();
    },
    shapeName: (el) => name.shape(el, W, H),
    setName(gather, scatter) {
      name.uniforms.uGather.value = gather;
      name.uniforms.uScatter.value = scatter;
      name.points.visible = gather > 0 && scatter < 1;
    },
    touch(x, y) {
      aim(x, y);
      if (ray.ray.intersectPlane(flat, hit) && hit.distanceTo(camera.position) < 26) ring(hit.x, hit.z, 0.2);
      if (!calm) sparks.burst(x, y, 6, { speed: 38, size: 13, life: 1.1 });
    },
    burst: (x, y, n, o) => !calm && sparks.burst(x, y, n, o),
    leanTo(x, y) {
      lean.tx = (x / W) * 2 - 1;
      lean.ty = (y / H) * 2 - 1;
    },
    blow: () => (blown = true),
    duckSpots: () => ducks.map((d) => toScreen(hit.copy(d.own.uAt.value).setY(0.3))),
    hopDuck(i) {
      ducks[i].hop();
      const p = toScreen(hit.copy(ducks[i].own.uAt.value).setY(0.75));
      if (!calm) sparks.burst(p.x, p.y, 9, { speed: 55 });
    },
    // the middle of the row of kittens
    kittenSpot: () => toScreen(hit.set(0, 0.55, 2.1)),
    touchKitten(x) {
      const spots = kittens.all.map((k) => toScreen(hit.copy(k.own.uAt.value).setY(0.6)));
      let best = 0;
      spots.forEach((p, i) => Math.abs(p.x - x) < Math.abs(spots[best].x - x) && (best = i));
      kittens.touch(best);
      if (!calm) sparks.burst(spots[best].x, spots[best].y, 9, { speed: 55 });
    },
    render(s, dt) {
      const m = moodAt(s);
      u.uTime.value += dt * (calm ? 0.35 : 1);
      const t = u.uTime.value;
      for (const [key, val] of [['uZenith', m.zenith], ['uMid', m.mid], ['uHorizon', m.horizon], ['uGlow', m.glow], ['uDeep', m.deep], ['uAmb', m.amb], ['uKey', m.key]]) u[key].value.fromArray(val);
      u.uSunDir.value.set(-0.075, m.sun, -1).normalize();
      u.uStars.value = m.stars;
      u.uMoon.value = m.moon;
      u.uAurora.value = m.aurora;
      u.uDay.value = m.day;

      const wide = clamp((camera.aspect - 0.55) / 0.7);
      const far = track(FAR_TALL, s) * (1 - wide) + track(FAR_WIDE, s) * wide;
      lean.x += (lean.tx - lean.x) * glide(1.1, dt);
      lean.y += (lean.ty - lean.y) * glide(1.1, dt);
      const drift = calm ? 0 : 1;
      camera.position.set((Math.sin(t * 0.09) * 0.14 + lean.x * 0.22) * drift, track(HEIGHT, s) + (Math.sin(t * 0.13) * 0.04 - lean.y * 0.05) * drift, far);
      const pitch = Math.atan((track(HORIZON, s) * 2 - 1) * HALF);
      camera.rotation.set(pitch, camera.position.x * 0.09, 0, 'YXZ');
      camera.updateMatrixWorld();

      if (!calm && t > nextDrop) {
        ring((Math.random() - 0.5) * 3.4, 1.6 - Math.random() * 3.4, 0.07);
        nextDrop = t + 4 + Math.random() * 5;
      }
      moveShootingStar(s, dt, t);
      moveDucks(s, dt, t);
      moveKittens(s, dt, t);
      moveRockets(s, dt, t);
      moveWish(s, dt);
      sparks.update(dt);
      renderer.render(scene, camera);
      watchSpeed(dt);
    },
  };
}
