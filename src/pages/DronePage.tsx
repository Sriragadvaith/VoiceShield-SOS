import React, { useEffect, useState } from 'react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { Plane, CheckCircle2 } from 'lucide-react';
import { LiveEmergencyMap } from '@/components/Map/LiveEmergencyMap';

const STEPS = ['Requested', 'Assigned', 'In Flight', 'Landed', 'Delivered'];

const PAYLOAD_OPTIONS: { id: 'AED' | 'first-aid kit' | 'bandages and supplies' | 'emergency essentials'; label: string; details: string }[] = [
  { id: 'AED', label: 'Automated External Defibrillator (AED)', details: 'High-voltage cardiac shock module' },
  { id: 'first-aid kit', label: 'First-Aid Trauma Kit', details: 'Antiseptics, burn dressings, shears' },
  { id: 'bandages and supplies', label: 'Bandages & Tourniquets', details: 'Arterial bleed compression wrap' },
  { id: 'emergency essentials', label: 'Emergency Essentials', details: 'Glucose, oral electrolytes, foil wrap' },
];

const LANDING_ZONES = [
  'Parking Lot A (Open Air)',
  'Building Rooftop / Balcony',
  'Public Park / Open Field',
];

export const DronePage: React.FC = () => {
  const { activeIncident, dispatchDrone, confirmDrone, fetchActiveData } = useVoiceShieldStore();
  const [payload, setPayload] = useState<'AED' | 'first-aid kit' | 'bandages and supplies' | 'emergency essentials'>('AED');
  const [landingZone, setLandingZone] = useState<string>(LANDING_ZONES[0]);

  useEffect(() => {
    fetchActiveData();
  }, []);

  const mission = activeIncident?.drone_missions?.[activeIncident.drone_missions.length - 1];
  const currentStep = mission ? mission.status : 'Requested';
  const currentStepIndex = STEPS.indexOf(currentStep);

  return (
    <div className="py-6 space-y-12 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text)]">
            Medical Drone Delivery
          </h1>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Autonomous high-speed aerial UAS payload dispatch
          </p>
        </div>

        {mission?.status === 'Landed' ? (
          <button
            onClick={() => confirmDrone(mission.id)}
            className="h-10 px-4 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs font-semibold hover:opacity-90 transition-opacity"
          >
            Confirm Delivery
          </button>
        ) : (
          <button
            onClick={() => dispatchDrone(payload)}
            className="h-10 px-4 rounded-xl bg-[var(--text)] text-[var(--bg)] text-xs font-semibold hover:opacity-90 transition-opacity"
          >
            Launch Drone ({payload})
          </button>
        )}
      </div>

      {/* 9.7: Stepper (thin line with filled and empty circles) */}
      <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="text-xs font-mono uppercase text-[var(--muted)] mb-6">Flight Status</div>

        <div className="relative flex items-center justify-between">
          <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-px bg-[var(--border)]" />

          {STEPS.map((step, idx) => {
            const isCompleted = idx < currentStepIndex;
            const isCurrent = idx === currentStepIndex;

            return (
              <div key={step} className="relative z-10 flex flex-col items-center">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono transition-colors ${
                    isCompleted || isCurrent
                      ? 'bg-black text-white dark:bg-white dark:text-black font-bold'
                      : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--muted)]'
                  }`}
                >
                  {isCompleted ? '●' : isCurrent ? '●' : '○'}
                </div>
                <span
                  className={`mt-2 text-xs font-mono ${
                    isCurrent ? 'font-bold text-[var(--text)]' : 'text-[var(--muted)]'
                  }`}
                >
                  {step}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 9.7: Payload selector as simple radio rows */}
      <div className="border-t border-[var(--border)] pt-6 space-y-3">
        <div className="text-xs font-mono uppercase text-[var(--muted)]">Select Medical Payload</div>

        <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
          {PAYLOAD_OPTIONS.map((opt) => (
            <label
              key={opt.id}
              className="py-3 flex items-center justify-between cursor-pointer hover:bg-[var(--surface)] px-2 transition-colors"
            >
              <div>
                <div className="text-sm font-medium text-[var(--text)]">{opt.label}</div>
                <div className="text-xs text-[var(--muted)]">{opt.details}</div>
              </div>
              <input
                type="radio"
                name="payload"
                checked={payload === opt.id}
                onChange={() => setPayload(opt.id)}
                className="w-4 h-4 accent-black dark:accent-white"
              />
            </label>
          ))}
        </div>
      </div>

      {/* Landing zone selector */}
      <div className="space-y-2">
        <label className="text-xs font-mono uppercase text-[var(--muted)]">Landing Zone</label>
        <select
          value={landingZone}
          onChange={(e) => setLandingZone(e.target.value)}
          className="w-full h-12 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--text)]"
        >
          {LANDING_ZONES.map((lz) => (
            <option key={lz} value={lz}>
              {lz}
            </option>
          ))}
        </select>
      </div>

      {/* 9.7: Key facts in a two-column definition list */}
      <div className="border-t border-[var(--border)] pt-6">
        <div className="text-xs font-mono uppercase text-[var(--muted)] mb-4">
          Drone Specifications & Flight Data
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-8 text-sm">
          <div className="flex justify-between py-2 border-b border-[var(--border)]">
            <dt className="text-[var(--muted)]">UAS Identifier</dt>
            <dd className="font-mono font-semibold text-[var(--text)]">{mission?.drone_id || 'AERO-RESCUE-01'}</dd>
          </div>

          <div className="flex justify-between py-2 border-b border-[var(--border)]">
            <dt className="text-[var(--muted)]">Selected Payload</dt>
            <dd className="text-[var(--text)] font-medium">{mission?.payload || payload}</dd>
          </div>

          <div className="flex justify-between py-2 border-b border-[var(--border)]">
            <dt className="text-[var(--muted)]">Cruising Speed</dt>
            <dd className="font-mono text-[var(--text)]">75 km/h</dd>
          </div>

          <div className="flex justify-between py-2 border-b border-[var(--border)]">
            <dt className="text-[var(--muted)]">Flight ETA</dt>
            <dd className="font-mono font-semibold text-[var(--text)]">
              {mission ? `${mission.eta_seconds} seconds (demo)` : '30 seconds (demo)'}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
};
