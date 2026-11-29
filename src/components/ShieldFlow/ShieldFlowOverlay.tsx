import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic,
  X,
  Volume2,
  VolumeX,
  ArrowRight,
  Radio,
  Send,
  HelpCircle,
  CornerDownLeft,
} from 'lucide-react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { voiceService } from '@/services/voice';
import { SupportedLanguage } from '@/types/voiceshield';

const SAMPLE_PROMPTS: Record<SupportedLanguage, string[]> = {
  'en-IN': [
    'Activate SOS',
    'Request ambulance',
    'Send drone with AED',
    'Where is the ambulance?',
    'Notify contacts',
    'Open live map',
    'Run demo',
  ],
  'te-IN': [
    'ఎస్ఓఎస్ ఆన్ చేయండి',
    'అంబులెన్స్ పంపండి',
    'ఏఈడీ డ్రోన్ పంపండి',
    'అంబులెన్స్ ఎక్కడ ఉంది?',
    'కుటుంబానికి అలర్ట్ పంపు',
    'లైవ్ మ్యాప్ చూపించు',
    'డెమో రన్ చేయండి',
  ],
  'hi-IN': [
    'एसओएस चालू करो',
    'एम्बुलेंस भेजो',
    'एईडी के साथ ड्रोन भेजो',
    'एम्बुलेंस कहाँ है?',
    'अलर्ट सूचना भेजो',
    'लाइव मैप दिखाओ',
    'डेमो शुरू करो',
  ],
};

