import { getLoc } from './LocationBar';
import { useEffect, useRef, useState } from 'react';
import { Ico } from './Ico';
import { useStore } from '../lib/store';
import { ls, zonesOf } from '../lib/util';
import { num, money, msgrUrl, payMethods, resizeImage } from '../lib/util';

const ERR = { zone: 'منطقة التوصيل اتغيرت. حدّث الصفحة واختارها تاني.', proof: 'صورة الإثبات مش واضحة أو كبيرة. جرّب صورة تانية.', many: 'طلبات كتير في وقت قصير. جرّب بعد شوية.', method: 'طريقة الدفع دي مش متاحة حاليا. اختار طريقة تانية.' };

function Receipt({ r, onTrack, onClose }) {
  return (
    <div className="done">
      <div className="receipt"><h3>وصلنا طلبك</h3>
        <div className="r"><span>رقم الطلب</span><b>#{num(r.id)}</b></div>
        <div className="r"><span>عدد القطع</span><b>{num(r.items)}</b></div>
        {r.discount ? <div className="r"><span>وفّرت</span><b style={{ color: 'var(--mint)' }}>{money(r.discount)}</b></div> : null}
        <div className="r"><span>الإجمالي</span><b>{money(r.total)}</b></div>
        <div className="r"><span>الدفع</span><span>{r.online ? 'تحويل أونلاين (بنراجع الإثبات)' : 'كاش عند الاستلام'}</span></div>
        <div className="barcode" />
      </div>
      <p style={{ color: 'var(--ink2)' }}>{r.online ? 'استلمنا إثبات الدفع وهنراجعه ونأكد معاك على الموبايل.' : 'هنكلمك نأكد معاك الطلب.'}</p>
      <div className="acts">
        <button className="btn gold" onClick={onTrack}><Ico n="receipt" />تابع طلبك</button>
        {r.mg ? <a className="btn msgr" href={r.mg} target="_blank" rel="noopener">كلمنا على ماسنجر</a> : null}
        <button className="btn ghost" onClick={onClose}>كمّل تسوّق</button>
      </div>
    </div>
  );
}

