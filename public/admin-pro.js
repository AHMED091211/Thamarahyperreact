/* لوحة التحكم الجديدة: بتستبدل الصفحة الرئيسية للأدمن وبتستخدم نفس الـ API */
(() => {
  const view = document.getElementById('v-dash');
  view.innerHTML = '<div class="db" id="db"></div>';
  const n = v => Number(v).toLocaleString('ar-EG');
  const NEXT = { new: ['confirmed', 'تأكيد'], confirmed: ['delivered', 'تم التسليم'] };
  const LANES = { new: 'طلبات جديدة', confirmed: 'بتتجهز', delivered: 'اتسلمت' };
  const goalGet = () => { try { return +localStorage.getItem('thamara_goal') || 50000; } catch (e) { return 50000; } };

  async function move(id, status) {
    const o = orders.find(x => x.id == id);
    if (!o || o.status === status) return;
    try { await api('PATCH', '/api/admin/orders/' + id, { status }); }
    catch (e) { alert('الحالة ما اتغيرتش. جرّب تاني.'); }
    loadDash();
  }

  loadDash = async function () {
    const [s, , prods] = await Promise.all([api('GET', '/api/admin/stats'), loadOrders(), api('GET', '/api/admin/products')]);
    const by = Object.fromEntries(s.days.map(d => [d.d, d])), base = new Date(s.today_key + 'T12:00:00Z');
    const days = [6, 5, 4, 3, 2, 1, 0].map(i => {
      const d = new Date(base - i * 864e5), k = d.toISOString().slice(0, 10);
      return { l: d.toLocaleDateString('ar-EG', { weekday: 'short', timeZone: 'UTC' }), ...(by[k] || { c: 0, s: 0 }) };
    });
    const mx = Math.max(1, ...days.map(d => d.s));
    const pts = days.map((d, i) => `${10 + i * 96.6},${200 - d.s / mx * 180}`).join(' ');
    const diff = s.today.s - days[5].s;
    const goal = goalGet(), pct = Math.min(100, Math.round(s.month.s / goal * 100));
    const kpi = (l, v, sub = '') => `<div class="kpi"><small>${l}</small><b>${v}</b>${sub}</div>`;
    const card = o => `<div class="oc" draggable="true" data-id="${o.id}"><div><b>${esc(o.name)}</b><small>#${n(o.id)}، ${money(o.total)}</small></div>${NEXT[o.status] ? `<button data-go="${NEXT[o.status][0]}">${NEXT[o.status][1]}</button>` : ''}</div>`;
    const out = prods.filter(p => p.in_stock === false);

    document.getElementById('db').innerHTML = `
      <div class="kpis">
        ${kpi('مبيعات النهارده', money(s.today.s), `<small class="${diff < 0 ? 'down' : 'up'}">${diff < 0 ? 'أقل' : 'أكتر'} من امبارح بـ ${money(Math.abs(diff))}</small>`)}
        ${kpi('طلبات النهارده', n(s.today.c))}
        ${kpi('مستنية ردك', n(s.newOrders))}
        ${kpi('آخر 30 يوم', money(s.month.s), `<small>${n(s.month.c)} طلب</small>`)}
      </div>
      <div class="sales"><h2>مبيعات آخر 7 أيام</h2>
        <svg viewBox="0 0 600 210" preserveAspectRatio="none" role="img" aria-label="مبيعات آخر 7 أيام">
          <defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e2b455" stop-opacity=".45"/><stop offset="1" stop-color="#e2b455" stop-opacity="0"/></linearGradient></defs>
          <polygon fill="url(#ag)" points="10,205 ${pts} 589.6,205"/>
          <polyline fill="none" stroke="#e2b455" stroke-width="3" vector-effect="non-scaling-stroke" points="${pts}"/>
        </svg>
        <div class="days">${days.map(d => `<span title="${money(d.s)}">${d.l}</span>`).join('')}</div></div>
      <div class="goal"><h2>هدف الشهر</h2><div class="ring" style="--p:${pct}"><b>${n(pct)}%</b></div>
        <small>${money(s.month.s)} من ${money(goal)}</small><br><button class="btn g s" id="gset">غيّر الهدف</button></div>
      <div class="board"><h2>متابعة الطلبات (اسحب الطلب لحالته الجديدة)</h2><div class="lanes">
        ${Object.entries(LANES).map(([k, t]) => { const l = orders.filter(o => o.status === k); return `<div class="lane" data-col="${k}"><h3>${t}<small>${n(l.length)}</small></h3>${l.slice(0, 5).map(card).join('') || '<small>مفيش طلبات هنا</small>'}</div>`; }).join('')}
      </div></div>
      <div class="wal"><h2>فلوس الدفع الأونلاين</h2>
        <div class="line"><span>رصيد لسه ما اتسحبش</span><b>${money(s.wallet.held)}</b></div>
        <div class="line"><span>اتسحب</span><b>${money(s.wallet.taken)}</b></div>
        <div class="line"><span>إثباتات دفع مستنية مراجعتك</span><b>${n(s.wallet.pending)}</b></div>
        ${me.role === 'owner' && s.wallet.held > 0 ? '<button class="btn" id="wd">علّم الرصيد كله إنه اتسحب</button>' : ''}</div>
      <div class="stock"><h2>منتجات نفدت (${n(out.length)} من ${n(prods.length)})</h2>
        ${out.slice(0, 5).map(p => `<div class="line"><span>${esc(p.name)}</span><small>${esc(p.cat || '')}</small></div>`).join('') || '<small>كل المنتجات متوفرة</small>'}
        <br><button class="btn g s" id="gop">افتح المنتجات</button></div>`;

    const db = document.getElementById('db');
    db.querySelectorAll('.oc').forEach(c => {
      c.ondragstart = e => e.dataTransfer.setData('text', c.dataset.id);
      const b = c.querySelector('button'); if (b) b.onclick = () => move(c.dataset.id, b.dataset.go);
    });
    db.querySelectorAll('.lane').forEach(l => {
      l.ondragover = e => { e.preventDefault(); l.classList.add('hot'); };
      l.ondragleave = () => l.classList.remove('hot');
      l.ondrop = e => { e.preventDefault(); move(e.dataTransfer.getData('text'), l.dataset.col); };
    });
    document.getElementById('gop').onclick = () => go('products');
    document.getElementById('gset').onclick = e => {
      const i = document.createElement('input'); i.type = 'number'; i.min = 1; i.value = goal; i.setAttribute('aria-label', 'هدف الشهر');
      i.onchange = () => { try { localStorage.setItem('thamara_goal', i.value); } catch (x) {} loadDash(); };
      e.target.replaceWith(i); i.focus();
    };
    const wd = document.getElementById('wd');
    if (wd) wd.onclick = async () => {
      if (wd.dataset.sure) { await api('POST', '/api/admin/withdraw', {}); loadDash(); }
      else { wd.dataset.sure = 1; wd.textContent = 'اضغط تاني للتأكيد'; }
    };
  };
})();

;(() => {
/* صوت الكليك متولّد بـ WebAudio (من غير ملفات). */
let ctx;
let muted = false;
try { muted = localStorage.getItem('thamara_mute') === '1'; } catch (e) {}
function toggleMute() {
  muted = !muted;
  try { localStorage.setItem('thamara_mute', muted ? '1' : '0'); } catch (e) {}
  return muted;
}
function beep(from, to, dur) {
  ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.12, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dur);
}
function installSound() {
  const on = e => {
    const b = e.target.closest('button, a, select, .btn');
    if (!b || b.disabled || muted) return;
    try { b.closest('.plus, .step') ? beep(520, 1040, 0.13) : beep(900, 500, 0.05); } catch (err) {}
  };
  document.addEventListener('click', on, true);
  return () => document.removeEventListener('click', on, true);
}
installSound();
})();
