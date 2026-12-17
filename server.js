require('dotenv').config();
const fs = require('fs'), express = require('express'), crypto = require('crypto'), path = require('path'), { Pool } = require('pg');
let compression = null; try { compression = require('compression'); } catch (e) {}

const URL_ = (process.env.DATABASE_URL || '').replace(/sslmode=(prefer|require|verify-ca)\b/, 'sslmode=verify-full');
if (!URL_ || !process.env.ADMIN_PASSWORD) { console.error('DATABASE_URL و ADMIN_PASSWORD لازم يتحطوا في Environment.'); process.exit(1); }
const pool = new Pool({ connectionString: URL_, ssl: /localhost|127\.0\.0\.1/.test(URL_) ? false : { rejectUnauthorized: false }, max: 5 });
const SECRET = process.env.SESSION_SECRET || crypto.scryptSync(process.env.ADMIN_PASSWORD, 'thamara-session', 32).toString('hex');
const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Content-Security-Policy': "frame-ancestors 'self'; object-src 'none'; base-uri 'self'",
    'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'geolocation=(self), camera=(), microphone=()' });
  if (req.secure) res.set('Strict-Transport-Security', 'max-age=31536000');
  next();
});
if (compression) app.use(compression());
app.use('/api', (req, res, next) => {
  const o = req.headers.origin;
  if (o && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    let host; try { host = new URL(o).host; } catch (e) {}
    if (host !== req.get('host')) return res.status(403).json({ error: 'origin' });
  }
  next();
});
app.use(express.json({ limit: '4mb' }));

const wrap = fn => (req, res) => fn(req, res).catch(e => { console.error(e); res.status(500).json({ error: 'server' }); });
const hash = pw => { const s = crypto.randomBytes(16).toString('hex'); return s + ':' + crypto.scryptSync(pw, s, 64).toString('hex'); };
const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(a, b);
const check = (pw, st) => { const [s, h] = st.split(':'); return same(crypto.scryptSync(pw, s, 64), Buffer.from(h, 'hex')); };
const sign = s => crypto.createHmac('sha256', SECRET).update(s).digest('base64url');
const cookie = req => Object.fromEntries(String(req.headers.cookie || '').split(';').map(p => { const i = p.indexOf('='); return [p.slice(0, i).trim(), p.slice(i + 1).trim()]; }));
const clean = (s, n) => String(s == null ? '' : s).trim().slice(0, n);

async function auth(req, res, next) {
  try {
    const [b, sig] = String(cookie(req).sid || '').split('.');
    if (b && sig && same(Buffer.from(sign(b)), Buffer.from(sig))) {
      const p = JSON.parse(Buffer.from(b, 'base64url').toString());
      if (p.exp > Date.now()) {
        const { rows } = await pool.query('SELECT id, username, role FROM admins WHERE id=$1', [p.id]);
        if (rows[0]) { req.user = rows[0]; return next(); }
      }
    }
  } catch (e) {}
  res.status(401).json({ error: 'login' });
}
const owner = (req, res, next) => req.user.role === 'owner' ? next() : res.status(403).json({ error: 'owner only' });

const tries = new Map();
function limited(ip) {
  const now = Date.now(), t = (tries.get(ip) || []).filter(x => now - x < 900000);
  tries.set(ip, t); return t.length >= 10;
}

async function image(dataUrl, table = 'images') {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || '');
  if (!m) return null;
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 1500000) return null;
  const { rows } = await pool.query(`INSERT INTO ${table === 'proofs' ? 'proofs' : 'images'} (mime, data) VALUES ($1,$2) RETURNING id`, [m[1], buf]);
  return rows[0].id;
}
const ordersLog = new Map();
function orderLimited(ip) { const now = Date.now(), t = (ordersLog.get(ip) || []).filter(x => now - x < 3600000); t.push(now); ordersLog.set(ip, t); return t.length > 20; }

const PRESET = ['بقالة وتموين', 'خضار وفاكهة', 'ألبان وبيض', 'لحوم ودواجن', 'مخبوزات وحلويات', 'مشروبات', 'معلبات ومجمدات', 'منظفات', 'عناية شخصية', 'مستلزمات أطفال', 'أجهزة كهربائية', 'هدايا وألعاب'];

