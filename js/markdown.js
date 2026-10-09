/* ==========================================================================
   MiniMarkdown —— 极简 Markdown 渲染器（零依赖）
   支持：标题 / 粗体 / 斜体 / 删除线 / 高亮 / 行内代码 / 代码块 /
        链接 / 图片 / 有序无序列表 / 引用 / 分割线 / 表格
   设计原则：先转义 HTML 再解析，避免文章里的尖括号变成标签。
   ========================================================================== */
(() => {
  'use strict';

  const esc = (s) => String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  /** 行内元素 */
  function inline(s) {
    return s
      // 行内代码最先处理，避免内部内容被后续规则误伤
      .replace(/`([^`]+)`/g, (_, c) => `<code>${c}</code>`)
      .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g,
        (_, a, u) => `<img src="${u}" alt="${a}" loading="lazy">`)
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,
        (_, t, u) => `<a href="${u}"${/^https?:/i.test(u) ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`)
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/~~([^~]+)~~/g, '<del>$1</del>')
      .replace(/==([^=]+)==/g, '<mark>$1</mark>');
  }

  /** 主渲染：逐行扫描，按块级语法分段 */
  function render(src) {
    const lines = String(src).replace(/\r\n?/g, '\n').split('\n');
    const out = [];
    let i = 0;

    const listStack = [];   // 记录嵌套列表状态

    const closeLists = (toDepth = 0) => {
      while (listStack.length > toDepth) out.push(`</${listStack.pop()}>`);
    };

    while (i < lines.length) {
      const raw = lines[i];

      // ① 围栏代码块 ```lang
      const fence = raw.match(/^\s*```(\w*)\s*$/);
      if (fence) {
        const lang = fence[1];
        const buf = [];
        i++;
        while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) buf.push(lines[i++]);
        i++; // 跳过结束围栏
        closeLists();
        out.push(`<pre class="md-code"><code${lang ? ` class="lang-${lang}"` : ''}>${esc(buf.join('\n'))}</code></pre>`);
        continue;
      }

      // ② 空行 → 收束列表
      if (!raw.trim()) { closeLists(); i++; continue; }

      // ③ 分割线
      if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(raw)) {
        closeLists(); out.push('<hr>'); i++; continue;
      }

      // ④ 标题
      const h = raw.match(/^(#{1,6})\s+(.*)$/);
      if (h) {
        closeLists();
        const lv = h[1].length;
        out.push(`<h${lv}>${inline(esc(h[2].trim()))}</h${lv}>`);
        i++; continue;
      }

      // ⑤ 引用（支持连续多行合并）
      if (/^\s*>\s?/.test(raw)) {
        closeLists();
        const buf = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
          buf.push(lines[i].replace(/^\s*>\s?/, ''));
          i++;
        }
        out.push(`<blockquote>${render(buf.join('\n'))}</blockquote>`);
        continue;
      }

      // ⑥ 表格（| a | b |  +  |---|---|）
      if (/^\s*\|.*\|\s*$/.test(raw) && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1] || '')) {
        closeLists();
        const cells = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
        const head = cells(raw);
        i += 2;
        const rows = [];
        while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) rows.push(cells(lines[i++]));
        out.push('<div class="md-table-wrap"><table class="md-table"><thead><tr>'
          + head.map(c => `<th>${inline(esc(c))}</th>`).join('')
          + '</tr></thead><tbody>'
          + rows.map(r => '<tr>' + r.map(c => `<td>${inline(esc(c))}</td>`).join('') + '</tr>').join('')
          + '</tbody></table></div>');
        continue;
      }

      // ⑦ 列表（无序 / 有序，支持一层缩进嵌套）
      const li = raw.match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
      if (li) {
        const depth = Math.min(li[1].length >= 2 ? 1 : 0, 1);
        const ordered = /\d+\./.test(li[2]);
        const tag = ordered ? 'ol' : 'ul';

        if (listStack.length === 0) { listStack.push(tag); out.push(`<${tag}>`); }
        else if (depth > listStack.length - 1) { listStack.push(tag); out.push(`<${tag}>`); }
        else if (listStack[listStack.length - 1] !== tag) {
          out.push(`</${listStack.pop()}>`); listStack.push(tag); out.push(`<${tag}>`);
        }
        out.push(`<li>${inline(esc(li[3]))}</li>`);
        i++; continue;
      }
      closeLists();

      // ⑧ 段落（连续非空行合并）
      const buf = [raw];
      i++;
      while (i < lines.length && lines[i].trim()
             && !/^(#{1,6}\s|\s*>|\s*```|\s*([-*+]|\d+\.)\s)/.test(lines[i])
             && !/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(lines[i])
             && !/^\s*\|.*\|\s*$/.test(lines[i])) {
        buf.push(lines[i++]);
      }
      out.push(`<p>${inline(esc(buf.join('\n')))}</p>`);
    }
    closeLists();
    return out.join('\n');
  }

  /** 从正文提取纯文本摘要：只取普通段落，跳过标题/代码/表格/列表/引用 */
  function excerpt(src, n = 88) {
    const lines = String(src).replace(/\r\n?/g, '\n').split('\n');
    const plain = [];
    let inFence = false;

    for (const raw of lines) {
      const l = raw.trim();
      if (/^```/.test(l)) { inFence = !inFence; continue; }
      if (inFence || !l) continue;
      if (/^#{1,6}\s/.test(l)) continue;                         // 标题
      if (/^\|/.test(l)) continue;                               // 表格
      if (/^([-*+]\s|\d+\.\s)/.test(l)) continue;                // 列表
      if (/^>/.test(l)) continue;                                // 引用
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(l)) continue;            // 分割线
      plain.push(l);
      if (plain.join('').length > n * 1.8) break;                // 够了就停
    }

    const t = plain.join('')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')                      // 图片
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')                   // 链接留文字
      .replace(/[*`~=]/g, '')                                    // 行内标记
      .replace(/\s+/g, ' ')
      .trim();

    return t.length > n ? t.slice(0, n) + '…' : t;
  }

  window.MiniMarkdown = { render, excerpt };
})();
