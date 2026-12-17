import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Ico } from './Ico';
import { useStore } from '../lib/store';
import { num, catIcon } from '../lib/util';
import { scrollToEl, scrollToTop } from '../fx/smooth';

export function TabBar() {
  const { tab, setTab, favs, totals, openEl, showFavs, openOrders, openCart, allCats, cat, pickChip } = useStore();
  const bar = useRef(null);
  const [pill, setPill] = useState({ width: 0, left: 0 });

  const move = () => {
    const b = bar.current, a = b && b.querySelector('.tab[aria-current=true]');
    if (!a || !b.offsetWidth) return;
    setPill({ width: a.offsetWidth, left: a.getBoundingClientRect().left - b.getBoundingClientRect().left - 1 });
  };
  useLayoutEffect(move, [tab, favs.length, totals.cnt, openEl]);
  useEffect(() => { addEventListener('resize', move); const t = setTimeout(move, 50); return () => { removeEventListener('resize', move); clearTimeout(t); }; }, []);

  useEffect(() => {
    const on = () => { if (scrollY < 120 && tab !== 'home' && !openEl) setTab('home'); };
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, [tab, openEl, setTab]);

  const click = k => {
    if (k === 'home') { scrollToTop(); setTab('home'); }
    else if (k === 'cats') { setTab('cats'); scrollToEl('#depts', '#shop'); }
    else if (k === 'fav') { showFavs(); setTab('fav'); scrollToEl('#shop'); }
    else if (k === 'orders') openOrders();
    else if (k === 'cart') { setTab('cart'); openCart(); }
  };
  const tabBtn = (k, ic, label, id, badge) => (
    <button className="tab" id={id} key={k} aria-current={tab === k ? 'true' : 'false'} onClick={() => click(k)}>
      <Ico n={ic} />{label}{badge !== undefined ? <span className="bdg" id={k === 'fav' ? 'favN' : 'count'} hidden={!badge}>{num(badge)}</span> : null}
    </button>
  );
  return (
    <nav className={'tabbar' + (openEl ? ' hide' : '')} id="tabbar" aria-label="التنقل" ref={bar}>
      <i className="pill" id="pill" style={{ width: pill.width + 'px', left: pill.left + 'px' }} />
      {tabBtn('home', 'home', 'الرئيسية')}
      {tabBtn('cats', 'grid', 'الأقسام')}
      {tabBtn('fav', 'heart', 'المفضلة', undefined, favs.length)}
      {tabBtn('orders', 'receipt', 'طلباتي')}
      {tabBtn('cart', 'cart', 'السلة', 'tabCart', totals.cnt)}
      <div className="side-cats" data-lenis-prevent>
        <small>الأقسام</small>
        {allCats.map(c => (
          <button key={c.name} aria-pressed={cat === c.name} onClick={() => { pickChip('cat', c.name); scrollToEl('#shop'); }}><Ico n={catIcon(c.name) || 'home'} />{c.name}</button>
        ))}
      </div>
    </nav>
  );
}
