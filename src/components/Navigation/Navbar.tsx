import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Sun,
  Moon,
  Shield,
  Activity,
  Mic,
  MapPin,
  Ambulance,
  Plane,
  Users,
  LayoutDashboard,
  History,
  PhoneCall,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useVoiceShieldStore } from '@/store/useVoiceShieldStore';
import { SupportedLanguage } from '@/types/voiceshield';

export const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const {
    theme,
    toggleTheme,
    language,
    setLanguage,
    activeIncident,
    triggerDemoScenario,
    resetAllDemoData,
  } = useVoiceShieldStore();

  const [isDemoOpen, setIsDemoOpen] = useState(false);

  const desktopNavLinks = [
    { name: 'Dashboard', path: '/dashboard' },
    { name: 'Voice SOS', path: '/voice' },
    { name: 'Live Map', path: '/tracking' },
    { name: 'Ambulance', path: '/ambulance' },
    { name: 'Drone', path: '/drone' },
    { name: 'Contacts', path: '/contacts' },
    { name: 'Command Center', path: '/admin' },
    { name: 'History', path: '/history' },
  ];

  const mobileNavItems = [
    { name: 'SOS', path: '/dashboard', icon: Shield },
    { name: 'Voice', path: '/voice', icon: Mic },
    { name: 'Map', path: '/tracking', icon: MapPin },
    { name: 'Units', path: '/ambulance', icon: Ambulance },
    { name: 'Admin', path: '/admin', icon: Activity },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-[var(--bg)] border-b border-[var(--border)] transition-colors duration-150">
      {/* 9.4: Slim Top Strip (Black with white text, 12px, always visible) */}
      <div className="w-full bg-black text-white px-4 py-1.5 text-xs font-mono flex items-center justify-between tracking-wide select-none">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-white opacity-80" />
          <span>SIMULATION / DEMO DATA ONLY</span>
          <span className="hidden md:inline text-neutral-400">
            — All ambulances, drones, hospitals and alerts are simulated.
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11px]">
          <span className="text-neutral-400 hidden sm:inline">In emergency, call 112.</span>
          <a
            href="tel:112"
            onClick={(e) => {
              if (!confirm('This will dial the official emergency number 112 from your device. Proceed?')) {
                e.preventDefault();
              }
            }}
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--accent)] text-white font-medium hover:opacity-90 transition-opacity"
          >
            <PhoneCall className="w-3 h-3 stroke-[1.5]" />
            <span>Call 112</span>
          </a>
        </div>
      </div>

      {/* Main Desktop Bar */}
      <div className="max-w-[1120px] mx-auto px-4 h-14 flex items-center justify-between gap-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <NavLink to="/" className="flex items-center gap-2 text-[var(--text)] font-semibold text-sm tracking-tight">
            <span className="w-5 h-5 rounded-md bg-[var(--text)] text-[var(--bg)] flex items-center justify-center font-bold text-xs">
              V
            </span>
            <span className="font-semibold">VoiceShield</span>
            {activeIncident && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border border-[var(--accent)] text-[var(--accent)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
                Active SOS
              </span>
            )}
          </NavLink>
        </div>

        {/* Desktop Links (Flat, minimal editorial text links) */}
        <nav className="hidden lg:flex items-center gap-5 text-sm">
          {desktopNavLinks.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `text-xs transition-colors duration-150 ${
                  isActive
                    ? 'text-[var(--text)] font-semibold border-b border-[var(--text)] pb-0.5'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`
              }
            >
              {item.name}
            </NavLink>
          ))}
        </nav>

        {/* Utility Actions: Demo, Reset, Theme Toggle, Language */}
        <div className="flex items-center gap-2">
          {/* Demo Scenario Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsDemoOpen(!isDemoOpen)}
              className="h-8 px-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--border)] text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              <Play className="w-3 h-3 stroke-[1.5]" />
              <span className="hidden sm:inline">Demo</span>
            </button>

            {isDemoOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-[var(--bg)] border border-[var(--border)] rounded-xl p-1 z-50 text-xs shadow-md">
                <div className="px-3 py-1.5 text-[10px] uppercase font-mono text-[var(--muted)] border-b border-[var(--border)]">
                  Simulated Scenarios
                </div>
                <button
                  onClick={() => {
                    triggerDemoScenario('road_accident');
                    setIsDemoOpen(false);
                    navigate('/tracking');
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-[var(--surface)] text-[var(--text)]"
                >
                  Road Accident (English)
                </button>
                <button
                  onClick={() => {
                    triggerDemoScenario('breathing_difficulty');
                    setIsDemoOpen(false);
                    navigate('/tracking');
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-[var(--surface)] text-[var(--text)]"
                >
                  Breathing Distress (Hindi)
                </button>
                <button
                  onClick={() => {
                    triggerDemoScenario('fire');
                    setIsDemoOpen(false);
                    navigate('/tracking');
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-[var(--surface)] text-[var(--text)]"
                >
                  Commercial Fire (Telugu)
                </button>
                <button
                  onClick={() => {
                    triggerDemoScenario('unconscious');
                    setIsDemoOpen(false);
                    navigate('/tracking');
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-[var(--surface)] text-[var(--text)]"
                >
                  Unconscious Person (AED)
                </button>
              </div>
            )}
          </div>

          {/* Reset Demo */}
          <button
            onClick={() => {
              if (confirm('Reset all simulated missions to standby?')) {
                resetAllDemoData();
                navigate('/dashboard');
              }
            }}
            className="h-8 w-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)] flex items-center justify-center transition-colors"
            title="Reset All Missions"
          >
            <RotateCcw className="w-3.5 h-3.5 stroke-[1.5]" />
          </button>

          {/* Language Selector */}
          <div className="flex items-center border border-[var(--border)] rounded-lg p-0.5 text-xs">
            {(['en-IN', 'te-IN', 'hi-IN'] as SupportedLanguage[]).map((l) => (
              <button
                key={l}
                onClick={() => setLanguage(l)}
                className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                  language === l
                    ? 'bg-[var(--text)] text-[var(--bg)] font-semibold'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {l === 'en-IN' ? 'EN' : l === 'te-IN' ? 'TE' : 'HI'}
              </button>
            ))}
          </div>

          {/* Theme Toggle (Light / Dark) */}
          <button
            onClick={toggleTheme}
            className="h-8 w-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] flex items-center justify-center transition-colors hover:bg-[var(--border)]"
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
          >
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 stroke-[1.5]" />
            ) : (
              <Moon className="w-3.5 h-3.5 stroke-[1.5]" />
            )}
          </button>
        </div>
      </div>

      {/* 9.3: Mobile Bottom Tab Bar (5 items max with icon plus label) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg)] border-t border-[var(--border)] flex items-center justify-around py-2 px-1">
        {mobileNavItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 min-w-[56px] py-1 text-[11px] transition-colors ${
                isActive
                  ? 'text-[var(--text)] font-semibold'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`
            }
          >
            <item.icon className="w-4 h-4 stroke-[1.5]" />
            <span>{item.name}</span>
          </NavLink>
        ))}
      </div>
    </header>
  );
};
