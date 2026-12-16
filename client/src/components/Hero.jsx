import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Ico } from './Ico';
import { Bento } from './Bento';
import BlurText from '../reactbits/BlurText';
import LightRays from '../reactbits/LightRays';
import StarBorder from '../reactbits/StarBorder';
import { useStore } from '../lib/store';
import { scrollToEl } from '../fx/smooth';
import { DEFAULT_SLIDES, TONES, reduce } from '../lib/util';

const RAYS = {
  raysOrigin: 'top-center', raysSpeed: 0.6, lightSpread: 0.55, rayLength: 2.4, rayDensity: 1, raySharpness: 0.3,
  glow: 0.5, haze: 0.3, atmosphere: 0, intensity: 0.85, followMouse: true, mouseInfluence: 0.08,
  cursorShadow: false, clickPulse: false, intro: true, opacity: 0.9, maxDevicePixelRatio: 1.5
};

function Art({ s, idx }) {
  if (s.cluster) return (<><span className="o o1" /><span className="o o2" /><span className="cl">{s.cluster.map((k, j) => <span className={`ci c${j}`} key={k}><Ico n={k} /></span>)}</span></>);
  if (s.logo) return (<><span className="o o1" /><span className="o o2" /><span className="lg logo-art" /></>);
  if (s.img) return <img className="bimg" src={s.img} alt="" loading={idx ? 'lazy' : 'eager'} />;
  return (<><span className="o o1" /><span className="o o2" /><Ico n={s.icon || 'basket'} /></>);
}

function Slide({ s, idx, on, ready, saffron, onCta }) {
  const lines = String(window.T(s.title)).split('|');
  return (
    <article className={`slide tone-${s.tone}${on ? ' on' : ''}`} data-i={idx}>
      {on ? <div className="fx-rays" aria-hidden="true"><LightRays raysColor={saffron} {...RAYS} /></div> : null}
      <div className="s-txt">
        <h2>
          {lines.map((l, k) => (
            <span className="ln" key={k}>
              {reduce ? l : on && ready
                ? <BlurText text={l} animateBy="words" direction="top" delay={90} stepDuration={0.45} blur={10} distance={28} />
                : <span style={{ opacity: 0 }}>{l}</span>}
            </span>
          ))}
        </h2>
        {s.sub ? <p>{s.sub}</p> : null}
        {s.cta ? (
          <StarBorder className="cta" onClick={() => onCta(s)} duration={5} thickness={1.5} radius={999} trailLength={0.3} glow={0.5} clickPulse={false} borderColor="transparent">
            {s.cta}<Ico n="arrow" />
          </StarBorder>
        ) : null}
      </div>
      <div className="s-art"><Art s={s} idx={idx} />{s.sticker ? <span className="sticker">{s.sticker}</span> : null}</div>
    </article>
  );
}

