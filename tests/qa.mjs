// Dependency-free checks of the actual shared storage and Snake modules.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const moduleFromFile = async path => import('data:text/javascript;base64,' + (await readFile(new URL(path, import.meta.url))).toString('base64'));
const store = new Map([['guess100.best', '4']]);
globalThis.localStorage = {getItem: key => store.has(key) ? store.get(key) : null, setItem: (key, value) => store.set(key, String(value))};
const shared = await moduleFromFile('../common.js');
assert.equal(shared.getBest('number-guess'), 4, 'legacy record should migrate');
assert.equal(store.get('multigame.best.number-guess'), '4');
assert.equal(shared.setBest('number-guess', 6, 'low'), false);
assert.equal(shared.setBest('number-guess', 3, 'low'), true);
assert.equal(shared.getBest('number-guess'), 3);
assert.equal(shared.setBest('snake', 0), true);
assert.equal(shared.setBest('snake', 7), true);
assert.equal(shared.setBest('snake', 2), false);
shared.setRecent('snake'); assert.equal(shared.getRecent(), 'snake');
shared.setLanguage('en'); assert.equal(shared.getLanguage(), 'en');
globalThis.localStorage = {getItem(){throw Error('blocked')}, setItem(){throw Error('blocked')}};
assert.equal(shared.getBest('snake'), null);
assert.equal(shared.setBest('snake', 8), false);
console.log('PASS: storage migration, high/low records, preferences, blocked storage');

class Element {
  constructor() { this.listeners = new Map(); this.dataset = {}; this.textContent = ''; this.innerHTML = ''; }
  addEventListener(type, fn) { this.listeners.set(type, fn); }
  removeEventListener(type, fn) { if (this.listeners.get(type) === fn) this.listeners.delete(type); }
  fire(type, event) { this.listeners.get(type)?.(event); }
  closest() { return this; }
}
const nodes = new Map(['[data-board]','[data-score]','[data-best]','[data-status]','[data-action="start"]'].map(s => [s, new Element()]));
const root = new Element();
root.querySelector = selector => nodes.get(selector);
root.contains = () => true;
const documentMock = new Element(); documentMock.body = {};
globalThis.document = documentMock;
let tick = null, clearCount = 0;
const originalSetInterval = globalThis.setInterval, originalClearInterval = globalThis.clearInterval;
globalThis.setInterval = fn => { tick = fn; return 1; };
globalThis.clearInterval = () => { tick = null; clearCount++; };
const originalRandom = Math.random; Math.random = () => 0;
const {mount} = await moduleFromFile('../games/snake/index.js');
const bests = new Map();
const cleanup = mount(root, {t:(ko,en)=>en, getBest:id=>bests.get(id) ?? null, setBest:(id,value)=>bests.set(id,value), onHome(){}});
const click = dataset => root.fire('click', {target: Object.assign(new Element(), {dataset})});
click({action:'start'});
assert.ok(tick, 'start schedules the game loop');
for (let i = 0; i < 8; i++) tick?.();
assert.match(nodes.get('[data-status]').textContent, /Game over/, 'wall collision ends game');
assert.equal(tick, null, 'game over stops interval');
click({action:'restart'}); assert.ok(tick, 'restart starts the game');
click({action:'start'}); assert.equal(tick, null, 'pause stops interval');
click({action:'start'}); assert.ok(tick, 'resume starts interval');
cleanup(); assert.equal(tick, null, 'cleanup stops timer');
assert.equal(documentMock.listeners.has('keydown'), false, 'cleanup removes keyboard listener');
assert.ok(clearCount >= 3);
Math.random = originalRandom; globalThis.setInterval = originalSetInterval; globalThis.clearInterval = originalClearInterval;
console.log('PASS: Snake start, wall collision, restart, pause/resume and cleanup');

