import { STORAGE_PREFIX } from '../../data/site';
import { readStorage, writeStorage } from '../../utils/addons/storage';

const SOUND_KEY = 'sound';

export type SoundName = 'click' | 'dice' | 'deal' | 'win' | 'place' | 'capture' | 'score' | 'flip';

export function soundEnabled(): boolean {
  return readStorage(STORAGE_PREFIX, SOUND_KEY) !== 'off';
}

export function setSoundEnabled(on: boolean): void {
  writeStorage(STORAGE_PREFIX, SOUND_KEY, on ? 'on' : 'off');
  document.dispatchEvent(new CustomEvent('playgic-sound', { detail: on }));
}

let audio: AudioContext | null = null;

function context(): AudioContext | null {
  if (!soundEnabled()) return null;
  const Ctx = window.AudioContext;
  if (!Ctx) return null;
  if (!audio) audio = new Ctx();
  if (audio.state === 'suspended') void audio.resume();
  return audio;
}

function tone(ac: AudioContext, freq: number, start: number, duration: number, type: OscillatorType, gain: number): void {
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(amp);
  amp.connect(ac.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function noise(ac: AudioContext, start: number, duration: number, gain: number): void {
  const length = Math.max(1, Math.floor(ac.sampleRate * duration));
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < length; index += 1) data[index] = Math.random() * 2 - 1;
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1400;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.001, start + duration);
  source.connect(filter);
  filter.connect(amp);
  amp.connect(ac.destination);
  source.start(start);
  source.stop(start + duration + 0.02);
}

export function playSound(name: SoundName): void {
  const ac = context();
  if (!ac) return;
  const now = ac.currentTime + 0.01;
  if (name === 'click') {
    tone(ac, 680, now, 0.045, 'square', 0.035);
    return;
  }
  if (name === 'dice') {
    noise(ac, now, 0.22, 0.1);
    tone(ac, 220, now, 0.12, 'triangle', 0.04);
    tone(ac, 140, now + 0.08, 0.14, 'triangle', 0.03);
    noise(ac, now + 0.52, 0.05, 0.07);
    tone(ac, 168, now + 0.52, 0.09, 'triangle', 0.05);
    return;
  }
  if (name === 'deal') {
    tone(ac, 520, now, 0.07, 'sine', 0.05);
    tone(ac, 790, now + 0.06, 0.09, 'sine', 0.04);
    return;
  }
  if (name === 'place') {
    noise(ac, now, 0.04, 0.05);
    tone(ac, 196, now, 0.07, 'triangle', 0.06);
    tone(ac, 140, now + 0.03, 0.08, 'sine', 0.03);
    return;
  }
  if (name === 'capture') {
    tone(ac, 620, now, 0.06, 'triangle', 0.05);
    tone(ac, 880, now + 0.06, 0.08, 'triangle', 0.045);
    noise(ac, now + 0.04, 0.05, 0.04);
    return;
  }
  if (name === 'score') {
    tone(ac, 784, now, 0.07, 'sine', 0.045);
    tone(ac, 1174, now + 0.06, 0.12, 'sine', 0.04);
    return;
  }
  if (name === 'flip') {
    noise(ac, now, 0.05, 0.04);
    tone(ac, 440, now, 0.05, 'sine', 0.03);
    tone(ac, 660, now + 0.05, 0.08, 'triangle', 0.04);
    return;
  }
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, index) => {
    tone(ac, freq, now + index * 0.11, 0.22, 'triangle', 0.06);
  });
}
