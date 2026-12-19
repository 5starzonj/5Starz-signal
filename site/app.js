'use strict'
// 5starz app logic. Styling lives in app.css; this file never needs to change for a restyle.
// It relies on the element ids and data-* attributes in app.html, and on the class names
// listed in STYLE-GUIDE.md.

const $ = id => document.getElementById(id), $$ = sel => [...document.querySelectorAll(sel)]
const icons = {
  activity: 'M2 12h5l3-9 4 18 3-9h5', history: 'M3 4v6h6M3.5 9A9 9 0 1 1 4 16 M12 7v5l3 2',
  bell: 'M6 9a6 6 0 0 1 12 0c0 6 3 6.5 3 8H3c0-1.5 3-2 3-8ZM10 21q2 2 4 0',
  settings: 'M9.6 2h4.8l.5 2.6 2.1 1.2 2.6-.8 2.3 4.1-2 1.8v2.2l2 1.8-2.3 4.1-2.6-.8-2.1 1.2-.5 2.6H9.6l-.5-2.6L7 18.2l-2.6.8-2.3-4.1 2-1.8v-2.2l-2-1.8L4.4 5l2.6.8 2.1-1.2ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0',
  pause: 'M7 4v16M17 4v16', line: 'M2 17l7-7 4 4 9-10', candles: 'M6 2v4m-3 0h6v9H3zM6 15v5M17 4v5m-3 0h6v9h-6zM17 18v4', expand: 'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-9v.2', right: 'M4 12h16m-6-6 6 6-6 6', play: 'M6 3l14 9-14 9Z', close: 'M6 6l12 12M6 18 18 6',
  up: 'M2 17l7-7 4.5 4.5L22 6m-7 0h7v7', down: 'M2 7l7 7 4.5-4.5L22 18m-7 0h7v-7',
  ne: 'M5 19 19 5M6 5h13v13', se: 'M5 5l14 14M6 19h13V6', flat: 'M4 12h16', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
  bolt: 'M14 2 3 14h8l-1 8 11-13h-8Z', clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
  db: 'M3 6a9 3.5 0 1 0 18 0A9 3.5 0 1 0 3 6v12a9 3.5 0 0 0 18 0V6M3 12a9 3.5 0 0 0 18 0',
  trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0ZM7 6H4q0 4 3 5M17 6h3q0 4-3 5', spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z',
  star: 'M12 1.8l3.15 6.34 7 1.02-5.08 4.95 1.2 7L12 17.8l-6.27 3.31 1.2-7L1.85 9.16l7-1.02Z',
}
const icon = (name, w = 19, fill = false, cls = '') => `<svg aria-hidden="true" class="${name === 'pause' ? 'pause ' : ''}${cls}" viewBox="0 0 24 24" width="${w}" height="${w}" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${name === 'pause' ? 4 : 1.75}" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`
$$('i[data-i]').forEach(e => e.outerHTML = icon(e.dataset.i))

// ---------- formatting ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const dirClass = d => d > 0 ? 'up' : d < 0 ? 'down' : 'flat'
const nameDir = d => d > 0 ? 'Bullish' : d < 0 ? 'Bearish' : 'Wait'
const arrow = d => icon(d > 0 ? 'ne' : d < 0 ? 'se' : 'flat', 15)
const now = () => Math.floor(Date.now() / 1000), startOf = (t, step) => t - t % step
const fmt = (v, d = 2) => Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
const dp = v => v >= 1000 ? 2 : v >= 1 ? 3 : 5
const usd = (v, d) => v !== null && v !== undefined && Number.isFinite(v) ? '$' + fmt(v, d ?? dp(v)) : '—'
const signed = (v, d = 2) => v > 0 ? '+' + fmt(v, d) : fmt(v, d)
const pct = (v, d = 2) => signed(100 * v, d) + '%'
const cents = v => (v >= 0 ? '+' : '−') + Math.round(Math.abs(v) * 100) + '¢'
const clock = (t, secs = false) => new Date(t * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', ...(secs ? { second: '2-digit' } : {}) })
const stamp = t => new Date(t * 1000).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
const csvStamp = t => { const d = new Date(t * 1000), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) }
const countdown = s => [Math.floor(s / 60), s % 60].map(n => String(n).padStart(2, '0')).join(':')
const stars = n => '<span class="stars" aria-hidden="true">' + [1, 2, 3, 4, 5].map(k => icon('star', 16, k <= n, k > n ? 'empty' : '')).join('') + '</span>'
const rate = (h, c) => c ? fmt(100 * h / c, 1) + '%' : '—'

// ---------- coins ----------
const COINS = { BTC: ['Bitcoin', '#f7931a'], ETH: ['Ethereum', '#627eea'], SOL: ['Solana', '#9b5cff'], XRP: ['XRP', '#8a94a6'], DOGE: ['Dogecoin', '#c2a633'], ADA: ['Cardano', '#2a6df4'], AVAX: ['Avalanche', '#e84142'], LINK: ['Chainlink', '#2a5ada'], LTC: ['Litecoin', '#7d93c4'] }
const badge = (c, s = 26) => `<span class="coin" style="--c:${COINS[c]?.[1] || '#888'};width:${s}px;height:${s}px;font-size:${Math.round(s * .38)}px" aria-hidden="true">${esc(c.slice(0, c.length > 3 ? 2 : 3))}</span>`

// ---------- settings ----------
let prefs = { n: 4, cost: 10, mode: 'scalp', frame: 60, style: 'candles', sym: 'BTC', watch: ['BTC', 'ETH', 'SOL', 'XRP', 'DOGE'], scale: 1, gap: .25 }
const key = '5starz.v1'
try {
  const p = JSON.parse(localStorage.getItem(key))
  for (const [k, arr] of Object.entries({ n: [3, 4, 5], frame: [60, 300, 900, 3600], mode: ['scalp', 'kalshi'], style: ['candles', 'line'], sym: Object.keys(COINS), scale: [.5, .75, 1, 1.5, 2], gap: [0, .1, .25, .5] }))
    if (arr.includes(p?.[k])) prefs[k] = p[k]
  if (Number.isFinite(p?.cost) && p.cost >= 0 && p.cost <= 500) prefs.cost = p.cost
  if (Array.isArray(p?.watch)) prefs.watch = p.watch.filter(c => COINS[c]).slice(0, 9)
} catch {}
if (prefs.sym !== 'BTC') prefs.mode = 'scalp'
const save = () => { try { localStorage.setItem(key, JSON.stringify(prefs)) } catch {} }
const isStandard = () => prefs.scale === 1 && prefs.gap === .25

// ---------- offline sample (BTC only) ----------
const sample = C.asBars(archive.candles), sampleEnd = sample.at(-1).t + 60
const sampled = { 60: sample }
for (const step of [300, 900, 3600]) {
  const agg = []
  for (const b of sample) {
    const t = startOf(b.t, step), bar = agg.at(-1)
    if (!bar || bar.t !== t) agg.push({ ...b, t, count: 1 })
    else { bar.count++; bar.h = Math.max(b.h, bar.h); bar.l = Math.min(b.l, bar.l); bar.c = b.c; bar.v += b.v }
  }
  sampled[step] = agg.filter(b => b.count === step / 60)
}

// ---------- state ----------
let live = [], signals = [], bufs = {}, done = {}, ticker = null, open24 = 0, statsTime = 0, lastMarket = null, manual = null, kalFail = false
let first = now(), lastView = '', lastPrice = 0, wasFresh = false, page = 'home', testMode = prefs.mode, currentReport = null, testSerial = 0, toastTimer
let sound = false, audio = null, previous = null, frameMsg = '', frameSerial = 0, watchData = [], edge = null, chartHover = null
let view = { offset: 0, count: 0 }, drag = null
const kal = () => prefs.mode === 'kalshi'
const freshQuote = () => ticker && now() - ticker.t <= 15 && now() - ticker.t >= -5
const latest = () => signals.at(-1)
const validSignal = () => !!(freshQuote() && latest()?.time === startOf(now(), 60))
const kalWindow = () => startOf(now(), 900)
const decide = x => C.decide(x, prefs.n, prefs.mode, market()?.level, prefs.gap)
function market() {
  const w = kalWindow()
  if (lastMarket?.t === w && lastMarket.level > 0) return lastMarket
  if (manual?.t === w) return manual
  const b = live.find(b => b.t === w - 60) // Kalshi unreachable: estimate from Coinbase's last minute before the window
  if (b && prefs.sym === 'BTC') return { t: w, level: Math.round((b.o + b.h + b.l + b.c) / 4 * 100) / 100, estimated: true }
  return null
}
function toast(msg) { clearTimeout(toastTimer); $('toast').textContent = msg; $('toast').hidden = false; toastTimer = setTimeout(() => $('toast').hidden = true, 3200) }

