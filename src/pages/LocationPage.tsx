import React, { useState } from 'react';
import { RefreshCw, Copy, Share2, MapPin } from 'lucide-react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { getTranslations } from '@/i18n/translations';
import { MonochromeMap } from '@/components/maps/MonochromeMap';

export function LocationPage() {
  const {
    language, gps, locationPermission, localities, hospitals,
    requestGPSLocation, setManualLocation, showToast,
  } = useVoiceShieldStore();
  const t = getTranslations(language);
  const [selectedLocId, setSelectedLocId] = useState('');

  const locSummary =
    gps.latitude !== null && gps.longitude !== null
      ? `My location: ${gps.label || ''} (https://maps.google.com/?q=${gps.latitude.toFixed(6)},${gps.longitude.toFixed(6)})`
      : t.location.notAvailable;

  const handleCopy = async () => {
    if (gps.latitude === null || gps.longitude === null) return;
    try {
      await navigator.clipboard.writeText(locSummary);
      showToast(t.communication.copied);
    } catch { showToast('Copy unavailable'); }
  };

  const handleShare = async () => {
    if (gps.latitude === null || gps.longitude === null) return;
    if (navigator.share) {
      try { await navigator.share({ title: 'My Current Location', text: locSummary }); } catch {}
    } else { await handleCopy(); }
  };

  const handleManualSave = async () => {
    const found = localities.find((l) => l.id === selectedLocId);
    if (!found) return;
    await setManualLocation(found.name, found.latitude, found.longitude);
    showToast(`Location set to ${found.name}`);
  };

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)]">{t.location.title}</h1>
        <p className="text-lg sm:text-xl text-[var(--muted)] max-w-2xl">{t.location.subtitle}</p>
      </div>

      {/* GPS Stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t.location.permission, value: locationPermission, capitalize: true },
          { label: t.location.latitude, value: gps.latitude !== null ? gps.latitude.toFixed(6) : '—' },
          { label: t.location.longitude, value: gps.longitude !== null ? gps.longitude.toFixed(6) : '—' },
          { label: t.location.accuracy, value: gps.accuracy !== null ? `±${gps.accuracy} m` : gps.isManual ? 'Manual' : '—' },
        ].map((s) => (
          <div key={s.label} className="p-5 rounded-2xl border border-[var(--border)] bg-white space-y-1">
            <div className="text-sm text-[var(--muted)]">{s.label}</div>
            <div className={`text-lg font-bold ${s.capitalize ? 'capitalize' : ''}`}>{s.value}</div>
          </div>
        ))}
      </section>

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => requestGPSLocation()} className="inline-flex items-center gap-2 min-h-[56px] px-6 rounded-xl bg-[var(--forest)] text-white font-bold text-base cursor-pointer shadow-sm">
          <RefreshCw className="w-5 h-5" aria-hidden="true" />
          <span>{t.location.refresh}</span>
        </button>
        <button type="button" onClick={handleCopy} disabled={gps.latitude === null} className="inline-flex items-center gap-2 min-h-[56px] px-6 rounded-xl border border-[var(--border)] bg-white text-[var(--text)] font-semibold text-base disabled:opacity-40 cursor-pointer hover:bg-[var(--bg-secondary)] transition-colors">
          <Copy className="w-5 h-5" aria-hidden="true" />
          <span>{t.location.copy}</span>
        </button>
        <button type="button" onClick={handleShare} disabled={gps.latitude === null} className="inline-flex items-center gap-2 min-h-[56px] px-6 rounded-xl border border-[var(--border)] bg-white text-[var(--text)] font-semibold text-base disabled:opacity-40 cursor-pointer hover:bg-[var(--bg-secondary)] transition-colors">
          <Share2 className="w-5 h-5" aria-hidden="true" />
          <span>{t.location.share}</span>
        </button>
      </div>

      {/* Map — generous space */}
      <MonochromeMap
        centerLat={gps.latitude ?? 28.6139}
        centerLng={gps.longitude ?? 77.2090}
        userLat={gps.latitude}
        userLng={gps.longitude}
        hospitals={hospitals}
        heightClass="h-[480px]"
      />

      {/* Manual Fallback */}
      <section className="p-6 sm:p-8 rounded-2xl border border-[var(--border)] bg-white space-y-4">
        <div className="flex items-center gap-2">
          <MapPin className="w-5 h-5 text-[var(--sage)]" aria-hidden="true" />
          <h2 className="text-xl font-bold text-[var(--text)]">{t.location.manualTitle}</h2>
        </div>
        <p className="text-base text-[var(--muted)]">{t.location.manualDesc}</p>
        <div className="flex flex-col sm:flex-row gap-3">
          <select
            aria-label={t.location.manualTitle}
            value={selectedLocId}
            onChange={(e) => setSelectedLocId(e.target.value)}
            className="flex-1 min-h-[52px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-base"
          >
            <option value="">Select Delhi Locality…</option>
            {localities.map((l) => (<option key={l.id} value={l.id}>{l.name}</option>))}
          </select>
          <button type="button" onClick={handleManualSave} disabled={!selectedLocId} className="min-h-[52px] px-6 rounded-xl bg-[var(--forest)] text-white font-bold text-base disabled:opacity-40 cursor-pointer shadow-sm">
            {t.location.saveManual}
          </button>
        </div>
      </section>
    </div>
  );
}
