import React, { useEffect } from 'react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { LiveEmergencyMap } from '@/components/Map/LiveEmergencyMap';
import { RotateCcw } from 'lucide-react';

export const AdminCommandCenterPage: React.FC = () => {
  const {
    activeIncident,
    allIncidents,
    agentHistory,
    contacts,
    fetchActiveData,
    resetAllDemoData,
  } = useVoiceShieldStore();

  useEffect(() => {
    fetchActiveData();
  }, []);

  const activeCount = allIncidents.filter((i) => i.status === 'active').length;
  const ambulanceBusy = activeIncident?.ambulance_missions?.length ? 1 : 0;
  const ambulancesFree = Math.max(0, 3 - ambulanceBusy);
  const droneBusy = activeIncident?.drone_missions?.length ? 1 : 0;
  const dronesFree = Math.max(0, 3 - droneBusy);
  const contactsNotified = activeIncident?.notifications?.length || 0;

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text)]">
            Command Center
          </h1>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Fleet allocation and live incident supervision
          </p>
        </div>

        <button
          onClick={resetAllDemoData}
          className="h-8 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)] text-xs font-medium transition-colors flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5 stroke-[1.5]" />
          <span>Reset Fleet</span>
        </button>
      </div>

      {/* 9.7: A row of 4 big numbers (active, ambulances free, drones free, contacts notified) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 py-2 border-y border-[var(--border)]">
        <div>
          <div className="text-xs uppercase font-mono text-[var(--muted)]">Active SOS</div>
          <div className="text-4xl font-semibold tracking-tight text-[var(--text)] mt-1">
            {activeCount > 0 ? (
              <span className="text-[var(--accent)]">{activeCount}</span>
            ) : (
              '0'
            )}
          </div>
        </div>

        <div>
          <div className="text-xs uppercase font-mono text-[var(--muted)]">Ambulances Free</div>
          <div className="text-4xl font-semibold tracking-tight text-[var(--text)] mt-1">
            {ambulancesFree} / 3
          </div>
        </div>

        <div>
          <div className="text-xs uppercase font-mono text-[var(--muted)]">Drones Free</div>
          <div className="text-4xl font-semibold tracking-tight text-[var(--text)] mt-1">
            {dronesFree} / 3
          </div>
        </div>

        <div>
          <div className="text-xs uppercase font-mono text-[var(--muted)]">Contacts Notified</div>
          <div className="text-4xl font-semibold tracking-tight text-[var(--text)] mt-1">
            {contactsNotified}
          </div>
        </div>
      </div>

      {/* 9.7: Map and a timeline in two columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-2">
          <div className="text-xs uppercase font-mono text-[var(--muted)]">Tactical Position</div>
          <LiveEmergencyMap incident={activeIncident} className="h-[420px]" showBottomSheet={false} />
        </div>

        {/* Timeline Column */}
        <div className="space-y-2">
          <div className="text-xs uppercase font-mono text-[var(--muted)]">Timeline Events</div>
          <div className="divide-y divide-[var(--border)] max-h-[420px] overflow-y-auto pr-1">
            {activeIncident?.timeline_events && activeIncident.timeline_events.length > 0 ? (
              activeIncident.timeline_events.map((e) => (
                <div key={e.id} className="py-3 space-y-1 font-mono text-xs">
                  <div className="flex items-center justify-between text-[var(--muted)] text-[11px]">
                    <span>{new Date(e.timestamp).toLocaleTimeString()}</span>
                    <span>{e.event_type}</span>
                  </div>
                  <div className="font-semibold text-[var(--text)]">{e.title}</div>
                  <div className="text-[11px] text-[var(--muted)] leading-relaxed">{e.description}</div>
                </div>
              ))
            ) : (
              <div className="py-8 text-xs text-[var(--muted)] text-center">
                No active event log.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ShieldFlow Agent Audit Log (Hairline table) */}
      <div className="border-t border-[var(--border)] pt-8 space-y-3">
        <div className="text-xs uppercase font-mono text-[var(--muted)]">ShieldFlow Voice Agent Audit</div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--muted)]">
                <th className="py-2 pr-4 font-normal">Time</th>
                <th className="py-2 pr-4 font-normal">Spoken Command</th>
                <th className="py-2 pr-4 font-normal">Intent</th>
                <th className="py-2 pr-4 font-normal">Risk</th>
                <th className="py-2 font-normal">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {agentHistory.slice(0, 10).map((h) => (
                <tr key={h.id}>
                  <td className="py-2.5 pr-4 text-[var(--muted)]">
                    {new Date(h.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="py-2.5 pr-4 text-[var(--text)]">"{h.cleaned_text}"</td>
                  <td className="py-2.5 pr-4 text-[var(--muted)]">{h.intent}</td>
                  <td className="py-2.5 pr-4 uppercase">{h.risk_level}</td>
                  <td className="py-2.5 text-[var(--text)] font-semibold">{h.status}</td>
                </tr>
              ))}
              {agentHistory.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-4 text-[var(--muted)] text-center">
                    No voice actions logged yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
