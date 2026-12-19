'use strict'
// Runs the signal engine on the server around the clock:
// - a watchlist snapshot for every coin, once a minute
// - a live track record: every BTC scalp flip and Kalshi call, with its real result
// - Kalshi hit rates from the last 7 days of settled markets, for the edge view
const crypto = require('node:crypto')
const C = require('../site/engine.js')
const M = require('./market')
const S = require('./store')

const NS = [3, 4, 5]
const GAP = C.defaults.gap
const now = () => Math.floor(Date.now() / 1000)
const unix = iso => Math.floor(Date.parse(iso) / 1000)

let pending = S.readJSON('pending.json', [])
let record = S.readLines('record.jsonl')
const watch = {}
let lastMinute = 0, lastBtc = 0, edge = { updated: 0, data: {} }, edgeBusy = false
const listeners = []
const on = fn => listeners.push(fn)
const emit = e => { for (const fn of listeners) Promise.resolve().then(() => fn(e)).catch(err => console.error('alert error:', err.message)) }
const savePending = () => S.writeJSON('pending.json', pending)

function open(entry) {
  entry.id = crypto.randomBytes(6).toString('hex')
  pending.push(entry)
  savePending()
  emit(entry)
}
function finish(entry, result) {
  Object.assign(entry, result, { resolvedAt: now() })
  pending = pending.filter(e => e !== entry)
  record.push(entry)
  S.appendLine('record.jsonl', entry)
  savePending()
}

async function scanCoins() {
  await Promise.all(M.COINS.map(async coin => {
    try {
      const bars = C.asBars(await M.candles(coin, 60)).filter(b => b.t + 60 <= now())
      const a = C.analyze(bars), x = a.at(-1)
      const st = watch[coin] = { ...(watch[coin] || {}), coin, price: bars.at(-1)?.c ?? null, time: x?.time ?? null, bull: x?.bull ?? 0, bear: x?.bear ?? 0, dir: x ? C.decide(x, C.defaults.n, 'scalp').dir : 0 }
      try { st.open = +(await M.stats(coin)).open || st.open } catch {}
      if (coin === 'BTC') await btc(bars, a)
    } catch (e) { if (watch[coin]) watch[coin].stale = true }
  }))
}

async function btc(bars, a) {
  const x = a.at(-1), p = a.at(-2)
  if (!x || x.time <= lastBtc || x.time < now() - 150) return
  lastBtc = x.time
  const votes = Math.max(x.bull, x.bear)
  for (const n of NS) {
    const d = C.decide(x, n, 'scalp').dir, pd = p && p.time === x.time - 60 ? C.decide(p, n, 'scalp').dir : d
    if (d && d !== pd && !pending.some(e => e.mode === 'scalp' && e.n === n))
      open({ mode: 'scalp', n, sym: 'BTC', time: x.time, dir: d, votes, price: x.price })
  }
  const w = x.time - x.time % 900
  let m
  try { m = ((await M.kalshiOpen()).markets || []).find(k => unix(k.open_time) === w) } catch {}
  if (!m || !(+m.floor_strike > 0)) return
  const recent = record.slice(-60)
  for (const n of NS) {
    const done = e => e.mode === 'kalshi' && e.n === n && e.window === w
    if (pending.some(done) || recent.some(done)) continue
    const d = C.decide(x, n, 'kalshi', +m.floor_strike, GAP).dir
    if (!d) continue
    const ask = +(d > 0 ? m.yes_ask_dollars : m.no_ask_dollars) || null
    open({ mode: 'kalshi', n, sym: 'BTC', time: x.time, window: w, dir: d, votes, level: +m.floor_strike, ask, ticker: m.ticker, price: x.price })
  }
}

async function resolve() {
  const t = now()
  const scalps = pending.filter(e => e.mode === 'scalp' && t >= e.time + 305)
  if (scalps.length) {
    let bars = []
    try { bars = C.asBars(await M.candles('BTC', 60)) } catch {}
    const at = new Map(bars.map(b => [b.t, b]))
    for (const e of scalps) {
      const a = at.get(e.time), b = at.get(e.time + 240)
      if (a && b) { const ret = e.dir * (b.c / a.o - 1); finish(e, { entry: a.o, exit: b.c, ret, correct: ret > 0 }) }
      else if (t > e.time + 3 * 3600) finish(e, { void: true })
    }
  }
  for (const e of pending.filter(e => e.mode === 'kalshi' && t >= e.window + 960)) {
    try {
      const m = (await M.kalshiSettled(e.window, e.window + 900)).find(k => k.t === e.window)
      if (m) {
        const correct = (e.dir > 0) === (m.result === 'yes')
        finish(e, { outcome: m.result.toUpperCase(), settle: +m.price || null, correct, pnl: e.ask ? (correct ? 1 : 0) - e.ask : null })
      } else if (t > e.window + 12 * 3600) finish(e, { void: true })
    } catch {}
  }
}

