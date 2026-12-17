import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import rtl from '@mapbox/mapbox-gl-rtl-text/mapbox-gl-rtl-text.min.js?url';

maplibregl.setRTLTextPlugin(rtl, true)?.catch?.(() => {});
export const STYLE = 'https://tiles.openfreemap.org/styles/bright';
export async function road(a, b) {
  try {
    const r = await (await fetch(`https://router.project-osrm.org/route/v1/driving/${a[1]},${a[0]};${b[1]},${b[0]}?overview=full&geometries=geojson`)).json();
    return r.routes[0];
  } catch (e) { return null; }
}
export default maplibregl;
