import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { PhoneCall, ArrowRight, Mic, MapPin, Ambulance, Plane } from 'lucide-react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { EmergencyCategory, EmergencyPriority } from '@/types/voiceshield';
import { voiceService } from '@/services/voice';

export const UserDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    userLocation,
    requestGPSLocation,
    activeIncident,
    startSosWorkflow,
    cancelSosCountdown,
    language,
  } = useVoiceShieldStore();

  const [localCountdown, setLocalCountdown] = useState<number | null>(null);

  useEffect(() => {
    requestGPSLocation();
  }, []);

  const handleTriggerSOS = () => {
    // 5-second countdown as specified
    setLocalCountdown(5);
    voiceService.speak('Starting emergency SOS in 5 seconds. Press cancel to stop.', language);

    let count = 5;
    const interval = setInterval(async () => {
      count -= 1;
      if (count <= 0) {
        clearInterval(interval);
        setLocalCountdown(null);
        await startSosWorkflow('general emergency', 'HIGH', 'Manual 1-Tap SOS Button');
        navigate('/tracking');
      } else {
        setLocalCountdown(count);
      }
    }, 1000);

    (window as any).__sosInterval = interval;
  };

  const handleCancel = () => {
    if ((window as any).__sosInterval) {
      clearInterval((window as any).__sosInterval);
      (window as any).__sosInterval = null;
    }
    setLocalCountdown(null);
    cancelSosCountdown();
  };

  return (
    <div className="py-8 space-y-12 max-w-xl mx-auto">
      {/* 9.7: Centered SOS Circle */}
      <div className="flex flex-col items-center justify-center text-center pt-4">
        <div className="relative flex items-center justify-center">
          {/* Slow subtle pulse ring */}
          <div className="absolute w-56 h-56 rounded-full border border-[var(--accent)] opacity-20 animate-ping duration-[3s] pointer-events-none" />

          <button
            onClick={localCountdown === null ? handleTriggerSOS : handleCancel}
            className="relative z-10 w-48 h-48 rounded-full bg-[var(--accent)] text-white font-semibold text-2xl flex flex-col items-center justify-center shadow-lg active:scale-95 transition-transform duration-150 focus:outline-none"
          >
            {localCountdown !== null ? (
              <>
                <span className="text-5xl font-mono font-bold">{localCountdown}</span>
                <span className="text-xs uppercase font-mono tracking-wider mt-1 text-white/80">
                  Cancel
                </span>
              </>
            ) : (
              <>
                <span className="text-3xl font-bold tracking-tight">SOS</span>
                <span className="text-xs uppercase font-mono tracking-wider text-white/80 mt-1">
                  Hold or Tap
                </span>
              </>
            )}
          </button>
        </div>

        {/* 9.7: The status line below it */}
        <div className="mt-6 text-sm text-[var(--muted)] flex items-center gap-2">
          {activeIncident ? (
            <span className="inline-flex items-center gap-1.5 text-[var(--text)] font-semibold">
              <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />
              Active Emergency ({activeIncident.category})
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-neutral-400" />
              Standby • Location: {userLocation.address}
            </span>
          )}
        </div>

        {localCountdown !== null && (
          <div className="mt-4">
            <button
              onClick={handleCancel}
              className="h-10 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold hover:bg-[var(--border)] transition-colors"
            >
              Cancel Countdown
            </button>
          </div>
        )}
      </div>

      {/* 9.7: Short list of quick actions as text rows */}
      <div className="border-t border-[var(--border)] divide-y divide-[var(--border)]">
        <button
          onClick={() => navigate('/voice')}
          className="w-full py-4 flex items-center justify-between text-left hover:text-[var(--muted)] transition-colors group"
        >
          <div>
            <div className="text-sm font-semibold text-[var(--text)]">Voice Activation</div>
            <div className="text-xs text-[var(--muted)]">Speak your emergency in EN, TE, or HI</div>
          </div>
          <ArrowRight className="w-4 h-4 stroke-[1.5] text-[var(--muted)] group-hover:translate-x-1 transition-transform" />
        </button>

        <button
          onClick={() => navigate('/tracking')}
          className="w-full py-4 flex items-center justify-between text-left hover:text-[var(--muted)] transition-colors group"
        >
          <div>
            <div className="text-sm font-semibold text-[var(--text)]">Live Tactical Map</div>
            <div className="text-xs text-[var(--muted)]">Track simulated ambulance & drone flight</div>
          </div>
          <ArrowRight className="w-4 h-4 stroke-[1.5] text-[var(--muted)] group-hover:translate-x-1 transition-transform" />
        </button>

        <button
          onClick={() => navigate('/ambulance')}
          className="w-full py-4 flex items-center justify-between text-left hover:text-[var(--muted)] transition-colors group"
        >
          <div>
            <div className="text-sm font-semibold text-[var(--text)]">Request Ambulance</div>
            <div className="text-xs text-[var(--muted)]">Select ALS/BLS unit from Apollo Hub</div>
          </div>
          <ArrowRight className="w-4 h-4 stroke-[1.5] text-[var(--muted)] group-hover:translate-x-1 transition-transform" />
        </button>

        <button
          onClick={() => navigate('/drone')}
          className="w-full py-4 flex items-center justify-between text-left hover:text-[var(--muted)] transition-colors group"
        >
          <div>
            <div className="text-sm font-semibold text-[var(--text)]">Deploy Medical Drone</div>
            <div className="text-xs text-[var(--muted)]">AED, first-aid, or trauma essentials</div>
          </div>
          <ArrowRight className="w-4 h-4 stroke-[1.5] text-[var(--muted)] group-hover:translate-x-1 transition-transform" />
        </button>

        <div className="py-4 flex items-center justify-between text-left">
          <div>
            <div className="text-sm font-semibold text-[var(--text)]">Emergency Telephone</div>
            <div className="text-xs text-[var(--muted)]">Official direct emergency call line</div>
          </div>
          <a
            href="tel:112"
            onClick={(e) => {
              if (!confirm('Dial 112 from your phone?')) e.preventDefault();
            }}
            className="text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            Call 112
          </a>
        </div>
      </div>
    </div>
  );
};
