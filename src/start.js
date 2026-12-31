// Brings the page to life. Returns a function that puts everything away again.
import { setupCard } from './card.js';
import { createScene } from './scene/index.js';
import { css, moodAt } from './scene/palette.js';

const LAST = 5;
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));

export function start(stage, sky) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const $ = (id) => document.getElementById(id);
  const stop = new AbortController();
  const { signal } = stop;
  const on = (el, type, fn, o) => el.addEventListener(type, fn, { signal, ...o });
  const later = (fn, ms) => setTimeout(() => signal.aborted || fn(), calm ? 0 : ms);

  history.scrollRestoration = 'manual';
  scrollTo(0, 0);

  // A link can carry another name: ?name=Ana
  const guest = new URLSearchParams(location.search).get('name')?.trim().slice(0, 14);
  if (guest) stage.querySelectorAll('.who').forEach((el) => (el.textContent = guest));
  const nameEl = $('name');
  nameEl.style.setProperty('--n', Math.max(4, nameEl.textContent.length));

  const scenes = [...stage.querySelectorAll('.scene')];
  const next = $('next');
  const canvas = document.createElement('canvas');
  sky.replaceChildren(canvas);

  // ---- the new year: 1 is the wrong number, 2 is the wish ----
  let yearStep = 0;
  function onYear(step) {
    yearStep = step;
    $('year-text').classList.toggle('is-oops', step === 1);
    $('year-text').classList.toggle('is-on', step === 2);
  }

  let world = null;
  try {
    world = createScene(canvas, { calm, onYear });
  } catch {
    // No WebGL: the words still work, with a plain sky painted behind them.
    canvas.remove();
    root.classList.add('plain');
    onYear(2);
  }
  if (calm) root.classList.add('calm');

  const card = setupCard({ calm, signal, onTurn: (x, y) => world?.burst(x, y, 34, { speed: 210, size: 22, life: 2.4 }) });

  // ---- one wish ----
  on($('wish'), 'click', () => {
    world?.blow();
    $('wish-tip').classList.add('is-gone');
    later(() => $('wish-text').classList.add('is-on'), 2300);
  });

  // ---- two ducklings ----
  const duckButtons = [...stage.querySelectorAll('.duck')];
  duckButtons.forEach((el, i) =>
    on(el, 'click', () => {
      world?.hopDuck(i);
      later(() => world?.hopDuck(1 - i), 420); // the other one always answers
    }),
  );

  on($('kittens'), 'click', (e) => world?.touchKitten(e.clientX));

  // Leaving a scene puts it back as it was, so the way back is a first time again.
  const putBack = {
    2: () => ($('wish-text').classList.remove('is-on'), $('wish-tip').classList.remove('is-gone')),
    5: () => card.reset(),
  };

  // ---- moving through the night ----
  let s = 0;
  let intro = 0;
  let ready = false;
  const range = () => Math.max(1, root.scrollHeight - innerHeight);
  const goTo = (i) => scrollTo({ top: (range() * i) / LAST, behavior: calm ? 'auto' : 'smooth' });
  on(next, 'click', () => goTo(Math.min(LAST, Math.floor(s + 0.55) + 1)));
  on($('again'), 'click', () => goTo(0));

  function paintScenes() {
    scenes.forEach((el, i) => {
      const d = s - i;
      const enter = i === 0 ? 1 : clamp((d + 0.5) / 0.3);
      const leave = i === LAST ? 0 : smooth((d - 0.2) / 0.26);
      const seen = enter > 0 && leave < 1;
      if (seen || el.dataset.seen !== 'false') {
        el.style.setProperty('--in', enter.toFixed(4));
        el.style.setProperty('--out', leave.toFixed(4));
        el.style.setProperty('--words', clamp((d + 0.5) / 0.5).toFixed(4));
      }
      if (!seen && el.dataset.seen === 'true') putBack[i]?.();
      el.dataset.seen = String(seen);
      el.inert = !(enter > 0.6 && leave < 0.4);
    });
    next.style.setProperty('--label', (1 - smooth(s / 0.25)).toFixed(3));
    next.classList.toggle('is-gone', s > LAST - 0.45);
  }

  const place = (els, spots) => els.forEach((el, i) => (el.style.transform = `translate3d(${spots[i].x.toFixed(1)}px, ${spots[i].y.toFixed(1)}px, 0) translate(-50%, -50%)`));
  const isSeen = (i) => scenes[i].dataset.seen === 'true';

  // After the first scene the pill stays hidden, unless the page has been still for a while.
  let still = 0;
  let seenGoal = 0;
  let last = performance.now();
  let raf = 0;

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, Math.max(0, now - last) / 1000);
    last = now;
    if (!ready) return;

    // The page follows the finger, but never faster than a morning should move.
    const goal = (scrollY / range()) * LAST;
    const step = (goal - s) * (1 - Math.exp(-dt * (calm ? 14 : 3.2)));
    const cap = calm ? 9 : dt * 1.1;
    s += Math.max(-cap, Math.min(cap, step));
    if (Math.abs(goal - s) < 0.0004) s = goal;
    // The kittens get to finish before anything points onward.
    const telling = yearStep < 2 && isSeen(4);
    still = telling || Math.abs(goal - seenGoal) > 0.01 ? 0 : still + dt;
    seenGoal = goal;
    next.classList.toggle('is-idle', still > 8);

    intro += dt;
    paintScenes();
    if (isSeen(LAST)) card.update(dt);

    if (!world) {
      const m = moodAt(s);
      document.body.style.background = `linear-gradient(${css(m.zenith)}, ${css(m.mid)} 45%, ${css(m.horizon)} 72%, ${css(m.deep)})`;
      return;
    }
    world.setName(calm ? 1 : clamp((intro - 1) / 5), clamp((s - 0.1) / 0.55));
    world.render(s, dt);
    if (isSeen(3)) place(duckButtons, world.duckSpots());
    if (isSeen(4)) place([$('kittens')], [world.kittenSpot()]);
  }

  let watcher = null;
  if (world) {
    on(window, 'pointerdown', (e) => world.touch(e.clientX, e.clientY), { passive: true });
    if (matchMedia('(hover: hover)').matches) on(window, 'pointermove', (e) => world.leanTo(e.clientX, e.clientY), { passive: true });

    let size = '';
    watcher = new ResizeObserver(() => {
      const now = `${canvas.clientWidth}x${canvas.clientHeight}`;
      if (now === size) return;
      size = now;
      world.resize();
      if (ready) {
        scenes[0].style.setProperty('--out', 0);
        world.shapeName(nameEl);
      }
    });
    watcher.observe(canvas);
  }

  // Wait for the lettering, but not forever on a slow connection.
  const font = document.fonts.load(`400 80px ${getComputedStyle(nameEl).fontFamily}`, nameEl.textContent);
  Promise.race([font, new Promise((r) => setTimeout(r, 4000))])
    .catch(() => {})
    .then(() => {
      if (signal.aborted) return;
      world?.shapeName(nameEl);
      ready = true;
      last = performance.now();
      root.classList.add('is-ready');
    });
  raf = requestAnimationFrame(frame);

  return () => {
    stop.abort();
    cancelAnimationFrame(raf);
    watcher?.disconnect();
    world?.dispose();
    canvas.remove();
    root.classList.remove('is-ready', 'calm', 'plain');
  };
}
