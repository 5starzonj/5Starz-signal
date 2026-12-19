'use strict'
// Tiny file-based storage. On Render, point DATA_DIR at a persistent disk (see README),
// otherwise the track record and alert settings reset whenever the server restarts.
const fs = require('node:fs')
const path = require('node:path')

const DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'))
fs.mkdirSync(DIR, { recursive: true })
const file = name => path.join(DIR, name)

function readJSON(name, fallback) {
  try { return JSON.parse(fs.readFileSync(file(name), 'utf8')) } catch { return fallback }
}
function writeJSON(name, value) {
  const tmp = file(name + '.tmp')
  fs.writeFileSync(tmp, JSON.stringify(value))
  fs.renameSync(tmp, file(name))
}
function appendLine(name, value) { fs.appendFileSync(file(name), JSON.stringify(value) + '\n') }
function readLines(name) {
  try {
    return fs.readFileSync(file(name), 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean)
  } catch { return [] }
}
module.exports = { DIR, readJSON, writeJSON, appendLine, readLines }
