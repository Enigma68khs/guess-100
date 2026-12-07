const GAME_ID = 'memory-match';
const SYMBOLS = ['🐙', '🦊', '🍀', '🚀', '🌙', '🍓', '🎲', '⭐'];

// The returned disposer owns every timer and listener created by this game.
export function mount(root, ctx) {
  const t = ctx.t;
  let deck = [], open = [], matched = 0, attempts = 0;
  let startedAt = null, interval = null, concealTimer = null, locked = false;
  let disposed = false;

  root.innerHTML = `
    <section class="mm-game" aria-labelledby="mm-title">
      <header class="mm-header">
        <div><p class="mm-kicker">MEMORY MATCH</p><h1 id="mm-title">${t('기억력 카드 맞추기', 'Memory Match')}</h1>
          <p>${t('같은 그림 두 장을 찾아 모든 카드를 맞춰 보세요.', 'Find every matching pair of cards.')}</p></div>
        <button class="mm-back" type="button" data-action="home">← ${t('게임 목록', 'All games')}</button>
      </header>
      <div class="mm-stats" aria-label="${t('게임 기록', 'Game statistics')}">
        <div><span>${t('시도 횟수', 'Moves')}</span><strong data-stat="attempts">0</strong></div>
        <div><span>${t('경과 시간', 'Time')}</span><strong data-stat="time">00:00</strong></div>
        <div><span>${t('최고 기록', 'Best moves')}</span><strong data-stat="best">—</strong></div>
      </div>
      <div class="mm-board" role="group" aria-label="${t('4 × 4 카드 게임판', '4 by 4 card board')}"></div>
      <p class="mm-status" role="status" aria-live="polite"></p>
      <div class="mm-controls"><button class="mm-restart" type="button" data-action="restart">↻ ${t('다시 시작', 'New game')}</button></div>
      <p class="mm-help">${t('카드 두 장을 선택하세요. 모든 짝을 찾을 때까지 시도할 수 있어요.', 'Select two cards at a time. Match all eight pairs to win.')}</p>
    </section>`;
  const board = root.querySelector('.mm-board');
  const attemptsEl = root.querySelector('[data-stat="attempts"]');
  const timeEl = root.querySelector('[data-stat="time"]');
  const bestEl = root.querySelector('[data-stat="best"]');
  const status = root.querySelector('.mm-status');

  function stopTimers() {
    if (interval !== null) clearInterval(interval);
    if (concealTimer !== null) clearTimeout(concealTimer);
    interval = concealTimer = null;
  }
  function formatTime(ms) {
    const seconds = Math.floor(ms / 1000);
    return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  }
  function refreshTime() { if (startedAt !== null) timeEl.textContent = formatTime(Date.now() - startedAt); }
  function updateBest() { const best = ctx.getBest(GAME_ID); bestEl.textContent = best == null ? '—' : String(best); }
  function randomDeck() {
    const cards = [...SYMBOLS, ...SYMBOLS];
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    return cards;
  }
  function reset() {
    stopTimers();
    deck = randomDeck(); open = []; matched = 0; attempts = 0; startedAt = null; locked = false;
    attemptsEl.textContent = '0'; timeEl.textContent = '00:00'; updateBest();
    status.textContent = t('카드를 선택해 게임을 시작하세요.', 'Choose a card to start.');
    board.replaceChildren();
    deck.forEach((symbol, i) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'mm-card'; button.dataset.index = String(i);
      button.setAttribute('aria-label', `${t('뒤집힌 카드', 'Face-down card')} ${i + 1}`);
      button.innerHTML = '<span aria-hidden="true">✦</span>';
      board.append(button);
    });
  }
  function showCard(index) {
    const card = board.children[index];
    card.classList.add('mm-card--open');
    card.firstElementChild.textContent = deck[index];
    card.setAttribute('aria-label', `${t('카드', 'Card')} ${index + 1}: ${deck[index]}`);
    card.setAttribute('aria-pressed', 'true');
  }
  function hideCard(index) {
    const card = board.children[index];
    card.classList.remove('mm-card--open'); card.firstElementChild.textContent = '✦';
    card.setAttribute('aria-label', `${t('뒤집힌 카드', 'Face-down card')} ${index + 1}`);
    card.setAttribute('aria-pressed', 'false');
  }
  function onClick(event) {
    const control = event.target.closest('[data-action]');
    if (control && root.contains(control)) {
      if (control.dataset.action === 'home') ctx.onHome();
      if (control.dataset.action === 'restart') reset();
      return;
    }
    const card = event.target.closest('.mm-card');
    if (!card || !board.contains(card) || locked || card.disabled) return;
    const index = Number(card.dataset.index);
    if (open.includes(index)) return;
    if (startedAt === null) { startedAt = Date.now(); interval = setInterval(refreshTime, 250); }
    showCard(index); open.push(index);
    if (open.length < 2) return;
    attempts++; attemptsEl.textContent = String(attempts);
    const [first, second] = open;
    if (deck[first] === deck[second]) {
      board.children[first].classList.add('mm-card--matched'); board.children[second].classList.add('mm-card--matched');
      board.children[first].disabled = true; board.children[second].disabled = true;
      matched++; open = [];
      if (matched === SYMBOLS.length) {
        refreshTime(); stopTimers();
        ctx.setBest(GAME_ID, attempts, 'low'); updateBest();
        status.textContent = t(`완성! ${attempts}번 만에 모든 짝을 찾았어요.`, `Complete! You found every pair in ${attempts} moves.`);
      } else status.textContent = t(`짝을 찾았어요! ${matched} / 8`, `Pair found! ${matched} / 8`);
    } else {
      locked = true; status.textContent = t('다른 그림이에요. 다시 찾아보세요.', 'Not a match. Try again.');
      concealTimer = setTimeout(() => {
        if (disposed) return;
        hideCard(first); hideCard(second); open = []; locked = false; concealTimer = null;
      }, 800);
    }
  }
  root.addEventListener('click', onClick);
  reset();
  return () => { disposed = true; stopTimers(); root.removeEventListener('click', onClick); };
}
