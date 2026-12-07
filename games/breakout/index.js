import { createSound } from './sound.js';
const ID = 'breakout';
export const WIDTH = 480;
export const HEIGHT = 560;
const BALL = 7, PADDLE_WIDTH = 90, PADDLE_HEIGHT = 12, PADDLE_Y = 520;
const ROWS = 4, COLS = 8, BRICK_W = 50, BRICK_H = 18, GAP = 7, LEFT = 15, TOP = 60;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

export function createState() {
  return {
    status: 'idle', score: 0, paddle: (WIDTH - PADDLE_WIDTH) / 2,
    ball: { x: WIDTH / 2, y: PADDLE_Y - BALL - 1, vx: 165, vy: -245 },
    bricks: Array.from({length: ROWS * COLS}, (_, i) => ({
      x: LEFT + (i % COLS) * (BRICK_W + GAP), y: TOP + Math.floor(i / COLS) * (BRICK_H + GAP), alive: true
    }))
  };
}
export function movePaddle(state, center) {
  state.paddle = clamp(center - PADDLE_WIDTH / 2, 0, WIDTH - PADDLE_WIDTH);
  if (state.status === 'idle') state.ball.x = state.paddle + PADDLE_WIDTH / 2;
}
// Call with a small timestep. The UI uses fixed steps to prevent missed collisions.
export function step(state, dt, onCollision = () => {}) {
  if (state.status !== 'running' || !Number.isFinite(dt) || dt <= 0) return state;
  const b = state.ball, previousX = b.x, previousY = b.y;
  b.x += b.vx * dt; b.y += b.vy * dt;
  if (b.x < BALL) { b.x = BALL; b.vx = Math.abs(b.vx); onCollision('wall'); }
  if (b.x > WIDTH - BALL) { b.x = WIDTH - BALL; b.vx = -Math.abs(b.vx); onCollision('wall'); }
  if (b.y < BALL) { b.y = BALL; b.vy = Math.abs(b.vy); onCollision('wall'); }
  if (b.vy > 0 && previousY + BALL <= PADDLE_Y && b.y + BALL >= PADDLE_Y &&
      b.x + BALL >= state.paddle && b.x - BALL <= state.paddle + PADDLE_WIDTH) {
    b.y = PADDLE_Y - BALL;
    onCollision('paddle');
    const offset = clamp((b.x - (state.paddle + PADDLE_WIDTH / 2)) / (PADDLE_WIDTH / 2), -1, 1);
    b.vx = offset * 210; b.vy = -Math.sqrt(300 * 300 - b.vx * b.vx);
  }
  for (const brick of state.bricks) {
    if (!brick.alive || b.x + BALL < brick.x || b.x - BALL > brick.x + BRICK_W ||
        b.y + BALL < brick.y || b.y - BALL > brick.y + BRICK_H) continue;
    brick.alive = false; state.score += 10;
    onCollision('brick');
    if (previousY + BALL <= brick.y || previousY - BALL >= brick.y + BRICK_H) b.vy *= -1;
    else if (previousX + BALL <= brick.x || previousX - BALL >= brick.x + BRICK_W) b.vx *= -1;
    else b.vy *= -1;
    if (state.bricks.every(item => !item.alive)) state.status = 'won';
    break;
  }
  if (b.y - BALL > HEIGHT) state.status = 'lost';
  return state;
}

