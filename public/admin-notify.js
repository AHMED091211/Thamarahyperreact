(() => {
const top_ = window === window.top, KEY = 'thamara_read';
let list = [], last = null, ui, ac;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
const save = a => { try { localStorage.setItem(KEY, JSON.stringify(a.slice(-200))); } catch (e) {} };
const mark = ids => { save([...new Set([...(read() || []), ...ids])]); draw(); };
addEventListener('pointerdown', () => { try { ac = ac || new AudioContext(); ac.resume(); } catch (e) {} });
const beep = () => { if (!ac) return; [880, 1175, 880, 1175].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .18;
  o.frequency.value = f; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .17); }); };
const en = (() => { try { return localStorage.getItem('thamara_lang') === 'en'; } catch (e) { return false; } })();
const T = en ? ['Notifications', 'Connected', 'Mark all as read', 'View all', 'No orders yet', 'New order', 'EGP'] : ['الإشعارات', 'متصل', 'تعليم الكل كمقروء', 'عرض الكل', 'لسه مفيش طلبات', 'طلب جديد', 'ج.م'];
const hidden = () => { try { return JSON.parse(localStorage.getItem('thamara_hidden')) || []; } catch (e) { return []; } };
const hide = a => { try { localStorage.setItem('thamara_hidden', JSON.stringify(a.slice(-200))); } catch (e) {} };
const bell = '<svg viewBox="0 0 24 24"><path d="M6 17v-6a6 6 0 0 1 12 0v6l1.5 2h-15zM10 21.5h4"/></svg>';
const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text == null ? '' : text });
const ago = d => { const m = Math.round((new Date(d) - Date.now()) / 60000), f = new Intl.RelativeTimeFormat(en ? 'en' : 'ar-EG', { numeric: 'auto' }); return m > -60 ? f.format(m, 'minute') : m > -1440 ? f.format(Math.round(m / 60), 'hour') : f.format(Math.round(m / 1440), 'day'); };
function build() {
  const st = el('style');
  st.textContent = `.ntf{position:fixed;left:14px;top:calc(78px + env(safe-area-inset-top,0px));z-index:2147483000;font-family:inherit;color:var(--ink,#fff)}
.ntf button,.ntf a{font:inherit;cursor:pointer;border:0;background:none;color:inherit;text-decoration:none}
.ntf .nb,.ntf section{background:color-mix(in srgb,var(--bg,#1b1d24) 82%,transparent);border:1px solid color-mix(in srgb,var(--ink,#fff) 18%,transparent);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:0 12px 32px #0006}
.ntf .nb{width:46px;height:46px;border-radius:15px;display:grid;place-items:center;position:relative}
.ntf .nb b{position:absolute;top:-6px;right:-6px;background:#ffc233;color:#181200;border-radius:99px;font-size:11px;padding:1px 7px}
.ntf svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8}
.ntf section{position:absolute;left:0;top:56px;width:min(370px,calc(100vw - 28px));border-radius:18px;overflow:hidden}
.ntf section[hidden]{display:none}.ntf header,.ntf .all{display:block;padding:12px 16px;text-align:center}.ntf header{text-align:start;border-bottom:1px solid #8884}
.ntf header small{display:block;opacity:.7}.ntf header small::before{content:'● ';color:#22d3a5}
.ntf .list{max-height:52vh;overflow:auto;overscroll-behavior:contain}
.ntf article{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;margin:6px 8px;border-inline-start:4px solid #ffc233;background:#8881;border-radius:6px}
.ntf article.r{border-color:#8885;opacity:.65}.ntf article div{flex:1;cursor:pointer}.ntf article small{display:block;opacity:.7}`;
  ui = el('div', 'ntf'); ui.dir = en ? 'ltr' : 'rtl'; ui.translate = false;
  ui.innerHTML = `<button class="nb" aria-label="${T[0]}">${bell}<b hidden></b></button><section hidden><header><strong>${T[0]}</strong><small>${T[1]}</small></header><button class="all" data-all>${T[2]}</button><div class="list"></div><a class="all" href="/admin">${T[3]}</a></section>`;
  ui.onclick = e => {
    if (e.target.closest('[data-x]')) { hide([...hidden(), +e.target.closest('[data-x]').dataset.x]); return draw(); }
    if (e.target.closest('[data-all]')) return mark(list.map(o => o.id));
    const row = e.target.closest('[data-id]'); if (row) return mark([+row.dataset.id]);
    if (!e.target.closest('.nb')) return;
    const s = ui.querySelector('section'); s.hidden = !s.hidden;
    if (window.Notification && Notification.permission === 'default') Notification.requestPermission();
  };
  document.head.append(st); document.body.append(ui); document.body.classList.add('has-ntf');
}
function draw() {
  if (!ui) return;
  const r = new Set(read()), h = new Set(hidden()), shown = list.filter(o => !h.has(o.id)), n = shown.filter(o => !r.has(o.id)).length, b = ui.querySelector('.nb b');
  b.textContent = n > 9 ? '9+' : n; b.hidden = !n;
  const box = ui.querySelector('.list'); box.textContent = shown.length ? '' : T[4];
  shown.forEach(o => {
    const a = el('article', r.has(o.id) ? 'r' : ''), d = el('div'), x = el('button', '', '×');
    d.dataset.id = o.id; x.dataset.x = o.id;
    d.append(el('strong', '', `${T[5]} #${o.id}`), el('small', '', ago(o.created_at)), el('small', '', `${o.name} · ${Number(o.total)} ${T[6]}`),
      el('small', '', (o.items || []).map(i => `${i.qty}× ${i.name}`).join('، ')));
    a.append(d, x); box.append(a);
  });
}
async function poll() {
  try {
    const res = await fetch('/api/admin/new');
    if (res.ok) {
      const rows = await res.json(), max = rows[0] ? rows[0].id : 0;
      if (last !== null && max < last) { save([]); hide([]); last = max; }
      const fresh = last === null ? [] : rows.filter(o => o.id > last);
      if (!read()) save(rows.filter(o => o.status !== 'new').map(o => o.id));
      const changed = JSON.stringify(rows) !== JSON.stringify(list);
      list = rows; last = Math.max(max, last || 0);
      if (top_) { if (!ui) { build(); draw(); } else draw(); }
      if (fresh.length) {
        if (window.loadOrders) window.loadOrders();
        if (top_) { beep(); try { if (Notification.permission === 'granted') new Notification(T[5], { body: `#${fresh[0].id} · ${fresh[0].name}` }); } catch (e) {} }
      }
    } else if (ui) { ui.remove(); ui = null; document.body.classList.remove('has-ntf'); }
  } catch (e) {}
  setTimeout(poll, document.hidden ? 20000 : 5000);
}
poll();
})();