// ---------- network ----------
async function api(path, opts = {}) {
  const r = await fetch(path, { cache: 'no-store', credentials: 'same-origin', headers: opts.body ? { 'Content-Type': 'application/json' } : {}, ...opts, body: opts.body ? JSON.stringify(opts.body) : undefined, signal: AbortSignal.timeout(opts.timeout || 10000) })
  if (r.status === 401 || r.status === 402) { location.href = r.status === 401 ? '/login' : '/account'; throw Error('auth') }
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw Error(j.error || 'HTTP ' + r.status)
  return j
}
const getJSON = (url, timeout = 8000) => api('/api/proxy?u=' + encodeURIComponent(url), { timeout })
const CB = () => `https://api.exchange.coinbase.com/products/${prefs.sym}-USD/`
const barsUrl = (step, end) => CB() + 'candles?granularity=' + step + '&start=' + (end - 299 * step) + '&end=' + end
const KAL = 'https://api.elections.kalshi.com/trade-api/v2/markets?series_ticker=KXBTC15M'
const unix = iso => Math.floor(Date.parse(iso) / 1000)
async function kalshiSettled(start, end) {
  const out = []
  let cursor = ''
  for (let p = 0; p < 8; p++) {
    const j = await getJSON(KAL + '&status=settled&limit=1000&min_close_ts=' + start + '&max_close_ts=' + (end + 900) + (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''), 16000)
    for (const m of j.markets || []) if (m.result === 'yes' || m.result === 'no') out.push([unix(m.open_time), +m.floor_strike, m.result, m.expiration_value])
    cursor = j.cursor
    if (!cursor || !(j.markets || []).length) break
  }
  return out
}
function cb(path, step = 60, end = 0) {
  if (path === 'candles') { if (!end) { end = now(); if (end % 60 === 0) end++ } return getJSON(barsUrl(step, end)) }
  return getJSON(CB() + path)
}
function mergeBars(a, b) {
  const m = new Map()
  for (const x of a || []) m.set(x.t, x)
  for (const x of b || []) m.set(x.t, x)
  return [...m.values()].sort((x, y) => x.t - y.t).slice(-3000)
}

