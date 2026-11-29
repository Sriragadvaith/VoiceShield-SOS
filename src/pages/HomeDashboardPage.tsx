import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mic,
  AlertTriangle,
  Building2,
  Ambulance,
  MessageSquare,
  Users,
  MapPin,
  History,
  CheckCircle2,
  XCircle,
  Phone,
  Shield,
  ArrowRight,
} from 'lucide-react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { getTranslations } from '@/i18n/translations';

export function HomeDashboardPage() {
  const navigate = useNavigate();
  const {
    language,
    backendConnected,
    micPermission,
    locationPermission,
    contacts,
    stats,
    activeIncident,
    refreshDashboard,
  } = useVoiceShieldStore();
  const t = getTranslations(language);

  useEffect(() => {
    refreshDashboard();
  }, []);

  const permText = (status: string) => {
    if (status === 'granted') return t.dashboard.granted;
    if (status === 'denied') return t.dashboard.denied;
    if (status === 'unavailable') return t.dashboard.unavailable;
    return t.dashboard.prompt;
  };

  const latest = stats?.latest_incident;

  const features = [
    { to: '/hospitals', label: t.nav.hospitals, icon: Building2, desc: 'Find trusted medical facilities nearby', accent: 'var(--sage)', accentBg: 'var(--sage-light)' },
    { to: '/ambulance', label: t.nav.ambulance, icon: Ambulance, desc: 'Emergency ambulance numbers & services', accent: 'var(--terracotta)', accentBg: 'var(--terracotta-light)' },
    { to: '/communication', label: t.nav.communication, icon: MessageSquare, desc: 'SMS, WhatsApp & quick call actions', accent: 'var(--teal)', accentBg: 'var(--teal-light)' },
    { to: '/contacts', label: t.nav.contacts, icon: Users, desc: 'Your trusted emergency contacts', accent: 'var(--forest)', accentBg: 'var(--sage-light)' },
  ];

  const quickLinks = [
    { to: '/location', label: t.nav.location, icon: MapPin },
    { to: '/history', label: t.nav.history, icon: History },
  ];

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[var(--forest)] via-[#2D4F40] to-[#1E3A2D] text-white p-8 sm:p-12 lg:p-16">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 right-10 w-64 h-64 rounded-full bg-[var(--sage)] blur-3xl" />
          <div className="absolute bottom-0 left-20 w-48 h-48 rounded-full bg-[var(--teal)] blur-3xl" />
        </div>
        <div className="relative flex flex-col lg:flex-row items-start lg:items-center gap-10 lg:gap-16">
          {/* Left — Text + CTAs */}
          <div className="flex-1 space-y-6 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-sm font-medium">
              <Shield className="w-4 h-4" aria-hidden="true" />
              <span>VoiceShield SOS</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
              {t.dashboard.welcomeTitle}
            </h1>
            <p className="text-lg sm:text-xl text-white/70 leading-relaxed max-w-lg">
              {t.dashboard.welcomeDesc}
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <button
                type="button"
                onClick={() => navigate('/voice')}
                className="inline-flex items-center gap-3 min-h-[60px] px-8 rounded-2xl bg-white text-[var(--forest)] font-bold text-lg hover:bg-white/90 cursor-pointer shadow-lg transition-all"
              >
                <Mic className="w-6 h-6" aria-hidden="true" />
                <span>{t.dashboard.talkForHelp}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/emergency')}
                className="inline-flex items-center gap-3 min-h-[60px] px-8 rounded-2xl bg-[var(--terracotta)] text-white font-bold text-lg hover:bg-[var(--critical)] cursor-pointer shadow-lg transition-all"
              >
                <AlertTriangle className="w-6 h-6" aria-hidden="true" />
                <span>{t.dashboard.emergencySos}</span>
              </button>
            </div>
          </div>

          {/* Right — Illustration / Status Card */}
          <div className="hidden lg:flex flex-col items-center gap-4 shrink-0">
            <div className="w-56 h-56 rounded-3xl bg-white/10 border border-white/20 flex flex-col items-center justify-center gap-3 backdrop-blur-sm">
              <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center">
                <Phone className="w-10 h-10 text-white" aria-hidden="true" />
              </div>
              <div className="text-center">
                <div className="text-2xl font-extrabold">112</div>
                <div className="text-sm text-white/60">{t.call112Now}</div>
              </div>
            </div>
            <a
              href="tel:112"
              className="inline-flex items-center gap-2 px-6 min-h-[48px] rounded-xl bg-white/10 border border-white/20 text-white font-semibold text-sm no-underline hover:bg-white/20 transition-colors"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              <span>{t.call112Now}</span>
            </a>
          </div>
        </div>
      </section>

      {/* Feature Cards — Asymmetric Grid */}
      <section className="space-y-6">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--text)]">{t.dashboard.quickActions}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <Link
                key={f.to}
                to={f.to}
                className="group flex items-start gap-5 p-6 sm:p-7 rounded-2xl border border-[var(--border)] bg-white hover:shadow-md no-underline transition-all duration-200"
              >
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: f.accentBg }}
                >
                  <Icon className="w-6 h-6" style={{ color: f.accent }} aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-lg font-bold text-[var(--text)] group-hover:text-[var(--forest)] transition-colors">
                    {f.label}
                  </div>
                  <p className="text-sm text-[var(--muted)] mt-1 leading-relaxed">{f.desc}</p>
                </div>
                <ArrowRight className="w-5 h-5 text-[var(--muted)] group-hover:text-[var(--forest)] shrink-0 mt-1 transition-colors" aria-hidden="true" />
              </Link>
            );
          })}
        </div>
        {/* Quick Links Row */}
        <div className="flex flex-wrap gap-3">
          {quickLinks.map((ql) => {
            const Icon = ql.icon;
            return (
              <Link
                key={ql.to}
                to={ql.to}
                className="inline-flex items-center gap-3 px-5 min-h-[52px] rounded-xl border border-[var(--border)] bg-white text-[var(--text)] font-semibold text-base no-underline hover:bg-[var(--bg-secondary)] transition-colors"
              >
                <Icon className="w-5 h-5 text-[var(--muted)]" aria-hidden="true" />
                <span>{ql.label}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* System Status */}
      <section className="space-y-5">
        <h2 className="text-2xl font-extrabold text-[var(--text)]">{t.dashboard.systemStatus}</h2>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl border border-[var(--border)] bg-white space-y-2">
            <div className="text-sm font-medium text-[var(--muted)]">{t.dashboard.backendConnected}</div>
            <div className="flex items-center gap-2 text-lg font-bold">
              {backendConnected ? (
                <CheckCircle2 className="w-5 h-5 text-[var(--sage)]" aria-hidden="true" />
              ) : (
                <XCircle className="w-5 h-5 text-[var(--terracotta)]" aria-hidden="true" />
              )}
              <span>{backendConnected ? t.dashboard.connected : t.dashboard.disconnected}</span>
            </div>
          </div>

          <div className="p-5 rounded-2xl border border-[var(--border)] bg-white space-y-2">
            <div className="text-sm font-medium text-[var(--muted)]">{t.dashboard.micPermission}</div>
            <div className="text-lg font-bold">{permText(micPermission)}</div>
          </div>

          <div className="p-5 rounded-2xl border border-[var(--border)] bg-white space-y-2">
            <div className="text-sm font-medium text-[var(--muted)]">{t.dashboard.locPermission}</div>
            <div className="text-lg font-bold">{permText(locationPermission)}</div>
          </div>

          <div className="p-5 rounded-2xl border border-[var(--border)] bg-white space-y-2">
            <div className="text-sm font-medium text-[var(--muted)]">{t.dashboard.trustedContactsCount}</div>
            <div className="text-lg font-bold">{contacts.length}</div>
          </div>

          <div className="p-5 rounded-2xl border border-[var(--border)] bg-white space-y-2">
            <div className="text-sm font-medium text-[var(--muted)]">{t.dashboard.currentStatus}</div>
            <div className="text-lg font-bold">
              {activeIncident ? (
                <Link to="/emergency" className="text-[var(--terracotta)] underline">
                  {t.dashboard.activeEmergency} ({activeIncident.incident_code})
                </Link>
              ) : (
                t.dashboard.standby
              )}
            </div>
          </div>

          <div className="p-5 rounded-2xl border border-[var(--border)] bg-white space-y-2">
            <div className="text-sm font-medium text-[var(--muted)]">{t.dashboard.latestIncident}</div>
            <div className="text-lg font-bold truncate">
              {latest ? `${latest.incident_code} • ${latest.category} (${latest.status})` : t.dashboard.noIncidentsYet}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
