const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { runInNewContext } = require('node:vm')
const registerChat = require('../chat')

const ui = readFileSync(require('node:path').join(__dirname, '../script.js'), 'utf8')
function mockTab() {
  const handlers = {}
  const emitted = []
  const socket = {
    id: 'one', connected: false, on: (name, callback) => { handlers[name] = callback },
    timeout: () => socket, emit: (...event) => { emitted.push(event) }
  }
  const elements = {
    'message-container': { children: [], append(element) { this.children.push(element) } },
    'send-container': { addEventListener(_event, callback) { this.submit = callback } },
    'message-input': { value: '' }, 'send-button': { disabled: true }, 'connection-status': {}
  }
  runInNewContext(ui, {
    io: () => socket, prompt: () => 'Sky',
    document: { getElementById: id => elements[id], createElement: () => ({}) }
  })
  return { handlers, emitted, socket, elements, submit: () => elements['send-container'].submit({ preventDefault() {} }) }
}

test('the actual client registers its nickname on initial connect and reconnect', () => {
  const { handlers, emitted, socket, elements, submit } = mockTab()
  const button = elements['send-button']
  const input = elements['message-input']
  socket.connected = true
  handlers.connect()
  assert.deepEqual(emitted.map(event => event.slice(0, 2)), [['new-user', 'Sky']])
  assert.equal(button.disabled, true)
  emitted[0][2](null, true)
  assert.equal(button.disabled, false)
  handlers.disconnect()
  socket.connected = false
  input.value = 'sample after reconnect'
  submit()
  assert.equal(emitted.length, 1)
  assert.equal(button.disabled, true)
  socket.id = 'two'
  socket.connected = true
  handlers.connect()
  assert.deepEqual(emitted[1].slice(0, 2), ['new-user', 'Sky'])
  emitted[1][2](null, true)
  submit()
  assert.deepEqual(emitted[2].slice(0, 2), ['send-chat-message', 'sample after reconnect'])
  emitted[2][2](null, true)
  assert.equal(elements['message-container'].children[0].textContent, 'You: sample after reconnect')
  assert.equal(input.value, '')
})

test('ordinary delivery errors leave the draft intact rather than displaying it as sent', () => {
  const { handlers, emitted, socket, elements, submit } = mockTab()
  socket.connected = true
  handlers.connect()
  emitted[0][2](null, true)
  elements['message-input'].value = 'test message'
  submit()
  emitted[1][2](new Error('timeout'))
  assert.equal(elements['message-input'].value, 'test message')
  assert.match(elements['message-container'].children[0].textContent, /not confirmed/)
})

test('the actual server handler exchanges named messages across a disconnect and new socket', () => {
  let connect
  registerChat({ on(event, callback) { assert.equal(event, 'connection'); connect = callback } })
  const seen = []
  function join() {
    const handlers = {}
    connect({ on(name, callback) { handlers[name] = callback }, broadcast: { emit: (...event) => seen.push(event) } })
    return handlers
  }
  const ack = accepted => assert.equal(accepted, true)
  const a = join()
  a['new-user']('Sky', ack)
  a['send-chat-message']('First sample', ack)
  a.disconnect()
  const b = join()
  b['new-user']('Sky', ack)
  b['send-chat-message']('Back online', ack)
  assert.deepEqual(seen, [
    ['user-connected', 'Sky'], ['chat-message', { name: 'Sky', message: 'First sample' }],
    ['user-disconnected', 'Sky'], ['user-connected', 'Sky'],
    ['chat-message', { name: 'Sky', message: 'Back online' }]
  ])
})

test('only a joined socket with a nonblank message is broadcast', () => {
  const handlers = {}
  const sent = []
  registerChat({ on: (_, connect) => connect({
    on(name, callback) { handlers[name] = callback }, broadcast: { emit: (...event) => sent.push(event) }
  }) })
  const rejected = ok => assert.equal(ok, false)
  handlers['send-chat-message']('sample', rejected)
  handlers['new-user']('  ', rejected)
  handlers.disconnect()
  assert.deepEqual(sent, [])
  handlers['new-user']('  Sky  ', ok => assert.equal(ok, true))
  handlers['send-chat-message'](' ', rejected)
  handlers['send-chat-message'](' '.repeat(501), rejected)
  assert.deepEqual(sent, [['user-connected', 'Sky']])
})

test('a second submission while awaiting an acknowledgement cannot duplicate the pending message', () => {
  const { handlers, emitted, socket, elements, submit } = mockTab()
  socket.connected = true
  handlers.connect()
  emitted[0][2](null, true)
  elements['message-input'].value = 'sample'
  submit()
  submit()
  assert.equal(emitted.length, 2)
  assert.equal(elements['send-button'].disabled, true)
  emitted[1][2](new Error('timeout'))
  assert.equal(elements['send-button'].disabled, false)
  assert.equal(elements['message-input'].value, 'sample')
  submit()
  assert.equal(emitted.length, 3)
  emitted[2][2](null, true)
  assert.equal(elements['send-button'].disabled, false)
  assert.equal(elements['message-input'].value, '')
})