let busyTick = false, busyBars = false, busyMarket = false, busyOlder = false, tryTick = 0, tryCandles = 0, tryMarket = 0, tryFrame = 0, tryStats = 0, tryWatch = 0, tryEdge = 0, gen = 0
async function fetchTicker() {
  if (busyTick) return
  busyTick = true; tryTick = now()
  const g = gen
  try {
    const r = await cb('ticker'), t = unix(r.time), price = +r.price
    if (g === gen && t > 0 && t <= now() + 5 && t >= (ticker?.t || 0) && price > 0 && Number.isFinite(price)) ticker = { t, price }
  } catch {} finally { busyTick = false; render() }
}
async function fetchStats() {
  tryStats = now()
  const g = gen
  try { const d = await cb('stats'); if (g === gen && +d.open > 0) { open24 = +d.open; statsTime = now() } } catch {}
}
async function fetchBars() {
  if (busyBars) return
  busyBars = true; tryCandles = now()
  const g = gen
  try {
    const bars = C.asBars(await cb('candles')).filter(b => b.t <= startOf(now(), 60))
    if (g === gen && bars.length && bars.at(-1).t >= (live.at(-1)?.t || 0)) {
      live = bars
      bufs[60] = mergeBars(bufs[60], bars)
      // Analyze only candles that had closed when the data arrived.
      signals = C.analyze(bars.filter(b => b.t + 60 <= tryCandles), prefs.scale)
      lastView = ''
    }
  } catch {} finally { busyBars = false; render() }
}
async function fetchFrame() {
  const step = prefs.frame, id = ++frameSerial, g = gen
  tryFrame = now(); frameMsg = ''
  if (step === 60) { drawPrice(); return }
  if (!bufs[step]) { frameMsg = 'Loading candles…'; drawPrice() }
  try {
    const bars = C.asBars(await cb('candles', step), step).filter(b => b.t <= startOf(now(), step))
    if (bars.length < 10 || bars.at(-1).t < startOf(now(), step) - step) throw Error('delayed')
    if (g === gen) bufs[step] = mergeBars(bufs[step], bars)
    if (id === frameSerial) frameMsg = ''
  } catch { if (id === frameSerial) frameMsg = 'Chart unavailable · retrying' }
  if (id === frameSerial) drawPrice()
}
// Load older candles when you drag the chart back in time.
async function loadOlder() {
  const step = prefs.frame, buf = bufs[step]
  if (busyOlder || !buf?.length || done[step + prefs.sym]) return
  busyOlder = true
  const g = gen
  try {
    const bars = C.asBars(await cb('candles', step, buf[0].t - step), step)
    if (g !== gen) return
    if (!bars.length) done[step + prefs.sym] = true
    else { const before = bufs[step].length; bufs[step] = mergeBars(bars, bufs[step]); if (bufs[step].length === before) done[step + prefs.sym] = true }
  } catch {} finally { busyOlder = false; drawPrice() }
}
async function fetchMarket() {
  if (busyMarket || !kal()) return
  busyMarket = true; tryMarket = now()
  try {
    const j = await getJSON(KAL + '&status=open&limit=10'), w = kalWindow()
    const m = (j.markets || []).find(m => unix(m.open_time) === w)
    kalFail = false
    if (m && +m.floor_strike > 0) {
      const k = [m.floor_strike, m.yes_ask_dollars, m.no_ask_dollars].join('/')
      if (k !== lastMarket?.key) lastView = ''
      lastMarket = { t: w, level: +m.floor_strike, yes: +m.yes_ask_dollars || null, no: +m.no_ask_dollars || null, key: k }
    }
  } catch { kalFail = true } finally { busyMarket = false; render() }
}
async function fetchWatch() {
  tryWatch = now()
  try { watchData = await api('/api/watchlist'); renderWatch() } catch {}
}
async function fetchEdge() {
  tryEdge = now()
  try { edge = await api('/api/edge'); lastView = ''; render() } catch {}
}
function poll() {
  const t = now()
  if (t - tryTick >= 3) fetchTicker()
  if (t - tryCandles >= 20 || (latest()?.time !== startOf(t, 60) && t - tryCandles >= 4)) fetchBars()
  if (t - tryStats >= 60) fetchStats()
  if (kal() && t - tryMarket >= (market() && !market().estimated ? 15 : 6)) fetchMarket()
  if (prefs.frame !== 60 && t - tryFrame >= 22) fetchFrame()
  if (t - tryWatch >= 20) fetchWatch()
  if (kal() && t - tryEdge >= 600) fetchEdge()
  render()
}
function setSym(c) {
  if (!COINS[c] || c === prefs.sym) return
  prefs.sym = c
  if (c !== 'BTC' && kal()) prefs.mode = 'scalp'
  save(); gen++
  live = []; signals = []; bufs = {}; ticker = null; open24 = 0; previous = null; view = { offset: 0, count: view.count }; chartHover = null
  tryTick = tryCandles = tryStats = tryFrame = 0; first = now(); lastView = ''
  modes('modeHome', prefs.mode); renderSymbol(); renderWatch(); poll(); fetchFrame()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// ---------- dashboard ----------
function modes(where, v) {
  const btcOnly = prefs.sym !== 'BTC' && where === 'modeHome'
  $(where).innerHTML = `<div class="segments modes" aria-label="Signal mode">${[['scalp', 'bolt', 'Scalp 5m'], ['kalshi', 'clock', 'Kalshi 15m']].map(([k, i, s]) => `<button data-mode="${k}" class="${v === k ? 'active' : ''}" aria-pressed="${v === k}" ${k === 'kalshi' && btcOnly ? 'disabled title="Kalshi 15-minute markets are BTC only"' : ''}>${icon(i)}${s}</button>`).join('')}</div>`
}
function frames() {
  $('frames').innerHTML = [[60, '1m'], [300, '5m'], [900, '15m'], [3600, '1h']].map(([k, s]) => `<button data-frame="${k}" class="${prefs.frame === k ? 'active' : ''}" title="Chart only · ${s} candles" aria-pressed="${prefs.frame === k}">${s}</button>`).join('')
  $$('[data-style]').forEach(b => { b.classList.toggle('active', b.dataset.style === prefs.style); b.setAttribute('aria-pressed', b.dataset.style === prefs.style) })
}
const renderSymbol = () => $('symbol').innerHTML = badge(prefs.sym) + esc(prefs.sym) + '/USD'
const threshold = n => [3, 4, 5].map(k => `<option value="${k}" ${k === n ? 'selected' : ''}>${k} of 5</option>`).join('')
const labels = ['EMA trend', 'RSI (14)', 'MACD', 'VWAP', 'Momentum']
const descriptions = [
  'The 9-period EMA minus the 21-period EMA. A difference greater than 0.06 ATR gives a bullish vote; below −0.06 ATR a bearish one.',
  'Wilder’s 14-period relative strength index. Above 55 votes bullish. Below 45 votes bearish.',
  'The 12/26 EMA difference minus its 9-period signal line. The histogram must exceed ±0.04 ATR to vote.',
  'The close minus the rolling 60-minute volume-weighted average of typical prices. A distance beyond 0.10 ATR decides the vote.',
  'The change over five minutes. The move must exceed ±0.40 ATR to vote.',
]
function displayVal(i, x) {
  const v = x.values[i], d = dp(x.price)
  return [signed(v, d) + ' spread', fmt(v, 1), signed(v, d) + ' hist.', usd(x.vwap), pct(v / (x.price - v)) + ' · 5m'][i]
}
function sparkline(i, d) {
  const a = signals.slice(-32).filter(Boolean).map(x => x.values[i])
  if (a.length < 2) return ''
  const min = Math.min(...a), span = Math.max(...a) - min || 1
  const points = a.map((v, j) => (j * 84 / (a.length - 1)).toFixed(1) + ',' + (27 - 23 * (v - min) / span).toFixed(1)).join(' ')
  return `<svg class="spark ${dirClass(d)}" viewBox="0 0 84 34" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="g${i}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="currentColor" stop-opacity=".22"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><polygon points="0,34 ${points} 84,34" fill="url(#g${i})"/><polyline points="${points}" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" fill="none" vector-effect="non-scaling-stroke"/></svg>`
}
function renderSignal(ok) {
  const x = ok ? latest() : null, action = decide(x), d = action.dir
  const count = x ? Math.max(x.bull, x.bear) : 0
  const agreement = x ? (x.bull === x.bear ? (x.bull ? x.bull + ' each' : 'All neutral') : count + '/5 ' + (x.bull > x.bear ? 'bullish' : 'bearish')) : ''
  const reason = ok ? action.reason : now() - first < 8 && !live.length ? 'Connecting…' : freshQuote() ? 'Waiting for a closed candle' : 'Waiting for live data'
  $('signal').innerHTML = '<h1>' + nameDir(d) + '</h1>' + icon(d ? dirClass(d) : 'pause')
  $('signal').className = 'signal ' + (d ? dirClass(d) : '')
  $('agreement').innerHTML = stars(count) + '<span>' + esc(prefs.sym) + ' <span class="sep">·</span> ' + (x ? agreement + ' <span class="sep">·</span> ' : '') + reason + '</span>'
  $('indicators').innerHTML = labels.map((label, i) => {
    const side = x ? x.votes[i] : 0
    return `<button class="ind" data-ind="${i}" title="View rule"><div><b>${label}</b><small>${x ? displayVal(i, x) : '—'}</small></div>${x ? sparkline(i, side) : ''}<span class="tag ${dirClass(side)}">${arrow(side)}${side ? nameDir(side) : x ? 'Neutral' : 'Wait'}</span></button>`
  }).join('')
  if (ok) { if (sound && previous !== null && d && previous !== d) chime(d); previous = d }
  renderRecent(ok)
}
// Hit rate for a YES or NO call at this agreement level, from the server's live record or backtest.
function sideStats(d) { const e = edge?.data?.[prefs.n]; return e ? e[d > 0 ? 'yes' : 'no'] : null }
function renderContract() {
  const w = kalWindow(), m = market(), price = freshQuote() ? ticker.price : null, gap = m && price ? price - m.level : null
  const state = m?.manual ? 'Manual target' : m?.estimated ? 'Estimated target' : m ? 'Kalshi target' : kalFail ? 'Enter target' : 'Fetching target'
  const x = validSignal() ? latest() : null, d = decide(x).dir, s = d ? sideStats(d) : null, ask = d && m ? (d > 0 ? m.yes : m.no) : null
  const p = s && s.count ? s.hits / s.count : null, e = p != null && ask ? p - ask : null
  const edgeTxt = !d ? 'No call' : e == null ? '—' : cents(e)
  const k = [w, m?.level, m?.yes, m?.no, state, price, d, edgeTxt].join('/')
  if (k !== $('contract').dataset.key) {
    $('contract').dataset.key = k
    $('contract').innerHTML = `<div class="contractInfo"><small>KXBTC15M window</small><div class="val">${clock(w)} – ${clock(w + 900)}</div></div>
   <div><small>${state}</small><div class="val">${usd(m?.level, 2)}</div></div>
   <div><small>Spot vs. target</small><div class="val ${dirClass(gap)}">${gap === null ? '—' : (gap >= 0 ? '+' : '−') + usd(Math.abs(gap), 2)}</div></div>
   <div><small>YES · NO price</small><div class="val">${m?.yes && m?.no ? Math.round(m.yes * 100) + '¢ · ' + Math.round(m.no * 100) + '¢' : '—'}</div></div>
   <button class="edge" id="edgeBtn" title="How the edge is worked out"><small>Edge per contract</small><div class="val ${e == null ? '' : dirClass(e)}">${edgeTxt}</div></button>
   <div><small>Time left</small><div class="val" id="timeLeft"></div></div>
   <button class="link" id="contractDetails">${m && !m.manual && !m.estimated ? 'Contract rules' : 'Set target'} ${icon('info', 16)}</button>`
    $('contractDetails').onclick = contractDetails
    $('edgeBtn').onclick = edgeDetails
  }
  $('timeLeft').textContent = countdown(900 - now() % 900)
}
function edgeDetails() {
  const m = market(), rows = [1, -1].map(d => {
    const s = sideStats(d), ask = m ? (d > 0 ? m.yes : m.no) : null, p = s?.count ? s.hits / s.count : null
    return `<p><b>${d > 0 ? 'YES' : 'NO'} calls</b> · right ${s?.count ? rate(s.hits, s.count) + ' of ' + s.count : 'no data yet'}${s?.source ? ' (' + esc(s.source) + ')' : ''}${ask ? ' · price now ' + Math.round(ask * 100) + '¢' : ''}${p != null && ask ? ' · edge <span class="' + dirClass(p - ask) + '">' + cents(p - ask) + '</span>' : ''}</p>`
  }).join('')
  modal('Edge per contract', `<p>A Kalshi contract pays $1 if right. If 5starz's ${prefs.n}-of-5 calls on one side have been right 60% of the time, a fair price is about 60¢. Buying at 55¢ would be a +5¢ edge; at 65¢, −5¢.</p>${rows}
  <p>Edge ignores Kalshi's fees, and hit rates from small samples swing a lot. It uses the standard rules${isStandard() ? '' : ', not your trained settings'}. Not financial advice.</p>`)
}
function render() {
  const t = now(), fresh = !!freshQuote(), ok = validSignal(), init = t - first < 9 && !ticker && !live.length
  const label = ok ? 'Live' : init ? 'Connecting' : fresh ? 'Syncing' : ticker ? 'Delayed' : 'Offline'
  $('status').className = 'status' + (ok ? ' good' : '')
  $('status').lastElementChild.textContent = label
  const k = [label, ok, latest()?.time, prefs.mode, prefs.n, prefs.sym, market()?.level, t - first < 8, t - first < 9, kalWindow(), !!edge].join('/')
  const forceDraw = k !== lastView
  if (forceDraw) {
    lastView = k
    renderSignal(ok)
    let warning = ''
    if (!init && !ok) {
      if (!fresh) warning = (live.length ? 'Live quote unavailable. Prices may be outdated.' : prefs.sym === 'BTC' ? 'No live connection. Showing archived prices through ' + stamp(sampleEnd) + '.' : 'No live connection yet.') + ' Signals are paused.'
      else if (!live.length || !latest()) warning = 'Waiting for 120 consecutive closed candles. Signals are paused.'
      else if (latest().time < startOf(t, 60) - 60) warning = 'Delayed candles. Last analyzed close at ' + clock(latest().time) + '. Signals are paused.'
    }
    if (ok && kal() && !market()) warning = 'This window needs a target. Enter the price to beat from Kalshi before using the signal.'
    $('warn').hidden = !warning
    $('warn').innerHTML = esc(warning) + (warning ? (ok && kal() ? '<button id="retry">Set target</button>' : '<button id="retry">Refresh feeds</button>') : '')
    if ($('retry')) $('retry').onclick = ok && kal() ? contractDetails : refresh
  }
  $('contract').hidden = !kal()
  if (kal()) renderContract()
  $('next').innerHTML = icon('clock', 14) + ' ' + (ok ? 'Next close in ' + countdown(60 - t % 60) : 'Awaiting data')
  const fallback = !live.length && t - first >= 9 && prefs.sym === 'BTC'
  const last = live.at(-1) || (fallback ? sample.at(-1) : null), price = fresh ? ticker.price : last?.c ?? null
  $('price').textContent = usd(price)
  if (fresh && open24 > 0 && t - statsTime < 300) {
    const change = price / open24 - 1
    $('change').className = dirClass(change); $('change').innerHTML = arrow(change) + pct(change)
    $('day').textContent = '(24h)'
  } else { $('change').textContent = ''; $('day').textContent = '' }
  $('source').innerHTML = icon('db', 14) + 'Coinbase' + (live.length ? '' : init ? ' · Loading' : fallback ? ' · Archive' : '')
  $('quoteTime').textContent = init ? 'Connecting…' : fresh ? 'Updated ' + clock(ticker.t, true) : last ? stamp(last.t) : ''
  if (page === 'home' && (price !== lastPrice || fresh !== wasFresh || t % 3 === 0 || !ok || forceDraw)) drawPrice()
  wasFresh = fresh; lastPrice = price
}
function refresh() { tryTick = tryCandles = tryMarket = tryStats = tryFrame = tryWatch = 0; lastView = ''; poll(); toast('Refreshing market data…') }
function transitions(limit = 5) {
  const out = []
  for (let i = signals.length - 1; i >= 1; i--) {
    const x = signals[i]
    if (!x || !signals[i - 1]) continue
    if (kal() && x.time < kalWindow()) break
    const d = decide(x).dir, prev = decide(signals[i - 1]).dir
    if (d && prev !== d) out.push({ x, d })
    if (out.length === limit) break
  }
  return out
}
function renderRecent(ok) {
  if (!ok) { $('recent').innerHTML = '<p class="muted pad">Recent signals will appear when the live feed is ready.</p>'; return }
  const active = transitions(5)
  $('recent').innerHTML = active.length ? table(['Time', 'Signal', 'Agreement', esc(prefs.sym) + ' close', 'Bias'], active.map(({ x, d }) => [stamp(x.time), tag(d), '<div class="inline">' + stars(Math.max(x.bull, x.bear)) + '</div>', usd(x.price), bias(d, kal())])) : '<p class="muted pad">No new directional signals ' + (kal() ? 'in this window.' : 'in the loaded candles.') + '</p>'
}
const tag = d => '<span class="tag ' + dirClass(d) + '">' + arrow(d) + nameDir(d) + '</span>'
const bias = (d, isK) => isK ? (d > 0 ? 'YES' : 'NO') : (d > 0 ? 'Long' : 'Short')
const table = (cols, rows) => '<div class="tableBox"><table><thead><tr>' + cols.map(x => '<th>' + x + '</th>').join('') + '</tr></thead><tbody>' + rows.map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>'

// ---------- watchlist ----------
function renderWatch() {
  const by = Object.fromEntries((watchData || []).map(w => [w.coin, w]))
  $('watchlist').innerHTML = prefs.watch.map(c => {
    const w = by[c] || {}, price = c === prefs.sym && freshQuote() ? ticker.price : w.price, chg = price && w.open ? price / w.open - 1 : null
    const fresh = w.time && now() - w.time < 240
    return `<button class="wItem${c === prefs.sym ? ' active' : ''}" data-sym="${c}" aria-pressed="${c === prefs.sym}">
  <span class="wName">${badge(c, 30)}<span><b>${c}</b><small>${esc(COINS[c][0])}</small></span></span>
  <span class="wPrice"><b>${usd(price ?? null)}</b><small class="${chg == null ? '' : dirClass(chg)}">${chg == null ? '—' : pct(chg)}</small></span>
  <span class="tag ${fresh ? dirClass(w.dir) : 'flat'}">${fresh ? arrow(w.dir) + nameDir(w.dir) : 'Wait'}</span></button>`
  }).join('') || '<p class="muted pad">Add coins with Edit.</p>'
}
function editWatch() {
  modal('Watchlist', `<p>Pick the coins to watch. Tap a coin on the dashboard to see its chart and signal. Kalshi mode is BTC only.</p>
  <div class="checks">${Object.entries(COINS).map(([c, [n]]) => `<label class="check"><input type="checkbox" value="${c}" ${prefs.watch.includes(c) ? 'checked' : ''}>${badge(c, 24)}<span>${c} · ${esc(n)}</span></label>`).join('')}</div>
  <button class="btn" id="saveWatch">Save watchlist</button>`)
  $('saveWatch').onclick = () => {
    prefs.watch = $$('#modal .checks input:checked').map(i => i.value)
    if (!prefs.watch.length) prefs.watch = ['BTC']
    save(); closeDialog(); renderWatch()
  }
}

// ---------- chart (drag to move, zoom, load older candles) ----------
function context(el) {
  const { width: w, height: h } = el.getBoundingClientRect()
  if (w < 5 || h < 5) return null
  const r = Math.min(devicePixelRatio || 1, 3)
  el.width = Math.round(w * r); el.height = Math.round(h * r)
  const ctx = el.getContext('2d')
  ctx.scale(r, r); ctx.font = '11px Inter, sans-serif'; ctx.textBaseline = 'middle'
  const line = (x, y, u, v, color, lw = 1, dash = []) => { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(u, v); ctx.lineWidth = lw; ctx.strokeStyle = color; ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]) }
  return { ctx, w, h, line }
}
const colors = ['#fa7e8b', '#65e2b4']
let geo = null
function chartData() {
  const s = prefs.frame, fallback = !live.length && now() - first >= 9 && prefs.sym === 'BTC'
  return { raw: fallback ? sampled[s] : bufs[s], fallback }
}
function drawPrice() {
  if (page !== 'home') return
  const p = context($('priceChart'))
  if (!p) return
  const { ctx, w, h, line } = p, s = prefs.frame
  if (!view.count) view.count = Math.min(120, Math.max(37, Math.floor(w / 8.8)))
  const { raw, fallback } = chartData()
  const msg = fallback ? '' : frameMsg || (!raw?.length ? 'Loading candles…' : '')
  $('plotState').hidden = !msg; $('plotState').textContent = msg
  $('chartTip').hidden = true
  $('liveBtn').hidden = view.offset === 0
  if (!raw?.length || msg) { geo = null; return }
  view.offset = Math.max(0, Math.min(view.offset, raw.length - 10))
  const endIdx = raw.length - view.offset, startIdx = Math.max(0, endIdx - view.count)
  if (startIdx < 15 && !fallback) loadOlder()
  let data = raw.slice(startIdx, endIdx)
  const fresh = !fallback && freshQuote() && view.offset === 0, last = data.at(-1)
  if (fresh) {
    const t = startOf(ticker.t, s), price = ticker.price
    if (last.t === t) data[data.length - 1] = { ...last, c: price, h: Math.max(last.h, price), l: Math.min(last.l, price) }
    if (last.t + s === t) data.push({ t, o: price, c: price, l: price, h: price, v: 0 })
  }
  const max = Math.max(...data.map(b => b.h)), min = Math.min(...data.map(b => b.l)), vol = Math.max(...data.map(b => b.v)) || 1
  const range = Math.max(min * 1e-5, max - min), bottom = h - 26, plotRight = w - (w < 430 ? 68 : 78), width = plotRight - 8, pad = range * .1, high = max + pad, low = min - pad
  const y = v => 6 + (high - v) / (high - low) * (bottom * .85 - 6), size = width / Math.max(data.length, view.count * .5), x = i => 2 + size * (i + .5), lastItem = data.at(-1)
  geo = { size, plotRight, bottom, data, startIdx }
  const mobile = w < 430, ticks = mobile ? 4 : 5, times = mobile ? 4 : 6, d = dp(lastItem.c)
  ctx.fillStyle = '#989ba5'; ctx.font = (mobile ? '10' : '11') + 'px Inter, sans-serif'
  for (let i = 0; i <= ticks; i++) {
    const val = high - (high - low) * i / ticks, yy = y(val)
    line(0, yy, plotRight, yy, '#2a2b2f', .85, [3, 4]); if (Math.abs(yy - y(lastItem.c)) > 16) ctx.fillText(fmt(val, range < 10 ? d : 0), plotRight + 10, yy)
  }
  for (let i = 0; i < times; i++) {
    const ix = Math.round((data.length - 1) * (i + .2) / times), xx = x(ix), ts = data[ix].t
    line(xx, 5, xx, bottom, '#292a2f', .8, [3, 4])
    const label = s < 3600 && view.count * s < 86400 ? clock(ts) : new Date(ts * 1000).toLocaleString([], { month: 'numeric', day: 'numeric', hour: 'numeric' })
    ctx.fillText(label, Math.max(0, xx - ctx.measureText(label).width / 2), h - 8)
  }
  const asLine = prefs.style === 'line', clr = colors[+(lastItem.c >= lastItem.o)]
  data.forEach((b, i) => {
    const xx = x(i), co = colors[+(b.c >= b.o)], cw = Math.max(1, size * .66), vh = Math.max(1, b.v / vol * bottom * .14)
    ctx.fillStyle = co + '52'; ctx.fillRect(xx - cw / 2, bottom - vh, cw, vh)
    if (!asLine) {
      line(xx, y(b.l), xx, y(b.h), co, Math.max(.9, Math.min(1.3, cw / 4)))
      ctx.fillStyle = co; ctx.fillRect(xx - cw / 2, y(Math.max(b.o, b.c)), cw, Math.max(1, Math.abs(y(b.o) - y(b.c))))
    }
  })
  if (asLine) {
    ctx.beginPath(); data.forEach((b, i) => ctx.lineTo(x(i), y(b.c))); ctx.lineWidth = 1.9; ctx.lineJoin = 'round'; ctx.strokeStyle = '#dddfe6'; ctx.stroke()
    const g = ctx.createLinearGradient(0, 0, 0, bottom); g.addColorStop(0, '#d5dbf337'); g.addColorStop(1, '#d5dbf300')
    ctx.lineTo(x(data.length - 1), bottom); ctx.lineTo(x(0), bottom); ctx.closePath(); ctx.fillStyle = g; ctx.fill()
  }
  // Signal markers: where the bias changed (1-minute chart).
  if (s === 60 && !fallback && signals.length) {
    const at = new Map(data.map((b, i) => [b.t, i]))
    for (let i = 1; i < signals.length; i++) {
      const sx = signals[i]
      if (!sx || !signals[i - 1]) continue
      const dd = C.decide(sx, prefs.n, 'scalp', null, prefs.gap).dir
      if (!dd || C.decide(signals[i - 1], prefs.n, 'scalp', null, prefs.gap).dir === dd) continue
      const ix = at.get(sx.time - 60)
      if (ix === undefined) continue
      const b = data[ix], xx = x(ix), yy = dd > 0 ? y(b.l) + 11 : y(b.h) - 11
      ctx.fillStyle = colors[+(dd > 0)]; ctx.beginPath()
      if (dd > 0) { ctx.moveTo(xx, yy - 5); ctx.lineTo(xx - 5, yy + 4); ctx.lineTo(xx + 5, yy + 4) } else { ctx.moveTo(xx, yy + 5); ctx.lineTo(xx - 5, yy - 4); ctx.lineTo(xx + 5, yy - 4) }
      ctx.fill()
    }
  }
  const target = kal() && market()?.level
  if (!fallback && target && target > low && target < high) {
    const yy = y(target)
    line(1, yy, plotRight, yy, '#f6f6fa99', 1, [5, 5])
    ctx.fillStyle = '#2c2d32'; ctx.beginPath(); ctx.roundRect(0, yy - 9, 49, 18, 4); ctx.fill()
    ctx.fillStyle = '#f1f2f5'; ctx.fillText('Target', 7, yy)
  }
  const yLast = y(lastItem.c)
  line(0, yLast, plotRight + 2, yLast, clr + 'bc', .9, [4, 4])
  ctx.fillStyle = clr; ctx.beginPath(); ctx.roundRect(plotRight, yLast - 10, w - plotRight - 1, 20, 4); ctx.fill()
  ctx.fillStyle = '#111417'; ctx.textAlign = 'center'; ctx.font = '600 ' + (mobile ? '10' : '11') + 'px Inter, sans-serif'; ctx.fillText(fmt(lastItem.c, d), plotRight + (w - plotRight) / 2, yLast + .5)
  if (chartHover && !drag && chartHover.x <= plotRight && chartHover.y < bottom) {
    const ix = Math.max(0, Math.min(data.length - 1, Math.floor((chartHover.x - 2) / size))), b = data[ix], xx = x(ix), yy = chartHover.y, tip = $('chartTip')
    line(xx, 0, xx, bottom, '#92949d', 1, [3, 4]); line(0, yy, plotRight, yy, '#92949d', 1, [3, 4])
    tip.hidden = false
    tip.innerHTML = '<span>' + stamp(b.t) + '</span><br>' + ['Open', 'High', 'Low', 'Close'].map(k => '<span>' + k + ' </span>' + usd(b[k[0].toLowerCase()])).join('<br>') + '<br><span>Vol </span>' + fmt(b.v, 3) + ' ' + esc(prefs.sym)
    tip.style.left = (xx > w * .44 ? 3 : w - tip.offsetWidth - 7) + 'px'; tip.style.top = '6px'
  }
}
function zoom(f) { view.count = Math.round(Math.max(20, Math.min(400, view.count * f))); drawPrice() }
function pan(bars) { view.offset = Math.max(0, view.offset + bars); drawPrice() }
const pointers = new Map()
{
  const cv = $('priceChart')
  cv.addEventListener('pointerdown', e => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.size === 1) drag = { x: e.clientX, offset: view.offset, moved: false }
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; drag = { pinch: Math.hypot(a.x - b.x, a.y - b.y), count: view.count } }
    cv.setPointerCapture(e.pointerId)
  })
  cv.addEventListener('pointermove', e => {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (drag?.pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()], dist = Math.hypot(a.x - b.x, a.y - b.y)
      view.count = Math.round(Math.max(20, Math.min(400, drag.count * drag.pinch / Math.max(20, dist)))); drawPrice(); return
    }
    if (drag && geo) {
      const dx = e.clientX - drag.x
      if (Math.abs(dx) > 4) drag.moved = true
      if (drag.moved) { view.offset = Math.max(0, drag.offset + Math.round(dx / geo.size)); chartHover = null; drawPrice(); return }
    }
    chartHover = { x: e.offsetX, y: e.offsetY }; drawPrice()
  })
  const end = e => { pointers.delete(e.pointerId); if (!pointers.size) drag = null; else if (drag?.pinch) drag = null }
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end)
  cv.addEventListener('pointerleave', () => { if (!drag) { chartHover = null; drawPrice() } })
  cv.addEventListener('wheel', e => {
    if (!(e.ctrlKey || e.metaKey || $('chartCard').classList.contains('expand'))) return
    e.preventDefault(); zoom(e.deltaY > 0 ? 1.15 : 1 / 1.15)
  }, { passive: false })
  cv.addEventListener('keydown', e => {
    const k = { ArrowLeft: () => pan(Math.ceil(view.count / 10)), ArrowRight: () => pan(-Math.ceil(view.count / 10)), '+': () => zoom(1 / 1.25), '=': () => zoom(1 / 1.25), '-': () => zoom(1.25), Home: () => { view.offset = 0; drawPrice() } }[e.key]
    if (k) { e.preventDefault(); k() }
  })
}

