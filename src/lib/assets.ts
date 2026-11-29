// Audio manager for FRIEND SURFERS
class AudioManager {
  private sounds: Map<string, AudioBuffer> = new Map();
  private context: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicSource: AudioBufferSourceNode | null = null;

  private getContext(): AudioContext {
    if (!this.context) {
      this.context = new AudioContext();
      this.musicGain = this.context.createGain();
      this.musicGain.connect(this.context.destination);
      this.sfxGain = this.context.createGain();
      this.sfxGain.connect(this.context.destination);
    }
    return this.context;
  }

  setMusicVolume(vol: number) {
    if (this.musicGain) this.musicGain.gain.value = vol;
  }

  setSfxVolume(vol: number) {
    if (this.sfxGain) this.sfxGain.gain.value = vol;
  }

  // Generate a simple synthesized sound
  private generateTone(frequency: number, duration: number, type: OscillatorType = 'sine', decay = true): AudioBuffer {
    const ctx = this.getContext();
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      let sample = 0;
      
      switch (type) {
        case 'sine':
          sample = Math.sin(2 * Math.PI * frequency * t);
          break;
        case 'square':
          sample = Math.sin(2 * Math.PI * frequency * t) > 0 ? 0.5 : -0.5;
          break;
        case 'sawtooth':
          sample = 2 * (t * frequency - Math.floor(t * frequency + 0.5));
          break;
        case 'triangle':
          sample = 2 * Math.abs(2 * (t * frequency - Math.floor(t * frequency + 0.5))) - 1;
          break;
      }
      
      if (decay) {
        sample *= Math.exp(-3 * t / duration);
      }
      
      data[i] = sample * 0.3;
    }
    
