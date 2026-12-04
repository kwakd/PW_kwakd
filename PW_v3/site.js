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
  const peek = document.createElement('img');
  peek.id = 'peek-egg';
  peek.alt = '';
  peek.setAttribute('aria-hidden', 'true');
  peek.src = root + settings.logoImages[0];
  document.body.appendChild(peek);

  let queued = false;
  const placePeek = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 40 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    // About a fifth of him shows at the top of the page and two thirds at the
    // bottom. The range starts at 53% rather than 100% because the sprite's
    // transparent margin already hangs off the edge (see #peek-egg in the css).
    const out = 53 - p * 30;
    // he cranes hardest when he is least out -- a head round the frame
    // straightening up as the rest of him follows
    const lean = -11 + p * 8;
    const rise = p * -7;
    peek.style.transform =
      'translate(' + out.toFixed(2) + '%, ' + rise.toFixed(2) + 'px) ' +
      'rotate(' + lean.toFixed(2) + 'deg)';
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
      peek.src = logo.src;        // the one at the edge wears the same skin
    });
  }
})();