// Tic-tac-toe runs against a minimal DOM and deterministic timeout scheduler.
class Button extends Element { constructor(){ super(); this.disabled = false; this.className = ''; this.attrs = {}; } setAttribute(k,v){this.attrs[k]=v;} click(){ if (!this.disabled) this.fire('click', {}); } }
class Board extends Element { constructor(){super();this.children=[];} set innerHTML(value){this._html=value;this.children=[];} get innerHTML(){return this._html;} append(child){this.children.push(child);} }
const tttBoard = new Board(), tttStatus = new Element(), tttStreak = new Element(), tttBest = new Element(), tttBack = new Element(), tttReset = new Element();
const tttNodes = new Map([['[data-board]',tttBoard],['[data-status]',tttStatus],['[data-streak]',tttStreak],['[data-best]',tttBest],['.ttt-back',tttBack],['.ttt-reset',tttReset]]);
const tttRoot = new Element(); tttRoot.querySelector = key => tttNodes.get(key);
globalThis.document = {createElement:()=>new Button()};
let pending = null;
const originalSetTimeout = globalThis.setTimeout, originalClearTimeout = globalThis.clearTimeout;
globalThis.setTimeout = fn => {pending=fn; return 1};
globalThis.clearTimeout = () => {pending=null};
const {mount:mountTtt} = await moduleFromFile('../games/tic-tac-toe/index.js');
const disposeTtt = mountTtt(tttRoot,{t:(ko,en)=>en,getBest:()=>null,setBest:()=>true,onHome(){}});
assert.equal(tttBoard.children.length,9);
tttBoard.children[0].click(); assert.match(tttStatus.textContent,/thinking/); assert.ok(pending);
tttReset.fire('click',{}); assert.equal(pending,null,'reset cancels computer move');
assert.ok(tttBoard.children.every(cell => !cell.disabled),'reset empties board');
for (let i=0;i<5;i++) {
  const available = tttBoard.children.find(cell => !cell.disabled);
  if (!available) break;
  available.click();
  if (pending) { const fn=pending; pending=null; fn(); }
}
assert.match(tttStatus.textContent,/won|wins|draw/i,'game terminates with a result');
disposeTtt(); assert.equal(pending,null);
globalThis.setTimeout = originalSetTimeout; globalThis.clearTimeout = originalClearTimeout;
console.log('PASS: Tic-Tac-Toe computer turn, restart cancellation and terminal result');

class GameElement extends Element {
  constructor(){super();this.value='';this.disabled=false;this.children=[];this.classList={toggle(){}};}
  replaceChildren(){this.children=[];}
  append(child){this.children.push(child);}
  prepend(child){this.children.unshift(child);}
  remove(){this.removed=true;}
  focus(){}
  querySelector(selector){return selector === '.ng-empty' ? this.children.find(c=>c.className === 'ng-empty' && !c.removed) ?? null : null;}
}
const guessSelectors = ['#ng-input','.ng-form button','.ng-history','.ng-feedback','.ng-attempts','.ng-best','.ng-message','.ng-hint','.ng-form','.ng-restart','.ng-home'];
const guessNodes = new Map(guessSelectors.map(selector=>[selector,new GameElement()]));
const guessRoot = new GameElement(); guessRoot.querySelector = selector=>guessNodes.get(selector);
globalThis.document = {createElement:()=>new GameElement()};
const guessRandom = Math.random; Math.random = () => .49;
const {mount:mountGuess} = await import('../games/number-guess/index.js');
let guessBest = null;
const disposeGuess = mountGuess(guessRoot,{t:(ko,en)=>en,getBest:()=>guessBest,setBest:(id,value)=>{guessBest=value},onHome(){}});
const guessInput=guessNodes.get('#ng-input'), guessForm=guessNodes.get('.ng-form');
const submitGuess = value => {guessInput.value=String(value); guessForm.fire('submit',{preventDefault(){}});};
submitGuess(0); assert.equal(guessNodes.get('.ng-attempts').textContent,'0');
submitGuess(49); assert.match(guessNodes.get('.ng-message').textContent,/UP/);
submitGuess(51); assert.match(guessNodes.get('.ng-message').textContent,/DOWN/);
submitGuess(50); assert.match(guessNodes.get('.ng-message').textContent,/Correct/);
assert.equal(guessBest,3); assert.equal(guessInput.disabled,true);
guessNodes.get('.ng-restart').fire('click',{}); assert.equal(guessNodes.get('.ng-attempts').textContent,'0'); assert.equal(guessInput.disabled,false);
disposeGuess(); Math.random = guessRandom;
console.log('PASS: Number Guess validation, UP/DOWN, win, record and restart');

const {moveTiles,movesAvailable} = await import('../games/2048/index.js');
let sample = [2,2,2,2,0,0,0,0,0,0,0,0,0,0,0,0];
let move = moveTiles(sample,'left');
assert.deepEqual(move.board.slice(0,4),[4,4,0,0], 'each tile merges only once');
assert.equal(move.points,8); assert.equal(move.changed,true);
assert.deepEqual(sample.slice(0,4),[2,2,2,2], 'source board stays immutable');
move = moveTiles(sample,'right'); assert.deepEqual(move.board.slice(0,4),[0,0,4,4]);
const column=[2,0,0,0,2,0,0,0,4,0,0,0,4,0,0,0];
assert.deepEqual(moveTiles(column,'up').board.filter((_,i)=>i%4===0),[4,8,0,0]);
const stuck=[2,4,2,4,4,2,4,2,2,4,2,4,4,2,4,2];
assert.equal(movesAvailable(stuck),false);
assert.equal(movesAvailable(stuck.map((v,i)=>i===15?0:v)),true);
assert.equal(movesAvailable([2,2,...stuck.slice(2)]),true);
console.log('PASS: 2048 merges, direction, scoring, immutability and game-over detection');

