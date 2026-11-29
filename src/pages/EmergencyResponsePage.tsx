import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ambulance, Plane, Phone, Clock, AlertTriangle, Building2, MessageSquare } from 'lucide-react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { getTranslations } from '@/i18n/translations';
import { api } from '@/services/api';
import { Incident, ResponseSimulation } from '@/types/voiceshield';
import { ErrorState, LoadingState } from '@/components/ui/StateViews';

const AMB_STATES = ['Not requested','Demo request created','Simulated unit assigned','Simulated en route','Demo completed'];
const DRONE_STATES = ['Not requested','Demo initiated','Simulated drone assigned','Simulated delivery in progress','Demo completed'];

export function EmergencyResponsePage() {
  const { language, activeIncident, contacts, hospitals, emergencyServices, refreshDashboard, showToast } = useVoiceShieldStore();
  const t = getTranslations(language);
  const [incident, setIncident] = useState<Incident | null>(activeIncident);
  const [simulations, setSimulations] = useState<ResponseSimulation[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadResponse = async (incId: string) => {
    setLoading(true); setErrorMsg(null);
    try { const data = await api.getIncidentResponse(incId); setIncident(data.incident); setSimulations(data.simulations); }
    catch (err: any) { setErrorMsg(err?.message || t.common.error); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (activeIncident) loadResponse(activeIncident.id); }, [activeIncident?.id]);

  const advanceSimulation = async (type: 'ambulance' | 'drone', currentStatus: string) => {
    if (!incident) return;
    const states = type === 'ambulance' ? AMB_STATES : DRONE_STATES;
    const idx = states.indexOf(currentStatus);
    const nextStatus = states[Math.min(states.length - 1, idx + 1)];
    try { await api.updateResponseSimulation(incident.id, type, nextStatus); await loadResponse(incident.id); await refreshDashboard(); showToast(`${type.toUpperCase()} demo: ${nextStatus}`); }
    catch (err: any) { setErrorMsg(err?.message || t.common.error); }
  };

  const resetSimulation = async (type: 'ambulance' | 'drone') => {
    if (!incident) return;
    try { await api.updateResponseSimulation(incident.id, type, 'Not requested'); await loadResponse(incident.id); showToast(`${type.toUpperCase()} demo reset`); }
    catch (err: any) { setErrorMsg(err?.message || t.common.error); }
  };

  if (!activeIncident && !incident) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)]">{t.response.title}</h1>
        <div className="p-10 rounded-2xl border border-[var(--border)] bg-white space-y-4">
          <p className="text-lg text-[var(--muted)]">{t.response.noIncident}</p>
          <div className="flex flex-wrap gap-3">
            <Link to="/emergency" className="inline-flex items-center gap-2 min-h-[56px] px-6 rounded-xl bg-[var(--terracotta)] text-white font-bold no-underline shadow-sm">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" /><span>{t.nav.emergency}</span>
            </Link>
            <Link to="/demo" className="inline-flex items-center gap-2 min-h-[56px] px-6 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text)] font-bold no-underline">
              <span>{t.nav.demo}</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const ambSim = simulations.find((s) => s.response_type === 'ambulance');
  const droneSim = simulations.find((s) => s.response_type === 'drone');
  const ambStatus = ambSim?.status || 'Not requested';
  const droneStatus = droneSim?.status || 'Not requested';

  const renderSimCard = (title: string, icon: React.ReactNode, banner: string, states: string[], currentStatus: string, type: 'ambulance' | 'drone') => (
    <section className="p-6 rounded-2xl border border-[var(--border)] bg-white space-y-4">
      <div className="px-3.5 py-2 rounded-lg bg-[var(--amber-light)] border border-[var(--amber)]/20 text-xs font-extrabold tracking-wide uppercase text-[var(--text)]">{banner}</div>
      <div className="flex items-center gap-3">{icon}<h2 className="text-xl font-bold">{title}</h2></div>
      <div className="space-y-2">
        {states.map((st) => {
          const active = st === currentStatus;
          return (
            <div key={st} className={`px-4 py-2.5 rounded-xl border text-base transition-colors ${active ? 'bg-[var(--forest)] text-white border-[var(--forest)] font-bold' : 'bg-[var(--bg-secondary)] border-[var(--border)] text-[var(--muted)]'}`}>{st}</div>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-2.5 pt-2">
        <button type="button" onClick={() => advanceSimulation(type, currentStatus)} disabled={currentStatus === 'Demo completed'} className="flex-1 min-h-[52px] px-4 rounded-xl bg-[var(--forest)] text-white font-bold text-base disabled:opacity-40 cursor-pointer shadow-sm">{t.response.advanceSim}</button>
        <button type="button" onClick={() => resetSimulation(type)} className="min-h-[52px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text)] font-semibold text-base cursor-pointer hover:bg-[var(--surface-secondary)] transition-colors">{t.response.resetSim}</button>
      </div>
    </section>
  );

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)]">{t.response.title}</h1>
        <p className="text-lg sm:text-xl text-[var(--muted)]">{t.response.subtitle}</p>
      </div>
      {errorMsg && <ErrorState message={errorMsg} />}
      {loading && !incident && <LoadingState message={t.common.loading} />}
      {incident && (
        <>
          <section className="p-6 rounded-2xl border border-[var(--border)] bg-white space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm text-[var(--muted)]">{t.emergency.incidentId}: {incident.incident_code}</div>
                <h2 className="text-2xl font-extrabold uppercase text-[var(--text)]">{incident.category}</h2>
              </div>
              <a href="tel:112" className="inline-flex items-center gap-2 min-h-[56px] px-6 rounded-xl bg-[var(--terracotta)] text-white font-bold no-underline shadow-sm">
                <Phone className="w-5 h-5" aria-hidden="true" /><span>{t.call112Now}</span>
              </a>
            </div>
            <div className="flex flex-wrap gap-4 text-base text-[var(--muted)]">
              <span>Status: <strong className="text-[var(--text)] uppercase">{incident.status}</strong></span>
              <span>Source: <strong className="text-[var(--text)]">{incident.activation_source}</strong></span>
              <span>Contacts: <strong className="text-[var(--text)]">{contacts.length}</strong></span>
            </div>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {renderSimCard(t.response.ambSimTitle, <Ambulance className="w-7 h-7 text-[var(--terracotta)]" aria-hidden="true" />, t.response.ambSimBanner, AMB_STATES, ambStatus, 'ambulance')}
            {renderSimCard(t.response.droneSimTitle, <Plane className="w-7 h-7 text-[var(--teal)]" aria-hidden="true" />, t.response.droneSimBanner, DRONE_STATES, droneStatus, 'drone')}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { to: '/hospitals', icon: <Building2 className="w-5 h-5" aria-hidden="true" />, label: `${t.nav.hospitals} (${hospitals.length})` },
              { to: '/ambulance', icon: <Ambulance className="w-5 h-5" aria-hidden="true" />, label: `${t.nav.ambulance} (${emergencyServices.length})` },
              { to: '/communication', icon: <MessageSquare className="w-5 h-5" aria-hidden="true" />, label: t.nav.communication },
            ].map((lnk) => (
              <Link key={lnk.to} to={lnk.to} className="flex items-center gap-3 p-5 rounded-xl border border-[var(--border)] bg-white text-[var(--text)] font-bold no-underline hover:bg-[var(--bg-secondary)] transition-colors">
                {lnk.icon}<span>{lnk.label}</span>
              </Link>
            ))}
          </div>

          <section className="p-6 rounded-2xl border border-[var(--border)] bg-white space-y-4">
            <h2 className="text-xl font-bold flex items-center gap-2"><Clock className="w-5 h-5 text-[var(--teal)]" aria-hidden="true" /><span>{t.response.timelineTitle}</span></h2>
            <div className="space-y-3">
              {incident.timeline_events.map((ev) => (
                <div key={ev.id} className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-base">{ev.title}</span>
                    <span className="text-xs text-[var(--muted)]">{new Date(ev.timestamp).toLocaleString()}</span>
                  </div>
                  <p className="text-sm text-[var(--muted)] mt-1">{ev.description}</p>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
