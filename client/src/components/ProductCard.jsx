import { memo, useState } from 'react';
import { Ico } from './Ico';
import { CURRENCY, num, money, catIcon } from '../lib/util';
import { useEnter } from '../fx/enter';

export const ImgBox = ({ p }) => (
  <div className="pimg">
    {p.img ? <img src={p.img} alt={p.name} loading="lazy" decoding="async" /> : <Ico n={catIcon(p.cat) || 'basket'} c="ph" />}
    {p.old ? <span className="off">-{Math.round((1 - p.price / p.old) * 100)}%</span> : null}
    {p.featured && !p.old ? <span className="star"><Ico n="star" />مميز</span> : null}
    {p.in_stock === false ? <div className="sold">نفدت الكمية</div> : null}
  </div>
);

export const Tag = ({ p, big }) => (
  <>
    {p.old ? <span className="was">{money(p.old)}</span> : null}
    <span className={'ptag' + (big ? ' big' : '')}><b>{num(p.price)}</b><i>{CURRENCY}</i></span>
  </>
);

function Ctl({ p, qty, onAdd, onSetQty }) {
  if (p.in_stock === false) return <button className="plus" disabled aria-label="غير متاح"><Ico n="plus" /></button>;
  return qty ? (
    <div className="step">
      <button onClick={() => onSetQty(p.id, -1)} aria-label="نقص"><Ico n="minus" /></button>
      <output>{num(qty)}</output>
      <button onClick={e => onAdd(p.id, 1, e.currentTarget)} aria-label="زيادة"><Ico n="plus" /></button>
    </div>
  ) : (
    <button className="plus" onClick={e => onAdd(p.id, 1, e.currentTarget)} aria-label="أضف للسلة"><Ico n="plus" /></button>
  );
}

export const ProductCard = memo(function ProductCard({ p, i, qty, fav, admin, onOpen, onAdd, onSetQty, onFav, onEdit }) {
  const [ref, inn] = useEnter();
  const [popped, setPopped] = useState(false);
  return (
    <article ref={ref} className={'pcard enter' + inn} style={{ '--i': i % 8 }} data-pid={p.id}>
      <button className={'fav' + (fav ? ' on' : '') + (fav && popped ? ' pop' : '')} onClick={() => { setPopped(!fav); onFav(p.id); }} aria-label="المفضلة"><Ico n="heart" /></button>
      <button className="open" onClick={() => onOpen(p.id)} aria-label={p.name}>
        <ImgBox p={p} />
        <div className="pinfo"><small>{p.cat}</small><h3>{p.name}</h3></div>
      </button>
      <div className="prow"><div><Tag p={p} /></div><div className="ctl"><Ctl p={p} qty={qty} onAdd={onAdd} onSetQty={onSetQty} /></div></div>
      {admin ? <button className="edit" onClick={() => onEdit(p.id)}>تعديل المنتج</button> : null}
    </article>
  );
});
