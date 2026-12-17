import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const pin = e => L.divIcon({ html: e, className: 'mpin', iconSize: [38, 38] });

export default function LiveMap({ d, phone }) {
  const box = useRef(null), map = useRef(null), marks = useRef({}), fitted = useRef('');
  const [home, setHome] = useState(null), [msg, setMsg] = useState('');
  const dest = home || (d.dest_lat != null ? [d.dest_lat, d.dest_lng] : null);
  const drv = d.driver_lat != null ? [d.driver_lat, d.driver_lng] : null;

  useEffect(() => {
    if (!drv && !dest) return;
    if (!map.current) {
      map.current = L.map(box.current).setView(drv || dest, 15);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map.current);
    }
    [['drv', drv, '🛵'], ['dest', dest, '🏠']].forEach(([k, at, e]) => {
      if (!at) return;
      if (marks.current[k]) marks.current[k].setLatLng(at);
      else marks.current[k] = L.marker(at, { icon: pin(e) }).addTo(map.current);
    });
    const key = !!drv + '|' + !!dest;
    if (fitted.current !== key) { fitted.current = key; map.current.fitBounds([drv, dest].filter(Boolean), { padding: [40, 40], maxZoom: 16 }); }
    else if (drv) map.current.panInside(drv, { padding: [40, 40] });
  }, [drv?.[0], drv?.[1], dest?.[0], dest?.[1]]);
  useEffect(() => () => { map.current && map.current.remove(); map.current = null; marks.current = {}; fitted.current = ''; }, []);

  const locate = () => navigator.geolocation.getCurrentPosition(async p => {
    const body = { id: d.id, phone, lat: p.coords.latitude, lng: p.coords.longitude };
    const r = await fetch('/api/track/dest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    if (r && r.ok) { setHome([body.lat, body.lng]); setMsg(''); } else setMsg('ماتحفظش. جرّب تاني.');
  }, () => setMsg('افتح إذن الموقع وجرّب تاني.'), { enableHighAccuracy: true });

  let info = null;
  if (drv && dest) {
    const km = L.latLng(drv).distanceTo(dest) / 1000;
    info = <p><span>المندوب على بعد</span> <b translate="no">{km.toFixed(1)} km · ~{Math.max(1, Math.round(km * 3))} min</b></p>;
  }
  return (
    <div className="lmap">
      {info}
      <div ref={box} className="lmap-box" translate="no" data-lenis-prevent hidden={!drv && !dest} />
      {!drv ? <p>الخريطة هتتحرك أول ما المندوب يطلع.</p> : null}
      <button type="button" className="btn" onClick={locate}>حدد مكان التوصيل (موقعي الحالي)</button>
      <p>{msg}</p>
    </div>
  );
}
