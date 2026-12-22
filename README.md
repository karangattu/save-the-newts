# Save the Newts

An educational game demonstrating the impact of volunteer-assisted newt migration on Alma Bridge Road.

Get involved with [Newt Patrol](https://www.bioblitz.club/newts.com/)

## Multiplayer

Two people can play together. Both need the updated game. One player creates a room and shares its six-character code with the other. Each player sees directions for the newts they carry. The host confirms each rescue and keeps the team score.

- [Trystero](https://github.com/dmotz/trystero) uses public signaling relays and needs no account or API key. The game prefers WebRTC when a connection is available.
- The existing Supabase client uses [Realtime Broadcast](https://supabase.com/docs/guides/realtime/broadcast) for room discovery and gameplay while WebRTC is connecting or unavailable. This counts toward the project's Realtime usage. No room table or schema migration is needed. The game uses public channels, so share codes only with your teammate.
- Voice chat requires WebRTC and microphone access. Supabase carries game messages only.
- After five seconds without updates, gameplay pauses. The host keeps the room for 30 seconds from the last update. A guest who reloads can enter the same code in the same tab during that window. Closing the host's tab ends the run.
- To enable TURN, set `window.NEWT_TURN_ENDPOINT` before loading `game-phaser.js` in `index.html`. The optional HTTPS endpoint should accept POST requests from the game origins and return an `iceServers` array with short-lived `urls`, `username` and `credential` values for TURN. Keep provider secrets on the server.

Run `npm test` for local checks. To check the network paths, join a room on two devices using different networks. Rescue a newt at each edge and check that both devices show 200 points. Try a third device, then briefly interrupt the guest connection and verify that both players resume with the same score and cargo.