async function init() {
  for (let i = 0; i < 6; i++) {
    try { await pool.query('SELECT 1'); break; } catch (e) { console.log('waiting for database...', e.message); await new Promise(r => setTimeout(r, 2500)); }
  }
  await pool.query(`
    CREATE TABLE IF NOT EXISTS images (id SERIAL PRIMARY KEY, mime TEXT NOT NULL, data BYTEA NOT NULL);
    CREATE TABLE IF NOT EXISTS products (id SERIAL PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL DEFAULT 'عام', price NUMERIC NOT NULL,
      old_price NUMERIC, description TEXT DEFAULT '', image_id INT, active BOOLEAN NOT NULL DEFAULT true, created_at TIMESTAMPTZ DEFAULT now());
    CREATE TABLE IF NOT EXISTS orders (id SERIAL PRIMARY KEY, name TEXT, phone TEXT, address TEXT, items JSONB, total NUMERIC,
      status TEXT NOT NULL DEFAULT 'new', created_at TIMESTAMPTZ DEFAULT now());
    CREATE TABLE IF NOT EXISTS admins (id SERIAL PRIMARY KEY, username TEXT UNIQUE NOT NULL, pass TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'admin');
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
    ALTER TABLE products ADD COLUMN IF NOT EXISTS in_stock BOOLEAN NOT NULL DEFAULT true;
    ALTER TABLE products ADD COLUMN IF NOT EXISTS featured BOOLEAN NOT NULL DEFAULT false;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS driver_lat DOUBLE PRECISION, ADD COLUMN IF NOT EXISTS driver_lng DOUBLE PRECISION, ADD COLUMN IF NOT EXISTS driver_at TIMESTAMPTZ, ADD COLUMN IF NOT EXISTS dest_lat DOUBLE PRECISION, ADD COLUMN IF NOT EXISTS dest_lng DOUBLE PRECISION;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping NUMERIC NOT NULL DEFAULT 0;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS note TEXT DEFAULT '';
    CREATE TABLE IF NOT EXISTS categories (id SERIAL PRIMARY KEY, name TEXT UNIQUE NOT NULL, icon TEXT DEFAULT '', position INT NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS proofs (id SERIAL PRIMARY KEY, mime TEXT NOT NULL, data BYTEA NOT NULL, created_at TIMESTAMPTZ DEFAULT now());
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method TEXT NOT NULL DEFAULT 'cod';
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'none';
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS proof_id INT;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS withdrawn BOOLEAN NOT NULL DEFAULT false;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_code TEXT;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount NUMERIC NOT NULL DEFAULT 0;
    CREATE TABLE IF NOT EXISTS banners (id SERIAL PRIMARY KEY, title TEXT NOT NULL, subtitle TEXT DEFAULT '', cta TEXT DEFAULT '', link_cat TEXT DEFAULT '',
      image_id INT, tone TEXT NOT NULL DEFAULT 'saffron', position INT NOT NULL DEFAULT 0, active BOOLEAN NOT NULL DEFAULT true);
    CREATE TABLE IF NOT EXISTS coupons (id SERIAL PRIMARY KEY, code TEXT UNIQUE NOT NULL, kind TEXT NOT NULL DEFAULT 'percent', value NUMERIC NOT NULL,
      min_order NUMERIC NOT NULL DEFAULT 0, max_uses INT, uses INT NOT NULL DEFAULT 0, active BOOLEAN NOT NULL DEFAULT true, created_at TIMESTAMPTZ DEFAULT now());`);

  await pool.query(`INSERT INTO categories (name, position) SELECT DISTINCT category, 0 FROM products ON CONFLICT DO NOTHING`);

  const u = clean(process.env.ADMIN_USER || 'admin', 40).toLowerCase();
  await pool.query(`INSERT INTO admins (username, pass, role) VALUES ($1,$2,'owner')
    ON CONFLICT (username) DO UPDATE SET pass=EXCLUDED.pass, role='owner'`, [u, hash(process.env.ADMIN_PASSWORD)]);
  await pool.query(`INSERT INTO settings (key, value) VALUES ('whatsapp','201000000000') ON CONFLICT DO NOTHING`);
  for (const [k, v] of [['pay_cod', '1'], ['pay_vodafone', '0'], ['pay_instapay', '0']]) await pool.query(`INSERT INTO settings (key, value) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [k, v]);

  const cleaned = await pool.query(`SELECT 1 FROM settings WHERE key='demo_cleaned'`);
  if (!cleaned.rowCount) {
    await pool.query(`DELETE FROM products WHERE image_id IS NULL AND name = ANY($1)`, [['طقم حلل ستانلس 10 قطعة', 'حلة ضغط 7 لتر', 'صينية تقديم دائرية', 'طقم صواني فرن 3 قطع', 'طقم أكواب زجاج 12 قطعة', 'طاسة تيفال 28 سم']]);
    await pool.query(`DELETE FROM categories c WHERE c.name = ANY($1) AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category=c.name)`, [['حلل وأواني', 'أدوات مطبخ', 'مستلزمات منزلية']]);
    await pool.query(`INSERT INTO settings (key, value) VALUES ('demo_cleaned','1'), ('seeded','1') ON CONFLICT DO NOTHING`);
  }
  if (!(await pool.query('SELECT 1 FROM categories LIMIT 1')).rowCount) {
    let pos = 1; for (const name of PRESET) await pool.query('INSERT INTO categories (name, icon, position) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [name, '', pos++]);
  }
}

const CONFIG_KEYS = ['banner_auto', 'banner_pin', 'whatsapp', 'messenger', 'address', 'hours', 'facebook', 'instagram', 'tiktok', 'announcement', 'shipping_fee', 'free_over',
  'pay_cod', 'pay_vodafone', 'pay_instapay', 'vodafone_number', 'vodafone_name', 'instapay_handle', 'instapay_name'];
const getSetting = async (k, d = '') => { const { rows } = await pool.query('SELECT value FROM settings WHERE key=$1', [k]); return rows[0] ? rows[0].value : d; };
app.get('/api/config', wrap(async (req, res) => {
  const { rows } = await pool.query(`SELECT key, value FROM settings WHERE key = ANY($1)`, [CONFIG_KEYS]);
  res.set('Cache-Control', 'no-cache');
  res.json({ ...Object.fromEntries(CONFIG_KEYS.map(k => [k, ''])), ...Object.fromEntries(rows.map(r => [r.key, r.value])) });
}));
app.get('/api/products', wrap(async (req, res) => {
  res.set('Cache-Control', 'no-cache');
  const { rows } = await pool.query('SELECT * FROM products WHERE active ORDER BY id DESC');
  res.json(rows.map(p => ({ id: p.id, name: p.name, cat: p.category, price: Number(p.price), old: p.old_price ? Number(p.old_price) : null, desc: p.description, img: p.image_id ? '/img/' + p.image_id : null, in_stock: p.in_stock, featured: p.featured })));
}));

const trackLog = new Map();
function trackLimited(ip) { const now = Date.now(), t = (trackLog.get(ip) || []).filter(x => now - x < 600000); t.push(now); trackLog.set(ip, t); return t.length > 400; }
async function findCoupon(code, subtotal) {
  const c = clean(code, 30).toUpperCase(); if (!c) return null;
  const { rows } = await pool.query('SELECT * FROM coupons WHERE code=$1 AND active', [c]);
  const k = rows[0]; if (!k) return { error: 'invalid' };
  if (k.max_uses != null && k.uses >= k.max_uses) return { error: 'used' };
  if (subtotal < Number(k.min_order)) return { error: 'min', min: Number(k.min_order) };
  const v = Number(k.value), raw = k.kind === 'percent' ? Math.round(subtotal * Math.min(v, 100) / 100) : v;
  return { id: k.id, code: k.code, kind: k.kind, value: v, discount: Math.min(Math.max(raw, 0), subtotal) };
}
app.get('/api/banners', wrap(async (req, res) => {
  res.set('Cache-Control', 'no-cache');
  const { rows } = await pool.query('SELECT id, title, subtitle, cta, link_cat, image_id, tone FROM banners WHERE active ORDER BY position, id');
  res.json(rows.map(b => ({ id: b.id, title: b.title, sub: b.subtitle, cta: b.cta, cat: b.link_cat, tone: b.tone, img: b.image_id ? '/img/' + b.image_id : null })));
}));
app.post('/api/coupon', wrap(async (req, res) => {
  if (trackLimited(req.ip)) return res.status(429).json({ error: 'many' });
  const r = await findCoupon(req.body.code, Number(req.body.subtotal) || 0);
  if (!r) return res.status(400).json({ error: 'empty' });
  if (r.error) return res.status(400).json(r);
  res.json({ ok: true, code: r.code, kind: r.kind, value: r.value, discount: r.discount });
}));
const driverKey = id => sign('driver:' + id);
const coords = b => { const la = Number(b.lat), ln = Number(b.lng); return b.lat != null && b.lng != null && Math.abs(la) <= 90 && Math.abs(ln) <= 180 ? [la, ln] : null; };
app.get('/api/admin/orders/:id/driver-link', auth, wrap(async (req, res) => { const id = Number(req.params.id); res.json({ path: `/driver.html?v=2#${id}.${driverKey(id)}` }); }));
app.get('/api/driver', wrap(async (req, res) => {
  const id = Number(req.query.id) || 0;
  if (req.query.key !== driverKey(id)) return res.status(403).json({ error: 'bad' });
  const { rows } = await pool.query('SELECT name, phone, address, total, payment_method, dest_lat, dest_lng, status FROM orders WHERE id=$1 AND status IN (\'new\',\'confirmed\',\'preparing\',\'onway\')', [id]);
  res.set('Cache-Control', 'no-store'); res.status(rows[0] ? 200 : 404).json(rows[0] || {});
}));
app.post('/api/driver', wrap(async (req, res) => {
  const b = req.body || {}, id = Number(b.id) || 0, c = coords(b);
  if (!c || b.key !== driverKey(id)) return res.status(403).json({ error: 'bad' });
  const r = await pool.query(`UPDATE orders SET driver_lat=$1, driver_lng=$2, driver_at=now(), status='onway' WHERE id=$3 AND status IN ('confirmed','preparing','onway')`, [...c, id]);
  res.status(r.rowCount ? 200 : 409).json({ ok: !!r.rowCount });
}));
app.post('/api/track/dest', wrap(async (req, res) => {
  if (trackLimited(req.ip)) return res.status(429).json({ error: 'many' });
  const b = req.body || {}, c = coords(b), ph = String(b.phone || '').replace(/\D/g, '').slice(-8);
  if (!c || ph.length < 8) return res.status(400).json({ error: 'missing' });
  await pool.query(`UPDATE orders SET dest_lat=$1, dest_lng=$2 WHERE id=$3 AND right(regexp_replace(phone, '\\D', '', 'g'), 8)=$4`, [...c, Number(b.id) || 0, ph]);
  res.json({ ok: true });
}));
app.get('/api/track', wrap(async (req, res) => {
  if (trackLimited(req.ip)) return res.status(429).json({ error: 'many' });
  const id = Number(req.query.id) || 0, ph = String(req.query.phone || '').replace(/\D/g, '').slice(-8);
  if (!id || ph.length < 8) return res.status(400).json({ error: 'missing' });
  const { rows } = await pool.query(`SELECT id, status, payment_method, payment_status, total, shipping, discount, items, created_at, dest_lat, dest_lng, CASE WHEN status='onway' THEN driver_lat END AS driver_lat, CASE WHEN status='onway' THEN driver_lng END AS driver_lng, driver_at FROM orders WHERE id=$1 AND right(regexp_replace(phone, '\\D', '', 'g'), 8)=$2`, [id, ph]);
  if (!rows[0]) return res.status(404).json({ error: 'none' });
  res.set('Cache-Control', 'no-store'); res.json(rows[0]);
}));
app.get('/api/categories', wrap(async (req, res) => {
  res.set('Cache-Control', 'no-cache');
  const { rows } = await pool.query('SELECT name, icon FROM categories ORDER BY position, id');
  res.json(rows);
}));
app.get('/img/:id', wrap(async (req, res) => {
  const { rows } = await pool.query('SELECT mime, data FROM images WHERE id=$1', [Number(req.params.id) || 0]);
  if (!rows[0]) return res.sendStatus(404);
  res.set({ 'Content-Type': rows[0].mime, 'Cache-Control': 'public, max-age=31536000, immutable' }).send(rows[0].data);
}));
app.post('/api/orders', wrap(async (req, res) => {
  const b = req.body || {}, name = clean(b.name, 80), phone = clean(b.phone, 30), address = clean(b.address, 300);
  if (!name || !phone || !address || !Array.isArray(b.items) || !b.items.length) return res.status(400).json({ error: 'missing' });
  if (orderLimited(req.ip)) return res.status(429).json({ error: 'many' });
  const method = ['cod', 'vodafone', 'instapay'].includes(b.payment) ? b.payment : 'cod';
  const on = {}; for (const m of ['cod', 'vodafone', 'instapay']) on[m] = (await getSetting('pay_' + m, m === 'cod' ? '1' : '0')) === '1';
  if (!Object.values(on).some(Boolean)) on.cod = true;
  if (!on[method]) return res.status(400).json({ error: 'method' });
  let proofId = null;
  if (method !== 'cod') {
    proofId = await image(b.proof, 'proofs');
    if (!proofId) return res.status(400).json({ error: 'proof' });
  }
  const ids = b.items.map(i => Number(i.id) || 0);
  const { rows } = await pool.query('SELECT id, name, price FROM products WHERE active AND in_stock AND id = ANY($1)', [ids]);
  let total = 0; const items = [];
  for (const i of b.items.slice(0, 50)) {
    const p = rows.find(r => r.id === Number(i.id)), q = Math.min(Math.max(parseInt(i.qty) || 0, 0), 99);
    if (p && q) { items.push({ id: p.id, name: p.name, price: Number(p.price), qty: q }); total += Number(p.price) * q; }
  }
  if (!items.length) return res.status(400).json({ error: 'empty' });
  let discount = 0, couponCode = null, couponId = null;
  if (b.coupon) { const k = await findCoupon(b.coupon, total); if (k && !k.error) { discount = k.discount; couponCode = k.code; couponId = k.id; } }
  const after = total - discount;
  const fee = Number(await getSetting('shipping_fee', '0')) || 0, free = Number(await getSetting('free_over', '0')) || 0;
  const shipping = fee > 0 && !(free > 0 && after >= free) ? fee : 0;
  const note = clean(b.note, 300);
  const r = await pool.query('INSERT INTO orders (name, phone, address, items, total, shipping, note, payment_method, payment_status, proof_id, coupon_code, discount) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id',
    [name, phone, address, JSON.stringify(items), after + shipping, shipping, note, method, method === 'cod' ? 'none' : 'pending', proofId, couponCode, discount]);
  if (couponId) await pool.query('UPDATE coupons SET uses=uses+1 WHERE id=$1', [couponId]);
  res.json({ ok: true, id: r.rows[0].id, shipping, discount, total: after + shipping, payment: method });
}));

app.post('/api/login', wrap(async (req, res) => {
  const ip = req.ip; if (limited(ip)) return res.status(429).json({ error: 'many' });
  const { rows } = await pool.query('SELECT * FROM admins WHERE username=$1', [clean(req.body.username, 40).toLowerCase()]);
  if (!rows[0] || !check(String(req.body.password || ''), rows[0].pass)) { tries.get(ip).push(Date.now()); return res.status(401).json({ error: 'bad' }); }
  const b = Buffer.from(JSON.stringify({ id: rows[0].id, exp: Date.now() + 14 * 86400000 })).toString('base64url');
  const secure = req.secure ? '; Secure' : '';
  res.set('Set-Cookie', `sid=${b}.${sign(b)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=1209600${secure}`);
  res.json({ username: rows[0].username, role: rows[0].role });
}));
app.post('/api/logout', (req, res) => { res.set('Set-Cookie', 'sid=; Path=/; HttpOnly; Max-Age=0'); res.json({ ok: true }); });
app.get('/api/me', auth, (req, res) => res.json(req.user));

app.get('/api/admin/products', auth, wrap(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM products ORDER BY id DESC');
  res.json(rows.map(p => ({ ...p, price: Number(p.price), old_price: p.old_price ? Number(p.old_price) : null })));
}));
app.post('/api/admin/products', auth, wrap(async (req, res) => {
  const b = req.body || {}, name = clean(b.name, 120), price = Number(b.price);
  if (!name || !(price >= 0)) return res.status(400).json({ error: 'name and price are required' });
  const old = Number(b.old_price) > 0 ? Number(b.old_price) : null, cat = clean(b.category, 40) || 'عام', desc = clean(b.description, 1000), active = b.active !== false, inStock = b.in_stock !== false, featured = b.featured === true;
  const img = b.image ? await image(b.image) : null;
  if (b.image && !img) return res.status(400).json({ error: 'bad image' });
  await pool.query('INSERT INTO categories (name, position) SELECT $1::text, COALESCE(max(position),0)+1 FROM categories ON CONFLICT DO NOTHING', [cat]);
  if (b.id) {
    const prev = await pool.query('SELECT image_id FROM products WHERE id=$1', [Number(b.id)]);
    await pool.query('UPDATE products SET name=$1, category=$2, price=$3, old_price=$4, description=$5, active=$6, image_id=COALESCE($7, image_id), in_stock=$9, featured=$10 WHERE id=$8', [name, cat, price, old, desc, active, img, Number(b.id), inStock, featured]);
    if (img && prev.rows[0] && prev.rows[0].image_id) await pool.query('DELETE FROM images WHERE id=$1', [prev.rows[0].image_id]);
  } else {
    const ins = await pool.query('INSERT INTO products (name, category, price, old_price, description, active, image_id, in_stock, featured) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id', [name, cat, price, old, desc, active, img, inStock, featured]);
    b.id = ins.rows[0].id;
  }
  const cur = await pool.query('SELECT image_id FROM products WHERE id=$1', [Number(b.id)]);
  res.json({ ok: true, id: Number(b.id), image_id: cur.rows[0] ? cur.rows[0].image_id : null });
}));
app.delete('/api/admin/products/:id', auth, wrap(async (req, res) => {
  const r = await pool.query('DELETE FROM products WHERE id=$1 RETURNING image_id', [Number(req.params.id)]);
  if (r.rows[0] && r.rows[0].image_id) await pool.query('DELETE FROM images WHERE id=$1', [r.rows[0].image_id]);
  res.json({ ok: true });
}));
app.get('/api/admin/new', auth, wrap(async (req, res) => { res.set('Cache-Control', 'no-store'); res.json((await pool.query('SELECT id, name, total, status, created_at, items FROM orders ORDER BY id DESC LIMIT 30')).rows); }));
app.get('/api/admin/orders', auth, wrap(async (req, res) => res.json((await pool.query('SELECT * FROM orders ORDER BY id DESC LIMIT 300')).rows)));
app.patch('/api/admin/orders/:id', auth, wrap(async (req, res) => {
  const b = req.body || {}, id = Number(req.params.id);
  if ('status' in b) {
    if (!['new', 'confirmed', 'preparing', 'onway', 'delivered', 'cancelled'].includes(b.status)) return res.status(400).json({ error: 'status' });
    await pool.query('UPDATE orders SET status=$1 WHERE id=$2', [b.status, id]);
  }
  if ('payment_status' in b) {
    if (!['pending', 'paid', 'rejected'].includes(b.payment_status)) return res.status(400).json({ error: 'payment' });
    await pool.query(`UPDATE orders SET payment_status=$1::text, withdrawn=CASE WHEN $1::text='paid' THEN withdrawn ELSE false END WHERE id=$2 AND payment_method<>'cod'`, [b.payment_status, id]);
  }
  if ('withdrawn' in b) {
    if (req.user.role !== 'owner') return res.status(403).json({ error: 'owner only' });
    await pool.query(`UPDATE orders SET withdrawn=$1 WHERE id=$2 AND payment_status='paid'`, [b.withdrawn === true, id]);
  }
  res.json({ ok: true });
}));
app.get('/api/admin/proof/:id', auth, wrap(async (req, res) => {
  const { rows } = await pool.query('SELECT mime, data FROM proofs WHERE id=$1', [Number(req.params.id) || 0]);
  if (!rows[0]) return res.sendStatus(404);
  res.set({ 'Content-Type': rows[0].mime, 'Cache-Control': 'private, max-age=3600' }).send(rows[0].data);
}));
app.post('/api/admin/withdraw', auth, owner, wrap(async (req, res) => {
  const r = await pool.query(`UPDATE orders SET withdrawn=true WHERE payment_status='paid' AND NOT withdrawn AND status<>'cancelled'`);
  res.json({ ok: true, count: r.rowCount });
}));