export const ShieldFlowOverlay: React.FC = () => {
  const {
    theme,
    language,
    setLanguage,
    isMuted,
    setMuted,
    isAgentBarOpen,
    setAgentBarOpen,
    isHandsFree,
    setHandsFree,
    micState,
    setMicState,
    interimTranscript,
    cleanedTranscript,
    recognizedIntent,
    riskLevel,
    activePlan,
    followUpQuestion,
    spokenReply,
    needsConfirmation,
    confirmCountdown,
    submitAgentCommand,
    confirmCurrentPlan,
    cancelCurrentPlan,
  } = useVoiceShieldStore();

  const [typedInput, setTypedInput] = useState('');
  const [showHelpSheet, setShowHelpSheet] = useState(false);
  const [waveformBars, setWaveformBars] = useState<number[]>([15, 30, 20, 50, 25, 45, 18, 60]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';

      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        setAgentBarOpen(!isAgentBarOpen);
      } else if (!isInput && e.code === 'Space' && !isAgentBarOpen) {
        e.preventDefault();
        setAgentBarOpen(true);
        startListening();
      } else if (e.key === 'Escape' && isAgentBarOpen) {
        setAgentBarOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAgentBarOpen]);

  // Audio level bars
  useEffect(() => {
    if (micState === 'listening') {
      const interval = setInterval(() => {
        setWaveformBars(Array.from({ length: 12 }, () => Math.floor(Math.random() * 50) + 10));
      }, 100);
      return () => clearInterval(interval);
    }
  }, [micState]);

  const startListening = () => {
    voiceService.startListening({
      onInterim: (text) => {
        useVoiceShieldStore.setState({ interimTranscript: text });
      },
      onFinal: (finalText) => {
        submitAgentCommand(finalText);
      },
      onStateChange: (state) => {
        setMicState(state);
      },
      onError: (err) => {
        console.warn('Voice error:', err);
      },
    });
  };

  const stopListening = () => {
    voiceService.stopListening();
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedInput.trim()) return;
    submitAgentCommand(typedInput.trim());
    setTypedInput('');
  };

  // State text strictly as specified: "Listening", "Understanding", "Doing"
  const stateLabel =
    micState === 'listening'
      ? 'Listening'
      : micState === 'thinking'
      ? 'Understanding'
      : micState === 'acting'
      ? 'Doing'
      : 'Ready';

  return (
    <>
      {/* 9.6: Small black circular button fixed at bottom center on mobile, bottom right on desktop */}
      <div className="fixed z-50 bottom-6 left-1/2 -translate-x-1/2 lg:left-auto lg:right-6 lg:translate-x-0">
        <button
          onClick={() => {
            const next = !isAgentBarOpen;
            setAgentBarOpen(next);
            if (next && !isHandsFree) {
              startListening();
            }
          }}
          className="w-12 h-12 rounded-full bg-black text-white dark:bg-white dark:text-black flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-transform duration-150"
          title="ShieldFlow Voice Agent"
        >
          <Mic className="w-5 h-5 stroke-[1.5]" />
        </button>
      </div>

      {/* 9.6: Expands into rounded command bar with one soft shadow */}
      <AnimatePresence>
        {isAgentBarOpen && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="fixed z-50 bottom-20 left-4 right-4 sm:left-auto sm:right-6 sm:w-[480px] bg-[var(--bg)] border border-[var(--border)] rounded-2xl shadow-xl p-5 text-[var(--text)]"
          >
            {/* Header: State label & Controls */}
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono uppercase tracking-wider text-[var(--muted)]">
                  {stateLabel}
                </span>

                {/* Thin waveform made of monochrome bars */}
                <div className="flex items-center gap-0.5 h-4">
                  {waveformBars.map((h, i) => (
                    <div
                      key={i}
                      style={{ height: micState === 'listening' ? `${h}px` : '4px' }}
                      className="w-0.5 bg-[var(--text)] rounded-full transition-all duration-75 max-h-4"
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setHandsFree(!isHandsFree)}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                    isHandsFree
                      ? 'bg-[var(--text)] text-[var(--bg)] border-[var(--text)]'
                      : 'border-[var(--border)] text-[var(--muted)]'
                  }`}
                >
                  Hands-free {isHandsFree ? 'ON' : 'OFF'}
                </button>

                <button
                  onClick={() => setMuted(!isMuted)}
                  className="p-1 rounded text-[var(--muted)] hover:text-[var(--text)]"
                  title={isMuted ? 'Unmute voice' : 'Mute voice'}
                >
                  {isMuted ? <VolumeX className="w-3.5 h-3.5 stroke-[1.5]" /> : <Volume2 className="w-3.5 h-3.5 stroke-[1.5]" />}
                </button>

                <button
                  onClick={() => setAgentBarOpen(false)}
                  className="p-1 rounded text-[var(--muted)] hover:text-[var(--text)]"
                >
                  <X className="w-3.5 h-3.5 stroke-[1.5]" />
                </button>
              </div>
            </div>

            {/* 9.6: Live transcript in large type */}
            <div className="py-4">
              {interimTranscript || cleanedTranscript ? (
                <div>
                  <div className="text-xl font-semibold tracking-tight text-[var(--text)] leading-snug">
                    "{cleanedTranscript || interimTranscript}"
                  </div>
                  {cleanedTranscript && interimTranscript && cleanedTranscript !== interimTranscript && (
                    <div className="text-xs text-[var(--muted)] mt-1 font-mono">
                      Raw: {interimTranscript}
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-xl text-[var(--muted)] font-medium">
                  {micState === 'listening' ? 'Speak naturally...' : 'Ask ShieldFlow anything in the app.'}
                </div>
              )}
            </div>

            {/* Follow-up question chip */}
            {followUpQuestion && (
              <div className="mb-4 p-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs">
                <div className="font-semibold mb-2">{followUpQuestion}</div>
                <div className="flex flex-wrap gap-2">
                  {['AED', 'first-aid kit', 'bandages', 'emergency essentials'].map((choice) => (
                    <button
                      key={choice}
                      onClick={() => submitAgentCommand(`Send a drone with ${choice}`)}
                      className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface)] text-xs font-mono"
                    >
                      {choice}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 9.6: Plan as a short checklist (○ pending, ◐ running, ● done) */}
            {activePlan.length > 0 && (
              <div className="mb-4 space-y-2 pt-2 border-t border-[var(--border)]">
                <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                  <span>Action Plan</span>
                  {confirmCountdown !== null && (
                    <span className="font-mono text-[var(--accent)] font-semibold">
                      Auto-runs in {confirmCountdown}s
                    </span>
                  )}
                </div>

                <div className="space-y-1.5 font-mono text-xs">
                  {activePlan.map((step) => {
                    const icon =
                      step.status === 'done' ? '●' : step.status === 'running' ? '◐' : '○';
                    return (
                      <div
                        key={step.id}
                        className={`flex items-center gap-2 text-xs ${
                          step.status === 'running' ? 'font-bold text-[var(--text)]' : 'text-[var(--muted)]'
                        }`}
                      >
                        <span className="text-sm leading-none">{icon}</span>
                        <span>{step.description}</span>
                      </div>
                    );
                  })}
                </div>

                {needsConfirmation && (
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      onClick={cancelCurrentPlan}
                      className="px-3 py-1.5 text-xs text-[var(--muted)] hover:text-[var(--text)] font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={confirmCurrentPlan}
                      className="px-4 py-1.5 rounded-lg bg-[var(--text)] text-[var(--bg)] text-xs font-semibold hover:opacity-90 transition-opacity"
                    >
                      Confirm
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Spoken reply if present */}
            {spokenReply && (
              <div className="mb-4 text-xs text-[var(--muted)] flex items-start gap-1.5 border-t border-[var(--border)] pt-2">
                <span className="font-semibold text-[var(--text)]">Reply:</span>
                <span>{spokenReply}</span>
              </div>
            )}

            {/* Input field: 48px, 1px border, clear focus ring */}
            <form onSubmit={handleTextSubmit} className="relative flex items-center">
              <input
                ref={inputRef}
                type="text"
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                placeholder="Type or speak (e.g. 'Request an ambulance')..."
                className="w-full h-12 px-3.5 pr-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--text)] placeholder-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--text)] transition-all"
              />
              <button
                type="submit"
                disabled={!typedInput.trim()}
                className="absolute right-2 p-1.5 text-[var(--muted)] hover:text-[var(--text)] disabled:opacity-30"
              >
                <CornerDownLeft className="w-4 h-4 stroke-[1.5]" />
              </button>
            </form>

            {/* Bottom Help Toggle */}
            <div className="mt-3 flex items-center justify-between text-[11px] text-[var(--muted)]">
              <button
                onClick={() => setShowHelpSheet(!showHelpSheet)}
                className="hover:text-[var(--text)] flex items-center gap-1 transition-colors"
              >
                <HelpCircle className="w-3.5 h-3.5 stroke-[1.5]" />
                <span>What can I say?</span>
              </button>

              <button
                onClick={micState === 'listening' ? stopListening : startListening}
                className="hover:text-[var(--text)] font-mono uppercase text-[10px]"
              >
                {micState === 'listening' ? 'Stop listening' : 'Start mic'}
              </button>
            </div>

            {/* Sample Prompts Sheet */}
            {showHelpSheet && (
              <div className="mt-3 pt-3 border-t border-[var(--border)] grid grid-cols-2 gap-1.5 text-xs max-h-36 overflow-y-auto">
                {SAMPLE_PROMPTS[language].map((p, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      submitAgentCommand(p);
                      setShowHelpSheet(false);
                    }}
                    className="p-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-left hover:bg-[var(--border)] text-[var(--text)] transition-colors"
                  >
                    "{p}"
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
