import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { Ico } from './Ico';
import { ProductCard } from './ProductCard';
import { Reveal } from '../fx/Reveal';
import { useEnter } from '../fx/enter';
import { scrollToEl } from '../fx/smooth';
import { useStore } from '../lib/store';
import { num, catIcon, toneOf, reduce } from '../lib/util';
import CountUp from '../reactbits/CountUp';

const DEFAULT_NAMES = ['بقالة وتموين', 'خضار وفاكهة', 'ألبان وبيض', 'لحوم ودواجن', 'مخبوزات وحلويات', 'مشروبات', 'منظفات'];

export function Ticker() {
  const { allCats, setCat } = useStore();
  const names = useMemo(() => (allCats.length ? allCats.map(c => c.name) : DEFAULT_NAMES), [allCats]);
  const base = useMemo(() => Array.from({ length: Math.max(1, Math.ceil(12 / names.length)) }, () => names).flat(), [names]);
  const pick = n => { setCat(n); scrollToEl('#shop'); };
  const half = k => base.map((n, j) => {
    const first = k === 'a' && j < names.length;
    return (
      <button type="button" className="tk-i" key={k + j} onClick={() => pick(n)} tabIndex={first ? 0 : -1} aria-hidden={first ? undefined : true}>
        <Ico n={catIcon(n) || 'home'} />{n}
      </button>
    );
  });
  const grab = e => {
    const tk = e.currentTarget, an = tk.getAnimations()[0];
    if (e.pointerType !== 'mouse' || e.button !== 0 || !an) return;
    const dur = an.effect.getTiming().duration, dist = tk.scrollWidth / 2;
    if (!dist) return;
    let x = e.clientX, moved = 0;
    const move = ev => { const dx = ev.clientX - x; x = ev.clientX; moved += Math.abs(dx); an.currentTime = (((an.currentTime + dx / dist * dur) % dur) + dur) % dur; };
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up);
      if (moved > 6) { const stop = c => { c.stopPropagation(); c.preventDefault(); }; tk.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => tk.removeEventListener('click', stop, true)); }
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  };
  return (
    <Reveal className="ticker" aria-label="تصفّح الأقسام" y={18}>
      <div className="tk" id="tk" onPointerDown={grab} style={{ cursor: 'grab', userSelect: 'none' }}>{half('a')}{half('b')}</div>
    </Reveal>
  );
}

function Dept({ c, i, n, tone, onPick }) {
  const [ref, inn] = useEnter();
  const k = catIcon(c.name) || 'home';
  return (
    <button ref={ref} className={`dept tone-${tone} enter${inn}`} style={{ '--i': i }} onClick={() => onPick(c.name)}>
      <span className="ic">{c.icon && !catIcon(c.name) ? c.icon : <Ico n={k} />}</span>
      <span><b>{c.name}</b><small>{n ? num(n) + ' منتج' : 'قريبا'}</small></span>
      <Ico n={k} />
    </button>
  );
}

export function Depts() {
  const { allCats: list, products, setCat } = useStore();
  const counts = useMemo(() => { const m = {}; products.forEach(p => { m[p.cat] = (m[p.cat] || 0) + 1; }); return m; }, [products]);
  if (!list.length) return null;
  const pick = name => { setCat(name); scrollToEl('#shop'); };
  return (
    <Reveal as="section" className="sec" id="depts" parts=":scope > .sh, :scope > .depts">
      <div className="sh"><h2><Ico n="store" />أقسام الهايبر</h2></div>
      <div className="depts" id="deptGrid">
        {list.map((c, i) => <Dept key={c.name} c={c} i={i} n={counts[c.name] || 0} tone={toneOf(list, c.name)} onPick={pick} />)}
      </div>
    </Reveal>
  );
}

function Countdown() {
  const calc = () => {
    const n = new Date(), end = new Date(n); end.setHours(23, 59, 59, 999);
    const s = Math.max(0, Math.floor((end - n) / 1000));
    return [Math.floor(s / 3600), Math.floor(s % 3600 / 60), s % 60].map(x => String(x).padStart(2, '0'));
  };
  const [v, setV] = useState(calc);
  const [live, setLive] = useState(false);
  useEffect(() => { const t = setInterval(() => { setV(calc()); setLive(true); }, 1000); return () => clearInterval(t); }, []);
  return (
    <div className="cd-lab"><span>بتخلص بعد</span>
      <div className="cd" id="cd">
        {v.map((t, i) => [
          i > 0 ? <span className="sep" key={'s' + i}>:</span> : null,
          <span key={'u' + i + t} className={'u' + (live ? ' tick' : '')}><b>{t}</b></span>
        ])}
      </div>
    </div>
  );
}