app.get('/api/admin/banners', auth, wrap(async (req, res) => res.json((await pool.query('SELECT * FROM banners ORDER BY position, id')).rows)));
app.post('/api/admin/banners', auth, wrap(async (req, res) => {
  const b = req.body || {}, title = clean(b.title, 80); if (!title) return res.status(400).json({ error: 'اكتب عنوان البانر' });
  const sub = clean(b.subtitle, 140), cta = clean(b.cta, 30), link = clean(b.link_cat, 40), tone = ['saffron', 'mint', 'coral', 'ink', 'sky'].includes(b.tone) ? b.tone : 'saffron', active = b.active !== false;
  const img = b.image ? await image(b.image) : null;
  if (b.image && !img) return res.status(400).json({ error: 'الصورة مش مناسبة (أقل من 1.5 ميجا)' });
  if (b.id) {
    const prev = await pool.query('SELECT image_id FROM banners WHERE id=$1', [Number(b.id)]);
    await pool.query('UPDATE banners SET title=$1, subtitle=$2, cta=$3, link_cat=$4, tone=$5, active=$6, image_id=COALESCE($7, image_id) WHERE id=$8', [title, sub, cta, link, tone, active, img, Number(b.id)]);
    if (img && prev.rows[0] && prev.rows[0].image_id) await pool.query('DELETE FROM images WHERE id=$1', [prev.rows[0].image_id]);
    const cur = await pool.query('SELECT image_id FROM banners WHERE id=$1', [Number(b.id)]);
    return res.json({ ok: true, id: Number(b.id), image_id: cur.rows[0] ? cur.rows[0].image_id : null });
  }
  const pos = (await pool.query('SELECT COALESCE(max(position),0)+1 p FROM banners')).rows[0].p;
  const r = await pool.query('INSERT INTO banners (title, subtitle, cta, link_cat, tone, active, image_id, position) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id, image_id', [title, sub, cta, link, tone, active, img, pos]);
  res.json({ ok: true, id: r.rows[0].id, image_id: r.rows[0].image_id });
}));
app.post('/api/admin/banners/:id/move', auth, wrap(async (req, res) => {
  const { rows } = await pool.query('SELECT id FROM banners ORDER BY position, id'), i = rows.findIndex(r => r.id === Number(req.params.id)), j = i + (req.body.dir === 'up' ? -1 : 1);
  if (i < 0 || j < 0 || j >= rows.length) return res.json({ ok: true });
  const ids = rows.map(r => r.id); [ids[i], ids[j]] = [ids[j], ids[i]];
  for (let k = 0; k < ids.length; k++) await pool.query('UPDATE banners SET position=$1 WHERE id=$2', [k + 1, ids[k]]);
  res.json({ ok: true });
}));
app.delete('/api/admin/banners/:id', auth, wrap(async (req, res) => {
  const r = await pool.query('DELETE FROM banners WHERE id=$1 RETURNING image_id', [Number(req.params.id)]);
  if (r.rows[0] && r.rows[0].image_id) await pool.query('DELETE FROM images WHERE id=$1', [r.rows[0].image_id]);
  res.json({ ok: true });
}));

