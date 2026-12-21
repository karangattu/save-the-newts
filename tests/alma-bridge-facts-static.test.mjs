import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const gameSource = readFileSync(new URL('../game-phaser.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

function assertSourceMatches(source, pattern, label) {
    assert.ok(pattern.test(source), label);
}

test('Alma Bridge Road facts dataset and interactive modal are properly defined', () => {
    // Verify facts dataset exists and contains key statistics
    assertSourceMatches(gameSource, /const ALMA_BRIDGE_FACTS = \[/, 'ALMA_BRIDGE_FACTS array should be defined');
    assertSourceMatches(gameSource, /36,000\+ Documented Casualties/, 'Should include 36,000+ casualties fact');
    assertSourceMatches(gameSource, /40% Crossing Mortality Rate/, 'Should include 40% mortality rate fact');
    assertSourceMatches(gameSource, /0\.05 MPH: The Slow Crawl/, 'Should include speed & crossing duration fact');
    assertSourceMatches(gameSource, /The Fallen Leaf Illusion/, 'Should include leaf illusion fact');
    assertSourceMatches(gameSource, /The Newt Passage Project/, 'Should include Newt Passage Project fact');
    assertSourceMatches(gameSource, /BioBlitz Club Newt Patrol/, 'Should cite BioBlitz Club Newt Patrol');

    // Verify modal helper and random picker functions exist
    assertSourceMatches(gameSource, /function getRandomNewtFact\(\)/, 'getRandomNewtFact helper should exist');
    assertSourceMatches(gameSource, /function showNewtFactModal\(scene,/, 'showNewtFactModal helper should exist');
    assertSourceMatches(gameSource, /Icons\.drawBulb\(/, 'drawBulb icon method should exist');

    // Verify GameScene game over integration
    assertSourceMatches(gameSource, /showNewtFactModal\(this, ALMA_BRIDGE_FACTS\.indexOf\(factData\)\)/, 'game over should open the fact shown on the card');
    assertSourceMatches(gameSource, /DID YOU KNOW\?/, 'Game over screen should display Did You Know fact card');

    // Verify SplashScene and ModeSelectScene fact button triggers
    assertSourceMatches(gameSource, /SplashScene[\s\S]*showNewtFactModal\(this\)/, 'SplashScene should have fact modal trigger');
    assertSourceMatches(gameSource, /ModeSelectScene[\s\S]*showNewtFactModal\(this\)/, 'ModeSelectScene should have fact modal trigger');

    assertSourceMatches(html, /<dialog id="newt-facts" aria-labelledby="facts-heading">/, 'facts should use a labelled native dialog');
    assertSourceMatches(html, /<form method="dialog">/, 'close buttons should dismiss the dialog');
});

test('facts wrap around, reset reading position and release game input on close or shutdown', () => {
    const fields = [...html.matchAll(/data-field="(\w+)"/g)].map(([, field]) => ({ dataset: { field } }));
    const article = { querySelectorAll: () => fields };
    const next = {};
    const count = {};
    const dialog = Object.assign(new EventTarget(), {
        querySelector: selector => ({ article, '.fact-next': next, '.fact-count': count })[selector],
        showModal() { this.open = true; },
        close() { this.open = false; this.dispatchEvent(new Event('close')); }
    });
    const scene = { events: new EventEmitter(), input: { enabled: true } };
    const source = gameSource.slice(gameSource.indexOf('const ALMA_BRIDGE_FACTS'), gameSource.indexOf('// Character-specific stats'));
    const { showNewtFactModal, facts } = vm.runInNewContext(source + '\n({ showNewtFactModal, facts: ALMA_BRIDGE_FACTS })', {
        document: { getElementById: () => dialog }
    });
    let closed = 0;
    showNewtFactModal(scene, facts.length - 1, () => closed++);
    assert.equal(scene.input.enabled, false);
    assert.equal(fields.find(el => el.dataset.field === 'title').textContent, facts.at(-1).title);
    article.scrollTop = 40;
    next.onclick();
    assert.equal(article.scrollTop, 0);
    assert.equal(count.textContent, `1 of ${facts.length}`);
    assert.deepEqual(Object.fromEntries(fields.map(el => [el.dataset.field, el.textContent])), { ...facts[0] });
    dialog.close();
    assert.equal(scene.input.enabled, true);
    assert.equal(scene.events.listenerCount('shutdown'), 0);

    scene.input.enabled = false;
    showNewtFactModal(scene, 0, () => closed++);
    scene.events.emit('shutdown');
    assert.equal(dialog.open, false);
    assert.equal(scene.input.enabled, false);
    assert.equal(closed, 2);
});
