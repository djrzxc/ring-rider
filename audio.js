window.RideAudio = class RideAudio {
  constructor() {
    this.muted = false;
    this.engine = null;
    this.context = null;
  }

  unlock() {
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    if (!AudioEngine) return;
    if (!this.context) {
      try {
        this.context = new AudioEngine({ latencyHint: 'interactive' });
      } catch {
        return;
      }
      const context = this.context;
      this.master = context.createGain();
      this.master.gain.value = this.muted || document.hidden ? 0 : 0.65;
      this.master.connect(context.destination);
      this.noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;
      document.addEventListener('visibilitychange', () => this.setMuted(this.muted));
    }
    if (this.context.state !== 'running') return this.context.resume().catch(() => {});
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (!this.context) return;
    const silent = this.muted || document.hidden;
    this.master.gain.setTargetAtTime(silent ? 0 : 0.65, this.context.currentTime, 0.006);
    if (silent) this.stopEngine();
  }

  voice(type, output) {
    const context = this.context;
    const volume = context.createGain();
    volume.gain.value = 0;
    volume.connect(output);
    if (type === 'noise') {
      const source = context.createBufferSource();
      source.buffer = this.noise;
      source.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 0.8;
      source.connect(filter).connect(volume);
      return { source, pitch: filter.frequency, gain: volume.gain };
    }
    const source = context.createOscillator();
    source.type = type;
    source.connect(volume);
    return { source, pitch: source.frequency, gain: volume.gain };
  }

  stopEngine() {
    if (!this.engine) return;
    const now = this.context.currentTime;
    for (const motor of this.engine) {
      motor.gain.setTargetAtTime(0, now, 0.016);
      motor.source.stop(now + 0.12);
    }
    this.engine = null;
  }

  update(speedFraction, boosting, racing) {
    if (!this.context || !racing || this.muted || document.hidden) {
      this.stopEngine();
      return;
    }
    const now = this.context.currentTime;
    if (!this.engine) {
      this.engine = ['triangle', 'sine', 'noise'].map(type => this.voice(type, this.master));
      for (const motor of this.engine) motor.source.start();
      this.nextShift = now;
    }
    if (now < this.nextShift) return;
    this.nextShift = now + 0.032;
    const speed = Math.min(1, Math.max(0, speedFraction || 0));
    const boost = boosting ? 1 : 0;
    const rpm = 42 + 65 * speed + 18 * boost + 1.3 * Math.sin(now * 3.4);
    const [motor, turbine, air] = this.engine;
    motor.pitch.setTargetAtTime(rpm, now, 0.095);
    motor.gain.setTargetAtTime(0.05 + speed * 0.04, now, 0.07);
    turbine.pitch.setTargetAtTime(rpm * 2.02 + 5 * boost, now, 0.11);
    turbine.gain.setTargetAtTime(0.012 + speed * 0.014 + 0.015 * boost, now, 0.07);
    air.pitch.setTargetAtTime(280 + speed * 920 + boost * 950, now, 0.13);
    air.gain.setTargetAtTime(speed * 0.09 + boost * 0.055, now, 0.08);
  }

  play(name) {
    if (!this.context || this.muted || document.hidden) return;
    const now = this.context.currentTime;
    const pulse = (type, from, to, duration, level, delay = 0, attack = 0.008) => {
      const { source, pitch, gain } = this.voice(type, this.master);
      const start = now + delay;
      pitch.setValueAtTime(from, start);
      pitch.exponentialRampToValueAtTime(to, start + duration);
      gain.setValueAtTime(0, start);
      gain.linearRampToValueAtTime(level, start + attack);
      gain.exponentialRampToValueAtTime(0.0001, start + duration);
      source.start(start);
      source.stop(start + duration + 0.01);
    };
    switch (name) {
      case 'tick':
        pulse('triangle', 660, 659, 0.17, 0.2);
        break;
      case 'go':
        pulse('triangle', 880, 880, 0.46, 0.2);
        pulse('sine', 1318, 1318, 0.38, 0.12, 0.04);
        break;
      case 'pickup':
        pulse('sine', 988, 988, 0.19, 0.14);
        pulse('sine', 1480, 1480, 0.29, 0.12, 0.055);
        break;
      case 'hit':
        pulse('noise', 2300, 100, 0.38, 0.55);
        pulse('triangle', 170, 38, 0.45, 0.36);
        break;
      case 'pass':
        pulse('noise', 1850, 280, 0.33, 0.21, 0, 0.06);
        pulse('sine', 470, 115, 0.29, 0.085, 0, 0.05);
        break;
      case 'boost':
        pulse('noise', 420, 3800, 0.65, 0.36, 0, 0.14);
        pulse('triangle', 82, 420, 0.52, 0.12, 0, 0.08);
        break;
      case 'finish':
        [440, 554, 659, 880, 1318].forEach((note, index) => {
          pulse('triangle', note, note, 0.62, 0.14, index * 0.105, 0.02);
        });
        break;
      case 'click':
        pulse('sine', 1046, 710, 0.08, 0.11, 0, 0.003);
        break;
    }
  }
};
