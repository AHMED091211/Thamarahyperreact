import { lazy, Suspense } from 'react';
import { useEffect, useState } from 'react';
import { Ico } from './Ico';
import { ImgBox, Tag } from './ProductCard';
import { useStore } from '../lib/store';
import { num, money } from '../lib/util';

export function ProductSheet() {
  const { openEl, productId, modalKey, products, favs, toggleFav, add, closeAll, openCart } = useStore();
  const [q, setQ] = useState(1);
  useEffect(() => setQ(1), [modalKey]);
  const p = products.find(x => x.id === productId);
  const out = p && p.in_stock === false;
  return (
    <div className={'sheet' + (openEl === 'product' ? ' on' : '')} id="modal" role="dialog" aria-modal="true" aria-label="تفاصيل المنتج" data-lenis-prevent>
      {p ? (
        <>
          <div className="grab" />
          <button className="xbtn" aria-label="إغلاق" onClick={closeAll}><Ico n="x" /></button>
          <div className="pm-body">
            <ImgBox p={p} />
            <div className="pm-info">
              <small style={{ color: 'var(--accent)', fontWeight: 700 }}>{p.cat}</small>
              <h3>{p.name}</h3>
              <div><Tag p={p} big /></div>
              <p>{p.desc || 'منتج بجودة مضمونة من ثمرة التوحيد.'}</p>
              {out ? <p style={{ color: 'var(--coral)' }}>المنتج ده نفدت كميته حاليا.</p> : (
                <>
                  <div className="qty">
                    <button aria-label="زيادة" onClick={() => setQ(v => Math.min(99, v + 1))}><Ico n="plus" /></button>
                    <output id="mq">{num(q)}</output>
                    <button aria-label="نقص" onClick={() => setQ(v => Math.max(1, v - 1))}><Ico n="minus" /></button>
                  </div>
                  <button className="btn gold" id="mAdd" onClick={e => { add(p.id, q, e.currentTarget); closeAll(); setTimeout(openCart, 250); }}><Ico n="cart" />أضف للسلة</button>
                </>
              )}
              <button className="btn ghost" onClick={() => toggleFav(p.id)}><Ico n="heart" />{favs.includes(p.id) ? 'شيله من المفضلة' : 'ضيفه للمفضلة'}</button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

export function IosSheet() {
  const { openEl, closeAll } = useStore();
  return (
    <div className={'sheet' + (openEl === 'ios' ? ' on' : '')} id="iosSheet" role="dialog" aria-modal="true" aria-label="تثبيت التطبيق" data-lenis-prevent>
      <div className="grab" />
      <button className="xbtn" aria-label="إغلاق" onClick={closeAll}><Ico n="x" /></button>
      <div className="ios">
        <span className="lg" style={{ width: 84, height: 84 }} />
        <h3>ثبّت تطبيق ثمرة التوحيد على موبايلك</h3>
        <ol>
          <li><b>آيفون (Safari):</b> دوس على زرار المشاركة <Ico n="share" /> واختار «إضافة إلى الشاشة الرئيسية».</li>
          <li><b>أندرويد (Chrome):</b> دوس على القايمة ⋮ واختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</li>
        </ol>
        <button className="btn gold" onClick={closeAll}>تمام</button>
      </div>
    </div>
  );
}

const ST = { new: 'استلمنا الطلب', confirmed: 'اتأكد طلبك', preparing: 'بنجهّز طلبك', onway: 'المندوب في الطريق', delivered: 'اتسلّم' , cancelled: 'اتلغى' };
export async function trackOne(id, phone) {
  try { const r = await fetch(`/api/track?id=${id}&phone=${encodeURIComponent(phone)}`); return r.ok ? await r.json() : null; } catch (e) { return null; }
}

const LiveMap = lazy(() => import('./LiveMap'));

function OrderCard({ o, d, anim }) {
  if (!d) return (
    <div className="ocard"><div className="oh"><b>طلب #{num(o.id)}</b><span className="pill2">مش قادرين نحدّث الحالة</span></div>
      <small style={{ color: 'var(--muted)' }}>اتأكد من النت وجرّب تاني.</small></div>
  );
  const flow = ['new', 'confirmed', 'preparing', 'onway', 'delivered'];
  const lvl = Math.max(0, flow.indexOf(d.status)), can = d.status === 'cancelled';
  const pay = d.payment_method === 'cod' ? 'كاش عند الاستلام' : d.payment_status === 'paid' ? 'الدفع اتأكد' : d.payment_status === 'rejected' ? 'الدفع مرفوض: كلمنا' : 'بنراجع إثبات الدفع';
  const ic = ['receipt', 'check', 'store', 'pin', 'award'];
  const eta = new Date(new Date(d.created_at).getTime() + 45 * 60000).toLocaleTimeString(document.documentElement.lang === 'en' ? 'en-US' : 'ar-EG', { hour: 'numeric', minute: '2-digit' });
  return (
    <div className="ocard">
      <div className="oh"><b>طلب #{num(d.id)}</b><span className={'pill2 ' + (can ? 'r' : d.status === 'delivered' ? 'g' : '')}>{ST[d.status] || d.status}</span></div>
      {can ? null : (
        <div className="trk5">
          {d.status === 'delivered' ? null : <p className="eta"><span>الوصول المتوقع حوالي</span> <b translate="no">{eta}</b></p>}
          <div className="bar5"><i style={{ width: anim ? lvl * 25 + '%' : 0 }} /></div>
          {d.status === 'delivered' ? null : <Suspense fallback={null}><LiveMap d={d} phone={o.phone} /></Suspense>}
          <ol>{flow.map((k, i) => <li key={k} className={i < lvl || d.status === 'delivered' ? 'ok' : i === lvl ? 'ok now' : ''}><span><Ico n={ic[i]} /></span>{ST[k]}</li>)}</ol>
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink2)', fontSize: '.88rem' }}><span>{pay}</span><b className="disp" style={{ fontSize: '1.15rem' }}>{money(d.total)}</b></div>
      <small style={{ color: 'var(--muted)' }}>{(d.items || []).map(i => i.name + ' ×' + num(i.qty)).join('، ')}</small>
    </div>
  );
}

export function OrdersSheet() {
  const { openEl, closeAll, orders, setOrders } = useStore();
  const open = openEl === 'orders';
  const [ds, setDs] = useState(null);
  const [anim, setAnim] = useState(false);
  const [tid, setTid] = useState(''), [tph, setTph] = useState(''), [tmsg, setTmsg] = useState('');

  useEffect(() => {
    if (!open) return;
    let dead = false;
    const paint = async () => {
      if (!orders.length) { setDs([]); return; }
      const r = await Promise.all(orders.map(o => trackOne(o.id, o.phone)));
      if (dead) return; setDs(r); setAnim(false); setTimeout(() => !dead && setAnim(true), 80);
    };
    paint(); const t = setInterval(paint, 6000);
    return () => { dead = true; clearInterval(t); };
  }, [open, orders]);

  const track = async () => {
    const id = Number(tid), ph = tph.trim();
    if (!id || ph.replace(/\D/g, '').length < 8) { setTmsg('اكتب رقم الطلب وموبايلك.'); return; }
    const d = await trackOne(id, ph);
    if (!d) { setTmsg('مش لاقيين طلب بالبيانات دي.'); return; }
    setTmsg('');
    if (!orders.some(x => x.id === id)) setOrders(o => [{ id, phone: ph, total: d.total, at: Date.now() }, ...o].slice(0, 20));
  };

  return (
    <div className={'sheet' + (open ? ' on' : '')} id="ordersSheet" role="dialog" aria-modal="true" aria-label="طلباتي" data-lenis-prevent>
      <div className="grab" />
      <button className="xbtn" aria-label="إغلاق" onClick={closeAll}><Ico n="x" /></button>
      <div className="os"><h3>طلباتي</h3>
        <div id="olist">
          {!orders.length ? <div className="empty"><Ico n="receipt" /><p>لسه مفيش طلبات. أول ما تطلب هتلاقي حالته هنا لحظة بلحظة.</p></div>
            : ds ? orders.map((o, i) => <OrderCard key={o.id} o={o} d={ds[i]} anim={anim} />) : null}
        </div>
        <div className="ocard"><b>دوّر على طلب بالرقم</b>
          <div className="trk">
            <input id="tid" inputMode="numeric" placeholder="رقم الطلب" value={tid} onChange={e => setTid(e.target.value)} />
            <input id="tph" inputMode="tel" placeholder="رقم الموبايل اللي طلبت بيه" value={tph} onChange={e => setTph(e.target.value)} />
            <button className="btn gold" onClick={track}>تتبّع</button>
          </div>
          <div className="cmsg bad" id="tmsg">{tmsg}</div>
        </div>
      </div>
    </div>
  );
}
