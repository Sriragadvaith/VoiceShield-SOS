import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, RotateCcw, FlaskConical } from 'lucide-react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { getTranslations } from '@/i18n/translations';
import { api } from '@/services/api';
import { SupportedLanguage } from '@/types/voiceshield';

interface DemoScenario {
  id: string; title: string; lang: SupportedLanguage; phrase: string;
  expectedCategory: string; priority: string; triggersSos: boolean;
}

const SCENARIOS: DemoScenario[] = [
  { id: 'medical', title: '1. Medical Emergency', lang: 'en-IN', phrase: 'I am having chest pain', expectedCategory: 'medical emergency', priority: 'HIGH', triggersSos: true },
  { id: 'fall', title: '2. Fall or Injury', lang: 'en-IN', phrase: 'I fell down and hurt my leg', expectedCategory: 'medical emergency', priority: 'HIGH', triggersSos: true },
  { id: 'accident', title: '3. Accident', lang: 'en-IN', phrase: 'Severe road accident car crash', expectedCategory: 'road accident', priority: 'CRITICAL', triggersSos: true },
  { id: 'fire', title: '4. Fire', lang: 'en-IN', phrase: 'There is a fire in the kitchen', expectedCategory: 'fire', priority: 'HIGH', triggersSos: true },
  { id: 'safety', title: '5. Personal Safety', lang: 'en-IN', phrase: 'Someone is following me', expectedCategory: 'personal safety threat', priority: 'HIGH', triggersSos: true },
  { id: 'general', title: '6. General Help', lang: 'en-IN', phrase: 'I need someone to help me', expectedCategory: 'general emergency', priority: 'MEDIUM', triggersSos: true },
  { id: 'ambulance', title: '7. Ambulance Request', lang: 'en-IN', phrase: 'I need an ambulance', expectedCategory: 'medical emergency', priority: 'HIGH', triggersSos: true },
  { id: 'unclear', title: '8. Unclear Voice Input', lang: 'en-IN', phrase: 'um maybe something happened', expectedCategory: 'unclear', priority: 'LOW', triggersSos: false },
  { id: 'false_alarm', title: '9. False Alarm / Negation', lang: 'en-IN', phrase: 'False alarm just testing', expectedCategory: 'none', priority: 'LOW', triggersSos: false },
  { id: 'non_emergency', title: '10. Non-Emergency', lang: 'en-IN', phrase: 'Order a pizza for me', expectedCategory: 'out_of_scope', priority: 'LOW', triggersSos: false },
  { id: 'telugu', title: '11. Telugu Voice Scenario', lang: 'te-IN', phrase: 'నాకు సహాయం కావాలి', expectedCategory: 'general emergency', priority: 'HIGH', triggersSos: true },
  { id: 'hindi', title: '12. Hindi Voice Scenario', lang: 'hi-IN', phrase: 'मुझे एम्बुलेंस चाहिए', expectedCategory: 'medical emergency', priority: 'HIGH', triggersSos: true },
  { id: 'english', title: '13. English Voice Scenario', lang: 'en-IN', phrase: 'I need help immediately', expectedCategory: 'general emergency', priority: 'HIGH', triggersSos: true },
];

const typeAccent = (id: string) => {
  if (['medical','fall','ambulance'].includes(id)) return { bg: 'var(--terracotta-light)', border: 'var(--terracotta)', text: 'var(--terracotta)' };
  if (['fire','accident'].includes(id)) return { bg: 'var(--amber-light)', border: 'var(--amber)', text: 'var(--text)' };
  if (['safety'].includes(id)) return { bg: 'var(--teal-light)', border: 'var(--teal)', text: 'var(--text)' };
  if (['telugu','hindi','english'].includes(id)) return { bg: 'var(--sage-light)', border: 'var(--sage)', text: 'var(--forest)' };
  return { bg: 'var(--bg-secondary)', border: 'var(--border)', text: 'var(--text)' };
};

export function DemoCentrePage() {
  const navigate = useNavigate();
  const { language, setLanguage, setPendingSos, setActiveIncident, refreshDashboard, refreshIncidents, showToast } = useVoiceShieldStore();
  const t = getTranslations(language);
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const runScenario = async (sc: DemoScenario) => {
    setBusyId(sc.id); setLastResult(null);
    try {
      await setLanguage(sc.lang, false);
      const classified = await api.classifyVoice(sc.phrase, sc.lang);
      if (sc.triggersSos && classified.confirmation_required) {
        setPendingSos({ category: classified.category === 'unclear' ? sc.expectedCategory : classified.category, priority: classified.priority || sc.priority, activation_source: 'demo', transcript: sc.phrase, is_demo: true, autoConfirmStep: true });
        navigate('/emergency');
      } else {
        setLastResult(`${sc.title} → Intent: ${classified.intent} | Confidence: ${Math.round(classified.confidence * 100)}% | SOS Withheld (${classified.recommended_response})`);
      }
    } catch { showToast(t.common.error); }
    finally { setBusyId(null); }
  };

  const handleResetAll = async () => {
    await api.resetDemoData(); setActiveIncident(null);
    await refreshDashboard(); await refreshIncidents();
    setLastResult(null); showToast('All demo data reset');
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--amber-light)] border border-[var(--amber)]/20 text-xs font-bold uppercase text-[var(--text)]">
            <FlaskConical className="w-4 h-4" aria-hidden="true" />
            <span>{t.demo.badge}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)]">{t.demo.title}</h1>
          <p className="text-lg sm:text-xl text-[var(--muted)] max-w-2xl">{t.demo.subtitle}</p>
        </div>
        <button type="button" onClick={handleResetAll}
          className="inline-flex items-center gap-2 min-h-[56px] px-6 rounded-xl border border-[var(--border)] bg-white text-[var(--text)] font-bold text-base cursor-pointer shrink-0 hover:bg-[var(--bg-secondary)] transition-colors"
        >
          <RotateCcw className="w-5 h-5" aria-hidden="true" />
          <span>{t.demo.resetDemoData}</span>
        </button>
      </div>

      {lastResult && (
        <div className="p-5 rounded-2xl border-2 border-[var(--forest)] bg-[var(--sage-light)] text-base font-semibold text-[var(--forest)]">{lastResult}</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {SCENARIOS.map((sc) => {
          const accent = typeAccent(sc.id);
          return (
            <article key={sc.id} className="p-5 rounded-2xl border bg-white flex flex-col justify-between gap-4 hover:shadow-md transition-shadow"
              style={{ borderColor: accent.border }}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase px-2.5 py-1 rounded-lg border" style={{ backgroundColor: accent.bg, borderColor: accent.border, color: accent.text }}>{sc.lang}</span>
                  <span className="text-xs text-[var(--muted)]">{t.demo.badge}</span>
                </div>
                <h2 className="text-lg font-bold text-[var(--text)]">{sc.title}</h2>
                <p className="text-base text-[var(--muted)]">"{sc.phrase}"</p>
              </div>
              <button type="button" onClick={() => runScenario(sc)} disabled={busyId === sc.id}
                className="inline-flex items-center justify-center gap-2 min-h-[52px] px-4 rounded-xl bg-[var(--forest)] text-white font-bold text-base cursor-pointer shadow-sm disabled:opacity-50"
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>{t.demo.runScenario}</span>
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
