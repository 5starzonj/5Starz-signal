'use strict'
// 5starz web server: website, email-code login, Stripe subscriptions and a cached
// Coinbase + Kalshi data feed for subscribers. No npm packages needed (Node 20+).

const http = require('node:http')
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')

// ---------- settings ----------
try {
  for (const line of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
} catch {}
const E = process.env
const PROD = E.NODE_ENV === 'production'
const PORT = +E.PORT || 3000
const cfg = {
  base: (E.BASE_URL || `http://localhost:${PORT}`).replace(/\/$/, ''),
  stripe: E.STRIPE_SECRET_KEY || '',
  price: E.STRIPE_PRICE_ID || '',
  secret: E.SESSION_SECRET || '',
  resend: E.RESEND_API_KEY || '',
  from: E.EMAIL_FROM || '5starz <onboarding@resend.dev>',
  priceLabel: E.PRICE_LABEL || '$19 / month',
  trial: Math.max(0, Math.floor(+E.TRIAL_DAYS || 0)),
  brand: E.BUSINESS_NAME || '5starz',
  support: E.SUPPORT_EMAIL || '',
  admins: (E.ADMIN_EMAILS || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean),
}
if (PROD) {
  const missing = ['BASE_URL', 'SESSION_SECRET', 'STRIPE_SECRET_KEY', 'STRIPE_PRICE_ID', 'RESEND_API_KEY', 'EMAIL_FROM']
    .filter(k => !E[k])
  if (missing.length) { console.error('Missing settings: ' + missing.join(', ')); process.exit(1) }
}
if (!cfg.secret) {
  cfg.secret = crypto.randomBytes(32).toString('hex')
  console.warn('SESSION_SECRET not set: using a temporary one, so logins reset when the server restarts.')
}
// Test mode on your own computer: with no Stripe key, any verified email gets in.
const DEV_OPEN = !cfg.stripe && !PROD
if (DEV_OPEN) console.warn('No STRIPE_SECRET_KEY: running in local test mode (everyone who logs in has access).')
if (!cfg.resend) console.warn('No RESEND_API_KEY: login codes are printed here instead of emailed.')

// ---------- signed tokens and cookies ----------
const hmac = s => crypto.createHmac('sha256', cfg.secret).update(s).digest('base64url')
const sameStr = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b))
function sign(obj) { const p = Buffer.from(JSON.stringify(obj)).toString('base64url'); return p + '.' + hmac(p) }
function unsign(tok) {
  if (typeof tok !== 'string') return null
  const i = tok.lastIndexOf('.')
  if (i < 1) return null
  const p = tok.slice(0, i)
  if (!sameStr(tok.slice(i + 1), hmac(p))) return null
  try {
    const o = JSON.parse(Buffer.from(p, 'base64url').toString())
    return o.x && o.x < Date.now() ? null : o
  } catch { return null }
}
function cookies(req) {
  const out = {}
  for (const part of (req.headers.cookie || '').split(/;\s*/)) {
    const i = part.indexOf('=')
    if (i > 0) try { out[part.slice(0, i)] = decodeURIComponent(part.slice(i + 1)) } catch {}
  }
  return out
}
const SECURE = cfg.base.startsWith('https://')
function setCookie(res, name, value, maxAgeSec) {
  const c = `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${SECURE ? '; Secure' : ''}`
  const prev = res.getHeader('Set-Cookie')
  res.setHeader('Set-Cookie', prev ? [].concat(prev, c) : c)
}
const SESSION_DAYS = 30
function startSession(res, email) {
  setCookie(res, 'sz', sign({ e: email, x: Date.now() + SESSION_DAYS * 864e5 }), SESSION_DAYS * 86400)
}
const sessionEmail = req => unsign(cookies(req).sz)?.e || null

