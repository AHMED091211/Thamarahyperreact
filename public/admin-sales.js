(() => {
const dash = document.getElementById('v-dash'); if (!dash) return;
let en = false; try { en = localStorage.getItem('thamara_lang') === 'en'; } catch (e) {}
const T = en ? ["Today's sales", 'Orders', 'Items sold', 'Sales (EGP)', 'No sales yet today', 'Reset all orders', 'Add demo products', 'This permanently deletes ALL orders. Type RESET', 'Added', 'Failed (owner account only)'] : ['مبيعات النهارده', 'الطلبات', 'القطع المباعة', 'المبيعات (ج.م)', 'لسه مفيش مبيعات النهارده', 'تصفير كل الطلبات', 'إضافة منتجات تجريبية', 'هيتمسح كل الطلبات نهائي. اكتب RESET', 'اتضاف', 'فشل (للمالك بس)'];
const box = document.createElement('div'); box.className = 'box'; box.translate = false;
box.innerHTML = `<h2>${T[0]}</h2><p></p><ol></ol><button type="button" data-a="demo-products">${T[6]}</button> <button type="button" data-a="reset-orders">${T[5]}</button>`;
box.querySelectorAll('button').forEach(b => b.style.cssText = 'padding:10px 14px;border-radius:12px;border:1px solid var(--line2);background:none;color:inherit;cursor:pointer');
dash.prepend(box);
const load = async () => {
  if (!document.hidden) try {
    const r = await fetch('/api/admin/today');
    if (r.ok) {
      const d = await r.json();
      box.querySelector('p').textContent = `${T[1]}: ${d.orders} · ${T[2]}: ${d.items} · ${T[3]}: ${d.total}`;
      const ol = box.querySelector('ol'); ol.textContent = d.products.length ? '' : T[4];
      d.products.forEach(p => ol.append(Object.assign(document.createElement('li'), { textContent: `${p.name} × ${p.qty}` })));
    }
  } catch (e) {}
};
box.onclick = async e => {
  const a = e.target.dataset.a; if (!a) return;
  const confirm_ = a === 'reset-orders' ? prompt(T[7]) : null;
  if (a === 'reset-orders' && confirm_ !== 'RESET') return;
  const r = await fetch('/api/admin/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ confirm: confirm_ }) });
  if (!r.ok) return alert(T[9]);
  if (a === 'demo-products') alert(`${T[8]}: ${(await r.json()).added}`);
  location.reload();
};
load(); setInterval(load, 10000);
})();
