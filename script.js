(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const main = $('main'), svg = $('.thread'), line = $('.thread path');
  const maze = $('.maze'), route = $('.route'), goal = $('.btn-goal');

  /* The route: starts where the maze lets out, ends inside the booking button. */
  let table = [], total = 0, shown = 0, raf = 0;

  function build() {
    const o = main.getBoundingClientRect();
    const box = s => { const b = $(s).getBoundingClientRect(); return { l: b.left - o.left, r: b.right - o.left, t: b.top - o.top, b: b.bottom - o.top }; };
    const k = maze.getBoundingClientRect().width / 1000;
    const end = route.getPointAtLength(route.getTotalLength());
    const m = box('.maze');
    const x0 = m.l + end.x * k, y0 = m.t + end.y * k;
    const W = main.clientWidth, w = 13 * k;
    const pad = parseFloat(getComputedStyle($('.practice')).paddingLeft);
    const heroB = box('.hero').b, h2 = box('.practice h2'), areas = box('.areas');
    const photo = box('.office'), btn = box('.btn-goal');
    const edge = Math.max(w * .8, pad * .42);
    const top = h2.t - heroB;
    const pts = [
      [x0, y0],
      [x0, heroB + top * .45],
      [W - edge, heroB + top * .45],
      [W - edge, (areas.b + photo.t) / 2],
      [edge, (areas.b + photo.t) / 2],
      [edge, (btn.t + btn.b) / 2],
      [btn.l + 34, (btn.t + btn.b) / 2]
    ];
    const R = Math.min(90, pad * .9);
    let d = `M${x0} ${y0}`, prev = pts[0];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i - 1], p = pts[i], n = pts[i + 1];
      const la = Math.hypot(p[0] - a[0], p[1] - a[1]), ln = Math.hypot(n[0] - p[0], n[1] - p[1]);
      const r = Math.min(R, la / 2, ln / 2);
      const q = (t, l) => [p[0] + (t[0] - p[0]) / (l || 1) * r, p[1] + (t[1] - p[1]) / (l || 1) * r];
      const s = q(a, la), e = q(n, ln);
      d += `L${s}Q${p} ${e}`;
    }
    d += `L${pts.at(-1)}`;
    line.setAttribute('d', d);
    line.style.strokeWidth = w;
    total = line.getTotalLength();
    table = [];
    for (let i = 0; i <= 400; i++) table.push(line.getPointAtLength(total * i / 400).y);
    line.style.strokeDasharray = `${total} ${total + 50}`;
    paint();
  }

  const ready = () => still.matches || performance.now() > 3300;
  function target() {
    if (still.matches) return total;
    if (!ready()) return 0;
    const top = main.getBoundingClientRect().top;
    const y = innerHeight * .68 - top;
    let i = 0;
    while (i < 400 && table[i + 1] <= y) i++;
    return total * i / 400;
  }
  function paint() {
    line.style.strokeDashoffset = total - shown;
    line.style.visibility = shown > 1 ? 'visible' : 'hidden';
    goal.classList.toggle('reached', shown > total - 4);
  }
  function step() {
    const t = target(), gap = t - shown;
    shown = Math.abs(gap) < 1 || still.matches ? t : shown + gap * .11;
    paint();
    raf = shown === t ? 0 : requestAnimationFrame(step);
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(step); };

  /* Quote lights up word by word as it is read. */
  const quote = $('.quote');
  const text = quote.textContent.trim();
  quote.innerHTML = text.split(/\s+/).map(w => `<span>${w}</span>`).join(' ');
  const words = [...quote.children];
  function read() {
    const b = quote.getBoundingClientRect();
    const p = still.matches ? 1 : (innerHeight * .85 - b.top) / (innerHeight * .4);
    words.forEach((w, i) => w.classList.toggle('lit', p > i / words.length));
  }

  /* Accordion: real <details>, one open at a time, animated height. */
  const areas = [...document.querySelectorAll('.areas details')];
  const running = new WeakMap();
  function toggle(d, open) {
    if (d.classList.contains('open') === open) return;
    const from = d.offsetHeight;
    running.get(d)?.cancel();
    d.classList.toggle('open', open);
    if (open) d.open = true;
    const edge = d.offsetHeight - d.clientHeight;
    const to = open ? d.scrollHeight + edge : $('summary', d).offsetHeight + edge;
    if (still.matches) { d.open = open; return; }
    const a = d.animate({ height: [from + 'px', to + 'px'] }, { duration: 420, easing: 'cubic-bezier(.2,.75,.2,1)' });
    running.set(d, a);
    a.onfinish = () => { d.open = open; running.delete(d); };
  }
  areas.forEach(d => {
    if (d.open) d.classList.add('open');
    $('summary', d).addEventListener('click', e => {
      e.preventDefault();
      const open = !d.classList.contains('open');
      if (open) areas.forEach(x => x !== d && toggle(x, false));
      toggle(d, open);
    });
  });

  addEventListener('scroll', () => { wake(); read(); }, { passive: true });
  new ResizeObserver(() => { build(); wake(); read(); }).observe(main);
  document.fonts?.ready.then(() => { build(); wake(); });
  still.addEventListener('change', () => { build(); wake(); read(); });
  setTimeout(wake, 3350);
})();
