import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ArrowRight, Globe } from 'lucide-react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { LANGUAGE_LABELS, getTranslations } from '@/i18n/translations';
import { SupportedLanguage } from '@/types/voiceshield';

export function LanguagePage() {
  const navigate = useNavigate();
  const { language, setLanguage } = useVoiceShieldStore();
  const t = getTranslations(language);
  const langs: SupportedLanguage[] = ['en-IN', 'te-IN', 'hi-IN'];

  const handleSelect = async (code: SupportedLanguage) => {
    await setLanguage(code, true);
  };

  return (
    <div className="space-y-10 py-4">
      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-white text-sm font-medium text-[var(--muted)]">
          <Globe className="w-4 h-4" aria-hidden="true" />
          <span>VoiceShield SOS</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[var(--text)]">
          {t.languagePage.title}
        </h1>
        <p className="text-lg sm:text-xl text-[var(--muted)] max-w-2xl leading-relaxed">
          {t.languagePage.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {langs.map((code) => {
          const info = LANGUAGE_LABELS[code];
          const selected = language === code;
          return (
            <button
              key={code}
              type="button"
              onClick={() => handleSelect(code)}
              aria-pressed={selected}
              className={`text-left p-7 sm:p-8 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between min-h-[220px] ${
                selected
                  ? 'border-[var(--forest)] bg-[var(--forest)] text-white shadow-lg'
                  : 'border-[var(--border)] bg-white text-[var(--text)] hover:border-[var(--sage)] hover:shadow-md'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-3xl sm:text-4xl font-extrabold">{info.native}</div>
                  <div className={`text-base mt-1 ${selected ? 'text-white/70' : 'text-[var(--muted)]'}`}>
                    {info.name} ({info.code})
                  </div>
                </div>
                {selected && (
                  <span className="w-9 h-9 rounded-full bg-white text-[var(--forest)] flex items-center justify-center shrink-0 shadow-sm">
                    <Check className="w-5 h-5" aria-hidden="true" />
                  </span>
                )}
              </div>

              <div className={`mt-6 pt-4 border-t text-base leading-relaxed ${
                selected ? 'border-white/20 text-white/80' : 'border-[var(--border)] text-[var(--muted)]'
              }`}>
                "{info.sample}"
              </div>
            </button>
          );
        })}
      </div>

      <div>
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="inline-flex items-center justify-center gap-3 min-h-[64px] px-8 rounded-xl bg-[var(--forest)] text-white text-lg font-bold hover:opacity-90 cursor-pointer shadow-sm transition-opacity"
        >
          <span>{t.languagePage.continueBtn}</span>
          <ArrowRight className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
