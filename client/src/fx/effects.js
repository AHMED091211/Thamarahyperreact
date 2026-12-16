import { reduce } from '../lib/util';

/* ريبل على كل الأزرار (زي الموقع القديم). بنتجاهل زر Star Border لأن الشعاع بدل الريبل. */
export function installRipple() {
  const onDown = e => {
    const b = e.target.closest('button, .cta, .btn');
    if (!b || reduce || b.disabled || b.classList.contains('star-border')) return;
    const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 1.6, s = document.createElement('span');
    s.className = 'rip';
    s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
    b.appendChild(s); setTimeout(() => s.remove(), 650);
  };
  document.addEventListener('pointerdown', onDown);
  return () => document.removeEventListener('pointerdown', onDown);
}

export function burst(x, y, n = 120) {
  const c = document.getElementById('fx');
  if (reduce || !c) return;
  const g = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  const cols = ['#ffb41f', '#10b98a', '#ff5b4a', '#3d8bff', '#ffffff'];
  const ps = Array.from({ length: n }, () => ({ x, y, vx: (Math.random() - .5) * 15, vy: Math.random() * -14 - 4, r: Math.random() * 6 + 3, a: Math.random() * 6, va: (Math.random() - .5) * .4, c: cols[Math.random() * cols.length | 0], l: 1 }));
  (function f() {
    g.clearRect(0, 0, c.width, c.height); let live = 0;
    ps.forEach(p => {
      p.vy += .42; p.x += p.vx; p.y += p.vy; p.a += p.va; p.l -= .008;
      if (p.l > 0 && p.y < c.height + 20) { live++; g.save(); g.globalAlpha = Math.max(p.l, 0); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); g.restore(); }
    });
    if (live) requestAnimationFrame(f); else g.clearRect(0, 0, c.width, c.height);
  })();
}

/* المنتج بيطير للسلة */
export function flyTo(from, p) {
  const target = document.querySelector('#tabCart .i');
  if (reduce || !from || !target) return;
  const to = target.getBoundingClientRect(); if (!to.width) return;
  const a = from.getBoundingClientRect(), f = document.createElement('div');
  f.className = 'fly';
  if (p && p.img) { const im = document.createElement('img'); im.src = p.img; im.alt = ''; f.append(im); }
  else f.innerHTML = '<svg class="i"><use href="#i-cart"/></svg>';
  document.body.append(f);
  const x0 = a.left + a.width / 2 - 23, y0 = a.top + a.height / 2 - 23, x1 = to.left + to.width / 2 - 23, y1 = to.top + to.height / 2 - 23, mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 120;
  f.animate([{ transform: `translate(${x0}px,${y0}px) scale(1)`, opacity: 1 }, { transform: `translate(${mx}px,${my}px) scale(1.15)`, opacity: 1, offset: .45 }, { transform: `translate(${x1}px,${y1}px) scale(.25)`, opacity: .6 }], { duration: 750, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = () => {
    f.remove(); const b = document.getElementById('count');
    if (b) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  };
}
