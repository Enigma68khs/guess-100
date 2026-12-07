import assert from 'node:assert/strict';
import {createSound} from '../games/breakout/sound.js';

class FakeGain {
  constructor(){ this.values=[]; this.disconnected=false; this.gain={value:0,setValueAtTime:(...v)=>this.values.push(v),exponentialRampToValueAtTime:(...v)=>this.values.push(v)}; }
  connect(destination){this.destination=destination;}
  disconnect(){this.disconnected=true;}
}
class FakeOscillator {
  constructor(){this.frequency={value:0};this.started=false;this.stopped=false;}
  connect(destination){this.destination=destination;}
  disconnect(){this.disconnected=true;}
  start(time){this.started=time;}
  stop(time){this.stopped=time;}
}
class FakeAudioContext {
  static instances=[];
  constructor(){this.state='suspended';this.currentTime=10;this.destination={};this.gains=[];this.oscillators=[];this.closed=0;this.resumed=0;FakeAudioContext.instances.push(this);}
  createGain(){const gain=new FakeGain();this.gains.push(gain);return gain;}
  createOscillator(){const osc=new FakeOscillator();this.oscillators.push(osc);return osc;}
  resume(){this.resumed++;this.state='running';return Promise.resolve();}
  close(){this.closed++;this.state='closed';return Promise.resolve();}
}
const values=new Map();const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
const effects=createSound({AudioContextClass:FakeAudioContext,storage});
assert.equal(effects.supported,true);assert.equal(effects.enabled,true);
effects.play('brick');assert.equal(FakeAudioContext.instances.length,0,'sound creation must wait for gesture');
effects.unlock();assert.equal(FakeAudioContext.instances.length,1);const audio=FakeAudioContext.instances[0];assert.equal(audio.resumed,1);assert.equal(audio.gains[0].gain.value,0.11);
effects.play('wall');effects.play('paddle');effects.play('brick');effects.play('unknown');
assert.deepEqual(audio.oscillators.map(o=>o.frequency.value),[280,440,660]);assert.equal(audio.oscillators.length,3);
for(const osc of audio.oscillators){assert.equal(osc.started,10);assert.ok(osc.stopped>10);osc.onended();assert.equal(osc.disconnected,true);assert.equal(osc.destination.disconnected,true);}
effects.setEnabled(false);assert.equal(values.get('multigame.breakout.sound'),'off');assert.equal(audio.gains[0].gain.value,0);
effects.play('brick');assert.equal(audio.oscillators.length,3,'mute suppresses audio');
effects.setEnabled(true);assert.equal(values.get('multigame.breakout.sound'),'on');assert.equal(audio.gains[0].gain.value,0.11);
effects.dispose();assert.equal(audio.closed,1);assert.equal(audio.gains[0].disconnected,true);effects.play('brick');effects.unlock();assert.equal(FakeAudioContext.instances.length,1,'dispose prevents reopening');
values.set('multigame.breakout.sound','off');const muted=createSound({AudioContextClass:FakeAudioContext,storage});assert.equal(muted.enabled,false);muted.unlock();assert.equal(FakeAudioContext.instances.length,1);muted.dispose();
const unsupported=createSound({storage});assert.equal(unsupported.supported,false);assert.doesNotThrow(()=>{unsupported.unlock();unsupported.play('brick');unsupported.setEnabled(false);unsupported.dispose();});
const blocked=createSound({AudioContextClass:FakeAudioContext,storage:{getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}}});assert.doesNotThrow(()=>{blocked.setEnabled(false);blocked.unlock();blocked.dispose();});
console.log('PASS: lazy audio, three sounds, mute/persistence, disabled API, storage failure and cleanup');
