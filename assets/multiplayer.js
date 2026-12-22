// Two seats per room. The host admits exactly one guest, whichever transport
// delivers their confirmation first. Both transports use the same player IDs.
window.NewtSession = class NewtSession {
    constructor({ code, host, id, name, character, client, onJoin, onError }) {
        this.code = code;
        this.host = host;
        this.id = id;
        this.identity = { name, character };
        this.client = client;
        this.onJoin = onJoin;
        this.onError = onError;
        this.partner = null;
        this.peer = null;
        this.closed = false;
    }

    async start(loadTrystero, turnEndpoint) {
        // Do not wait for the CDN, ICE or the TURN issuer to open the lobby.
        if (this.client) this.subscribe('lobby', this.code);
        if (this.host) {
            this.timeout = setTimeout(() => {
                if (!this.closed && !this.partner && !this.lobbyReady && !this.room) {
                    this.onError('Unable to open room. Check your network.');
                }
            }, 15000);
        } else {
            this.retry = setInterval(() => this.hello(), 1500);
            this.timeout = setTimeout(() => {
                if (!this.closed && !this.partner) {
                    this.onError(this.lobbyReady ? 'Room not found. Check the code and retry.' :
                        'Connection timed out. Check your network and retry.');
                }
            }, this.client ? 25000 : 60000);
        }

        try {
            const [lib, turnConfig] = await Promise.all([loadTrystero(), this.loadTurn(turnEndpoint)]);
            if (this.closed) return;
            if (!lib) {
                if (!this.client) this.onError('Unable to connect. Please retry.');
                return;
            }
            this.room = lib.joinRoom({ appId: 'save-the-newts', turnConfig }, 'stn-v2-' + this.code);
            this.action = this.room.makeAction('stn');
            this.action.onMessage = (packet, { peerId }) => this.receive(packet, peerId);
            this.room.onPeerJoin = peer => {
                if (this.host) this.sendControl('here', null, peer);
                else this.sendControl('hello', this.partner, peer);
            };
            this.room.onPeerLeave = peer => {
                if (peer === this.peer) this.useRelay();
            };
        } catch {
            // Realtime can still carry the game when WebRTC is unavailable.
            if (!this.closed && !this.client) this.onError('Unable to connect. Please retry.');
        }
    }

    async loadTurn(endpoint) {
        if (!endpoint) return [];
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 4000);
        try {
            const url = new URL(endpoint, window.location.href);
            if (url.protocol !== 'https:') return [];
            const response = await fetch(url, { method: 'POST', cache: 'no-store', signal: controller.signal });
            if (!response.ok) return [];
            const { iceServers } = await response.json();
            return iceServers.filter(server => server.username && server.credential &&
                [server.urls].flat().every(url => /^turns?:/i.test(url)));
        } catch {
            return [];
        } finally {
            clearTimeout(timeout);
        }
    }

    subscribe(key, topic) {
        const channel = this.client.channel('stn:v2:' + key + ':' + topic);
        this[key] = channel;
        channel.on('broadcast', { event: 'packet' }, ({ payload }) => {
            if (Boolean(payload?.control) === (key === 'lobby')) this.receive(payload, null);
        }).subscribe(status => {
            if (this.closed) return;
            this[key + 'Ready'] = status === 'SUBSCRIBED';
            if (status !== 'SUBSCRIBED') return;
            if (key === 'lobby') this.hello();
            if (key === 'relay' && !this.peer) this.onRouteChange?.();
        });
    }

    hello() {
        if (this.closed || this.host || this.partner) return;
        if (this.lobbyReady) this.sendControl('hello', null, null);
        for (const peer of Object.keys(this.room?.getPeers() || {})) {
            this.sendControl('hello', null, peer);
        }
    }

    sendControl(control, to, peer) {
        const identity = control === 'ready' || control === 'welcome' ? this.identity : undefined;
        const resume = control === 'welcome' ? this.lastPosition : undefined;
        this.transmit({ control, to, identity, resume }, peer);
    }

    transmit(packet, peer) {
        if (this.closed) return false;
        packet.from = this.id;
        if (peer) {
            this.action.send(packet, { target: peer }).catch(() => {
                if (!this.closed && this.peer === peer) this.useRelay();
            });
            return true;
        }
        const key = packet.control ? 'lobby' : 'relay';
        if (!this[key + 'Ready']) return false;
        this[key].send({ type: 'broadcast', event: 'packet', payload: packet }).catch(() => {});
        return true;
    }

    receive(packet, peer) {
        if (this.closed || !packet || !packet.from || packet.from === this.id) return;
        const { from, to, control, identity } = packet;
        if (to && to !== this.id) return;
        if (!control) {
            if (to !== this.id || from !== this.partner || (peer && peer !== this.peer)) return;
            if (this.host && packet.event === 'player_update') this.lastPosition = packet.payload;
            this.onGame?.(packet.event, packet.payload);
            return;
        }
        if (this.host && (control === 'hello' || control === 'ready')) {
            if (this.partner && from !== this.partner) {
                this.sendControl('full', from, peer);
            } else if (control === 'hello') {
                this.sendControl('offer', from, peer);
            } else if (to === this.id && identity) {
                this.admit(from, peer, identity);
                this.sendControl('welcome', from, peer);
            }
        } else if (!this.host && (!this.partner || from === this.partner)) {
            if (control === 'here') this.sendControl('hello', from, peer);
            if (to !== this.id) return;
            if (control === 'full' && !this.partner) this.onError('Room full. Ask for a new code.');
            if (control === 'offer') this.sendControl('ready', from, peer);
            if (control === 'welcome' && identity) {
                if (!this.partner) this.resume = packet.resume;
                this.admit(from, peer, identity);
            }
        }
        if (control === 'relay' && from === this.partner && this.relayReady) this.useRelay(false);
    }

    admit(id, peer, identity) {
        const first = !this.partner;
        this.partner = id;
        if (peer && peer !== this.peer) {
            this.peer = peer;
            this.onRouteChange?.();
        }
        if (!first) return;
        clearInterval(this.retry);
        clearTimeout(this.timeout);
        if (this.client) {
            const pair = this.host ? [this.id, id] : [id, this.id];
            this.subscribe('relay', pair.join(':'));
        }
        this.onJoin(id, identity);
    }

    useRelay(notify = true) {
        if (!this.peer) return;
        this.peer = null;
        if (notify && this.lobbyReady) this.sendControl('relay', this.partner, null);
        this.onRouteChange?.();
    }

    send(event, payload) {
        if (!this.partner) return false;
        return this.transmit({ event, payload, to: this.partner }, this.peer);
    }

    close() {
        if (this.closed) return;
        this.closed = true;
        clearInterval(this.retry);
        clearTimeout(this.timeout);
        this.room?.leave().catch(() => {});
        for (const channel of [this.lobby, this.relay]) {
            if (channel) this.client.removeChannel(channel).catch(() => {});
        }
    }
};
