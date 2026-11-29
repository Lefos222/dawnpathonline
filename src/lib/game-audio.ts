type AudioLevels = { audio: boolean; master: number; music: number; effects: number };
let context: AudioContext | undefined;
let ambience: GainNode | undefined;
let levels: AudioLevels = { audio: true, master: 60, music: 35, effects: 60 };
export function setAudioLevels(next: AudioLevels) {
  levels = next;
  if (ambience && context) ambience.gain.setTargetAtTime(next.audio ? next.master * next.music / 1000000 : 0,context.currentTime,.4);
}
export function playGameSound(kind: 'click' | 'reward' | 'error' | 'battle', location = 'The Inn') {
  if (!levels.audio) return;
  context ??= new AudioContext();
  void context.resume();
  if (!ambience) {
    ambience = context.createGain(); ambience.gain.value = levels.master*levels.music/1000000; ambience.connect(context.destination);
    for (const hz of [55,82.41,110.12]) {
      const oscillator=context.createOscillator(); const gain=context.createGain(); oscillator.type='sine'; oscillator.frequency.value=hz; gain.gain.value=.25; oscillator.connect(gain); gain.connect(ambience); oscillator.start();
      const lfo=context.createOscillator(); const modulation=context.createGain(); lfo.frequency.value=.07+hz/3000; modulation.gain.value=.12; lfo.connect(modulation); modulation.connect(gain.gain); lfo.start();
    }
  }
  const frequencies = kind==='reward' ? [261.63,329.63,392] : kind==='error' ? [110,92] : kind==='battle' ? [82,164,55] : [location==='The Inn' ? 220 : 196];
  frequencies.forEach((hz,i)=>{
    if (!context) return;
    const oscillator=context.createOscillator(); const gain=context.createGain(); const start=context.currentTime+i*.09;
    oscillator.type=kind==='battle'?'triangle':'sine'; oscillator.frequency.setValueAtTime(hz,start); gain.gain.setValueAtTime(0,start); gain.gain.linearRampToValueAtTime(levels.master*levels.effects/120000,start+.008); gain.gain.exponentialRampToValueAtTime(.0001,start+.25); oscillator.connect(gain);gain.connect(context.destination);oscillator.start(start);oscillator.stop(start+.28);
  });
}