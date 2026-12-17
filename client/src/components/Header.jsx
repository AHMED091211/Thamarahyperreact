import { useEffect, useRef, useState } from 'react';
import { LocationBar } from './LocationBar';
import { Ico } from './Ico';
import { muted, toggleMute } from '../fx/sound';
import { useStore } from '../lib/store';
import { scrollToTop } from '../fx/smooth';

export function AdminBar() {
  const { me, openCP, logout } = useStore();
  if (!me) return null;
  return (
    <div id="adm">
      <span id="admwho">أهلا {me.username} · أنت داخل كأدمن</span>
      <button onClick={() => openCP('new')}>+ إضافة منتج</button>
      <button onClick={() => openCP('banners')}>البانرات</button>
      <button onClick={() => openCP('categories')}>الأقسام</button>
      <button onClick={() => openCP('orders')}>الطلبات</button>
      <button onClick={() => openCP('dash')}>لوحة التحكم</button>
      <button onClick={() => openCP('settings')}>الإعدادات</button>
      <button id="admout" onClick={logout}>خروج</button>
    </div>
  );
}

export function Header() {
  const { installable, doInstall, search, term } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [q, setQ] = useState('');
  const [quiet, setQuiet] = useState(muted);
  const input = useRef(null), t = useRef();

  useEffect(() => {
    const on = () => setScrolled(scrollY > 8);
    addEventListener('scroll', on, { passive: true }); on();
    return () => removeEventListener('scroll', on);
  }, []);

  const onInput = v => { setQ(v); clearTimeout(t.current); t.current = setTimeout(() => search(v), 160); };
  const clear = () => { setQ(''); search(''); input.current && input.current.focus(); };

  const toggleTheme = () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('thamara_theme', next); } catch (e) {}
    const tc = document.getElementById('tc'); if (tc) tc.content = next === 'dark' ? '#050a17' : '#eef2f8';
    const f = document.querySelector('#cp iframe'); if (f) try { f.contentDocument.documentElement.dataset.theme = next; } catch (e) {}
  };

  return (
    <header className={'top' + (scrolled ? ' scrolled' : '')} id="top">
      <div className="bar">
        <a className="brand" href="/" id="home" aria-label="هايبر ثمرة التوحيد" onClick={e => { e.preventDefault(); scrollToTop(); }}>
          <span className="lg" aria-hidden="true" /><span><b>ثمرة التوحيد</b><small>HYPER</small></span>
        </a>
        <LocationBar />
        <button className="inst" id="install" hidden={!installable} onClick={doInstall}><Ico n="download" />ثبّت التطبيق</button>
        <button className="ib" aria-label="صوت الأزرار" aria-pressed={!quiet} onClick={() => setQuiet(toggleMute())}><Ico n={quiet ? 'mute' : 'vol'} /></button>
        <button className="ib" id="theme" aria-label="تبديل الوضع الليلي والنهاري" onClick={toggleTheme}><Ico n="moon" c="t-moon" /><Ico n="sun" c="t-sun" /></button>
        <div className="search">
          <Ico n="search" />
          <input id="q" ref={input} type="search" value={q} onChange={e => onInput(e.target.value)} placeholder="دوّر في كل المنتجات… لبن، أرز، زيت، مكرونة" aria-label="بحث" enterKeyHint="search" />
          <button className="clr" id="qclr" aria-label="مسح" hidden={!q} onClick={clear}><Ico n="x" /></button>
        </div>
      </div>
    </header>
  );
}
