import assert from 'node:assert/strict';
import { createState, movePaddle, step, WIDTH, HEIGHT } from './index.js';
const s = createState();
assert.equal(s.bricks.length, 32);
assert.equal(s.status, 'idle');
movePaddle(s, -100); assert.equal(s.paddle, 0);
movePaddle(s, WIDTH + 100); assert.equal(s.paddle, WIDTH - 90);
assert.equal(s.ball.x, WIDTH - 45);
// Physics does not run before start or while paused.
const initial = s.ball.y; step(s, 1 / 120); assert.equal(s.ball.y, initial);
s.status = 'running'; s.ball = {x: 7.1, y: 300, vx: -100, vy: 0}; step(s, 1 / 120); assert.ok(s.ball.vx > 0);
s.ball = {x: 240, y: 513 - 1, vx: 0, vy: 200}; movePaddle(s, 240); step(s, 1 / 120); assert.ok(s.ball.vy < 0, 'paddle reflects downward ball');
// Ball hits first brick once, then all but one cleared tests victory.
s.ball = {x: 40, y: 80, vx: 0, vy: -240}; step(s, 1 / 120);
assert.equal(s.score, 10); assert.equal(s.bricks[0].alive, false); assert.ok(s.ball.vy > 0);
s.bricks.forEach((b, i) => { b.alive = i === 1; });
s.ball = {x: 95, y: 80, vx: 0, vy: -240}; step(s, 1 / 120);
assert.equal(s.status, 'won'); assert.equal(s.score, 20);
const lost = createState(); lost.status = 'running'; lost.ball = {x: 30, y: HEIGHT + 7, vx: 0, vy: 200}; step(lost, 1 / 120);
assert.equal(lost.status, 'lost');
console.log('PASS: Breakout boundaries, paddle, brick scoring, victory and loss');

const effects = [];
const signals = [];
const collision = createState(); collision.status = 'running';
collision.ball = {x: 7.1, y: 300, vx: -100, vy: 0}; step(collision, 1 / 120, kind => signals.push(kind));
collision.ball = {x: 240, y: 512, vx: 0, vy: 200}; movePaddle(collision, 240); step(collision, 1 / 120, kind => signals.push(kind));
collision.ball = {x: 40, y: 80, vx: 0, vy: -240}; step(collision, 1 / 120, kind => signals.push(kind));
assert.deepEqual(signals, ['wall', 'paddle', 'brick']);
const {createSound} = await import('./sound.js');
let created = 0, closed = 0;
class FakeContext {
  constructor() { created++; this.state = 'running'; this.currentTime = 1; this.destination = {}; }
  createGain() { return {gain: {value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {}}, connect() {}, disconnect() {}}; }
  createOscillator() { const node = {frequency: {value: 0}, connect() {}, disconnect() {}, start() {effects.push(node.frequency.value)}, stop() {}}; return node; }
  close() { this.state = 'closed'; closed++; return Promise.resolve(); }
}
const saved = new Map();
const storage = { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key,value) };
const audio = createSound({AudioContextClass:FakeContext,storage});
assert.equal(created, 0, 'AudioContext not created before user interaction');
audio.play('brick'); assert.deepEqual(effects, []);
audio.unlock(); assert.equal(created, 1); audio.unlock(); assert.equal(created, 1);
audio.play('wall'); audio.play('paddle'); audio.play('brick'); assert.deepEqual(effects, [280, 440, 660]);
audio.setEnabled(false); audio.play('brick'); assert.equal(effects.length, 3);
assert.equal(saved.get('multigame.breakout.sound'),'off'); audio.dispose(); assert.equal(closed, 1);
audio.unlock(); audio.play('paddle'); assert.equal(created, 1); assert.equal(effects.length, 3);
const unsupported = createSound({storage}); assert.equal(unsupported.supported, false); unsupported.unlock(); unsupported.play('wall'); unsupported.dispose();
console.log('PASS: collision cues, gesture unlock, sound toggle, unsupported audio and cleanup');
