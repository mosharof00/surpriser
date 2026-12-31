// The keepsake card: it leans toward the finger, catches the light, and turns over.
export function setupCard({ calm, signal, onTurn }) {
  const card = document.getElementById('card');
  const inner = card.querySelector('.inner');
  const back = card.querySelector('.back');
  const turn = document.getElementById('turn');
  const again = document.getElementById('again');
  const tip = document.getElementById('card-tip');
  let turned = false;
  let angle = 0;
  let speed = 0;
  let clock = 0;
  const lean = { x: 0, y: 0, tx: 0, ty: 0, held: 0 };

  function set(next) {
    turned = next;
    card.classList.toggle('is-turned', turned);
    back.setAttribute('aria-hidden', String(!turned));
    turn.setAttribute('aria-label', turned ? 'Turn the pass back' : 'Turn the pass over');
    if (!turned) return;
    tip.classList.add('is-gone');
    again.inert = false;
    again.classList.add('is-on');
  }

  turn.addEventListener('click', () => {
    set(!turned);
    const b = card.getBoundingClientRect();
    onTurn(b.left + b.width / 2, b.top + b.height / 2);
  }, { signal });
  const follow = (e) => {
    const b = card.getBoundingClientRect();
    lean.tx = Math.max(-1, Math.min(1, ((e.clientX - b.left) / b.width) * 2 - 1));
    lean.ty = Math.max(-1, Math.min(1, ((e.clientY - b.top) / b.height) * 2 - 1));
    lean.held = 1.6;
  };
  turn.addEventListener('pointermove', follow, { passive: true, signal });
  turn.addEventListener('pointerdown', follow, { passive: true, signal });

  return {
    reset() {
      if (turned) set(false);
      tip.classList.remove('is-gone');
      again.classList.remove('is-on');
      again.inert = true;
    },
    update(dt) {
      clock += dt;
      lean.held -= dt;
      if (lean.held < 0 && !calm) {
        // left alone, it sways a little by itself
        lean.tx = Math.sin(clock * 0.7) * 0.5;
        lean.ty = Math.cos(clock * 0.53) * 0.35;
      }
      const k = 1 - Math.exp(-dt * 3.5);
      lean.x += (lean.tx - lean.x) * k;
      lean.y += (lean.ty - lean.y) * k;

      const goal = turned ? 180 : 0;
      if (calm) angle = goal;
      else {
        for (let i = 0; i < 4; i++) {
          speed += ((goal - angle) * 15 - speed * 6.2) * (dt / 4);
          angle += speed * (dt / 4);
        }
      }
      const lift = Math.sin((Math.min(180, Math.max(0, angle)) * Math.PI) / 180);
      inner.style.transform = `translateY(${(-lift * 16).toFixed(2)}px) scale(${(1 + lift * 0.05).toFixed(4)}) rotateX(${(-lean.y * 9).toFixed(2)}deg) rotateY(${(angle + lean.x * 13).toFixed(2)}deg)`;
      card.style.setProperty('--shine', `${(50 + lean.x * 46 + lean.y * 16 + lift * 40).toFixed(1)}%`);
    },
  };
}
