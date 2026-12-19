'use strict'
// Alert settings per member, plus email and phone/desktop push delivery.
const crypto = require('node:crypto')
const webpush = require('web-push')
const S = require('./store')

let users = S.readJSON('users.json', {})
const save = () => S.writeJSON('users.json', users)

let vapid = process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY
  ? { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY }
  : S.readJSON('vapid.json', null)
if (!vapid) { vapid = webpush.generateVAPIDKeys(); S.writeJSON('vapid.json', vapid) }

function configure({ subject }) { webpush.setVapidDetails(subject, vapid.publicKey, vapid.privateKey) }
const publicKey = () => vapid.publicKey

function prefs(email) {
  const u = users[email] || {}
  return { email: !!u.email, push: !!u.push, kalshi: u.kalshi !== false, scalp: !!u.scalp, n: [3, 4, 5].includes(u.n) ? u.n : 4, devices: (u.subs || []).length }
}
function setPrefs(email, p) {
  const u = users[email] = users[email] || {}
  for (const k of ['email', 'push', 'kalshi', 'scalp']) if (typeof p[k] === 'boolean') u[k] = p[k]
  if ([3, 4, 5].includes(p.n)) u.n = p.n
  save()
  return prefs(email)
}
function subscribe(email, sub) {
  if (!sub || typeof sub.endpoint !== 'string' || !sub.endpoint.startsWith('https://') || sub.endpoint.length > 1000 || !sub.keys?.p256dh || !sub.keys?.auth) throw Error('Bad subscription')
  const u = users[email] = users[email] || {}
  u.subs = (u.subs || []).filter(s => s.endpoint !== sub.endpoint)
  u.subs.push({ endpoint: sub.endpoint, keys: { p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth) } })
  u.subs = u.subs.slice(-10)
  u.push = true
  save()
  return prefs(email)
}
function unsubscribe(email, endpoint) {
  const u = users[email]
  if (u) { u.subs = (u.subs || []).filter(s => s.endpoint !== endpoint); if (!u.subs.length) u.push = false; save() }
  return prefs(email)
}

const money = v => '$' + Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
function message(e) {
  if (e.mode === 'kalshi') {
    const left = Math.max(1, Math.round((e.window + 900 - e.time) / 60))
    return {
      title: `Kalshi ${e.dir > 0 ? 'YES' : 'NO'} bias · BTC 15m`,
      body: `BTC ${money(e.price)} vs target ${money(e.level)}${e.ask ? ` · ${e.dir > 0 ? 'YES' : 'NO'} ask ${Math.round(e.ask * 100)}¢` : ''} · ${e.votes}/5 votes · about ${left} min left in the window.`,
    }
  }
  return { title: `BTC ${e.dir > 0 ? 'Bullish' : 'Bearish'} · scalp 5m`, body: `${e.dir > 0 ? 'Long' : 'Short'} bias at ${money(e.price)} with ${e.votes}/5 votes. Looks 5 minutes ahead.` }
}

async function push(email, payload) {
  const u = users[email]
  let sent = 0
  for (const sub of [...(u?.subs || [])]) {
    try { await webpush.sendNotification(sub, JSON.stringify(payload), { TTL: 300, urgency: 'high' }); sent++ }
    catch (err) { if (err.statusCode === 404 || err.statusCode === 410) unsubscribe(email, sub.endpoint) }
  }
  return sent
}

// Called by the tracker for every new signal it logs.
async function notify(entry, { access, sendEmail, base }) {
  const msg = message(entry)
  for (const [email, u] of Object.entries(users)) {
    const p = prefs(email)
    if (!(p.email || p.push) || p.n !== entry.n || !p[entry.mode]) continue
    try { if (!(await access(email)).ok) continue } catch { continue }
    if (p.push) await push(email, { ...msg, url: '/app', tag: '5starz-' + entry.mode })
    const gap = entry.mode === 'scalp' ? 10 * 60e3 : 0
    if (p.email && Date.now() - (u.lastEmail || 0) >= gap) {
      u.lastEmail = Date.now()
      try { await sendEmail(email, '5starz · ' + msg.title, `${msg.body}\n\nOpen the dashboard: ${base}/app\nChange or turn off alerts: ${base}/app#alerts\n\nNot financial advice.`) } catch (err) { console.error('alert email failed:', err.message) }
    }
  }
  save()
}
async function test(email, { sendEmail, base }) {
  const p = prefs(email), msg = { title: '5starz test alert', body: 'Alerts are working. You will get one like this when a signal you chose fires.' }
  let pushed = 0, emailed = false
  if (p.push) pushed = await push(email, { ...msg, url: '/app', tag: '5starz-test' })
  if (p.email) { await sendEmail(email, msg.title, msg.body + `\n\n${base}/app`); emailed = true }
  return { pushed, emailed }
}
module.exports = { configure, publicKey, prefs, setPrefs, subscribe, unsubscribe, notify, test, _id: () => crypto.randomUUID() }