app.get('/api/admin/coupons', auth, wrap(async (req, res) => res.json((await pool.query('SELECT * FROM coupons ORDER BY id DESC')).rows.map(c => ({ ...c, value: Number(c.value), min_order: Number(c.min_order) })))));
app.post('/api/admin/coupons', auth, wrap(async (req, res) => {
  const b = req.body || {}, code = clean(b.code, 30).toUpperCase().replace(/[^A-Z0-9_-]/g, ''), kind = b.kind === 'fixed' ? 'fixed' : 'percent', value = Number(b.value);
  if (code.length < 3) return res.status(400).json({ error: 'الكود حروف إنجليزي أو أرقام (3 على الأقل)' });
  if (!(value > 0) || (kind === 'percent' && value > 90)) return res.status(400).json({ error: kind === 'percent' ? 'نسبة الخصم من 1 لـ 90' : 'اكتب قيمة الخصم' });
  const min = Math.max(0, Number(b.min_order) || 0), max = Number(b.max_uses) > 0 ? Math.floor(Number(b.max_uses)) : null, active = b.active !== false;
  if (b.id) { await pool.query('UPDATE coupons SET kind=$1, value=$2, min_order=$3, max_uses=$4, active=$5 WHERE id=$6', [kind, value, min, max, active, Number(b.id)]); return res.json({ ok: true }); }
  const r = await pool.query('INSERT INTO coupons (code, kind, value, min_order, max_uses, active) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING RETURNING id', [code, kind, value, min, max, active]);
  r.rowCount ? res.json({ ok: true }) : res.status(409).json({ error: 'الكود ده موجود قبل كده' });
}));
app.delete('/api/admin/coupons/:id', auth, wrap(async (req, res) => { await pool.query('DELETE FROM coupons WHERE id=$1', [Number(req.params.id)]); res.json({ ok: true }); }));

