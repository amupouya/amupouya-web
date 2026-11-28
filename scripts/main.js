(() => {
  'use strict';

  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const nav = $('.nav');
  const toggle = $('.nav-toggle');
  const navigation = $('#navigation');
  const mobile = window.matchMedia('(max-width: 730px)');
  const closeMenu = () => {
    toggle.setAttribute('aria-expanded', 'false');
    navigation.classList.remove('is-open');
  };
  const syncMenu = () => {
    closeMenu();
    toggle.hidden = !mobile.matches;
    nav.classList.toggle('nav-enhanced', mobile.matches);
  };
  if (nav && toggle && navigation) {
    syncMenu();
    mobile.addEventListener('change', syncMenu);
    toggle.addEventListener('click', () => {
      const open = navigation.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    navigation.addEventListener('click', (event) => {
      if (event.target.closest('a')) closeMenu();
    });
    nav.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        closeMenu();
        toggle.focus();
      }
    });
  }

  const filterPanel = $('.filters');
  if (filterPanel) {
    const filterButtons = $$('[data-filter]', filterPanel);
    const projectGroups = $$('[data-group]');
    const status = $('#filter-status');

    const filterBy = (filter) => {
      let visible = 0;
      projectGroups.forEach((group) => {
        group.hidden = filter !== 'all' && group.dataset.group !== filter;
        if (!group.hidden) visible += $$('.project-list > li', group).length;
      });
      filterButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
      const label = filterButtons.find((button) => button.dataset.filter === filter)?.textContent.trim();
      status.textContent = (label ?? 'Projects') + ' · ' + visible + (visible === 1 ? ' project.' : ' projects.');
    };

    const showAnchor = (hash) => {
      if (!hash.startsWith('#')) return null;
      const target = document.getElementById(hash.slice(1));
      const group = target?.closest('[data-group]');
      if (group?.hidden) filterBy(group.dataset.group);
      return target;
    };

    filterPanel.hidden = false;
    filterButtons.forEach((button) => button.addEventListener('click', () => filterBy(button.dataset.filter)));
    document.addEventListener('click', (event) => {
      const anchor = event.target.closest('a[href^="#"]');
      if (anchor) showAnchor(anchor.hash);
    });
    addEventListener('hashchange', () => showAnchor(location.hash));
  }

  const copy = $('.copy-email');
  if (copy && navigator.clipboard?.writeText) {
    const email = $('.email-link').getAttribute('href').slice('mailto:'.length);
    const status = $('.copy-status');
    let timer;
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(email);
        status.textContent = 'Email copied.';
      } catch {
        status.textContent = 'Copy unavailable. The email is shown above.';
      }
      timer = setTimeout(() => { status.textContent = ''; }, 3600);
    });
  }

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) {
          target.classList.add('has-arrived');
          observer.unobserve(target);
        }
      });
    }, { threshold: .12 });
    $$('.section-heading, .feature, .case-study > div, .page-card, .editorial-prose > section, .resume > div, .resume-facts, .contact > div').forEach((element) => observer.observe(element));
  }

  const hero = $('.hero');
  const canvas = $('.rain');
  const rainToggle = $('.motion-toggle');
  const ctx = canvas?.getContext('2d');
  if (!hero || !ctx || !rainToggle) return;

  let width = 0;
  let height = 0;
  let last = 0;
  let frame = 0;
  let drops = [];
  let inView = true;
  let preferred;
  try {
    const saved = localStorage.getItem('amupouya-rain');
    if (saved === 'on' || saved === 'off') preferred = saved === 'on';
  } catch { /* Optional storage. */ }

  const enabled = () => preferred ?? !reducedMotion.matches;
  const running = () => enabled() && inView && !document.hidden;
  const speed = (depth) => 350 + depth * 420;
  const rainGradient = (hue) => hue === 0 ? '103,211,239' : '205,229,246';

  const resize = () => {
    width = hero.clientWidth;
    height = hero.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.round(Math.min(170, Math.max(65, width / 8)));
    drops = Array.from({ length: count }, () => ({
      x: Math.random() * (width + 125),
      y: Math.random() * height,
      depth: Math.random(),
      hue: Math.random() > .68 ? 1 : 0,
    }));
  };

  const draw = (now) => {
    frame = 0;
    if (!running()) return;
    const elapsed = now - last;
    if (!last || elapsed >= 1000 / 32) {
      const delta = last ? Math.min(elapsed, 45) / 1000 : 0;
      last = now;
      ctx.clearRect(0, 0, width, height);
      for (const drop of drops) {
        drop.y += speed(drop.depth) * delta;
        drop.x -= (34 + drop.depth * 41) * delta;
        if (drop.y > height + 35 || drop.x < -10) {
          drop.x = Math.random() * (width + 125);
          drop.y = -Math.random() * 180;
        }
        const streak = 8 + drop.depth * 26;
        const focalLight = .45 + .55 * Math.max(0, Math.min(1, drop.x / width));
        ctx.strokeStyle = 'rgba(' + rainGradient(drop.hue) + ',' + ((.1 + drop.depth * .28) * focalLight).toFixed(3) + ')';
        ctx.lineWidth = .6 + drop.depth * .65;
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x + streak * .12, drop.y - streak);
        ctx.stroke();
      }
    }
    frame = requestAnimationFrame(draw);
  };

  const syncRain = () => {
    const on = enabled();
    rainToggle.setAttribute('aria-pressed', String(on));
    $('span', rainToggle).textContent = on ? 'on' : 'off';
    if (running()) {
      if (!frame) {
        last = 0;
        frame = requestAnimationFrame(draw);
      }
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      ctx.clearRect(0, 0, width, height);
    }
  };

  rainToggle.hidden = false;
  rainToggle.addEventListener('click', () => {
    preferred = !enabled();
    try { localStorage.setItem('amupouya-rain', preferred ? 'on' : 'off'); } catch { /* Optional storage. */ }
    syncRain();
  });
  addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', syncRain);
  reducedMotion.addEventListener('change', syncRain);
  if ('IntersectionObserver' in window) {
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncRain();
    });
    visibility.observe(hero);
  }
  resize();
  syncRain();
})();
