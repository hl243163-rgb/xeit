/* ==========================================================================
   theme.js —— 深色 / 浅色主题切换
   优先级：localStorage 记忆 > 系统偏好 > 默认深色
   在 <head> 里同步执行一段（见各页面内联脚本），避免刷新时闪白。
   ========================================================================== */
(() => {
  'use strict';

  const KEY = 'xeit-theme';
  const root = document.documentElement;
  const mq = matchMedia('(prefers-color-scheme: light)');

  const apply = (theme, persist) => {
    root.dataset.theme = theme;
    if (persist) { try { localStorage.setItem(KEY, theme); } catch {} }
    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      btn.setAttribute('aria-label', theme === 'dark' ? '切换到浅色模式' : '切换到深色模式');
      btn.classList.toggle('is-light', theme === 'light');
    });
    // 主题色 meta 同步（移动端浏览器地址栏跟随）
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#070b14' : '#f6f8fc');
  };

  const current = () => root.dataset.theme || 'dark';

  /** 页面加载时初始化（内联脚本已设过 data-theme，这里只同步按钮状态） */
  const init = () => {
    if (!root.dataset.theme) {
      let saved = null;
      try { saved = localStorage.getItem(KEY); } catch {}
      apply(saved || (mq.matches ? 'light' : 'dark'), false);
    } else {
      apply(root.dataset.theme, false);
    }

    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      btn.addEventListener('click', () => {
        apply(current() === 'dark' ? 'light' : 'dark', true);
      });
    });

    // 用户没手动选过时，跟随系统变化
    mq.addEventListener?.('change', (e) => {
      let saved = null;
      try { saved = localStorage.getItem(KEY); } catch {}
      if (!saved) apply(e.matches ? 'light' : 'dark', false);
    });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
