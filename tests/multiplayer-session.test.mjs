import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../assets/multiplayer.js', import.meta.url), 'utf8');

function network(fetch) {
    const window = { location: { href: 'https://example.com/' } };
    const timers = new Set();
    const schedule = (callback, delay) => {
        const timer = { callback, delay };
        timers.add(timer);
        return timer;
    };
    const clear = timer => timers.delete(timer);
    vm.runInNewContext(source, {
        window, fetch, URL, AbortController, setInterval: schedule, setTimeout: schedule,
        clearInterval: clear, clearTimeout: clear
    });

    const channels = new Set();
    const client = {
        channel(topic) {
            const channel = {
                topic,
                on(type, filter, receive) {
                    this.receive = receive;
                    return this;
                },
                subscribe(callback) {
                    channels.add(this);
                    callback('SUBSCRIBED');
                },
                async send({ payload }) {
                    for (const other of [...channels]) {
                        if (other !== this && other.topic === topic) other.receive({ payload });
                    }
                }
            };
            return channel;
        },
        async removeChannel(channel) { channels.delete(channel); }
    };

    const rooms = new Map();
    const player = (id, relay = true) => {
        const joins = [], errors = [], events = [];
        const session = new window.NewtSession({
            id, host: id === 'host', code: 'ABC234', name: id, character: 'female',
            client: relay ? client : null,
            onJoin: partner => joins.push(partner),
            onError: message => errors.push(message)
        });
        session.onGame = (event, data) => events.push([event, data]);
        const room = {
            makeAction() {
                return {
                    async send(packet, { target }) {
                        rooms.get(target).action.onMessage(packet, { peerId: id + '-peer' });
                    }
                };
            },
            getPeers: () => ({}),
            async leave() { rooms.delete(id + '-peer'); }
        };
        const lib = {
            joinRoom(config) {
                room.config = config;
                rooms.set(id + '-peer', session);
                return room;
            }
        };
        return { session, room, joins, errors, events, lib };
    };
    return { player, channels, timers };
}

test('Supabase handles blocked WebRTC, rejects a third player and restores the same guest', async () => {
    const { player, channels, timers } = network();
    const h = player('host'), j = player('guest'), extra = player('extra');
    const blocked = async () => null;
    for (const p of [h, j, extra]) await p.session.start(blocked);
    assert.deepEqual(h.joins, ['guest']);
    assert.deepEqual(j.joins, ['host']);
    assert.match(extra.errors[0], /full/);
    assert.equal(extra.session.send('player_update', {}), false);
    extra.session.close();

    j.session.send('player_update', { xRatio: 0.25, yRatio: 0.7 });
    j.session.close();
    const rejoin = player('guest');
    await rejoin.session.start(blocked);
    assert.deepEqual(rejoin.session.resume, { xRatio: 0.25, yRatio: 0.7 });
    assert.deepEqual(h.joins, ['guest']);
    h.session.send('game_state', { teamScore: 200 });
    assert.deepEqual(rejoin.events, [['game_state', { teamScore: 200 }]]);
    h.session.close();
    rejoin.session.close();
    assert.equal(channels.size, 0);
    assert.equal(timers.size, 0);
});

test('direct upgrade, unrelated peer departure and relay failover keep a single partner', async () => {
    const { player } = network();
    const h = player('host'), j = player('guest'), extra = player('extra', false);
    for (const p of [h, j, extra]) await p.session.start(async () => p.lib);
    h.room.onPeerJoin('guest-peer');
    j.room.onPeerJoin('host-peer');
    extra.room.onPeerJoin('host-peer');
    assert.match(extra.errors[0], /full/);
    h.room.onPeerLeave('extra-peer');
    assert.equal(h.session.peer, 'guest-peer');
    assert.equal(j.session.peer, 'host-peer');
    assert.deepEqual(h.joins, ['guest']);
    assert.deepEqual(j.joins, ['host']);
    h.session.receive({ from: 'extra', to: 'host', event: 'player_disconnect', payload: {} }, 'extra-peer');
    j.session.send('newt_pickup', { newtId: 'n' });
    h.room.onPeerLeave('guest-peer');
    assert.equal(j.session.peer, null);
    j.session.send('newt_save', { newtId: 'n' });
    assert.deepEqual(h.events.map(([event]) => event), ['newt_pickup', 'newt_save']);
    for (const p of [h, j, extra]) p.session.close();
});

test('Trystero can start and carry gameplay with no Supabase or TURN account', async () => {
    const { player } = network();
    const h = player('host', false), j = player('guest', false);
    for (const p of [h, j]) await p.session.start(async () => p.lib);
    j.room.onPeerJoin('host-peer');
    h.session.send('game_state', { lives: 2 });
    assert.deepEqual(j.events, [['game_state', { lives: 2 }]]);
    assert.equal(h.room.config.turnConfig.length, 0);
});

test('missing rooms time out, and cancelled attempts cannot attach a late connection', async () => {
    const { player, timers } = network();
    const guest = player('guest');
    let finish;
    const loading = guest.session.start(() => new Promise(resolve => { finish = resolve; }));
    [...timers].find(t => t.delay === 25000).callback();
    assert.match(guest.errors[0], /Room not found/);
    guest.session.close();
    finish(guest.lib);
    await loading;
    assert.equal(guest.session.room, undefined);
    assert.equal(timers.size, 0);
});

test('a configured HTTPS issuer can provide temporary TURN servers to Trystero', async () => {
    const server = { urls: ['turns:example.com:443'], username: 'temporary', credential: 'test' };
    const { player } = network(async (url, options) => {
        assert.equal(url.protocol, 'https:');
        assert.equal(options.cache, 'no-store');
        return { ok: true, json: async () => ({ iceServers: [server, { urls: 'stun:example.com' }] }) };
    });
    const h = player('host', false);
    await h.session.start(async () => h.lib, 'https://example.com/ice');
    assert.deepEqual(h.room.config.turnConfig, [server]);
});