const rtSelectors=['.rt-pad','.rt-message','.rt-hint','.rt-status','.rt-round','.rt-average','.rt-best','.rt-history','.rt-restart','.rt-home'];
const rtNodes = new Map(rtSelectors.map(selector=>[selector,new GameElement()]));
const rtRoot = new GameElement(); rtRoot.querySelector = selector=>rtNodes.get(selector);
globalThis.document = {createElement:()=>new GameElement()};
let rtTimer=null, now=1000, rtBest=null;
const savedPerformance=globalThis.performance, savedSetTimeout=globalThis.setTimeout, savedClearTimeout=globalThis.clearTimeout;
globalThis.performance={now:()=>now};
globalThis.setTimeout=fn=>{rtTimer=fn;return 1}; globalThis.clearTimeout=()=>{rtTimer=null};
const {mount:mountReaction}=await import('../games/reaction-time/index.js');
const rtDispose=mountReaction(rtRoot,{t:(ko,en)=>en,getBest:()=>rtBest,setBest:(id,value)=>{rtBest=value;return true},onHome(){}});
const rtClick=()=>rtNodes.get('.rt-pad').fire('click',{});
rtClick(); assert.ok(rtTimer,'first click starts waiting'); rtClick();
assert.equal(rtTimer,null,'early click cancels timer'); assert.match(rtNodes.get('.rt-message').textContent,/Too soon/);
assert.equal(rtNodes.get('.rt-round').textContent,'0 / 5','early click must not consume trial');
for(let i=1;i<=5;i++) {
  rtClick(); assert.ok(rtTimer); const fn=rtTimer;rtTimer=null;fn(); now+=i*100;rtClick();
}
assert.equal(rtNodes.get('.rt-average').textContent,'300 ms');
assert.equal(rtBest,300); assert.equal(rtNodes.get('.rt-pad').disabled,true);
rtNodes.get('.rt-restart').fire('click',{});rtClick();assert.ok(rtTimer);rtDispose();assert.equal(rtTimer,null,'cleanup cancels waiting timer');
globalThis.performance=savedPerformance;globalThis.setTimeout=savedSetTimeout;globalThis.clearTimeout=savedClearTimeout;
console.log('PASS: Reaction Time early click, five-trial average, best and cleanup');

class MoleElement extends GameElement {
  constructor(){ super(); this.classes=new Set();this.attrs={};this.classList={add:c=>this.classes.add(c),remove:c=>this.classes.delete(c)}; }
  setAttribute(k,v){this.attrs[k]=v;}
}
const moleHoles=Array.from({length:9},(_,i)=>Object.assign(new MoleElement(),{dataset:{hole:String(i)}}));
const moleSelectors=['[data-score]','[data-time]','[data-best]','#mole-difficulty','.mole-start','.mole-status','.mole-back','.mole-board'];
const moleNodes=new Map(moleSelectors.map(s=>[s,new MoleElement()]));moleNodes.get('#mole-difficulty').value='normal';
const moleRoot=new MoleElement();moleRoot.querySelector=s=>moleNodes.get(s);moleRoot.querySelectorAll=s=>s==='[data-hole]'?moleHoles:[];
let moleNow=0,moleTimeout=null,moleInterval=null,moleBest=null;
const moleSavedPerformance=globalThis.performance,moleSavedTimeout=globalThis.setTimeout,moleSavedClearTimeout=globalThis.clearTimeout,moleSavedInterval=globalThis.setInterval,moleSavedClearInterval=globalThis.clearInterval;
globalThis.performance={now:()=>moleNow};globalThis.setTimeout=fn=>{moleTimeout=fn;return 1};globalThis.clearTimeout=()=>{moleTimeout=null};
globalThis.setInterval=fn=>{moleInterval=fn;return 2};globalThis.clearInterval=()=>{moleInterval=null};
const {mount:mountMole}=await import('../games/whack-a-mole/index.js');
const moleDispose=mountMole(moleRoot,{t:(ko,en)=>en,getBest:()=>moleBest,setBest:(id,value)=>{moleBest=value;return true},onHome(){}});
moleNodes.get('.mole-start').fire('click',{});assert.ok(moleInterval);assert.equal(moleHoles.filter(h=>h.classes.has('is-active')).length,1);
let activeHole=moleHoles.find(h=>h.classes.has('is-active'));
moleNodes.get('.mole-board').fire('click',{target:activeHole});assert.equal(moleNodes.get('[data-score]').textContent,'1');
moleNodes.get('.mole-start').fire('click',{});assert.equal(moleNodes.get('[data-score]').textContent,'0','restart resets score');
activeHole=moleHoles.find(h=>h.classes.has('is-active'));moleNodes.get('.mole-board').fire('click',{target:activeHole});
moleNow=30001;moleInterval();assert.equal(moleNodes.get('[data-time]').textContent,'0');assert.equal(moleBest,1);assert.equal(moleInterval,null);assert.ok(moleHoles.every(h=>h.disabled));
moleNodes.get('.mole-start').fire('click',{});moleDispose();assert.equal(moleInterval,null);assert.equal(moleTimeout,null);
globalThis.performance=moleSavedPerformance;globalThis.setTimeout=moleSavedTimeout;globalThis.clearTimeout=moleSavedClearTimeout;globalThis.setInterval=moleSavedInterval;globalThis.clearInterval=moleSavedClearInterval;
console.log('PASS: Whack-a-Mole scoring, restart, 30-second finish, best and cleanup');