    return buffer;
  }

  private generateCoinSound(): AudioBuffer {
    const ctx = this.getContext();
    const sampleRate = ctx.sampleRate;
    const duration = 0.15;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const freq = 1200 + 600 * t / duration;
      const sample = Math.sin(2 * Math.PI * freq * t) * Math.exp(-8 * t) * 0.4;
      data[i] = sample;
    }
    return buffer;
  }

  private generateJumpSound(): AudioBuffer {
    const ctx = this.getContext();
    const sampleRate = ctx.sampleRate;
    const duration = 0.2;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const freq = 300 + 400 * (t / duration);
      const sample = Math.sin(2 * Math.PI * freq * t) * Math.exp(-5 * t) * 0.3;
      data[i] = sample;
    }
    return buffer;
  }

  private generateHitSound(): AudioBuffer {
    const ctx = this.getContext();
    const sampleRate = ctx.sampleRate;
    const duration = 0.4;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const noise = Math.random() * 2 - 1;
      const bass = Math.sin(2 * Math.PI * 80 * t);
      const sample = (noise * 0.3 + bass * 0.5) * Math.exp(-6 * t) * 0.4;
      data[i] = sample;
    }
    return buffer;
  }

  private generatePowerUpSound(): AudioBuffer {
    const ctx = this.getContext();
    const sampleRate = ctx.sampleRate;
    const duration = 0.5;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const freq1 = 400 + 800 * (t / duration);
      const freq2 = 600 + 600 * (t / duration);
      const sample = (Math.sin(2 * Math.PI * freq1 * t) + Math.sin(2 * Math.PI * freq2 * t)) * 0.15 * Math.exp(-2 * t);
      data[i] = sample;
    }
    return buffer;
  }

  private generateFootstep(): AudioBuffer {
    const ctx = this.getContext();
    const sampleRate = ctx.sampleRate;
    const duration = 0.08;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const noise = Math.random() * 2 - 1;
      const thud = Math.sin(2 * Math.PI * 60 * t);
      data[i] = (noise * 0.1 + thud * 0.3) * Math.exp(-40 * t) * 0.2;
    }
    return buffer;
  }

  private generateGameOverSound(): AudioBuffer {
    const ctx = this.getContext();
    const sampleRate = ctx.sampleRate;
    const duration = 1.0;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const freq = 400 - 300 * (t / duration);
      const sample = Math.sin(2 * Math.PI * freq * t) * Math.exp(-2 * t) * 0.3;
      data[i] = sample;
    }
    return buffer;
  }

  private generateMusic(): AudioBuffer {
    const ctx = this.getContext();
    const sampleRate = ctx.sampleRate;
    const bpm = 140;
    const beatDuration = 60 / bpm;
    const measures = 8;
    const beatsPerMeasure = 4;
    const totalBeats = measures * beatsPerMeasure;
    const duration = totalBeats * beatDuration;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(2, length, sampleRate);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);
    
    // Bass line notes (E minor pentatonic)
    const bassNotes = [82.41, 98.0, 110.0, 123.47, 146.83, 123.47, 110.0, 98.0];
    // Melody notes
    const melodyNotes = [329.63, 392.0, 440.0, 493.88, 523.25, 493.88, 440.0, 392.0,
                         329.63, 293.66, 329.63, 392.0, 440.0, 523.25, 493.88, 440.0,
                         392.0, 440.0, 493.88, 523.25, 587.33, 523.25, 493.88, 440.0,
                         392.0, 329.63, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63];
    
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const beat = t / beatDuration;
      const currentBeat = Math.floor(beat);
      const beatPhase = beat - currentBeat;
      
      // Bass
      const bassNote = bassNotes[currentBeat % bassNotes.length];
      const bass = Math.sin(2 * Math.PI * bassNote * t) * 0.15 * (beatPhase < 0.5 ? 1 : 0.3);
      
      // Kick drum on beats
      const kickPhase = beatPhase * beatDuration;
      const kick = currentBeat % 1 === 0 ? Math.sin(2 * Math.PI * 60 * kickPhase) * Math.exp(-20 * kickPhase) * 0.2 : 0;
      
      // Hi-hat on off-beats
      const hhPhase = ((beat * 2) % 1) * beatDuration / 2;
      const hh = (Math.random() * 2 - 1) * Math.exp(-50 * hhPhase) * 0.05;
      
      // Melody
      const melodyNote = melodyNotes[currentBeat % melodyNotes.length];
      const melody = Math.sin(2 * Math.PI * melodyNote * t) * 0.08 * Math.exp(-1 * beatPhase);
      
      // Arpeggio
      const arpSpeed = 4;
      const arpBeat = beat * arpSpeed;
      const arpIndex = Math.floor(arpBeat) % 4;
      const arpNotes = [1, 1.25, 1.5, 2];
      const arpFreq = melodyNote * arpNotes[arpIndex];
      const arp = Math.sin(2 * Math.PI * arpFreq * t) * 0.04 * Math.exp(-3 * (arpBeat % 1));
      
      const sample = bass + kick + hh + melody + arp;
      left[i] = sample;
      right[i] = sample;
    }
    
    return buffer;
  }

  init() {
    this.getContext();
    this.sounds.set('coin', this.generateCoinSound());
    this.sounds.set('jump', this.generateJumpSound());
    this.sounds.set('hit', this.generateHitSound());
    this.sounds.set('powerup', this.generatePowerUpSound());
    this.sounds.set('footstep', this.generateFootstep());
    this.sounds.set('gameover', this.generateGameOverSound());
    this.sounds.set('landing', this.generateTone(150, 0.1, 'sine'));
    this.sounds.set('music', this.generateMusic());
  }

  play(name: string) {
    const ctx = this.getContext();
    const buffer = this.sounds.get(name);
    if (!buffer || !this.sfxGain) return;
    
    if (ctx.state === 'suspended') ctx.resume();
    
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.sfxGain);
    source.start();
  }

  startMusic() {
    this.stopMusic();
    const ctx = this.getContext();
    const buffer = this.sounds.get('music');
    if (!buffer || !this.musicGain) return;
    
    if (ctx.state === 'suspended') ctx.resume();
    
    this.musicSource = ctx.createBufferSource();
    this.musicSource.buffer = buffer;
    this.musicSource.loop = true;
    this.musicSource.connect(this.musicGain);
    this.musicSource.start();
  }

  stopMusic() {
    if (this.musicSource) {
      try { this.musicSource.stop(); } catch {}
      this.musicSource = null;
    }
  }

  resume() {
    if (this.context?.state === 'suspended') {
      this.context.resume();
    }
  }
}

export const audioManager = new AudioManager();
