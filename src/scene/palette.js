// The mood of the sky for each scene. Everything in between is blended.
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

const KEYS = [
  // 0 her name
  { zenith: '#030b1c', mid: '#072540', horizon: '#1b5570', glow: '#1a4a66', deep: '#041220', amb: '#5c8fb4', key: '#b0dcf4', sun: -0.24, stars: 1, moon: 1, aurora: 0.85, day: 0 },
  // 1 the old year, asleep
  { zenith: '#05122c', mid: '#0c2e4e', horizon: '#286a7e', glow: '#205a6e', deep: '#06182a', amb: '#6a9ec2', key: '#bce2f4', sun: -0.2, stars: 0.95, moon: 1, aurora: 1.05, day: 0.05 },
  // 2 the wish
  { zenith: '#0a1a3e', mid: '#1e4068', horizon: '#4f8a9e', glow: '#44748e', deep: '#0a1f38', amb: '#80aace', key: '#cce2ff', sun: -0.15, stars: 0.75, moon: 0.6, aurora: 0.6, day: 0.14 },
  // 3 two ducklings
  { zenith: '#13265a', mid: '#36568c', horizon: '#a09cb8', glow: '#b48c98', deep: '#152c50', amb: '#98b0da', key: '#e6dcf0', sun: -0.1, stars: 0.5, moon: 0, aurora: 0.2, day: 0.3 },
  // 4 the new year
  { zenith: '#0e1c4a', mid: '#38447e', horizon: '#cf9096', glow: '#e2986e', deep: '#162a54', amb: '#a2acd6', key: '#ffdcc0', sun: -0.06, stars: 0.6, moon: 0, aurora: 0.12, day: 0.4 },
  // 5 the first sunrise
  { zenith: '#4c8fd0', mid: '#a4c4e0', horizon: '#ffdcae', glow: '#ffcf78', deep: '#3a6f98', amb: '#d6e0ea', key: '#ffe9c0', sun: 0.15, stars: 0, moon: 0, aurora: 0, day: 1 },
].map((k) => {
  const out = {};
  for (const [name, v] of Object.entries(k)) out[name] = typeof v === 'string' ? hex(v) : v;
  return out;
});

const mix = (a, b, t) => (Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * t) : a + (b - a) * t);

export function moodAt(s) {
  const i = Math.min(KEYS.length - 2, Math.max(0, Math.floor(s)));
  const t = Math.min(1, Math.max(0, s - i));
  const out = {};
  for (const name of Object.keys(KEYS[0])) out[name] = mix(KEYS[i][name], KEYS[i + 1][name], t);
  return out;
}

export const css = (c) => `rgb(${c.map((x) => Math.round(x * 255)).join(' ')})`;
