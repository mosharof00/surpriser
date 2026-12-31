// The markup for each scene, and the small drawn things: moon, sun, pass.

// the old year, asleep in its nightcap
const moon = `
  <svg class="sun" viewBox="0 0 200 200" aria-hidden="true">
    <defs>
      <radialGradient id="moon" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#fffdf2"/><stop offset=".55" stop-color="#f6e7c4"/><stop offset="1" stop-color="#cdb9c8"/></radialGradient>
      <linearGradient id="cap" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3fc6bd"/><stop offset="1" stop-color="#1f7f96"/></linearGradient>
    </defs>
    <circle cx="100" cy="108" r="70" fill="url(#moon)"/>
    <g fill="#d9c6b8" opacity=".5"><circle cx="146" cy="128" r="9"/><circle cx="66" cy="152" r="7"/><circle cx="118" cy="162" r="5"/></g>
    <ellipse cx="62" cy="116" rx="11" ry="7" fill="#ff8f94" opacity=".5"/><ellipse cx="138" cy="116" rx="11" ry="7" fill="#ff8f94" opacity=".5"/>
    <g fill="none" stroke="#4a3a5c" stroke-width="4" stroke-linecap="round"><path d="M68 100Q76 108 84 100"/><path d="M116 100Q124 108 132 100"/></g>
    <ellipse class="snore" cx="100" cy="121" rx="5" ry="4.500" fill="#4a3a5c"/>
    <path d="M36 74C48 26 96 4 136 14 164 21 184 46 186 80 176 66 162 58 150 58 152 66 154 70 158 78 118 58 76 56 36 74Z" fill="url(#cap)"/>
    <path d="M58 46C66 34 78 25 90 19L104 53C90 53 76 55 62 59ZM116 12C130 12 142 16 152 23L146 58 120 53Z" fill="#fff" opacity=".22"/>
    <path d="M34 78C74 56 122 58 162 82" fill="none" stroke="#f7fbff" stroke-width="15" stroke-linecap="round"/>
    <circle cx="186" cy="86" r="12" fill="#f7fbff"/>
  </svg>`;

// the first sun of the new year, wide awake
const sun = `
  <svg class="sun" viewBox="0 0 200 200" aria-hidden="true">
    <defs><radialGradient id="day" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#fff1b8"/><stop offset=".45" stop-color="#ffcf73"/><stop offset="1" stop-color="#ff9a5e"/></radialGradient></defs>
    <circle cx="100" cy="100" r="72" fill="url(#day)"/>
    <ellipse cx="62" cy="94" rx="11" ry="7" fill="#ff7f6a" opacity=".55"/><ellipse cx="138" cy="94" rx="11" ry="7" fill="#ff7f6a" opacity=".55"/>
    <g class="eyes" fill="#4a2c3a"><ellipse cx="78" cy="78" rx="5.400" ry="7"/><ellipse cx="122" cy="78" rx="5.400" ry="7"/></g><g fill="#fff"><circle cx="80" cy="75" r="1.900"/><circle cx="124" cy="75" r="1.900"/></g>
    <path d="M90 90Q100 101 110 90" fill="none" stroke="#4a2c3a" stroke-width="4" stroke-linecap="round"/>
  </svg>`;

// snowy mountains for the front of the pass
const peaks = `
  <svg class="card-art" viewBox="0 0 300 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9c9e6"/><stop offset="1" stop-color="#dbe8f0"/></linearGradient>
      <linearGradient id="near" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f8098"/><stop offset="1" stop-color="#1d4f66"/></linearGradient>
    </defs>
    <path d="M-10 420V292L44 236 84 276 128 226 182 288 226 232 310 306V420Z" fill="url(#far)"/>
    <path d="M44 236 62 254 50 262 40 254 28 262 22 259ZM128 226 146 247 134 256 124 246 112 254 106 251ZM226 232 246 250 234 260 222 250 210 258 206 257Z" fill="#fff" opacity=".9"/>
    <path d="M-10 420V346L70 266 124 322 196 246 310 358V420Z" fill="url(#near)"/>
    <path d="M196 246 310 358V420H238L212 356 224 318 200 288Z" fill="#0f3f58" opacity=".42"/><path d="M70 266 124 322 148 420H100L82 362 92 326 74 298Z" fill="#0f3f58" opacity=".36"/>
    <path d="M70 266 96 293 84 304 70 292 56 306 42 294ZM196 246 228 277 214 292 198 276 182 294 166 278Z" fill="#fff"/>
  </svg>`;

