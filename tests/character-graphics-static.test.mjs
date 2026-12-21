import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const game = read('game-phaser.js');
const art = read('assets/game-art.js');

test('the picker and both players use the same volunteer artwork and switch expressions', () => {
    assert.match(read('index.html'), /assets\/game-art\.js[\s\S]*game-phaser\.js/);
    assert.match(game, /createVolunteer\(this, selectedCharacter\)/);
    assert.match(game, /createVolunteer\(this, remoteCharacter, true\)/);
    for (const character of ['male', 'female']) {
        assert.ok(game.includes(`createVolunteer(this, '${character}', false, true)`));
        assert.ok(game.includes(`volunteerTexture(this, '${character}', false, selected === '${character}', true)`));
    }
    assert.match(game, /this\.updatePlayerExpression\(this\.player, selectedCharacter/);
    assert.match(game, /this\.updatePlayerExpression\(this\.remotePlayer, remoteCharacter/);
    assert.match(art, /const scale = preview \? 4 : 1/);
    for (const detail of ['skinShadow', 'irisOuterColor', 'lipOutline']) assert.ok(art.includes(detail));
});

test('walking frames move the feet and tail relative to the body, with a separate resting pose', () => {
    // Capture geometry in local coordinates so translation or rotation of a
    // rigid sprite cannot satisfy the gait check.
    function pose(stride, resting = false) {
        const paths = [];
        const context = { stroke() {}, fill() {}, translate() {}, rotate() {}, createLinearGradient: () => ({ addColorStop() {} }) };
        class Path2D {
            constructor(d) { this.points = []; paths.push(this); this.d = d; }
            ellipse() {}
            lineTo(x, y) { this.points.push([x, y]); }
            closePath() {}
        }
        vm.runInNewContext(art + '\ndrawNewt(context, stride, resting)', { context, Path2D, stride, resting });
        const feet = paths.filter(p => p.d?.includes(' l')).map(p => p.d.split(' l')[0]);
        const spine = paths.find(p => p.points.length > 0).points;
        return { feet: [...new Set(feet)], tail: spine[0], hip: spine[24] };
    }
    const start = pose(0);
    const mid = pose(0.5);
    assert.equal(start.feet.length, 4);
    assert.notDeepEqual(start.feet, mid.feet);
    assert.notDeepEqual(start.tail, mid.tail);
    assert.notDeepEqual(start.hip, mid.hip);
    assert.notDeepEqual(start.feet, pose(0, true).feet);
});
