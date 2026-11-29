import React, { useState } from 'react';
import { Phone, MapPin, ExternalLink, Info, CheckCircle2 } from 'lucide-react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { getTranslations } from '@/i18n/translations';

export function AmbulancePage() {
  const { language, emergencyServices, gps, requestGPSLocation } = useVoiceShieldStore();
  const t = getTranslations(language);
  const [confirmedPrep, setConfirmedPrep] = useState(false);

  const handleConfirm = async () => {
    setConfirmedPrep(true);
    if (gps.latitude === null) {
      await requestGPSLocation();
    }
  };

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)]">{t.ambulance.title}</h1>
        <p className="text-lg sm:text-xl text-[var(--muted)] max-w-2xl">{t.ambulance.subtitle}</p>
      </div>

      {/* Notice */}
      <div className="p-5 rounded-2xl bg-[var(--amber-light)] border border-[var(--amber)]/30 flex items-start gap-3">
        <Info className="w-6 h-6 text-[var(--amber)] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-base font-medium text-[var(--text)]">{t.ambulance.honestNotice}</p>
      </div>

      {/* Prep Workflow */}
      <section className="p-6 sm:p-8 rounded-2xl border border-[var(--border)] bg-white space-y-5">
        <h2 className="text-2xl font-extrabold text-[var(--text)]">{t.ambulance.requestStepTitle}</h2>
        {!confirmedPrep ? (
          <div className="space-y-4">
            <p className="text-lg text-[var(--muted)]">{t.ambulance.confirmPrompt}</p>
            <button
              type="button"
              onClick={handleConfirm}
              className="min-h-[60px] px-7 rounded-xl bg-[var(--forest)] text-white font-bold text-lg cursor-pointer shadow-sm"
            >
              {t.ambulance.confirmBtn}
            </button>
          </div>
        ) : (
          <div className="p-5 rounded-xl bg-[var(--sage-light)] border border-[var(--sage)]/20 space-y-2">
            <div className="flex items-center gap-2 font-bold text-lg text-[var(--forest)]">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              <span>{t.ambulance.locationReminder}</span>
            </div>
            <p className="text-base text-[var(--text)] flex items-center gap-2">
              <MapPin className="w-5 h-5 shrink-0 text-[var(--sage)]" aria-hidden="true" />
              <span>
                {gps.latitude !== null && gps.longitude !== null
                  ? `${gps.label} (${gps.latitude.toFixed(5)}, ${gps.longitude.toFixed(5)})`
                  : t.location.notAvailable}
              </span>
            </p>
          </div>
        )}
      </section>

      {/* Emergency Numbers */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {emergencyServices.map((svc) => {
          const isHospitalSpecific = svc.service_type === 'hospital_emergency';
          const telHref = `tel:${svc.phone_number.replace(/[^0-9+]/g, '')}`;
          return (
            <article
              key={svc.id}
              className="p-6 rounded-2xl border border-[var(--border)] bg-white flex flex-col justify-between gap-5 hover:shadow-md transition-shadow"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xl font-extrabold text-[var(--text)]">{svc.name}</h3>
                  <span className="px-3 py-1.5 rounded-xl bg-[var(--terracotta-light)] border border-[var(--terracotta)]/20 text-base font-bold text-[var(--terracotta)]">
                    {svc.phone_number}
                  </span>
                </div>
                <p className="text-base text-[var(--muted)]">{svc.description}</p>
                <p className="text-sm text-[var(--muted)]">{svc.location_served}</p>
                {isHospitalSpecific && (
                  <p className="text-sm font-medium text-[var(--text-secondary)]">
                    {t.ambulance.hospitalContactNote}
                  </p>
                )}
                <p className="text-xs text-[var(--muted)]">
                  {t.ambulance.verifiedOn}: {svc.last_verified_date}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[var(--border)]">
                <a
                  href={telHref}
                  className="flex-1 min-h-[60px] px-6 rounded-xl bg-[var(--terracotta)] text-white font-bold text-lg flex items-center justify-center gap-2.5 no-underline hover:bg-[var(--critical)] shadow-sm transition-colors"
                >
                  <Phone className="w-5 h-5" aria-hidden="true" />
                  <span>
                    {t.ambulance.callBtn} {svc.phone_number}
                  </span>
                </a>
                {svc.official_source && (
                  <a
                    href={svc.official_source}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[60px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text)] font-medium text-sm no-underline hover:bg-[var(--surface-secondary)] transition-colors"
                  >
                    <span>{t.ambulance.officialSource}</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
