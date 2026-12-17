import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import rtl from '@mapbox/mapbox-gl-rtl-text/mapbox-gl-rtl-text.min.js?url';

maplibregl.setRTLTextPlugin(rtl, true)?.catch?.(() => {});
const marker = (e, c) => { const el = document.createElement('div'); el.className = 'm3 ' + c; el.innerHTML = `<b>${e}</b>`; return new maplibregl.Marker({ element: el, anchor: 'bottom' }); };
const line = pts => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: pts } });

export default function LiveMap({ d, phone }) {
  const box = useRef(null), map = useRef(null), marks = useRef({}), fitted = useRef('');
  const [home, setHome] = useState(null), [msg, setMsg] = useState('');
  const dest = home || (d.dest_lat != null ? [d.dest_lat, d.dest_lng] : null);
  const drv = d.driver_lat != null ? [d.driver_lat, d.driver_lng] : null;

  const [ready, setReady] = useState(false), [fail, setFail] = useState(false);

  useEffect(() => {
    if ((!drv && !dest) || map.current || fail) return;
    const [lat, lng] = drv || dest;
    try {
      const m = new maplibregl.Map({ container: box.current, style: 'https://tiles.openfreemap.org/styles/liberty', center: [lng, lat], zoom: 16, pitch: 60, bearing: -20, antialias: true });
      m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }));
      m.on('load', () => {
        m.addSource('way', { type: 'geojson', data: line([]) });
        m.addLayer({ id: 'way', type: 'line', source: 'way', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#ff8a1f', 'line-width': 5, 'line-dasharray': [0.5, 2] } });
        setReady(true);
      });
      map.current = m;
    } catch (e) { setFail(true); }
  }, [!!drv, !!dest]);

  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    [['drv', drv, '🛵'], ['dest', dest, '🏠']].forEach(([k, at, e]) => {
      if (!at) return;
      const p = [at[1], at[0]];
      if (marks.current[k]) marks.current[k].setLngLat(p);
      else marks.current[k] = marker(e, k).setLngLat(p).addTo(m);
    });
    const pts = [drv, dest].filter(Boolean).map(p => [p[1], p[0]]);
    m.getSource('way').setData(line(pts.length > 1 ? pts : []));
    const key = !!drv + '|' + !!dest;
    if (fitted.current !== key) {
      fitted.current = key;
      const bounds = pts.reduce((x, p) => x.extend(p), new maplibregl.LngLatBounds(pts[0], pts[0]));
      m.fitBounds(bounds, { padding: 60, maxZoom: 16.5, pitch: 60, bearing: -20, duration: 1600 });
    } else if (drv) m.easeTo({ center: [drv[1], drv[0]], duration: 1500 });
  }, [ready, drv?.[0], drv?.[1], dest?.[0], dest?.[1]]);
  useEffect(() => () => { map.current && map.current.remove(); map.current = null; marks.current = {}; fitted.current = ''; }, []);

  const locate = () => navigator.geolocation.getCurrentPosition(async p => {
    const body = { id: d.id, phone, lat: p.coords.latitude, lng: p.coords.longitude };
    const r = await fetch('/api/track/dest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    if (r && r.ok) { setHome([body.lat, body.lng]); setMsg(''); } else setMsg('ماتحفظش. جرّب تاني.');
  }, () => setMsg('افتح إذن الموقع وجرّب تاني.'), { enableHighAccuracy: true });

  let info = null;
  if (drv && dest) {
    const km = new maplibregl.LngLat(drv[1], drv[0]).distanceTo(new maplibregl.LngLat(dest[1], dest[0])) / 1000;
    info = <p><span>المندوب على بعد</span> <b translate="no">{km.toFixed(1)} km · ~{Math.max(1, Math.round(km * 3))} min</b></p>;
  }
  return (
    <div className="lmap">
      {info}
      <div ref={box} className="lmap-box" translate="no" data-lenis-prevent hidden={fail || (!drv && !dest)} />
      {fail ? <p>الخريطة مش شغالة على الجهاز ده.</p> : null}
      {!drv ? <p>الخريطة هتتحرك أول ما المندوب يطلع.</p> : null}
      <button type="button" className="btn" onClick={locate}>حدد مكان التوصيل (موقعي الحالي)</button>
      <p>{msg}</p>
    </div>
  );
}