export function mount(root, ctx) {
  const {t} = ctx;
  const events = new AbortController();
  let storage; try { storage = window.localStorage; } catch {}
  const sound = createSound({AudioContextClass: window.AudioContext || window.webkitAudioContext, storage});
  let state = createState(), frame = null, lastTime = null, accumulator = 0;
  let left = false, right = false, pointerId = null, disposed = false;
  root.innerHTML = `<section class="breakout-game" aria-label="${t('벽돌 깨기','Breakout')}">
    <div class="breakout-stats"><div><span>${t('점수','Score')}</span><strong data-score>0</strong></div><div><span>${t('최고 기록','Best')}</span><strong data-best>—</strong></div><div><span>${t('남은 벽돌','Bricks left')}</span><strong data-left>32</strong></div></div>
    <p class="breakout-status" role="status" aria-live="polite"></p>
    <canvas class="breakout-board" width="480" height="560" tabindex="0" role="img" aria-label="${t('벽돌 깨기 게임판. 좌우 방향키 또는 터치로 패들을 움직이세요.','Breakout board. Move the paddle with arrow keys or touch.')}"></canvas>
    <div class="breakout-direction"><button type="button" data-move="left" aria-label="${t('왼쪽으로 이동','Move left')}">←</button><button type="button" data-move="right" aria-label="${t('오른쪽으로 이동','Move right')}">→</button></div>
    <div class="breakout-actions"><button type="button" data-action="start">${t('게임 시작','Start game')}</button><button type="button" data-action="restart">↻ ${t('다시 시작','Restart')}</button><button type="button" data-action="sound"></button></div>
    <p class="breakout-help">${t('좌우 방향키, 방향 버튼 또는 게임판을 터치해 패들을 움직이세요. 공을 튕겨 모든 벽돌을 깨면 승리합니다. 공을 놓치면 게임이 끝납니다.','Use the left and right arrow keys, direction buttons, or touch the board to move. Bounce the ball to clear all bricks. Missing the ball ends the game.')}</p>
  </section>`;
  const canvas = root.querySelector('.breakout-board'), pen = canvas.getContext('2d');
  const score = root.querySelector('[data-score]'), best = root.querySelector('[data-best]'), leftCount = root.querySelector('[data-left]');
  const status = root.querySelector('.breakout-status'), start = root.querySelector('[data-action="start"]'), soundButton = root.querySelector('[data-action="sound"]');
  const colors = ['#fb8ea5', '#ffc77d', '#b6ed84', '#86d7f6'];
  function render() {
    pen.clearRect(0, 0, WIDTH, HEIGHT); pen.fillStyle = '#0b1526'; pen.fillRect(0, 0, WIDTH, HEIGHT);
    state.bricks.forEach((brick, i) => { if (brick.alive) { pen.fillStyle = colors[Math.floor(i / COLS)]; pen.fillRect(brick.x, brick.y, BRICK_W, BRICK_H); } });
    pen.fillStyle = '#c7f287'; pen.fillRect(state.paddle, PADDLE_Y, PADDLE_WIDTH, PADDLE_HEIGHT);
    pen.beginPath(); pen.arc(state.ball.x, state.ball.y, BALL, 0, Math.PI * 2); pen.fillStyle = '#ffffff'; pen.fill();
    score.textContent = String(state.score); const record = ctx.getBest(ID); best.textContent = record == null ? '—' : String(record);
    leftCount.textContent = String(state.bricks.filter(item => item.alive).length);
    start.textContent = state.status === 'running' ? t('일시정지','Pause') : state.status === 'paused' ? t('계속하기','Resume') : state.status === 'idle' ? t('게임 시작','Start game') : t('다시 시작','Play again');
    soundButton.disabled = !sound.supported;
    soundButton.setAttribute('aria-pressed', String(sound.supported && sound.enabled));
    soundButton.textContent = !sound.supported ? t('효과음 지원 안 됨','Sound unavailable') : sound.enabled ? t('효과음 켜짐','Sound on') : t('효과음 꺼짐','Sound off');
  }
  function stopFrame() { if (frame !== null) cancelAnimationFrame(frame); frame = null; lastTime = null; accumulator = 0; }
  function reset() { stopFrame(); left = right = false; state = createState(); status.textContent = t('시작 버튼을 눌러 게임을 시작하세요.','Press start to play.'); render(); }
  function finish() {
    stopFrame(); left = right = false;
    status.textContent = state.status === 'won' ? t('모든 벽돌을 깼어요!','All bricks cleared! You win!') : t('공을 놓쳤어요. 다시 도전하세요!','You missed the ball. Try again!');
    render();
  }
  function loop(time) {
    if (disposed || state.status !== 'running') return;
    if (lastTime !== null) {
      accumulator += Math.min((time - lastTime) / 1000, 0.05);
      while (accumulator >= 1 / 120 && state.status === 'running') {
        if (left !== right) movePaddle(state, state.paddle + PADDLE_WIDTH / 2 + (right ? 1 : -1) * 320 / 120);
        const before = state.score; step(state, 1 / 120, sound.play);
        if (state.score > before) ctx.setBest(ID, state.score, 'high');
        accumulator -= 1 / 120;
      }
    }
    lastTime = time; render();
    if (state.status === 'running') frame = requestAnimationFrame(loop); else finish();
  }
  function toggle() {
    if (state.status === 'running') { state.status = 'paused'; stopFrame(); left = right = false; status.textContent = t('일시정지 중','Paused'); render(); return; }
    if (state.status === 'won' || state.status === 'lost') reset();
    sound.unlock();
    state.status = 'running'; status.textContent = t('공을 놓치지 마세요!','Keep the ball in play!'); render();
    frame = requestAnimationFrame(loop);
  }
  function key(event, pressed) {
    if (!['ArrowLeft','ArrowRight'].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    event.preventDefault(); if (event.key === 'ArrowLeft') left = pressed; else right = pressed;
  }
  document.addEventListener('keydown', event => key(event, true), {signal:events.signal});
  document.addEventListener('keyup', event => key(event, false), {signal:events.signal});
  window.addEventListener('blur', () => { left = right = false; if (state.status === 'running') toggle(); }, {signal:events.signal});
  root.addEventListener('click', event => {
    const button = event.target.closest('button'); if (!button || !root.contains(button)) return;
    if (button.dataset.action === 'start') toggle();
    if (button.dataset.action === 'restart') reset();
    if (button.dataset.action === 'sound') { sound.setEnabled(!sound.enabled); if (sound.enabled && state.status === 'running') sound.unlock(); render(); }
    if (button.dataset.move) { movePaddle(state, state.paddle + PADDLE_WIDTH / 2 + (button.dataset.move === 'left' ? -45 : 45)); render(); }
  }, {signal:events.signal});
  function pointer(event) {
    const rect = canvas.getBoundingClientRect(); if (!rect.width) return;
    movePaddle(state, (event.clientX - rect.left) / rect.width * WIDTH); render();
  }
  canvas.addEventListener('pointerdown', event => { pointerId = event.pointerId; canvas.setPointerCapture(event.pointerId); pointer(event); }, {signal:events.signal});
  canvas.addEventListener('pointermove', event => { if (pointerId === event.pointerId) pointer(event); }, {signal:events.signal});
  canvas.addEventListener('pointerup', event => { if (pointerId === event.pointerId) pointerId = null; }, {signal:events.signal});
  canvas.addEventListener('pointercancel', () => { pointerId = null; }, {signal:events.signal});
  reset();
  return () => { disposed = true; stopFrame(); events.abort(); sound.dispose(); pointerId = null; };
}
