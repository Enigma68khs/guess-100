import { translateChinese } from './translations-zh.js';
import { getBest, setBest, getRecent, setRecent, getLanguage, setLanguage } from './common.js';
const games = [
  {id:'number-guess', number:'01', icon:'?', ko:'숫자 맞히기', en:'Number Guess', descKo:'힌트를 따라 숨겨진 숫자를 찾아보세요.', descEn:'Follow the clues to find the hidden number.', levelKo:'가볍게', levelEn:'EASY', color:'mint', unitKo:'회', unitEn:' tries'},
  {id:'whack-a-mole', number:'02', icon:'✳', ko:'두더지 잡기', en:'Whack-a-Mole', descKo:'빠르게 나타나는 두더지를 잡아보세요.', descEn:'Catch the moles before they disappear.', levelKo:'순발력', levelEn:'QUICK', color:'coral', unitKo:'점', unitEn:' pts'},
  {id:'memory-match', number:'03', icon:'◈', ko:'기억력 게임', en:'Memory Match', descKo:'카드 속 같은 그림을 모두 찾아보세요.', descEn:'Find every matching pair of cards.', levelKo:'집중력', levelEn:'FOCUS', color:'violet', unitKo:'회', unitEn:' moves'},
  {id:'tic-tac-toe', number:'04', icon:'✕', ko:'틱택토', en:'Tic-Tac-Toe', descKo:'컴퓨터보다 먼저 세 칸을 연결하세요.', descEn:'Get three in a row against the computer.', levelKo:'전략', levelEn:'STRATEGY', color:'blue', unitKo:'승', unitEn:' wins'},
  {id:'snake', number:'05', icon:'〰', ko:'스네이크', en:'Snake', descKo:'먹이를 먹고 점점 더 길어져 보세요.', descEn:'Eat, grow, and avoid running into yourself.', levelKo:'아케이드', levelEn:'ARCADE', color:'lime', unitKo:'점', unitEn:' pts'},
  {id:'2048', number:'06', icon:'2048', ko:'2048 퍼즐', en:'2048 Puzzle', descKo:'같은 숫자를 합쳐 2048을 만들어보세요.', descEn:'Merge matching tiles and reach 2048.', levelKo:'두뇌 회전', levelEn:'PUZZLE', color:'amber', unitKo:'점', unitEn:' pts'},
  {id:'reaction-time', number:'07', icon:'↯', ko:'반응 속도', en:'Reaction Time', descKo:'화면이 바뀌는 순간 빠르게 반응하세요.', descEn:'Tap as soon as the color changes.', levelKo:'순발력', levelEn:'QUICK', color:'pink', unitKo:'ms', unitEn:' ms'},
  {id:'breakout', number:'08', icon:'▦', ko:'벽돌 깨기', en:'Breakout', descKo:'공을 튕겨 벽돌을 모두 깨보세요.', descEn:'Bounce the ball and clear every brick.', levelKo:'아케이드', levelEn:'ARCADE', color:'cyan', unitKo:'점', unitEn:' pts'}
];
const app = document.querySelector('#app');
const toggle = document.querySelector('#language-toggle');
let lang = getLanguage(), cleanup = null, renderToken = 0;
const t = (ko,en) => lang === 'ko' ? ko : lang === 'zh' ? translateChinese(ko,en) : en;
function escapeText(value) { return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char])); }
function showHome() {
  const recent = games.find(game => game.id === getRecent());
  app.innerHTML = `<section class="hero"><div class="hero-copy"><div class="eyebrow"><span></span> YOUR PLAYGROUND AWAITS</div><h1>${t('잠깐의 여유,<br><em>즐거움은 무한대로.</em>','A little break.<br><em>A lot of play.</em>')}</h1><p>${t('비앤씨가 제공하는 여덟 가지 게임, 무한한 즐거움. 지금 마음에 드는 게임을 골라보세요.','Eight games brought to you by BNC. Endless good times. Pick your next favorite.')}</p><div class="hero-meta"><span><b>${String(games.length).padStart(2, '0')}</b> ${t('개의 미니 게임','MINI GAMES')}</span><span><b>100%</b> ${t('무료 플레이','FREE TO PLAY')}</span></div></div><div class="hero-art" aria-hidden="true"><div class="art-orbit orbit-one"></div><div class="art-orbit orbit-two"></div><div class="art-center">✳</div><span class="art-tile tile-a">✕</span><span class="art-tile tile-b">?</span><span class="art-tile tile-c">♥</span><span class="art-tile tile-d">↗</span><span class="art-caption">PICK. PLAY. REPEAT.</span></div></section><section class="collection"><div class="section-heading"><div><div class="eyebrow">THE COLLECTION <span class="count">/ ${String(games.length).padStart(2, '0')}</span></div><h2>${t('오늘은 어떤 게임을 할까요?','What will you play today?')}</h2><p>${t('마음에 드는 게임을 골라 바로 시작하세요.','Choose a game and jump right in.')}</p></div>${recent ? `<a class="recent" href="#/games/${recent.id}"><span>${t('최근 플레이','LAST PLAYED')}</span><strong>${escapeText(t(recent.ko,recent.en))} ↗</strong></a>` : ''}</div><div class="game-grid">${games.map(game=>{const best=getBest(game.id);return `<article class="game-tile ${game.color}"><div class="tile-top"><span>GAME ${game.number}</span><span class="difficulty">${t(game.levelKo,game.levelEn)}</span></div><div class="game-visual" aria-hidden="true"><span>${game.icon}</span><i>✳</i></div><div class="game-info"><h3>${escapeText(t(game.ko,game.en))}</h3><p>${escapeText(t(game.descKo,game.descEn))}</p><div class="tile-bottom"><span>${t('최고 기록','BEST')} <b>${best === null ? '—' : escapeText(best + t(game.unitKo,game.unitEn))}</b></span><a href="#/games/${game.id}" aria-label="${escapeText(t(game.ko,game.en))} ${t('플레이','play')}">${t('플레이','PLAY NOW')} ↗</a></div></div></article>`}).join('')}</div></section><section class="arcade" aria-labelledby="arcade-title"><div class="arcade-heading"><div class="eyebrow">BNC ARCADE <span class="count">/ SPECIAL</span></div><h2 id="arcade-title">${t('스페셜 아케이드','Special Arcade')}</h2><p>${t('미니 게임과는 또 다른 아케이드 게임을 만나보세요.','Discover an arcade game beyond the mini game collection.')}</p></div><article class="arcade-feature"><div class="arcade-art" aria-hidden="true"><span class="arcade-orbit arcade-orbit-one"></span><span class="arcade-orbit arcade-orbit-two"></span><span class="arcade-alien">👾</span><span class="arcade-stars">✦　·　✧</span></div><div class="arcade-copy"><span class="arcade-label">FEATURED GAME / 01</span><h3>Web Invader</h3><p>${t('우주선을 조종하고 적을 물리치는 레트로 아케이드 슈팅 게임입니다.','Pilot your spaceship and defeat enemies in a retro arcade shooter.')}</p><a class="arcade-play" href="https://webinvader.netlify.app/" target="_blank" rel="noopener noreferrer">${t('게임 플레이','PLAY GAME')} <span aria-hidden="true">↗</span><span class="sr-only">${t(' (새 탭에서 열림)',' (opens in a new tab)')}</span></a><span class="arcade-external">${t('별도 사이트 · 새 탭에서 열림','External site · opens in a new tab')}</span></div></article><article class="arcade-feature arcade-breaker"><div class="arcade-art arcade-art-breaker" aria-hidden="true"><div class="breaker-bricks"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div><span class="breaker-ball"></span><span class="breaker-paddle"></span></div><div class="arcade-copy"><span class="arcade-label">FEATURED GAME / 02</span><h3>BLOCK BREAKER ’86</h3><p>${t('1980년대 일본 아케이드 감성을 담은 레트로 블록격파 게임입니다.','A retro block-breaking game inspired by Japanese arcades of the 1980s.')}</p><a class="arcade-play arcade-play-breaker" href="https://enigma68khs.github.io/block-breaker-86/" target="_blank" rel="noopener noreferrer">${t('게임 플레이','PLAY GAME')} <span aria-hidden="true">↗</span><span class="sr-only">${t(' (새 탭에서 열림)',' (opens in a new tab)')}</span></a><span class="arcade-external">${t('별도 사이트 · 새 탭에서 열림','External site · opens in a new tab')}</span></div></article></section>`;
}
async function render() {
  const token = ++renderToken;
  if (typeof cleanup === 'function') { try { cleanup(); } catch (error) { console.error('Game cleanup failed', error); } }
  cleanup = null;
  document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang;
  toggle.value = lang;
  toggle.setAttribute('aria-label', lang === 'ko' ? '언어 선택' : lang === 'zh' ? '选择语言' : 'Choose language');
  const match = location.hash.match(/^#\/games\/([a-z0-9-]+)\/?$/);
  const game = match && games.find(item => item.id === match[1]);
  if (!game) { showHome(); return; }
  setRecent(game.id);
  app.innerHTML = `<div class="game-page"><link rel="stylesheet" href="./games/${game.id}/style.css"><a href="#/" class="back-link">← ${t('전체 게임','ALL GAMES')}</a><div class="game-page-heading"><div><div class="eyebrow">GAME ${game.number} <span class="count">/ ${escapeText(t(game.levelKo,game.levelEn))}</span></div><h1>${escapeText(t(game.ko,game.en))}</h1><p>${escapeText(t(game.descKo,game.descEn))}</p></div><span class="game-page-icon ${game.color}" aria-hidden="true">${game.icon}</span></div><div id="game-root" class="game-root" aria-live="off"><p>${t('게임을 불러오는 중입니다…','Loading game…')}</p></div></div>`;
  const gameRoot = document.querySelector('#game-root');
  try {
    const module = await import(`./games/${game.id}/index.js`);
    if (token !== renderToken) return;
    const stop = await module.mount(gameRoot, {lang, t, getBest, setBest, onHome:()=>{ location.hash = '#/'; }});
    if (token !== renderToken) { if (typeof stop === 'function') stop(); return; }
    cleanup = typeof stop === 'function' ? stop : null;
  } catch (error) {
    if (token !== renderToken) return;
    console.error('Game loading failed:', error);
    gameRoot.innerHTML = `<div class="game-error"><h2>${t('게임을 불러오지 못했어요','Could not load this game')}</h2><p>${t('잠시 후 다시 시도해 주세요.','Please try again in a moment.')}</p><a href="#/">${t('전체 게임으로 돌아가기','Back to all games')}</a></div>`;
  }
}
window.addEventListener('hashchange', render);
toggle.addEventListener('change', () => { lang = toggle.value; setLanguage(lang); render(); });
render();
