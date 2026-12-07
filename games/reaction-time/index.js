/** Five-trial reaction test. Early clicks do not consume a trial. */
export function mount(root, ctx) {
  const t = ctx.t;
  const id = 'reaction-time';
  const controller = new AbortController();
  let state = 'idle';
  let timer = null;
  let startedAt = 0;
  let results = [];

  root.innerHTML = `
    <link rel="stylesheet" href="${new URL('./style.css', import.meta.url).href}">
    <section class="rt" aria-labelledby="rt-title">
      <div class="rt-top"><div><p class="rt-eyebrow">07 / REACTION TIME</p><h1 id="rt-title">${t('반응 속도', 'Reaction Time')}</h1><p class="rt-desc">${t('초록색 신호가 나타나는 순간 터치하세요.', 'Tap as soon as the signal turns green.')}</p></div><button class="rt-home" type="button">← ${t('게임 목록', 'All games')}</button></div>
      <div class="rt-stats">
        <div><span>${t('측정', 'Trials')}</span><strong class="rt-round">0 / 5</strong></div>
        <div><span>${t('평균 속도', 'Average')}</span><strong class="rt-average">—</strong></div>
        <div><span>${t('최고 기록', 'Best average')}</span><strong class="rt-best">—</strong></div>
      </div>
      <button type="button" class="rt-pad" aria-describedby="rt-instructions"><span class="rt-symbol" aria-hidden="true">✦</span><strong class="rt-message"></strong><span class="rt-hint"></span></button>
      <p class="rt-status" role="status" aria-live="polite"></p>
      <div class="rt-history-head"><h2>${t('측정 기록', 'Trial results')}</h2><span>${t('밀리초 (ms)', 'Milliseconds (ms)')}</span></div>
      <ol class="rt-history" aria-label="${t('측정 기록', 'Trial results')}"></ol>
      <div class="rt-actions"><button type="button" class="rt-restart">↻ ${t('다시 시작', 'Start over')}</button><p id="rt-instructions">${t('버튼을 눌러 시작하고, 초록색이 되면 최대한 빨리 다시 누르세요. 너무 일찍 누르면 해당 측정을 다시 시작합니다. 5회의 평균으로 최고 기록을 계산합니다.', 'Press the button to start, then press again as soon as it turns green. An early press retries that trial. Your best is the average of five trials.')}</p></div>
    </section>`;
  const q = s => root.querySelector(s);
  const pad = q('.rt-pad');
  const message = q('.rt-message');
  const hint = q('.rt-hint');
  const status = q('.rt-status');
  const round = q('.rt-round');
  const average = q('.rt-average');
  const best = q('.rt-best');
  const history = q('.rt-history');

  function showBest() {
    const value = ctx.getBest(id);
    best.textContent = value == null ? '—' : `${value} ms`;
  }
  function display(title, description, announcement = title) {
    message.textContent = title;
    hint.textContent = description;
    status.textContent = announcement;
    pad.dataset.state = state;
  }
  function clearTimer() {
    if (timer !== null) { clearTimeout(timer); timer = null; }
  }
  function restart() {
    clearTimer();
    state = 'idle';
    results = [];
    round.textContent = '0 / 5';
    average.textContent = '—';
    history.replaceChildren();
    pad.disabled = false;
    showBest();
    display(t('탭하여 시작', 'Tap to start'), t('준비가 되면 눌러주세요.', 'Press when you are ready.'));
  }
  function beginTrial() {
    state = 'waiting';
    display(t('초록색을 기다리세요', 'Wait for green'), t('아직 누르지 마세요!', 'Do not press yet!'));
    timer = setTimeout(() => {
      timer = null;
      state = 'ready';
      startedAt = performance.now();
      display(t('지금!', 'NOW!'), t('최대한 빨리 누르세요!', 'Press as fast as you can!'));
    }, 1500 + Math.random() * 3500);
  }
  pad.addEventListener('click', () => {
    if (state === 'idle' || state === 'between' || state === 'early') {
      beginTrial();
    } else if (state === 'waiting') {
      clearTimer();
      state = 'early';
      display(t('너무 빨랐어요!', 'Too soon!'), t('다시 눌러 이번 측정을 재시작하세요.', 'Press to retry this trial.'));
    } else if (state === 'ready') {
      const elapsed = Math.max(1, Math.round(performance.now() - startedAt));
      results.push(elapsed);
      const item = document.createElement('li');
      item.textContent = `${results.length}. ${elapsed} ms`;
      history.append(item);
      round.textContent = `${results.length} / 5`;
      if (results.length === 5) {
        state = 'complete';
        const mean = Math.round(results.reduce((sum, value) => sum + value, 0) / results.length);
        average.textContent = `${mean} ms`;
        ctx.setBest(id, mean, 'low');
        showBest();
        display(t('측정 완료!', 'All done!'), t(`평균 반응 속도 ${mean} ms`, `Average reaction time: ${mean} ms`));
        pad.disabled = true;
      } else {
        state = 'between';
        display(`${elapsed} ms`, t('눌러서 다음 측정을 시작하세요.', 'Press to start the next trial.'), t(`${elapsed}밀리초. 다음 측정을 시작하세요.`, `${elapsed} milliseconds. Start the next trial.`));
      }
    }
  }, { signal: controller.signal });
  q('.rt-restart').addEventListener('click', restart, { signal: controller.signal });
  q('.rt-home').addEventListener('click', () => ctx.onHome(), { signal: controller.signal });
  restart();
  return () => { clearTimer(); controller.abort(); };
}
