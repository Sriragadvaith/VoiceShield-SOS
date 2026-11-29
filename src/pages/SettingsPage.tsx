import React from 'react';
import { Volume2, Shield, Trash2 } from 'lucide-react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { getTranslations, LANGUAGE_LABELS } from '@/i18n/translations';
import { SupportedLanguage, TextSize } from '@/types/voiceshield';
import { voiceService } from '@/services/voice';
import { api } from '@/services/api';

export function SettingsPage() {
  const {
    language, settings, micPermission, locationPermission,
    setLanguage, updateSettings, requestGPSLocation, refreshDashboard, refreshIncidents, showToast,
  } = useVoiceShieldStore();
  const t = getTranslations(language);

  const handlePreviewVoice = () => {
    const sample = LANGUAGE_LABELS[settings.voice_language || language].sample;
    voiceService.speak(sample, settings.voice_language || language);
  };

  const handleClearDemo = async () => {
    try { await api.clearDemoData(); await refreshDashboard(); await refreshIncidents(); showToast('Demo data cleared'); }
    catch { showToast('Failed to clear demo data'); }
  };

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)]">{t.settings.title}</h1>
        <p className="text-lg sm:text-xl text-[var(--muted)] max-w-2xl">{t.settings.subtitle}</p>
      </div>

      {/* Language */}
      <section className="p-6 sm:p-8 rounded-2xl border border-[var(--border)] bg-white space-y-5">
        <h2 className="text-2xl font-extrabold">{t.settings.langSection}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(['en-IN', 'te-IN', 'hi-IN'] as SupportedLanguage[]).map((code) => {
            const active = language === code;
            return (
              <button key={code} type="button"
                onClick={() => { setLanguage(code, true); showToast(t.settings.savedToast); }}
                className={`min-h-[56px] px-4 rounded-xl border text-lg font-bold cursor-pointer transition-colors ${
                  active ? 'bg-[var(--forest)] text-white border-[var(--forest)]' : 'bg-[var(--bg-secondary)] text-[var(--text)] border-[var(--border)] hover:bg-[var(--sage-light)]'
                }`}
              >{LANGUAGE_LABELS[code].native}</button>
            );
          })}
        </div>
      </section>

      {/* Accessibility */}
      <section className="p-6 sm:p-8 rounded-2xl border border-[var(--border)] bg-white space-y-5">
        <h2 className="text-2xl font-extrabold">{t.settings.accessSection}</h2>
        <div className="space-y-3">
          <div className="text-base font-semibold">{t.settings.textSize}</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {([
              { id: 'standard' as TextSize, label: t.settings.standard },
              { id: 'large' as TextSize, label: t.settings.large },
              { id: 'extra_large' as TextSize, label: t.settings.extraLarge },
            ]).map((sz) => (
              <button key={sz.id} type="button"
                onClick={() => { updateSettings({ text_size: sz.id }); showToast(t.settings.savedToast); }}
                className={`min-h-[56px] px-4 rounded-xl border text-base font-bold cursor-pointer transition-colors ${
                  settings.text_size === sz.id ? 'bg-[var(--forest)] text-white border-[var(--forest)]' : 'bg-[var(--bg-secondary)] text-[var(--text)] border-[var(--border)] hover:bg-[var(--sage-light)]'
                }`}
              >{sz.label}</button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <label className="flex items-center justify-between p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] cursor-pointer hover:bg-[var(--surface-secondary)] transition-colors">
            <span className="text-base font-semibold">{t.settings.highContrast}</span>
            <input type="checkbox" checked={settings.high_contrast}
              onChange={(e) => { updateSettings({ high_contrast: e.target.checked }); showToast(t.settings.savedToast); }}
              className="w-6 h-6 accent-[var(--forest)]"
            />
          </label>
          <label className="flex items-center justify-between p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] cursor-pointer hover:bg-[var(--surface-secondary)] transition-colors">
            <span className="text-base font-semibold">{t.settings.reducedMotion}</span>
            <input type="checkbox" checked={settings.reduced_motion}
              onChange={(e) => { updateSettings({ reduced_motion: e.target.checked }); showToast(t.settings.savedToast); }}
              className="w-6 h-6 accent-[var(--forest)]"
            />
          </label>
        </div>
      </section>

      {/* Voice & User Name */}
      <section className="p-6 sm:p-8 rounded-2xl border border-[var(--border)] bg-white space-y-5">
        <h2 className="text-2xl font-extrabold">{t.settings.voiceSection}</h2>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="flex items-center gap-3 text-base font-semibold cursor-pointer">
            <input type="checkbox" checked={settings.spoken_responses}
              onChange={(e) => updateSettings({ spoken_responses: e.target.checked })}
              className="w-6 h-6 accent-[var(--forest)]"
            />
            <span>{t.settings.spokenResponses}</span>
          </label>
          <button type="button" onClick={handlePreviewVoice}
            className="inline-flex items-center gap-2 min-h-[52px] px-5 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] font-semibold cursor-pointer hover:bg-[var(--teal-light)] transition-colors"
          >
            <Volume2 className="w-5 h-5 text-[var(--teal)]" aria-hidden="true" />
            <span>{t.settings.voicePreview}</span>
          </button>
        </div>
        <div className="space-y-2">
          <label htmlFor="settings-user-name" className="block text-base font-semibold">{t.settings.yourName}</label>
          <input id="settings-user-name" type="text" value={settings.user_name}
            onChange={(e) => updateSettings({ user_name: e.target.value })}
            placeholder="e.g. Lakshmi Devi"
            className="w-full max-w-md min-h-[52px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--sage)]/30"
          />
        </div>
      </section>

      {/* Permissions & Privacy */}
      <section className="p-6 sm:p-8 rounded-2xl border border-[var(--border)] bg-white space-y-5">
        <h2 className="text-2xl font-extrabold">{t.settings.permSection}</h2>
        <div className="flex flex-wrap gap-4 text-base">
          <div className="px-4 py-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)]">
            {t.dashboard.micPermission}: <strong className="capitalize">{micPermission}</strong>
          </div>
          <div className="px-4 py-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)]">
            {t.dashboard.locPermission}: <strong className="capitalize">{locationPermission}</strong>
          </div>
          <button type="button" onClick={() => requestGPSLocation()}
            className="min-h-[48px] px-5 rounded-xl bg-[var(--forest)] text-white font-semibold cursor-pointer shadow-sm"
          >{t.location.refresh}</button>
        </div>
        <div className="pt-4 border-t border-[var(--border)] space-y-3">
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 shrink-0 mt-1 text-[var(--forest)]" aria-hidden="true" />
            <p className="text-base text-[var(--muted)]">{t.settings.privacyText}</p>
          </div>
          <button type="button" onClick={handleClearDemo}
            className="inline-flex items-center gap-2 min-h-[52px] px-5 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text)] font-semibold cursor-pointer hover:bg-[var(--terracotta-light)] transition-colors"
          >
            <Trash2 className="w-4 h-4 text-[var(--terracotta)]" aria-hidden="true" />
            <span>{t.settings.clearDemo}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
