/* ==========================================================================
   Xeit · 交互脚本
   零依赖原生 JS。所有模块都做了降级处理：即使某段报错，页面依然可用。
   ========================================================================== */
(() => {
  'use strict';

  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── 1. 打字机 ──────────────────────────────────────────── */
  (() => {
    const el = $('#typed');
    if (!el) return;
    const lines = [
      '代码与幻想的交界处',
      '在这里堆一些奇怪又可爱的东西',
      '白天写 bug，晚上修 bug',
      '欢迎来到我的小宇宙 ✦',
    ];
    if (reduceMotion) { el.textContent = lines[0]; return; }

    let li = 0, ci = 0, deleting = false;
    const TYPE = 78, DEL = 38, HOLD = 1750;

    (function tick() {
      const cur = lines[li];
      el.textContent = cur.slice(0, ci);
      let wait = deleting ? DEL : TYPE;

      if (!deleting && ci === cur.length) {
        deleting = true; wait = HOLD;
      } else if (deleting && ci === 0) {
        deleting = false; li = (li + 1) % lines.length; wait = 420;
      } else {
        ci += deleting ? -1 : 1;
      }
      setTimeout(tick, wait);
    })();
  })();

  /* ── 2. 滚动进场 ────────────────────────────────────────── */
  (() => {
    const items = $$('.reveal');
    if (!items.length) return;

    // 卡片类元素按顺序错开，形成瀑布感
    $$('.skill-grid, .work-grid, .friend-grid').forEach(grid => {
      $$('.reveal', grid).forEach((el, i) => el.style.setProperty('--d', `${i * 90}ms`));
    });

    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(el => el.classList.add('visible'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
      });
    }, { threshold: .12, rootMargin: '0px 0px -8% 0px' });
    items.forEach(el => io.observe(el));
  })();

  /* ── 3. 数字滚动 ────────────────────────────────────────── */
  (() => {
    const nums = $$('.stats b[data-count]');
    if (!nums.length) return;

    const run = (el) => {
      const target = Number(el.dataset.count) || 0;
      const suffix = el.dataset.suffix || '';
      if (reduceMotion) { el.textContent = target + suffix; return; }
      const dur = 1500, t0 = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);            // easeOutCubic
        el.textContent = Math.round(target * eased) + suffix;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    if (!('IntersectionObserver' in window)) { nums.forEach(run); return; }
    const io = new IntersectionObserver((es) => {
      es.forEach(e => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } });
    }, { threshold: .5 });
    nums.forEach(el => io.observe(el));
  })();

  /* ── 4. 技能条：进入视口后再涨 ─────────────────────────── */
  (() => {
    const cards = $$('.skill-card');
    if (!cards.length) return;
    if (!('IntersectionObserver' in window)) { cards.forEach(c => c.classList.add('on')); return; }
    const io = new IntersectionObserver((es) => {
      es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } });
    }, { threshold: .35 });
    cards.forEach(c => io.observe(c));
  })();

  /* ── 5. 粒子星海背景 ───────────────────────────────────── */
  (() => {
    const cv = $('#particles');
    if (!cv || reduceMotion) return;
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, dots = [], raf = 0;

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.width  = innerWidth  * dpr;
      H = cv.height = innerHeight * dpr;
      cv.style.width = innerWidth + 'px';
      cv.style.height = innerHeight + 'px';

      // 按屏幕面积决定粒子数，小屏少放，避免卡顿
      const n = Math.min(90, Math.round(innerWidth * innerHeight / 22000));
      dots = Array.from({ length: n }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - .5) * .22 * dpr,
        vy: (Math.random() - .5) * .22 * dpr,
        r: (Math.random() * 1.4 + .5) * dpr,
        a: Math.random() * .45 + .18,
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const LINK = 130 * (Math.min(devicePixelRatio || 1, 2));

      for (const d of dots) {
        d.x += d.vx; d.y += d.vy;
        if (d.x < 0 || d.x > W) d.vx *= -1;
        if (d.y < 0 || d.y > H) d.vy *= -1;

        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(140,200,255,${d.a})`;
        ctx.fill();
      }
      // 近距离连线（科技感的关键）
      for (let i = 0; i < dots.length; i++) {
        for (let j = i + 1; j < dots.length; j++) {
          const dx = dots[i].x - dots[j].x, dy = dots[i].y - dots[j].y;
          const dist = Math.hypot(dx, dy);
          if (dist < LINK) {
            ctx.beginPath();
            ctx.moveTo(dots[i].x, dots[i].y);
            ctx.lineTo(dots[j].x, dots[j].y);
            ctx.strokeStyle = `rgba(34,211,238,${(1 - dist / LINK) * .11})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(draw);
    };

    resize();
    draw();
    addEventListener('resize', () => { cancelAnimationFrame(raf); resize(); draw(); });
    // 页面切到后台时暂停，省电（笔记本友好）
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else { cancelAnimationFrame(raf); draw(); }
    });
  })();

  /* ── 6. 鼠标跟随光斑 ───────────────────────────────────── */
  (() => {
    if (reduceMotion || matchMedia('(hover: none)').matches) return;
    const g = $('.cursor-glow');
    if (!g) return;
    let tx = 0, ty = 0, cx = 0, cy = 0, started = false;

    addEventListener('mousemove', (e) => {
      tx = e.clientX; ty = e.clientY;
      if (!started) { started = true; cx = tx; cy = ty; document.body.classList.add('has-cursor'); }
    }, { passive: true });

    (function loop() {
      cx += (tx - cx) * .1;                 // 缓动跟随
      cy += (ty - cy) * .1;
      g.style.transform = `translate(${cx}px,${cy}px) translate(-50%,-50%)`;
      requestAnimationFrame(loop);
    })();
  })();

  /* ── 7. 导航：滚动态 + 当前区块高亮 ────────────────────── */
  (() => {
    const nav = $('#navbar');
    const links = $$('.nav-links a');
    // 只处理「本页锚点」链接。博客页的导航指向 index.html#xxx，
    // 那些锚点在本页不存在，不能参与高亮计算，否则会把 active 全部清掉。
    const anchors = links.filter(a => (a.getAttribute('href') || '').startsWith('#'));
    const secs = anchors.map(a => $(a.getAttribute('href'))).filter(Boolean);
    const toTop = $('#toTop');

    const onScroll = () => {
      const y = scrollY;
      nav?.classList.toggle('scrolled', y > 24);
      toTop?.classList.toggle('show', y > 600);

      if (!secs.length) return;              // 本页没有锚点区块 → 保留 HTML 里写死的高亮
      let cur = secs[0];
      for (const s of secs) if (s.offsetTop - 140 <= y) cur = s;
      anchors.forEach(a =>
        a.classList.toggle('active', a.getAttribute('href') === '#' + cur.id));
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    toTop?.addEventListener('click', () =>
      scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));
  })();

  /* ── 8. 移动端菜单 ─────────────────────────────────────── */
  (() => {
    const btn = $('#navToggle'), links = $('#navLinks');
    if (!btn || !links) return;
    const close = () => { btn.classList.remove('open'); links.classList.remove('open'); };
    btn.addEventListener('click', () => {
      btn.classList.toggle('open'); links.classList.toggle('open');
    });
    links.addEventListener('click', (e) => { if (e.target.tagName === 'A') close(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  })();

  /* ── 9. 卡片光斑跟随（跟随鼠标的径向高光）─────────────── */
  (() => {
    if (matchMedia('(hover: none)').matches) return;
    $$('.work-card').forEach(card => {
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      }, { passive: true });
    });
  })();

  /* ── 10. 年份自动更新 ──────────────────────────────────── */
  (() => {
    const y = $('#year');
    if (y) y.textContent = new Date().getFullYear();
  })();

})();
