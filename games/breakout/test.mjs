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
