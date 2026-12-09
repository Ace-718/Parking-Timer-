import { AlarmSoundType } from '../types';
import { SILENT_AUDIO_WAV, ALARM_AUDIO_WAVS } from './alarmAudioData';

class AlarmAudioManager {
  private audioCtx: AudioContext | null = null;
  private isPlaying = false;
  private timerId: number | null = null;
  private vibrateIntervalId: number | null = null;
  
  // HTMLAudioElement instances for continuous lock-screen audio playback
  private keepAliveAudioEl: HTMLAudioElement | null = null;
  private alarmAudioEl: HTMLAudioElement | null = null;
  private wakeLockSentinel: unknown = null;

  public initContext(): AudioContext {
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioContextClass();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  // Pre-initialize and authorize audio elements on user gesture (when starting timer or tapping UI)
  public prepareAudio() {
    try {
      this.initContext();
      this.requestWakeLock();

      if (!this.keepAliveAudioEl) {
        const audio = new Audio();
        audio.src = SILENT_AUDIO_WAV;
        audio.loop = true;
        audio.volume = 0.05;
        (audio as unknown as { playsInline?: boolean }).playsInline = true;
        this.keepAliveAudioEl = audio;
      }

      if (!this.alarmAudioEl) {
        const audio = new Audio();
        audio.src = ALARM_AUDIO_WAVS['urgent'];
        audio.loop = true;
        audio.volume = 1.0;
        (audio as unknown as { playsInline?: boolean }).playsInline = true;
        this.alarmAudioEl = audio;
      }

      // Update MediaSession so iOS displays an active audio session on lock screen
      this.updateMediaSession(false);
    } catch (err) {
      console.warn('prepareAudio error:', err);
    }
  }

  // Requests the screen to stay on / dim rather than auto-locking completely
  public async requestWakeLock() {
    try {
      if ('wakeLock' in navigator && (navigator as unknown as { wakeLock: { request: (type: string) => Promise<unknown> } }).wakeLock) {
        this.wakeLockSentinel = await (navigator as unknown as { wakeLock: { request: (type: string) => Promise<unknown> } }).wakeLock.request('screen');
      }
    } catch {
      // Wake lock unsupported or denied in some contexts
    }
  }

  public releaseWakeLock() {
    try {
      if (this.wakeLockSentinel && typeof (this.wakeLockSentinel as { release?: () => Promise<void> }).release === 'function') {
        (this.wakeLockSentinel as { release: () => Promise<void> }).release();
        this.wakeLockSentinel = null;
      }
    } catch {
      // ignore
    }
  }

  // Start continuous iOS background audio keep-alive stream
  public startKeepAlive() {
    try {
      this.prepareAudio();

      if (this.keepAliveAudioEl) {
        this.keepAliveAudioEl.currentTime = 0;
        const playPromise = this.keepAliveAudioEl.play();
        if (playPromise !== undefined) {
          playPromise.catch((err) => {
            console.warn('Keep-alive play catch:', err);
          });
        }
      }

      this.updateMediaSession(false);
    } catch (e) {
      console.warn('Keep-alive start error:', e);
    }
  }

  public stopKeepAlive() {
    if (this.keepAliveAudioEl) {
      try {
        this.keepAliveAudioEl.pause();
      } catch (e) {
        console.warn(e);
      }
    }
    this.releaseWakeLock();
  }

  private updateMediaSession(isAlarming: boolean, titleText?: string) {
    try {
      if ('mediaSession' in navigator && navigator.mediaSession) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: isAlarming ? '⏰ 🅿️ PARKING METER' : (titleText || '🅿️ Parking Meter Active'),
          artist: isAlarming ? 'TIME TO RETURN TO METER! ♠️' : 'Parking♠️Timer Guardian',
          album: 'Parking♠️Timer',
          artwork: [
            { src: 'https://ais-pre-ebhzgoqbkitrentv5zmczu-857408130375.us-east1.run.app/app-icon.png', sizes: '512x512', type: 'image/png' },
            { src: 'https://ais-pre-ebhzgoqbkitrentv5zmczu-857408130375.us-east1.run.app/app-icon-192.png', sizes: '192x192', type: 'image/png' },
          ],
        });

        navigator.mediaSession.setActionHandler('play', () => {
          if (this.isPlaying && this.alarmAudioEl) {
            this.alarmAudioEl.play().catch(() => {});
          } else if (this.keepAliveAudioEl) {
            this.keepAliveAudioEl.play().catch(() => {});
          }
        });

        navigator.mediaSession.setActionHandler('pause', () => {
          this.stopAlarm();
        });

        navigator.mediaSession.setActionHandler('stop', () => {
          this.stopAlarm();
        });
      }
    } catch {
      // mediaSession not supported
    }
  }

  // Play a single synthesized beep pattern for preview / UI clicks
  public playTone(freq: number, duration: number, volume: number = 0.8, type: OscillatorType = 'sine') {
    try {
      const ctx = this.initContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.01, volume), ctx.currentTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration - 0.02);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + duration);
    } catch (err) {
      console.warn('Audio play error:', err);
    }
  }

  // Immediate sound pattern for Web Audio
  public playSoundPattern(soundType: AlarmSoundType, volume: number = 0.8) {
    const ctx = this.initContext();
    const now = ctx.currentTime;

    switch (soundType) {
      case 'urgent': {
        this.playTone(980, 0.12, volume, 'square');
        setTimeout(() => this.playTone(1320, 0.16, volume, 'square'), 140);
        setTimeout(() => this.playTone(980, 0.12, volume, 'square'), 350);
        setTimeout(() => this.playTone(1320, 0.2, volume, 'square'), 490);
        break;
      }
      case 'radar': {
        try {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(1400, now);
          osc.frequency.exponentialRampToValueAtTime(700, now + 0.35);

          gain.gain.setValueAtTime(volume, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.4);
        } catch (e) {
          console.warn(e);
        }
        break;
      }
      case 'digital': {
        for (let i = 0; i < 3; i++) {
          setTimeout(() => this.playTone(2048, 0.08, volume, 'square'), i * 110);
        }
        break;
      }
      case 'chime': {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, idx) => {
          setTimeout(() => this.playTone(freq, 0.22, volume, 'triangle'), idx * 130);
        });
        break;
      }
      case 'siren': {
        this.playTone(660, 0.18, volume, 'sawtooth');
        setTimeout(() => this.playTone(880, 0.18, volume, 'sawtooth'), 200);
        setTimeout(() => this.playTone(660, 0.18, volume, 'sawtooth'), 400);
        setTimeout(() => this.playTone(880, 0.22, volume, 'sawtooth'), 600);
        break;
      }
      case 'bell': {
        try {
          const bellNotes = [587.33, 880, 1174.66];
          bellNotes.forEach((f, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, now);
            gain.gain.setValueAtTime(volume * (0.4 / (i + 1)), now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.7);
          });
        } catch (e) {
          console.warn(e);
        }
        break;
      }
    }
  }

  // Start continuous alarm loop with dual-engine (HTML5 Media Stream + Web Audio API)
  public startAlarm(soundType: AlarmSoundType = 'urgent', volume: number = 0.85, vibrate: boolean = true) {
    if (this.isPlaying) return;
    this.isPlaying = true;

    // Pause silent keep-alive if running
    if (this.keepAliveAudioEl) {
      try {
        this.keepAliveAudioEl.pause();
      } catch {
        // ignore
      }
    }

    // 1. Primary Engine for iPhone Lock Screen: HTML5 Audio Element playing embedded WAV
    try {
      const wavSrc = ALARM_AUDIO_WAVS[soundType] || ALARM_AUDIO_WAVS['urgent'];
      if (!this.alarmAudioEl) {
        this.alarmAudioEl = new Audio(wavSrc);
      } else {
        this.alarmAudioEl.src = wavSrc;
      }
      this.alarmAudioEl.loop = true;
      this.alarmAudioEl.volume = Math.max(0.1, Math.min(1.0, volume));
      (this.alarmAudioEl as unknown as { playsInline?: boolean }).playsInline = true;
      this.alarmAudioEl.currentTime = 0;
      const playPromise = this.alarmAudioEl.play();
      if (playPromise !== undefined) {
        playPromise.catch((e) => {
          console.warn('Alarm audio element play failed, falling back to WebAudio synth:', e);
        });
      }
    } catch (e) {
      console.warn('HTML5 Alarm play error:', e);
    }

    // 2. Secondary Engine: Web Audio API Oscillator synthesizer (for foreground richness)
    try {
      this.playSoundPattern(soundType, volume);
      const intervalMs = soundType === 'urgent' ? 1000 : soundType === 'siren' ? 1100 : 1200;
      this.timerId = window.setInterval(() => {
        if (this.isPlaying) {
          this.playSoundPattern(soundType, volume);
        }
      }, intervalMs);
    } catch (e) {
      console.warn(e);
    }

    // 3. Update MediaSession Lock Screen Notification & Request Screen Wake
    this.updateMediaSession(true, '⏰ 🅿️ PARKING METER');
    this.requestWakeLock();

    // 4. Vibration
    if (vibrate && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([500, 200, 500, 200, 800]);
        this.vibrateIntervalId = window.setInterval(() => {
          if (this.isPlaying) {
            navigator.vibrate([500, 200, 500, 200, 800]);
          }
        }, 2200);
      } catch (err) {
        console.warn('Vibration error:', err);
      }
    }
  }

  // Stop alarm loop
  public stopAlarm() {
    this.isPlaying = false;

    // Stop HTML5 alarm audio
    if (this.alarmAudioEl) {
      try {
        this.alarmAudioEl.pause();
        this.alarmAudioEl.currentTime = 0;
      } catch (e) {
        console.warn(e);
      }
    }

    // Stop interval synthesizer
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }

    // Stop vibration
    if (this.vibrateIntervalId !== null) {
      clearInterval(this.vibrateIntervalId);
      this.vibrateIntervalId = null;
    }
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(0);
      } catch {
        // ignore
      }
    }

    // Restore keep-alive state
    this.updateMediaSession(false);
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }
}

export const alarmAudio = new AlarmAudioManager();