// two ducklings on top of the world, for the back of the pass
const chick = (x, y, body, flower) => `
  <g transform="translate(${x} ${y})">
    <ellipse cx="0" cy="22" rx="21" ry="14" fill="${body}"/><circle cx="0" cy="0" r="17" fill="${body}"/>
    <ellipse cx="-10.500" cy="5" rx="3.600" ry="2.300" fill="#ff8fa0" opacity=".75"/><ellipse cx="10.500" cy="5" rx="3.600" ry="2.300" fill="#ff8fa0" opacity=".75"/>
    <circle cx="-6.500" cy="-1" r="2.300" fill="#3b2357"/><circle cx="6.500" cy="-1" r="2.300" fill="#3b2357"/>
    <ellipse cx="0" cy="4.600" rx="4.600" ry="2.500" fill="#ff914d"/>
    ${flower ? [0, 72, 144, 216, 288].map((a) => `<circle cx="10" cy="-18.500" r="2.800" fill="#ff7fb0" transform="rotate(${a} 10 -14.500)"/>`).join('') + '<circle cx="10" cy="-14.500" r="2.200" fill="#ffe08a"/>' : '<path d="M0-16q-1-6 3-8M0-16q0-5-4-6" fill="none" stroke="#ffd873" stroke-width="2.200" stroke-linecap="round"/>'}
  </g>`;
const summit = `
  <svg class="shade" viewBox="0 0 200 134" aria-hidden="true">
    <defs><linearGradient id="snow" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#bfe0ee"/></linearGradient></defs>
    <path d="M100 58V8" stroke="#fff3da" stroke-width="3" stroke-linecap="round"/><path d="M101 10C112 4 120 16 134 10V30C120 36 112 24 101 30Z" fill="#ff6f6f"/>
    <path d="M2 134 58 84C70 74 82 72 100 72S132 74 144 84L198 134Z" fill="url(#snow)"/>
    <path d="M100 72C118 72 132 74 144 84L198 134H122C130 112 120 96 100 72Z" fill="#7fb6d0" opacity=".35"/>
    ${chick(70, 54, '#ffdc7c', false)}${chick(130, 54, '#fff6f2', true)}
  </svg>`;

// a line whose words arrive one after another
const say = (text, extra = '') =>
  `<h2 class="say ${extra}">${text
    .split(' ')
    .map((w, i, all) => `<span class="word" style="--i:${(i / all.length).toFixed(3)}">${w}</span>`)
    .join(' ')}</h2>`;

const swap = (id, before, after) => `
  <div class="swap" id="${id}">
    <div class="a">${say(before)}</div>
    <h2 class="b say" aria-live="polite"><span>${after}</span></h2>
  </div>`;

const tip = (text, id = '') => `<p class="tip r" ${id && `id="${id}"`} style="--i:2"><span>${text}</span></p>`;

export const stageMarkup = (c) => `
  <section class="scene scene-name">
    <p class="hello">${c.hello}</p>
    <h1 id="name" class="who">${c.name}</h1>
  </section>

  <section class="scene scene-note">
    <div class="note">
      <div class="nap r">${moon}<span class="zz" aria-hidden="true"><i>z</i><i>z</i><i>z</i></span></div>
      <div class="glass r" style="--i:.4">
        <h2>${c.asleep.title.join('<br>')}</h2>
        <p>${c.asleep.small}</p>
      </div>
    </div>
  </section>

  <section class="scene scene-wish">
    ${swap('wish-text', c.wish.before, c.wish.after)}
    ${tip(c.wish.help, 'wish-tip')}
    <button id="wish" type="button" aria-label="Blow the dandelion"></button>
  </section>

  <section class="scene scene-ducks">
    ${say(c.ducks)}
    <button class="spot duck" type="button" aria-label="Say hello to the yellow duckling"></button>
    <button class="spot duck" type="button" aria-label="Say hello to the white duckling"></button>
  </section>

  <section class="scene scene-year">
    <div class="swap" id="year-text">
      <div class="a">${say(c.year.before)}</div>
      <h2 class="b oops"><span>${c.year.oops}</span></h2>
      <div class="b wish" aria-live="polite"><h2><span>${c.year.wish}</span></h2><p><span>${c.year.small}</span></p></div>
    </div>
    <button id="kittens" class="spot" type="button" aria-label="Say hello to the kittens"></button>
  </section>

  <section class="scene scene-card">
    <div class="keepsake r" id="card">
      <div class="inner">
        <div class="face front">
          <div class="glowing"></div>
          ${sun}
          ${peaks}
          <p class="to"><span>${c.pass.title}</span><b>${c.pass.year}</b></p>
          <p class="stub"><b class="who">${c.name}</b><span>${c.pass.valid}</span></p>
          <div class="foil"></div>
        </div>
        <div class="face back" aria-hidden="true">
          <div class="lines">${c.pass.lines.map((l, i) => `<p class="${i > 1 ? 'warm' : 'cool'}" style="--i:${i * 1.3}">${l}</p>`).join('')}</div>
          ${summit}
          <div class="end"><p class="greet" style="--i:5" lang="sq">${c.pass.greeting}</p><p style="--i:6">${c.pass.from}</p></div>
          <div class="foil"></div>
        </div>
      </div>
      <button id="turn" type="button" aria-label="Turn the pass over"></button>
    </div>
    <div class="under">
      ${tip(c.pass.help, 'card-tip')}
      <button id="again" type="button" inert>${c.pass.again}</button>
    </div>
  </section>

  <button id="next" type="button" aria-label="Continue"><span class="next-label">${c.scroll}</span><span class="next-pill"></span></button>
`;
