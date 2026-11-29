import React, { useEffect } from 'react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { LiveEmergencyMap } from '@/components/Map/LiveEmergencyMap';
import { PhoneCall, RotateCcw } from 'lucide-react';

export const LiveTrackingPage: React.FC = () => {
  const { activeIncident, fetchActiveData, resetAllDemoData } = useVoiceShieldStore();

  useEffect(() => {
    fetchActiveData();
  }, []);

  const activeAmb = activeIncident?.ambulance_missions?.[activeIncident.ambulance_missions.length - 1];
  const activeDrone = activeIncident?.drone_missions?.[activeIncident.drone_missions.length - 1];

  return (
    <div className="space-y-6">
      {/* 9.7: Live Tracking Full-Bleed Map */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text)]">
            Live Incident Tracking
          </h1>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            {activeIncident ? `${activeIncident.category} • ${activeIncident.address}` : 'Standby mode • Demo location'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="tel:112"
            onClick={(e) => {
              if (!confirm('Dial official emergency 112?')) e.preventDefault();
            }}
            className="h-8 px-3 rounded-lg bg-[var(--accent)] text-white text-xs font-semibold flex items-center gap-1.5 hover:opacity-90 transition-opacity"
          >
            <PhoneCall className="w-3 h-3 stroke-[1.5]" />
            <span>Call 112</span>
          </a>

          <button
            onClick={resetAllDemoData}
            className="h-8 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)] text-xs font-medium transition-colors"
          >
            Reset
          </button>
        </div>
      </div>

      {/* 9.7: Map full-bleed with bottom sheet */}
      <div className="relative w-full h-[520px] rounded-2xl overflow-hidden border border-[var(--border)]">
        <LiveEmergencyMap incident={activeIncident} className="h-full" showBottomSheet={true} />
      </div>

      {/* Event Timeline (Hairline rows) */}
      <div className="border-t border-[var(--border)] pt-6 space-y-4">
        <div className="text-xs font-mono uppercase text-[var(--muted)] tracking-wider">
          Incident Event Log
        </div>

        <div className="divide-y divide-[var(--border)] font-mono text-xs">
          {activeIncident?.timeline_events && activeIncident.timeline_events.length > 0 ? (
            activeIncident.timeline_events.map((e) => (
              <div key={e.id} className="py-2.5 flex items-center justify-between text-[var(--text)]">
                <div className="flex items-center gap-2">
                  <span className="text-[var(--muted)]">•</span>
                  <span>{e.title}</span>
                  <span className="text-[var(--muted)] hidden sm:inline">— {e.description}</span>
                </div>
                <div className="text-[var(--muted)] text-[11px]">
                  {new Date(e.timestamp).toLocaleTimeString()}
                </div>
              </div>
            ))
          ) : (
            <div className="py-4 text-xs text-[var(--muted)]">
              No active events. Start a scenario to view real-time log.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
