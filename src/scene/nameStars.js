// Stars that drift in from the whole sky and settle into the shape of a word.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial, Vector2 } from 'three';

export function makeNameStars(shared) {
  const uniforms = { ...shared, uGather: { value: 0 }, uScatter: { value: 0 }, uRes: { value: new Vector2(1, 1) } };
  const mat = new ShaderMaterial({
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec2 aFrom, aTo; attribute float aSeed;
      uniform float uGather, uScatter, uTime, uPixel; uniform vec2 uRes;
      varying float vA; varying float vSeed;
      void main(){
        float t = clamp((uGather - aSeed * .38) / .62, 0., 1.);
        t = t * t * t * (t * (t * 6. - 15.) + 10.);
        vec2 d = aTo - aFrom;
        vec2 p = mix(aFrom, aTo, t) + vec2(-d.y, d.x) * sin(t * 3.14159) * .16 * (aSeed > .5 ? 1. : -1.);
        p += vec2(sin(uTime * .9 + aSeed * 80.), cos(uTime * .7 + aSeed * 50.)) * mix(3., .45, t);
        float s = clamp(uScatter * 1.5 - aSeed * .5, 0., 1.);
        s = s * s * (3. - 2. * s);
        p += vec2(sin(aSeed * 130.) * .22 * uRes.x, -(.22 + fract(aSeed * 17.) * .4) * uRes.y) * s;
        float tw = .7 + .3 * sin(uTime * (1. + aSeed * 2.) + aSeed * 100.);
        vA = tw * mix(.55, 1., t) * smoothstep(0., .12, uGather) * (1. - s);
        vSeed = aSeed;
        gl_PointSize = uPixel * mix(2.6, 6.4, pow(fract(aSeed * 31.), 5.)) * mix(1.25, 1., t);
        gl_Position = vec4(p.x / uRes.x * 2. - 1., 1. - p.y / uRes.y * 2., 0., 1.);
      }`,
    fragmentShader: /* glsl */ `
      precision highp float; varying float vA; varying float vSeed;
      void main(){
        float d = length(gl_PointCoord - .5) * 2.;
        float g = smoothstep(.55, 0., d) + exp(-d * d * 5.) * .35;
        vec3 c = mix(vec3(.82, .92, 1.), vec3(1., .9, .74), step(.6, fract(vSeed * 7.)));
        gl_FragColor = vec4(c * g * vA * smoothstep(1., .75, d), 1.);
      }`,
  });
  const points = new Points(new BufferGeometry(), mat);
  points.frustumCulled = false;
  points.renderOrder = 6;

  // Reads the real heading on the page, so the stars land exactly on the letters.
  function shape(el, width, height) {
    const box = el.getBoundingClientRect();
    const st = getComputedStyle(el);
    const size = parseFloat(st.fontSize);
    const pad = size * 0.4;
    const cv = document.createElement('canvas');
    const k = 2;
    cv.width = Math.ceil((box.width + pad * 2) * k);
    cv.height = Math.ceil((box.height + pad * 2) * k);
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.scale(k, k);
    g.font = `${st.fontStyle} ${st.fontWeight} ${size}px ${st.fontFamily}`;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    const m = g.measureText(el.textContent);
    const asc = m.fontBoundingBoxAscent;
    const desc = m.fontBoundingBoxDescent;
    g.fillStyle = '#fff';
    g.fillText(el.textContent, cv.width / k / 2, pad + (box.height - (asc + desc)) / 2 + asc);
    const { data } = g.getImageData(0, 0, cv.width, cv.height);
    const spots = [];
    for (let y = 0; y < cv.height; y += 2) for (let x = 0; x < cv.width; x += 2) if (data[(y * cv.width + x) * 4 + 3] > 140) spots.push(x / k, y / k);

    const n = spots.length ? Math.min(3200, Math.max(900, Math.round(size * 16))) : 0;
    const from = new Float32Array(n * 2);
    const to = new Float32Array(n * 2);
    const seed = new Float32Array(n);
    const left = box.left - pad;
    const topY = box.top - pad;
    for (let i = 0; i < n; i++) {
      const s = Math.floor((((i + Math.random()) / n) * spots.length) / 2) * 2;
      to[i * 2] = left + spots[s] + (Math.random() - 0.5) * 0.8;
      to[i * 2 + 1] = topY + spots[s + 1] + (Math.random() - 0.5) * 0.8;
      from[i * 2] = Math.random() * width;
      from[i * 2 + 1] = Math.random() * height * 0.85;
      seed[i] = Math.random();
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('aFrom', new BufferAttribute(from, 2));
    geo.setAttribute('aTo', new BufferAttribute(to, 2));
    geo.setAttribute('aSeed', new BufferAttribute(seed, 1));
    points.geometry.dispose();
    points.geometry = geo;
    uniforms.uRes.value.set(width, height);
  }

  return { points, uniforms, shape };
}