export function CartDrawer() {
  const s = useStore();
  const { openEl, closeAll, products, cart, setCart, setQty, totals, info, cust, setCust, coupon, setCoupon, toast, burst, setOrders, openOrders } = s;
  const open = openEl === 'cart';
  const { ids, sub, disc, sh } = totals;
  const zones = zonesOf(info), zone = zones.find(z => z.name === cust.zone);
  const [saved, setSaved] = useState(() => ls.get('thamara_addresses', []));
  const keep = list => { setSaved(list); ls.set('thamara_addresses', list); };
  const fee = zones.length ? (zone ? zone.fee : 0) : Number(info.shipping_fee) || 0, free = Number(info.free_over) || 0;

  const [cpn, setCpn] = useState('');
  const [cmsg, setCmsg] = useState({ cls: 'cmsg', text: '' });
  const [payMethod, setPayMethod] = useState('cod');
  const [proof, setProof] = useState(null);
  const [err, setErr] = useState('');
  const [sending, setSending] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const couponSub = useRef(-1);

  const applyCoupon = async (silent, code) => {
    code = String(code ?? (coupon ? coupon.code : cpn)).trim();
    if (!code) return;
    try {
      const r = await fetch('/api/coupon', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, subtotal: sub }) }), j = await r.json();
      if (!r.ok) throw j;
      couponSub.current = sub;
      setCoupon({ code: j.code, discount: j.discount }); setCpn(j.code);
      setCmsg({ cls: 'cmsg ok', text: 'اتفعّل الكود ' + j.code + ' ووفّرت ' + money(j.discount) });
      if (!silent) { toast('اتفعّل كود الخصم'); burst(innerWidth / 2, innerHeight * .6, 40); }
    } catch (er) {
      couponSub.current = -1; setCoupon(null);
      setCmsg({ cls: 'cmsg bad', text: er && er.error === 'min' ? 'الكود ده بيشتغل لو طلبك ' + money(er.min) + ' أو أكتر.' : er && er.error === 'used' ? 'الكود ده خلّص عدد استخداماته.' : 'الكود غلط أو منتهي.' });
    }
  };

  useEffect(() => { if (coupon && couponSub.current !== sub) { couponSub.current = sub; applyCoupon(true); } }, [sub, coupon]);

  const methods = payMethods(info);
  useEffect(() => { if (!methods.some(x => x.k === payMethod && x.ok)) setPayMethod(methods.find(x => x.ok).k); });
  const online = payMethod !== 'cod';
  const total = money(sub - disc + sh);
  const mg = msgrUrl(info.messenger);
  const v = payMethod === 'vodafone', acc = v ? info.vodafone_number : info.instapay_handle, who = v ? info.vodafone_name : info.instapay_name;
  const copy = text => (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast('اتنسخ'), () => toast('انسخه بإيدك'));

  const pickProof = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { setProof(await resizeImage(f)); setErr(''); } catch (er) { setProof(null); setErr('الصورة دي مش شغالة. جرّب صورة تانية.'); }
  };

  useEffect(() => { if (open) return; const t = setTimeout(() => setReceipt(null), 450); return () => clearTimeout(t); }, [open]);

  const send = () => {
    const name = (cust.name || '').trim(), phone = (cust.phone || '').trim(), addr = (cust.addr || '').trim(), note = (cust.note || '').trim();
    if (!ids.length) return setErr('السلة فاضية. أضف منتج الأول.');
    const l = cust.geo === null ? null : cust.geo || getLoc();
    if (!l) { dispatchEvent(new Event('pick-loc')); return setErr('حدد مكان التوصيل على الخريطة عشان المندوب يوصلك.'); }
    if (!name || !phone || !addr) return setErr('اكتب الاسم ورقم الموبايل والعنوان عشان نوصلك الطلب.');
    if (phone.replace(/\D/g, '').length < 10) return setErr('رقم الموبايل ناقص. اتأكد منه.');
    if (zones.length && !zone) return setErr('اختار منطقة التوصيل.');
    if (online && !proof) return setErr('ارفع سكرين شوت التحويل الأول عشان نأكد الدفع.');
    setErr(''); setSending(true);
    const nItems = ids.reduce((a, i) => a + cart[i], 0);
    fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, phone, address: addr, zone: zone ? zone.name : undefined, note, payment: payMethod, coupon: coupon ? coupon.code : undefined, proof: online ? proof : undefined, items: ids.map(i => ({ id: Number(i), qty: cart[i] })) }) })
      .then(r => r.json().then(j => { if (!r.ok) throw j.error || 0; return j; }))
      .then(o => {
        keep([{ addr, zone: zone ? zone.name : '', geo: l }, ...saved.filter(a => a.addr !== addr)].slice(0, 5));
        fetch('/api/track/dest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: o.id, phone, lat: l.lat, lng: l.lng }) }).catch(() => {});
        setOrders(list => [{ id: o.id, phone, total: o.total, at: Date.now() }, ...list.filter(x => x.id !== o.id)].slice(0, 20));
        setReceipt({ id: o.id, items: nItems, discount: o.discount, total: o.total, online, mg });
        setCart({}); setCoupon(null); couponSub.current = -1; setCpn(''); setCmsg({ cls: 'cmsg', text: '' }); setProof(null);
        burst(innerWidth / 2, innerHeight * .35, 160);
      })
      .catch(er => setErr(ERR[er] || 'حصلت مشكلة وإحنا بنسجل الطلب. جرّب تاني بعد شوية.'))
      .finally(() => setSending(false));
  };

  const field = k => ({ value: cust[k] || '', onChange: e => setCust(c => ({ ...c, [k]: e.target.value })) });

  return (
    <aside className={'drawer' + (open ? ' on' : '')} id="drawer" aria-label="سلة المشتريات" data-lenis-prevent>
      <div className="dh"><b>سلتك</b><button id="closeCart" aria-label="إغلاق" onClick={closeAll}><Ico n="x" /></button></div>
      <div className="lines" id="lines">
        {receipt ? <Receipt r={receipt} onTrack={openOrders} onClose={closeAll} />
          : ids.length ? ids.map(i => {
            const p = products.find(x => x.id == i), n = cart[i];
            return (
              <div className="line" key={i}>
                <div className="t">{p.img ? <img src={p.img} alt="" /> : <Ico n="basket" />}</div>
                <div className="m">{p.name}<br /><b>{money(p.price * n)}</b></div>
                <div className="qty">
                  <button aria-label="زيادة" onClick={() => setQty(i, 1)}><Ico n="plus" /></button>
                  <output>{num(n)}</output>
                  <button aria-label="نقص" onClick={() => setQty(i, -1)}><Ico n="minus" /></button>
                </div>
              </div>
            );
          }) : <div className="empty"><Ico n="cart" /><p>السلة فاضية. اختار منتجات وهتظهر هنا.</p></div>}
      </div>
      <div className="foot" id="foot" hidden={!ids.length || !!receipt}>
        <div className="ship" id="ship" hidden={!(ids.length && fee > 0 && free > 0)}>
          {sub - disc >= free ? 'التوصيل ببلاش على طلبك' : <>فاضل {money(free - sub + disc)} ويبقى التوصيل ببلاش<div className="bar2"><i style={{ width: Math.min(100, (sub - disc) / free * 100) + '%' }} /></div></>}
        </div>
        <div className="sumrow"><span>المنتجات</span><span id="sub">{money(sub)}</span></div>
        <div className="sumrow disc" id="discrow" hidden={!disc}><span id="disclab">{coupon ? 'خصم ' + coupon.code : 'الخصم'}</span><span id="discv">- {money(disc)}</span></div>
        <div className="sumrow" id="shrow" hidden={!(ids.length && fee > 0)}><span>الشحن</span><span id="shv">{sh ? money(sh) : 'مجاني'}</span></div>
        <div className="total"><span>الإجمالي</span><span id="sum">{total}</span></div>
        <div className="coupon">
          <input id="cpn" placeholder="عندك كود خصم؟" autoComplete="off" autoCapitalize="characters" dir="ltr" value={cpn} onChange={e => setCpn(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { setCoupon(null); couponSub.current = -1; applyCoupon(false, cpn); } }} />
          <button type="button" id="cpnGo" onClick={() => { setCoupon(null); couponSub.current = -1; applyCoupon(false, cpn); }}>تفعيل</button>
        </div>
        <div className={cmsg.cls} id="cmsg">{cmsg.text}</div>
        <input id="name" placeholder="الاسم" autoComplete="name" {...field('name')} />
        <input id="phone" placeholder="رقم الموبايل" inputMode="tel" autoComplete="tel" {...field('phone')} />
        {zones.length ? (
          <select aria-label="منطقة التوصيل" style={{ width: '100%', minHeight: 46, padding: '0 12px', marginBottom: 10, borderRadius: 12, font: 'inherit', fontSize: 16, color: 'inherit', background: 'var(--card, transparent)', border: '1px solid rgba(128,128,128,.35)' }} {...field('zone')}>
            <option value="">اختار منطقة التوصيل</option>
            {zones.map(z => <option key={z.name} value={z.name}>{z.name} — {z.fee ? money(z.fee) : 'توصيل مجاني'}{z.time ? ' — ' + z.time : ''}</option>)}
          </select>
        ) : null}
        {saved.map(a => (
          <div key={a.addr} style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
            <button type="button" aria-pressed={cust.addr === a.addr} onClick={() => setCust(c => ({ ...c, addr: a.addr, zone: a.zone, geo: a.geo || null }))} style={{ flex: 1, textAlign: 'start', padding: '8px 12px', borderRadius: 12, font: 'inherit', color: 'inherit', background: 'transparent', border: cust.addr === a.addr ? '2px solid var(--saffron)' : '1px solid rgba(128,128,128,.35)' }}>{a.addr}</button>
            <button type="button" aria-label="امسح العنوان" onClick={() => keep(saved.filter(x => x !== a))} style={{ width: 40, borderRadius: 12, color: 'inherit', background: 'transparent', border: '1px solid rgba(128,128,128,.35)' }}>×</button>
          </div>
        ))}
        <button type="button" className="locrow" onClick={() => dispatchEvent(new Event('pick-loc'))}>📍 حدد مكانك على الخريطة</button>
        <textarea id="addr" rows={2} placeholder="العنوان بالتفصيل" autoComplete="street-address" {...field('addr')} />
        <input id="note" placeholder="ملاحظات (اختياري)" {...field('note')} />
        <div className="pay"><h4>طريقة الدفع</h4>
          <div className="pm" id="pm">
            {methods.map(x => (
              <label key={x.k} className={x.ok ? '' : 'off'}>
                <input type="radio" name="pay" value={x.k} checked={x.k === payMethod} disabled={!x.ok} onChange={() => { setPayMethod(x.k); setErr(''); }} />
                <span className="ic"><Ico n={x.ic} /></span>
                <span>{x.t}{x.bdg && x.ok ? <span className="bdg2">{x.bdg}</span> : null}<small>{x.s}</small></span>
                <span className="rd" />
              </label>
            ))}
          </div>
        </div>
        <div className="payinfo" id="payinfo" hidden={!online}>
          {online ? (
            <>
              <div>المبلغ المطلوب: <span className="amt">{total}</span></div>
              <div className="steps"><div><b>1.</b> حوّل المبلغ على {v ? 'فودافون كاش' : 'إنستا باي'} للحساب ده:</div></div>
              <div className="acc"><b>{acc}</b><button type="button" onClick={() => copy(acc)}><Ico n="copy" />نسخ</button></div>
              {who ? <div className="steps">باسم: <span style={{ color: 'var(--ink)', fontWeight: 700 }}>{who}</span></div> : null}
              <div className="steps"><div><b>2.</b> صوّر شاشة التحويل (المبلغ ورقم العملية واضحين).</div><div><b>3.</b> ارفعها تحت واضغط تأكيد الطلب، وهنراجع الدفع ونأكد معاك.</div></div>
            </>
          ) : null}
        </div>
        <label className="proof" id="proofBox" htmlFor="proofIn" hidden={!online}>
          {proof ? null : <span id="proofTxt"><b>ارفع سكرين شوت التحويل</b><br />إثبات الدفع مطلوب عشان نأكد طلبك</span>}
          {proof ? <img id="proofImg" src={proof} alt="" /> : null}
        </label>
        <input type="file" id="proofIn" accept="image/*" hidden onChange={pickProof} />
        <div className="err" id="err" role="alert">{err}</div>
        <button className="send" id="send" disabled={sending} onClick={send}>{online ? 'أكّد الطلب وابعت إثبات الدفع' : 'أكّد الطلب'}</button>
        <div className="secure"><Ico n="lock" />بياناتك محمية ومش بنشاركها مع حد</div>
        <div className="help" id="help" hidden={!mg}>محتاج حاجة قبل ما تكمّل؟ <a id="helpM" href={mg || '#'} target="_blank" rel="noopener">ابعتلنا على ماسنجر</a></div>
      </div>
    </aside>
  );
}
