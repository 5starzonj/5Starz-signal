'use strict'
// Shared, cached access to Coinbase and Kalshi public data.
// Many users and the tracker all read through this, so upstream sees only a few calls.

const COINS = ['BTC', 'ETH', 'SOL', 'XRP', 'DOGE', 'ADA', 'AVAX', 'LINK', 'LTC']
const CB = 'https://api.exchange.coinbase.com/products/'
const KS = 'https://api.elections.kalshi.com/trade-api/v2/markets'

const cache = new Map(), inflight = new Map()
async function cached(key, ttl, url) {
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < ttl) return hit.body
  if (inflight.has(key)) return inflight.get(key)
  const job = (async () => {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': '5starz-server', Accept: 'application/json' }, signal: AbortSignal.timeout(10000) })
      const body = await r.text()
      if (!r.ok) throw Error('upstream ' + r.status)
      cache.delete(key); cache.set(key, { at: Date.now(), body })
      while (cache.size > 4000) cache.delete(cache.keys().next().value)
      return body
    } catch (e) {
      if (hit) return hit.body // last good copy; the app checks how fresh prices are
      throw e
    }
  })().finally(() => inflight.delete(key))
  inflight.set(key, job)
  return job
}
const getJSON = async (key, ttl, url) => JSON.parse(await cached(key, ttl, url))

// The only data requests the app may send through the server.
function route(raw) {
  let u
  try { u = new URL(raw) } catch { return null }
  const q = u.searchParams, at = u.origin + u.pathname, now = Math.floor(Date.now() / 1000)
  const m = at.match(/^https:\/\/api\.exchange\.coinbase\.com\/products\/([A-Z]+)-USD\/(ticker|stats|candles)$/)
  if (m && COINS.includes(m[1])) {
    const [, coin, kind] = m, base = `${CB}${coin}-USD/`
    if (kind === 'ticker') return { key: 'ticker:' + coin, ttl: 2000, url: base + 'ticker' }
    if (kind === 'stats') return { key: 'stats:' + coin, ttl: 60000, url: base + 'stats' }
    const g = +q.get('granularity')
    if (![60, 300, 900, 3600].includes(g)) return null
    const end = q.has('end') ? +q.get('end') : now
    if (end >= now - 2 * g) return liveCandles(coin, g)
    const start = +q.get('start')
    if (!Number.isInteger(start) || !Number.isInteger(end) || end <= start || end - start > 300 * g) return null
    return { key: `hist:${coin}:${g}:${start}:${end}`, ttl: end < now - 900 ? 7 * 864e5 : 60000, url: `${base}candles?granularity=${g}&start=${start}&end=${end}` }
  }
  if (at === KS && q.get('series_ticker') === 'KXBTC15M') {
    const status = q.get('status')
    const p = new URLSearchParams({ series_ticker: 'KXBTC15M', status: status || '', limit: String(Math.min(1000, Math.max(1, +q.get('limit') || 100))) })
    if (status === 'open') return { key: 'kalshi-open', ttl: 4000, url: KS + '?' + p }
    if (status === 'settled') {
      for (const k of ['min_close_ts', 'max_close_ts', 'cursor']) if (q.get(k)) p.set(k, q.get(k))
      return { key: 'kalshi:' + p, ttl: 120000, url: KS + '?' + p }
    }
  }
  return null
}
function liveCandles(coin, g) {
  const now = Math.floor(Date.now() / 1000)
  return { key: `live:${coin}:${g}`, ttl: g === 60 ? 5000 : 20000, url: `${CB}${coin}-USD/candles?granularity=${g}&start=${now - 299 * g}&end=${now}` }
}
const viaRoute = r => getJSON(r.key, r.ttl, r.url)
const candles = (coin, g = 60) => viaRoute(liveCandles(coin, g))
const ticker = coin => viaRoute(route(`${CB}${coin}-USD/ticker`))
const stats = coin => getJSON('stats5:' + coin, 300000, `${CB}${coin}-USD/stats`)
const kalshiOpen = () => getJSON('kalshi-open', 4000, `${KS}?series_ticker=KXBTC15M&status=open&limit=10`)
async function history(coin, start, end) {
  const rows = []
  for (let last = end - 60; last > start - 300 * 60; last -= 18000) {
    const s = last - 299 * 60, r = route(`${CB}${coin}-USD/candles?granularity=60&start=${s}&end=${last}`)
    rows.push(...await viaRoute(r))
  }
  return rows
}
async function kalshiSettled(start, end) {
  const out = []
  let cursor = ''
  for (let p = 0; p < 8; p++) {
    const q = new URLSearchParams({ series_ticker: 'KXBTC15M', status: 'settled', limit: '1000', min_close_ts: String(start), max_close_ts: String(end + 900) })
    if (cursor) q.set('cursor', cursor)
    const j = await getJSON('kalshi:' + q, 120000, KS + '?' + q)
    for (const m of j.markets || []) {
      if (m.result === 'yes' || m.result === 'no') out.push({ t: Math.floor(Date.parse(m.open_time) / 1000), ticker: m.ticker, level: +m.floor_strike, result: m.result, price: m.expiration_value })
    }
    cursor = j.cursor
    if (!cursor || !(j.markets || []).length) break
  }
  return out
}
module.exports = { COINS, cached, route, candles, ticker, stats, kalshiOpen, history, kalshiSettled }
