/* ضوء ناعم بيتبع الماوس على الكروت (بيحدّث --mx/--my بس، من غير ما يلمس الـ DOM) */
const SEL = '.pcard,.tile,.perk,.dept';
export function installSpotlight() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches || !matchMedia('(hover:hover)').matches) return () => {};
  let raf = 0, last;
  const on = e => {
    const el = e.target.closest && e.target.closest(SEL);
    if (!el) return;
    last = [el, e.clientX, e.clientY];
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0; const [t, x, y] = last, r = t.getBoundingClientRect();
      t.style.setProperty('--mx', x - r.left + 'px'); t.style.setProperty('--my', y - r.top + 'px');
    });
  };
  addEventListener('pointermove', on, { passive: true });
  return () => removeEventListener('pointermove', on);
}