export function Hero({ ready }) {
  const { banners, setCat, openCart, doInstall } = useStore();
  const slides = useMemo(() => (banners.length
    ? banners.map((b, k) => ({ tone: b.tone || TONES[k % 4], title: b.title, sub: b.sub, cta: b.cta, cat: b.cat, img: b.img, icon: ['basket', 'leaf', 'bottle', 'bread'][k % 4] }))
    : DEFAULT_SLIDES), [banners]);
  const n = slides.length;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const box = useRef(null), settle = useRef();
  const saffron = useMemo(() => getComputedStyle(document.documentElement).getPropertyValue('--saffron').trim() || '#ffb41f', []);

  const scrollSlide = useCallback(k => {
    const c = box.current, sl = c && c.children[k];
    if (sl) c.scrollTo({ left: sl.offsetLeft - c.offsetLeft - (c.clientWidth - sl.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
  }, []);
  const goTo = useCallback((k, scroll = true) => { const nk = (k + n) % n; setI(nk); if (scroll) scrollSlide(nk); }, [n, scrollSlide]);

  // البانرات اتغيّرت (من الأدمن): نرجع لأول بانر
  useEffect(() => { setI(0); if (box.current) box.current.scrollLeft = 0; }, [slides]);

  // تشغيل تلقائي كل 5.5 ثانية (بيقف مع الهوفر وprefers-reduced-motion)
  useEffect(() => {
    if (n < 2 || reduce || paused) return;
    const t = setTimeout(() => goTo(i + 1), 5500);
    return () => clearTimeout(t);
  }, [i, paused, n, goTo]);

  // لما الزائر يسحب البانر بإيده نحدّد الأقرب للنص
  // سحب البانر بالماوس
  const drag = useRef(null), dragged = useRef(false);
  const down = e => { dragged.current = false; if (e.pointerType === 'mouse' && e.button === 0 && n > 1) drag.current = { x: e.clientX, left: box.current.scrollLeft, dx: 0 }; };
  const move = e => {
    const d = drag.current, c = box.current; if (!d) return;
    d.dx = e.clientX - d.x;
    if (!dragged.current && Math.abs(d.dx) < 6) return;
    if (!dragged.current) { dragged.current = true; c.setPointerCapture(e.pointerId); c.style.scrollSnapType = 'none'; c.style.cursor = 'grabbing'; }
    c.scrollLeft = d.left - d.dx;
  };
  const up = () => {
    const d = drag.current, c = box.current; drag.current = null;
    if (!d || !dragged.current) return;
    const rtl = getComputedStyle(c).direction === 'rtl';
    goTo(Math.abs(d.dx) > 60 ? i + ((d.dx > 0) === rtl ? 1 : -1) : i);
    c.style.cursor = 'grab'; setTimeout(() => { c.style.scrollSnapType = ''; }, 600);
  };

  const onScroll = () => {
    if (drag.current) return;
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const c = box.current; if (!c) return;
      const mid = c.getBoundingClientRect().left + c.clientWidth / 2; let best = 0, bd = 1e9;
      Array.from(c.children).forEach((s, k) => { const r = s.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid); if (d < bd) { bd = d; best = k; } });
      if (best !== i) goTo(best, false);
    }, 120);
  };

  const hold = () => setPaused(true);
  const release = () => { setPaused(false); setEpoch(e => e + 1); };
  const parallax = e => {
    if (reduce || e.pointerType !== 'mouse' || !box.current) return;
    const s = box.current.querySelector('.slide.on .s-art'); if (!s) return;
    const r = s.getBoundingClientRect();
    s.style.transform = `translate(${(e.clientX - r.left - r.width / 2) / -30}px,${(e.clientY - r.top - r.height / 2) / -30}px)`;
  };

  const onCta = s => {
    if (s.cat) { setCat(s.cat); scrollToEl('#shop'); }
    else if (s.go === 'deals') scrollToEl('#deals', '#shop');
    else if (s.go === 'depts') scrollToEl('#depts', '#shop');
    else if (s.go === 'cart') openCart();
    else if (s.go === 'install') doInstall();
    else scrollToEl('#shop');
  };

  return (
    <section className="hero" aria-label="عروض">
      <div className="hero-box" onPointerEnter={hold} onPointerDown={hold} onPointerLeave={release} onPointerUp={release} onPointerMove={parallax}>
        <div className="slides" id="slides" ref={box} onScroll={onScroll} style={{ cursor: 'grab', userSelect: 'none' }}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          onDragStart={e => e.preventDefault()} onClickCapture={e => { if (dragged.current) { e.preventDefault(); e.stopPropagation(); dragged.current = false; } }}>
          {slides.map((s, k) => <Slide key={k} s={s} idx={k} on={k === i} ready={ready} saffron={saffron} onCta={onCta} />)}
        </div>
        <div className={'segs' + (paused ? ' paused' : '')} id="segs">
          {n > 1 ? slides.map((_, k) => (
            <button key={k} aria-label={`بانر ${k + 1}`} className={(k === i ? 'on ' : '') + (k < i ? 'done' : '')} onClick={() => goTo(k)}><i key={`${epoch}-${i}`} /></button>
          )) : null}
        </div>
      </div>
      <Bento />
    </section>
  );
}