class MemoryElement extends GameElement {
  constructor(){super();this.classes=new Set();this.attrs={};this.classList={add:c=>this.classes.add(c),remove:c=>this.classes.delete(c)};this.firstElementChild={textContent:''};}
  setAttribute(k,v){this.attrs[k]=v;}
  contains(node){return this.children.includes(node);}
}
const memorySelectors=['.mm-board','[data-stat="attempts"]','[data-stat="time"]','[data-stat="best"]','.mm-status'];
const memoryNodes=new Map(memorySelectors.map(s=>[s,new MemoryElement()]));
const memoryRoot=new MemoryElement();memoryRoot.querySelector=s=>memoryNodes.get(s);memoryRoot.contains=()=>true;
globalThis.document={createElement:()=>new MemoryElement()};
let memInterval=null,memTimeout=null,memBest=null;
const memSavedSetInterval=globalThis.setInterval,memSavedClearInterval=globalThis.clearInterval,memSavedSetTimeout=globalThis.setTimeout,memSavedClearTimeout=globalThis.clearTimeout,memSavedRandom=Math.random;
globalThis.setInterval=fn=>{memInterval=fn;return 1};globalThis.clearInterval=()=>{memInterval=null};globalThis.setTimeout=fn=>{memTimeout=fn;return 2};globalThis.clearTimeout=()=>{memTimeout=null};Math.random=()=>0;
const {mount:mountMemory}=await import('../games/memory-match/index.js');
const disposeMemory=mountMemory(memoryRoot,{t:(ko,en)=>en,getBest:()=>memBest,setBest:(id,value)=>{memBest=value;return true},onHome(){}});
const memBoard=memoryNodes.get('.mm-board');assert.equal(memBoard.children.length,16);
const knownDeck=['🐙','🦊','🍀','🚀','🌙','🍓','🎲','⭐','🐙','🦊','🍀','🚀','🌙','🍓','🎲','⭐'];
for(let i=knownDeck.length-1;i>0;i--)[knownDeck[i],knownDeck[0]]=[knownDeck[0],knownDeck[i]];
// Event delegation inspects both selectors; each mock returns itself only for its real class.
const memClick=i=>{const card=memBoard.children[i];card.closest=selector=>selector==='.mm-card'?card:null;memoryRoot.fire('click',{target:card});};
const first=0, mismatch=knownDeck.findIndex(v=>v!==knownDeck[first]);memClick(first);memClick(mismatch);
assert.ok(memTimeout,'mismatch schedules conceal');memTimeout();assert.equal(memBoard.children[first].firstElementChild.textContent,'✦');
for(const symbol of new Set(knownDeck)){const pair=knownDeck.map((v,i)=>v===symbol?i:-1).filter(i=>i>=0);memClick(pair[0]);memClick(pair[1]);}
assert.match(memoryNodes.get('.mm-status').textContent,/Complete/);assert.equal(memBest,9);assert.equal(memInterval,null);assert.ok(memBoard.children.every(c=>c.disabled));
disposeMemory();assert.equal(memoryRoot.listeners.has('click'),false);
globalThis.setInterval=memSavedSetInterval;globalThis.clearInterval=memSavedClearInterval;globalThis.setTimeout=memSavedSetTimeout;globalThis.clearTimeout=memSavedClearTimeout;Math.random=memSavedRandom;
console.log('PASS: Memory Match mismatch conceal, all pairs, best and cleanup');
