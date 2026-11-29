import React, { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  Home,
  Mic,
  AlertTriangle,
  Building2,
  Ambulance,
  MessageSquare,
  Users,
  MapPin,
  Activity,
  History,
  Settings,
  FlaskConical,
  Phone,
  Menu,
  X,
  Globe,
  Shield,
} from 'lucide-react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { getTranslations, LANGUAGE_LABELS } from '@/i18n/translations';
import { SupportedLanguage } from '@/types/voiceshield';
import { ToastNotification } from '@/components/ui/StateViews';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { language, setLanguage, toast, activeIncident, backendConnected } = useVoiceShieldStore();
  const t = getTranslations(language);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { to: '/dashboard', label: t.nav.home, icon: Home },
    { to: '/voice', label: t.nav.voice, icon: Mic },
    { to: '/emergency', label: t.nav.emergency, icon: AlertTriangle },
    { to: '/hospitals', label: t.nav.hospitals, icon: Building2 },
    { to: '/ambulance', label: t.nav.ambulance, icon: Ambulance },
    { to: '/communication', label: t.nav.communication, icon: MessageSquare },
    { to: '/contacts', label: t.nav.contacts, icon: Users },
    { to: '/location', label: t.nav.location, icon: MapPin },
    { to: '/response', label: t.nav.response, icon: Activity },
    { to: '/history', label: t.nav.history, icon: History },
    { to: '/settings', label: t.nav.settings, icon: Settings },
    { to: '/demo', label: t.nav.demo, icon: FlaskConical },
  ];

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label="Main navigation" className="space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3.5 px-4 min-h-[48px] rounded-xl text-[15px] font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-[var(--forest)] text-white font-semibold shadow-sm'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--sage-light)] hover:text-[var(--forest)]'
              }`
            }
          >
            <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
            <span className="truncate">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)]">
      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-white/80 backdrop-blur-md">
        <div className="w-full px-3 sm:px-6 lg:px-8 min-h-[68px] flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden min-h-[44px] min-w-[44px] shrink-0 flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text)] cursor-pointer hover:bg-[var(--surface-secondary)] transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link to="/dashboard" className="flex items-center gap-2 sm:gap-3 no-underline text-[var(--text)] min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[var(--forest)] text-white flex items-center justify-center shrink-0 shadow-sm">
                <Shield className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-base sm:text-xl font-extrabold leading-tight tracking-tight truncate">
                  {t.appTitle}
                </div>
                <div className="text-xs text-[var(--muted)] hidden sm:block truncate">
                  {t.appSubtitle}
                </div>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {activeIncident && (
              <Link
                to="/emergency"
                className="hidden md:inline-flex items-center gap-2 px-3.5 min-h-[40px] rounded-xl bg-[var(--terracotta)] text-white text-sm font-semibold no-underline shadow-sm"
              >
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                <span>{activeIncident.incident_code || 'ACTIVE SOS'}</span>
              </Link>
            )}

            <div className="flex items-center gap-1 sm:gap-1.5 border border-[var(--border)] rounded-xl bg-white px-2 sm:px-2.5 min-h-[44px]">
              <Globe className="w-4 h-4 text-[var(--muted)] shrink-0 hidden sm:block" aria-hidden="true" />
              <label htmlFor="header-lang-select" className="sr-only">
                {t.languageLabel}
              </label>
              <select
                id="header-lang-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                className="bg-transparent text-xs sm:text-sm font-medium text-[var(--text)] focus:outline-none cursor-pointer py-1"
              >
                {(['en-IN', 'te-IN', 'hi-IN'] as SupportedLanguage[]).map((code) => (
                  <option key={code} value={code} className="bg-[var(--card)] text-[var(--text)]">
                    {LANGUAGE_LABELS[code].native}
                  </option>
                ))}
              </select>
            </div>

            <a
              href="tel:112"
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 min-h-[44px] rounded-xl bg-[var(--terracotta)] text-white font-bold text-sm hover:bg-[var(--critical)] no-underline shrink-0 shadow-sm transition-colors"
              aria-label={t.call112Now}
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              <span>112</span>
            </a>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-80 max-w-[85vw] bg-white border-r border-[var(--border)] h-full overflow-y-auto p-5 space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
              <span className="text-lg font-extrabold text-[var(--text)]">{t.appTitle}</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-[var(--border)] cursor-pointer hover:bg-[var(--bg-secondary)] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNavLinks(() => setMobileMenuOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Layout */}
      <div className="flex-1 w-full flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 border-r border-[var(--border)] bg-white">
          <div className="sticky top-[68px] p-4 space-y-5 h-[calc(100vh-68px)] overflow-y-auto">
            {renderNavLinks()}
            <div className="p-3.5 rounded-xl bg-[var(--sage-light)] border border-[var(--sage)]/20 text-xs space-y-1">
              <div className="flex items-center justify-between font-semibold text-[var(--forest)]">
                <span>{t.dashboard.backendConnected}</span>
                <span className={backendConnected ? 'text-[var(--sage)]' : 'text-[var(--terracotta)]'}>
                  {backendConnected ? '●' : '○'}
                </span>
              </div>
              <p className="text-[var(--text-secondary)]">
                {backendConnected ? t.dashboard.connected : t.dashboard.disconnected}
              </p>
            </div>
          </div>
        </aside>

        {/* Page Container — no max-width constraint */}
        <main className="flex-1 min-w-0 px-4 sm:px-8 lg:px-12 py-8 sm:py-10">
          <div className="page-enter max-w-6xl mx-auto space-y-8">{children}</div>
        </main>
      </div>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] bg-white/60 py-5 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm text-[var(--muted)]">
          <p className="max-w-3xl">{t.disclaimer}</p>
          <Link
            to="/language"
            className="text-sm font-semibold text-[var(--forest)] no-underline hover:underline shrink-0"
          >
            {t.changeLanguage}
          </Link>
        </div>
      </footer>

      <ToastNotification message={toast} />
    </div>
  );
}
