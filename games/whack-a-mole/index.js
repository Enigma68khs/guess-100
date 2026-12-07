/** Whack-a-Mole game. The portal owns root and calls the returned cleanup on exit. */
export function mount(root, ctx) {
  const id = 'whack-a-mole';
  const t = ctx.t;
  const speeds = { easy: 1250, normal: 850, hard: 550 };
  let active = false;
  let score = 0;
  let current = -1;
  let last = -1;
  let endsAt = 0;
  let clockTimer = null;
  let moleTimer = null;

  root.innerHTML = `
    <section class="mole-game" aria-labelledby="mole-title">
      <div class="mole-heading">
        <button type="button" class="mole-back">← ${t('게임 목록', 'All games')}</button>
        <span class="mole-tag">ARCADE / 02</span>
      </div>
      <div class="mole-title-wrap">
        <div><p class="mole-kicker">WHACK-A-MOLE</p><h1 id="mole-title">${t('두더지 잡기', 'Whack-a-Mole')}</h1>
        <p class="mole-description">${t('30초 동안 튀어나오는 두더지를 잡아보세요!', 'Catch as many moles as you can in 30 seconds!')}</p></div>
        <div class="mole-mascot" aria-hidden="true">🐹</div>
      </div>
      <div class="mole-stats" aria-label="${t('게임 현황', 'Game statistics')}">
        <div><span>${t('점수', 'SCORE')}</span><strong data-score>0</strong></div>
        <div><span>${t('남은 시간', 'TIME LEFT')}</span><strong><span data-time>30</span><small>s</small></strong></div>
        <div><span>${t('최고 기록', 'BEST')}</span><strong data-best>—</strong></div>
      </div>
      <div class="mole-options">
        <label for="mole-difficulty">${t('난이도', 'Difficulty')}</label>
        <select id="mole-difficulty"><option value="easy">${t('쉬움', 'Easy')}</option><option value="normal" selected>${t('보통', 'Normal')}</option><option value="hard">${t('어려움', 'Hard')}</option></select>
        <button type="button" class="mole-start">${t('게임 시작', 'Start game')}</button>
      </div>
      <p class="mole-status" role="status" aria-live="polite">${t('시작 버튼을 누르면 게임이 시작됩니다.', 'Press start when you are ready.')}</p>
      <div class="mole-board" role="group" aria-label="${t('두더지 게임판', 'Mole game board')}">
        ${Array.from({ length: 9 }, (_, i) => `<button class="mole-hole" type="button" data-hole="${i}" aria-label="${t(`${i + 1}번 구멍`, `Hole ${i + 1}`)}" disabled><span class="mole-ground"></span><span class="mole-creature" aria-hidden="true">🐹</span></button>`).join('')}
      </div>
      <div class="mole-instructions"><h2>${t('게임 방법', 'How to play')}</h2><p>${t('시작을 누르고 나타나는 두더지를 클릭하거나 터치하세요. 두더지 한 마리당 1점을 얻습니다. 난이도가 높을수록 두더지가 빠르게 움직여요.', 'Press start, then click or tap each mole as it appears. Each mole is worth one point. Higher difficulty means faster moles.')}</p></div>
    </section>`;

  const $ = selector => root.querySelector(selector);
  const holes = [...root.querySelectorAll('[data-hole]')];
  const scoreEl = $('[data-score]');
  const timeEl = $('[data-time]');
  const bestEl = $('[data-best]');
  const difficulty = $('#mole-difficulty');
  const startButton = $('.mole-start');
  const status = $('.mole-status');
  const back = $('.mole-back');
  const best = () => { const value = ctx.getBest(id); bestEl.textContent = value == null ? '—' : String(value); };
  const clearTimers = () => { clearInterval(clockTimer); clearTimeout(moleTimer); clockTimer = moleTimer = null; };
  const hideMole = () => {
    if (current >= 0) {
      holes[current].classList.remove('is-active');
      holes[current].setAttribute('aria-label', t(`${current + 1}번 구멍`, `Hole ${current + 1}`));
    }
    current = -1;
  };
  const end = () => {
    if (!active) return;
    active = false; clearTimers(); hideMole();
    holes.forEach(hole => { hole.disabled = true; });
    timeEl.textContent = '0';
    difficulty.disabled = false;
    startButton.textContent = t('다시 시작', 'Play again');
    const isRecord = ctx.setBest(id, score, 'high');
    best();
    status.textContent = isRecord
      ? t(`시간 종료! ${score}점 — 새로운 최고 기록!`, `Time's up! ${score} points — a new best!`)
      : t(`시간 종료! ${score}점을 얻었어요.`, `Time's up! You scored ${score} points.`);
  };
  const nextMole = () => {
    if (!active) return;
    if (performance.now() >= endsAt) { end(); return; }
    hideMole();
    let next = Math.floor(Math.random() * 8);
    if (last >= 0 && next >= last) next++;
    else if (last < 0) next = Math.floor(Math.random() * 9);
    current = last = next;
    holes[current].classList.add('is-active');
    holes[current].setAttribute('aria-label', t(`${current + 1}번 구멍에 두더지`, `Mole in hole ${current + 1}`));
    moleTimer = setTimeout(nextMole, speeds[difficulty.value]);
  };
  const start = () => {
    clearTimers(); hideMole();
    score = 0; last = -1; active = true; endsAt = performance.now() + 30000;
    scoreEl.textContent = '0'; timeEl.textContent = '30';
    difficulty.disabled = true;
    holes.forEach(hole => { hole.disabled = false; });
    startButton.textContent = t('다시 시작', 'Restart');
    status.textContent = t('두더지를 잡으세요!', 'Catch the moles!');
    nextMole();
    clockTimer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endsAt - performance.now()) / 1000));
      timeEl.textContent = String(remaining);
      if (remaining === 0) end();
    }, 100);
  };
  const hit = event => {
    const button = event.target.closest('[data-hole]');
    if (!button || !active || Number(button.dataset.hole) !== current) return;
    if (performance.now() >= endsAt) { end(); return; }
    score++; scoreEl.textContent = String(score);
    hideMole(); clearTimeout(moleTimer);
    moleTimer = setTimeout(nextMole, 180);
  };
  const goBack = () => ctx.onHome();
  startButton.addEventListener('click', start);
  $('.mole-board').addEventListener('click', hit);
  back.addEventListener('click', goBack);
  best();
  return () => { active = false; clearTimers(); hideMole(); startButton.removeEventListener('click', start); $('.mole-board')?.removeEventListener('click', hit); back.removeEventListener('click', goBack); };
}
