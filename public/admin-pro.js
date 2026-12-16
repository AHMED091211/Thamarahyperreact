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

    const all = orders.length, cnt = k => orders.filter(o => o.status === k).length;
    const done = cnt('delivered'), acc = done + cnt('confirmed'), pc = v => all ? Math.round(v / all * 100) : 0;
    const date = d => d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });
    const row = (v, l, btn) => `<div class="al"><b>${n(v)}</b><span>${l}</span>${btn ? `<button data-nav="${btn}">راجع</button>` : ''}</div>`;
    const step = (l, v) => `<div class="fs" style="--w:${pc(v)}%"><small>${l}</small><b>${n(v)}</b><small>${n(pc(v))}%</small><i></i></div>`;
    const alerts = [[s.newOrders, 'طلبات جديدة مستنية ردك', 'orders'], [s.wallet.pending, 'إثباتات دفع مستنية مراجعتك', 'orders'], [out.length, 'منتجات خلصت من المخزن', 'products']].filter(a => a[0] > 0);
    const ST = [['delivered', 'اتسلمت', '#8fe3b0'], ['confirmed', 'بتتجهز', 'var(--gold)'], ['new', 'جديدة', '#f3c39d'], ['cancelled', 'ملغية', '#e59aa5']];
    const COL = ['var(--gold)', '#8fe3b0', '#f3c39d', '#d4c2f5', '#e59aa5'];
    const line = (l, v) => `<div class="line"><span>${l}</span><b>${v}</b></div>`;
    const ring = v => `<div class="mr" style="--p:${v}"><span>${n(v)}%</span></div>`;
    const P = days.map((d, i) => [10 + i * 96.6, 190 - d.s / mx * 170]);
    const curve = P.map(([x, y], i) => i ? `C${x - 48},${P[i - 1][1]} ${x - 48},${y} ${x},${y}` : `M${x},${y}`).join('');
    const pay = {}, qty = {};
    orders.forEach(o => {
      const m = String(o.payment_method || 'cod'), k = /voda/i.test(m) ? 'فودافون كاش' : /insta/i.test(m) ? 'إنستا باي' : 'كاش عند الاستلام';
      pay[k] = (pay[k] || 0) + 1;
      if (o.status !== 'cancelled') (Array.isArray(o.items) ? o.items : []).forEach(x => qty[x.name] = (qty[x.name] || 0) + Number(x.qty));
    });
    const top = Object.entries(qty).sort((x, y) => y[1] - x[1]).slice(0, 5), qtyAll = top.reduce((x, y) => x + y[1], 0);
    let at = 0; const seg = top.map((x, i) => `${COL[i]} ${at}% ${at += x[1] / qtyAll * 100}%`).join(',');
    document.getElementById('db').innerHTML = `
      <header class="ph"><div><h2>الصورة الكاملة.</h2><small>ملخص آخر 30 يوم، من ${date(new Date(base - 29 * 864e5))} لـ ${date(base)}</small></div><button class="btn g s" id="exp">تصدير التقرير</button></header>
      <div class="ribbon"><small>توزيع الطلبات الحالية (${n(all)})</small><div class="track">${ST.filter(x => cnt(x[0])).map(x => `<i style="flex:${cnt(x[0])};--c:${x[2]}">${n(pc(cnt(x[0])))}%</i>`).join('')}</div>
        <div class="leg">${ST.map(x => `<span style="--c:${x[2]}">${x[1]} <b>${n(cnt(x[0]))}</b></span>`).join('')}</div></div>
      <div class="led"><div><small>اتسلمت</small><b>${n(done)}</b></div><svg viewBox="0 0 110 40"><polyline class="ln" points="${days.map((d, i) => `${5 + i * 16.6},${36 - d.s / mx * 30}`).join(' ')}"/></svg></div>
      <div class="led"><div><small>مستنية ردك</small><b>${n(s.newOrders)}</b></div>${ring(pc(cnt('new')))}</div>
      <div class="led"><div><small>ملغية</small><b>${n(cnt('cancelled'))}</b></div>${ring(pc(cnt('cancelled')))}</div>
      <div class="sales"><h2>مبيعات آخر 7 أيام</h2><strong class="big">${money(days.reduce((x, d) => x + d.s, 0))}</strong>
        <svg viewBox="0 0 600 200" preserveAspectRatio="none"><path class="area" d="${curve}V195H10Z"/><path class="ln" d="${curve}"/></svg>
        <div class="days">${days.map(d => `<span title="${money(d.s)}">${d.l}</span>`).join('')}</div></div>
      <div class="info"><h2>حالة المتجر</h2>${line('مبيعات النهارده', money(s.today.s))}${line('مبيعات آخر 30 يوم', money(s.month.s))}${line('متوسط الطلب', money(s.month.c ? Math.round(s.month.s / s.month.c) : 0))}${line('طلبات النهارده', n(s.today.c))}
        <small class="${diff < 0 ? 'down' : 'up'}">النهارده ${diff < 0 ? 'أقل' : 'أكتر'} من امبارح بـ ${money(Math.abs(diff))}</small></div>
      <div class="third"><h2>آخر الطلبات</h2>${orders.slice(0, 5).map(o => line(esc(o.name), money(o.total))).join('') || '<small>لسه مفيش طلبات</small>'}</div>
      <div class="third"><h2>طرق الدفع</h2>${Object.entries(pay).map(([k, v]) => `${line(k, n(pc(v)) + '%')}<i class="meter" style="--w:${pc(v)}%"></i>`).join('') || '<small>لسه مفيش طلبات</small>'}</div>
      <div class="third"><h2>أكتر المنتجات طلبا</h2><div class="donut" style="background:conic-gradient(${seg || 'var(--line2) 0 100%'})"><b>${n(qtyAll)}</b></div>${top.map((x, i) => `<div class="line"><span><em style="--c:${COL[i]}"></em>${esc(x[0])}</span><b>${n(x[1])}</b></div>`).join('')}</div>
      <div class="alerts"><h2>محتاج انتباهك</h2>${alerts.map(a => row(...a)).join('') || '<small>كله تمام، مفيش حاجة مستنياك</small>'}</div>
      <div class="goal"><h2>هدف الشهر</h2><div class="ring" style="--p:${pct}"><b>${n(pct)}%</b></div>
        <small>${money(s.month.s)} من ${money(goal)}</small><br><button class="btn g s" id="gset">غيّر الهدف</button></div>
      <div class="board"><h2>متابعة الطلبات (اسحب الطلب لحالته الجديدة)</h2><div class="lanes">
        ${Object.entries(LANES).map(([k, t]) => { const l = orders.filter(o => o.status === k); return `<div class="lane" data-col="${k}"><h3>${t}<small>${n(l.length)}</small></h3>${l.slice(0, 5).map(card).join('') || '<small>مفيش طلبات هنا</small>'}</div>`; }).join('')}
      </div></div>
      <div class="wal"><h2>فلوس الدفع الأونلاين</h2>
        <div class="line"><span>رصيد لسه ما اتسحبش</span><b>${money(s.wallet.held)}</b></div>
        <div class="line"><span>اتسحب</span><b>${money(s.wallet.taken)}</b></div>
        <div class="line"><span>إثباتات دفع مستنية مراجعتك</span><b>${n(s.wallet.pending)}</b></div>
        ${me.role === 'owner' && s.wallet.held > 0 ? '<button class="btn" id="wd">علّم الرصيد كله إنه اتسحب</button>' : ''}</div>`;

    const db = document.getElementById('db');
    db.classList.toggle('calm', !!db.dataset.shown); db.dataset.shown = 1;
    db.querySelectorAll('.oc').forEach(c => {
      c.ondragstart = e => e.dataTransfer.setData('text', c.dataset.id);
      const b = c.querySelector('button'); if (b) b.onclick = () => move(c.dataset.id, b.dataset.go);
    });
    db.querySelectorAll('.lane').forEach(l => {
      l.ondragover = e => { e.preventDefault(); l.classList.add('hot'); };
      l.ondragleave = () => l.classList.remove('hot');
      l.ondrop = e => { e.preventDefault(); move(e.dataTransfer.getData('text'), l.dataset.col); };
    });
    db.querySelectorAll('[data-nav]').forEach(b => b.onclick = () => go(b.dataset.nav));
    document.getElementById('exp').onclick = () => {
      const csv = '\ufeffday,orders,sales\n' + s.days.map(d => [d.d, d.c, d.s].join(',')).join('\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'report.csv'; a.click(); URL.revokeObjectURL(a.href);
    };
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

;(() => { // بحث سريع Ctrl/⌘ + K
  const open = async () => { await go('products'); document.getElementById('ps').focus(); };
  const b = document.createElement('button'); b.className = 'kbtn'; b.innerHTML = '<span>دوّر في المنتجات…</span><kbd translate="no">Ctrl K</kbd>'; b.onclick = open;
  document.getElementById('sv').before(b);
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !document.getElementById('app').hidden) { e.preventDefault(); open(); } });
})();
