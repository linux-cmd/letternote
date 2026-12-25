const express = require('express')
const { createServer } = require('node:http')
const path = require('node:path')
const { Server } = require('socket.io')
const registerChat = require('./chat')

const HOST = '127.0.0.1'
function localRequest(req) {
  const host = req.headers.host || ''
  return /^(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(host)
    && (!req.headers.origin || req.headers.origin === 'http://' + host)
}

function start(port = 3000) {
  const app = express()
  app.use((req, res, next) => localRequest(req) ? next() : res.sendStatus(403))
  for (const [url, file] of Object.entries({
    '/': 'index.html',
    '/script.js': 'script.js',
    '/letternote_logo.png': 'letternote_logo.png'
  })) {
    app.get(url, (_req, res) => res.sendFile(path.join(__dirname, file)))
  }
  const http = createServer(app)
  const io = new Server(http, { allowRequest: (req, done) => done(null, localRequest(req)), maxHttpBufferSize: 4096 })
  registerChat(io)
  http.listen(port, HOST, () => {
    if (require.main === module) console.log('LetterNote: http://' + HOST + ':' + http.address().port)
  })
  return { http, io }
}

if (require.main === module) start()
module.exports = { start }
