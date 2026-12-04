/* site.js — runs on every page
   Dark mode flash prevention is handled inline in <head> (see each HTML file).
   This script handles: toggle button label + logo easter egg.
*/

(async () => {
  const root = (() => {
    const depth = location.pathname.split('/').filter(Boolean).length - 1;
    return depth > 0 ? '../'.repeat(depth) : './';
  })();

  /* ── Load settings.json ── */
  let settings = { darkMode: false, logoImages: ['img/testCharA.png'] };
  try {
    const r = await fetch(root + 'settings.json');
    if (r.ok) settings = await r.json();
  } catch (_) {}

  /* ── Dark mode toggle button label ── */
  const btn = document.getElementById('dm-btn');
  const updateLabel = () => {
    if (!btn) return;
    btn.textContent = document.body.classList.contains('dark') ? '[light-mode]' : '[dark-mode]';
  };
  updateLabel();

  if (btn) {
    btn.addEventListener('click', () => {
      const now = document.body.classList.toggle('dark');
      localStorage.setItem('kwakd-dark', now);
      updateLabel();
    });
  }

  /* ── Latest blog entry link (index only) ──
     Read the top row of blog.html rather than hardcoding it: this link had
     gone five entries stale. The markup keeps a real href so it still works
     if this fetch fails (file://, offline). */
  const latest = document.getElementById('latest-entry');
  if (latest) {
    try {
      const r = await fetch(root + 'blog.html');
      if (r.ok) {
        const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
        const row = doc.querySelector('.list-item');
        const href = row && row.getAttribute('href');
        const title = row && row.querySelector('.list-title');
        if (href && title) {
          const date = row.querySelector('.list-date');
          latest.setAttribute('href', root + href);
          latest.textContent =
            title.textContent.trim() +
            (date ? ' [' + date.textContent.trim() + ']' : '');
        }
      }
    } catch (_) {}
  }

  /* ── Peeking egg ──
     He hides behind the right-hand edge of the window, next to the scrollbar,
     and leans further out the further down the page you get -- someone
     peering round a door frame. Fixed, pointer-events off, and skipped
     entirely on narrow screens where there is no margin for him to stand in
     (see #peek-egg in style.css). */
  // Drawn live as an SVG rather than a sprite, so the hand on the frame can stay
  // on the window edge while the body slides out. Proportions are traced from
  // img/logo/base.png (same 150-unit box); x=150 is the window edge.
  const NS = 'http://www.w3.org/2000/svg';
  const peek = document.createElementNS(NS, 'svg');
  peek.id = 'peek-egg';
  peek.setAttribute('viewBox', '0 0 150 150');
  peek.setAttribute('aria-hidden', 'true');
  document.body.appendChild(peek);

  const limb = (d, o = 21, i = 11) =>
    '<path d="' + d + '" stroke="#000" stroke-width="' + o + '" fill="none" stroke-linecap="round"/>' +
    '<path d="' + d + '" stroke="#fff" stroke-width="' + i + '" fill="none" stroke-linecap="round"/>';
  const still =
    limb('M63,112 L62,130', 24, 13) + limb('M87,112 L88,130', 24, 13) +   // legs
    limb('M45,98 L34,112') +                                                // near arm, hanging
    '<path d="M57,120 Q43,120 43,106 V86 C43,65 57,53 75,53 C93,53 107,65 107,86 V106 Q107,120 93,120 Z"/>' +
    '<circle cx="60" cy="73" r="3.5" fill="#000" stroke="none"/>' +
    '<circle cx="75" cy="73" r="3.5" fill="#000" stroke="none"/>' +
    '<path d="M63,81 H72" stroke-width="3"/>';

  let queued = false;
  const placePeek = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 40 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    // He comes out top first: at the top of the page he is leaning hard, so
    // only his head clears the frame; as you scroll he straightens up and the
    // rest of him follows, down to his feet. Pivot is his bottom corner by
    // the frame, so his feet stay hidden longest.
    const lean = -32 + 28 * p, dx = 107 - 64 * (0.22 + 0.62 * p);
    // the far hand grips the frame at head height. Head height moves as he
    // leans, so find it in window space, then put the whole hand just inside
    // the edge (x=141) -- any further right and the frame cuts it off -- and
    // take that point back into his own leaned coordinates
    const r = -lean * Math.PI / 180, cos = Math.cos(r), sin = Math.sin(r);
    // (above his head while only his head is out, so it stays off his face)
    const headY = 121 - (104 - 107) * sin + (74 - 30 * (1 - p) - 121) * cos;
    const ex = 141 - dx - 107, ey = headY - 121;
    let hx = ex * cos - ey * sin + 107;
    let hy = ex * sin + ey * cos + 121;
    // ...but the arm is not allowed to stretch: it gets shorter as he comes out
    const reach = 60 - 38 * p, len = Math.hypot(hx - 104, hy - 94);
    if (len > reach) { hx = 104 + (hx - 104) * reach / len; hy = 94 + (hy - 94) * reach / len; }
    const arm = 'M104,94 Q' + ((104 + hx) / 2).toFixed(1) + ',' + ((94 + hy) / 2 - 6).toFixed(1) +
      ' ' + hx.toFixed(1) + ',' + hy.toFixed(1);
    peek.innerHTML =
      '<g transform="translate(' + dx.toFixed(2) + ',0) rotate(' + lean.toFixed(2) + ',107,121)"' +
      ' stroke="#000" stroke-width="8" stroke-linejoin="round" fill="#fff">' + still + limb(arm) + '</g>';
  };
  addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(placePeek);
  }, { passive: true });
  addEventListener('resize', placePeek);
  placePeek();

  /* ── Logo 5-click easter egg ── */
  const logo = document.getElementById('nav-logo');
  if (logo && settings.logoImages.length > 1) {
    let hits = 0, cur = 0;
    logo.addEventListener('click', () => {
      if (++hits < 5) return;
      hits = 0;
      let next;
      do { next = Math.floor(Math.random() * settings.logoImages.length); }
      while (next === cur && settings.logoImages.length > 1);
      cur = next;
      logo.src = root + settings.logoImages[next];
    });
  }
})();
