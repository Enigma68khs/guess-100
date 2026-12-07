const ID = 'tic-tac-toe';
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

export function mount(root, ctx) {
  const t = ctx.t;
  let board = Array(9).fill('');
  let state = 'playing';
  let streak = 0;
  let timer = null;
  let disposed = false;
  let winningLine = [];

  root.innerHTML = `
    <section class="ttt-game" aria-labelledby="ttt-title">
      <div class="ttt-top"><button class="ttt-back" type="button">← ${t('게임 목록', 'All games')}</button><span class="ttt-tag">CLASSIC / 04</span></div>
      <header class="ttt-header"><p class="ttt-eyebrow">YOU VS COMPUTER</p><h1 id="ttt-title">Tic-Tac-Toe</h1><p>${t('가로, 세로, 대각선으로 세 칸을 먼저 이어보세요.', 'Be the first to connect three in a row.')}</p></header>
      <div class="ttt-layout"><div class="ttt-play"><div class="ttt-score"><div><span>${t('나의 표시', 'YOU')}</span><strong class="ttt-x">X</strong></div><div><span>${t('컴퓨터', 'COMPUTER')}</span><strong class="ttt-o">O</strong></div><div><span>${t('연승', 'STREAK')}</span><strong data-streak>0</strong></div><div><span>${t('최고 연승', 'BEST STREAK')}</span><strong data-best>—</strong></div></div>
      <p class="ttt-status" role="status" aria-live="polite" data-status></p><div class="ttt-board" role="group" aria-label="${t('틱택토 게임판', 'Tic-tac-toe board')}" data-board></div><button class="ttt-reset" type="button">↻ &nbsp;${t('다시 시작', 'Play again')}</button></div>
      <aside class="ttt-guide"><span class="ttt-guide-icon">✳</span><h2>${t('게임 방법', 'How to play')}</h2><p>${t('빈 칸을 눌러 X를 놓으세요. 컴퓨터는 O를 놓습니다.', 'Select an empty square to place X. The computer plays O.')}</p><p>${t('가로, 세로 또는 대각선으로 세 개를 먼저 이으면 승리합니다. 패배하거나 비기면 연승이 초기화됩니다.', 'Connect three horizontally, vertically, or diagonally. A loss or draw ends your streak.')}</p></aside></div>
    </section>`;
  const boardEl = root.querySelector('[data-board]');
  const statusEl = root.querySelector('[data-status]');
  const streakEl = root.querySelector('[data-streak]');
  const bestEl = root.querySelector('[data-best]');
  const back = root.querySelector('.ttt-back');
  const reset = root.querySelector('.ttt-reset');

  function winner(cells, mark) {
    return LINES.find(line => line.every(i => cells[i] === mark));
  }
  function finish() {
    const xLine = winner(board, 'X');
    const oLine = winner(board, 'O');
    if (xLine) {
      state = 'won'; winningLine = xLine; streak++;
      ctx.setBest(ID, streak, 'high');
    } else if (oLine) {
      state = 'lost'; winningLine = oLine; streak = 0;
    } else if (board.every(Boolean)) {
      state = 'draw'; streak = 0;
    } else return false;
    render();
    return true;
  }
  function render() {
    if (disposed) return;
    boardEl.innerHTML = '';
    board.forEach((mark, i) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = `ttt-cell${mark ? ` ttt-${mark.toLowerCase()}` : ''}${winningLine.includes(i) ? ' ttt-winning' : ''}`;
      button.disabled = !!mark || state !== 'playing';
      button.setAttribute('aria-label', `${t('행', 'Row')} ${Math.floor(i / 3) + 1}, ${t('열', 'column')} ${i % 3 + 1}: ${mark || t('빈 칸', 'empty')}`);
      button.textContent = mark;
      button.addEventListener('click', () => play(i));
      boardEl.append(button);
    });
    const messages = {
      playing: t('당신의 차례입니다. X를 놓으세요.', 'Your turn. Place an X.'),
      thinking: t('컴퓨터가 생각하고 있어요…', 'Computer is thinking…'),
      won: t('승리했어요! 멋진 플레이입니다.', 'You won! Nicely played.'),
      lost: t('컴퓨터가 이겼어요. 다시 도전해 보세요!', 'Computer wins. Try again!'),
      draw: t('무승부예요. 한 번 더 도전해 보세요!', "It's a draw. Play again!")
    };
    statusEl.textContent = messages[state];
    streakEl.textContent = String(streak);
    const best = ctx.getBest(ID); bestEl.textContent = best == null ? '—' : String(best);
  }
  function chooseMove() {
    const empty = board.map((v, i) => v ? -1 : i).filter(i => i >= 0);
    // First win immediately, then block the opponent's immediate win.
    for (const mark of ['O', 'X']) {
      for (const i of empty) {
        const test = board.slice(); test[i] = mark;
        if (winner(test, mark)) return i;
      }
    }
    if (empty.includes(4)) return 4;
    const corners = [0, 2, 6, 8].filter(i => empty.includes(i));
    const choices = corners.length ? corners : empty;
    return choices[Math.floor(Math.random() * choices.length)];
  }
  function play(i) {
    if (state !== 'playing' || board[i]) return;
    board[i] = 'X';
    if (finish()) return;
    state = 'thinking'; render();
    timer = setTimeout(() => {
      timer = null;
      if (disposed || state !== 'thinking') return;
      board[chooseMove()] = 'O';
      if (finish()) return;
      state = 'playing'; render();
    }, 350);
  }
  function restart() {
    if (timer !== null) clearTimeout(timer);
    timer = null; board = Array(9).fill(''); state = 'playing'; winningLine = []; render();
  }
  back.addEventListener('click', ctx.onHome);
  reset.addEventListener('click', restart);
  render();
  return () => { disposed = true; if (timer !== null) clearTimeout(timer); back.removeEventListener('click', ctx.onHome); reset.removeEventListener('click', restart); };
}
