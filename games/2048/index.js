const GAME_ID = '2048';
const SIZE = 4;

// A move processes each line once, from its destination edge outward.
export function moveTiles(board, direction) {
  const next = board.slice();
  let points = 0;
  for (let line = 0; line < SIZE; line++) {
    const indices = Array.from({ length: SIZE }, (_, offset) => {
      if (direction === 'left') return line * SIZE + offset;
      if (direction === 'right') return line * SIZE + (SIZE - 1 - offset);
      if (direction === 'up') return offset * SIZE + line;
      return (SIZE - 1 - offset) * SIZE + line;
    });
    const tiles = indices.map(index => board[index]).filter(Boolean);
    const merged = [];
    for (let i = 0; i < tiles.length; i++) {
      if (tiles[i] === tiles[i + 1]) {
        const value = tiles[i] * 2;
        merged.push(value); points += value; i++;
      } else merged.push(tiles[i]);
    }
    indices.forEach((index, offset) => { next[index] = merged[offset] || 0; });
  }
  return { board: next, points, changed: next.some((value, i) => value !== board[i]) };
}

export function movesAvailable(board) {
  if (board.includes(0)) return true;
  return ['left', 'right', 'up', 'down'].some(direction => moveTiles(board, direction).changed);
}

export function mount(root, ctx) {
  const t = ctx.t;
  let board = [], score = 0, won = false, over = false, pointerStart = null;
  const events = new AbortController();
  root.innerHTML = `
    <section class="p2048-game" aria-labelledby="p2048-title">
      <header class="p2048-header"><div><p class="p2048-kicker">2048 PUZZLE</p>
        <h1 id="p2048-title">2048 ${t('퍼즐', 'Puzzle')}</h1>
        <p>${t('같은 숫자를 합쳐 2048을 만들어 보세요.', 'Join matching tiles to reach 2048.')}</p></div>
        <button class="p2048-back" type="button" data-action="home">← ${t('게임 목록', 'All games')}</button></header>
      <div class="p2048-stats"><div><span>${t('점수', 'Score')}</span><strong data-score>0</strong></div>
        <div><span>${t('최고 점수', 'Best score')}</span><strong data-best>—</strong></div></div>
      <div class="p2048-board" role="grid" aria-label="${t('2048 게임판. 방향키 또는 스와이프로 움직이세요.', '2048 board. Use arrow keys or swipe to move.')}" tabindex="0"></div>
      <p class="p2048-status" role="status" aria-live="polite"></p>
      <div class="p2048-controls"><button class="p2048-restart" type="button" data-action="restart">↻ ${t('다시 시작', 'New game')}</button></div>
      <p class="p2048-help">${t('방향키 또는 게임판 스와이프로 움직이세요. 같은 숫자는 한 번씩 합쳐집니다.', 'Use arrow keys or swipe the board. Equal tiles merge once per move.')}</p>
    </section>`;
  const boardEl = root.querySelector('.p2048-board');
  const status = root.querySelector('.p2048-status');
  const scoreEl = root.querySelector('[data-score]');
  const bestEl = root.querySelector('[data-best]');

  function addTile() {
    const empty = [];
    board.forEach((value, index) => { if (!value) empty.push(index); });
    if (empty.length) board[empty[Math.floor(Math.random() * empty.length)]] = Math.random() < 0.9 ? 2 : 4;
  }
  function render() {
    boardEl.replaceChildren();
    board.forEach((value, index) => {
      const tile = document.createElement('div');
      tile.className = 'p2048-tile';
      if (value) tile.dataset.value = String(Math.min(value, 2048));
      tile.setAttribute('role', 'gridcell');
      tile.setAttribute('aria-label', `${t('행', 'Row')} ${Math.floor(index / 4) + 1}, ${t('열', 'column')} ${index % 4 + 1}: ${value || t('빈 칸', 'empty')}`);
      tile.textContent = value || '';
      boardEl.append(tile);
    });
    scoreEl.textContent = String(score);
    const best = ctx.getBest(GAME_ID);
    bestEl.textContent = best == null ? '—' : String(best);
  }
  function reset() {
    board = Array(16).fill(0); score = 0; won = false; over = false; pointerStart = null;
    addTile(); addTile();
    status.textContent = t('방향을 선택해 시작하세요.', 'Choose a direction to start.');
    render();
  }
  function move(direction) {
    if (over) return;
    const result = moveTiles(board, direction);
    if (!result.changed) return;
    board = result.board; score += result.points;
    if (score > 0) ctx.setBest(GAME_ID, score, 'high');
    addTile();
    const reachedGoal = !won && board.some(value => value >= 2048);
    if (reachedGoal) won = true;
    over = !movesAvailable(board);
    status.textContent = over
      ? t('더 이상 움직일 수 없어요. 다시 도전하세요!', 'No moves left. Try again!')
      : reachedGoal ? t('2048 달성! 계속 플레이할 수 있어요.', 'You reached 2048! Keep playing.')
      : won ? t('2048 달성! 계속 플레이하세요.', '2048 reached! Keep playing.')
      : t('같은 숫자를 합쳐 보세요.', 'Keep joining matching tiles.');
    render();
  }
  function handleKey(event) {
    const direction = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[event.key];
    if (!direction || event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    event.preventDefault(); move(direction);
  }
  root.addEventListener('click', event => {
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'restart') reset();
    else if (action === 'home') ctx.onHome();
  }, { signal: events.signal });
  document.addEventListener('keydown', handleKey, { signal: events.signal });
  boardEl.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse') return;
    pointerStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
  }, { signal: events.signal });
  boardEl.addEventListener('pointerup', event => {
    if (!pointerStart || pointerStart.id !== event.pointerId) return;
    const dx = event.clientX - pointerStart.x, dy = event.clientY - pointerStart.y;
    pointerStart = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  }, { signal: events.signal });
  boardEl.addEventListener('pointercancel', () => { pointerStart = null; }, { signal: events.signal });
  reset();
  return () => { events.abort(); pointerStart = null; };
}