// ---------- track record ----------
let recMode = 'kalshi', recN = 4
async function loadRecord() {
  $('recN').innerHTML = threshold(recN)
  $$('[data-rec]').forEach(b => { b.classList.toggle('active', b.dataset.rec === recMode); b.setAttribute('aria-pressed', b.dataset.rec === recMode) })
  try { presentRecord(await api(`/api/record?mode=${recMode}&n=${recN}`)) }
  catch (e) { if (e.message !== 'auth') $('recordView').innerHTML = '<div class="notice">Could not load the track record. <button id="recRetry">Try again</button></div>'; $('recRetry') && ($('recRetry').onclick = loadRecord) }
}
function presentRecord(r) {
  const K = recMode === 'kalshi', A = r.stats.all
  const period = (label, s) => {
    const main = s.count ? rate(s.hits, s.count) : '—'
    const sub = K ? (s.priced ? `P&L ${s.pnl >= 0 ? '+' : '−'}$${fmt(Math.abs(s.pnl), 2)} per contract · ${s.priced} priced` : 'No priced calls yet')
      : (s.count ? `Avg move ${signed(s.avgRet * 1e4, 1)} bps · after ${fmt(prefs.cost, 1)} bps cost ${signed(s.avgRet * 1e4 - prefs.cost, 1)}` : 'No calls yet')
    return `<div class="metric card"><small>${label}</small><b class="${s.count ? (s.hits / s.count >= .5 ? 'up' : 'down') : ''}">${main}</b><div class="count">${s.count} calls · ${sub}</div></div>`
  }
  const rows = r.recent.slice(0, 50).map(e => K
    ? [stamp(e.time), '<b class="' + dirClass(e.dir) + '">' + bias(e.dir, true) + '</b>', e.votes + '/5', usd(e.level, 2), e.ask ? Math.round(e.ask * 100) + '¢' : '—', esc(e.outcome || '—'), '<span class="' + (e.correct ? 'up' : 'down') + '">' + (e.correct ? 'Right' : 'Wrong') + '</span>', e.pnl == null ? '—' : '<span class="' + dirClass(e.pnl) + '">' + cents(e.pnl) + '</span>']
    : [stamp(e.time), '<b class="' + dirClass(e.dir) + '">' + bias(e.dir, false) + '</b>', e.votes + '/5', usd(e.entry), usd(e.exit), '<span class="' + (e.correct ? 'up' : 'down') + '">' + (e.correct ? 'Right' : 'Wrong') + '</span>', '<span class="' + dirClass(e.ret) + '">' + signed(e.ret * 1e4, 1) + ' bps</span>'])
  const openRows = r.open.map(e => `<li>${stamp(e.time)} · <b class="${dirClass(e.dir)}">${bias(e.dir, K)}</b>${K ? ' vs target ' + usd(e.level, 2) + (e.ask ? ' at ' + Math.round(e.ask * 100) + '¢' : '') : ' at ' + usd(e.price)}</li>`).join('')
  $('recordView').innerHTML = `<div class="notice neutral">${r.since ? 'Tracking since ' + stamp(r.since) + '.' : 'Tracking starts as soon as the server sees its first signal.'} ${K ? 'Each call is the first ' + recN + '-of-5 Kalshi call in a 15-minute window, priced at the ask when it was made, and checked against Kalshi’s settlement. P&L is per $1 contract, before fees.' : 'Each call is a change into a ' + recN + '-of-5 bias, entered at the next minute’s open and closed five minutes later.'} Standard rules, BTC only.</div>
  <div class="metrics">${period('Last 24 hours', r.stats.d1)}${period('Last 7 days', r.stats.d7)}${period('Last 30 days', r.stats.d30)}${period('All time', A)}</div>
  ${K && A.count ? `<div class="card pad splitRow"><span><b>YES calls</b> right ${rate(A.yes.hits, A.yes.count)} of ${A.yes.count}</span><span><b>NO calls</b> right ${rate(A.no.hits, A.no.count)} of ${A.no.count}</span>${A.avgAsk ? `<span><b>Average price paid</b> ${Math.round(A.avgAsk * 100)}¢</span>` : ''}</div>` : ''}
  ${openRows ? `<div class="card pad"><h2>Waiting to settle</h2><ul class="openList">${openRows}</ul></div>` : ''}
  <section class="card recent"><div class="row sectionTop"><h2>Call log</h2><button class="link" id="recCsv">${icon('download')}Export CSV</button></div>
  ${rows.length ? table(K ? ['Time', 'Call', 'Votes', 'Target', 'Price', 'Result', 'Direction', 'P&L'] : ['Time', 'Call', 'Votes', 'Entry', 'Exit', 'Direction', 'Move'], rows) : '<p class="muted pad">No settled calls yet. They appear here as they settle.</p>'}</section>
  <p class="historyNotes" style="margin-top:14px">Past results do not predict future results. Not financial advice.</p>`
  $('recCsv').onclick = () => {
    const head = K ? 'time,call,votes,target,ask,outcome,correct,pnl' : 'time,call,votes,entry,exit,correct,move_bps'
    const lines = r.recent.map(e => K ? [csvStamp(e.time), bias(e.dir, true), e.votes, e.level, e.ask ?? '', e.outcome ?? '', e.correct, e.pnl ?? ''].join(',') : [csvStamp(e.time), bias(e.dir, false), e.votes, e.entry, e.exit, e.correct, (e.ret * 1e4).toFixed(2)].join(','))
    download(`5starz-record-${recMode}-${recN}of5.csv`, [head, ...lines].join('\r\n'))
  }
}
function download(name, text) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1500)
}

