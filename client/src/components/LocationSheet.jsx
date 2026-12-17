import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import maplibregl, { STYLE } from '../lib/map';
import { Ico } from './Ico';

const read = () => { try { return JSON.parse(localStorage.getItem('thamara_places')) || []; } catch (e) { return []; } };

export default function LocationSheet({ current, onPick, onClose }) {
  const box = useRef(null), map = useRef(null);
  const [at, setAt] = useState(current ? [current.lat, current.lng] : null);
  const [text, setText] = useState(current?.text || ''), [msg, setMsg] = useState('');
  const [list] = useState(read);

  const locate = () => {
    setMsg('بنحدد موقعك…');
    if (!navigator.geolocation) return setMsg('اختار مكانك من الخريطة.');
    navigator.geolocation.getCurrentPosition(p => {
      setMsg('');
      const c = [p.coords.latitude, p.coords.longitude];
      setAt(c); map.current?.flyTo({ center: [c[1], c[0]], zoom: 17 });
    }, () => setMsg('افتح إذن الموقع، أو حرك الخريطة واختار مكانك.'), { enableHighAccuracy: true, timeout: 10000 });
  };

  useEffect(() => {
    try {
      const c = current ? [current.lng, current.lat] : [31.2357, 30.0444];
      const m = new maplibregl.Map({ container: box.current, style: STYLE, center: c, zoom: current ? 17 : 11, dragRotate: false, pitchWithRotate: false });
      m.on('moveend', e => { if (e.originalEvent) { const x = m.getCenter(); setAt([x.lat, x.lng]); } });
      map.current = m;
    } catch (e) {}
    if (!current) locate();
    return () => map.current?.remove();
  }, []);

  useEffect(() => {
    if (!at || (current && at[0] === current.lat && at[1] === current.lng)) return;
    setText('');
    const stop = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await (await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=ar&lat=${at[0]}&lon=${at[1]}`, { signal: stop.signal })).json();
        setText(r.display_name.split('،').slice(0, 4).join('،'));
      } catch (e) { if (!stop.signal.aborted) setText('موقعي على الخريطة'); }
    }, 900);
    return () => { clearTimeout(t); stop.abort(); };
  }, [at?.[0], at?.[1]]);

  const save = () => {
    const l = { lat: at[0], lng: at[1], text };
    try { localStorage.setItem('thamara_places', JSON.stringify([l, ...list.filter(x => x.text !== text)].slice(0, 4))); } catch (e) {}
    onPick(l);
  };

  return createPortal(
    <div className="locwrap" data-lenis-prevent onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="locsheet" role="dialog" aria-modal="true">
        <button type="button" className="xbtn" aria-label="إغلاق" onClick={onClose}><Ico n="x" /></button>
        <h3>اختار مكان التوصيل</h3>
        <div className="locmap"><div ref={box} translate="no" /><i>📍</i></div>
        <button type="button" className="locrow" onClick={locate}><Ico n="pin" />استخدم موقعي الحالي</button>
        {list.map(l => <button type="button" className="locrow" key={l.text} onClick={() => onPick(l)}><Ico n="home" /><span translate="no">{l.text}</span></button>)}
        <p>{msg || text}</p>
        <button type="button" className="btn gold" disabled={!at || !text} onClick={save}>تأكيد المكان</button>
      </div>
    </div>, document.body);
}
