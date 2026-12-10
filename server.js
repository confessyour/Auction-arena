const express = require('express'), http = require('http'), path = require('path');
const { Server } = require('socket.io');
const DATA = require('./data');

const app = express();
app.use(express.static(path.join(__dirname, 'public')));
const server = http.createServer(app);
const io = new Server(server);
const rooms = new Map();

const MODES = {
  ipl:      { purse: 120, step: 0.25, maxSquad: 25, minSquad: 11, maxOverseas: 8,  unit: 'Cr' },
  football: { purse: 500, step: 1,    maxSquad: 18, minSquad: 14, maxOverseas: 99, unit: 'M'  },
};
const clamp = (v, lo, hi, d) => { v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
const rid = () => Math.random().toString(36).slice(2, 10);
const round2 = n => Math.round(n * 100) / 100;

function newCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c; do { c = Array.from({ length: 5 }, () => A[Math.floor(Math.random() * A.length)]).join(''); } while (rooms.has(c));
  return c;
}

function view(room) {
  const c = room.current;
  return {
    code: room.code, mode: room.mode, settings: room.settings, state: room.state, host: room.host, phase: room.phase,
    serverNow: Date.now(), lot: room.idx + 1, totalLots: room.queue.length,
    players: [...room.players.values()].map(p => ({
      id: p.id, name: p.name, avatar: p.avatar, ready: p.ready, connected: p.connected,
      budget: round2(p.budget), squad: p.squad, score: room.results ? room.results[p.id] : undefined,
    })),
    current: c && { player: c.player, bid: c.bid, bidder: c.bidder, endsAt: c.endsAt },
    last: room.last, history: room.history.slice(-30), results: room.results,
  };
}
const push = room => io.to(room.code).emit('state', view(room));

// ---- scoring (out of 1000, shown to players) ----
function score(room, p) {
  const ipl = room.mode === 'ipl', sq = p.squad, S = room.settings;
  const FG = { GK: 'GK', CB: 'DEF', LB: 'DEF', RB: 'DEF', CDM: 'MID', CM: 'MID', CAM: 'MID', LW: 'FWD', RW: 'FWD', ST: 'FWD' };
  const grp = x => ipl ? x.role : FG[x.pos];
  const req = ipl ? { BAT: 4, BOWL: 4, AR: 2, WK: 1 } : { GK: 1, DEF: 4, MID: 3, FWD: 3 };
  const by = {}; sq.forEach(x => (by[grp(x)] = by[grp(x)] || []).push(x));
  let xi = [];
  if (ipl) xi = [...sq].sort((a, b) => b.rating - a.rating).slice(0, 11);
  else for (const g in req) xi.push(...(by[g] || []).sort((a, b) => b.rating - a.rating).slice(0, req[g]));
  const strength = Math.round(xi.reduce((s, x) => s + x.rating, 0) / 11 / 100 * 500);       // 500: XI avg rating (empty slots count as 0)
  const groups = Object.keys(req);
  const balance = Math.round(groups.reduce((s, g) => s + Math.min((by[g] || []).length / req[g], 1), 0) / groups.length * 250); // 250: role/position coverage
  const depth = Math.round(Math.min(sq.length / S.minSquad, 1) * 150);                        // 150: squad completeness
  const efficiency = Math.round(Math.max(0, p.budget) / S.purse * 100);                       // 100: unspent purse
  const weaknesses = groups.filter(g => (by[g] || []).length < req[g]).map(g => `Short on ${g} (${(by[g] || []).length}/${req[g]})`);
  const best = [...sq].sort((a, b) => b.rating - a.rating)[0], exp = [...sq].sort((a, b) => b.price - a.price)[0];
  return { total: strength + balance + depth + efficiency, strength, balance, depth, efficiency,
    best: best && best.name, mostExpensive: exp && `${exp.name} (${exp.price})`, weaknesses };
}

// ---- auction engine ----
function schedule(room) {
  clearTimeout(room.timer);
  room.timer = setTimeout(() => resolve(room), Math.max(0, room.current.endsAt - Date.now()) + 20);
}
function canTake(room, p, player) {
  return p.squad.length < room.settings.maxSquad &&
    (!player.overseas || p.squad.filter(x => x.overseas).length < room.settings.maxOverseas);
}
function nextLot(room) {
  room.idx++;
  const active = [...room.players.values()].some(p => p.squad.length < room.settings.maxSquad);
  if (room.idx >= room.queue.length || !active) return finish(room);
  room.phase = 'bidding'; room.last = null;
  room.current = { player: room.queue[room.idx], bid: 0, bidder: null, endsAt: Date.now() + room.settings.timer * 1000 };
  schedule(room); push(room);
}
function resolve(room) {
  const c = room.current;
  if (!c || room.phase !== 'bidding') return;          // guarantees a lot resolves exactly once
  room.phase = 'result'; clearTimeout(room.timer);
  const w = c.bidder && room.players.get(c.bidder);
  if (w) {
    w.budget = round2(w.budget - c.bid); w.squad.push({ ...c.player, price: c.bid });
    room.last = { type: 'sold', player: c.player, price: c.bid, to: w.name };
  } else room.last = { type: 'unsold', player: c.player };
  room.history.push(room.last); push(room);
  room.timer = setTimeout(() => nextLot(room), 3500);
}
function finish(room) {
  room.state = 'done'; room.phase = 'done'; room.current = null; room.results = {};
  for (const p of room.players.values()) room.results[p.id] = score(room, p);
  push(room);
}

