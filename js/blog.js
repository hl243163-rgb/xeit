/* ==========================================================================
   blog.js —— 博客列表 / 文章详情
   数据来源：posts/index.json + posts/<slug>.md
   注意：file:// 协议下浏览器会阻止 fetch 读取本地文件，此时给出友好提示。
   ========================================================================== */
(() => {
  'use strict';

  const listEl = document.getElementById('postList');
  const postEl = document.getElementById('postBody');
  if (!listEl && !postEl) return;

  const IS_FILE = location.protocol === 'file:';
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const fmt = (d) => {
    const t = new Date(d);
    return isNaN(t) ? d : `${t.getFullYear()} 年 ${t.getMonth() + 1} 月 ${t.getDate()} 日`;
  };
  const readingTime = (md) => Math.max(1, Math.round(md.replace(/\s/g, '').length / 400));

  function fileProtocolNotice(el) {
    el.innerHTML = `<div class="notice">
      <h3>⚠️ 本地直接打开时读不到文章</h3>
      <p>浏览器出于安全策略，禁止 <code>file://</code> 页面读取其他本地文件（CORS 限制）。</p>
      <p><b>解决办法</b>：在本目录下起一个本地服务器：</p>
      <pre class="md-code"><code>python -m http.server 8080</code></pre>
      <p>然后访问 <code>http://127.0.0.1:8080/blog.html</code>。</p>
      <p class="muted">部署到 GitHub Pages 后不存在这个问题，线上一切正常。</p>
    </div>`;
  }

  /* ── 加载文章索引 ────────────────────────────────────── */
  async function loadIndex() {
    const r = await fetch('posts/index.json', { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    const posts = j.posts || [];
    // 置顶优先，其余按日期倒序
    return posts.sort((a, b) =>
      (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || String(b.date).localeCompare(String(a.date)));
  }

  /* ── 列表页 ──────────────────────────────────────────── */
  if (listEl) {
    (async () => {
      if (IS_FILE) return fileProtocolNotice(listEl);
      try {
        const posts = await loadIndex();
        if (!posts.length) { listEl.innerHTML = '<p class="empty">还没有文章。</p>'; return; }

        listEl.innerHTML = posts.map(p => `
          <a class="post-item reveal" href="post.html?p=${encodeURIComponent(p.slug)}"
             data-tags="${esc((p.tags || []).join('|'))}">
            <div class="post-meta">
              <time>${esc(fmt(p.date))}</time>
              ${p.pinned ? '<span class="chip">置顶</span>' : ''}
            </div>
            <h2 class="post-title">${esc(p.title)}</h2>
            <p class="post-excerpt" data-slug="${esc(p.slug)}"></p>
            <div class="post-tags">${(p.tags || []).map(t => `<span>#${esc(t)}</span>`).join('')}</div>
          </a>`).join('');

        /* 标签筛选 */
        const filterEl = document.getElementById('tagFilter');
        const counts = new Map();
        posts.forEach(p => (p.tags || []).forEach(t => counts.set(t, (counts.get(t) || 0) + 1)));
        if (filterEl && counts.size) {
          const tags = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
          filterEl.hidden = false;
          filterEl.innerHTML = `<button class="tag-btn active" data-tag="*">全部 <em>${posts.length}</em></button>` +
            tags.map(([t, n]) => `<button class="tag-btn" data-tag="${esc(t)}">${esc(t)} <em>${n}</em></button>`).join('');
          filterEl.addEventListener('click', (e) => {
            const btn = e.target.closest('.tag-btn');
            if (!btn) return;
            const tag = btn.dataset.tag;
            filterEl.querySelectorAll('.tag-btn').forEach(b => b.classList.toggle('active', b === btn));
            listEl.querySelectorAll('.post-item').forEach(el => {
              const ok = tag === '*' || (el.dataset.tags || '').split('|').includes(tag);
              el.classList.toggle('hidden', !ok);
            });
            const visible = listEl.querySelectorAll('.post-item:not(.hidden)').length;
            const empty = listEl.querySelector('.filter-empty');
            if (!visible && !empty) {
              const p = document.createElement('p');
              p.className = 'empty filter-empty';
              p.textContent = '这个标签下暂时没有文章。';
              listEl.appendChild(p);
            } else if (visible && empty) empty.remove();
          });
        }

        // 异步补摘要（按需拉取正文，失败就留空，不影响列表）
        posts.forEach(async (p) => {
          const slot = listEl.querySelector(`.post-excerpt[data-slug="${CSS.escape(p.slug)}"]`);
          if (!slot) return;
          try {
            const r = await fetch(`posts/${p.slug}.md`, { cache: 'force-cache' });
            if (r.ok) slot.textContent = window.MiniMarkdown.excerpt(await r.text());
          } catch { /* 摘要拿不到就算了 */ }
        });

        // 触发进场动画
        requestAnimationFrame(() =>
          listEl.querySelectorAll('.reveal').forEach((el, i) => {
            el.style.setProperty('--d', `${i * 70}ms`);
            el.classList.add('visible');
          }));
      } catch (e) {
        listEl.innerHTML = `<div class="notice"><h3>文章列表加载失败</h3>
          <p>${esc(e.message)}</p><p class="muted">请确认 posts/index.json 存在且格式正确。</p></div>`;
      }
    })();
  }

  /* ── 详情页 ──────────────────────────────────────────── */
  if (postEl) {
    (async () => {
      if (IS_FILE) return fileProtocolNotice(postEl);
      const slug = new URLSearchParams(location.search).get('p');
      if (!slug) { postEl.innerHTML = '<p class="empty">没有指定文章。</p>'; return; }

      try {
        const [posts, r] = await Promise.all([
          loadIndex(),
          fetch(`posts/${encodeURIComponent(slug)}.md`, { cache: 'no-store' }),
        ]);
        if (!r.ok) throw new Error('文章不存在（HTTP ' + r.status + '）');
        const md = await r.text();
        const meta = posts.find(p => p.slug === slug) || {};

        document.title = `${meta.title || slug} · Xeit`;
        const desc = window.MiniMarkdown.excerpt(md).slice(0, 120);
        const setMeta = (sel, attr, val) => {
          const el = document.querySelector(sel);
          if (el) el.setAttribute(attr, val);
        };
        setMeta('meta[name="description"]', 'content', `${meta.title || slug} · ${desc}`);
        setMeta('meta[property="og:title"]', 'content', `${meta.title || slug} · Xeit`);
        setMeta('meta[property="og:description"]', 'content', desc);
        postEl.innerHTML = `
          <header class="post-head">
            <h1>${esc(meta.title || slug)}</h1>
            <div class="post-info">
              <time>${esc(fmt(meta.date || ''))}</time>
              <span>·</span>
              <span>约 ${readingTime(md)} 分钟</span>
              ${(meta.tags || []).length ? `<span>·</span><span>${meta.tags.map(t => '#' + esc(t)).join(' ')}</span>` : ''}
            </div>
          </header>
          <div class="md-body">${window.MiniMarkdown.render(md)}</div>
          <footer class="post-foot">
            <a class="btn btn-ghost" href="blog.html"><span>← 返回列表</span></a>
          </footer>`;
      } catch (e) {
        postEl.innerHTML = `<div class="notice"><h3>文章加载失败</h3><p>${esc(e.message)}</p>
          <p class="muted">请检查 posts/${esc(slug)}.md 是否存在。</p>
          <p><a href="blog.html">← 返回文章列表</a></p></div>`;
      }
    })();
  }
})();
