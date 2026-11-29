import React, { useEffect, useMemo, useState } from 'react';
import { Search, Clock, MapPin } from 'lucide-react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { getTranslations } from '@/i18n/translations';

export function IncidentHistoryPage() {
  const { language, incidents, refreshIncidents } = useVoiceShieldStore();
  const t = getTranslations(language);
  const [filterKey, setFilterKey] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => { refreshIncidents(); }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incidents.filter((inc) => {
      if (filterKey === 'active' && inc.status !== 'active') return false;
      if (filterKey === 'cancelled' && inc.status !== 'cancelled') return false;
      if (filterKey === 'resolved' && inc.status !== 'resolved') return false;
      if (filterKey === 'medical' && !inc.category.toLowerCase().includes('medical') && !inc.category.toLowerCase().includes('breathing')) return false;
      if (filterKey === 'accident' && !inc.category.toLowerCase().includes('accident')) return false;
      if (filterKey === 'fire' && !inc.category.toLowerCase().includes('fire')) return false;
      if (filterKey === 'safety' && !inc.category.toLowerCase().includes('safety')) return false;
      if (q) {
        const hay = `${inc.incident_code || ''} ${inc.category} ${inc.address} ${inc.transcript}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [incidents, filterKey, search]);

  const filterButtons = [
    { key: 'all', label: t.history.filters.all },
    { key: 'active', label: t.history.filters.active },
    { key: 'cancelled', label: t.history.filters.cancelled },
    { key: 'resolved', label: t.history.filters.resolved },
    { key: 'medical', label: t.history.filters.medical },
    { key: 'accident', label: t.history.filters.accident },
    { key: 'fire', label: t.history.filters.fire },
    { key: 'safety', label: t.history.filters.safety },
  ];

  const statusColor = (s: string) => {
    if (s === 'active') return 'bg-[var(--terracotta-light)] text-[var(--terracotta)] border-[var(--terracotta)]/20';
    if (s === 'resolved') return 'bg-[var(--sage-light)] text-[var(--forest)] border-[var(--sage)]/20';
    return 'bg-[var(--bg-secondary)] text-[var(--text)] border-[var(--border)]';
  };

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)]">{t.history.title}</h1>
        <p className="text-lg sm:text-xl text-[var(--muted)] max-w-2xl">{t.history.subtitle}</p>
      </div>

      <section className="p-6 sm:p-8 rounded-2xl border border-[var(--border)] bg-white space-y-4">
        <div className="relative">
          <Search className="w-5 h-5 text-[var(--muted)] absolute left-4 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder={t.history.searchPlaceholder} aria-label={t.history.searchPlaceholder}
            className="w-full min-h-[56px] pl-12 pr-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--sage)]/30"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {filterButtons.map((fb) => (
            <button key={fb.key} type="button" onClick={() => setFilterKey(fb.key)}
              className={`min-h-[44px] px-4 rounded-xl border text-sm sm:text-base font-semibold cursor-pointer transition-colors ${
                filterKey === fb.key
                  ? 'bg-[var(--forest)] text-white border-[var(--forest)]'
                  : 'bg-[var(--bg-secondary)] text-[var(--text)] border-[var(--border)] hover:bg-[var(--surface-secondary)]'
              }`}
            >{fb.label}</button>
          ))}
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl border border-[var(--border)] bg-white text-center text-lg text-[var(--muted)]">{t.history.empty}</div>
      ) : (
        <div className="space-y-4">
          {filtered.map((inc) => (
            <article key={inc.id} className="p-6 rounded-2xl border border-[var(--border)] bg-white space-y-3 hover:shadow-md transition-shadow">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-extrabold text-lg text-[var(--text)]">{inc.incident_code || inc.id.slice(0, 8)}</span>
                  <span className={`px-3 py-1 rounded-lg border text-xs font-bold uppercase ${statusColor(inc.status)}`}>{inc.status}</span>
                  <span className={`px-3 py-1 rounded-lg border text-xs font-semibold ${inc.is_demo || inc.is_simulated ? 'bg-[var(--amber-light)] border-[var(--amber)]/20 text-[var(--text)]' : 'border-[var(--border)]'}`}>
                    {inc.is_demo || inc.is_simulated ? t.history.demoBadge : t.history.realBadge}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-sm text-[var(--muted)]">
                  <Clock className="w-4 h-4" aria-hidden="true" />
                  <span>{new Date(inc.created_at).toLocaleString()}</span>
                </div>
              </div>
              <div className="text-xl font-bold uppercase text-[var(--text)]">{inc.category}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[var(--muted)]">
                <div>Activation: <strong className="text-[var(--text)]">{inc.activation_source}</strong></div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{inc.latitude !== null && inc.longitude !== null ? `${inc.latitude.toFixed(4)}, ${inc.longitude.toFixed(4)}` : inc.address || t.emergency.locationUnavailable}</span>
                </div>
              </div>
              {inc.resolution && (
                <p className="text-sm text-[var(--muted)] pt-2 border-t border-[var(--border)]">Resolution: {inc.resolution}</p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
