# AUCTION ARENA
Real-time multiplayer IPL cricket + football auction game. Node + Express + Socket.IO. Zero paid services, no database needed (rooms live in server memory).

## Run locally
```
npm install
npm start        # http://localhost:3000
npm test         # automated 2-player auction smoke test
```
Open two browser tabs, create a room in one, join with the code/link in the other, press READY, host presses START.

## How it works
- `server.js` is authoritative: validates every bid (min bid, purse, squad/overseas limits, timer, no self-outbid), resolves each lot exactly once, anti-snipe (+5s if bid in last 5s), reconnect via a private token in localStorage, rate-limit 100ms per socket.
- `data.js` holds SAMPLE players (approximate made-up ratings, no photos). Add players in the same shape; set `img` and `credit` for Wikimedia Commons images.
- Scoring (out of 1000): XI strength 500, role balance 250, squad depth 150, unspent purse 100. Shown on the results screen.

## Free deployment
Needs a host that runs Node + WebSockets (e.g. Render or Railway free tiers; check current limits, they change). Cloudflare Pages alone cannot host the Socket.IO server.

## Roadmap (not built yet)
Football formation pitch + chemistry, CSV/JSON import UI, photos/attribution, sound files, Three.js effects, persistent leaderboard (Supabase/SQLite), React/Tailwind rewrite.
