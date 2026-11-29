import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Play, Mic, Shield, Plane } from 'lucide-react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { triggerDemoScenario } = useVoiceShieldStore();

  return (
    <div className="py-12 md:py-20 space-y-16">
      {/* 9.7: Headline, subline, two buttons */}
      <div className="max-w-2xl">
        <h1 className="text-4xl sm:text-6xl font-semibold tracking-[-0.02em] leading-tight text-[var(--text)]">
          Say it. Help is on the way.
        </h1>

        <p className="mt-5 text-base sm:text-lg text-[var(--muted)] leading-relaxed">
          Voice-operated emergency response prototype. Speak in English, Telugu, or Hindi to dispatch simulated ground ambulances and autonomous medical drones.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            onClick={() => navigate('/dashboard')}
            className="h-12 px-6 rounded-xl bg-[var(--text)] text-[var(--bg)] font-medium text-sm flex items-center gap-2 hover:opacity-90 transition-opacity"
          >
            <span>Start</span>
            <ArrowRight className="w-4 h-4 stroke-[1.5]" />
          </button>

          <button
            onClick={() => {
              triggerDemoScenario('road_accident');
              navigate('/tracking');
            }}
            className="h-12 px-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] font-medium text-sm hover:bg-[var(--border)] transition-colors flex items-center gap-2"
          >
            <Play className="w-3.5 h-3.5 fill-current stroke-[1.5]" />
            <span>Run demo</span>
          </button>
        </div>
      </div>

      {/* 9.7: Three quiet feature rows separated by hairlines */}
      <div className="border-t border-[var(--border)] divide-y divide-[var(--border)]">
        <div className="py-6 flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div className="text-xs uppercase font-mono tracking-wider text-[var(--muted)] w-48">
            01 / Voice Engine
          </div>
          <div className="md:w-1/3 text-sm font-semibold text-[var(--text)]">
            Continuous Trilingual Speech
          </div>
          <div className="md:w-1/2 text-sm text-[var(--muted)] leading-relaxed">
            Interim classification in English, Telugu, and Hindi. Handles code-mixed utterances, phonetic mishearings, and drills without false alarms.
          </div>
        </div>

        <div className="py-6 flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div className="text-xs uppercase font-mono tracking-wider text-[var(--muted)] w-48">
            02 / ShieldFlow Agent
          </div>
          <div className="md:w-1/3 text-sm font-semibold text-[var(--text)]">
            Wispr Flow Real-Time Action
          </div>
          <div className="md:w-1/2 text-sm text-[var(--muted)] leading-relaxed">
            Live text cleaning and slot filling. Resolves self-corrections on the fly, plans multi-step dispatches, and navigates the interface.
          </div>
        </div>

        <div className="py-6 flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div className="text-xs uppercase font-mono tracking-wider text-[var(--muted)] w-48">
            03 / Dual Dispatch
          </div>
          <div className="md:w-1/3 text-sm font-semibold text-[var(--text)]">
            Ambulances & Aerial Drones
          </div>
          <div className="md:w-1/2 text-sm text-[var(--muted)] leading-relaxed">
            Coordinated Advanced Life Support ambulances and medical drones delivering defibrillators (AED) and trauma kits on a monochrome map.
          </div>
        </div>
      </div>

      {/* Safety Notice Strip */}
      <div className="pt-4 text-xs text-[var(--muted)] flex items-center justify-between border-t border-[var(--border)]">
        <span>Disclaimer: AI output is suggested triage, never a medical diagnosis.</span>
        <span className="font-mono text-[11px]">Prototype Simulation</span>
      </div>
    </div>
  );
};