function CardList({ list }) {
  const s = useStore();
  const { cart, favs, me, add, setQty, toggleFav, openProduct, openCP } = s;
  const edit = id => openCP('edit-' + id);
  return list.map((p, i) => (
    <ProductCard key={p.id} p={p} i={i} qty={cart[p.id] || 0} fav={favs.includes(p.id)} admin={!!me}
      onOpen={openProduct} onAdd={add} onSetQty={setQty} onFav={toggleFav} onEdit={edit} />
  ));
}

function RailSection({ id, railId, icon, title, list, countdown }) {
  const rail = useRef(null);
  const go = d => { const r = rail.current; r && r.scrollBy({ left: -d * r.clientWidth * .8, behavior: 'smooth' }); };
  if (!list.length) return null;
  return (
    <Reveal as="section" className="sec" id={id} parts=":scope > .sh, :scope > .rail">
      <div className="sh"><h2><Ico n={icon} />{title}</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {countdown ? <Countdown /> : null}
          <div className="arrows">
            <button className="ib" onClick={() => go(1)} aria-label="السابق"><Ico n="chevr" /></button>
            <button className="ib" onClick={() => go(-1)} aria-label="التالي"><Ico n="chev" /></button>
          </div>
        </div>
      </div>
      <div className="rail" id={railId} ref={rail}><CardList list={list} /></div>
    </Reveal>
  );
}

export function Rails() {
  const { products } = useStore();
  const deals = useMemo(() => products.filter(p => p.old && p.in_stock !== false).sort((a, b) => (b.old - b.price) / b.old - (a.old - a.price) / a.old).slice(0, 12), [products]);
  const best = useMemo(() => products.filter(p => p.featured && !p.old).slice(0, 12), [products]);
  return (
    <>
      <RailSection id="deals" railId="dealRail" icon="bolt" title="عروض اليوم" list={deals} countdown />
      <RailSection id="best" railId="bestRail" icon="star" title="اخترناها ليك" list={best} />
    </>
  );
}

export function Shop() {
  const s = useStore();
  const { products, allCats, filtered, shown, setShown, mode, cat, sortBy, loaded, loadFailed, cart, favs, me } = s;
  const sentinel = useRef(null), bar = useRef(null), pill = useRef(null), placed = useRef(false);
  const list = useDeferredValue(filtered);

  const chips = useMemo(() => [
    { name: 'الكل', k: 'all', ic: 'grid' }, { name: 'المفضلة', k: 'fav', ic: 'heart' }, { name: 'عروض', k: 'deal', ic: 'percent' },
    ...allCats.map(c => ({ name: c.name, k: 'cat', ic: catIcon(c.name) || 'home' }))
  ], [allCats]);

  const active = chips.findIndex(c => (c.k === 'cat' ? mode === 'all' && cat === c.name : c.k === 'all' ? mode === 'all' && cat === 'الكل' : mode === c.k));

  useLayoutEffect(() => {
    const box = bar.current, el = box && box.children[active + 1], p = pill.current;
    if (!el || !p) return;
    const to = { x: el.offsetLeft, width: el.offsetWidth, height: el.offsetHeight, y: el.offsetTop, autoAlpha: 1 };
    if (!placed.current || reduce) { gsap.set(p, to); placed.current = true; } else gsap.to(p, { ...to, duration: 0.45, ease: 'power3.out', overwrite: true });
    const want = el.offsetLeft + el.offsetWidth / 2 - box.clientWidth / 2;
    box.scrollTo({ left: want, behavior: reduce ? 'auto' : 'smooth' });
  }, [active, chips]);

  useEffect(() => {
    const box = bar.current;
    if (!box || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      const el = box.children[active + 1], p = pill.current;
      if (el && p) gsap.set(p, { x: el.offsetLeft, width: el.offsetWidth, height: el.offsetHeight, y: el.offsetTop });
    });
    ro.observe(box);
    return () => ro.disconnect();
  }, [active]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || shown >= list.length) return;
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) setShown(n => n + 12); }, { rootMargin: '900px' });
    io.observe(el);
    return () => io.disconnect();
  }, [shown, list.length, setShown]);

  const drag = e => {
    const box = bar.current;
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    let x = e.clientX, moved = 0;
    const move = ev => { const dx = ev.clientX - x; x = ev.clientX; moved += Math.abs(dx); box.scrollLeft -= dx; };
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up);
      if (moved > 6) { const stop = c => { c.stopPropagation(); c.preventDefault(); }; box.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => box.removeEventListener('click', stop, true)); }
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  };

  const skeleton = !products.length && !loaded;
  const showEmpty = !skeleton && list.length === 0;
  const emptyTxt = !products.length && loadFailed ? 'مقدرناش نحمّل المنتجات. حدّث الصفحة وجرّب تاني.'
    : mode === 'fav' ? 'لسه مفيش منتجات في المفضلة. دوس على القلب فوق أي منتج.'
    : mode === 'all' && cat !== 'الكل' ? 'مفيش منتجات في القسم ده لسه. هنضيفها قريبا.'
    : 'مفيش منتج بالاسم ده. جرّب كلمة تانية أو اختار قسم تاني.';
  const edit = id => s.openCP('edit-' + id);

  return (
    <Reveal as="section" className="sec" id="shop" parts=":scope > .sh">
      <div className="sh"><h2><Ico n="grid" />كل المنتجات{' '}
        <small id="total" style={{ fontFamily: 'var(--body)', fontSize: '.9rem', color: 'var(--muted)', fontWeight: 500 }}>
          {products.length ? <span>(<CountUp to={list.length} arabic duration={1.2} trigger="view" />)</span> : null}
        </small></h2>
      </div>
      <div className="shopbar">
        <div className="chips" id="chips" role="group" aria-label="الأقسام" ref={bar} onPointerDown={drag} style={{ cursor: 'grab', userSelect: 'none' }}>
          <span className="chip-pill" ref={pill} aria-hidden="true" />
          {chips.map((c, k) => (
            <button key={c.k + c.name} className="chip" aria-pressed={k === active} onClick={() => s.pickChip(c.k, c.name)}><Ico n={c.ic} />{c.name}</button>
          ))}
        </div>
        <select className="sort" id="sort" aria-label="ترتيب المنتجات" value={sortBy} onChange={e => s.changeSort(e.target.value)}>
          <option value="new">الأحدث</option><option value="lo">الأقل سعرا</option><option value="hi">الأعلى سعرا</option>
        </select>
      </div>
      <div className="grid" id="grid">
        {skeleton ? [0, 1, 2, 3].map(i => <div className="sk" key={i} />)
          : list.slice(0, shown).map((p, i) => (
            <ProductCard key={p.id} p={p} i={i} qty={cart[p.id] || 0} fav={favs.includes(p.id)} admin={!!me}
              onOpen={s.openProduct} onAdd={s.add} onSetQty={s.setQty} onFav={s.toggleFav} onEdit={edit} />
          ))}
      </div>
      <div className="more-sentinel" id="sentinel" ref={sentinel} hidden={shown >= list.length} />
      <div className="empty" id="empty" hidden={!showEmpty}><Ico n="box" /><p id="emptyTxt">{emptyTxt}</p></div>
    </Reveal>
  );
}

