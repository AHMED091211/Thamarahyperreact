import { useEffect, useState } from 'react';
import { StoreProvider, useStore } from './lib/store';
import { Sprite, Ico } from './components/Ico';
import { AdminBar, Header } from './components/Header';
import { Hero } from './components/Hero';
import { Rails, Shop, Perks, Footer } from './components/Sections';
import { LiveOrder } from './components/LiveOrder';
import { TabBar } from './components/TabBar';
import { ProductSheet, OrdersSheet, IosSheet } from './components/Sheets';
import { CartDrawer } from './components/Cart';
import { initSmooth, lockScroll, refreshLater } from './fx/smooth';
import { installSound } from './fx/sound';
import { installRipple } from './fx/effects';
import { installSpotlight } from './fx/spotlight';
import { reduce } from './lib/util';

function Splash({ out }) {
  return (
    <div id="splash" className={out ? 'out' : ''}>
      <div>
        <span className="lg" style={{ width: 132, height: 132, margin: '0 auto 16px', boxShadow: '0 0 0 3px var(--saffron),0 0 60px rgba(255,180,31,.35)', animation: 'pop .9s cubic-bezier(.2,1.4,.4,1) both' }} />
        <b>ثمرة التوحيد</b><small>HYPERMARKET</small><i />
      </div>
    </div>
  );
}

function Shell() {
  const { openEl, closeAll, toastState, cp, closeCP, me } = useStore();

  const [splash, setSplash] = useState(() => {
    if (reduce) return 'gone';
    let seen = false;
    try { seen = sessionStorage.getItem('thamara_splash'); sessionStorage.setItem('thamara_splash', '1'); } catch (e) {}
    return seen ? 'gone' : 'show';
  });
  useEffect(() => {
    if (splash === 'gone') return;
    const t = setTimeout(() => setSplash(splash === 'show' ? 'out' : 'gone'), splash === 'show' ? 500 : 350);
    return () => clearTimeout(t);
  }, [splash]);

  useEffect(() => {
    if (!me) return;
    if (!document.getElementById('ntf-js')) document.body.append(Object.assign(document.createElement('script'), { id: 'ntf-js', src: '/admin-notify.js' }));
    ['/admin.html', '/admin-pro.css', '/admin-pro.js'].forEach(h => document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href: h })));
  }, [!!me]);
  useEffect(() => initSmooth(), []);
  useEffect(() => installRipple(), []);
  useEffect(() => installSound(), []);
  useEffect(() => installSpotlight(), []);
  useEffect(() => { document.fonts && document.fonts.ready.then(refreshLater); }, []);

  useEffect(() => { document.body.style.overflow = openEl ? 'hidden' : ''; lockScroll(!!openEl); }, [openEl]);

  return (
    <>
      <Sprite />
      {splash !== 'gone' ? <Splash out={splash === 'out'} /> : null}
      <AdminBar />
      <Header />
      <main className="wrap">
        <Hero ready={splash === 'gone'} />
        <Rails />
        <Shop />
        <Perks />
      </main>
      <Footer />
      <TabBar />
      <LiveOrder />
      <div className={'toast' + (toastState.on ? ' on' : '')} id="toast" role="status">{toastState.msg ? <Ico n="check" /> : null}{toastState.msg}</div>
      <canvas id="fx" />
      <div id="cp" className={cp ? 'on' : ''} data-lenis-prevent>
        <button className="cl" id="cpx" onClick={closeCP}>رجوع للموقع</button>
        {cp ? <iframe key={cp} src={'/admin.html#' + cp} title="لوحة التحكم" /> : null}
      </div>
      <div className={'shade' + (openEl ? ' on' : '')} id="shade" onClick={closeAll} />
      <ProductSheet />
      <OrdersSheet />
      <IosSheet />
      <CartDrawer />
    </>
  );
}

export default function App() {
  return <StoreProvider><Shell /></StoreProvider>;
}
