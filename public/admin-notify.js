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
  ui = document.createElement('div'); ui.className = 'ntf'; ui.dir = 'rtl';
  ui.innerHTML = '<section hidden><button data-all>تعليم الكل كمقروء</button><div></div></section><button aria-label="الإشعارات">🔔<b hidden></b></button>';
  ui.onclick = e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.all !== undefined) return mark(list.map(o => o.id));
    if (t.dataset.id) return mark([+t.dataset.id]);
    const s = ui.querySelector('section'); s.hidden = !s.hidden;
    if (window.Notification && Notification.permission === 'default') Notification.requestPermission();
  };
  document.head.append(st); document.body.append(ui);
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
    } else if (ui) { ui.remove(); ui = null; }
  } catch (e) {}
  setTimeout(poll, 5000);
}
poll();
})();
