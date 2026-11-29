import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Trash2,
  Volume2,
  VolumeX,
  AlertTriangle,
  Send,
  Info,
  CheckCircle2,
} from 'lucide-react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { getTranslations, LANGUAGE_LABELS } from '@/i18n/translations';
import { voiceService } from '@/services/voice';
import { api } from '@/services/api';
import { ClassifyResult, MicState, SupportedLanguage } from '@/types/voiceshield';
import { ErrorState } from '@/components/ui/StateViews';

const EXAMPLE_PHRASES: Record<SupportedLanguage, string[]> = {
  'en-IN': [
    'I need help.',
    'I have fallen down and hurt my leg.',
    'Someone is following me.',
    'I am having chest pain.',
    'There is a fire.',
  ],
  'te-IN': [
    'నాకు సహాయం కావాలి.',
    'నేను కింద పడిపోయాను.',
    'మా కుటుంబానికి కాల్ చేయండి.',
    'అంబులెన్స్ కావాలి.',
  ],
  'hi-IN': [
    'मुझे मदद चाहिए।',
    'मैं गिर गया हूँ।',
    'मेरे परिवार को फोन करें।',
    'मुझे एम्बुलेंस चाहिए।',
  ],
};

export function VoiceAssistantPage() {
  const navigate = useNavigate();
  const { language, settings, updateSettings, setPendingSos } = useVoiceShieldStore();
  const t = getTranslations(language);

  const [micState, setMicState] = useState<MicState>(voiceService.isSupported ? 'idle' : 'unsupported');
  const [voiceLang, setVoiceLang] = useState<SupportedLanguage>(settings.voice_language || language);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [alternatives, setAlternatives] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<ClassifyResult | null>(null);

  const analyzeTranscript = async (textToAnalyze: string) => {
    const clean = textToAnalyze.trim();
    if (!clean) return;
    setAnalyzing(true);
    setErrorMsg(null);
    try {
      const res = await api.classifyVoice(clean, voiceLang);
      setResult(res);
      if (settings.spoken_responses && res.recommended_response) {
        voiceService.speak(res.recommended_response, voiceLang);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || t.common.error);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleStartListening = () => {
    setErrorMsg(null);
    setResult(null);
    setAlternatives([]);
    voiceService.setLanguage(voiceLang);

    voiceService.startListening({
      onInterim: (text) => setInterimText(text),
      onFinal: (best, alts) => {
        setInterimText('');
        setTranscript(best);
        setAlternatives(alts.filter((a) => a !== best));
        setMicState('idle');
        analyzeTranscript(best);
      },
      onStateChange: (st) => setMicState(st),
      onError: (msg) => {
        setInterimText('');
        setErrorMsg(msg);
      },
    });
  };

  const handleStopListening = () => {
    voiceService.stopListening();
    setMicState('idle');
  };

  const handleClear = () => {
    setTranscript('');
    setInterimText('');
    setAlternatives([]);
    setResult(null);
    setErrorMsg(null);
  };

  const handleProceedSos = () => {
    if (!result) return;
    setPendingSos({
      category: result.category === 'unclear' || result.category === 'none' ? 'general emergency' : result.category,
      priority: result.priority,
      activation_source: 'voice',
      transcript: transcript.trim(),
      autoConfirmStep: true,
    });
    navigate('/emergency');
  };

  const toggleSpoken = async () => {
    await updateSettings({ spoken_responses: !settings.spoken_responses });
  };

  const statusLabel =
    micState === 'listening'
      ? t.voice.listening
      : micState === 'thinking' || analyzing
      ? t.voice.thinking
      : micState === 'unsupported'
      ? t.voice.unsupported
      : t.voice.idle;

  return (
    <div className="space-y-10">
      {/* Page Header */}
      <div className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)]">{t.voice.title}</h1>
        <p className="text-lg sm:text-xl text-[var(--muted)] max-w-2xl">{t.voice.subtitle}</p>
      </div>

      {/* Main Voice Control */}
      <section className="rounded-3xl border border-[var(--border)] bg-white overflow-hidden">
        {/* Controls Bar */}
        <div className="px-6 sm:px-8 py-5 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--bg-secondary)]/50">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="voice-lang-select" className="text-base font-semibold text-[var(--text)]">
              {t.voice.selectedLang}:
            </label>
            <select
              id="voice-lang-select"
              value={voiceLang}
              onChange={(e) => {
                const next = e.target.value as SupportedLanguage;
                setVoiceLang(next);
                voiceService.setLanguage(next);
                updateSettings({ voice_language: next });
              }}
              className="min-h-[44px] px-4 rounded-xl border border-[var(--border)] bg-white text-base font-medium text-[var(--text)]"
            >
              {(['en-IN', 'te-IN', 'hi-IN'] as SupportedLanguage[]).map((code) => (
                <option key={code} value={code}>
                  {LANGUAGE_LABELS[code].native} ({code})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={toggleSpoken}
            aria-pressed={settings.spoken_responses}
            className="inline-flex items-center gap-2.5 min-h-[44px] px-4 rounded-xl border border-[var(--border)] bg-white text-base font-medium text-[var(--text)] cursor-pointer hover:bg-[var(--bg-secondary)] transition-colors"
          >
            {settings.spoken_responses ? (
              <Volume2 className="w-5 h-5 text-[var(--teal)]" aria-hidden="true" />
            ) : (
              <VolumeX className="w-5 h-5 text-[var(--muted)]" aria-hidden="true" />
            )}
            <span>{t.voice.spokenResponse}: {settings.spoken_responses ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        {/* Large Microphone Area */}
        <div className="flex flex-col items-center justify-center py-12 sm:py-16 px-6 gap-6 bg-gradient-to-b from-[var(--teal-light)]/30 to-transparent">
          <button
            type="button"
            onClick={micState === 'listening' ? handleStopListening : handleStartListening}
            disabled={micState === 'unsupported'}
            aria-label={micState === 'listening' ? t.voice.stopListening : t.voice.startListening}
            className={`w-32 h-32 rounded-full flex items-center justify-center transition-all cursor-pointer ${
              micState === 'listening'
                ? 'bg-[var(--terracotta)] text-white scale-105 mic-listening shadow-xl'
                : micState === 'unsupported'
                ? 'bg-[var(--disabled)] text-[var(--muted)] cursor-not-allowed'
                : 'bg-[var(--forest)] text-white hover:scale-105 shadow-lg hover:shadow-xl'
            }`}
          >
            {micState === 'listening' ? (
              <MicOff className="w-12 h-12" aria-hidden="true" />
            ) : (
              <Mic className="w-12 h-12" aria-hidden="true" />
            )}
          </button>

          <div className="text-center space-y-2">
            <p className="text-xl font-bold text-[var(--text)]" aria-live="polite">
              {statusLabel}
            </p>
            {interimText && (
              <p className="text-lg italic text-[var(--muted)]">"{interimText}"</p>
            )}
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={handleStartListening}
              disabled={micState === 'listening' || micState === 'unsupported'}
              className="min-h-[56px] px-6 rounded-xl bg-[var(--forest)] text-white font-bold text-base disabled:opacity-40 cursor-pointer shadow-sm"
            >
              {t.voice.startListening}
            </button>
            <button
              type="button"
              onClick={handleStopListening}
              disabled={micState !== 'listening'}
              className="min-h-[56px] px-6 rounded-xl border border-[var(--border)] bg-white text-[var(--text)] font-semibold text-base disabled:opacity-40 cursor-pointer"
            >
              {t.voice.stopListening}
            </button>
            <button
              type="button"
              onClick={() => navigate('/emergency')}
              className="inline-flex items-center gap-2 min-h-[56px] px-6 rounded-xl bg-[var(--terracotta)] text-white font-bold text-base cursor-pointer shadow-sm"
            >
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              <span>{t.voice.manualSosAlt}</span>
            </button>
          </div>
        </div>

        {errorMsg && <div className="px-6 pb-4"><ErrorState message={errorMsg} /></div>}

        {/* Transcript & Text Input */}
        <div className="px-6 sm:px-8 py-6 space-y-4 border-t border-[var(--border)]">
          <div className="flex items-center justify-between">
            <label htmlFor="voice-transcript-box" className="text-lg font-bold text-[var(--text)]">
              {t.voice.transcriptLabel}
            </label>
            {transcript && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>{t.voice.clearTranscript}</span>
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <textarea
              id="voice-transcript-box"
              rows={2}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder={t.voice.typePlaceholder}
              className="flex-1 p-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-lg text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--teal)]/30"
            />
            <button
              type="button"
              onClick={() => analyzeTranscript(transcript)}
              disabled={!transcript.trim() || analyzing}
              className="inline-flex items-center justify-center gap-2 min-h-[60px] px-6 rounded-xl bg-[var(--forest)] text-white font-bold text-base disabled:opacity-40 cursor-pointer shrink-0 shadow-sm"
            >
              <Send className="w-5 h-5" aria-hidden="true" />
              <span>{t.voice.analyzeText}</span>
            </button>
          </div>

          {alternatives.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-sm text-[var(--muted)]">Alternatives:</span>
              {alternatives.map((alt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setTranscript(alt);
                    analyzeTranscript(alt);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)] text-sm text-[var(--text)] cursor-pointer hover:bg-[var(--surface-secondary)] transition-colors"
                >
                  {alt}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Classification Result */}
      {result && (
        <section
          aria-live="polite"
          className="p-6 sm:p-8 rounded-2xl border-2 border-[var(--forest)] bg-white space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-medium text-[var(--muted)]">{t.voice.intentLabel}</div>
              <h2 className="text-2xl font-extrabold text-[var(--text)]">{result.intent}</h2>
            </div>
            <div className="px-4 py-2 rounded-xl bg-[var(--sage-light)] border border-[var(--sage)]/30 text-base font-bold text-[var(--forest)]">
              {t.voice.confidenceLabel}: {Math.round(result.confidence * 100)}%
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-base">
            <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)]">
              <div className="text-sm font-semibold text-[var(--muted)]">{t.voice.explanationLabel}</div>
              <p className="mt-1 text-[var(--text)]">{result.explanation}</p>
            </div>
            <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)]">
              <div className="text-sm font-semibold text-[var(--muted)]">{t.voice.actionLabel}</div>
              <p className="mt-1 text-[var(--text)]">{result.recommended_action}</p>
            </div>
          </div>

          <p className="text-sm text-[var(--muted)]">{result.disclaimer}</p>

          {result.confirmation_required ? (
            <div className="pt-2 space-y-3">
              <p className="text-lg font-bold text-[var(--text)]">{t.voice.confirmSosPrompt}</p>
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={handleProceedSos}
                  className="inline-flex items-center justify-center gap-2 min-h-[60px] px-7 rounded-xl bg-[var(--terracotta)] text-white font-bold text-lg hover:bg-[var(--critical)] cursor-pointer shadow-sm transition-colors"
                >
                  <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                  <span>{t.voice.proceedSos}</span>
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  className="min-h-[60px] px-7 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text)] font-semibold text-lg cursor-pointer"
                >
                  {t.voice.dismiss}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-base font-medium text-[var(--forest)]">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              <span>{result.recommended_response}</span>
            </div>
          )}
        </section>
      )}

      {/* Example Phrases */}
      <section className="p-6 sm:p-8 rounded-2xl border border-[var(--border)] bg-white space-y-4">
        <h2 className="text-xl font-bold text-[var(--text)]">{t.voice.examplesTitle}</h2>
        <div className="flex flex-wrap gap-2.5">
          {EXAMPLE_PHRASES[voiceLang].map((phrase) => (
            <button
              key={phrase}
              type="button"
              onClick={() => {
                setTranscript(phrase);
                analyzeTranscript(phrase);
              }}
              className="min-h-[48px] px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-base text-[var(--text)] hover:bg-[var(--teal-light)] hover:border-[var(--teal)]/30 cursor-pointer text-left transition-colors"
            >
              "{phrase}"
            </button>
          ))}
        </div>

        <div className="flex items-start gap-3 pt-3 border-t border-[var(--border)] text-sm text-[var(--muted)]">
          <Info className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <p>{t.voice.limitationsNote}</p>
        </div>
      </section>
    </div>
  );
}