// ---------- backtest and training ----------
async function loadHistory(start, end, id) {
  const raw = [], pages = Math.ceil((end - start + 180 * 60) / 18000)
  for (let p = 0; p < pages; p++) {
    if (id !== testSerial) throw Error('cancel')
    $('progress').textContent = 'Loading ' + prefs.sym + ' candles · ' + (p + 1) + ' / ' + pages
    const batch = await cb('candles', 60, end - 60 - p * 18000)
    if (!Array.isArray(batch) || !batch.length) throw Error('data')
    raw.push(...batch)
  }
  return C.asBars(raw).filter(b => b.t < end)
}
function testControls() {
  modes('modeTest', testMode); $('testN').innerHTML = threshold(prefs.n); $('testCost').value = prefs.cost
  $('testCostLabel').hidden = testMode === 'kalshi'
  $$('#modeTest [data-mode=kalshi]').forEach(b => { b.disabled = prefs.sym !== 'BTC'; if (b.disabled) b.title = 'Kalshi is BTC only' })
  for (const o of $('period').options) o.disabled = o.value === '0' && prefs.sym !== 'BTC'
}
function resetTest() { testSerial++; currentReport = null; $('run').disabled = false; $('tuneBox').innerHTML = ''; $('report').innerHTML = '<div class="notice neutral">Run the backtest to apply these settings.</div>' }
async function loadTestData(id) {
  const kal = testMode === 'kalshi', days = +$('period').value
  const end = days ? startOf(now() - 15, kal ? 900 : 60) : sampleEnd, start = end - (days || 1) * 86400
  const bars = days ? await loadHistory(start, end, id) : sample
  if (bars.length < 150 || bars[0].t > start || bars.at(-1).t < end - 180) throw Error('gap')
  let settled = new Map()
  if (kal) {
    $('progress').textContent = 'Reading settled Kalshi outcomes…'
    settled = C.markets(days ? await kalshiSettled(start, end) : archive.settled)
    if (!settled.size) throw Error('kalshi')
  }
  return { bars, settled, start, end, days, kal }
}
async function runTest() {
  const n = +$('testN').value, cost = +$('testCost').value
  if (testMode !== 'kalshi' && (!$('testCost').reportValidity() || $('testCost').value === '')) { toast('Enter costs between 0 and 500 bps.'); return }
  const id = ++testSerial, mode = testMode
  currentReport = null; $('run').disabled = true; $('tuneBox').innerHTML = ''
  $('report').innerHTML = '<div class="notice neutral" id="progress">Reading historical data…</div>'
  try {
    const d = await loadTestData(id)
    if (testSerial !== id) return
    const data = C.simulate(d.bars, { n, mode, cost, settled: d.settled, start: d.start, end: d.end, gap: prefs.gap, scale: prefs.scale })
    if (!data.valid || (d.kal && data.windows <= data.missing)) throw Error('gap')
    currentReport = { ...d, data, n, cost, mode, page: 0 }
    presentReport()
  } catch (e) {
    if (testSerial !== id || e.message === 'auth') return
    $('report').innerHTML = '<div class="notice">Could not load enough ' + (testMode === 'kalshi' ? 'BTC candles and Kalshi results' : prefs.sym + ' candles') + ' for this period. Try again' + (prefs.sym === 'BTC' ? ', or use the offline sample. <button id="useSample">Load sample</button>' : '.') + '</div>'
    if ($('useSample')) $('useSample').onclick = () => { $('period').value = '0'; runTest() }
  } finally { if (testSerial === id) $('run').disabled = false }
}
const metric = (label, value, detail, cls = '') => `<div class="metric card"><small>${label}</small><b class="${cls}">${value}</b><div class="count">${detail}</div></div>`
function presentReport() {
  const { data: r, n, kal, cost, days, start, end } = currentReport
  const total = r.trades.length, hits = r.hits, src = (days ? '' : 'Offline sample · ') + prefs.sym + ' · Coinbase' + (kal ? ' + Kalshi' : '') + ' · ' + stamp(start) + ' to ' + stamp(end)
  const possible = (end - start) / 60
  const info = kal ? 'First qualifying signal per 15-minute market, checked against Kalshi’s settled YES or NO result. Hit rate does not measure profit; contract prices and fees are excluded.' : 'Only changes into a directional bias count. Enter at the next minute’s open and exit five minutes later, skipping overlapping positions. Returns compound using the whole balance per trade, with ' + fmt(cost, 1) + ' bps of round-trip costs. No leverage.'
  const avg = total && !kal ? r.trades.reduce((a, t) => a + t.ret, 0) / total * 10000 + cost : 0
  const gross = total && !kal ? 'Average move in the signaled direction before costs: ' + signed(avg, 2) + ' bps per trade. ' : ''
  const qc = (possible > r.valid ? 'Excluded ' + (possible - r.valid) + ' minutes with missing data or warm-up. ' : '') + (kal && r.missing ? r.missing + ' unsettled or missing markets skipped. ' : '')
  const rules = isStandard() ? 'Standard rules' : `Trained rules (neutral zone ×${prefs.scale}${kal ? ', target margin ' + prefs.gap + ' ATR' : ''})`
  $('report').innerHTML = `<div class="notice neutral">${esc(src)} · ${n}/5 required · ${rules}</div>
 <div class="metrics">${metric('Signals tested', total, kal ? (r.windows - r.missing) + ' settled markets' : r.valid + ' valid minutes')}
 ${metric('Direction hit rate', total ? rate(hits, total) : '—', hits + ' right · ' + (total - hits) + ' wrong')}
 ${kal ? metric('YES calls', r.trades.filter(t => t.dir > 0).length, 'Bullish signals') + metric('NO calls', r.trades.filter(t => t.dir < 0).length, 'Bearish signals') : metric('Net return', total ? pct(r.balance - 1) : '—', r.wins + ' profitable after costs', total ? dirClass(r.balance - 1) : '') + metric('Max drawdown', total ? fmt(100 * r.dd) + '%' : '—', 'At position close')}
 </div><div class="card testResult pad"><h2>${kal ? 'Cumulative hit rate' : 'Cumulative net return'}</h2>
 ${total ? '<div class="equity"><canvas id="equity" aria-label="Cumulative results by signal"></canvas></div>' : '<p class="muted pad">No qualifying signals in this period.</p>'}
 <p class="historyNotes" style="margin-top:14px">${info} ${gross}${qc}${total < 30 ? 'Small sample. ' : ''}Past results do not predict future results.</p></div>
 ${total ? '<section class="card recent"><div class="row sectionTop"><h2>Signal log</h2><button class="link" id="csv">' + icon('download') + 'Export CSV</button></div><div id="log"></div></section>' : ''}`
  if (total) { $('csv').onclick = exportCSV; renderLog(); equityChart() }
}
function equityChart() {
  const el = $('equity')
  if (!el || !currentReport || page !== 'test') return
  const p = context(el); if (!p) return
  const { ctx, w, h, line } = p, { trades } = currentReport.data, isK = currentReport.kal
  const vals = [0]; let hits = 0
  trades.forEach((t, i) => { if (t.correct) hits++; vals.push(isK ? 100 * hits / (i + 1) : 100 * (t.balance - 1)) })
  const min = isK ? 0 : Math.min(...vals) - .05, max = isK ? 100 : Math.max(...vals) + .05
  const x = i => 5 + (w - 74) * i / trades.length, y = v => 12 + (h - 40) * (max - v) / (max - min)
  for (let i = 0; i <= 4; i++) { const v = min + (max - min) * i / 4, yy = y(v); line(2, yy, w - 60, yy, '#303136', 1, [3, 4]); ctx.fillStyle = '#aaaeb6'; ctx.fillText(fmt(v, isK ? 0 : 2) + '%', w - 54, yy) }
  if (isK || min <= 0) line(3, y(isK ? 50 : 0), w - 60, y(isK ? 50 : 0), '#757782', 1, [5, 4])
  const col = colors[+(vals.at(-1) >= (isK ? 50 : 0))], s0 = isK ? 1 : 0
  ctx.beginPath(); for (let i = s0; i < vals.length; i++) ctx.lineTo(x(i), y(vals[i]))
  ctx.lineJoin = 'round'; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke()
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x(trades.length), y(vals.at(-1)), 3.5, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#a9aab4'; ctx.fillText('Signal 1', 3, h - 8)
  if (trades.length > 1) { ctx.textAlign = 'right'; ctx.fillText('Signal ' + trades.length, w - 65, h - 8) }
}
function renderLog() {
  const { data, kal, page: pg } = currentReport, start = pg * 10, total = data.trades.length
  const rows = [...data.trades].reverse().slice(start, start + 10).map(t => [stamp(t.time), bias(t.dir, kal), t.votes + '/5', usd(t.entry), usd(t.exit), ...(kal ? [t.outcome] : []), '<span class="' + (t.correct ? 'up' : 'down') + '">' + (t.correct ? 'Right' : 'Wrong') + '</span>', ...(kal ? [] : ['<span class="' + dirClass(t.ret) + '">' + pct(t.ret, 3) + '</span>'])])
  $('log').innerHTML = table(['Time', 'Bias', 'Votes', kal ? 'Strike' : 'Entry', kal ? 'Settlement' : 'Exit', ...(kal ? ['Outcome'] : []), 'Direction', ...(kal ? [] : ['Net'])], rows) + `<div class="row pages"><span>${start + 1}–${Math.min(start + 10, total)} of ${total}</span><div><button class="link" id="prev" ${pg === 0 ? 'disabled' : ''}>Previous</button><button class="link" id="more" ${start + 10 >= total ? 'disabled' : ''}>Next</button></div></div>`
  $('prev').onclick = () => { currentReport.page--; renderLog() }; $('more').onclick = () => { currentReport.page++; renderLog() }
}
function exportCSV() {
  const { data, kal, n, cost, end } = currentReport
  const csv = [['signal_time', 'exit_time', 'bias', 'votes', 'required', kal ? 'strike' : 'entry', kal ? 'brti' : 'exit', 'direction_correct', ...(kal ? ['outcome'] : ['round_trip_bps', 'net_percent'])],
    ...data.trades.map(t => [csvStamp(t.time), csvStamp(t.end), bias(t.dir, kal), t.votes, n, t.entry, t.exit, t.correct, ...(kal ? [t.outcome] : [cost, (100 * t.ret).toFixed(6)])])].map(r => r.join(',')).join('\r\n')
  download('5starz-' + prefs.sym + '-' + (kal ? 'kalshi' : 'scalp') + '-' + end + '.csv', csv)
}
// "Train settings": search rule settings on the first 70% of the period, check on the last 30%.
async function train() {
  const id = ++testSerial, cost = +$('testCost').value || 0
  $('train').disabled = $('run').disabled = true
  $('tuneBox').innerHTML = '<div class="notice neutral" id="progress">Loading data to train on…</div>'
  try {
    const d = currentReport?.mode === testMode && currentReport.days === +$('period').value ? currentReport : await loadTestData(id)
    if (testSerial !== id) return
    $('progress').textContent = 'Trying 15 to 60 rule combinations…'
    await new Promise(r => setTimeout(r, 30))
    const t = C.tune(d.bars, { mode: testMode, cost, settled: d.settled, start: d.start, end: d.end, minSignals: d.kal ? 10 : 15 })
    if (!t) { $('tuneBox').innerHTML = '<div class="notice">Not enough signals in this period to train. Pick a longer period.</div>'; return }
    const K = d.kal, score = r => K ? rate(r.hits, r.trades.length) : (r.trades.length ? pct(r.balance - 1) : '—')
    const better = K ? (t.test.trades.length ? t.test.hits / t.test.trades.length : 0) > (t.base.trades.length ? t.base.hits / t.base.trades.length : 0) : t.test.balance > t.base.balance
    $('tuneBox').innerHTML = `<div class="card pad tune"><h2>Training result</h2>
   <p class="muted">Tried ${t.tried} settings on ${stamp(d.start)} – ${stamp(t.split)}, then tested the best one on ${stamp(t.split)} – ${stamp(d.end)}, data it never saw.</p>
   <div class="metrics">${metric('Best settings', t.best.n + ' of 5', 'Neutral zone ×' + t.best.scale + (K ? ' · target margin ' + t.best.gap + ' ATR' : ''))}
   ${metric('Training period', score(t.train), t.train.trades.length + ' signals')}
   ${metric('Unseen period', score(t.test), t.test.trades.length + ' signals', better ? 'up' : 'down')}
   ${metric('Standard rules, unseen period', score(t.base), t.base.trades.length + ' signals')}</div>
   <p class="historyNotes">${better ? 'The trained settings beat the standard rules on the unseen period.' : 'The trained settings did not beat the standard rules on the unseen period, which usually means the "best" settings were luck. Keeping the standard rules is safer.'} ${t.test.trades.length < 20 ? 'Very few signals in the unseen period, so treat this with caution. ' : ''}Results change week to week; retrain regularly with the 7-day period.</p>
   <div class="tuneBtns"><button class="btn" id="useTune">Use these settings</button><button class="btn ghost" id="stdTune">Use standard rules</button></div></div>`
    $('useTune').onclick = () => { prefs.n = t.best.n; prefs.scale = t.best.scale; if (K) prefs.gap = t.best.gap; applyRules('Trained settings applied') }
    $('stdTune').onclick = () => { prefs.n = 4; prefs.scale = 1; prefs.gap = .25; applyRules('Standard rules applied') }
  } catch (e) {
    if (testSerial === id && e.message !== 'auth') $('tuneBox').innerHTML = '<div class="notice">Could not load data to train on. Try again.</div>'
  } finally { $('train').disabled = $('run').disabled = false }
}
function applyRules(msg) {
  save(); signals = C.analyze(live.filter(b => b.t + 60 <= now()), prefs.scale); previous = null; lastView = ''
  $('testN').value = prefs.n; render(); toast(msg)
  if (page === 'test') runTest()
}

