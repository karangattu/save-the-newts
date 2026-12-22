import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const gameSource = readFileSync(new URL('../game-phaser.js', import.meta.url), 'utf8');
const sqlSource = readFileSync(new URL('../supabase_setup.sql', import.meta.url), 'utf8');
const htmlSource = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

function sourceBetween(startToken, endToken) {
    const start = gameSource.indexOf(startToken);
    const end = gameSource.indexOf(endToken, start + startToken.length);
    assert.notEqual(start, -1, `Missing ${startToken}`);
    assert.notEqual(end, -1, `Missing ${endToken}`);
    return gameSource.slice(start, end);
}

function assertSourceMatches(source, pattern, label) {
    assert.ok(pattern.test(source), label);
}

function assertSourceDoesNotMatch(source, pattern, label) {
    assert.ok(!pattern.test(source), label);
}

test('multiplayer sync uses 60Hz peer player updates and 20Hz world snapshots via Trystero WebRTC', () => {
    assertSourceMatches(gameSource, /PLAYER_UPDATE_MS:\s*1000\s*\/\s*60/, 'peer player updates should run at 60Hz');
    assertSourceMatches(gameSource, /WORLD_UPDATE_MS:\s*1000\s*\/\s*20/, 'peer world snapshots should run at 20Hz');
    assertSourceMatches(gameSource, /IDLE_HEARTBEAT_MS:\s*1500/, 'idle players should use a heartbeat instead of constant packets');
    assertSourceMatches(gameSource, /function quantizeRatio/, 'ratios should be quantized before broadcast');
    assertSourceMatches(gameSource, /shouldBroadcastPlayerState\(payload, force/, 'unchanged player states should be skipped');
    assertSourceMatches(gameSource, /getTrystero\(\)/, 'multiplayer should retrieve Trystero instance');
    assertSourceMatches(gameSource, /sendMultiplayerMessage\(event, payload\)/, 'sync should route through shared action sender');

    const playerBroadcast = sourceBetween('    broadcastPlayerState', '    broadcastGameState');
    assertSourceDoesNotMatch(playerBroadcast, /broadcastGameState\(/, 'player packets should not trigger full world snapshots');

    assertSourceMatches(gameSource, /getWorldUpdateDelay\(\)[\s\S]*WORLD_UPDATE_MS/, 'world timer helper should choose peer world rate');
    assertSourceMatches(gameSource, /gameStateBroadcastTimer[\s\S]*getWorldUpdateDelay\(\)/, 'host world snapshots should use their own timer helper');
});

test('voice chat uses Trystero media streams and activates only on user interaction', () => {
    assertSourceDoesNotMatch(gameSource, /Start voice chat\s*\n\s*this\.setupVoiceChat\(\)/, 'voice chat should not auto-start');
    assertSourceMatches(gameSource, /toggleMute\(\)[\s\S]*this\.setupVoiceChat\(\)/, 'mic button should opt into voice setup');
    assertSourceMatches(gameSource, /session\.room\.addStream\(localStream, \{ target: session\.peer \}\)/, 'local microphone stream should be added to Trystero room');
    assertSourceMatches(gameSource, /\.onPeerStream/, 'remote audio stream should be handled via onPeerStream');
    assertSourceMatches(gameSource, /cleanupVoiceChat\(\)/, 'voice chat cleanup function should exist');
});

test('multiplayer loads the dual transport before the game and pins its WebRTC imports', () => {
    assertSourceMatches(htmlSource, /assets\/multiplayer\.js[\s\S]*game-phaser\.js/, 'session must load before the game');
    assertSourceMatches(htmlSource, /trystero@0\.25\.3\/nostr/, 'index.html should pin the Trystero nostr module');
    assertSourceMatches(gameSource, /trystero@0\.25\.3\/nostr/, 'the dynamic nostr import should use the pinned version');
    assertSourceMatches(gameSource, /trystero@0\.25\.3\/torrent/, 'the fallback torrent import should use the pinned version');
    assertSourceMatches(gameSource, /cleanupMultiplayerState\(\)/, 'cleanupMultiplayerState should teardown room and state');
});

test('lobby create and join screens use the clipboard', () => {
    const waitingScreen = sourceBetween('    showWaitingForPlayer()', '    showJoinRoom()');
    const joinScreen = sourceBetween('    showJoinRoom()', '    async attemptJoin()');

    assertSourceMatches(gameSource, /function normalizeRoomCode\(/, 'room codes should be normalized from typed or pasted text');
    assertSourceMatches(gameSource, /function copyTextToClipboard\(/, 'hosts should be able to copy the room code');
    assertSourceMatches(gameSource, /function readTextFromClipboard\(/, 'guests should be able to paste a room code');
    assertSourceMatches(waitingScreen, /COPY CODE/, 'waiting screen should offer a copy-code control');
    assertSourceMatches(waitingScreen, /copyTextToClipboard\(roomCode\)/, 'copy control should write the live room code');
    assertSourceMatches(joinScreen, /PASTE/, 'join screen should offer a paste control');
    assertSourceMatches(joinScreen, /readTextFromClipboard\(/, 'paste control should read the clipboard');
    assertSourceMatches(joinScreen, /normalizeRoomCode\(/, 'join input should sanitize typed and pasted codes');
});

test('database setup keeps leaderboard reads cheap', () => {
    assertSourceMatches(sqlSource, /idx_leaderboard_score_desc/, 'leaderboard top-score query should be indexed');
});
