// Keep the original entry point local-only as well.
const { start } = require('./server')
if (require.main === module) {
  const { http } = start()
  http.on('listening', () => console.log('LetterNote: http://127.0.0.1:' + http.address().port))
}
module.exports = { start }
