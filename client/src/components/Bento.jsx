import CountUp from '../reactbits/CountUp';
import { Ico } from './Ico';
import { useStore } from '../lib/store';
import { scrollToEl } from '../fx/smooth';

export function Bento() {
  const { products, cats, totals, openCart, openOrders } = useStore();
  const tiles = [
    ['box', 'منتج متاح', products.filter(p => p.in_stock !== false).length, () => scrollToEl('#shop')],
    ['grid', 'قسم', cats.length, () => scrollToEl('#depts', '#shop')],
    ['percent', 'عرض شغال', products.filter(p => p.old).length, () => scrollToEl('#deals', '#shop')],
    ['cart', 'في سلتك', totals.cnt, openCart],
  ];
  return (
    <div className="bento">
      {tiles.map(([ic, label, n, go]) => (
        <button key={ic} className="tile" onClick={go}>
          <Ico n={ic} />
          <b>{n ? <CountUp to={n} arabic duration={1.2} trigger="view" /> : '٠'}</b>
          <small>{label}</small>
        </button>
      ))}
      <button className="tile wide" onClick={openOrders}><Ico n="truck" /><small>تابع طلبك لحد باب البيت</small></button>
    </div>
  );
}
