import { SupportedLanguage, MicState } from '@/types/voiceshield';

export interface VoiceRecognitionHandlers {
  onInterim: (text: string) => void;
  onFinal: (text: string, alternatives: string[]) => void;
  onStateChange: (state: MicState) => void;
  onError: (error: string) => void;
}

export class VoiceService {
  private recognition: any = null;
  private isListening: boolean = false;
  private language: SupportedLanguage = 'en-IN';
  private handlers: VoiceRecognitionHandlers | null = null;
  public isSupported: boolean = false;
  public isMuted: boolean = false;
  public speechRate: number = 1.0;

  constructor() {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.isSupported = true;
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 3;
    } else {
      this.isSupported = false;
    }
  }

  public setLanguage(lang: SupportedLanguage) {
    this.language = lang;
    if (this.recognition) {
      this.recognition.lang = lang;
    }
  }

  public getLanguage(): SupportedLanguage {
    return this.language;
  }

  public startListening(handlers: VoiceRecognitionHandlers) {
    if (!this.isSupported) {
      handlers.onStateChange('unsupported');
      handlers.onError('Web Speech API is not supported in this browser. Please use the text input.');
      return;
    }

    this.handlers = handlers;
    this.recognition.lang = this.language;

    this.recognition.onstart = () => {
      this.isListening = true;
      handlers.onStateChange('listening');
    };

    this.recognition.onresult = (event: any) => {
      let interim = '';
      const alternatives: string[] = [];

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const res = event.results[i];
        if (res.isFinal) {
          for (let j = 0; j < res.length; j++) {
            alternatives.push(res[j].transcript);
          }
          const best = res[0].transcript;
          handlers.onStateChange('thinking');
          handlers.onFinal(best, alternatives);
          return;
        } else {
          interim += res[0].transcript;
        }
      }

      if (interim) {
        handlers.onInterim(interim);
      }
    };

    this.recognition.onerror = (event: any) => {
      this.isListening = false;
      handlers.onStateChange('error');
      if (event.error === 'not-allowed') {
        handlers.onError('Microphone permission was denied. Please allow microphone access or use text input.');
      } else if (event.error === 'no-speech') {
        handlers.onError('No speech was detected. Please try again or type your command.');
      } else {
        handlers.onError(`Speech recognition error: ${event.error}`);
      }
    };

    this.recognition.onend = () => {
      this.isListening = false;
    };

    try {
      this.recognition.start();
    } catch (e: any) {
      // If already started, restart
      try {
        this.recognition.stop();
        setTimeout(() => this.recognition.start(), 100);
      } catch (err) {
        handlers.onError('Failed to initiate microphone.');
      }
    }
  }

  public stopListening() {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {}
    }
    this.isListening = false;
    if (this.handlers) {
      this.handlers.onStateChange('idle');
    }
  }

  public speak(text: string, lang: SupportedLanguage = this.language): Promise<void> {
    return new Promise((resolve) => {
      if (this.isMuted || !window.speechSynthesis) {
        resolve();
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = this.speechRate;

      // Select matching voice if available
      const voices = window.speechSynthesis.getVoices();
      const matchingVoice = voices.find((v) => v.lang.startsWith(lang.slice(0, 2)));
      if (matchingVoice) {
        utterance.voice = matchingVoice;
      }

      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();

      window.speechSynthesis.speak(utterance);
    });
  }

  public stopSpeaking() {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }
}

export const voiceService = new VoiceService();
