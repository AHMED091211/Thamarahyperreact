/* حركة لوحة التحكم: ظهور متدرّج، عدّاد للأرقام، وضوء بيتبع الماوس.
   بيشتغل بملاحظة الـ DOM، فمش بيغيّر أي منطق في admin.html أو admin-pro.js. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const RISE = '.stat,.box,.pc,.ord,.db>*,.kpi,.brow,.urow';
  const NUM = '.stat b,.kpi b,.ord .tot,.ring b';
  const AR = '٠١٢٣٤٥٦٧٨٩', RE = /[\d٠-٩][\d٠-٩,٬.٫]*/;
  const toLat = s => s.replace(/[٠-٩]/g, d => AR.indexOf(d)).replace(/[٬,]/g, '').replace('٫', '.');
  const fmt = (v, ar, dec) => { const t = v.toLocaleString('en-US', { maximumFractionDigits: dec, minimumFractionDigits: dec }); return ar ? t.replace(/\d/g, d => AR[d]).replace(/,/g, '٬') : t; };

  function count(el) {
    const txt = el.textContent, m = txt.match(RE);
    if (!m || el.dataset.cu === txt || el.children.length || el.closest('.db.calm')) return;
    const raw = m[0], ar = /[٠-٩]/.test(raw), val = parseFloat(toLat(raw));
    el.dataset.cu = txt;
    if (!isFinite(val) || val === 0 || reduce) return;
    const dec = /[.٫]\d/.test(raw) ? raw.split(/[.٫]/)[1].length : 0, t0 = performance.now(), dur = 900;
    const [pre, post] = [txt.slice(0, m.index), txt.slice(m.index + raw.length)];
    (function step(now) {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + fmt(val * e, ar, dec) + post;
      if (p < 1) requestAnimationFrame(step); else { el.textContent = txt; el.dataset.cu = txt; }
    })(t0);
  }

  const seen = new WeakSet();
  function scan(root) {
    if (!root.querySelectorAll) return;
    const list = [...(root.matches && root.matches(RISE) ? [root] : []), ...root.querySelectorAll(RISE)];
    let i = 0;
    for (const el of list) {
      if (seen.has(el) || !el.offsetParent) continue;
      seen.add(el);
      if (!reduce) { el.style.setProperty('--i', Math.min(i++, 12)); el.classList.add('rise'); }
    }
    root.querySelectorAll('.chart i').forEach((b, k) => b.style.setProperty('--k', k));
    [...(root.matches && root.matches(NUM) ? [root] : []), ...root.querySelectorAll(NUM)].forEach(count);
  }

  let queued = false; const pending = new Set();
  const flush = () => { queued = false; pending.forEach(n => n.isConnected && scan(n)); pending.clear(); };
  new MutationObserver(ms => {
    for (const m of ms) m.addedNodes.forEach(n => { if (n.nodeType === 1) pending.add(n); });
    if (!queued && pending.size) { queued = true; requestAnimationFrame(flush); }
  }).observe(document.body, { childList: true, subtree: true });

  // لما تفتح تبويب مخفي (تبديل الصفحات)، نشغّل الظهور عليه
  new MutationObserver(ms => ms.forEach(m => { if (m.attributeName === 'hidden' && !m.target.hidden) { m.target.querySelectorAll(RISE).forEach(e => { seen.delete(e); e.classList.remove('rise'); }); void m.target.offsetWidth; pending.add(m.target); if (!queued) { queued = true; requestAnimationFrame(flush); } } }))
    .observe(document.body, { attributes: true, attributeFilter: ['hidden'], subtree: true });

  // ضوء الماوس
  if (!reduce && matchMedia('(hover:hover)').matches) {
    let raf = 0, last;
    addEventListener('pointermove', e => {
      const el = e.target.closest && e.target.closest('.box,.stat,.pc,.ord,.db>*');
      if (!el) return; last = [el, e.clientX, e.clientY];
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; const [t, x, y] = last, r = t.getBoundingClientRect(); t.style.setProperty('--mx', x - r.left + 'px'); t.style.setProperty('--my', y - r.top + 'px'); });
    }, { passive: true });
  }
  scan(document.body);
})();
