import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { reduce } from '../lib/util';

gsap.registerPlugin(ScrollTrigger);

let lenis = null;

/* سكرول الجهاز العادي (من غير Lenis): أخف ومفيش تقطيع */
export function initSmooth() {
  return () => {};
}

export const lockScroll = on => { if (lenis) on ? lenis.stop() : lenis.start(); };

export function scrollToTop() {
  if (lenis) lenis.scrollTo(0); else scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
}

/* Lenis بيحسب scroll-padding-top (هيدر ثابت) لوحده، فمفيش offset إضافي */
export function scrollToEl(sel, fallback) {
  const el = document.querySelector(sel) || (fallback && document.querySelector(fallback));
  if (!el) return;
  if (lenis) lenis.scrollTo(el); else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}

/* لما ارتفاع الصفحة يتغيّر (منتجات اتحمّلت مثلا) نحدّث مواضع ScrollTrigger */
export function watchLayout() {
  let t;
  const ro = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 250); });
  ro.observe(document.body);
  return () => { clearTimeout(t); ro.disconnect(); };
}
