(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Nav state + floating WhatsApp ---------- */
  const nav = document.querySelector('[data-nav]');
  const wa = document.querySelector('.wa-float');
  const hero = document.querySelector('.hero');
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      nav.toggleAttribute('data-scrolled', y > 24);
      wa.toggleAttribute('data-show', y > hero.offsetHeight * 0.6);
      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Scroll reveal (fires once) ---------- */
  // Tiles entering together get shrinking, non-uniform delays so the batch reads as a wave.
  const waveDelays = [0, 90, 160, 220, 270, 310, 340];
  const targets = document.querySelectorAll('.reveal, .reveal-img, .tile, .bars');

  if (!('IntersectionObserver' in window)) {
    targets.forEach((el) => el.setAttribute('data-visible', ''));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        const tiles = entries.filter((e) => e.isIntersecting && e.target.classList.contains('tile'));
        tiles.forEach((e, i) => e.target.style.setProperty('--d', `${waveDelays[Math.min(i, waveDelays.length - 1)]}ms`));

        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          el.setAttribute('data-visible', '');
          io.unobserve(el);

          // Once a tile has finished revealing, drop its delay so hover responds instantly.
          if (el.classList.contains('tile')) {
            const settle = () => {
              el.style.removeProperty('--d');
              el.classList.add('is-settled');
            };
            setTimeout(settle, reduceMotion ? 0 : 1500);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
    );
    targets.forEach((el) => io.observe(el));
  }

  /* ---------- Reviews carousel ---------- */
  const track = document.querySelector('[data-track]');
  const prev = document.querySelector('[data-prev]');
  const next = document.querySelector('[data-next]');
  if (track && prev && next) {
    const step = () => {
      const card = track.querySelector('.review');
      const gap = parseFloat(getComputedStyle(track).columnGap) || 20;
      return card ? card.getBoundingClientRect().width + gap : 400;
    };
    const update = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
    };
    prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: reduceMotion ? 'auto' : 'smooth' }));
    next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: reduceMotion ? 'auto' : 'smooth' }));
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ---------- Lightbox ---------- */
  const box = document.querySelector('[data-lightbox]');
  const boxImg = box.querySelector('[data-lightbox-img]');
  const boxCap = box.querySelector('[data-lightbox-cap]');
  const tiles = [...document.querySelectorAll('[data-gallery] .tile')];
  let current = 0;
  let closeTimer;

  const show = (i) => {
    current = (i + tiles.length) % tiles.length;
    const tile = tiles[current];
    const img = tile.querySelector('img');
    boxImg.src = tile.dataset.full;
    boxImg.alt = img.alt;
    boxCap.textContent = tile.querySelector('.tile__label').textContent;
  };

  const open = (i) => {
    clearTimeout(closeTimer);
    box.removeAttribute('data-closing');
    show(i);
    box.showModal();
    // Next frame, so the transition has a starting state to animate from.
    requestAnimationFrame(() => requestAnimationFrame(() => box.setAttribute('data-active', '')));
  };

  const close = ({ instant = false } = {}) => {
    if (!box.open) return;
    if (instant || reduceMotion) {
      box.removeAttribute('data-active');
      box.close();
      return;
    }
    box.setAttribute('data-closing', '');
    box.removeAttribute('data-active');
    closeTimer = setTimeout(() => {
      box.close();
      box.removeAttribute('data-closing');
    }, 190);
  };

  tiles.forEach((tile, i) => tile.addEventListener('click', () => open(i)));
  box.querySelector('[data-lightbox-close]').addEventListener('click', () => close());
  box.querySelector('[data-lightbox-prev]').addEventListener('click', () => show(current - 1));
  box.querySelector('[data-lightbox-next]').addEventListener('click', () => show(current + 1));
  // Click on the dimmed area (outside the image and controls) closes.
  box.addEventListener('click', (e) => {
    if (e.target === box || e.target.classList.contains('lightbox__fig')) close();
  });
  // Keyboard actions are instant: no animation on Esc or arrow navigation.
  box.addEventListener('cancel', (e) => {
    e.preventDefault();
    close({ instant: true });
  });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') show(current + 1);
    if (e.key === 'ArrowLeft') show(current - 1);
  });

  /* ---------- Footer year ---------- */
  const year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
})();
