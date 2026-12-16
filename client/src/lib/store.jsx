import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ls, shipOf, reduce } from './util';
import { flyTo, burst } from '../fx/effects';
import { scrollToEl } from '../fx/smooth';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const json = r => r.json();

export function StoreProvider({ children }) {
  /* ---- بيانات الموقع (من الكاش المحلي لحد ما الـ API يرد) ---- */
  const [products, setProducts] = useState(() => ls.get('thamara_products', []));
  const [cats, setCats] = useState(() => ls.get('thamara_cats', []));
  const [info, setInfo] = useState(() => ls.get('thamara_info', {}));
  const [banners, setBanners] = useState(() => ls.get('thamara_banners', []));
  const [me, setMe] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  /* ---- الفلترة ---- */
  const [cat, setCatState] = useState('الكل');
  const [term, setTerm] = useState('');
  const [sortBy, setSortBy] = useState('new');
  const [mode, setMode] = useState('all');
  const [shown, setShown] = useState(12);

  /* ---- بيانات الزائر ---- */
  const [favs, setFavs] = useState(() => ls.get('thamara_favs', []));
  const [cart, setCart] = useState(() => ls.get('thamara_cart', {}));
  const [cust, setCust] = useState(() => ls.get('thamara_cust', {}));
  const [orders, setOrders] = useState(() => ls.get('thamara_orders', []));
  const [coupon, setCoupon] = useState(null);

  /* ---- واجهة ---- */
  const [openEl, setOpenEl] = useState(null);            // 'product' | 'cart' | 'orders' | 'ios'
  const [productId, setProductId] = useState(null);
  const [modalKey, setModalKey] = useState(0);
  const [tab, setTab] = useState('home');
  const [cp, setCp] = useState(null);                    // لوحة التحكم (iframe)
  const [toastState, setToastState] = useState({ msg: '', on: false });
  const [installable, setInstallable] = useState(false);
  const deferred = useRef(null);
  const toastT = useRef();

  useEffect(() => ls.set('thamara_favs', favs), [favs]);
  useEffect(() => ls.set('thamara_cart', cart), [cart]);
  useEffect(() => ls.set('thamara_cust', cust), [cust]);
  useEffect(() => ls.set('thamara_orders', orders), [orders]);

  const toast = useCallback(msg => {
    setToastState({ msg, on: true });
    clearTimeout(toastT.current);
    toastT.current = setTimeout(() => setToastState(s => ({ ...s, on: false })), 2200);
  }, []);

  /* ---- تحميل الداتا ---- */
  const load = useCallback(() => Promise.all([
    fetch('/api/config').then(json),
    fetch('/api/products').then(json),
    fetch('/api/categories').then(json).catch(() => []),
    fetch('/api/banners').then(r => (r.ok ? r.json() : [])).catch(() => []),
    fetch('/api/me').then(r => (r.ok ? r.json() : null)).catch(() => null)
  ]).then(([c, list, cs, ban, u]) => {
    setInfo(c); setProducts(list); setCats(cs); setBanners(ban); setMe(u);
    ls.set('thamara_info', c); ls.set('thamara_products', list); ls.set('thamara_cats', cs); ls.set('thamara_banners', ban);
    setCatState(cur => (cur !== 'الكل' && !list.some(p => p.cat === cur) ? 'الكل' : cur));
    setLoadFailed(false); setLoaded(true);
  }).catch(() => { setLoadFailed(true); setLoaded(true); }), []);

  /* ---- فلترة وترتيب ---- */
  const filtered = useMemo(() => {
    const t = term.trim();
    const l = products.filter(p => (mode === 'fav' ? favs.includes(p.id) : mode === 'deal' ? !!p.old : (cat === 'الكل' || p.cat === cat)) && (p.name + ' ' + p.cat + ' ' + (p.desc || '')).includes(t));
    if (sortBy === 'lo') l.sort((a, b) => a.price - b.price);
    else if (sortBy === 'hi') l.sort((a, b) => b.price - a.price);
    else l.sort((a, b) => (b.featured | 0) - (a.featured | 0) || b.id - a.id);
    return l;
  }, [products, mode, favs, cat, term, sortBy]);

  const setCat = useCallback(c => { setCatState(c); setMode('all'); setShown(12); }, []);
  const pickChip = useCallback((k, name) => {
    setShown(12);
    if (k === 'cat') { setCatState(name); setMode('all'); } else if (k === 'all') { setCatState('الكل'); setMode('all'); } else setMode(k);
  }, []);
  const changeSort = useCallback(v => { setSortBy(v); setShown(12); }, []);
  const search = useCallback(v => {
    setTerm(v); setShown(12); setMode(m => (m === 'fav' || m === 'deal' ? 'all' : m));
    const shop = document.getElementById('shop');
    if (v && shop && scrollY < shop.offsetTop - 200) scrollToEl('#shop');
  }, []);
  const showFavs = useCallback(() => { setMode('fav'); setCatState('الكل'); setShown(12); }, []);

  /* ---- مفضلة وسلة ---- */
  const toggleFav = useCallback(id => setFavs(f => (f.includes(id) ? f.filter(x => x !== id) : [...f, id])), []);
  const productsRef = useRef(products); productsRef.current = products;
  const add = useCallback((id, n = 1, from) => {
    const p = productsRef.current.find(x => x.id == id);
    setCart(c => ({ ...c, [id]: Math.min(99, (c[id] || 0) + n) }));
    flyTo(from, p);
  }, []);
  const setQty = useCallback((id, d) => setCart(c => {
    const v = (c[id] || 0) + d, n = { ...c };
    if (v <= 0) delete n[id]; else n[id] = v;
    return n;
  }), []);

  const totals = useMemo(() => {
    const ids = Object.keys(cart).filter(i => products.some(p => p.id == i && p.in_stock !== false));
    let sub = 0, cnt = 0;
    ids.forEach(i => { const p = products.find(x => x.id == i); sub += p.price * cart[i]; cnt += cart[i]; });
    const disc = coupon ? Math.min(coupon.discount || 0, sub) : 0;
    return { ids, sub, cnt, disc, sh: ids.length ? shipOf(info, sub - disc) : 0 };
  }, [cart, products, coupon, info]);

  /* ---- الشيتات ---- */
  const closeAll = useCallback(() => { setOpenEl(null); setTab(scrollY < 300 ? 'home' : 'cats'); }, []);
  const openProduct = useCallback(id => { setProductId(id); setModalKey(k => k + 1); setOpenEl('product'); }, []);
  const openCart = useCallback(() => setOpenEl('cart'), []);
  const openOrders = useCallback(() => setOpenEl('orders'), []);

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') closeAll(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [closeAll]);

  /* ---- تثبيت التطبيق (PWA) ---- */
  const standalone = useMemo(() => matchMedia('(display-mode: standalone)').matches || navigator.standalone, []);
  useEffect(() => {
    const onPrompt = e => { e.preventDefault(); deferred.current = e; if (!standalone) setInstallable(true); };
    const onInstalled = () => { setInstallable(false); deferred.current = null; toast('اتثبّت التطبيق'); };
    addEventListener('beforeinstallprompt', onPrompt); addEventListener('appinstalled', onInstalled);
    return () => { removeEventListener('beforeinstallprompt', onPrompt); removeEventListener('appinstalled', onInstalled); };
  }, [standalone, toast]);
  const doInstall = useCallback(() => {
    if (standalone) return toast('التطبيق متثبّت عندك بالفعل');
    if (deferred.current) { const d = deferred.current; d.prompt(); d.userChoice.finally(() => { deferred.current = null; setInstallable(false); }); return; }
    setOpenEl('ios');
  }, [standalone, toast]);

  /* ---- لوحة التحكم ---- */
  const openCP = useCallback(h => setCp(h), []);
  const closeCP = useCallback(() => { setCp(null); load(); }, [load]);
  const logout = useCallback(async () => { await fetch('/api/logout', { method: 'POST' }); setMe(null); }, []);

  /* ---- boot ---- */
  useEffect(() => {
    load().then(() => {
      const go = new URLSearchParams(location.search).get('go');
      if (go === 'deals') setTimeout(() => scrollToEl('#deals', '#shop'), 400);
      if (go === 'orders') setTimeout(() => setOpenEl('orders'), 400);
    });
  }, [load]);

  const value = {
    products, cats, info, banners, me, loaded, loadFailed,
    cat, term, sortBy, mode, shown, setShown, filtered,
    setCat, pickChip, changeSort, search, showFavs,
    favs, toggleFav, cart, setCart, add, setQty, totals, cust, setCust, orders, setOrders, coupon, setCoupon,
    openEl, productId, modalKey, tab, setTab, closeAll, openProduct, openCart, openOrders,
    cp, openCP, closeCP, logout, load,
    toast, toastState, installable, doInstall, standalone, burst, reduce
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
