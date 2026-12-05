'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const form = $('guess-form'), input = $('guess'), submit = $('submit');
  const bestKey = 'guess100.best';
  let answer, attempts, finished;
  function readBest() {
    try { const value = Number(localStorage.getItem(bestKey)); return Number.isInteger(value) && value > 0 ? value : null; }
    catch { return null; }
  }
  function showBest() { const best = readBest(); $('best').textContent = best === null ? '—' : `${best}회`; }
  function feedback(title, detail, icon = '✳', error = false) {
    $('message').textContent = title; $('hint').textContent = detail; $('feedback-icon').textContent = icon;
    $('feedback').classList.toggle('error', error);
  }
  function reset() {
    answer = Math.floor(Math.random() * 100) + 1; attempts = 0; finished = false;
    $('attempts').innerHTML = '0<small>회</small>'; $('history').innerHTML = '<li class="empty">아직 입력한 숫자가 없어요.</li>';
    input.value = ''; input.disabled = false; submit.disabled = false;
    feedback('준비되셨나요?', '1부터 100까지 숫자를 입력해 주세요.'); showBest();
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (finished) return;
    const raw = input.value.trim(), guess = Number(raw);
    if (!raw || !Number.isInteger(guess) || guess < 1 || guess > 100) {
      feedback('숫자를 다시 확인해 주세요', '1부터 100 사이의 정수를 입력해 주세요.', '!', true); input.focus(); return;
    }
    attempts++; $('attempts').innerHTML = `${attempts}<small>회</small>`;
    const result = guess < answer ? 'UP' : guess > answer ? 'DOWN' : '정답';
    const empty = $('history').querySelector('.empty'); if (empty) empty.remove();
    const item = document.createElement('li'); item.textContent = String(guess);
    const label = document.createElement('span'); label.textContent = result; item.append(label); $('history').prepend(item);
    if (result === '정답') {
      finished = true; input.disabled = true; submit.disabled = true;
      const previous = readBest(), record = previous === null || attempts < previous;
      if (record) { try { localStorage.setItem(bestKey, String(attempts)); } catch {} }
      showBest(); feedback('정답입니다! 🎉', `${attempts}번 만에 숫자 ${answer}을(를) 찾았어요.${record && readBest() === attempts ? ' 새로운 최고 기록이에요!' : ''}`, '★');
    } else {
      feedback(result === 'UP' ? 'UP! 더 높은 숫자예요' : 'DOWN! 더 낮은 숫자예요', '힌트를 보고 다시 도전해 보세요.', result === 'UP' ? '↑' : '↓');
      input.value = ''; input.focus();
    }
  });
  $('reset').addEventListener('click', () => { reset(); input.focus(); });
  reset();
})();
