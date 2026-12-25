# LetterNote

A small Socket.IO chat demo. Open two tabs on one computer to see messages and join/leave events in real time.

## Try it locally

Use Node.js 24 LTS (`.nvmrc` specifies 24).

```sh
git clone https://github.com/linux-cmd/letternote.git
cd letternote
npm ci
npm start
```

1. Open **http://127.0.0.1:3000/** in two tabs.
2. Use two fictional names, such as Sky and River. Send a sample message from each tab; it should appear in the other.
3. Take one tab offline and bring it back. Wait for its connection status to return, then send a new message. Messages sent during the outage are not replayed.
4. Press **Ctrl+C** in the terminal when done.

Installation needs npm packages. After installation the app uses no CDN or other external request. The server listens on this computer only. There are no accounts, private conversations, or saved messages on the server. Every connected tab shares one room, nicknames aren't verified, and messages disappear on refresh. Use fictional names and sample text, and do not expose the server on a LAN or the internet.

## Tests and portfolio preview

- `npm test` runs the dependency-free client and chat-handler tests with simulated tabs.
- `npm run test:integration` runs a loopback HTTP and Socket.IO smoke test after `npm ci`.
- [Static showcase](docs/index.html) previews a scripted exchange without a backend. The `docs/` folder can be published on GitHub Pages. The live chat needs Node.js and is not hosted by Pages.

MIT licensed.