// ---- sockets ----
io.on('connection', socket => {
  const get = () => { const r = rooms.get(socket.data.code); return r && { r, p: r.players.get(socket.data.pid) }; };
  const guard = fn => (arg = {}, ack = () => {}) => {
    const now = Date.now(); if (now - (socket.data.t || 0) < 100) return ack({ error: 'Slow down' });
    socket.data.t = now; try { fn(arg || {}, ack); } catch (e) { console.error(e); ack({ error: 'Server error' }); }
  };
  const clean = (s, n) => String(s || '').replace(/[<>]/g, '').trim().slice(0, n);
  const attach = (room, p) => { p.sid = socket.id; p.connected = true; socket.data = { ...socket.data, code: room.code, pid: p.id }; socket.join(room.code); };

  socket.on('create', guard((a, ack) => {
    const mode = a.mode === 'football' ? 'football' : 'ipl', M = MODES[mode], s = a.settings || {};
    const settings = { purse: clamp(s.purse, 10, 5000, M.purse), maxSquad: clamp(s.maxSquad, 1, 40, M.maxSquad), minSquad: M.minSquad,
      maxOverseas: clamp(s.maxOverseas, 0, 40, M.maxOverseas), timer: clamp(s.timer, 3, 60, 15), step: M.step, unit: M.unit };
    const room = { code: newCode(), mode, settings, state: 'lobby', phase: 'lobby', players: new Map(), queue: [], idx: -1, current: null, history: [], last: null, results: null };
    rooms.set(room.code, room);
    const p = { id: rid(), token: a.token || rid(), name: clean(a.name, 16) || 'Player', avatar: clean(a.avatar, 4) || '🏏', ready: false, budget: settings.purse, squad: [] };
    room.players.set(p.id, p); room.host = p.id; attach(room, p); ack({ ok: true, code: room.code, pid: p.id }); push(room);
  }));
  socket.on('join', guard((a, ack) => {
    const room = rooms.get(clean(a.code, 5).toUpperCase()); if (!room) return ack({ error: 'Room not found' });
    let p = [...room.players.values()].find(x => a.token && x.token === a.token);          // reconnect
    if (!p) {
      if (room.state !== 'lobby') return ack({ error: 'Auction already started' });
      if (room.players.size >= 10) return ack({ error: 'Room full (10 max)' });
      p = { id: rid(), token: a.token || rid(), name: clean(a.name, 16) || 'Player', avatar: clean(a.avatar, 4) || '🏏', ready: false, budget: room.settings.purse, squad: [] };
      room.players.set(p.id, p);
    }
    attach(room, p); ack({ ok: true, code: room.code, pid: p.id }); push(room);
  }));
  socket.on('ready', guard((a, ack) => { const g = get(); if (!g || g.r.state !== 'lobby') return; g.p.ready = !g.p.ready; push(g.r); ack({ ok: true }); }));
  socket.on('start', guard((a, ack) => {
    const g = get(); if (!g || g.r.state !== 'lobby') return ack({ error: 'Not in lobby' });
    if (g.r.host !== g.p.id) return ack({ error: 'Only the host can start' });
    if ([...g.r.players.values()].some(p => !p.ready)) return ack({ error: 'Everyone must be ready' });
    const pool = [...DATA[g.r.mode]]; for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    g.r.queue = pool; g.r.state = 'auction'; nextLot(g.r); ack({ ok: true });
  }));
  socket.on('bid', guard((a, ack) => {
    const g = get(); if (!g) return ack({ error: 'No room' });
    const { r, p } = g, c = r.current;
    if (r.state !== 'auction' || r.phase !== 'bidding' || !c) return ack({ error: 'No active lot' });
    if (Date.now() > c.endsAt) return ack({ error: 'Time is up' });
    if (c.bidder === p.id) return ack({ error: 'You already lead' });
    const amt = round2(Number(a.amount)); if (!Number.isFinite(amt)) return ack({ error: 'Invalid amount' });
    const min = c.bidder ? round2(c.bid + r.settings.step) : c.player.base;
    if (amt < min) return ack({ error: `Minimum bid is ${min}` });
    if (amt > p.budget) return ack({ error: 'Not enough purse' });
    if (!canTake(r, p, c.player)) return ack({ error: 'Squad limit reached for this player' });
    c.bid = amt; c.bidder = p.id;
    if (c.endsAt - Date.now() < 5000) c.endsAt = Date.now() + 5000;                         // anti-snipe
    schedule(r); push(r); ack({ ok: true });
  }));
  socket.on('disconnect', () => {
    const g = get(); if (!g) return; g.p.connected = false;
    const alive = [...g.r.players.values()].find(x => x.connected);
    if (alive && g.r.host === g.p.id) g.r.host = alive.id;
    if (!alive) setTimeout(() => { if (![...g.r.players.values()].some(x => x.connected)) { clearTimeout(g.r.timer); rooms.delete(g.r.code); } }, 10 * 60 * 1000);
    push(g.r);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`AUCTION ARENA running on http://localhost:${PORT}`));
