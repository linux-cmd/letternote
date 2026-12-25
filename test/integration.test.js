const test = require('node:test')
const assert = require('node:assert/strict')
const { once } = require('node:events')
const path = require('node:path')
const { start } = require('../server')

test('loopback HTTP and two real Socket.IO connections exchange synthetic messages', { timeout: 10000 }, async t => {
  const { http, io } = start(0)
  const clients = []
  t.after(async () => {
    clients.forEach(client => client.disconnect())
    await io.close()
  })
  if (!http.listening) await once(http, 'listening')
  const { address, port } = http.address()
  assert.equal(address, '127.0.0.1')
  const base = 'http://127.0.0.1:' + port
  assert.match(await (await fetch(base)).text(), /LetterNote/)
  assert.equal((await fetch(base + '/socket.io/socket.io.js')).status, 200)
  const ioClient = require(path.resolve(path.dirname(require.resolve('socket.io')), '../client-dist/socket.io.js'))
  async function tab(name) {
    const client = ioClient(base, { transports: ['websocket'], autoConnect: false, forceNew: true, timeout: 2000 })
    clients.push(client)
    const connected = new Promise((resolve, reject) => {
      client.once('connect', resolve)
      client.once('connect_error', reject)
    })
    client.connect()
    await connected
    assert.equal(await client.timeout(2000).emitWithAck('new-user', name), true)
    return client
  }
  const receiver = await tab('River')
  const a = await tab('Sky')
  async function exchange(client, message) {
    const receipt = new Promise(resolve => receiver.once('chat-message', resolve))
    assert.equal(await client.timeout(2000).emitWithAck('send-chat-message', message), true)
    assert.deepEqual(await receipt, { name: 'Sky', message })
  }
  await exchange(a, 'Hello from the first tab')
  a.disconnect()
  await exchange(await tab('Sky'), 'Hello after rejoining')
})