async function refreshEdge() {
  if (edgeBusy) return
  edgeBusy = true
  try {
    const end = now() - now() % 900, start = end - 7 * 86400
    const bars = C.asBars(await M.history('BTC', start - 180 * 60, end)).filter(b => b.t < end)
    const settled = C.markets((await M.kalshiSettled(start, end)).map(m => [m.t, m.level, m.result, m.price]))
    const analysis = C.analyze(bars), data = {}
    for (const n of NS) {
      const r = C.simulate(bars, { n, mode: 'kalshi', settled, start, end, gap: GAP }, analysis)
      const side = d => { const ts = r.trades.filter(x => x.dir === d); return { count: ts.length, hits: ts.filter(x => x.correct).length } }
      data[n] = { yes: side(1), no: side(-1) }
    }
    edge = { updated: now(), data }
  } catch (e) { console.error('edge refresh failed:', e.message) }
  finally { edgeBusy = false }
}

// ---------- views ----------
function summarize(rows) {
  const done = rows.filter(r => !r.void && 'correct' in r)
  const hits = done.filter(r => r.correct).length
  const priced = done.filter(r => r.pnl != null)
  const side = d => { const s = done.filter(r => r.dir === d); return { count: s.length, hits: s.filter(r => r.correct).length } }
  return {
    count: done.length, hits, rate: done.length ? hits / done.length : null,
    pnl: priced.reduce((a, r) => a + r.pnl, 0), priced: priced.length,
    avgAsk: priced.length ? priced.reduce((a, r) => a + r.ask, 0) / priced.length : null,
    avgRet: done.length && done[0].ret != null ? done.reduce((a, r) => a + (r.ret || 0), 0) / done.length : null,
    yes: side(1), no: side(-1),
  }
}
function recordView(mode, n) {
  const t = now(), rows = record.filter(r => r.mode === mode && r.n === n)
  return {
    since: record.length ? Math.min(...record.slice(0, 50).map(r => r.time)) : null,
    stats: { d1: summarize(rows.filter(r => r.time >= t - 86400)), d7: summarize(rows.filter(r => r.time >= t - 7 * 86400)), d30: summarize(rows.filter(r => r.time >= t - 30 * 86400)), all: summarize(rows) },
    open: pending.filter(e => e.mode === mode && e.n === n),
    recent: rows.filter(r => !r.void).slice(-100).reverse(),
  }
}
function edgeView() {
  const t = now(), out = {}
  for (const n of NS) {
    const live = summarize(record.filter(r => r.mode === 'kalshi' && r.n === n && r.time >= t - 30 * 86400))
    const back = edge.data[n] || { yes: { count: 0, hits: 0 }, no: { count: 0, hits: 0 } }
    const pick = k => live[k].count >= 30 ? { ...live[k], source: 'live, last 30 days' } : { ...back[k], source: 'backtest, last 7 days' }
    out[n] = { yes: pick('yes'), no: pick('no') }
  }
  return { updated: edge.updated, data: out }
}
function publicRecord() {
  const k = summarize(record.filter(r => r.mode === 'kalshi' && r.n === 4)), s = summarize(record.filter(r => r.mode === 'scalp' && r.n === 4))
  return { since: record[0]?.time || null, kalshi: { count: k.count, rate: k.rate, pnl: k.pnl, priced: k.priced }, scalp: { count: s.count, rate: s.rate } }
}
const watchlist = () => M.COINS.map(c => watch[c] || { coin: c })

function start() {
  const loop = async () => {
    const t = now()
    try {
      if (t - lastMinute >= 60 && t % 60 >= 4) { lastMinute = t - t % 60; await scanCoins() }
      await resolve()
    } catch (e) { console.error('tracker:', e.message) }
  }
  setInterval(loop, 5000).unref()
  setTimeout(refreshEdge, 15000).unref()
  setInterval(refreshEdge, 3600e3).unref()
  loop()
}
module.exports = { start, on, watchlist, recordView, edgeView, publicRecord, _state: () => ({ pending, record, watch, edge }) }
