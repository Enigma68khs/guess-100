const KEY = 'multigame.breakout.sound';
const SOUNDS = Object.freeze({ wall: [280, 0.055], paddle: [440, 0.075], brick: [660, 0.07] });

/** Short synthesized effects only. Audio is created lazily from a user gesture. */
export function createSound({ AudioContextClass, storage } = {}) {
  let enabled = true, context = null, master = null, disposed = false;
  try { enabled = storage?.getItem(KEY) !== 'off'; } catch {}
  function unlock() {
    if (!enabled || disposed || !AudioContextClass) return;
    try {
      if (!context) {
        context = new AudioContextClass();
        master = context.createGain(); master.gain.value = 0.11; master.connect(context.destination);
      }
      if (context.state === 'suspended') context.resume().catch(() => {});
    } catch { context = null; master = null; }
  }
  function setEnabled(next) {
    enabled = Boolean(next);
    try { storage?.setItem(KEY, enabled ? 'on' : 'off'); } catch {}
    if (master) master.gain.value = enabled ? 0.11 : 0;
  }
  function play(kind) {
    if (!enabled || disposed || !context || !master || !SOUNDS[kind] || context.state !== 'running') return;
    try {
      const [frequency, duration] = SOUNDS[kind], now = context.currentTime;
      const oscillator = context.createOscillator(), envelope = context.createGain();
      oscillator.type = 'sine'; oscillator.frequency.value = frequency;
      envelope.gain.setValueAtTime(0.001, now);
      envelope.gain.exponentialRampToValueAtTime(0.75, now + 0.005);
      envelope.gain.exponentialRampToValueAtTime(0.001, now + duration);
      oscillator.connect(envelope); envelope.connect(master);
      oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
      oscillator.start(now); oscillator.stop(now + duration + 0.005);
    } catch { /* Sound is optional and must not interrupt play. */ }
  }
  function dispose() {
    disposed = true;
    if (master) { try { master.gain.value = 0; master.disconnect(); } catch {} }
    if (context && context.state !== 'closed') { try { const closing = context.close(); closing?.catch(() => {}); } catch {} }
    context = null; master = null;
  }
  return { get enabled() { return enabled; }, get supported() { return Boolean(AudioContextClass); }, unlock, setEnabled, play, dispose };
}
