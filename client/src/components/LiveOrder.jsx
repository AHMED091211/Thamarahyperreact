import { useEffect, useState } from 'react';
import { Ico } from './Ico';
import { useStore } from '../lib/store';
import { trackOne } from './Sheets';

const TXT = { new: 'استلمنا الطلب', confirmed: 'اتأكد طلبك', preparing: 'بنجهّز طلبك', onway: 'المندوب في الطريق' };

export function LiveOrder() {
  const { orders, openOrders, openEl } = useStore();
  const [st, setSt] = useState('');
  const o = orders[0];
  useEffect(() => {
    setSt('');
    if (!o || Date.now() - o.at > 864e5) return;
    const load = () => document.hidden || trackOne(o.id, o.phone).then(d => d && setSt(d.status));
    load(); const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [o?.id]);
  if (openEl || !TXT[st]) return null;
  return <button className="live" onClick={openOrders}><Ico n="receipt" /><b>{TXT[st]}</b><span>تتبّع</span></button>;
}
