/** The original GUESS 100 game, adapted to the shared hub interface. */
export function mount(root, ctx) {
  const t = ctx.t;
  const id = 'number-guess';
  const controller = new AbortController();
  const { signal } = controller;
  let answer = 0;
  let attempts = 0;
  let finished = false;

  root.innerHTML = `
    <link rel="stylesheet" href="${new URL('./style.css', import.meta.url).href}">
    <section class="ng" aria-labelledby="ng-title">
      <div class="ng-top"><div><p class="ng-eyebrow">01 / NUMBER GUESS</p><h1 id="ng-title">${t('숫자 맞히기', 'Number Guess')}</h1><p class="ng-desc">${t('1부터 100 사이에 숨겨진 숫자를 찾아보세요.', 'Find the hidden number from 1 to 100.')}</p></div>
      <button type="button" class="ng-home">← ${t('게임 목록', 'All games')}</button></div>
      <div class="ng-stats"><div><span>${t('시도 횟수', 'Attempts')}</span><strong class="ng-attempts">0</strong></div><div><span>${t('최고 기록', 'Best')}</span><strong class="ng-best">—</strong></div><div><span>${t('범위', 'Range')}</span><strong>1–100</strong></div></div>
      <div class="ng-feedback" role="status" aria-live="polite"><strong class="ng-message"></strong><p class="ng-hint"></p></div>
      <form class="ng-form" novalidate><label for="ng-input">${t('나의 숫자', 'Your number')}</label><div class="ng-input-row"><input id="ng-input" name="guess" type="number" inputmode="numeric" min="1" max="100" step="1" placeholder="1 — 100" autocomplete="off" required><button type="submit">${t('확인하기', 'Make a guess')} ↗</button></div></form>
      <div class="ng-history-head"><h2>${t('입력 기록', 'Guess history')}</h2><span>${t('최근 순', 'Newest first')}</span></div><ol class="ng-history"></ol>
      <div class="ng-actions"><button type="button" class="ng-restart">↻ ${t('다시 시작', 'Play again')}</button><p>${t('UP은 정답이 더 크고, DOWN은 정답이 더 작다는 뜻입니다.', 'UP means the answer is higher; DOWN means it is lower.')}</p></div>
    </section>`;
  const q = selector => root.querySelector(selector);
  const input = q('#ng-input');
  const submit = q('.ng-form button');
  const history = q('.ng-history');
  const feedback = q('.ng-feedback');
  const attemptsEl = q('.ng-attempts');
  const bestEl = q('.ng-best');
  const message = q('.ng-message');
  const hint = q('.ng-hint');

  function setFeedback(title, detail, isError = false) {
    message.textContent = title;
    hint.textContent = detail;
    feedback.classList.toggle('ng-error', isError);
  }
  function showBest() {
    const best = ctx.getBest(id);
    bestEl.textContent = best == null ? '—' : String(best);
  }
  function restart(focus = false) {
    answer = Math.floor(Math.random() * 100) + 1;
    attempts = 0;
    finished = false;
    attemptsEl.textContent = '0';
    input.value = '';
    input.disabled = false;
    submit.disabled = false;
    history.replaceChildren();
    const empty = document.createElement('li');
    empty.className = 'ng-empty';
    empty.textContent = t('아직 입력한 숫자가 없어요.', 'No guesses yet.');
    history.append(empty);
    setFeedback(t('준비되셨나요?', 'Ready to play?'), t('1부터 100 사이의 정수를 입력해 주세요.', 'Enter a whole number from 1 to 100.'));
    showBest();
    if (focus) input.focus();
  }
  q('.ng-form').addEventListener('submit', event => {
    event.preventDefault();
    if (finished) return;
    const raw = input.value.trim();
    const guess = Number(raw);
    if (!raw || !Number.isInteger(guess) || guess < 1 || guess > 100) {
      setFeedback(t('숫자를 다시 확인해 주세요', 'Check your number'), t('1부터 100 사이의 정수를 입력해 주세요.', 'Enter a whole number from 1 to 100.'), true);
      input.focus();
      return;
    }
    attempts += 1;
    attemptsEl.textContent = String(attempts);
    const outcome = guess < answer ? 'UP' : guess > answer ? 'DOWN' : 'WIN';
    history.querySelector('.ng-empty')?.remove();
    const item = document.createElement('li');
    const label = document.createElement('span');
    item.textContent = String(guess);
    label.textContent = outcome === 'WIN' ? t('정답', 'CORRECT') : outcome;
    item.append(label);
    history.prepend(item);
    if (outcome === 'WIN') {
      finished = true;
      input.disabled = true;
      submit.disabled = true;
      const previous = ctx.getBest(id);
      const record = previous == null || attempts < previous;
      if (record) ctx.setBest(id, attempts, 'low');
      showBest();
      setFeedback(t('정답입니다! 🎉', 'Correct! 🎉'), t(`${attempts}번 만에 숫자 ${answer}을(를) 찾았어요.`, `You found ${answer} in ${attempts} ${attempts === 1 ? 'try' : 'tries'}.`));
    } else {
      setFeedback(outcome === 'UP' ? t('UP! 더 높은 숫자예요', 'UP! Go higher') : t('DOWN! 더 낮은 숫자예요', 'DOWN! Go lower'), t('힌트를 보고 다시 도전해 보세요.', 'Use the hint and try again.'));
      input.value = '';
      input.focus();
    }
  }, { signal });
  q('.ng-restart').addEventListener('click', () => restart(true), { signal });
  q('.ng-home').addEventListener('click', () => ctx.onHome(), { signal });
  restart();
  return () => controller.abort();
}
