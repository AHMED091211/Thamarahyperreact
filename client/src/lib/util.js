export const CURRENCY = 'ج.م';
export const num = n => Number(n).toLocaleString('ar-EG');
export const money = n => num(n) + ' ' + CURRENCY;
export const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const TONES = ['saffron', 'mint', 'coral', 'sky', 'ink'];

export const ls = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

export const msgrUrl = v => !v ? '' : /^https?:/i.test(v) ? v : 'https://m.me/' + String(v).replace(/^@/, '').replace(/^(https?:\/\/)?(www\.)?(m\.me|facebook\.com)\//i, '');

export const catIcon = c => /خضار|فاكه|فواك|طازج/.test(c) ? 'leaf' : /لحوم|دواجن|فراخ|لحمة|سمك|مجمد/.test(c) ? 'meat' : /ألبان|البان|جبن|بيض|زبادي/.test(c) ? 'bottle' : /مخبوز|حلويات|خبز|عيش|بسكويت/.test(c) ? 'bread' : /مشروب|عصير|مياه|قهوة|شاي/.test(c) ? 'cup' : /معلبات|تموين|بقال|سوبر|أغذية|اغذية/.test(c) ? 'can' : /منظف|تنظيف|غسيل|صابون/.test(c) ? 'spray' : /عناية|تجميل|شامبو/.test(c) ? 'heart' : /طفل|أطفال|اطفال|بيبي/.test(c) ? 'baby' : /جهاز|أجهزة|اجهزة|كهرب|إلكترون|الكترون/.test(c) ? 'plug' : /ملابس|أزياء|ازياء/.test(c) ? 'shirt' : /هدا|هدي|ألعاب|العاب/.test(c) ? 'gift' : c === 'الكل' ? 'grid' : '';

export const toneOf = (cats, c) => TONES[Math.max(0, cats.findIndex(x => x.name === c)) % TONES.length];

export const shipOf = (info, sub) => {
  const fee = Number(info.shipping_fee) || 0, free = Number(info.free_over) || 0;
  return fee > 0 && !(free > 0 && sub >= free) ? fee : 0;
};

export const zonesOf = info => String((info && info.zones) || '').split('\n').map(l => l.split(/[،,]/).map(x => x.trim())).filter(a => a[0]).map(a => ({ name: a[0], fee: Math.max(0, Number(a[1]) || 0), time: a[2] || '' }));

export const payMethods = info => {
  const vOk = info.pay_vodafone === '1' && !!info.vodafone_number, iOk = info.pay_instapay === '1' && !!info.instapay_handle, m = [];
  if (info.pay_cod !== '0') m.push({ k: 'cod', ic: 'cash', t: 'كاش عند الاستلام', s: 'تدفع للمندوب لما الطلب يوصلك', ok: true });
  m.push({ k: 'vodafone', ic: 'wallet', t: 'فودافون كاش', s: vOk ? 'حوّل المبلغ وارفع سكرين شوت التحويل' : 'هتتفعّل قريبا', ok: vOk, bdg: 'تحويل أونلاين' });
  m.push({ k: 'instapay', ic: 'card', t: 'إنستا باي', s: iOk ? 'حوّل المبلغ وارفع سكرين شوت التحويل' : 'هتتفعّل قريبا', ok: iOk, bdg: 'تحويل أونلاين' });
  if (!m.some(x => x.ok)) m[0] = { k: 'cod', ic: 'cash', t: 'كاش عند الاستلام', s: 'تدفع للمندوب لما الطلب يوصلك', ok: true };
  return m;
};

export const resizeImage = file => new Promise((res, rej) => {
  const i = new Image();
  i.onload = () => {
    const k = Math.min(1, 1200 / Math.max(i.width, i.height)), c = document.createElement('canvas');
    c.width = Math.round(i.width * k); c.height = Math.round(i.height * k);
    c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
    res(c.toDataURL('image/jpeg', .8));
  };
  i.onerror = rej; i.src = URL.createObjectURL(file);
});

export const DEFAULT_SLIDES = [
  { tone: 'saffron', title: 'هايبر ثمرة التوحيد|كل احتياجات بيتك', sub: 'سوبر ماركت متكامل في مكان واحد. اختار واطلب في دقيقة.', cta: 'تسوّق دلوقتي', go: 'shop', logo: true, sticker: 'أسعار منافسة' },
  { tone: 'mint', title: 'طازج كل يوم|لحد باب بيتك', sub: 'خضار وفاكهة وألبان ولحوم بتتراجع قبل ما توصلك.', cta: 'شوف الأقسام', go: 'depts', cluster: ['leaf', 'bottle', 'bread', 'meat'], sticker: 'طازج' },
  { tone: 'coral', title: 'عروض بتخلص|آخر النهار', sub: 'خصومات على منتجات مختارة. الحق قبل ما العداد يخلص.', cta: 'شوف العروض', go: 'deals', cluster: ['percent', 'basket', 'can', 'bolt'], sticker: 'وفّر أكتر' },
  { tone: 'ink', title: 'ادفع بالطريقة|اللي تريحك', sub: 'كاش عند الاستلام، أو حوّل فودافون كاش وإنستا باي.', cta: 'اطلب دلوقتي', go: 'cart', cluster: ['wallet', 'card', 'cash', 'lock'], sticker: 'دفع أونلاين' },
  { tone: 'sky', title: 'حمّل التطبيق|على موبايلك', sub: 'أسرع، بيفتح من الشاشة الرئيسية، وبيشتغل حتى والنت ضعيف.', cta: 'ثبّت التطبيق', go: 'install', cluster: ['download', 'basket', 'heart', 'star'], sticker: 'مجاني' }
];
