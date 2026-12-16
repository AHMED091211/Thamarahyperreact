/* ثيمات الألوان + زرار اللغة + القايمة الجانبية */
(()=>{
const d=document,root=d.documentElement,get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},set=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
// [اسم، اللون المميز، الخلفية، لمعة، الجانب (rgb)، الدايرة]
const S={sky:['#9ad8f5','#6d8ba8','#9cc4de','69,86,105','سماوي'],amber:['#f3c39d','#767a85','#e6d9d3','62,62,68','كهرماني'],lime:['#aee6b8','#71858f','#bfe0d6','52,64,72','ليموني'],lilac:['#d4c2f5','#7887a2','#d6d8ff','60,68,90','بنفسجي'],dark:['#c0d3e8','#292d32','#6b6f73','19,20,24','غامق']};
let cur=S[get('thamara_skin')]?get('thamara_skin'):'sky';
function paint(k){cur=k;const[a,b,h,s]=S[k];root.dataset.skin=k;root.dataset.theme='dark';
 const v={'--sk-a':a,'--sk-b':b,'--sk-h':h,'--sk-s':s};for(const x in v)root.style.setProperty(x,v[x]);
 d.querySelectorAll('.skdot').forEach(e=>e.setAttribute('aria-pressed',e.dataset.k===k))}
paint(cur);
const css=`
html[data-skin][data-skin]{--bg:var(--sk-b);--bg2:var(--sk-b);--card:rgba(var(--sk-s),.42);--card2:rgba(var(--sk-s),.55);--surf:rgba(var(--sk-s),.42);--surf2:rgba(var(--sk-s),.58);--glass:rgba(var(--sk-s),.4);--glass-line:rgba(255,255,255,.16);--glass-hi:rgba(255,255,255,.08);--sidebg:rgba(var(--sk-s),.82);--ink:#fff;--ink2:#e8ecf2;--muted:#d3d9e2;--line:rgba(255,255,255,.12);--line2:rgba(255,255,255,.18);--hov:rgba(255,255,255,.08);--soft:rgba(255,255,255,.1);--gold:var(--sk-a);--gold2:var(--sk-a);--goldb:var(--sk-a);--saffron:var(--sk-a);--accent:var(--sk-a);--accent-soft:rgba(255,255,255,.12);--grad:linear-gradient(var(--sk-a),var(--sk-a));--on:#16202c;--on-saffron:#16202c;--glow:none}
html[data-skin] body{background:var(--sk-b);color:var(--ink)}
html[data-skin] body::before{content:"";position:fixed;inset:-12%;width:auto;height:auto;z-index:-1;border-radius:0;filter:blur(26px);opacity:.75;pointer-events:none;background:radial-gradient(ellipse 55% 75% at 8% 18%,transparent 60%,var(--sk-h) 66%,transparent 74%),radial-gradient(ellipse 45% 70% at 62% -6%,transparent 58%,var(--sk-h) 67%,transparent 78%),radial-gradient(ellipse 70% 40% at 88% 92%,transparent 62%,var(--sk-h) 68%,transparent 76%),radial-gradient(ellipse 35% 55% at 45% 45%,var(--sk-h),transparent 70%);animation:skflow 18s ease-in-out infinite alternate}
html[data-skin] body::after{display:none}
@keyframes skflow{to{transform:translate3d(4%,-3%,0) rotate(4deg) scale(1.06)}}
html[data-skin] :is(.db>*,.box,.stat,.pc,.ord,.lane,.pcard,.dept,.perk,.hero .slide){background:var(--card);border:1px solid var(--line2);border-radius:14px;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}
html[data-skin] .db>.ph{background:none;border:0;border-bottom:1px solid var(--line2);border-radius:0;backdrop-filter:none}
html[data-skin] .db>.kpis{background:var(--card)}
html[data-skin] :is(.panel,.dlg>div,#cart,.sheet){background-color:rgb(var(--sk-s))}
#theme,[aria-label="تبديل الوضع الليلي والنهاري"],[aria-label="Toggle dark mode"]{display:none!important}
.skbar{display:flex;gap:8px;align-items:center}
.skbar>div{display:flex;gap:4px;padding:4px;border-radius:99px;border:1px solid var(--line2);background:rgba(var(--sk-s),.55);backdrop-filter:blur(14px)}
.skbar button{border:0;cursor:pointer;font:600 13px inherit;border-radius:99px}
.skbar .lang{padding:5px 14px;background:none;color:#fff}.skbar .lang[aria-pressed=true]{background:#f4f4f1;color:#1b2430}
.skdot{width:24px;height:24px;border:5px solid transparent!important;background-clip:padding-box!important}
.skdot[aria-pressed=true]{box-shadow:0 0 0 1.5px var(--sk-a)}
.skbar.float{position:fixed;left:12px;bottom:calc(90px + env(safe-area-inset-bottom,0px));z-index:40;flex-wrap:wrap}
.sktoast{position:fixed;right:16px;bottom:96px;z-index:9999;padding:13px 22px;border-radius:12px;background:rgba(var(--sk-s),.94);border:1px solid var(--line2);color:#fff;font-weight:600}
.wsc,.wsl,.wsm,.wsa{display:none}
.skbar a,.skbar span.lang{text-decoration:none;font-size:13px;font-weight:600;border-radius:99px}
@media(min-width:901px){
html[data-skin] .side{display:flex;overflow-y:auto;gap:4px;padding:22px 16px;border:0;border-inline-end:1px solid var(--line2);backdrop-filter:blur(24px)}
.wsc{display:flex;gap:12px;align-items:center;padding:12px 14px;border:1px solid var(--line2);border-radius:12px;background:var(--hov)}
.wsc i{width:34px;height:34px;flex:none;display:grid;place-items:center;border:1px solid var(--line2);border-radius:50%;font-style:normal}
.wsc b,.wsc small{display:block;font-size:.85rem}.wsc small{color:var(--muted)}
.wsl{display:block;margin:18px 14px 8px;font-size:.75rem;font-weight:700;color:var(--muted)}
html[data-skin] .nav button{min-height:44px;border:1px solid transparent;border-radius:10px;background:none;color:var(--ink);box-shadow:none}
html[data-skin] .nav button[aria-current=page]{background:var(--hov);border-color:color-mix(in srgb,var(--sk-a) 45%,transparent);box-shadow:none;color:var(--ink)}
html[data-skin] .nav .i{width:18px;height:18px;stroke-width:1.4;color:var(--ink)}
html[data-skin] .nav button[aria-current=page] .i{color:var(--sk-a)}
html[data-skin] .nav .dot{margin-inline-start:auto;background:none;border:1px solid var(--line2);border-radius:7px;color:var(--ink)}
.wsm{display:block;margin-top:10px;padding:10px;border:1px solid var(--line2);border-radius:10px;background:var(--hov);color:var(--ink);cursor:pointer}
.wsa{display:block;margin-top:auto;padding:14px;border:1px solid var(--line2);border-radius:12px;background:var(--hov)}.wsa small{display:block;color:var(--muted)}
.shell.mini .wsa{display:none}
.shell.mini{grid-template-columns:82px 1fr}
.shell.mini :is(.wsc,.wsl,.me,.brandbox b,.brandbox small){display:none}
.shell.mini .nav button{font-size:0;justify-content:center}.shell.mini .nav .dot{display:none}
}
[lang=en] body,[lang=en] h1,[lang=en] h2,[lang=en] button,[lang=en] input{font-family:Inter,'IBM Plex Sans Arabic',sans-serif}
/* شيل الكروت + خفة الموقع */
html[data-skin] .bento{display:none!important}
html[data-skin] .hero{grid-template-columns:minmax(0,1fr)}
html[data-skin] body::before{filter:none;will-change:transform;animation:skflow 24s ease-in-out infinite alternate;opacity:.65;background:radial-gradient(ellipse 55% 75% at 8% 18%,transparent 45%,var(--sk-h) 66%,transparent 85%),radial-gradient(ellipse 45% 70% at 62% -6%,transparent 40%,var(--sk-h) 67%,transparent 90%),radial-gradient(ellipse 70% 40% at 88% 92%,transparent 45%,var(--sk-h) 68%,transparent 86%)}
/* تغبيش على الهيدر والقايمة بس، عشان يبقى خفيف */
html[data-skin] *,html[data-skin] *::before,html[data-skin] *::after{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
html[data-skin] :is(header.top .bar,.tabbar){background:rgba(var(--sk-s),.72);backdrop-filter:blur(10px)!important;-webkit-backdrop-filter:blur(10px)!important}
html[data-skin] .shopbar{background:rgba(var(--sk-s),.94)}
@media(prefers-reduced-motion:reduce){html[data-skin] body::before{animation:none}}
/* القايمة: يمين في العربي وشمال في الإنجليزي */
@media(min-width:1180px){html[data-skin][dir=rtl] .tabbar{right:12px;left:auto}html[data-skin][dir=ltr] .tabbar{left:12px;right:auto}}
/* زرار اللغة والألوان تحت في الركن */
html[data-skin] .skbar.float{left:auto;right:auto;inset-inline-end:14px;bottom:calc(10px + env(safe-area-inset-bottom,0px));flex-wrap:nowrap}
@media(max-width:1179px){html[data-skin] .skbar.float{bottom:calc(82px + env(safe-area-inset-bottom,0px))}}`;
d.addEventListener('DOMContentLoaded',()=>{
 const el=(tag,cls,html)=>{const e=d.createElement(tag);e.className=cls||'';if(html)e.innerHTML=html;return e};
 const f=el('link');f.rel='stylesheet';f.href='https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap';
 d.head.append(f,el('style','',css));
 const bar=el('div','skbar'),lg=el('div'),dots=el('div'),en=get('thamara_lang')==='en';lg.setAttribute('translate','no');
 [['ar','عربي'],['en','English']].forEach(([k,t])=>{const b=el('button','lang',t);b.setAttribute('aria-pressed',(k==='en')===en);b.onclick=()=>{set('thamara_lang',k);location.reload()};lg.append(b)});
 for(const k in S){const b=el('button','skdot');b.dataset.k=k;b.style.background=k==='dark'?'#111':S[k][0];b.setAttribute('aria-label',S[k][4]);
  b.onclick=()=>{paint(k);set('thamara_skin',k);d.querySelector('.sktoast')?.remove();const t=el('div','sktoast');t.textContent=en?k[0].toUpperCase()+k.slice(1)+' theme applied':'اتطبق الثيم ال'+S[k][4];t.setAttribute('translate','no');d.body.append(t);setTimeout(()=>t.remove(),2200)};dots.append(b)}
 const sw=el('div','',self===top?'<a class="lang" href="/">المتجر</a><span class="lang" aria-pressed="true">الأدمن</span>':'');
 bar.append(lg,dots);
 if(d.querySelector('.tb')&&self===top){bar.prepend(sw)}
 const tb=d.querySelector('.tb');
 if(tb)tb.append(bar);else if(self===top){bar.classList.add('float');d.body.append(bar)}
 const side=d.querySelector('.side');
 if(side){const nav=side.querySelector('nav');
  nav.before(el('div','wsc','<i>☾</i><span><b>هايبر ثمرة التوحيد</b><small>لوحة التحكم</small></span>'),el('div','wsl','القايمة'));
  const m=el('button','wsm','طي القايمة'),sh=d.querySelector('.shell');
  const mini=v=>{sh.classList.toggle('mini',v);m.textContent=v?'‹›':'طي القايمة'};
  m.onclick=()=>{const v=!sh.classList.contains('mini');mini(v);set('thamara_mini',v?1:'')};side.append(el('div','wsa','<b>● المتجر شغال</b><small>بيستقبل طلبات أونلاين</small>'),m);mini(!!get('thamara_mini'))}
 // عناوين القايمة كـ tooltip وهي مطوية
 d.querySelector('.nav')?.addEventListener('pointerover',e=>{const b=e.target.closest('button');if(b)b.title=b.textContent.trim()});
 paint(cur);
});
addEventListener('storage',e=>{if(e.key==='thamara_skin'&&S[e.newValue])paint(e.newValue)});
})();