// ---------- dialogs ----------
function modal(title, content) {
  $('modalTitle').textContent = title; $('modal').innerHTML = content
  if (!$('dialog').open) $('dialog').showModal()
  $('dialog').scrollTop = 0
}
const closeDialog = () => $('dialog').close()
function how() {
  modal('How 5starz works', `
 <h3>Five votes, one signal</h3>
 <p>Every minute, 5starz checks the last closed one-minute candle from Coinbase. Five indicators each vote Bullish, Bearish or Neutral. Filled stars count the votes on the stronger side. At least ${prefs.n} votes in one direction are needed, otherwise the signal is Wait. Stars show agreement, not the chance of winning.</p>
 <h3>Scalp · 5 minutes</h3><p>Bullish means a long bias and Bearish a short bias, looking five minutes ahead. Works on every coin in your watchlist.</p>
 <h3>Kalshi · 15 minutes (BTC)</h3><p>For KXBTC15M, price must also be past the target by at least ${prefs.gap} ATR, and only minutes 1 through 13 qualify. Kalshi settles on the CF Benchmarks BRTI index, which can differ from Coinbase. A correct direction is only worth it if the contract price is below the hit rate: see Edge per contract.</p>
 <h3>Chart</h3><p>Drag the chart sideways to go back in time; older candles load as you go. Zoom with the − and + buttons, pinch on a phone, or Ctrl + scroll. Triangles mark where the bias changed.</p>
 <h3>Track record and training</h3><p>Your server logs every live BTC call and checks it against what actually happened. In Backtest, Train settings searches for better rules on older data and checks them on newer data they never saw.</p>
 <h3>Indicator rules</h3><p>One-minute bars, a 120-bar warm-up and a 14-period ATR to adjust for volatility. Values inside a neutral zone don't vote.${isStandard() ? '' : ' Your trained settings scale the neutral zones by ×' + prefs.scale + '.'}</p>
 ${labels.map((l, i) => '<p><b>' + l + '</b> · ' + descriptions[i] + '</p>').join('')}
 <p>5starz never connects to an exchange or places orders. Not financial advice.</p>`)
}
function settings() {
  const sel = (id, vals, cur, f) => `<select id="${id}">${vals.map(v => `<option value="${v}" ${v === cur ? 'selected' : ''}>${f(v)}</option>`).join('')}</select>`
  modal('Settings', `<label>Required agreement${sel('prefN', [3, 4, 5], prefs.n, v => v + ' of 5')}<p>Higher agreement usually means fewer signals. It doesn't guarantee better results.</p></label>
 <label>Neutral zone size${sel('prefScale', [.5, .75, 1, 1.5, 2], prefs.scale, v => '×' + v + (v === 1 ? ' (standard)' : v > 1 ? ' (stricter)' : ' (looser)'))}<p>How far each indicator must move before it votes. Train settings in Backtest can pick this for you.</p></label>
 <label>Kalshi target margin${sel('prefGap', [0, .1, .25, .5], prefs.gap, v => v + ' ATR' + (v === .25 ? ' (standard)' : ''))}<p>How far past the Kalshi target price must be before a YES or NO call.</p></label>
 <label>Scalp cost per round trip (bps)<input type="number" required min="0" max="500" step=".1" value="${prefs.cost}" id="prefCost"><p>Fees, spread and slippage on entry and exit. 10 bps = 0.10%.</p></label>
 <p>Track record, edge and alerts always use the standard rules on BTC, so everyone sees the same numbers. Times show in your time zone.</p>
 <button class="btn" id="save">Save settings</button><button class="btn ghost" id="std">Reset to standard rules</button><button class="btn ghost" id="why">How signals work</button>`)
  $('save').onclick = () => {
    if (!$('prefCost').reportValidity()) return
    prefs.n = +$('prefN').value; prefs.scale = +$('prefScale').value; prefs.gap = +$('prefGap').value; prefs.cost = +$('prefCost').value
    closeDialog(); applyRules('Settings applied')
    if (page === 'test') testControls()
  }
  $('std').onclick = () => { prefs.n = 4; prefs.scale = 1; prefs.gap = .25; closeDialog(); applyRules('Standard rules applied') }
  $('why').onclick = how
}
function contractDetails() {
  const m = market(), w = kalWindow()
  modal('Kalshi · BTC 15m', `<h3>${clock(w)} – ${clock(w + 900)}</h3>
 <p>Will BTC be higher in 15 minutes? YES wins if the final BRTI average meets or beats the opening reference. Coinbase is a stand-in for that price. Check the strike and terms on Kalshi.</p>
 ${m?.estimated ? '<p>Estimated target · ' + usd(m.level, 2) + '. Kalshi could not be reached, so this is Coinbase’s average price in the minute before the window opened. Type the exact target below to override it.</p>' : ''}${m && !m.manual && !m.estimated ? '<p>Market target from Kalshi · ' + usd(m.level, 2) + '</p>' : '<label>Current Kalshi target in USD<input id="strike" type="number" required placeholder="Price to beat" min="0.01" step="0.01" inputmode="decimal" value="' + (m?.manual ? m.level : '') + '"><p>Use the target from the active KXBTC15M contract. Manual entries expire at the next quarter hour.</p></label><button class="btn" id="setStrike">Use this target</button>'}
 <button class="btn ghost" id="kalRules">View signal rules</button>`)
  if ($('setStrike')) $('setStrike').onclick = () => {
    if (!$('strike').reportValidity()) return
    if (kalWindow() !== w) { closeDialog(); toast('The window changed. Check the new target.'); return }
    manual = { t: w, level: +$('strike').value, manual: true }; previous = null; lastView = ''; closeDialog(); render()
  }
  $('kalRules').onclick = how
}
function feedDetails() {
  const x = latest()
  modal('Market data', `<h3>Coinbase · ${esc(prefs.sym)}/USD</h3><p>Last quote &nbsp; ${ticker ? clock(ticker.t, true) : 'Unavailable'}<br>Last analyzed close &nbsp; ${x ? stamp(x.time) : 'Unavailable'}</p>
 <p>Prices refresh about every three seconds. 5starz switches to Wait if the latest trade is more than 15 seconds old or the last minute is missing. Check that your device clock is set automatically.</p>
 <h3>Kalshi · KXBTC15M</h3><p>In Kalshi mode the target and YES/NO prices refresh about every 15 seconds.</p>
 <button id="refresh" class="btn">Refresh feeds</button>`)
  $('refresh').onclick = () => { closeDialog(); refresh() }
}

