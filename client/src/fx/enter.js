import { useCallback, useState } from 'react';
import { reduce } from '../lib/util';

/* نفس نظام .enter/.in بتاع الموقع القديم (كروت المنتجات والأقسام بتظهر وقت ما تدخل الشاشة) */
let io;
const cbs = new WeakMap();
function observer() {
  if (!io) io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { const cb = cbs.get(e.target); cbs.delete(e.target); io.unobserve(e.target); cb && cb(); }
  }), { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
  return io;
}
export function useEnter() {
  const [inn, setInn] = useState(reduce);
  const ref = useCallback(el => { if (el && !inn) { cbs.set(el, () => setInn(true)); observer().observe(el); } }, [inn]);
  return [ref, inn ? ' in' : ''];
}
