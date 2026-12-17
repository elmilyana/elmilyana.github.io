/* ─────────────────────────────────────────────
   Ilyana El Mendili — interactions (long scroll)
   ───────────────────────────────────────────── */
(() => {
  document.documentElement.classList.add('js');
  const FR = document.documentElement.lang === 'fr';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const clamp01 = x => (x < 0 ? 0 : x > 1 ? 1 : x);

  /* ───────── Graphe d'accueil : 4 surfaces en points qui se succèdent ─────────
     1. Densité à plusieurs bosses   2. Crête (loi normale à deux dimensions, allongée)
     3. Grille de pics (histogramme en 3D)   4. Vague
     Même cadrage et mêmes points partout ; le passage se fait de gauche à droite.
     Chaque tour change un peu : position des bosses, axe de la crête, hauteur des pics, sens de la vague. */
  const hero = document.querySelector('.hero');
  const canvas = document.querySelector('.hero-graph');
  const ctx = canvas.getContext('2d');

  const rng = seed => () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const GRID = 64;
  const pts = [];
  {
    const r = rng(42);
    for (let i = 0; i < GRID; i++) {
      const v = -1 + (2 * i) / (GRID - 1);
      for (let j = 0; j < GRID; j++) {
        const u = -1 + (2 * j) / (GRID - 1);
        if (u * u + v * v > 1) continue;
        pts.push({ u, v, r2: u * u + v * v, sweep: (u + 1) / 2 * 0.85 + r() * 0.15 });
      }
    }
  }
  const M = pts.length;

  const TYPES = ['surface', 'ridge', 'peaks', 'wave'];
  const HOLD = 6200, MOVE = 2600, SEG = HOLD + MOVE, STAGGER = 0.4;

  const cache = new Map();
  function params(k) {
    if (cache.has(k)) return cache.get(k);
    const r = rng(k * 7919 + 13);
    const type = TYPES[((k % 4) + 4) % 4];
    const p = { type };
    if (type === 'surface') {
      p.bumps = [
        { u: 0.22, v: -0.05, s: 0.10, a: 1.00 },
        { u: -0.48, v: -0.05, s: 0.07, a: 0.62 },
        { u: 0.05, v: 0.58, s: 0.045, a: 0.42 },
        { u: 0.48, v: -0.38, s: 0.05, a: 0.40 },
      ].map(b => ({ u: b.u + (r() - 0.5) * 0.3, v: b.v + (r() - 0.5) * 0.3, s: b.s, a: b.a * (0.8 + r() * 0.4) }));
    } else if (type === 'ridge') {
      p.angle = r() * Math.PI;
      p.long = 0.42 + r() * 0.12;   // écart-type le long de la crête
      p.wide = 0.11 + r() * 0.04;   // écart-type en travers
      p.trend = (r() - 0.5) * 0.25; // légère pente, comme une tendance
    } else if (type === 'peaks') {
      p.peaks = [];
      for (const pu of [-0.48, 0, 0.48]) for (const pv of [-0.48, 0, 0.48]) {
        const d = Math.hypot(pu, pv);
        p.peaks.push({ u: pu, v: pv, a: (0.75 - d * 0.6) * (0.55 + r() * 0.6), ph: r() * 6.28 });
      }
    } else {
      p.angle = r() * Math.PI;
      p.freq = 4 + r() * 4;
      p.amp = 0.15 + r() * 0.06;
      p.freq2 = 7 + r() * 6;
    }
    cache.set(k, p);
    if (cache.size > 8) cache.delete(cache.keys().next().value);
    return p;
  }

  /* La souris soulève doucement les points proches. Chaque point garde son propre
     décalage, qui glisse vers sa cible : le mouvement reste fluide même si la souris va vite. */
  const mouse = { cx: 0, cy: 0, k: 0, tk: 0 };
  let offX = null, offY = null, offL = null, lastT = 0;
  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    mouse.cx = e.clientX;
    mouse.cy = e.clientY;
    mouse.tk = 1;
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { mouse.tk = 0; });

  /* Dégradé : trois halos se promènent lentement dans tout l'écran d'accueil.
     Leur teinte, prise sur la photo de l'arbre, passe du vert des aiguilles au bleu du ciel, puis revient. */
  const blobs = [...document.querySelectorAll('.hero-blob i')];
  const GREEN = [[150, 180, 70], [90, 140, 80], [126, 172, 104], [120, 165, 95], [140, 178, 88]];
  const BLUE = [[96, 146, 210], [70, 140, 160], [130, 172, 214], [100, 150, 200], [84, 150, 170]];
  const PATHS = [
    { cx: 0.68, cy: 0.55, ax: 0.22, ay: 0.25, fx: 1 / 47000, fy: 1 / 33000, px: 0.4, py: 1.2 },
    { cx: 0.45, cy: 0.40, ax: 0.30, ay: 0.28, fx: 1 / 39000, fy: 1 / 52000, px: 2.6, py: 0.3 },
    { cx: 0.85, cy: 0.62, ax: 0.14, ay: 0.28, fx: 1 / 58000, fy: 1 / 41000, px: 4.1, py: 2.7 },
    { cx: 0.15, cy: 0.48, ax: 0.14, ay: 0.30, fx: 1 / 53000, fy: 1 / 37000, px: 1.3, py: 4.4 },
    { cx: 0.30, cy: 0.76, ax: 0.22, ay: 0.16, fx: 1 / 44000, fy: 1 / 61000, px: 5.2, py: 1.9 },
  ];
  const TAU = Math.PI * 2;
  function moveBlobs(t) {
    const hue = 0.5 - 0.5 * Math.cos((t * TAU) / 56000);
    blobs.forEach((b, i) => {
      const p = PATHS[i];
      let x = W * (p.cx + p.ax * Math.sin(t * TAU * p.fx + p.px));
      let y = H * (p.cy + p.ay * Math.sin(t * TAU * p.fy + p.py));
      const m = ease(clamp01(hue * 1.3 - i * 0.15));
      const c = GREEN[i].map((g, j) => Math.round(g + (BLUE[i][j] - g) * m));
      b.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      b.style.setProperty('--c', c.join(' '));
    });
  }

  let W = 0, H = 0;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = hero.clientWidth;
    H = hero.clientHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function project(u, v, h, rot, g) {
    const c = Math.cos(rot), s = Math.sin(rot);
    const x = u * c - v * s;
    const y = u * s + v * c;
    const tilt = 1.02;
    const sy = y * Math.sin(tilt) - h * Math.cos(tilt);
    const depth = y * Math.cos(tilt) + h * Math.sin(tilt);
    const pp = 3.2 / (3.2 - depth);
    return [g.cx + x * g.scale * pp, g.cy + sy * g.scale * pp, pp];
  }

  // Hauteur d'un point et intensité (0 à 1) dans une phase donnée
  const hl = [0, 0];
  function height(p, q, t) {
    let h = 0, lift;
    if (p.type === 'surface') {
      for (const b of p.bumps) h += b.a * Math.exp(-((q.u - b.u) ** 2 + (q.v - b.v) ** 2) / b.s);
      h = h * 0.62 + 0.018 * Math.sin(q.u * 7 + t * 0.0009) * Math.cos(q.v * 5 + t * 0.0006);
      lift = Math.min(1, h * 2.2);
    } else if (p.type === 'ridge') {
      const a = p.angle + t * 0.00008;
      const d1 = q.u * Math.cos(a) + q.v * Math.sin(a);
      const d2 = -q.u * Math.sin(a) + q.v * Math.cos(a);
      const breathe = 1 + 0.08 * Math.sin(t * 0.0009);
      h = 0.6 * Math.exp(-(d1 * d1) / (2 * p.long * p.long) - (d2 * d2) / (2 * (p.wide * breathe) ** 2))
        + p.trend * d1 * 0.4 + 0.015 * Math.sin(d1 * 9 - t * 0.001);
      lift = Math.min(1, Math.max(0, h) * 2.2);
    } else if (p.type === 'peaks') {
      for (const k of p.peaks) {
        const a = k.a * (0.85 + 0.15 * Math.sin(t * 0.0012 + k.ph));
        h += a * Math.exp(-((q.u - k.u) ** 2 + (q.v - k.v) ** 2) / 0.032);
      }
      h *= 0.8;
      lift = Math.min(1, h * 2.2);
    } else {
      const d = q.u * Math.cos(p.angle) + q.v * Math.sin(p.angle);
      h = p.amp * Math.sin(d * p.freq - t * 0.0016) * (1 - q.r2 * 0.7)
        + 0.035 * Math.cos(Math.sqrt(q.r2) * p.freq2 - t * 0.0011);
      lift = Math.max(0, Math.min(1, (h + p.amp) / (2 * p.amp)));
      h += 0.06;
    }
    hl[0] = h; hl[1] = lift;
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    const narrow = W < 820;
    const g = narrow
      ? { cx: W * 0.55, cy: H - 150, scale: Math.min(W * 0.62, 230) }
      : { cx: W * 0.4, cy: H * 0.72, scale: Math.min(W * 0.44, H * 0.66) };
    const rot = -0.5 + (reduceMotion ? 0 : 0.45 * Math.sin(t * 0.00012));
    const k = Math.floor(t / SEG);
    const local = t - k * SEG;
    const m = local < HOLD ? 0 : (local - HOLD) / MOVE;
    const A = params(k), B = params(k + 1);
    // Tout est réglé en fonction du temps écoulé, pour rester fluide quel que soit l'écran
    const dt = Math.min(50, lastT ? t - lastT : 16) / 16.7;
    lastT = t;
    mouse.k += (mouse.tk - mouse.k) * (1 - Math.pow(1 - 0.08, dt));
    if (!offX || offX.length !== M) { offX = new Float32Array(M); offY = new Float32Array(M); offL = new Float32Array(M); }
    const glide = 1 - Math.pow(1 - 0.1, dt);
    const SIG = narrow ? 60 : 80, S2 = 2 * SIG * SIG, CUT = 9 * SIG * SIG;
    const active = mouse.k > 0.005;
    let mx = 0, my = 0;
    if (active) { const r = hero.getBoundingClientRect(); mx = mouse.cx - r.left; my = mouse.cy - r.top; }

    for (let i = 0; i < M; i++) {
      const q = pts[i];
      height(A, q, t);
      let h = hl[0], lift = hl[1];
      if (m > 0) {
        const e = ease(clamp01((m - q.sweep * STAGGER) / (1 - STAGGER)));
        if (e > 0) {
          const h0 = h, l0 = lift;
          height(B, q, t);
          h = h0 + (hl[0] - h0) * e;
          lift = l0 + (hl[1] - l0) * e;
        }
      }
      let [X, Y, pp] = project(q.u, q.v, h, rot, g);
      // Cible : une bosse douce autour de la souris (les points montent et s'écartent un peu)
      let gx = 0, gy = 0, gl = 0;
      if (active) {
        const dx = X - mx, dy = Y - my, d2 = dx * dx + dy * dy;
        if (d2 < CUT) {
          const f = mouse.k * Math.exp(-d2 / S2);
          gx = dx * f * 0.16;
          gy = dy * f * 0.16 - f * 26;
          gl = f * 0.9;
        }
      }
      let ox = offX[i], oy = offY[i], ol = offL[i];
      if (ox || oy || ol || gl) {
        ox += (gx - ox) * glide; oy += (gy - oy) * glide; ol += (gl - ol) * glide;
        if (!gl && Math.abs(ox) + Math.abs(oy) < 0.02 && ol < 0.002) ox = oy = ol = 0;
        offX[i] = ox; offY[i] = oy; offL[i] = ol;
        X += ox; Y += oy;
        lift = Math.min(1, lift + ol);
      }
      const alpha = (0.10 + 0.42 * lift) * Math.min(1, (1 - q.r2) * 3) * (0.55 + 0.45 * pp) * 0.85;
      ctx.fillStyle = `rgba(54, 80, 66, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(X, Y, 0.6 + 0.8 * pp + lift * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  let raf = 0, heroVisible = true;
  // ?t=19000 dans l'adresse saute directement à un moment du cycle (pratique pour vérifier)
  const t0 = performance.now() - (Number(new URLSearchParams(location.search).get('t')) || 0);
  const loop = now => { draw(now - t0); moveBlobs(now - t0); raf = heroVisible ? requestAnimationFrame(loop) : 0; };
  resize();
  if (reduceMotion) { draw(0); moveBlobs(0); } else raf = requestAnimationFrame(loop);
  window.addEventListener('resize', () => {
    resize();
    if (reduceMotion || !raf) { const t = reduceMotion ? 0 : performance.now() - t0; draw(t); moveBlobs(t); }
  });
  new IntersectionObserver(([e]) => {
    heroVisible = e.isIntersecting;
    if (heroVisible && !raf && !reduceMotion) raf = requestAnimationFrame(loop);
  }).observe(hero);

  /* ───────── Accueil : l'heure de Genève, à la seconde ───────── */
  const clock = document.querySelector('[data-clock]');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    const tick = () => {
      const now = new Date();
      clock.textContent = fmt.format(now);
      clock.dateTime = now.toISOString();
      setTimeout(tick, 1000 - (now.getTime() % 1000) + 5);
    };
    tick();
  }

  /* ───────── Apparitions au défilement ───────── */
  document.querySelectorAll('[data-stagger]').forEach(group => {
    [...group.children].forEach((child, i) => child.style.setProperty('--i', i));
  });
  const revealer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      revealer.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
  document.querySelectorAll('[data-reveal], [data-stagger]').forEach(el => {
    if (!hero.contains(el)) revealer.observe(el);
  });
  requestAnimationFrame(() => {
    hero.querySelectorAll('[data-reveal]').forEach(el => el.classList.add('in'));
  });

  /* ───────── Agrandissement plein écran (image ou vidéo) ───────── */
  const lb = document.createElement('div');
  lb.className = 'lightbox';
  lb.hidden = true;
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', FR ? 'Image agrandie' : 'Enlarged image');
  lb.innerHTML = `<button class="lightbox-close" type="button" aria-label="${FR ? 'Fermer' : 'Close'}"></button><div class="lightbox-stage"></div>`;
  document.body.append(lb);
  const stage = lb.querySelector('.lightbox-stage');
  let lbFrom = null, lbTimer = 0;

  function openLightbox(media) {
    const src = media.querySelector('video, img');
    if (!src) return;
    clearTimeout(lbTimer);
    let el;
    if (src.tagName === 'VIDEO') {
      el = document.createElement('video');
      Object.assign(el, { src: src.currentSrc || src.src, poster: src.poster, controls: true, muted: true, loop: true, playsInline: true, autoplay: true });
      const at = src.currentTime;
      el.addEventListener('loadedmetadata', () => { el.currentTime = at; }, { once: true });
      src.pause();
    } else {
      el = new Image();
      el.src = src.currentSrc || src.src;
      el.alt = src.alt;
    }
    el.className = 'lightbox-media';
    stage.replaceChildren(el);
    lbFrom = media;
    lb.hidden = false;
    document.documentElement.classList.add('no-scroll');
    requestAnimationFrame(() => requestAnimationFrame(() => lb.classList.add('is-on')));
    lb.querySelector('.lightbox-close').focus({ preventScroll: true });
  }
  function closeLightbox() {
    if (lb.hidden) return;
    lb.classList.remove('is-on');
    stage.querySelector('video')?.pause();
    document.documentElement.classList.remove('no-scroll');
    lbTimer = setTimeout(() => { lb.hidden = true; stage.replaceChildren(); }, 320);
    if (lbFrom) {
      const v = lbFrom.querySelector('video');
      if (v && lbFrom.closest('.is-open') && !reduceMotion) v.play().catch(() => {});
      lbFrom.focus({ preventScroll: true });
    }
  }
  lb.addEventListener('click', e => { if (!e.target.closest('.lightbox-media')) closeLightbox(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLightbox(); });

  /* ───────── Cartes dépliables (projets et parcours) ─────────
     Pour un projet, la vignette s'efface et l'image grandit depuis son coin, au-dessus du texte.
     Tout se passe à l'intérieur de la carte, sans rien survoler. */
  const projects = [...document.querySelectorAll('[data-projects] .pcard')];
  document.querySelectorAll('.pcard, [data-expand]').forEach(card => {
    const body = card.querySelector('.pcard-body');
    const inner = document.createElement('div');
    inner.className = 'pcard-body-inner';
    inner.append(...body.childNodes);
    const clip = document.createElement('div');
    clip.append(inner);
    body.append(clip);

    const head = card.querySelector('.pcard-head, .row-head');
    const thumb = card.querySelector('.thumb');
    let media = null, video = null;
    if (thumb) {
      media = document.createElement('div');
      media.className = 'pcard-media';
      const img = thumb.querySelector('img');
      if (thumb.dataset.video) {
        video = document.createElement('video');
        Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'none' });
        video.setAttribute('muted', '');
        video.setAttribute('playsinline', '');
        if (img) video.poster = img.getAttribute('src');
        video.src = thumb.dataset.video;
        video.setAttribute('aria-label', img ? img.alt : '');
        media.append(video);
      } else if (img) {
        const big = img.cloneNode();
        big.removeAttribute('loading');
        media.append(big);
      }
      if (video || img) {
        media.classList.add('has-img');
        media.setAttribute('role', 'button');
        media.setAttribute('aria-label', FR ? 'Agrandir' : 'Enlarge');
        media.tabIndex = -1;
        media.addEventListener('click', () => openLightbox(media));
        media.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(media); }
        });
      }
      inner.prepend(media);
    }

    head.addEventListener('click', () => {
      const open = !card.classList.contains('is-open');
      card.classList.toggle('is-open', open);
      head.setAttribute('aria-expanded', String(open));
      if (media && media.classList.contains('has-img')) media.tabIndex = open ? 0 : -1;
      if (video) {
        if (open && !reduceMotion) video.play().catch(() => {});
        else video.pause();
      }
    });
  });

  /* ───────── Filtres par compétence ───────── */
  const skillBtns = [...document.querySelectorAll('[data-skill]')];
  const clearBtn = document.querySelector('[data-filter-clear]');
  const sideCards = document.querySelector('#projects .side .cards');
  let current = null;

  const mainCol = document.querySelector('#projects .main-col');
  const show = (p, key) => !key || p.dataset.skills.split(' ').includes(key);
  let swap = null, swapTimer = 0;

  // Mobile : un bouton ouvre et ferme le panneau des filtres, et rappelle l'outil choisi
  const side = document.querySelector('#projects .side');
  const filterToggle = side.querySelector('.filter-toggle');
  const filterLabel = side.querySelector('[data-filter-label]');
  const FILTER_TXT = FR ? ['Filtrer par outil', 'Outil\u00a0: '] : ['Filter by tool', 'Tool: '];
  const mobile = window.matchMedia('(max-width: 820px)');
  const openFilters = open => {
    side.classList.toggle('is-open', open);
    filterToggle.setAttribute('aria-expanded', String(open));
  };
  filterToggle.addEventListener('click', () => openFilters(!side.classList.contains('is-open')));

  function setFilter(key) {
    if (swap) { clearTimeout(swapTimer); swap(); }
    const chosen = key && skillBtns.find(b => b.dataset.skill === key);
    filterLabel.textContent = chosen ? FILTER_TXT[1] + chosen.firstChild.textContent.trim() : FILTER_TXT[0];
    filterToggle.classList.toggle('has-filter', !!key);
    if (key && mobile.matches) openFilters(false);
    // La colonne garde sa hauteur pendant le filtre : rien ne bouge plus bas dans la page
    if (key && !current) mainCol.style.minHeight = `${mainCol.offsetHeight}px`;
    current = key;
    skillBtns.forEach(b => {
      const on = b.dataset.skill === key;
      b.classList.toggle('is-on', on);
      if (!b.classList.contains('is-empty')) b.setAttribute('aria-pressed', String(on));
    });
    document.querySelectorAll('.filter-card').forEach(c => c.classList.toggle('is-active', !!c.querySelector('.is-on')));
    sideCards.classList.toggle('filters-dim', !!key);

    const visible = projects.filter(p => !p.classList.contains('is-hidden'));
    const leaving = visible.filter(p => !show(p, key));
    const entering = projects.filter(p => p.classList.contains('is-hidden') && show(p, key));
    const staying = visible.filter(p => show(p, key));
    const first = new Map(staying.map(p => [p, p.getBoundingClientRect().top]));
    const dur = reduceMotion ? 0 : 180;
    // « Afficher tous les projets » : il apparaît une seule fois, et s'efface au lieu de disparaître d'un coup
    const clearWasShown = !clearBtn.hidden;
    const hideClear = !key && clearWasShown;

    const fadeOut = [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.98)' }];
    leaving.forEach(p => p.animate(fadeOut, { duration: dur, easing: 'ease-in', fill: 'forwards' }));
    if (hideClear && dur) clearBtn.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur, easing: 'ease-in', fill: 'forwards' });

    swap = () => {
      swap = null;
      leaving.forEach(p => { p.classList.add('is-hidden'); p.getAnimations().forEach(an => an.cancel()); });
      entering.forEach(p => { p.classList.remove('is-hidden'); p.classList.add('in'); });
      if (!key) { clearBtn.hidden = true; clearBtn.getAnimations().forEach(an => an.cancel()); mainCol.style.minHeight = ''; }
      if (key && !clearWasShown) clearBtn.hidden = false;
      if (reduceMotion) return;
      const glide = { duration: 440, easing: 'cubic-bezier(.2,.7,.2,1)' };
      staying.forEach(p => {
        const dy = first.get(p) - p.getBoundingClientRect().top;
        if (Math.abs(dy) > 1) p.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], glide);
      });
      entering.forEach((p, i) => p.animate(
        [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
        { ...glide, delay: i * 60, fill: 'backwards' }
      ));
      if (key && !clearWasShown) clearBtn.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, delay: 120, fill: 'backwards' });
    };
    if ((leaving.length || hideClear) && dur) swapTimer = setTimeout(swap, dur); else swap();
  }
  skillBtns.forEach(btn => {
    const key = btn.dataset.skill;
    const n = projects.filter(p => p.dataset.skills.split(' ').includes(key)).length;
    if (!n) {
      btn.classList.add('is-empty');
      btn.setAttribute('aria-disabled', 'true');
      const soon = document.createElement('span');
      soon.className = 'soon';
      soon.textContent = FR ? 'À venir' : 'Coming soon';
      btn.append(soon);
      return;
    }
    btn.setAttribute('aria-label', `${btn.textContent}: ${n} ${FR ? 'projet' : 'project'}${n > 1 ? 's' : ''}`);
    btn.setAttribute('aria-pressed', 'false');
    const badge = document.createElement('span');
    badge.className = 'n';
    badge.textContent = n;
    btn.append(badge);
    btn.addEventListener('click', () => setFilter(current === key ? null : key));
  });
  clearBtn.addEventListener('click', () => setFilter(null));

  /* ───────── En-tête : pastille de la section courante ───────── */
  const navLinks = [...document.querySelectorAll('[data-nav]')];
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      navLinks.forEach(a => a.classList.toggle('is-on', a.dataset.nav === e.target.id));
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  document.querySelectorAll('main > section[id]').forEach(s => spy.observe(s));
  // Dans l'accueil, la pastille « Contact » reste en avant
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) navLinks.forEach(a => a.classList.toggle('is-on', a.dataset.nav === 'contact'));
  }, { rootMargin: '-40% 0px -55% 0px' }).observe(hero);

  /* ───────── À propos : « Lire la suite » ───────── */
  // « Lire la suite » agrandit le bloc en douceur ; un second clic (« Réduire ») le referme
  const FOLD = FR ? ['Lire la suite', 'Réduire'] : ['Read more', 'Show less'];
  document.querySelectorAll('[data-fold]').forEach(fold => {
    const btn = fold.querySelector('.fold-btn');
    const card = fold.closest('.text-card');
    let anim = null;
    btn.addEventListener('click', () => {
      const opening = !card.classList.contains('is-open');
      const from = card.offsetHeight;
      if (anim) { anim.cancel(); anim = null; }
      card.style.height = '';
      card.classList.toggle('is-open', opening);
      btn.setAttribute('aria-expanded', String(opening));
      btn.textContent = FOLD[opening ? 1 : 0];
      if (!opening) {
        const top = card.getBoundingClientRect().top;
        if (top < 90) window.scrollBy({ top: top - 110, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
      if (reduceMotion) return;
      const to = card.offsetHeight;
      card.style.height = `${to}px`;
      btn.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: 'ease-out' });
      anim = card.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 700, easing: 'cubic-bezier(.2,.7,.2,1)' });
      anim.onfinish = () => { card.style.height = ''; anim = null; };
    });
  });

  /* ───────── Fond : touches du dégradé de l'accueil, qui défilent plus lentement que la page ───────── */
  const glow = document.querySelector('.page-glow > div');
  if (glow) {
    const SPEED = reduceMotion ? 1 : 0.45;
    let queued = false;
    const place = () => {
      queued = false;
      glow.style.transform = `translate3d(0, ${(-window.scrollY * SPEED).toFixed(1)}px, 0)`;
    };
    // La couche est juste assez haute pour couvrir toute la page à cette vitesse
    const size = () => {
      const room = document.documentElement.scrollHeight - window.innerHeight;
      glow.style.height = `${Math.round(room * SPEED + window.innerHeight)}px`;
      place();
    };
    window.addEventListener('scroll', () => {
      if (!queued) { queued = true; requestAnimationFrame(place); }
    }, { passive: true });
    new ResizeObserver(size).observe(document.body);
    window.addEventListener('resize', size);
    size();
  }

  /* ───────── E-mail : un clic copie l'adresse au lieu d'ouvrir la messagerie ───────── */
  const TIP = FR ? ['Cliquer pour copier', 'Adresse copiée'] : ['Click to copy', 'Address copied'];
  document.querySelectorAll('a[href^="mailto:"]').forEach(a => {
    const addr = a.getAttribute('href').slice(7);
    a.dataset.tip = TIP[0];
    a.setAttribute('aria-label', `${FR ? "Copier l'adresse" : 'Copy the address'} ${addr}`);
    let timer = 0;
    a.addEventListener('click', async e => {
      e.preventDefault();
      let ok = false;
      try {
        await navigator.clipboard.writeText(addr);
        ok = true;
      } catch {
        const ta = document.createElement('textarea');
        ta.value = addr;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;opacity:0';
        document.body.append(ta);
        ta.select();
        ok = document.execCommand('copy');
        ta.remove();
      }
      a.dataset.tip = ok ? TIP[1] : addr;
      a.classList.add('is-copied');
      clearTimeout(timer);
      timer = setTimeout(() => { a.classList.remove('is-copied'); a.dataset.tip = TIP[0]; }, 1800);
    });
  });

  /* ───────── Maquette : contenus à fournir ───────── */
  const toggle = document.querySelector('.todo-toggle');
  const keys = new Set([...document.querySelectorAll('[data-todo]')].map(el => el.dataset.todo || el.textContent.trim()));
  document.querySelector('[data-todo-count]').textContent = keys.size;
  document.body.classList.add('show-todo');
  toggle.addEventListener('click', () => {
    const on = document.body.classList.toggle('show-todo');
    toggle.setAttribute('aria-pressed', String(on));
  });
})();
