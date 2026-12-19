// The hero: scrolling through the story plays a Combine on the panel. Scoring is the app's own (index.html score() and hcpOf()).
(() => {
  const TARGETS = [60, 70, 80, 90, 100, 120, 140, 160, 180, 'D'], TOTAL = 60;
  const HCP = [[36, 39], [18, 51], [12, 59], [5, 70], [0, 79], [-5, 88], [-8, 93]], PRO = 93;
  const clamp = n => Math.max(0, Math.min(100, n));
  const score = (t, s) => t === 'D'
    ? Math.round(clamp(100 - 0.5 * Math.max(0, 246 - s.c) - 3.3 * Math.max(0, Math.abs(s.o) - 6)))
    : (r => r <= 0.0145 ? 100 : Math.round(clamp(105 - 417 * r)))(Math.hypot(s.c - t, s.o) / t);
  function hcpOf(sc) {
    if (sc <= HCP[0][1]) return HCP[0][0] + '+';
    if (sc >= PRO) return 'Pro';
    for (let k = 1; k < HCP.length; k++) if (sc <= HCP[k][1]) {
      const [h0, x0] = HCP[k - 1], [h1, x1] = HCP[k], h = Math.round(h0 + (sc - x0) * (h1 - h0) / (x1 - x0)) || 0;
      return h === 0 ? 'Scratch' : h < 0 ? '+' + -h : String(h);
    }
  }
  // The same 60 made-up shots every visit, from a seeded random: a good amateur, about a 5 handicap.
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());
  const targetAt = i => TARGETS[Math.floor(i / 3) % TARGETS.length];
  const shots = Array.from({ length: TOTAL }, (_, i) => {
    const t = targetAt(i);
    if (t === 'D') return { c: +(228 + 10 * gauss()).toFixed(1), o: +(13 * gauss()).toFixed(1) };
    const miss = t * Math.abs(0.09 + 0.04 * gauss()), a = rnd() * 2 * Math.PI;
    return { c: +(t + miss * Math.cos(a)).toFixed(1), o: +(miss * Math.sin(a) * 0.7).toFixed(1) };
  });
  const pts = shots.map((s, i) => score(targetAt(i), s));
  const ft = (t, s) => t === 'D' ? Math.abs(s.o).toFixed(0) : Math.round(3 * Math.hypot(s.c - t, s.o));
  const side = o => Math.abs(o).toFixed(1) + (o < 0 ? 'L' : 'R');
  const label = t => t === 'D' ? 'Driver' : t + ' yd';

  const $ = id => document.getElementById(id);
  const beats = [...document.querySelectorAll('.beat')];
  const story = $('story'), box = $('panelbox'), header = $('top'), hint = $('hint');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let shown = -1, beatOn = -1;

  function draw(n) {
    if (n === shown) return;
    // A new shot flashes the last-shot card, the way the app does when the reader logs one.
    if (n > shown && shown >= 0 && n <= TOTAL) { const c = $('o-last'); c.classList.remove('new'); void c.offsetWidth; c.classList.add('new'); }
    shown = n;
    const done = n >= TOTAL, sc = n ? Math.round(pts.slice(0, n).reduce((a, b) => a + b, 0) / n * 10) / 10 : null;
    $('o-shot').textContent = done ? 'Final' : `Shot ${n + 1} of ${TOTAL}`;
    $('o-proj').textContent = sc === null ? 'Ready' : (done ? 'Score ' : 'Projected ') + sc.toFixed(1);
    $('o-prog').style.width = (n / TOTAL * 100) + '%';
    $('o-sclabel').textContent = done ? 'Final score' : 'Projected score';
    $('o-score').textContent = sc === null ? '–' : sc.toFixed(1);
    $('o-hcp').textContent = sc === null ? '–' : hcpOf(sc);
    $('o-fill').style.width = $('o-mark').style.left = (sc ?? 0) + '%';
    $('o-note').textContent = done ? 'Estimated from your test scores. Not an official handicap.' : '';
    const t = done ? null : targetAt(n);
    $('o-ball').textContent = done ? 'Combine complete' : `Ball ${n % 3 + 1} of 3`;
    $('o-target').innerHTML = done ? sc.toFixed(1) + '<small>pts</small>' : t === 'D' ? 'Driver' : t + '<small>yds</small>';
    $('o-ctx').textContent = done ? 'Plays to about a ' + hcpOf(sc) + ' handicap' : t === 'D' ? 'Scored on how far offline' : 'Scored on feet from the pin';
    if (n) {
      const pt = targetAt(n - 1), s = shots[n - 1];
      $('o-lt').textContent = label(pt);
      $('o-c1l').textContent = pt === 'D' ? 'Offline' : 'From pin';
      $('o-c1').textContent = ft(pt, s); $('o-c1u').textContent = pt === 'D' ? 'yds' : 'ft'; $('o-c2').textContent = s.c.toFixed(1); $('o-c3').textContent = side(s.o); $('o-c4').textContent = pts[n - 1];
    } else ['o-c1', 'o-c2', 'o-c3', 'o-c4'].forEach(id => $(id).textContent = '–'), $('o-lt').textContent = '–';
    const cur = done ? null : t;
    $('o-rows').innerHTML = TARGETS.map(tt => {
      const idx = shots.map((_, i) => i).filter(i => i < n && targetAt(i) === tt);
      const avg = idx.length ? (idx.reduce((a, i) => a + pts[i], 0) / idx.length).toFixed(1) : '–';
      const af = idx.length ? Math.round(idx.reduce((a, i) => a + Number(ft(tt, shots[i])), 0) / idx.length) + ' ft' : '–';
      return `<tr class="${tt === cur ? 'now' : ''}"><td>${label(tt)}</td><td>${avg}</td><td>${af}</td><td>${idx.map(i => ft(tt, shots[i])).join(' ')}</td></tr>`;
    }).join('');
  }
  function beat(k) {
    if (k === beatOn) return; beatOn = k;
    beats.forEach((b, i) => b.classList.toggle('on', i === k));
  }
  // Keep the whole panel in view: shrink it to fit the space the stage leaves it.
  function fit() {
    box.style.transform = '';
    const r = box.getBoundingClientRect(), stage = box.parentElement.getBoundingClientRect();
    const room = stage.bottom - r.top - 16, wide = stage.width - 40;
    const k = Math.min(1, room / r.height, wide / r.width);
    box.style.transform = `scale(${k})`;
    box.style.marginBottom = (k - 1) * r.height + 'px';
  }
  function onScroll() {
    header.classList.toggle('solid', scrollY > story.offsetHeight - innerHeight - 10);
    if (still.matches) { draw(TOTAL); beat(0); return; }
    const p = Math.max(0, Math.min(1, -story.getBoundingClientRect().top / (story.offsetHeight - innerHeight)));
    const n = Math.round(Math.max(0, Math.min(1, (p - 0.06) / 0.86)) * TOTAL);
    draw(n); beat(n === 0 ? 0 : n < 16 ? 1 : n < 41 ? 2 : 3);
    hint.style.opacity = n ? 0 : 1;
  }
  draw(0); fit(); onScroll();
  document.fonts?.ready.then(fit);
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { fit(); onScroll(); });
  still.addEventListener('change', onScroll);
})();