// ---------- alerts ----------
function chime(d) {
  if (!audio) return
  const t = audio.currentTime
  for (let i = 0; i < 2; i++) {
    const osc = audio.createOscillator(), gain = audio.createGain(), at = t + i * .13
    osc.frequency.value = (d > 0 ? [622, 932] : [740, 494])[i]
    gain.gain.setValueAtTime(.001, at); gain.gain.exponentialRampToValueAtTime(.07, at + .015); gain.gain.exponentialRampToValueAtTime(.001, at + .29)
    osc.connect(gain).connect(audio.destination); osc.start(at); osc.stop(at + .32)
  }
}
const swReg = 'serviceWorker' in navigator ? navigator.serviceWorker.register('/sw.js').catch(() => null) : Promise.resolve(null)
const pushSupported = () => 'PushManager' in window && 'Notification' in window && 'serviceWorker' in navigator
const keyBytes = b64 => { const s = atob((b64 + '='.repeat((4 - b64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, c => c.charCodeAt(0)) }
async function currentSub() { const reg = await swReg; return reg ? reg.pushManager.getSubscription() : null }
async function alertsModal() {
  modal('Alerts', '<p>Loading your alert settings…</p>')
  let a
  try { a = await api('/api/alerts') } catch (e) { if (e.message !== 'auth') $('modal').innerHTML = '<p>Could not load alert settings. Try again.</p>'; return }
  const sub = pushSupported() ? await currentSub() : null
  const ios = /iphone|ipad/i.test(navigator.userAgent) && !navigator.standalone
  const toggle = (id, on, label, sub2, dis) => `<label class="toggle"><input type="checkbox" id="${id}" ${on ? 'checked' : ''} ${dis ? 'disabled' : ''}><span><b>${label}</b><small>${sub2}</small></span></label>`
  $('modal').innerHTML = `<h3>On this device</h3>
 ${toggle('aSound', sound, 'Sound while 5starz is open', 'Chimes on new Bullish or Bearish signals for the coin and mode on screen.')}
 ${toggle('aPush', !!sub && a.push, 'Push notifications', pushSupported() ? 'Pops up on this phone or computer even when 5starz is closed.' : ios ? 'On iPhone: tap Share, then Add to Home Screen, open 5starz from there and turn this on.' : 'This browser does not support push notifications.', !pushSupported())}
 <h3>Email</h3>
 ${toggle('aEmail', a.email, 'Email me signals', a.emailReady ? 'Sent to the email you log in with. Scalp emails are limited to one every 10 minutes.' : 'Email isn’t set up on this server yet.', !a.emailReady)}
 <h3>Which signals</h3>
 ${toggle('aKalshi', a.kalshi, 'Kalshi 15m calls', 'At most one per 15-minute window.')}
 ${toggle('aScalp', a.scalp, 'Scalp 5m flips', 'Each change into a long or short bias. Can be many per day.')}
 <label>Votes required<select id="aN">${threshold(a.n)}</select><p>Push and email alerts follow the standard rules on BTC, the same calls as the track record.</p></label>
 <button class="btn" id="aTest">Send a test alert</button><p id="aMsg" role="status"></p>`
  const saveAlerts = async () => { try { await api('/api/alerts', { method: 'POST', body: { email: $('aEmail').checked, kalshi: $('aKalshi').checked, scalp: $('aScalp').checked, n: +$('aN').value } }); $('aMsg').textContent = 'Saved.' } catch { $('aMsg').textContent = 'Could not save. Try again.' } }
  for (const id of ['aEmail', 'aKalshi', 'aScalp', 'aN']) $(id).onchange = saveAlerts
  $('aSound').onchange = async () => {
    try { if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)(); await audio.resume(); sound = $('aSound').checked; if (sound) chime(1) } catch { $('aSound').checked = false; toast('Sound is unavailable in this browser.') }
    $('notify').classList.toggle('active', sound)
  }
  $('aPush').onchange = async () => {
    const el = $('aPush')
    el.disabled = true
    try {
      if (el.checked) {
        if (await Notification.requestPermission() !== 'granted') throw Error('Notifications are blocked. Allow them for this site in your browser settings.')
        const reg = await swReg
        if (!reg) throw Error('This browser could not start notifications.')
        const s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(a.vapid) })
        await api('/api/push/subscribe', { method: 'POST', body: { subscription: s.toJSON() } })
        $('aMsg').textContent = 'Push notifications are on for this device.'
      } else {
        const s = await currentSub()
        if (s) { await api('/api/push/unsubscribe', { method: 'POST', body: { endpoint: s.endpoint } }); await s.unsubscribe() }
        $('aMsg').textContent = 'Push notifications are off for this device.'
      }
    } catch (e) { el.checked = !el.checked; $('aMsg').textContent = e.message === 'auth' ? '' : e.message }
    finally { el.disabled = false }
  }
  $('aTest').onclick = async () => {
    try { const r = await api('/api/alerts/test', { method: 'POST', body: {} }); $('aMsg').textContent = r.pushed || r.emailed ? `Test sent${r.pushed ? ' to ' + r.pushed + ' device' + (r.pushed > 1 ? 's' : '') : ''}${r.emailed ? (r.pushed ? ' and' : '') + ' by email' : ''}.` : 'Turn on push or email first.' }
    catch (e) { $('aMsg').textContent = e.message }
  }
}

