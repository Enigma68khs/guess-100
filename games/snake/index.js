const ID = 'snake';
const SIZE = 16;
const SPEED = 130;

export function mount(root, ctx) {
  const { t } = ctx;
  let snake, direction, queuedDirection, food, score, timer = null;
  let running = false, ended = false, touchStart = null;
  let best = ctx.getBest(ID);
  let disposed = false;

  root.innerHTML = `
    <section class="snake-game" aria-label="Snake">
      <div class="snake-scoreboard">
        <div><span>${t('점수', 'Score')}</span><strong data-score>0</strong></div>
        <div><span>${t('최고 기록', 'Best')}</span><strong data-best>${best ?? '—'}</strong></div>
      </div>
      <p class="snake-status" data-status role="status" aria-live="polite"></p>
      <div class="snake-board" data-board role="img" aria-label="${t('스네이크 게임판', 'Snake game board')}"></div>
      <div class="snake-controls" aria-label="${t('방향 조작', 'Direction controls')}">
        <button type="button" data-dir="up" aria-label="${t('위', 'Up')}">↑</button>
        <div><button type="button" data-dir="left" aria-label="${t('왼쪽', 'Left')}">←</button><button type="button" data-dir="down" aria-label="${t('아래', 'Down')}">↓</button><button type="button" data-dir="right" aria-label="${t('오른쪽', 'Right')}">→</button></div>
      </div>
      <div class="snake-actions">
        <button type="button" data-action="start">${t('시작', 'Start')}</button>
        <button type="button" data-action="restart">${t('다시 시작', 'Restart')}</button>
      </div>
      <p class="snake-help">${t('방향키, 화면의 방향 버튼 또는 게임판 스와이프로 이동하세요. 벽이나 몸에 부딪히지 않도록 조심하세요.', 'Use the arrow keys, direction buttons, or swipe the board. Avoid the walls and your own body.')}</p>
    </section>`;

  const board = root.querySelector('[data-board]');
  const scoreLabel = root.querySelector('[data-score]');
  const bestLabel = root.querySelector('[data-best]');
  const status = root.querySelector('[data-status]');
  const startButton = root.querySelector('[data-action="start"]');
  const vectors = { up: [0,-1], down: [0,1], left: [-1,0], right: [1,0] };

  function placeFood() {
    const free = [];
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      if (!snake.some(part => part.x === x && part.y === y)) free.push({ x, y });
    }
    return free.length ? free[Math.floor(Math.random() * free.length)] : null;
  }

  function render() {
    const cells = Array(SIZE * SIZE).fill('<span class="snake-cell"></span>');
    for (let i = 0; i < snake.length; i++) {
      const p = snake[i];
      cells[p.y * SIZE + p.x] = `<span class="snake-cell ${i === 0 ? 'snake-head' : 'snake-body'}"></span>`;
    }
    if (food) cells[food.y * SIZE + food.x] = '<span class="snake-cell snake-food"></span>';
    board.innerHTML = cells.join('');
    scoreLabel.textContent = String(score);
    bestLabel.textContent = best == null ? '—' : String(best);
    startButton.textContent = running ? t('일시정지', 'Pause') : ended ? t('다시 시작', 'Restart') : t('시작 / 계속', 'Start / Resume');
  }
  function stopTimer() { if (timer !== null) clearInterval(timer); timer = null; running = false; }
  function reset() {
    stopTimer();
    snake = [{x: 8,y: 8}, {x: 7,y: 8}, {x: 6,y: 8}];
    direction = [1,0]; queuedDirection = null; score = 0; ended = false;
    food = placeFood();
    status.textContent = t('시작 버튼을 눌러 게임을 시작하세요.', 'Press start to play.');
    render();
  }
  function finish(won = false) {
    stopTimer(); ended = true;
    if (best == null || score > best) {
      ctx.setBest(ID, score, 'high');
      best = ctx.getBest(ID);
    }
    status.textContent = won ? t('축하합니다! 게임판을 모두 채웠어요!', 'You filled the board. You win!') : t('게임 종료! 다시 도전해 보세요.', 'Game over! Try again.');
    render();
  }
  function tick() {
    if (queuedDirection) { direction = queuedDirection; queuedDirection = null; }
    const next = {x: snake[0].x + direction[0], y: snake[0].y + direction[1]};
    const eating = food && next.x === food.x && next.y === food.y;
    const body = eating ? snake : snake.slice(0,-1);
    if (next.x < 0 || next.y < 0 || next.x >= SIZE || next.y >= SIZE || body.some(p => p.x === next.x && p.y === next.y)) { finish(); return; }
    snake.unshift(next);
    if (eating) {
      score++;
      food = placeFood();
      if (!food) { finish(true); return; }
    } else snake.pop();
    render();
  }
  function startOrPause() {
    if (running) { stopTimer(); status.textContent = t('일시정지 중', 'Paused'); render(); return; }
    if (ended) reset();
    running = true;
    status.textContent = t('먹이를 먹고 점수를 올리세요!', 'Eat the food to score!');
    timer = setInterval(tick, SPEED);
    render();
  }
  function steer(name) {
    const next = vectors[name];
    if (!next || !running || queuedDirection) return;
    if (next[0] === -direction[0] && next[1] === -direction[1]) return;
    queuedDirection = next;
  }
  function onClick(event) {
    const button = event.target.closest('button');
    if (!button || !root.contains(button)) return;
    if (button.dataset.dir) steer(button.dataset.dir);
    else if (button.dataset.action === 'start') startOrPause();
    else if (button.dataset.action === 'restart') { reset(); startOrPause(); }
  }
  function onKey(event) {
    const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    if (map[event.key]) { event.preventDefault(); steer(map[event.key]); }
    else if (event.key === ' ' && event.target === document.body) { event.preventDefault(); startOrPause(); }
  }
  function onTouchStart(event) {
    if (event.touches.length === 1) touchStart = {x:event.touches[0].clientX, y:event.touches[0].clientY};
  }
  function onTouchEnd(event) {
    if (!touchStart || !event.changedTouches.length) return;
    const dx = event.changedTouches[0].clientX - touchStart.x;
    const dy = event.changedTouches[0].clientY - touchStart.y;
    touchStart = null;
    if (Math.max(Math.abs(dx),Math.abs(dy)) < 20) return;
    steer(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up');
  }
  root.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  board.addEventListener('touchstart', onTouchStart, {passive:true});
  board.addEventListener('touchend', onTouchEnd, {passive:true});
  reset();
  return () => {
    if (disposed) return;
    disposed = true;
    stopTimer();
    root.removeEventListener('click', onClick);
    document.removeEventListener('keydown', onKey);
    board.removeEventListener('touchstart', onTouchStart);
    board.removeEventListener('touchend', onTouchEnd);
  };
}
