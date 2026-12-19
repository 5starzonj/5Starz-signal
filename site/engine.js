// 5starz signal engine. Shared by the app (browser) and the server (Node).
// All timestamps are candle starts in Unix seconds. This module has no clock or network access.
const C = {
  // Default rule settings. "scale" widens or narrows every indicator's neutral zone;
  // "gap" is how far past the Kalshi target (in ATRs) price must be for a Kalshi call.
  defaults: { n: 4, scale: 1, gap: 0.25 },

  asBars(rows, step = 60) {
    const unique = new Map()
    if (!Array.isArray(rows)) return []
    for (const row of rows) {
      if (!Array.isArray(row) || row.length < 6) continue
      const [t, l, h, o, c, v] = row.map(Number)
      if ([t, l, h, o, c, v].every(Number.isFinite) && t > 0 && t % step === 0 && l > 0 && l <= Math.min(o, c) && h >= Math.max(o, c) && v >= 0)
        unique.set(t, { t, o, h, l, c, v })
    }
    return [...unique.values()].sort((a, b) => a.t - b.t)
  },

  markets(rows) {
    const out = new Map()
    for (const [t, level, result, price, yesAsk, noAsk] of rows) {
      if (Number.isInteger(t) && t % 900 === 0 && Number.isFinite(+level) && level > 0 && ['yes', 'no'].includes(result))
        out.set(t, { t, level: +level, yes: result === 'yes', price: +price || null, yesAsk: +yesAsk || null, noAsk: +noAsk || null })
    }
    return out
  },

  // Needs consecutive one-minute candles; every rolling value resets across gaps.
  analyze(bars, scale = 1) {
    let count = 0, fast, slow, e12, e26, macdSig, gain, loss, atr, sumPV, sumV
    const pv = [], result = []
    for (let i = 0; i < bars.length; i++) {
      const { c, h, l, v, t } = bars[i]
      const reset = !i || t - bars[i - 1].t !== 60
      if (reset) { count = 0; fast = slow = e12 = e26 = c; gain = loss = macdSig = atr = sumPV = sumV = 0 }
      count++
      const prev = reset ? c : bars[i - 1].c
      const change = c - prev, up = Math.max(0, change), dn = Math.max(0, -change)
      const tr = Math.max(h - l, Math.abs(h - prev), Math.abs(l - prev))
      if (count <= 14) atr += tr / 14
      else atr += (tr - atr) / 14
      if (count <= 15) { gain += up / 14; loss += dn / 14 }
      else { gain += (up - gain) / 14; loss += (dn - loss) / 14 }
      fast += (c - fast) * 2 / 10; slow += (c - slow) * 2 / 22
      e12 += (c - e12) * 2 / 13; e26 += (c - e26) * 2 / 27
      const macd = e12 - e26
      macdSig += (macd - macdSig) * 2 / 10
      pv[i] = (h + l + c) / 3 * v
      sumPV += pv[i]; sumV += v
      if (count > 60) { sumPV -= pv[i - 60]; sumV -= bars[i - 60].v }
      if (count < 120 || sumV <= 0 || atr <= 0) { result.push(null); continue }
      const strength = gain + loss ? 100 * gain / (gain + loss) : 50
      const spread = fast - slow, hist = macd - macdSig, vwap = sumPV / sumV, mom = c - bars[i - 5].c
      const side = (x, dead) => x > dead ? 1 : x < -dead ? -1 : 0
      const k = scale
      const votes = [side(spread, .06 * atr * k), side(strength - 50, 5 * k), side(hist, .04 * atr * k), side(c - vwap, .1 * atr * k), side(mom, .4 * atr * k)]
      const bull = votes.filter(x => x === 1).length, bear = votes.filter(x => x === -1).length
      result.push({ time: t + 60, price: c, atr, fast, slow, vwap, votes, bull, bear, values: [spread, strength, hist, c - vwap, mom] })
    }
    return result
  },

  decide(x, n, mode, level, gap = 0.25) {
    if (!x) return { dir: 0, reason: 'Waiting for complete candles' }
    const dir = x.bull >= n ? 1 : x.bear >= n ? -1 : 0
    if (mode === 'kalshi') {
      const age = x.time % 900
      if (age === 0) return { dir: 0, reason: 'First minute forming' }
      if (age >= 840) return { dir: 0, reason: 'Final settlement minute' }
      if (!Number.isFinite(level) || level <= 0) return { dir: 0, reason: 'Target needed' }
      if (dir && (x.price - level) * dir < gap * x.atr) return { dir: 0, reason: 'Target filter blocked' }
    }
    return { dir, reason: dir ? (mode === 'kalshi' ? (dir === 1 ? 'YES bias' : 'NO bias') : (dir === 1 ? 'Long bias' : 'Short bias')) : 'Mixed signals' }
  },

  simulate(bars, settings, analysis) {
    const { n, mode, cost = 0, settled, start, end, gap = 0.25, scale = 1 } = settings, kal = mode === 'kalshi'
    analysis = analysis || C.analyze(bars, scale)
    let trades = [], balance = 1, peak = 1, dd = 0, next = 0, opportunities = 0, valid = 0, missing = 0, pnl = 0, priced = 0
    const windows = new Set()
    for (let i = 0; i < bars.length; i++) {
      const x = analysis[i], t = bars[i].t + 60, window = t - t % 900
      if (t < start || t >= end) continue
      if (kal) {
        if (window < start || window + 900 > end) continue
        if (!windows.has(window)) { windows.add(window); if (!settled.has(window)) missing++ }
      }
      if (!x) continue
      valid++
      if (t < next) continue
      const market = kal ? settled.get(window) : null
      if (kal && !market) continue
      if (!kal && (t + 300 > end || !bars[i + 5] || bars[i + 5].t !== t + 240)) continue
      opportunities++
      const { dir } = C.decide(x, n, mode, market?.level, gap)
      if (!dir) continue
      // Only a change into a bias counts as a new scalp alert.
      if (!kal && (!analysis[i - 1] || C.decide(analysis[i - 1], n, mode).dir === dir)) continue
      const entry = kal ? market.level : bars[i + 1].o
      const exit = kal ? market.price : bars[i + 5].c
      const correct = kal ? ((dir === 1) === market.yes) : dir * (exit - entry) > 0
      const ret = kal ? null : dir * (exit / entry - 1) - cost / 10000
      if (!kal) { balance *= 1 + ret; peak = Math.max(balance, peak); dd = Math.max(dd, 1 - balance / peak) }
      const ask = kal ? (dir > 0 ? market.yesAsk : market.noAsk) : null
      if (ask) { priced++; pnl += (correct ? 1 : 0) - ask }
      next = kal ? window + 900 : t + 300
      trades.push({ time: t, end: next, dir, votes: Math.max(x.bull, x.bear), entry, exit, correct, ret, balance, ask, outcome: kal ? (market.yes ? 'YES' : 'NO') : null })
    }
    const hits = trades.filter(t => t.correct).length, wins = trades.filter(t => t.ret > 0).length
    return { trades, hits, wins, dd, balance, opportunities, valid, missing, windows: windows.size, pnl, priced }
  },

  // "Training": try many rule settings on the first part of the data, keep the best,
  // then check it on the later part it never saw. Returns the winner and its unseen-data result.
  tune(bars, { mode, cost = 0, settled, start, end, minSignals = 15 }) {
    const kal = mode === 'kalshi', split = start + Math.floor((end - start) * 0.7 / 900) * 900
    const scales = [0.5, 0.75, 1, 1.5, 2], ns = [3, 4, 5], gaps = kal ? [0, 0.1, 0.25, 0.5] : [0.25]
    const score = r => kal ? (r.trades.length ? r.hits / r.trades.length : 0) : r.balance - 1
    let best = null
    const tried = []
    for (const scale of scales) {
      const analysis = C.analyze(bars, scale)
      for (const n of ns) for (const gap of gaps) {
        const train = C.simulate(bars, { n, mode, cost, settled, start, end: split, gap, scale }, analysis)
        if (train.trades.length < minSignals) continue
        const s = score(train)
        tried.push({ n, scale, gap, s, count: train.trades.length })
        if (!best || s > best.s) best = { n, scale, gap, s, train }
      }
    }
    if (!best) return null
    const test = C.simulate(bars, { n: best.n, mode, cost, settled, start: split, end, gap: best.gap, scale: best.scale })
    const base = C.simulate(bars, { ...C.defaults, mode, cost, settled, start: split, end })
    return { best: { n: best.n, scale: best.scale, gap: best.gap }, train: best.train, test, base, split, tried: tried.length }
  },
}
if (typeof module !== 'undefined') module.exports = C
