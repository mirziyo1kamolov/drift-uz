import type { EngineSoundProfile } from './vehicles';

export class DriftAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private turboOsc: OscillatorNode | null = null;
  private turboGain: GainNode | null = null;
  private screechSource: AudioBufferSourceNode | null = null;
  private screechFilter: BiquadFilterNode | null = null;
  private screechGain: GainNode | null = null;
  private started = false;
  private enabled = true;
  private volume = 0.55;
  private profile: EngineSoundProfile = 'i4-turbo';
  private lastThrottle = 0;

  private ensureContext(): boolean {
    if (!this.enabled) return false;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return true;
  }

  startEngine(profile: EngineSoundProfile): void {
    this.profile = profile;
    if (!this.ensureContext() || !this.ctx) return;
    if (this.started) return;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.volume * 0.4;
    this.masterGain.connect(this.ctx.destination);

    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 420;
    this.engineFilter.Q.value = 2.6;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc1.type = profile === 'v8' ? 'sawtooth' : 'sawtooth';
    this.engineOsc2.type = profile === 'i3' ? 'triangle' : 'square';
    this.engineOsc1.frequency.value = 55;
    this.engineOsc2.frequency.value = 110;
    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineOsc1.start();
    this.engineOsc2.start();

    // Turbo spool whine
    this.turboOsc = this.ctx.createOscillator();
    this.turboOsc.type = 'sine';
    this.turboOsc.frequency.value = 1400;
    this.turboGain = this.ctx.createGain();
    this.turboGain.gain.value = 0;
    this.turboOsc.connect(this.turboGain);
    this.turboGain.connect(this.masterGain);
    this.turboOsc.start();

    // Tire screech bandpass noise buffer
    const bufLen = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.screechSource = this.ctx.createBufferSource();
    this.screechSource.buffer = buffer;
    this.screechSource.loop = true;

    this.screechFilter = this.ctx.createBiquadFilter();
    this.screechFilter.type = 'bandpass';
    this.screechFilter.frequency.value = 1650;
    this.screechFilter.Q.value = 6.5;

    this.screechGain = this.ctx.createGain();
    this.screechGain.gain.value = 0;

    this.screechSource.connect(this.screechFilter);
    this.screechFilter.connect(this.screechGain);
    this.screechGain.connect(this.masterGain);
    this.screechSource.start();

    this.started = true;
  }

  setConfig(enabled: boolean, volume: number): void {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(enabled ? this.volume * 0.4 : 0, this.ctx.currentTime, 0.06);
    }
  }

  setProfile(profile: EngineSoundProfile): void {
    this.profile = profile;
  }

  update(rpm: number, throttle: number, driftIntensity: number, hasTurbo: boolean): void {
    if (!this.started || !this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    const baseFreqMult =
      this.profile === 'v8' ? 0.028 :
      this.profile === 'v6' ? 0.036 :
      this.profile === 'i3' ? 0.052 : 0.041;
    const harmonicMult = this.profile === 'v8' ? 1.5 : this.profile === 'v6' ? 1.33 : 2.0;

    const f1 = Math.max(36, rpm * baseFreqMult);
    this.engineOsc1?.frequency.setTargetAtTime(f1, now, 0.04);
    this.engineOsc2?.frequency.setTargetAtTime(f1 * harmonicMult, now, 0.04);
    this.engineFilter?.frequency.setTargetAtTime(280 + (rpm / 6500) * 1400 + throttle * 450, now, 0.05);
    this.engineGain?.gain.setTargetAtTime(0.14 + throttle * 0.24 + (rpm / 8000) * 0.14, now, 0.05);

    if (hasTurbo && this.turboOsc && this.turboGain) {
      const spool = Math.max(0, (rpm - 2200) / 4500) * throttle;
      this.turboOsc.frequency.setTargetAtTime(1100 + spool * 2100, now, 0.08);
      this.turboGain.gain.setTargetAtTime(spool * 0.042, now, 0.08);

      // Blow-off flutter when snapping off throttle
      if (this.lastThrottle > 0.7 && throttle < 0.2 && rpm > 3600) {
        this.playBlowOff();
      }
    } else if (this.turboGain) {
      this.turboGain.gain.setTargetAtTime(0, now, 0.06);
    }

    if (this.screechGain && this.screechFilter) {
      const sVol = Math.max(0, Math.min(0.28, driftIntensity * 0.28));
      this.screechGain.gain.setTargetAtTime(sVol, now, 0.05);
      this.screechFilter.frequency.setTargetAtTime(1350 + driftIntensity * 650, now, 0.08);
    }

    this.lastThrottle = throttle;
  }

  playBlowOff(): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1850, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.26);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  playCollision(intensity = 0.6): void {
    if (!this.ensureContext() || !this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.18);
    gain.gain.setValueAtTime(Math.min(0.35, intensity * 0.35) * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playIgnition(): void {
    if (!this.ensureContext() || !this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(42, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.28);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.52);
    gain.gain.setValueAtTime(0.18 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  playClick(): void {
    if (!this.ensureContext() || !this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(410, now + 0.05);
    gain.gain.setValueAtTime(0.06 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  silence(): void {
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    }
    if (this.screechGain && this.ctx) {
      this.screechGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    }
    if (this.turboGain && this.ctx) {
      this.turboGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    }
  }

  dispose(): void {
    try {
      this.engineOsc1?.stop();
      this.engineOsc2?.stop();
      this.turboOsc?.stop();
      this.screechSource?.stop();
      void this.ctx?.close();
    } catch {
      // ignore
    }
    this.started = false;
    this.ctx = null;
  }
}
