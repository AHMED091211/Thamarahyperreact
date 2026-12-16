/* صوت الكليك متولّد بـ WebAudio (من غير ملفات). */
let ctx;
export let muted = false;
try { muted = localStorage.getItem('thamara_mute') === '1'; } catch (e) {}
export function toggleMute() {
  muted = !muted;
  try { localStorage.setItem('thamara_mute', muted ? '1' : '0'); } catch (e) {}
  return muted;
}
function beep(from, to, dur) {
  ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.12, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dur);
}
export function installSound() {
  const on = e => {
    const b = e.target.closest('button, a, select, .btn');
    if (!b || b.disabled || muted) return;
    try { b.closest('.plus, .step') ? beep(520, 1040, 0.13) : beep(900, 500, 0.05); } catch (err) {}
  };
  document.addEventListener('click', on, true);
  return () => document.removeEventListener('click', on, true);
}