app.get('/api/admin/categories', auth, wrap(async (req, res) => {
  const { rows } = await pool.query(`SELECT c.id, c.name, c.icon, c.position, (SELECT count(*)::int FROM products p WHERE p.category=c.name) AS products FROM categories c ORDER BY c.position, c.id`);
  res.json(rows);
}));
app.post('/api/admin/categories', auth, wrap(async (req, res) => {
  const b = req.body || {}, name = clean(b.name, 40), icon = clean(b.icon, 8);
  if (!name) return res.status(400).json({ error: 'اكتب اسم القسم' });
  if (b.id) {
    const old = await pool.query('SELECT name FROM categories WHERE id=$1', [Number(b.id)]);
    if (!old.rows[0]) return res.status(404).json({ error: 'مش موجود' });
    const clash = await pool.query('SELECT 1 FROM categories WHERE name=$1 AND id<>$2', [name, Number(b.id)]);
    if (clash.rowCount) return res.status(409).json({ error: 'القسم ده موجود قبل كده' });
    await pool.query('UPDATE categories SET name=$1, icon=$2 WHERE id=$3', [name, icon, Number(b.id)]);
    if (old.rows[0].name !== name) await pool.query('UPDATE products SET category=$1 WHERE category=$2', [name, old.rows[0].name]);
    return res.json({ ok: true, id: Number(b.id) });
  }
  const pos = (await pool.query('SELECT COALESCE(max(position),0)+1 p FROM categories')).rows[0].p;
  const r = await pool.query('INSERT INTO categories (name, icon, position) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id', [name, icon, pos]);
  r.rowCount ? res.json({ ok: true, id: r.rows[0].id }) : res.status(409).json({ error: 'القسم ده موجود قبل كده' });
}));
app.post('/api/admin/categories/preset', auth, wrap(async (req, res) => {
  let n = 0; for (const name of PRESET) { const pos = (await pool.query('SELECT COALESCE(max(position),0)+1 p FROM categories')).rows[0].p; n += (await pool.query('INSERT INTO categories (name, icon, position) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [name, '', pos])).rowCount; }
  res.json({ ok: true, added: n });
}));
app.post('/api/admin/categories/:id/move', auth, wrap(async (req, res) => {
  const { rows } = await pool.query('SELECT id FROM categories ORDER BY position, id'), i = rows.findIndex(r => r.id === Number(req.params.id)), j = i + (req.body.dir === 'up' ? -1 : 1);
  if (i < 0 || j < 0 || j >= rows.length) return res.json({ ok: true });
  const ids = rows.map(r => r.id); [ids[i], ids[j]] = [ids[j], ids[i]];
  for (let k = 0; k < ids.length; k++) await pool.query('UPDATE categories SET position=$1 WHERE id=$2', [k + 1, ids[k]]);
  res.json({ ok: true });
}));
app.delete('/api/admin/categories/:id', auth, wrap(async (req, res) => {
  const r = await pool.query('DELETE FROM categories WHERE id=$1 RETURNING name', [Number(req.params.id)]);
  if (r.rows[0]) {
    await pool.query(`UPDATE products SET category='عام' WHERE category=$1`, [r.rows[0].name]);
    await pool.query(`INSERT INTO categories (name, position) SELECT 'عام', 999 WHERE EXISTS (SELECT 1 FROM products WHERE category='عام') ON CONFLICT DO NOTHING`);
  }
  res.json({ ok: true });
}));
app.delete('/api/admin/orders/:id', auth, owner, wrap(async (req, res) => { await pool.query('DELETE FROM orders WHERE id=$1', [Number(req.params.id)]); await pool.query("SELECT setval(pg_get_serial_sequence('orders','id'), COALESCE((SELECT max(id) FROM orders),0)+1, false)"); res.json({ ok: true }); }));
app.post('/api/admin/settings', auth, wrap(async (req, res) => {
  const b = req.body || {}, out = {};
  if ('whatsapp' in b) { const w = clean(b.whatsapp, 20).replace(/\D/g, ''); if (w.length < 8) return res.status(400).json({ error: 'whatsapp' }); out.whatsapp = w; }
  for (const k of ['address', 'hours', 'facebook', 'instagram', 'tiktok', 'announcement', 'messenger', 'vodafone_name', 'instapay_handle', 'instapay_name']) if (k in b) out[k] = clean(b[k], 200);
  if ('vodafone_number' in b) out.vodafone_number = clean(b.vodafone_number, 20).replace(/[^\d+]/g, '');
  for (const k of ['pay_cod', 'pay_vodafone', 'pay_instapay']) if (k in b) out[k] = b[k] === true || b[k] === '1' ? '1' : '0';
  if ('banner_auto' in b) out.banner_auto = b.banner_auto === '0' ? '0' : '1';
  if ('banner_pin' in b) out.banner_pin = String(Math.max(0, parseInt(b.banner_pin, 10) || 0));
  for (const k of ['shipping_fee', 'free_over']) if (k in b) out[k] = String(Math.max(0, Number(b[k]) || 0));
  for (const [k, v] of Object.entries(out)) await pool.query(`INSERT INTO settings (key, value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value`, [k, v]);
  res.json({ ok: true });
}));
app.get('/api/admin/stats', auth, wrap(async (req, res) => {
  const tz = `(created_at AT TIME ZONE 'Africa/Cairo')`;
  const [t, w, n, p, top, wal] = await Promise.all([
    pool.query(`SELECT count(*)::int c, COALESCE(sum(total) FILTER (WHERE status<>'cancelled'),0)::float s FROM orders WHERE ${tz}::date = (now() AT TIME ZONE 'Africa/Cairo')::date`),
    pool.query(`SELECT to_char(${tz},'YYYY-MM-DD') d, count(*)::int c, COALESCE(sum(total) FILTER (WHERE status<>'cancelled'),0)::float s FROM orders WHERE created_at > now() - interval '9 days' GROUP BY d`),
    pool.query(`SELECT count(*)::int c FROM orders WHERE status='new'`),
    pool.query(`SELECT count(*)::int c, count(*) FILTER (WHERE active)::int a, count(*) FILTER (WHERE NOT in_stock)::int o FROM products`),
    pool.query(`SELECT COALESCE(sum(total) FILTER (WHERE status<>'cancelled'),0)::float s, count(*)::int c FROM orders WHERE created_at > now() - interval '30 days'`),
    pool.query(`SELECT COALESCE(sum(total) FILTER (WHERE payment_status='paid' AND NOT withdrawn AND status<>'cancelled'),0)::float held,
      COALESCE(sum(total) FILTER (WHERE payment_status='paid' AND withdrawn),0)::float taken,
      count(*) FILTER (WHERE payment_status='pending' AND status<>'cancelled')::int pending FROM orders`)]);
  res.json({ today: t.rows[0], days: w.rows, newOrders: n.rows[0].c, products: p.rows[0], month: top.rows[0], wallet: wal.rows[0], today_key: (await pool.query(`SELECT to_char(now() AT TIME ZONE 'Africa/Cairo','YYYY-MM-DD') d`)).rows[0].d });
}));
app.get('/api/admin/users', auth, owner, wrap(async (req, res) => res.json((await pool.query('SELECT id, username, role FROM admins ORDER BY id')).rows)));
app.post('/api/admin/users', auth, owner, wrap(async (req, res) => {
  const u = clean(req.body.username, 40).toLowerCase(), p = String(req.body.password || '');
  if (!/^[a-z0-9_.-]{3,40}$/.test(u) || p.length < 10) return res.status(400).json({ error: 'اسم المستخدم حروف إنجليزي/أرقام (3 على الأقل) وكلمة السر 10 على الأقل' });
  const r = await pool.query(`INSERT INTO admins (username, pass) VALUES ($1,$2) ON CONFLICT DO NOTHING RETURNING id`, [u, hash(p)]);
  r.rowCount ? res.json({ ok: true }) : res.status(409).json({ error: 'الاسم ده موجود قبل كده' });
}));
app.delete('/api/admin/users/:id', auth, owner, wrap(async (req, res) => {
  if (Number(req.params.id) === req.user.id) return res.status(400).json({ error: 'مينفعش تمسح نفسك' });
  await pool.query(`DELETE FROM admins WHERE id=$1 AND role<>'owner'`, [Number(req.params.id)]); res.json({ ok: true });
}));

const page = n => [path.join(__dirname, 'public', n), path.join(__dirname, n)].find(p => fs.existsSync(p));
const send = n => (req, res) => { const f = page(n); f ? res.sendFile(f) : res.status(404).send('الملف ' + n + ' مش موجود على GitHub'); };
app.get('/api/admin/today', auth, wrap(async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const w = `status<>'cancelled' AND (created_at AT TIME ZONE 'Africa/Cairo')::date = (now() AT TIME ZONE 'Africa/Cairo')::date`;
  const [o, p] = await Promise.all([pool.query(`SELECT count(*)::int c, COALESCE(sum(total),0)::float s FROM orders WHERE ${w}`),
    pool.query(`SELECT i->>'name' name, sum((i->>'qty')::int)::int qty FROM orders, jsonb_array_elements(items) i WHERE ${w} GROUP BY 1 ORDER BY 2 DESC, 1`)]);
  res.json({ orders: o.rows[0].c, total: o.rows[0].s, items: p.rows.reduce((a, r) => a + r.qty, 0), products: p.rows });
}));
app.post('/api/admin/reset-orders', auth, owner, wrap(async (req, res) => {
  if (req.body.confirm !== 'RESET') return res.status(400).json({ error: 'confirm' });
  await pool.query('TRUNCATE orders RESTART IDENTITY');
  res.json({ ok: true });
}));
app.post('/api/admin/demo-products', auth, owner, wrap(async (req, res) => {
  let added = 0;
  for (const [n, c, price] of [['أرز مصري ١ كجم', 'بقالة وتموين', 35], ['مكرونة قلم ٤٠٠ جم', 'بقالة وتموين', 15], ['زيت عباد الشمس ١ لتر', 'بقالة وتموين', 85], ['سكر أبيض ١ كجم', 'بقالة وتموين', 35], ['دقيق فاخر ١ كجم', 'بقالة وتموين', 28], ['صلصة طماطم ٣٠٠ جم', 'معلبات ومجمدات', 25], ['تونة قطع ١٤٠ جم', 'معلبات ومجمدات', 65], ['فول مدمس ٤٠٠ جم', 'معلبات ومجمدات', 20], ['لبن كامل الدسم ١ لتر', 'ألبان وبيض', 48], ['جبنة بيضاء ٥٠٠ جم', 'ألبان وبيض', 70], ['بيض ٣٠ بيضة', 'ألبان وبيض', 170], ['شاي ناعم ٢٥٠ جم', 'مشروبات', 70], ['مياه معدنية ١.٥ لتر', 'مشروبات', 10], ['مسحوق غسيل ٢.٥ كجم', 'منظفات', 190], ['سائل أطباق ١ لتر', 'منظفات', 45], ['مناديل ورقية ٥ عبوات', 'عناية شخصية', 75]]) {
    await pool.query('INSERT INTO categories (name, position) SELECT $1::text, COALESCE(max(position),0)+1 FROM categories ON CONFLICT DO NOTHING', [c]);
    const r = await pool.query('INSERT INTO products (name, category, price, description, active, in_stock, featured) SELECT $1::text, $2::text, $3::numeric, $4::text, true, true, false WHERE NOT EXISTS (SELECT 1 FROM products WHERE name=$1::text)', [n, c, price, '']);
    added += r.rowCount;
  }
  res.json({ added });
}));
app.get(['/', '/index.html'], send('index.html'));
app.get(['/admin', '/admin.html'], (req, res) => { res.set('X-Robots-Tag', 'noindex'); send('admin.html')(req, res); });

app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: '7d', index: false,
  setHeaders: (res, f) => {
    if (/[\\/]assets[\\/]/.test(f)) res.set('Cache-Control', 'public, max-age=31536000, immutable');
    if (/\.(html|js)$/.test(f) && !/[\\/]assets[\\/]/.test(f)) res.set('Cache-Control', 'no-cache');
    if (/sw\.js$|manifest\.webmanifest$/.test(f)) res.set('Cache-Control', 'no-cache');
    if (/\.webmanifest$/.test(f)) res.type('application/manifest+json');
    if (/sw\.js$/.test(f)) res.set('Service-Worker-Allowed', '/');
  }
}));

app.use((err, req, res, next) => { console.error(err.message); if (res.headersSent) return next(err); res.status(err.status || 500).json({ error: 'server' }); });
init().then(() => app.listen(process.env.PORT || 3000, () => console.log('ثمرة التوحيد شغال'))).catch(e => { console.error(e); process.exit(1); });
