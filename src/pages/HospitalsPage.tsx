import React, { useMemo, useState } from 'react';
import {
  Search,
  MapPin,
  Phone,
  ExternalLink,
  Navigation,
  List,
  Map as MapIcon,
  ShieldCheck,
} from 'lucide-react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { getTranslations } from '@/i18n/translations';
import { Hospital } from '@/types/voiceshield';
import { MonochromeMap } from '@/components/maps/MonochromeMap';

export function HospitalsPage() {
  const { language, hospitals, localities, gps, requestGPSLocation, setManualLocation } =
    useVoiceShieldStore();
  const t = getTranslations(language);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [emergencyOnly, setEmergencyOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [selectedHospital, setSelectedHospital] = useState<Hospital | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return hospitals.filter((h) => {
      if (categoryFilter !== 'all' && h.category.toLowerCase() !== categoryFilter) return false;
      if (emergencyOnly && !h.has_emergency_dept) return false;
      if (q) {
        const hay = `${h.name} ${h.address} ${h.locality} ${h.specialties.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [hospitals, search, categoryFilter, emergencyOnly]);

  const mapCenterLat = selectedHospital?.latitude ?? gps.latitude ?? 28.6139;
  const mapCenterLng = selectedHospital?.longitude ?? gps.longitude ?? 77.2090;

  return (
    <div className="space-y-10">
      {/* Page Header */}
      <div className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)]">{t.hospitals.title}</h1>
        <p className="text-lg sm:text-xl text-[var(--muted)] max-w-2xl">{t.hospitals.subtitle}</p>
        <p className="text-sm font-medium text-[var(--muted)]">{t.hospitals.serviceAreaNotice}</p>
      </div>

      {/* Search & Filters */}
      <section className="p-6 sm:p-8 rounded-2xl border border-[var(--border)] bg-white space-y-5">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-5 h-5 text-[var(--muted)] absolute left-4 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.hospitals.searchPlaceholder}
              aria-label={t.hospitals.searchPlaceholder}
              className="w-full min-h-[56px] pl-12 pr-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-base text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--sage)]/30"
            />
          </div>

          <button
            type="button"
            onClick={() => requestGPSLocation()}
            className="inline-flex items-center justify-center gap-2 min-h-[56px] px-5 rounded-xl bg-[var(--forest)] text-white font-semibold text-base cursor-pointer shrink-0 shadow-sm"
          >
            <MapPin className="w-5 h-5" aria-hidden="true" />
            <span>{t.hospitals.useGps}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label={t.hospitals.allCategories}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="min-h-[44px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-base text-[var(--text)]"
          >
            <option value="all">{t.hospitals.allCategories}</option>
            <option value="government">{t.hospitals.government}</option>
            <option value="private">{t.hospitals.private}</option>
          </select>

          <select
            aria-label={t.hospitals.manualLocality}
            value=""
            onChange={(e) => {
              const loc = localities.find((l) => l.id === e.target.value);
              if (loc) setManualLocation(loc.name, loc.latitude, loc.longitude);
            }}
            className="min-h-[44px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-base text-[var(--text)]"
          >
            <option value="">{t.hospitals.manualLocality}…</option>
            {localities.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-base cursor-pointer">
            <input
              type="checkbox"
              checked={emergencyOnly}
              onChange={(e) => setEmergencyOnly(e.target.checked)}
              className="w-5 h-5 accent-[var(--forest)]"
            />
            <span>{t.hospitals.emergencyOnly}</span>
          </label>

          <div className="ml-auto flex rounded-xl border border-[var(--border)] overflow-hidden">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-2 min-h-[44px] px-4 text-sm font-semibold cursor-pointer transition-colors ${
                viewMode === 'list'
                  ? 'bg-[var(--forest)] text-white'
                  : 'bg-white text-[var(--text)] hover:bg-[var(--bg-secondary)]'
              }`}
            >
              <List className="w-4 h-4" aria-hidden="true" />
              <span>{t.hospitals.listView}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-2 min-h-[44px] px-4 text-sm font-semibold cursor-pointer transition-colors ${
                viewMode === 'map'
                  ? 'bg-[var(--forest)] text-white'
                  : 'bg-white text-[var(--text)] hover:bg-[var(--bg-secondary)]'
              }`}
            >
              <MapIcon className="w-4 h-4" aria-hidden="true" />
              <span>{t.hospitals.mapView}</span>
            </button>
          </div>
        </div>

        {gps.latitude !== null && gps.longitude !== null && (
          <p className="text-sm text-[var(--muted)]">
            {t.location.title}: {gps.label || `${gps.latitude.toFixed(4)}, ${gps.longitude.toFixed(4)}`}{' '}
            {gps.isManual ? '(Manual Delhi Locality)' : '(GPS)'}
          </p>
        )}
      </section>

      {/* Map View */}
      {viewMode === 'map' && (
        <section className="space-y-5">
          <MonochromeMap
            centerLat={mapCenterLat}
            centerLng={mapCenterLng}
            userLat={gps.latitude}
            userLng={gps.longitude}
            hospitals={filtered}
            selectedHospitalId={selectedHospital?.id}
            onSelectHospital={(h) => setSelectedHospital(h)}
            heightClass="h-[500px]"
          />

          {selectedHospital && (
            <div className="p-6 rounded-2xl border-2 border-[var(--forest)] bg-white space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-extrabold text-[var(--text)]">{selectedHospital.name}</h2>
                  <p className="text-base text-[var(--muted)]">{selectedHospital.address}</p>
                </div>
                {selectedHospital.distance_km !== null && (
                  <span className="px-3.5 py-1.5 rounded-xl bg-[var(--sage-light)] text-[var(--forest)] font-bold border border-[var(--sage)]/20">
                    {selectedHospital.distance_km} km
                  </span>
                )}
              </div>
              <p className="text-base text-[var(--muted)]">{selectedHospital.emergency_info}</p>
              <div className="flex flex-wrap gap-3 pt-2">
                {selectedHospital.verified_phone && (
                  <a
                    href={`tel:${selectedHospital.verified_phone.replace(/[^0-9+]/g, '')}`}
                    className="inline-flex items-center gap-2 min-h-[52px] px-5 rounded-xl bg-[var(--forest)] text-white font-bold no-underline shadow-sm"
                  >
                    <Phone className="w-4 h-4" aria-hidden="true" />
                    <span>{t.hospitals.call}: {selectedHospital.verified_phone}</span>
                  </a>
                )}
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${selectedHospital.latitude},${selectedHospital.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 min-h-[52px] px-5 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text)] font-semibold no-underline hover:bg-[var(--surface-secondary)] transition-colors"
                >
                  <Navigation className="w-4 h-4" aria-hidden="true" />
                  <span>{t.hospitals.directions}</span>
                </a>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Hospital List */}
      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl border border-[var(--border)] bg-white text-center text-lg text-[var(--muted)]">
          {t.hospitals.noResults}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((h, idx) => (
            <article
              key={h.id}
              className="p-6 rounded-2xl border border-[var(--border)] bg-white flex flex-col justify-between gap-4 hover:shadow-md transition-shadow"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] text-xs font-bold uppercase">
                    {h.category}
                  </span>
                  {idx === 0 && h.distance_km !== null && (
                    <span className="px-3 py-1 rounded-lg bg-[var(--sage-light)] text-[var(--forest)] text-xs font-bold uppercase border border-[var(--sage)]/20">
                      {t.hospitals.nearestBadge}
                    </span>
                  )}
                  {h.has_emergency_dept && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-[var(--sage)]/30 text-xs font-semibold text-[var(--forest)]">
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      {t.hospitals.erBadge}
                    </span>
                  )}
                </div>

                <h2 className="text-2xl font-extrabold text-[var(--text)]">{h.name}</h2>
                <p className="text-base text-[var(--muted)]">{h.address}</p>

                {h.distance_km !== null && (
                  <p className="text-base font-bold text-[var(--forest)]">
                    {t.hospitals.distance}: {h.distance_km} km
                  </p>
                )}

                <p className="text-sm text-[var(--muted)]">{h.emergency_info}</p>
                <p className="text-xs text-[var(--muted)]">
                  {t.hospitals.verifiedDate}: {h.last_verified_date} • {h.source}
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-3 border-t border-[var(--border)]">
                {h.verified_phone ? (
                  <a
                    href={`tel:${h.verified_phone.replace(/[^0-9+]/g, '')}`}
                    className="inline-flex items-center gap-2 min-h-[52px] px-4 rounded-xl bg-[var(--forest)] text-white font-bold text-base no-underline shadow-sm"
                  >
                    <Phone className="w-4 h-4" aria-hidden="true" />
                    <span>{h.verified_phone}</span>
                  </a>
                ) : (
                  <span className="text-sm text-[var(--muted)] self-center">{t.hospitals.noPhone}</span>
                )}

                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${h.latitude},${h.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 min-h-[52px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text)] font-semibold text-base no-underline hover:bg-[var(--surface-secondary)] transition-colors"
                >
                  <Navigation className="w-4 h-4" aria-hidden="true" />
                  <span>{t.hospitals.directions}</span>
                </a>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedHospital(h);
                    setViewMode('map');
                  }}
                  className="inline-flex items-center gap-2 min-h-[52px] px-4 rounded-xl border border-[var(--border)] bg-white text-[var(--text)] font-semibold text-base cursor-pointer hover:bg-[var(--bg-secondary)] transition-colors"
                >
                  <MapIcon className="w-4 h-4" aria-hidden="true" />
                  <span>{t.hospitals.viewOnMap}</span>
                </button>

                {h.official_website && (
                  <a
                    href={h.official_website}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${h.name} official website`}
                    className="inline-flex items-center justify-center min-h-[52px] min-w-[52px] rounded-xl border border-[var(--border)] text-[var(--text)] no-underline hover:bg-[var(--bg-secondary)] transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
