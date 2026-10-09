/* ==========================================================================
   stats.js —— 访问统计（可开关）
   默认【关闭】。想启用就把下面 enabled 改成 true，并选一个 provider。

   为什么默认关闭：
     统计脚本都是第三方请求，会增加加载时间、也会把访客信息发给第三方。
     没想清楚之前，不引入是更好的默认值。
   ========================================================================== */
(() => {
  'use strict';

  const CFG = {
    enabled: false,

    // 'busuanzi' —— 不蒜子：无需注册，加个 script 就能用（国内访问快）
    // 'umami'    —— Umami：需要自己部署或买服务，隐私友好，推荐长期使用
    // '51la'     —— 51LA：国内老牌统计，功能全，需注册
    provider: 'busuanzi',

    umami: {
      src: '',            // 例：'https://umami.example.com/script.js'
      websiteId: '',      // 例：'a1b2c3d4-....'
    },
  };

  const box = document.getElementById('visitStats');
  if (!box) return;

  if (!CFG.enabled) return;      // 未启用：保持 hidden，不做任何请求

  const sv = (id, key) => {
    const el = document.getElementById(id);
    if (!el) return;
    const tick = () => {
      const v = (window.busuanzi && window.busuanzi[key]) || null;
      if (v) { el.textContent = v; return true; }
      return false;
    };
    if (!tick()) {
      let n = 0;
      const t = setInterval(() => { if (tick() || ++n > 20) clearInterval(t); }, 400);
    }
  };

  if (CFG.provider === 'busuanzi') {
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://busuanzi.ibruce.info/busuanzi/2.3/busuanzi.pure.mini.js';
    s.onerror = () => { box.hidden = true; };     // 加载失败就藏起来，别留个"--"
    document.body.appendChild(s);
    box.hidden = false;
    sv('busuanzi_value_site_pv', 'site_pv');
    sv('busuanzi_value_site_uv', 'site_uv');
  }

  if (CFG.provider === 'umami' && CFG.umami.src && CFG.umami.websiteId) {
    const s = document.createElement('script');
    s.async = true;
    s.src = CFG.umami.src;
    s.dataset.websiteId = CFG.umami.websiteId;
    document.body.appendChild(s);
    // Umami 默认不显示数字，这里只挂载脚本；要看数字请去它的控制台
    box.hidden = true;
  }
})();
