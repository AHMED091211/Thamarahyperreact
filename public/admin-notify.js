(() => {
const top_ = window === window.top, KEY = 'thamara_read';
let list = [], last = null, ui, ac;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
const save = a => { try { localStorage.setItem(KEY, JSON.stringify(a.slice(-200))); } catch (e) {} };
const mark = ids => { save([...new Set([...(read() || []), ...ids])]); draw(); };
addEventListener('pointerdown', () => { try { ac = ac || new AudioContext(); ac.resume(); } catch (e) {} });
const beep = () => { if (!ac) return; [880, 1175, 880, 1175].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .18;
  o.frequency.value = f; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .17); }); };
function build() {
  const st = document.createElement('style');
  st.textContent = '.ntf{position:fixed;right:16px;bottom:24px;z-index:2147483000;font-family:inherit}@media(max-width:900px){.ntf{bottom:96px}}.ntf button{font:inherit;cursor:pointer;border:0;border-radius:12px;padding:8px 12px}.ntf>button{width:56px;height:56px;border-radius:50%;background:#ffb41f;font-size:24px;box-shadow:0 10px 24px #0007}.ntf>button b{position:absolute;top:-4px;right:-4px;background:#e5383b;color:#fff;border-radius:99px;font-size:12px;padding:2px 7px}.ntf section{position:absolute;right:0;bottom:66px;width:min(330px,calc(100vw - 32px));max-height:65vh;overflow:auto;background:#141a2b;color:#fff;border-radius:18px;padding:12px;box-shadow:0 20px 50px #0009}.ntf article{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:10px 4px;border-bottom:1px solid #ffffff1f}.ntf article.r{opacity:.5}';
  st.textContent += '.ntf{top:calc(14px + env(safe-area-inset-top,0px));left:14px;right:auto;bottom:auto}@media(max-width:900px){.ntf{bottom:auto}}.ntf>button,.ntf section{background:var(--glass,color-mix(in srgb,var(--card,#14213d) 65%,transparent));color:var(--ink,#fff);border:1px solid color-mix(in srgb,var(--ink,#fff) 18%,transparent);backdrop-filter:blur(16px) saturate(1.6);-webkit-backdrop-filter:blur(16px) saturate(1.6);box-shadow:inset 0 1px 0 #ffffff33,0 10px 30px #0004}.ntf>button{width:48px;height:48px;border-radius:16px;display:grid;place-items:center}.ntf section{right:auto;left:0;top:58px;bottom:auto;border-radius:18px}.ntf svg{width:23px;height:23px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}body.has-ntf header.top .bar{padding-left:70px}body.has-ntf .shell>:not(.side){padding-top:72px}';
  ui = document.createElement('div'); ui.className = 'ntf'; ui.dir = 'rtl';
  ui.innerHTML = '<section hidden><button data-all>تعليم الكل كمقروء</button><div></div></section><button aria-label="الإشعارات"><svg viewBox="0 0 24 24"><path d="M6 17v-6a6 6 0 0 1 12 0v6l1.5 2h-15zM10 21.5h4"/></svg><b hidden></b></button>';
  ui.onclick = e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.all !== undefined) return mark(list.map(o => o.id));
    if (t.dataset.id) return mark([+t.dataset.id]);
    const s = ui.querySelector('section'); s.hidden = !s.hidden;
    if (window.Notification && Notification.permission === 'default') Notification.requestPermission();
  };
  document.head.append(st); document.body.append(ui); document.body.classList.add('has-ntf');
}
function draw() {
  if (!ui) return;
  const r = new Set(read()), n = list.filter(o => !r.has(o.id)).length, b = ui.querySelector('b');
  b.textContent = n; b.hidden = !n;
  const box = ui.querySelector('section div'); box.textContent = list.length ? '' : 'لسه مفيش طلبات';
  list.forEach(o => {
    const a = document.createElement('article'), i = document.createElement('span');
    i.textContent = `#${o.id} · ${o.name} · ${Number(o.total)} ج.م · ${new Date(o.created_at).toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' })}`;
    a.append(i);
    if (r.has(o.id)) a.className = 'r'; else { const m = document.createElement('button'); m.dataset.id = o.id; m.textContent = '✓ مقروء'; a.append(m); }
    box.append(a);
  });
}
async function poll() {
  try {
    const res = await fetch('/api/admin/new');
    if (res.ok) {
      const rows = await res.json(), max = rows[0] ? rows[0].id : 0, fresh = last === null ? [] : rows.filter(o => o.id > last);
      if (!read()) save(rows.filter(o => o.status !== 'new').map(o => o.id));
      const changed = JSON.stringify(rows) !== JSON.stringify(list);
      list = rows; last = Math.max(max, last || 0);
      if (top_) { if (!ui) { build(); draw(); } else if (changed) draw(); }
      if (fresh.length) {
        if (window.loadOrders) window.loadOrders();
        if (top_) { beep(); try { if (Notification.permission === 'granted') new Notification('طلب جديد', { body: `#${fresh[0].id} · ${fresh[0].name}` }); } catch (e) {} }
      }
    } else if (ui) { ui.remove(); ui = null; document.body.classList.remove('has-ntf'); }
  } catch (e) {}
  setTimeout(poll, document.hidden ? 20000 : 5000);
}
poll();
})();