export function Perks() {
  const P = [['award', 'طازج ومضمون', 'بنراجع كل منتج وتاريخ صلاحيته'], ['wallet', 'ادفع براحتك', 'كاش · فودافون كاش · إنستا باي'], ['refresh', 'استرجاع سهل', 'لو المنتج وصلك تالف أو مش مطابق'], ['headset', 'دعم بعد الشراء', 'فريقنا معاك لحد ما تطمّن']];
  return (
    <Reveal className="perks" parts=".perk" y={22} stagger={0.1} start="top 92%">
      {P.map(([ic, t, d]) => <div className="perk" key={t}><span className="ic"><Ico n={ic} /></span><span><b>{t}</b><small>{d}</small></span></div>)}
    </Reveal>
  );
}

export function Footer() {
  const { info: c, doInstall, openOrders, openCP } = useStore();
  const WA = c.whatsapp || '';
  const soc = [['facebook', c.facebook], ['instagram', c.instagram], ['tiktok', c.tiktok]].filter(x => x[1]);
  return (
    <footer><div className="wrap">
      <Reveal className="fcols" parts=":scope > div" y={22} stagger={0.1} start="top 96%">
        <div><div className="fb"><span className="lg" aria-hidden="true" /><b>ثمرة التوحيد</b></div>
          <p style={{ display: 'block' }}>سوبر ماركت متكامل: بقالة، خضار وفاكهة، ألبان، لحوم، مشروبات، منظفات وكل احتياجات بيتك بجودة مضمونة وأسعار منافسة.</p>
          <div className="soc" id="soc">{soc.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener" aria-label={n}><Ico n={n} /></a>)}</div></div>
        <div><h4>تواصل معانا</h4>
          {WA ? <p id="fwa"><Ico n="phone" /><span>+{WA}</span></p> : null}
          {c.address ? <p id="fadr"><Ico n="pin" /><span>{c.address}</span></p> : null}
          {c.hours ? <p id="fhrs"><Ico n="clock" /><span>{c.hours}</span></p> : null}</div>
        <div><h4>التطبيق</h4>
          <p><Ico n="download" /><button className="linkbtn" id="installFoot" onClick={doInstall}>ثبّت تطبيق ثمرة التوحيد على موبايلك</button></p>
          <p><Ico n="receipt" /><button className="linkbtn" onClick={openOrders}>تابع طلبك</button></p>
          <p><Ico n="lock" />بياناتك وطلبك في أمان</p></div>
      </Reveal>
      <div className="copy">هايبر ثمرة التوحيد © 2026 · <a href="/admin.html" id="team" onClick={e => { e.preventDefault(); openCP('dash'); }}>دخول الفريق</a></div>
    </div></footer>
  );
}