// ---------- small helpers ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const validEmail = e => typeof e === 'string' && e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
const hits = new Map()
function limited(key, max, ms) {
  const now = Date.now(), list = (hits.get(key) || []).filter(t => now - t < ms)
  list.push(now); hits.set(key, list)
  return list.length > max
}
setInterval(() => { const now = Date.now(); for (const [k, l] of hits) if (!l.some(t => now - t < 36e5)) hits.delete(k) }, 6e5).unref()
const ip = req => (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '?'

// ---------- Stripe ----------
function form(obj, prefix = '', out = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue
    const key = prefix ? `${prefix}[${k}]` : k
    if (typeof v === 'object') form(v, key, out)
    else out.push(encodeURIComponent(key) + '=' + encodeURIComponent(v))
  }
  return out.join('&')
}
async function stripe(method, p, body) {
  const r = await fetch('https://api.stripe.com/v1/' + p, {
    method,
    headers: { Authorization: 'Bearer ' + cfg.stripe, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body ? form(body) : undefined,
    signal: AbortSignal.timeout(15000),
  })
  const j = await r.json()
  if (!r.ok) throw Error(j.error?.message || 'Stripe error ' + r.status)
  return j
}
const subCache = new Map()
const OK_STATUS = ['active', 'trialing', 'past_due']
async function access(email, fresh = false) {
  email = email.toLowerCase()
  if (cfg.admins.includes(email)) return { ok: true, status: 'owner' }
  if (DEV_OPEN) return { ok: true, status: 'test mode' }
  const c = subCache.get(email)
  if (!fresh && c && Date.now() - c.at < 10 * 60e3) return c
  const customers = await stripe('GET', 'customers?limit=20&email=' + encodeURIComponent(email))
  let out = { ok: false, status: 'none', customer: customers.data[0]?.id || null }
  outer: for (const cu of customers.data) {
    const subs = await stripe('GET', 'subscriptions?status=all&limit=20&customer=' + cu.id)
    for (const s of subs.data) if (OK_STATUS.includes(s.status)) { out = { ok: true, status: s.status, customer: cu.id }; break outer }
  }
  out.at = Date.now()
  subCache.set(email, out)
  return out
}

// ---------- email ----------
async function sendEmail(to, subject, text, htmlBody) {
  if (!cfg.resend) { console.log(`[email to ${to}] ${subject}\n${text}`); return }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + cfg.resend, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: cfg.from, to: [to], subject, text, html: htmlBody }),
    signal: AbortSignal.timeout(15000),
  })
  if (!r.ok) throw Error('Email failed: ' + r.status + ' ' + (await r.text()).slice(0, 200))
}
const sendCode = (email, code) => sendEmail(email, `Your 5starz code: ${code}`,
  `Your 5starz login code is ${code}. It expires in 10 minutes. If you didn't ask for it, ignore this email.`,
  `<div style="font-family:Arial,sans-serif;background:#0e0f11;color:#f7f7f8;padding:32px;border-radius:16px;max-width:420px">
<p style="font-size:18px;font-weight:700;margin:0 0 16px">5starz</p>
<p style="margin:0 0 8px;color:#a3a5ae">Your login code</p>
<p style="font-size:34px;letter-spacing:6px;font-weight:700;margin:0 0 16px">${code}</p>
<p style="color:#a3a5ae;font-size:13px;margin:0">It expires in 10 minutes. If you didn't ask for it, ignore this email.</p></div>`)

// ---------- market data, tracker, alerts ----------
const market = require('./lib/market')
const tracker = require('./lib/tracker')
const alerts = require('./lib/alerts')
alerts.configure({ subject: cfg.support ? 'mailto:' + cfg.support : cfg.base.startsWith('https://') ? cfg.base : 'mailto:alerts@example.com' })
tracker.on(entry => alerts.notify(entry, { access, sendEmail, base: cfg.base }))

