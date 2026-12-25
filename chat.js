function registerChat(io) {
  io.on('connection', socket => {
    let name = ''
    socket.on('new-user', (value, acknowledge) => {
      const reply = typeof acknowledge === 'function' ? acknowledge : () => {}
      if (typeof value !== 'string' || value.length > 32 || !value.trim()) {
        reply(false)
        return
      }
      if (!name) {
        name = value.trim()
        socket.broadcast.emit('user-connected', name)
      }
      reply(true)
    })
    socket.on('send-chat-message', (value, acknowledge) => {
      const reply = typeof acknowledge === 'function' ? acknowledge : () => {}
      if (!name || typeof value !== 'string' || value.length > 500 || !value.trim()) {
        reply(false)
        return
      }
      socket.broadcast.emit('chat-message', { name, message: value.trim() })
      reply(true)
    })
    socket.on('disconnect', () => {
      if (name) socket.broadcast.emit('user-disconnected', name)
    })
  })
}
module.exports = registerChat
