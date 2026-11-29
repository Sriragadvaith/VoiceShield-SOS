import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, ArrowRight, CornerDownLeft } from 'lucide-react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { voiceService } from '@/services/voice';
import { classifyVoice } from '@/services/api';
import { EmergencyCategory, SupportedLanguage } from '@/types/voiceshield';

export const VoiceActivationPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    language,
    setLanguage,
    micState,
    setMicState,
    startSosWorkflow,
  } = useVoiceShieldStore();

  const [liveTranscript, setLiveTranscript] = useState('');
  const [typedFallback, setTypedFallback] = useState('');
  const [classificationResult, setClassificationResult] = useState<any>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [waveformBars, setWaveformBars] = useState<number[]>([10, 25, 40, 20, 60, 30, 15, 45]);

  const startVoiceCapture = () => {
    setClassificationResult(null);
    setLiveTranscript('');
    setCountdown(null);

    voiceService.startListening({
      onInterim: (text) => {
        setLiveTranscript(text);
        setWaveformBars(Array.from({ length: 16 }, () => Math.floor(Math.random() * 40) + 10));
      },
      onFinal: async (finalText) => {
        setLiveTranscript(finalText);
        setMicState('thinking');
        try {
          const res = await classifyVoice(finalText, language);
          setClassificationResult(res);
          setMicState('idle');

          if (res.is_negated) {
            voiceService.speak(res.recommended_response, language);
          } else if (res.confidence >= 0.8) {
            voiceService.speak(
              `Detected ${res.category}. Starting SOS in 5 seconds. Press cancel to abort.`,
              language
            );
            startCountdown(res.category, res.priority, finalText);
          }
        } catch (e) {
          setMicState('error');
        }
      },
      onStateChange: (state) => setMicState(state),
      onError: (err) => console.warn(err),
    });
  };

  const startCountdown = (category: string, priority: string, transcript: string) => {
    let count = 5;
    setCountdown(5);

    const timer = setInterval(async () => {
      count -= 1;
      if (count <= 0) {
        clearInterval(timer);
        setCountdown(null);
        await startSosWorkflow(category as EmergencyCategory, priority as any, transcript);
        navigate('/tracking');
      } else {
        setCountdown(count);
      }
    }, 1000);

    (window as any).__voiceTimer = timer;
  };

  const handleCancel = () => {
    if ((window as any).__voiceTimer) {
      clearInterval((window as any).__voiceTimer);
      (window as any).__voiceTimer = null;
    }
    setCountdown(null);
    voiceService.speak('Cancelled emergency countdown.', language);
  };

  const handleConfirmNow = async () => {
    const cat = classificationResult?.category || 'general emergency';
    const prio = classificationResult?.priority || 'HIGH';
    handleCancel();
    await startSosWorkflow(cat, prio, liveTranscript || 'Voice SOS');
    navigate('/tracking');
  };

  const handleTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedFallback.trim()) return;
    setLiveTranscript(typedFallback.trim());
    setMicState('thinking');
    const res = await classifyVoice(typedFallback.trim(), language);
    setClassificationResult(res);
    setMicState('idle');
    if (res.confidence >= 0.8 && !res.is_negated) {
      startCountdown(res.category, res.priority, typedFallback.trim());
    }
  };

  // 9.7: When countdown starts, show a single huge number on a white screen with a Cancel button.
  if (countdown !== null) {
    return (
      <div className="fixed inset-0 z-50 bg-white text-black flex flex-col items-center justify-center p-6 text-center select-none">
        <div className="text-sm font-mono uppercase tracking-wider text-neutral-500 mb-4">
          Starting Emergency SOS
        </div>
        <div className="text-9xl sm:text-[14rem] font-black font-mono tracking-tighter leading-none text-black">
          {countdown}
        </div>
        <div className="mt-4 text-sm text-neutral-600 font-medium max-w-sm">
          Simulated ambulance & drone dispatch initializing.
        </div>
        <div className="mt-8">
          <button
            onClick={handleCancel}
            className="h-14 px-8 rounded-xl bg-black text-white font-semibold text-sm hover:opacity-90 transition-opacity"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="py-6 space-y-12 max-w-2xl mx-auto">
      {/* 9.7: Large transcript & thin waveform */}
      <div className="space-y-6">
        <div className="flex items-center justify-between text-xs text-[var(--muted)] font-mono">
          <span>{micState === 'listening' ? 'LISTENING...' : 'VOICE CAPTURE'}</span>
          <div className="flex items-center gap-2">
            {(['en-IN', 'te-IN', 'hi-IN'] as SupportedLanguage[]).map((l) => (
              <button
                key={l}
                onClick={() => setLanguage(l)}
                className={`px-1.5 py-0.5 rounded ${language === l ? 'font-bold text-[var(--text)]' : 'text-[var(--muted)]'}`}
              >
                {l === 'en-IN' ? 'EN' : l === 'te-IN' ? 'TE' : 'HI'}
              </button>
            ))}
          </div>
        </div>

        {/* 9.7: Large transcript */}
        <div className="min-h-[120px] flex items-center">
          <p className="text-3xl sm:text-4xl font-semibold tracking-[-0.02em] leading-snug text-[var(--text)]">
            {liveTranscript ? (
              `"${liveTranscript}"`
            ) : (
              <span className="text-[var(--muted)]">
                {micState === 'listening' ? 'Listening...' : 'Tap the microphone and state your emergency.'}
              </span>
            )}
          </p>
        </div>

        {/* 9.7: Thin waveform */}
        <div className="flex items-center gap-1 h-6">
          {waveformBars.map((h, i) => (
            <div
              key={i}
              style={{ height: micState === 'listening' ? `${h}px` : '4px' }}
              className="w-1 bg-[var(--text)] rounded-full transition-all duration-75 max-h-6"
            />
          ))}
        </div>
      </div>

      {/* Mic trigger button */}
      <div className="flex items-center gap-4 pt-4 border-t border-[var(--border)]">
        <button
          onClick={micState === 'listening' ? () => voiceService.stopListening() : startVoiceCapture}
          className="h-12 px-6 rounded-xl bg-[var(--text)] text-[var(--bg)] font-medium text-sm flex items-center gap-2 hover:opacity-90 transition-opacity"
        >
          <Mic className="w-4 h-4 stroke-[1.5]" />
          <span>{micState === 'listening' ? 'Stop' : 'Speak'}</span>
        </button>

        <span className="text-xs text-[var(--muted)]">
          Supports English, Telugu, and Hindi
        </span>
      </div>

      {/* 9.7: Category and confirm button */}
      {classificationResult && (
        <div className="p-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs uppercase font-mono text-[var(--muted)]">Suggested Category</div>
              <div className="text-xl font-semibold capitalize text-[var(--text)] mt-0.5">
                {classificationResult.category}
              </div>
            </div>

            <div className="text-right">
              <div className="text-xs uppercase font-mono text-[var(--muted)]">Confidence</div>
              <div className="text-base font-mono font-semibold text-[var(--text)]">
                {(classificationResult.confidence * 100).toFixed(0)}%
              </div>
            </div>
          </div>

          {classificationResult.is_negated ? (
            <div className="text-xs text-[var(--muted)] pt-2 border-t border-[var(--border)]">
              Negation detected (drill or non-emergency). Action withheld.
            </div>
          ) : (
            <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between">
              <span className="text-xs text-[var(--muted)]">
                Priority: {classificationResult.priority}
              </span>

              <button
                onClick={handleConfirmNow}
                className="h-10 px-5 rounded-lg bg-[var(--text)] text-[var(--bg)] text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                Confirm & Dispatch
              </button>
            </div>
          )}
        </div>
      )}

      {/* Text input fallback */}
      <form onSubmit={handleTextSubmit} className="pt-4 border-t border-[var(--border)] relative">
        <input
          type="text"
          value={typedFallback}
          onChange={(e) => setTypedFallback(e.target.value)}
          placeholder="Or type emergency description..."
          className="w-full h-12 px-3.5 pr-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--text)] placeholder-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--text)]"
        />
        <button
          type="submit"
          className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[var(--muted)] hover:text-[var(--text)]"
        >
          <CornerDownLeft className="w-4 h-4 stroke-[1.5]" />
        </button>
      </form>
    </div>
  );
};