// ---------- pages ----------
const read = f => fs.readFileSync(path.join(__dirname, 'site', f), 'utf8')
const files = {}
for (const f of ['landing.html', 'login.html', 'account.html', 'legal.html', 'app.html']) files[f] = read(f)
const TYPES = { '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }
const statics = {}
for (const f of ['hero.webp', 'screenshot.png', 'favicon.svg', 'app.css', 'app.js', 'engine.js', 'sample.js', 'inter.woff2', 'sw.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'])
  statics['/' + f] = [TYPES[path.extname(f)], fs.readFileSync(path.join(__dirname, 'site', f))]
// Styles and scripts change with each deploy, so browsers re-check them; images can be kept longer.
const cacheFor = p => /\.(css|js|webmanifest)$/.test(p) ? 'no-cache' : 'public, max-age=86400'
function page(file, vars = {}) {
  const all = {
    BRAND: cfg.brand, PRICE: cfg.priceLabel, YEAR: new Date().getFullYear(),
    TRIAL: cfg.trial ? `${cfg.trial}-day free trial, then ${cfg.priceLabel}.` : 'Billed monthly.',
    CTA: cfg.trial ? `Start your ${cfg.trial}-day free trial` : `Subscribe for ${cfg.priceLabel}`,
    SUPPORT: cfg.support ? `<a href="mailto:${esc(cfg.support)}">${esc(cfg.support)}</a>` : '',
    SUPPORT_TEXT: cfg.support || 'the email on our website',
    ...vars,
  }
  return files[file].replace(/\{\{(\w+)\}\}/g, (m, k) => k in all ? (k === 'SUPPORT' || k === 'BODY' ? all[k] : esc(all[k])) : m)
}
const LEGAL = {
  terms: ['Terms of Service', `
<p>By subscribing to or using {{BRAND}} ("the service") you agree to these terms.</p>
<h2>What the service is</h2><p>{{BRAND}} shows automated, rule-based indicator readings for BTC/USD, labelled Bullish, Bearish or Wait, plus backtests of those rules on past data. The same readings are shown to every subscriber. They are not tailored to you, your finances or your goals.</p>
<h2>No financial advice</h2><p>Nothing in the service is financial, investment, trading or legal advice, or a recommendation to buy or sell anything. You decide what to trade and you are fully responsible for your results. Read the <a href="/risk">risk disclosure</a>.</p>
<h2>No guarantees</h2><p>Signals can be wrong, late or unavailable. Past and backtested results do not predict future results. Market data comes from third parties (Coinbase, Kalshi) and may be delayed, incomplete or inaccurate.</p>
<h2>Subscription and billing</h2><p>Subscriptions renew automatically each month until you cancel. You can cancel at any time from your account page; access continues until the end of the paid period. Payments are processed by Stripe. Except where the law requires otherwise, payments are not refundable.</p>
<h2>Your account</h2><p>Your subscription is for one person. Don't share your login, resell access or copy the service. We may suspend accounts that break these terms.</p>
<h2>Limitation of liability</h2><p>The service is provided "as is". To the fullest extent allowed by law, {{BRAND}} is not liable for any trading losses or indirect damages, and our total liability is limited to the amount you paid in the last month.</p>
<h2>Changes</h2><p>We may update the service, its price or these terms. We'll tell subscribers about price changes before they apply.</p>
<h2>Contact</h2><p>Questions: {{SUPPORT}}</p>`],
  privacy: ['Privacy Policy', `
<h2>What we collect</h2><p>Your email address, so you can log in, and your subscription status from Stripe. Stripe collects and stores your payment details; we never see your full card number.</p>
<h2>Cookies</h2><p>We use one login cookie to keep you signed in. No advertising or tracking cookies.</p>
<h2>Who we share it with</h2><p>Stripe (payments), our email provider (to send login codes) and our hosting provider. We don't sell your information. Market data is fetched by our server; your details are never sent to Coinbase or Kalshi.</p>
<h2>Your choices</h2><p>To delete your account or ask what we hold about you, contact {{SUPPORT}}.</p>`],
  risk: ['Risk Disclosure', `
<p><strong>Trading crypto and event contracts is risky. You can lose all the money you put in.</strong></p>
<p>{{BRAND}} provides general, impersonal market information produced by fixed indicator rules. It is not financial advice and does not take your situation into account. {{BRAND}} does not manage accounts, place trades or hold money for anyone.</p>
<p>Signals can be wrong. A high hit rate does not mean a profit: on Kalshi, what you pay for a contract and the fees decide whether a strategy makes money. Backtests use past data and usually look better than live trading.</p>
<p>Kalshi's BTC 15-minute markets settle on the CF Benchmarks BRTI index, which can differ from the Coinbase prices the signals use. Always check each market's rules on Kalshi.</p>
<p>Only trade money you can afford to lose. Consider talking to a licensed professional before trading.</p>`],
}

// ---------- server ----------
function send(res, code, type, body, extra = {}) {
  res.writeHead(code, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY', ...extra })
  res.end(body)
}
const html = (res, body, code = 200) => send(res, code, 'text/html; charset=utf-8', body, { 'Cache-Control': 'no-store' })
const json = (res, code, obj) => send(res, code, 'application/json', JSON.stringify(obj), { 'Cache-Control': 'no-store' })
const redirect = (res, to) => { res.writeHead(303, { Location: to, 'Cache-Control': 'no-store' }); res.end() }
async function body(req) {
  let data = ''
  for await (const chunk of req) { data += chunk; if (data.length > 10000) throw Error('too big') }
  try { return JSON.parse(data || '{}') } catch { return {} }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, cfg.base)
  const p = url.pathname
  try {
    if (req.method === 'POST') {
      const origin = req.headers.origin
      if (origin && origin !== cfg.base) return json(res, 403, { error: 'Wrong origin' })
    }

    // pages
    if (req.method === 'GET' && p === '/') return html(res, page('landing.html'))
    if (req.method === 'GET' && p === '/login') return html(res, page('login.html'))
    if (req.method === 'GET' && LEGAL[p.slice(1)]) {
      const [title, text] = LEGAL[p.slice(1)]
      const supportLink = cfg.support ? `<a href="mailto:${esc(cfg.support)}">${esc(cfg.support)}</a>` : 'the email on our website'
      return html(res, page('legal.html', { TITLE: title, BODY: text.replace(/\{\{(\w+)\}\}/g, (m, k) => ({ BRAND: esc(cfg.brand), SUPPORT: supportLink }[k] ?? m)) }))
    }
    if (req.method === 'GET' && statics[p]) return send(res, 200, statics[p][0], statics[p][1], { 'Cache-Control': cacheFor(p), ...(p === '/sw.js' ? { 'Service-Worker-Allowed': '/' } : {}) })
    if (req.method === 'GET' && p === '/api/public-record') return json(res, 200, tracker.publicRecord())
    if (req.method === 'GET' && p === '/healthz') return send(res, 200, 'text/plain', 'ok')

    if (req.method === 'GET' && p === '/app') {
      const email = sessionEmail(req)
      if (!email) return redirect(res, '/login')
      const a = await access(email)
      if (!a.ok) return redirect(res, '/account')
      return html(res, files['app.html'])
    }
    if (req.method === 'GET' && p === '/account') {
      const email = sessionEmail(req)
      if (!email) return redirect(res, '/login')
      const a = await access(email, url.searchParams.has('refresh'))
      const label = { owner: 'Owner access', 'test mode': 'Local test mode', active: 'Active', trialing: 'Free trial', past_due: 'Payment due: update your card' }[a.status] || 'No active subscription'
      return html(res, page('account.html', { EMAIL: email, STATUS: label, HAS: a.ok ? 'yes' : 'no', PORTAL: a.customer && !DEV_OPEN ? 'yes' : 'no' }))
    }
    // After Stripe Checkout: log the buyer straight in.
    if (req.method === 'GET' && p === '/welcome') {
      const id = url.searchParams.get('session_id') || ''
      if (!/^cs_[A-Za-z0-9_]+$/.test(id) || DEV_OPEN) return redirect(res, '/login')
      const s = await stripe('GET', 'checkout/sessions/' + id)
      const email = (s.customer_details?.email || s.customer_email || '').toLowerCase()
      if (s.status !== 'complete' || !email) return redirect(res, '/#pricing')
      subCache.delete(email)
      startSession(res, email)
      return redirect(res, '/app')
    }

    // login: email -> 6-digit code -> session
    if (req.method === 'POST' && p === '/api/login/start') {
      const email = String((await body(req)).email || '').trim().toLowerCase()
      if (!validEmail(email)) return json(res, 400, { error: 'Enter a valid email address.' })
      if (limited('ip:' + ip(req), 10, 6e5) || limited('send:' + email, 3, 6e5)) return json(res, 429, { error: 'Too many codes requested. Wait 10 minutes and try again.' })
      const code = String(crypto.randomInt(0, 1e6)).padStart(6, '0')
      await sendCode(email, code)
      setCookie(res, 'szp', sign({ e: email, h: hmac('code:' + email + ':' + code), x: Date.now() + 6e5 }), 600)
      return json(res, 200, { ok: true })
    }
    if (req.method === 'POST' && p === '/api/login/verify') {
      const code = String((await body(req)).code || '').replace(/\D/g, '')
      const pend = unsign(cookies(req).szp)
      if (!pend) return json(res, 400, { error: 'That code expired. Request a new one.' })
      if (limited('try:' + pend.e, 6, 6e5)) return json(res, 429, { error: 'Too many tries. Request a new code in 10 minutes.' })
      if (code.length !== 6 || !sameStr(hmac('code:' + pend.e + ':' + code), pend.h)) return json(res, 400, { error: 'Wrong code. Check the email and try again.' })
      setCookie(res, 'szp', '', 0)
      startSession(res, pend.e)
      const a = await access(pend.e, true)
      return json(res, 200, { ok: true, next: a.ok ? '/app' : '/account' })
    }
    if (req.method === 'POST' && p === '/api/logout') { setCookie(res, 'sz', '', 0); return json(res, 200, { ok: true }) }

    // billing
    if (req.method === 'POST' && p === '/api/checkout') {
      if (DEV_OPEN) return json(res, 200, { url: '/login' })
      const email = sessionEmail(req)
      const s = await stripe('POST', 'checkout/sessions', {
        mode: 'subscription',
        line_items: { 0: { price: cfg.price, quantity: 1 } },
        success_url: cfg.base + '/welcome?session_id={CHECKOUT_SESSION_ID}',
        cancel_url: cfg.base + '/#pricing',
        allow_promotion_codes: 'true',
        customer_email: email || undefined,
        subscription_data: cfg.trial ? { trial_period_days: cfg.trial } : undefined,
      })
      return json(res, 200, { url: s.url })
    }
    if (req.method === 'POST' && p === '/api/portal') {
      const email = sessionEmail(req)
      if (!email) return json(res, 401, { error: 'Log in first.' })
      const a = await access(email)
      if (!a.customer) return json(res, 400, { error: 'No billing account found for this email.' })
      const s = await stripe('POST', 'billing_portal/sessions', { customer: a.customer, return_url: cfg.base + '/account?refresh' })
      return json(res, 200, { url: s.url })
    }

    // ---------- members only ----------
    if (p.startsWith('/api/') && ['proxy', 'watchlist', 'record', 'edge', 'alerts', 'alerts/test', 'push/subscribe', 'push/unsubscribe'].includes(p.slice(5))) {
      const email = sessionEmail(req)
      if (!email) return json(res, 401, { error: 'Log in' })
      if (!(await access(email)).ok) return json(res, 402, { error: 'Subscription needed' })
      if (limited('feed:' + email, 900, 6e4)) return json(res, 429, { error: 'Slow down' })

      if (req.method === 'GET' && p === '/api/proxy') {
        const r = market.route(url.searchParams.get('u') || '')
        if (!r) return json(res, 400, { error: 'Not allowed' })
        try { return send(res, 200, 'application/json', await market.cached(r.key, r.ttl, r.url), { 'Cache-Control': 'no-store' }) }
        catch { return json(res, 502, { error: 'Market data unavailable' }) }
      }
      if (req.method === 'GET' && p === '/api/watchlist') return json(res, 200, tracker.watchlist())
      if (req.method === 'GET' && p === '/api/record') {
        const mode = url.searchParams.get('mode') === 'scalp' ? 'scalp' : 'kalshi', n = [3, 4, 5].includes(+url.searchParams.get('n')) ? +url.searchParams.get('n') : 4
        return json(res, 200, tracker.recordView(mode, n))
      }
      if (req.method === 'GET' && p === '/api/edge') return json(res, 200, tracker.edgeView())
      if (req.method === 'GET' && p === '/api/alerts') return json(res, 200, { ...alerts.prefs(email), vapid: alerts.publicKey(), emailReady: !!cfg.resend })
      if (req.method === 'POST' && p === '/api/alerts') return json(res, 200, alerts.setPrefs(email, await body(req)))
      if (req.method === 'POST' && p === '/api/push/subscribe') {
        try { return json(res, 200, alerts.subscribe(email, (await body(req)).subscription)) } catch { return json(res, 400, { error: 'This browser did not give a valid push subscription.' }) }
      }
      if (req.method === 'POST' && p === '/api/push/unsubscribe') return json(res, 200, alerts.unsubscribe(email, String((await body(req)).endpoint || '')))
      if (req.method === 'POST' && p === '/api/alerts/test') {
        if (limited('test:' + email, 5, 6e5)) return json(res, 429, { error: 'Too many tests. Try again in a few minutes.' })
        return json(res, 200, await alerts.test(email, { sendEmail, base: cfg.base }))
      }
    }

    return html(res, page('legal.html', { TITLE: 'Page not found', BODY: '<p><a href="/">Back to 5starz</a></p>' }), 404)
  } catch (e) {
    console.error(req.method, p, e.message)
    if (p.startsWith('/api/')) return json(res, 500, { error: 'Something went wrong. Try again.' })
    return html(res, page('legal.html', { TITLE: 'Something went wrong', BODY: '<p>Please try again in a minute. <a href="/">Back to 5starz</a></p>' }), 500)
  }
})

if (require.main === module) { tracker.start(); server.listen(PORT, () => console.log(`5starz running at ${cfg.base}`)) }
module.exports = { sign, unsign, server, tracker }
