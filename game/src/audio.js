// All sound in Ladder Rush is synthesised with WebAudio: no audio files, no network.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, start, dur, type = 'sine', vol = 0.12) {
    const ac = ensure();
    if (!ac || muted) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, ac.currentTime + start);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + start + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(ac.currentTime + start);
    osc.stop(ac.currentTime + start + dur + 0.02);
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    /** Wakes the audio context on the first user gesture. */
    unlock() {
      ensure();
    },
    click() {
      tone(660, 0, 0.06, 'square', 0.05);
    },
    valid(combo) {
      // A rising two-note ding; the pitch climbs with the combo.
      const base = 520 + Math.min(combo, 5) * 40;
      tone(base, 0, 0.09, 'sine', 0.12);
      tone(base * 1.5, 0.07, 0.12, 'sine', 0.1);
    },
    invalid() {
      tone(140, 0, 0.16, 'sawtooth', 0.07);
      tone(110, 0.05, 0.16, 'sawtooth', 0.06);
    },
    ladder() {
      // A little arpeggio for finishing a ladder.
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.16, 'triangle', 0.11));
    },
    hint() {
      tone(880, 0, 0.08, 'sine', 0.08);
      tone(1175, 0.07, 0.1, 'sine', 0.07);
    },
    tick() {
      tone(980, 0, 0.04, 'square', 0.04);
    },
    over() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.12, 0.2, 'triangle', 0.1));
    },
  };
}
