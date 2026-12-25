const messageContainer = document.getElementById('message-container')
const messageForm = document.getElementById('send-container')
const messageInput = document.getElementById('message-input')
const sendButton = document.getElementById('send-button')
const connectionStatus = document.getElementById('connection-status')

const alias = (prompt('Pick a demo nickname (no real names).') || '').trim().slice(0, 32) || 'Guest'
const socket = io()
let ready = false
let pending = null

function setConnection(connected, label) {
  ready = connected
  if (!connected) pending = null
  sendButton.disabled = !connected || pending !== null
  connectionStatus.textContent = label
}

socket.on('connect', () => {
  const session = socket.id
  setConnection(false, 'Joining…')
  socket.timeout(2500).emit('new-user', alias, (error, accepted) => {
    if (!socket.connected || socket.id !== session) return
    setConnection(!error && accepted === true, error || !accepted ? 'Could not join. Reload to try again.' : 'Connected as ' + alias)
  })
})

socket.on('disconnect', () => setConnection(false, 'Disconnected. Reconnecting…'))
socket.on('connect_error', () => setConnection(false, 'Not connected. Is the local server running?'))
socket.on('chat-message', data => appendMessage(data.name + ': ' + data.message))
socket.on('user-connected', name => appendMessage(name + ' connected'))
socket.on('user-disconnected', name => appendMessage(name + ' disconnected'))

messageForm.addEventListener('submit', event => {
  event.preventDefault()
  const draft = messageInput.value
  const message = draft.trim()
  if (!ready || pending !== null || !socket.connected || !message) return
  const session = socket.id
  const submission = {}
  pending = submission
  sendButton.disabled = true
  socket.timeout(2500).emit('send-chat-message', message, (error, accepted) => {
    if (pending !== submission || !socket.connected || socket.id !== session) return
    pending = null
    sendButton.disabled = !ready
    if (error || accepted !== true) {
      if (socket.connected && socket.id === session) appendMessage('Delivery not confirmed. Your input was kept.')
      return
    }
    appendMessage('You: ' + message)
    if (messageInput.value === draft) messageInput.value = ''
  })
})

function appendMessage(message) {
  const element = document.createElement('div')
  element.textContent = message
  messageContainer.append(element)
  while (messageContainer.children.length > 100) messageContainer.firstElementChild.remove()
  messageContainer.scrollTop = messageContainer.scrollHeight
}
