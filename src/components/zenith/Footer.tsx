import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="relative z-10 border-t border-white/10 bg-[#0B0918]/80 backdrop-blur-md px-6 py-8 text-center text-xs text-white/50">
      <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <svg className="w-4 h-5" viewBox="0 0 32 38" aria-hidden="true">
            <path
              d="M16 0l4.6 14.4L32 19l-11.4 4.6L16 38l-4.6-14.4L0 19l11.4-4.6z"
              fill="#fff"
            />
          </svg>
          <span className="font-['STIX_Two_Text'] text-sm text-white tracking-wider">ZENITH</span>
          <span className="text-white/30">|</span>
          <span>Orbital Predictive Infrastructure</span>
        </div>
        <div className="flex items-center gap-6 text-white/70">
          <a href="#scene" className="hover:text-white transition-colors">Platform</a>
          <a href="#scene" className="hover:text-white transition-colors">Documentation</a>
          <a href="#scene" className="hover:text-white transition-colors">Telemetry</a>
          <a href="#scene" className="hover:text-white transition-colors">Privacy</a>
        </div>
        <div className="text-white/40">
          &copy; {new Date().getFullYear()} Zenith Systems, Inc. Backed by Halley Ventures.
        </div>
      </div>
    </footer>
  );
};
