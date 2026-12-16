import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { reduce } from '../lib/util';

gsap.registerPlugin(ScrollTrigger);

/* ظهور ناعم وقت السكرول (GSAP ScrollTrigger). `parts` = selector لأجزاء جوّه العنصر، ولو فاضي العنصر نفسه هو اللي يظهر. */
export function Reveal({ as: Tag = 'div', parts, y = 26, stagger = 0.12, start = 'top 88%', children, ...rest }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;
    const targets = parts ? Array.from(el.querySelectorAll(parts)) : [el];
    if (!targets.length) return;
    gsap.set(targets, { autoAlpha: 0, y });
    const st = ScrollTrigger.create({
      trigger: el, start, end: 'max', once: true,
      onEnter: () => gsap.to(targets, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger, clearProps: 'transform,opacity,visibility' })
    });
    return () => { st.kill(); gsap.killTweensOf(targets); gsap.set(targets, { clearProps: 'transform,opacity,visibility' }); };
  }, [parts, y, stagger, start]);
  return <Tag ref={ref} {...rest}>{children}</Tag>;
}
