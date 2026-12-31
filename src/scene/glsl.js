// Shader code shared by the sky and the water, so the reflection always matches.
export const NOISE = /* glsl */ `
float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash21(i), hash21(i + vec2(1,0)), f.x), mix(hash21(i + vec2(0,1)), hash21(i + vec2(1,1)), f.x), f.y);
}
`;

export const SKY = /* glsl */ `
uniform vec3 uZenith, uMid, uHorizon, uGlow, uDeep, uAmb, uKey;
uniform vec3 uSunDir, uMoonDir;
uniform float uStars, uMoon, uDay, uTime, uAurora;

vec3 screen(vec3 a, vec3 b){ return 1. - (1. - clamp(a, 0., 1.)) * (1. - clamp(b, 0., 1.)); }

vec3 skyGradient(vec3 d){
  float e = max(d.y, 0.);
  vec3 c = mix(uHorizon, uMid, smoothstep(0., .26, e));
  c = mix(c, uZenith, smoothstep(.12, .6, e));
  float az = max(dot(normalize(d.xz), normalize(uSunDir.xz)), 0.);
  c = screen(c, uGlow * pow(az, 14.) * exp(-e * 11.) * .42);
  return c;
}

vec3 sunLight(vec3 d){
  float sd = max(dot(d, uSunDir), 0.);
  float up = smoothstep(-.06, .05, uSunDir.y);
  vec3 c = uGlow * (pow(sd, 26.) * .2 + pow(sd, 260.) * .42) * up;
  return c + vec3(1., .88, .66) * smoothstep(.99915, .99955, sd) * up;
}

// slow ribbons of light: mint, blue, violet
vec3 aurora(vec3 d){
  float az = atan(d.x, -d.z);
  float w = vnoise(vec2(az * 2.1 + uTime * .035, uTime * .025));
  float w2 = vnoise(vec2(az * 3.4 - uTime * .03, 7. + uTime * .02));
  float a = d.y - (.20 + .22 * w);
  float b = d.y - (.36 + .20 * w2);
  float rays = .62 + .38 * vnoise(vec2(az * 15. + w * 5., uTime * .09));
  vec3 c = mix(vec3(.16, .82, .74), vec3(.36, .46, 1.), smoothstep(0., .2, a)) * smoothstep(-.05, .02, a) * exp(-max(a, 0.) * 8.5) * rays;
  c += mix(vec3(.50, .36, 1.), vec3(.95, .42, .82), smoothstep(0., .2, b)) * smoothstep(-.06, .03, b) * exp(-max(b, 0.) * 7.5) * .62 * rays;
  return c * .42 * uAurora;
}

// a range of sharp, snowy peaks, and a dark line of pines in front of it
float zig(float x){ return abs(fract(x) * 2. - 1.); }
// height at x, and how far left or right of its summit that is
vec2 peak(float x, float seed, float low){
  float i = floor(x), at = .5 + (hash21(vec2(i, seed + 5.)) - .5) * .34, t = fract(x);
  float k = t < at ? t / at : (1. - t) / (1. - at);
  return vec2(k * mix(low, 1., hash21(vec2(i, seed))), t - at);
}
// one row of summits, painted over whatever stands behind it
vec3 row(vec3 c, vec3 d, float az, vec2 pk, float haze, float strength){
  float h = pk.x + (zig(az * 34.) - .5) * .05 + (zig(az * 83. + .3) - .5) * .028;
  float r = .018 + .108 * max(h, .02);
  float inside = smoothstep(.0012, -.0012, d.y - r);
  if (inside <= 0.) return c;
  float up = d.y / r;
  // the ridge comes down from the summit in a crooked line: one side in light, one in shade
  float ridge = pk.y + ((zig(up * 3.1 + haze * 9.) - .5) * .16 + (zig(up * 7.3) - .5) * .05) * (1. - up);
  float lit = smoothstep(.012, -.012, ridge);
  float line = .5 + (zig(az * 27. + .2) - .5) * .3 + (zig(az * 61.) - .5) * .16 + lit * .05;
  float snow = smoothstep(line - .02, line + .02, up);
  vec3 rock = mix(uHorizon * .42, uMid, .6) * mix(.78, 1., uDay) * mix(.78, 1.12, lit);
  vec3 white = mix(mix(uMid, uAmb, .5) * mix(.95, 1.12, uDay), mix(uAmb, uKey, .6) * mix(.82, 1.04, uDay), lit);
  vec3 m = mix(uHorizon, mix(rock, white, snow), (.5 + .45 * smoothstep(.0, .07, d.y)) * (1. - haze));
  return mix(c, m, inside * mix(.6, .98, strength));
}
float pines(float az){ return .012 + .02 * vnoise(vec2(az * 5., 21.)) + .0055 * abs(fract(az * 62.) * 2. - 1.) * (.5 + vnoise(vec2(az * 40., 2.))); }
vec3 hills(vec3 c, vec3 d, float strength){
  float az = atan(d.x, -d.z);
  if (d.y < .13) {
    c = row(c, d, az, peak(az * 5.6 + .32, 3., .55), .26, strength);
    c = row(c, d, az, peak(az * 7.1 + 9.8, 11., .4) * vec2(.88, 1.), .1, strength);
    c = row(c, d, az, peak(az * 12.3 + 4.1, 23., .2) * vec2(.5, 1.), 0., strength);
  }
  c = mix(c, mix(uHorizon * .3, uMid, .5) * mix(.5, .72, uDay), smoothstep(.0012, -.0012, d.y - pines(az)) * strength);
  return c;
}
`;

export const DITHER = /* glsl */ `
vec3 dither(vec3 c){ return c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 160.; }
`;
