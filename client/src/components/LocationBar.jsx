import { lazy, Suspense, useEffect, useState } from 'react';
import { Ico } from './Ico';
import { useStore } from '../lib/store';

const Sheet = lazy(() => import('./LocationSheet'));
export const getLoc = () => { try { return JSON.parse(localStorage.getItem('thamara_loc')); } catch (e) { return null; } };

export function LocationBar() {
  const { setCust } = useStore();
  const [loc, setLoc] = useState(getLoc);
  const [open, setOpen] = useState(() => !getLoc());
  useEffect(() => { const on = () => setOpen(true); addEventListener('pick-loc', on); return () => removeEventListener('pick-loc', on); }, []);
  const choose = l => {
    try { localStorage.setItem('thamara_loc', JSON.stringify(l)); } catch (e) {}
    setLoc(l); setCust(c => ({ ...c, addr: l.text, geo: { lat: l.lat, lng: l.lng } })); setOpen(false);
  };
  return (
    <>
      <button type="button" className="locbar" onClick={() => setOpen(true)}><Ico n="pin" /><span><small>التوصيل إلى</small><b>{loc ? loc.text : 'حدد موقعك'}</b></span><Ico n="chev" /></button>
      {open ? <Suspense fallback={null}><Sheet current={loc} onPick={choose} onClose={() => setOpen(false)} /></Suspense> : null}
    </>
  );
}