// ---------- pages and events ----------
function showPage(v) {
  if (!['home', 'record', 'test'].includes(v)) v = 'home'
  if ($('chartCard').classList.contains('expand')) expand()
  const changed = page !== v
  page = v
  for (const id of ['home', 'record', 'test']) $(id).hidden = id !== v
  $$('nav button[data-page], .tabbar button[data-page]').forEach(el => { el.classList.toggle('active', el.dataset.page === v); el.setAttribute('aria-current', el.dataset.page === v ? 'page' : 'false') })
  if (location.hash.slice(1) !== (v === 'home' ? '' : v)) history.replaceState(null, '', v === 'home' ? location.pathname : '#' + v)
  if (v === 'test') { if (changed) { testMode = prefs.mode; if (!validSignal() && now() - first > 8 && prefs.sym === 'BTC') $('period').value = '0'; testControls(); runTest() } }
  else testSerial++
  if (v === 'record') loadRecord()
  if (v === 'home') { drawPrice(); render() }
  if (changed) window.scrollTo(0, 0)
}
function expand() {
  const full = $('chartCard').classList.toggle('expand')
  $('expand').innerHTML = icon(full ? 'close' : 'expand'); $('expand').title = full ? 'Close expanded chart' : 'Expand chart'; $('expand').setAttribute('aria-label', $('expand').title)
  document.body.style.overflow = full ? 'hidden' : ''; chartHover = null
  if (full) { view.count = Math.min(400, Math.round(view.count * 1.6)); $('priceChart').focus() } else view.count = Math.round(view.count / 1.6)
  drawPrice()
}
document.addEventListener('click', e => {
  const b = e.target.closest('button')
  if (!b) return
  const d = b.dataset
  if (d.page) showPage(d.page)
  if (d.open === 'alerts') alertsModal()
  if (d.sym) setSym(d.sym)
  if (d.rec) { recMode = d.rec; loadRecord() }
  if (d.mode && b.closest('#modeHome')) {
    if (d.mode === 'kalshi' && prefs.sym !== 'BTC') return
    prefs.mode = d.mode; save(); modes('modeHome', prefs.mode); previous = null; lastView = ''; render(); fetchMarket(); if (kal()) fetchEdge()
  } else if (d.mode && b.closest('#modeTest')) {
    testMode = d.mode; modes('modeTest', testMode)
    const val = $('testN').value, cost = $('testCost').value; testControls(); $('testN').value = val; $('testCost').value = cost; runTest()
  }
  if (d.frame) { prefs.frame = +d.frame; save(); frames(); chartHover = null; view.offset = 0; fetchFrame() }
  if (d.style) { prefs.style = d.style; save(); frames(); drawPrice() }
  if (d.help) how()
  if (d.ind) {
    const i = +d.ind, x = validSignal() ? latest() : null
    modal(labels[i], '<h3>' + (x ? displayVal(i, x) + ' · ' + (x.votes[i] ? nameDir(x.votes[i]) : 'Neutral') : 'Awaiting live data') + '</h3><p>' + descriptions[i] + '</p><p>Values inside the neutral zone don’t vote. All indicators use closed one-minute candles.' + (x ? ' The current 14-period ATR is ' + usd(x.atr) + '.' : '') + '</p><button class="btn ghost" id="moreRules">All signal rules</button>')
    $('moreRules').onclick = how
  }
})
$('recN').onchange = () => { recN = +$('recN').value; loadRecord() }
$('close').onclick = closeDialog
$('dialog').onclick = e => {
  if (e.target !== $('dialog')) return
  const r = $('dialog').getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeDialog()
}
$('agreement').onclick = how; $('status').onclick = feedDetails; $('notify').onclick = alertsModal
$('settings').onclick = settings; $('account').onclick = () => location.href = '/account'; $('editWatch').onclick = editWatch
$('run').onclick = runTest; $('train').onclick = train
for (const id of ['testN', 'testCost', 'period']) $(id).oninput = resetTest
$('expand').onclick = expand; $('zoomIn').onclick = () => zoom(1 / 1.25); $('zoomOut').onclick = () => zoom(1.25)
$('liveBtn').onclick = () => { view.offset = 0; drawPrice() }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('dialog').open && $('chartCard').classList.contains('expand')) expand() })
const resize = () => { if (page === 'home') drawPrice(); else if (page === 'test') equityChart() }
new ResizeObserver(resize).observe($('plot'))
window.addEventListener('resize', resize)
document.fonts.ready.then(resize)
document.addEventListener('visibilitychange', () => { if (!document.hidden) { lastView = ''; poll() } })
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h === 'alerts') alertsModal(); else showPage(h || 'home') })
modes('modeHome', prefs.mode); frames(); renderSymbol(); renderWatch()
{ const h = location.hash.slice(1); if (h === 'alerts') { showPage('home'); alertsModal() } else showPage(h || 'home') }
poll(); setInterval(poll, 1000)
if (prefs.frame !== 60) fetchFrame()
