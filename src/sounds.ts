/* A short sound and a vibration when a new part of the round begins, because in a voice chat nobody
   looks at the screen all the time. The sounds are calculated, so there are no files to load. */
import type { Phase } from './messages.ts';
import { load, save } from './store.ts';

/* Frequencies in hertz, one after the other */
const TUNES: Partial<Record<Phase, number[]>> = {
  roles: [392, 523],
  night: [440, 330, 220],
  claims: [523, 659, 784],
  meeting: [659, 659],
  verdict: [330, 247],
  over: [523, 659, 784, 1047],
};
const STEP = 0.16;
const LOUDNESS = 0.2;

/* The types say that every browser has all of this, or do not know it yet */
const device = navigator as Partial<Pick<Navigator, 'vibrate' | 'userActivation'>> & {
  audioSession?: { type: string };
};

let audio: AudioContext | undefined;

export const soundOn = () => load('sound') !== false;

export function toggleSound() {
  save('sound', !soundOn());
  signal('claims');
}

/* Browsers only allow sound after the first input, and phones may pause it again later */
export function prepareSound() {
  const wake = () => {
    try {
      /* Goes together with a voice chat or music, and stays quiet while an iPhone is muted */
      if (device.audioSession) device.audioSession.type = 'ambient';
      audio ??= new AudioContext();
      if (audio.state !== 'running') audio.resume().catch(() => {});
    } catch {}
  };
  addEventListener('click', wake, true);
  addEventListener('keydown', wake, true);
}

export function signal(phase: Phase) {
  const tune = TUNES[phase];
  if (!tune || !soundOn()) return;
  /* Before the first input, the browser would only complain. Not every browser can vibrate. */
  if (device.userActivation?.hasBeenActive) device.vibrate?.(tune.length > 2 ? [90, 60, 90] : 120);
  if (audio?.state !== 'running') return;
  for (const [i, frequency] of tune.entries()) {
    const start = audio.currentTime + i * STEP;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.type = 'triangle';
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(LOUDNESS, start + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.001, start + STEP * 2.5);
    tone.connect(volume).connect(audio.destination);
    tone.start(start);
    tone.stop(start + STEP * 2.5);
  }
}
