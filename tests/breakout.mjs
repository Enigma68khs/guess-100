import assert from 'node:assert/strict';
import {mount} from '../games/breakout/index.js';

class Target {
  constructor(){this.handlers=new Map();this.dataset={};this.textContent='';}
  addEventListener(type,fn,options={}){
    const entries=this.handlers.get(type) || [];
    entries.push(fn);this.handlers.set(type,entries);
    options.signal?.addEventListener('abort',()=>{this.handlers.set(type,(this.handlers.get(type)||[]).filter(x=>x!==fn));},{once:true});
  }
  fire(type,event={}){for(const fn of this.handlers.get(type)||[])fn(event);}
  count(){return [...this.handlers.values()].reduce((n,a)=>n+a.length,0);}
  setAttribute(key,value){this[key]=value;}
  closest(selector){return selector==='button'?this:null;}
}
const rects=[];
const pen={clearRect(){},fillRect(...rect){rects.push(rect)},beginPath(){},arc(){},fill(){}};
const canvas=new Target();canvas.getContext=()=>pen;canvas.getBoundingClientRect=()=>({left:0,width:480});canvas.setPointerCapture=()=>{};
const nodes=new Map([['.breakout-board',canvas],['[data-score]',new Target()],['[data-best]',new Target()],['[data-left]',new Target()],['.breakout-status',new Target()],['[data-action="start"]',new Target()],['[data-action="sound"]',new Target()]]);
const root=new Target();root.querySelector=key=>nodes.get(key);root.contains=()=>true;
const doc=new Target(), win=new Target();globalThis.document=doc;globalThis.window=win;
let next=1;const frames=new Map();globalThis.requestAnimationFrame=fn=>{const id=next++;frames.set(id,fn);return id;};globalThis.cancelAnimationFrame=id=>frames.delete(id);
const ctx={t:(_ko,en)=>en,getBest:()=>null,setBest:()=>true,onHome(){}};
const cleanup=mount(root,ctx);
const paddle=()=>rects.filter(r=>r[2]===90&&r[3]===12).at(-1)[0];
const button=(kind,value)=>Object.assign(new Target(),{dataset:{[kind]:value}});
const click=(kind,value)=>root.fire('click',{target:button(kind,value)});
assert.equal(nodes.get('[data-left]').textContent,'32');
assert.equal(nodes.get('[data-action="sound"]').disabled,true,'unsupported audio leaves game playable and disables sound control');
assert.equal(paddle(),195);
canvas.fire('pointerdown',{pointerId:5,clientX:0});assert.equal(paddle(),0,'touch/pointer positions paddle');
canvas.fire('pointermove',{pointerId:5,clientX:480});assert.equal(paddle(),390,'drag moves and clamps paddle');
canvas.fire('pointerup',{pointerId:5});canvas.fire('pointermove',{pointerId:5,clientX:0});assert.equal(paddle(),390,'released pointer cannot move paddle');
click('action','start');assert.equal(frames.size,1,'start schedules one frame');
const runFrame=time=>{const [id,fn]=frames.entries().next().value;frames.delete(id);fn(time);};
let prevented=false;doc.fire('keydown',{key:'ArrowLeft',target:{closest:()=>null},preventDefault(){prevented=true;}});runFrame(0);runFrame(50);
assert.equal(prevented,true);assert.ok(paddle()<390,'keyboard moves paddle');
click('action','start');assert.equal(frames.size,0,'pause cancels animation');assert.match(nodes.get('.breakout-status').textContent,/Paused/);
click('action','start');assert.equal(frames.size,1,'resume schedules animation');
win.fire('blur');assert.equal(frames.size,0,'blur pauses animation');
click('action','restart');assert.equal(nodes.get('[data-score]').textContent,'0');assert.equal(nodes.get('[data-left]').textContent,'32');
click('action','start');assert.equal(frames.size,1);
cleanup();assert.equal(frames.size,0,'cleanup cancels animation');assert.equal(root.count(),0);assert.equal(canvas.count(),0);assert.equal(doc.count(),0);assert.equal(win.count(),0);
console.log('PASS: Breakout keyboard, pointer drag, pause, restart, blur and cleanup (mock DOM)');

let opened=0,closed=0;
class AudioMock {
  constructor(){opened++;this.state='running';this.destination={};}
  createGain(){return {gain:{value:0},connect(){},disconnect(){}};}
  close(){closed++;this.state='closed';return Promise.resolve();}
}
const settings=new Map();
win.AudioContext=AudioMock;
win.localStorage={getItem:key=>settings.get(key)??null,setItem:(key,value)=>settings.set(key,value)};
const disposeAudioGame=mount(root,ctx);
const soundControl=nodes.get('[data-action="sound"]');
assert.equal(soundControl.disabled,false);assert.equal(soundControl.textContent,'Sound on');assert.equal(opened,0);
click('action','start');assert.equal(opened,1,'starting the game initializes audio on a user gesture');
click('action','sound');assert.equal(soundControl.textContent,'Sound off');assert.equal(soundControl['aria-pressed'],'false');assert.equal(settings.get('multigame.breakout.sound'),'off');
click('action','sound');assert.equal(soundControl.textContent,'Sound on');assert.equal(soundControl['aria-pressed'],'true');assert.equal(settings.get('multigame.breakout.sound'),'on');
disposeAudioGame();assert.equal(closed,1,'game cleanup closes its audio context');assert.equal(frames.size,0);
console.log('PASS: Breakout sound control, saved mute setting and audio cleanup (mock DOM)');
