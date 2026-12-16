# ثمرة التوحيد: نسخة React

المتجر (الصفحة الرئيسية) اتحوّل لـ React + Vite. الـ API والسيرفر (server.js) ولوحة الأدمن (public/admin.html) زي ما هم.

- الكود: `client/src` (components, lib/store.jsx, fx/, reactbits/)
- تشغيل التطوير: `npm run dev` (والسيرفر شغّال على 3000)
- البناء: `npm run build` (بيطلع index.html و assets/ جوّه public/ فالسيرفر مش محتاج تعديل). ارفع public/ بعد البناء.
- النسخة القديمة: `legacy/index.html`

الحركة: GSAP + ScrollTrigger (ظهور الأقسام)، Lenis متربط بـ gsap.ticker، ومكوّنات React Bits (BlurText, LightRays, StarBorder, CountUp). prefers-reduced-motion محترم.
