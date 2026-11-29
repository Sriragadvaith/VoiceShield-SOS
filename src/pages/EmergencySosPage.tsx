import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Phone,
  CheckCircle2,
  XCircle,
  MapPin,
  Building2,
  Ambulance,
  MessageSquare,
  Users,
  Activity,
} from 'lucide-react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { getTranslations } from '@/i18n/translations';
import { voiceService } from '@/services/voice';
import { api } from '@/services/api';
import { ErrorState } from '@/components/ui/StateViews';

type SosStep = 'idle' | 'confirm' | 'countdown' | 'cancelled' | 'active';

export function EmergencySosPage() {
  const {
    language,
    settings,
    gps,
    contacts,
    hospitals,
    activeIncident,
    pendingSos,
    setPendingSos,
    setActiveIncident,
    requestGPSLocation,
    refreshDashboard,
    showToast,
  } = useVoiceShieldStore();
  const t = getTranslations(language);

  const [step, setStep] = useState<SosStep>(activeIncident ? 'active' : 'idle');
  const [countdown, setCountdown] = useState(5);
  const [selectedCategory, setSelectedCategory] = useState('general emergency');
  const [selectedPriority, setSelectedPriority] = useState('HIGH');
  const [activationSource, setActivationSource] = useState<'manual' | 'voice' | 'demo'>('manual');
  const [transcript, setTranscript] = useState('');
  const [isDemo, setIsDemo] = useState(false);
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const idempRef = useRef<string | null>(null);

  useEffect(() => {
    if (pendingSos) {
      setSelectedCategory(pendingSos.category || 'general emergency');
      setSelectedPriority(pendingSos.priority || 'HIGH');
      setActivationSource(pendingSos.activation_source || 'voice');
      setTranscript(pendingSos.transcript || '');
      setIsDemo(Boolean(pendingSos.is_demo));
      setStep('confirm');
      if (settings.spoken_responses) {
        voiceService.speak(t.emergency.confirmTitle, language);
      }
      setPendingSos(null);
    } else if (activeIncident && step === 'idle') {
      setStep('active');
    }
  }, [pendingSos, activeIncident]);

  useEffect(() => {
    if (step !== 'countdown') return;
    if (countdown <= 0) {
      createConfirmedIncident();
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [step, countdown]);

  const startConfirmation = () => {
    setErrorMsg(null);
    setStep('confirm');
    if (settings.spoken_responses) {
      voiceService.speak(t.emergency.confirmTitle, language);
    }
  };

  const handleConfirmYes = () => {
    idempRef.current = `sos-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setCountdown(5);
    setStep('countdown');
  };

  const handleCancel = () => {
    setStep('cancelled');
    setCountdown(5);
    if (settings.spoken_responses) {
      voiceService.speak(t.emergency.cancelledTitle, language);
    }
  };

  const createConfirmedIncident = async () => {
    setCreating(true);
    setErrorMsg(null);
    try {
      let currentGps = gps;
      if (currentGps.latitude === null) {
        currentGps = await requestGPSLocation();
      }
      const created = await api.createIncident({
        category: selectedCategory,
        priority: selectedPriority,
        activation_source: activationSource,
        latitude: currentGps.latitude,
        longitude: currentGps.longitude,
        accuracy: currentGps.accuracy,
        address: currentGps.label || '',
        transcript,
        language,
        is_demo: isDemo,
        is_simulated: isDemo,
        idempotencyKey: idempRef.current || undefined,
      });
      setActiveIncident(created);
      await refreshDashboard();
      setStep('active');
      showToast(`${created.incident_code} ${t.emergency.statusTitle}`);
    } catch (err: any) {
      setErrorMsg(err?.message || t.common.error);
      setStep('confirm');
    } finally {
      setCreating(false);
    }
  };

  const handleResolve = async () => {
    if (!activeIncident) return;
    try {
      await api.resolveIncident(activeIncident.id, 'Marked resolved by user');
      setActiveIncident(null);
      await refreshDashboard();
      setStep('idle');
      showToast('Incident marked resolved');
    } catch (err: any) {
      setErrorMsg(err?.message || t.common.error);
    }
  };

  const categories = [
    'medical emergency',
    'road accident',
    'fire',
    'personal safety threat',
    'general emergency',
  ];

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)]">{t.emergency.title}</h1>
        <p className="text-lg sm:text-xl text-[var(--muted)] max-w-2xl">{t.emergency.subtitle}</p>
      </div>

      {errorMsg && <ErrorState message={errorMsg} />}

      {/* IDLE */}
      {step === 'idle' && (
        <section className="p-8 sm:p-10 rounded-3xl border border-[var(--border)] bg-white space-y-6">
          <div className="space-y-3">
            <label htmlFor="sos-cat-select" className="block text-lg font-bold text-[var(--text)]">
              {t.emergency.category}
            </label>
            <select
              id="sos-cat-select"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full max-w-md min-h-[56px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-lg font-medium text-[var(--text)]"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 pt-2">
            <button
              type="button"
              onClick={startConfirmation}
              className="flex-1 min-h-[84px] px-8 rounded-2xl bg-[var(--terracotta)] text-white text-2xl font-extrabold hover:bg-[var(--critical)] cursor-pointer flex items-center justify-center gap-3 shadow-lg transition-colors"
            >
              <AlertTriangle className="w-8 h-8" aria-hidden="true" />
              <span>{t.emergency.activateBtn}</span>
            </button>

            <a
              href="tel:112"
              className="min-h-[84px] px-8 rounded-2xl border-2 border-[var(--text)] bg-white text-[var(--text)] text-xl font-bold flex items-center justify-center gap-3 no-underline hover:bg-[var(--bg-secondary)] transition-colors"
            >
              <Phone className="w-6 h-6" aria-hidden="true" />
              <span>{t.call112Now}</span>
            </a>
          </div>
        </section>
      )}

      {/* CONFIRM */}
      {step === 'confirm' && (
        <section
          className="p-8 sm:p-10 rounded-3xl border-2 border-[var(--terracotta)] bg-[var(--terracotta-light)] space-y-6"
          role="region"
          aria-labelledby="sos-confirm-heading"
        >
          <div className="space-y-2">
            <h2 id="sos-confirm-heading" className="text-2xl sm:text-3xl font-extrabold text-[var(--text)]">
              {t.emergency.confirmTitle}
            </h2>
            <p className="text-lg text-[var(--text-secondary)]">{t.emergency.confirmDesc}</p>
            <p className="text-base font-semibold text-[var(--text)]">
              {t.emergency.category}: {selectedCategory.toUpperCase()}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <button
              type="button"
              onClick={handleConfirmYes}
              className="flex-1 min-h-[72px] px-8 rounded-2xl bg-[var(--terracotta)] text-white text-xl font-extrabold hover:bg-[var(--critical)] cursor-pointer shadow-lg transition-colors"
            >
              {t.emergency.yesGetHelp}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="flex-1 min-h-[72px] px-8 rounded-2xl border-2 border-[var(--border)] bg-white text-[var(--text)] text-xl font-bold hover:bg-[var(--bg-secondary)] cursor-pointer transition-colors"
            >
              {t.emergency.cancel}
            </button>
          </div>
        </section>
      )}

      {/* COUNTDOWN */}
      {step === 'countdown' && (
        <section
          className="p-8 sm:p-12 rounded-3xl border-2 border-[var(--terracotta)] bg-white text-center space-y-6"
          aria-live="assertive"
        >
          <p className="text-xl font-semibold text-[var(--muted)]">
            {t.emergency.countdownTitle}
          </p>
          <div className="text-8xl sm:text-9xl font-black text-[var(--terracotta)] tabular-nums">
            {creating ? '…' : countdown}
          </div>
          <p className="text-lg text-[var(--muted)]">{t.emergency.seconds}</p>

          <button
            type="button"
            onClick={handleCancel}
            disabled={creating}
            className="w-full max-w-md mx-auto min-h-[72px] px-8 rounded-2xl bg-[var(--text)] text-white text-2xl font-bold cursor-pointer shadow-lg"
          >
            {t.emergency.cancelCountdown}
          </button>
        </section>
      )}

      {/* CANCELLED */}
      {step === 'cancelled' && (
        <section className="p-8 rounded-2xl border border-[var(--border)] bg-white space-y-5">
          <div className="flex items-center gap-3">
            <XCircle className="w-8 h-8 text-[var(--muted)]" aria-hidden="true" />
            <div>
              <h2 className="text-2xl font-bold text-[var(--text)]">{t.emergency.cancelledTitle}</h2>
              <p className="text-lg text-[var(--muted)]">{t.emergency.cancelledDesc}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setStep('idle')}
            className="min-h-[56px] px-6 rounded-xl bg-[var(--forest)] text-white font-bold text-base cursor-pointer shadow-sm"
          >
            {t.common.back}
          </button>
        </section>
      )}

      {/* ACTIVE */}
      {step === 'active' && activeIncident && (
        <div className="space-y-6">
          <section className="p-6 sm:p-8 rounded-3xl border-2 border-[var(--terracotta)] bg-white space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-8 h-8 text-[var(--terracotta)] shrink-0" aria-hidden="true" />
                <div>
                  <h2 className="text-2xl font-extrabold text-[var(--text)]">{t.emergency.statusTitle}</h2>
                  <p className="text-base text-[var(--muted)]">
                    {t.emergency.incidentId}: <strong className="text-[var(--text)]">{activeIncident.incident_code}</strong>
                  </p>
                </div>
              </div>

              <a
                href="tel:112"
                className="inline-flex items-center justify-center gap-2 min-h-[60px] px-7 rounded-xl bg-[var(--terracotta)] text-white font-bold text-lg no-underline shadow-sm"
              >
                <Phone className="w-5 h-5" aria-hidden="true" />
                <span>{t.call112Now}</span>
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-base">
              <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)]">
                <div className="text-sm text-[var(--muted)]">{t.emergency.category}</div>
                <div className="font-bold uppercase mt-1">{activeIncident.category}</div>
              </div>
              <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)]">
                <div className="text-sm text-[var(--muted)]">{t.emergency.dateTime}</div>
                <div className="font-semibold mt-1">
                  {new Date(activeIncident.created_at).toLocaleString()}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)]">
                <div className="text-sm text-[var(--muted)]">{t.emergency.location}</div>
                <div className="font-semibold mt-1 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {activeIncident.latitude !== null && activeIncident.longitude !== null
                      ? `${activeIncident.latitude.toFixed(4)}, ${activeIncident.longitude.toFixed(4)}`
                      : activeIncident.address || t.emergency.locationUnavailable}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-sm text-[var(--muted)]">{t.emergency.call112Note}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              <Link
                to="/communication"
                className="flex items-center justify-center gap-2 min-h-[56px] px-4 rounded-xl bg-[var(--forest)] text-white font-semibold text-base no-underline shadow-sm"
              >
                <MessageSquare className="w-5 h-5" aria-hidden="true" />
                <span>{t.emergency.openComms}</span>
              </Link>
              <Link
                to="/hospitals"
                className="flex items-center justify-center gap-2 min-h-[56px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text)] font-semibold text-base no-underline hover:bg-[var(--surface-secondary)] transition-colors"
              >
                <Building2 className="w-5 h-5" aria-hidden="true" />
                <span>{t.emergency.openHospitals}</span>
              </Link>
              <Link
                to="/ambulance"
                className="flex items-center justify-center gap-2 min-h-[56px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text)] font-semibold text-base no-underline hover:bg-[var(--surface-secondary)] transition-colors"
              >
                <Ambulance className="w-5 h-5" aria-hidden="true" />
                <span>{t.emergency.openAmbulance}</span>
              </Link>
              <Link
                to="/response"
                className="flex items-center justify-center gap-2 min-h-[56px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text)] font-semibold text-base no-underline hover:bg-[var(--surface-secondary)] transition-colors"
              >
                <Activity className="w-5 h-5" aria-hidden="true" />
                <span>{t.emergency.openResponse}</span>
              </Link>
            </div>

            <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-base text-[var(--muted)]">
                <Users className="w-5 h-5" aria-hidden="true" />
                <span>
                  {t.dashboard.trustedContactsCount}: {contacts.length}
                </span>
              </div>
              <button
                type="button"
                onClick={handleResolve}
                className="min-h-[56px] px-6 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text)] font-bold text-base hover:bg-[var(--surface-secondary)] cursor-pointer transition-colors"
              >
                {t.emergency.markResolved}
              </button>
            </div>
          </section>

          {hospitals.length > 0 && (
            <section className="p-6 rounded-2xl border border-[var(--border)] bg-white space-y-4">
              <h3 className="text-xl font-bold text-[var(--text)]">{t.nav.hospitals}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {hospitals.slice(0, 2).map((h) => (
                  <div key={h.id} className="p-4 rounded-xl border border-[var(--border)] bg-[var(--sage-light)] space-y-1.5">
                    <div className="font-bold text-lg">{h.name}</div>
                    <div className="text-sm text-[var(--text-secondary)]">{h.address}</div>
                    {h.distance_km !== null && (
                      <div className="text-sm font-semibold text-[var(--forest)]">{h.distance_km} km</div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
