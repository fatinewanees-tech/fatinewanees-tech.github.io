// Background music generated in the browser with the Web Audio API (no audio files, no copyright issues).
// Each track is a chord progression plus a few simple voices, scheduled with a small look-ahead sequencer.
(function () {
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  const N = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71 };
  const chord = (root, ...iv) => iv.map(i => N[root] + i);

  const TRACKS = {
    lofi: {
      name: "Lo-fi chill", bpm: 72,
      chords: [chord("D", 0, 3, 7, 10), chord("G", -12, 4, 7, 10), chord("C", 0, 4, 7, 11), chord("A", -12, 3, 7, 10)],
      pad: { type: "triangle", cutoff: 1400, gain: 0.07, attack: 0.02, release: 1.6, every: 16, strum: true },
      bass: { type: "sine", gain: 0.16, steps: [0, 10] },
      melody: { type: "sine", gain: 0.05, density: 0.3 },
      drums: { kick: [0, 7, 10], hat: [2, 6, 10, 14], snare: [4, 12], gain: 0.5 },
    },
    ambient: {
      name: "Ambient pads", bpm: 50,
      chords: [chord("C", 0, 4, 7, 11, 14), chord("F", -12, 4, 7, 11), chord("A", -12, 3, 7, 10, 14), chord("G", -12, 5, 7, 10)],
      pad: { type: "sine", cutoff: 2200, gain: 0.06, attack: 1.8, release: 3.5, every: 16 },
      bass: { type: "sine", gain: 0.1, steps: [0] },
      melody: { type: "sine", gain: 0.035, density: 0.12 },
      drums: null,
    },
    synthwave: {
      name: "Synthwave", bpm: 100,
      chords: [chord("A", -12, 3, 7), chord("F", -12, 4, 7), chord("C", 0, 4, 7), chord("G", -12, 4, 7)],
      pad: { type: "sawtooth", cutoff: 900, gain: 0.035, attack: 0.3, release: 1.2, every: 16 },
      arp: { type: "square", cutoff: 1800, gain: 0.03 },
      bass: { type: "sawtooth", gain: 0.07, steps: [0, 2, 4, 6, 8, 10, 12, 14], cutoff: 500 },
      drums: { kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], snare: [4, 12], gain: 0.55 },
    },
  };

  let ctx, master, timer, step = 0, nextTime = 0, track = TRACKS.lofi, volume = 0.5, playing = false, noiseBuf;

  function init() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ctx.createDynamicsCompressor();
    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(comp).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function tone(freq, t, dur, { type = "sine", gain = 0.1, attack = 0.01, release = 0.3, cutoff = 4000 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = freq; f.type = "lowpass"; f.frequency.value = cutoff;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.setValueAtTime(gain, t + Math.max(attack, dur));
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack, dur) + release);
    o.connect(f).connect(g).connect(master);
    o.start(t); o.stop(t + Math.max(attack, dur) + release + 0.05);
  }

  function noise(t, dur, gain, hp) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    s.buffer = noiseBuf; f.type = "highpass"; f.frequency.value = hp;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur + 0.02);
  }

  function kick(t, gain) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.15);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(g).connect(master); o.start(t); o.stop(t + 0.4);
  }

  function playStep(s, t) {
    const sixteenth = 60 / track.bpm / 4;
    const bar = Math.floor(s / 16) % track.chords.length, pos = s % 16;
    const notes = track.chords[bar];
    const p = track.pad;
    if (pos % p.every === 0) {
      notes.forEach((n, i) => tone(midi(n), t + (p.strum ? i * 0.03 : 0), sixteenth * p.every * 0.9,
        { type: p.type, gain: p.gain, attack: p.attack, release: p.release, cutoff: p.cutoff }));
    }
    if (track.bass && track.bass.steps.includes(pos)) {
      tone(midi(notes[0] - 12), t, sixteenth * 1.6, { type: track.bass.type, gain: track.bass.gain, cutoff: track.bass.cutoff || 800, release: 0.2 });
    }
    if (track.arp) {
      const n = notes[pos % notes.length] + (pos >= 8 ? 12 : 0);
      tone(midi(n + 12), t, sixteenth * 0.7, { type: track.arp.type, gain: track.arp.gain, cutoff: track.arp.cutoff, release: 0.1 });
    }
    if (track.melody && pos % 2 === 0 && Math.random() < track.melody.density) {
      const n = notes[Math.floor(Math.random() * notes.length)] + 12;
      tone(midi(n), t, sixteenth * 2, { type: track.melody.type, gain: track.melody.gain, release: 1.2 });
    }
    const d = track.drums;
    if (d) {
      if (d.kick.includes(pos)) kick(t, 0.5 * d.gain);
      if (d.snare.includes(pos)) noise(t, 0.18, 0.18 * d.gain, 1500);
      if (d.hat.includes(pos)) noise(t, 0.05, 0.08 * d.gain, 7000);
    }
  }

  function scheduler() {
    const sixteenth = 60 / track.bpm / 4;
    while (nextTime < ctx.currentTime + 0.12) {
      playStep(step, nextTime);
      nextTime += sixteenth;
      // gentle swing for lo-fi
      if (track === TRACKS.lofi && step % 2 === 0) nextTime += sixteenth * 0.12; else if (track === TRACKS.lofi) nextTime -= sixteenth * 0.12;
      step++;
    }
  }

  window.SiteMusic = {
    tracks: Object.fromEntries(Object.entries(TRACKS).map(([k, v]) => [k, v.name])),
    get playing() { return playing; },
    play() {
      init();
      ctx.resume();
      if (playing) return;
      playing = true; step = 0; nextTime = ctx.currentTime + 0.05;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(0, ctx.currentTime);
      master.gain.linearRampToValueAtTime(volume, ctx.currentTime + 1.5);
      timer = setInterval(scheduler, 25);
    },
    stop() {
      if (!playing) return;
      playing = false; clearInterval(timer);
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
    },
    setTrack(key) { if (TRACKS[key]) { track = TRACKS[key]; step = 0; } },
    setVolume(v) { volume = v; if (master && playing) master.gain.setTargetAtTime(v, ctx.currentTime, 0.1); },
  };
})();
