import React, { useState, useMemo } from 'react';
import { ZENITH_ASSETS } from '../../lib/assets';

interface PlatformContentProps {
  onOpenFriendverse?: () => void;
}

export const PlatformContent: React.FC<PlatformContentProps> = ({ onOpenFriendverse }) => {
  const [activeNav, setActiveNav] = useState('Dashboard');
  const [activeTab, setActiveTab] = useState('Orbit');

  // Generate the exact dot matrix matching reference algorithm
  const dotsData = useMemo(() => {
    let s = 7;
    const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const dots: Array<{ cx: number; cy: number; opacity: string }> = [];

    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 12; x++) {
        const d = Math.max(0, 1 - Math.hypot(x - 7.5, y - 2.5) / 8);
        const opacity = (0.08 + d * 0.8 * (0.6 + rnd() * 0.4)).toFixed(2);
        dots.push({
          cx: 3.5 + x * 21,
          cy: 3.5 + y * 17,
          opacity,
        });
      }
    }
    return dots;
  }, []);

  const barHeights = [52, 70, 88, 64, 104, 82];

  return (
    <div className="platform__content">
      <span className="pill">
        <span className="pill__dot"></span>Live Telemetry
      </span>
      <h2 className="platform__title">
        Clear the atmosphere with predictive infrastructure that thinks ahead
      </h2>

      <div className="shot" aria-label="Zenith dashboard preview">
        <div className="shot__window">
          {/* Top toolbar */}
          <div className="shot__toolbar" aria-hidden="true">
            <i className="tl t1"></i>
            <i className="tl t2"></i>
            <i className="tl t3"></i>
            <svg className="tb tb--side" viewBox="0 0 14 11">
              <rect x=".5" y=".5" width="13" height="10" rx="2" />
              <path d="M5 .5v10" />
            </svg>
            <span className="tb-hist">
              <svg viewBox="0 0 24 20">
                <path d="M14 5l-5 5 5 5" />
              </svg>
              <svg viewBox="0 0 24 20">
                <path d="M10 5l5 5-5 5" />
              </svg>
            </span>
            <span className="addr">
              <svg className="addr__shield" viewBox="0 0 10 12">
                <path d="M5 .5l4 1.5v4c0 2.6-1.8 4.5-4 5.5-2.2-1-4-2.9-4-5.5v-4z" />
              </svg>
              <span className="addr__plate">
                <span className="addr__in">
                  <svg viewBox="0 0 6 8">
                    <rect x=".5" y="3.5" width="5" height="4" rx="1" />
                    <path d="M1.5 3.5V2.5a1.5 1.5 0 013 0v1" />
                  </svg>
                  zenith.ai
                </span>
                <svg className="addr__reload" viewBox="0 0 8 9">
                  <path d="M6.8 4.5A3 3 0 114.4 1.6M4.5.3l.9 1.3-1.4.7" />
                </svg>
              </span>
            </span>
            <span className="tb-tools">
              <svg viewBox="0 0 14 14">
                <path d="M7 2v8M4 7l3 3 3-3M2 12h10" />
              </svg>
              <svg viewBox="0 0 14 14">
                <path d="M7 9V1M4 4l3-3 3 3M3 6H2v7h10V6h-1" />
              </svg>
              <svg viewBox="0 0 14 14">
                <path d="M7 2v10M2 7h10" />
              </svg>
              <svg viewBox="0 0 14 14">
                <rect x="1.5" y="3.5" width="9" height="9" rx="1.5" />
                <path d="M4 1.5h7.5a1 1 0 011 1V10" />
              </svg>
            </span>
          </div>

          {/* Product nav */}
          <nav className="dash-nav" aria-label="Product">
            <button
              type="button"
              className={`dn ${activeNav === 'Dashboard' ? 'is-active' : ''}`}
              style={{ '--x': 0 } as React.CSSProperties}
              onClick={() => setActiveNav('Dashboard')}
            >
              <svg viewBox="0 0 13 13">
                <rect x="1" y="1" width="4.5" height="4.5" rx="1" />
                <rect x="7.5" y="1" width="4.5" height="4.5" rx="1" />
                <rect x="1" y="7.5" width="4.5" height="4.5" rx="1" />
                <rect x="7.5" y="7.5" width="4.5" height="4.5" rx="1" />
              </svg>
              Dashboard
            </button>
            <button
              type="button"
              className={`dn ${activeNav === 'Data' ? 'is-active' : ''}`}
              style={{ '--x': 89 } as React.CSSProperties}
              onClick={() => setActiveNav('Data')}
            >
              <svg viewBox="0 0 13 13">
                <ellipse cx="6.5" cy="3" rx="5" ry="2" />
                <path d="M1.5 3v7c0 1.1 2.2 2 5 2s5-.9 5-2V3M1.5 6.5c0 1.1 2.2 2 5 2s5-.9 5-2" />
              </svg>
              Data
            </button>
            <button
              type="button"
              className={`dn ${activeNav === 'Network' ? 'is-active' : ''}`}
              style={{ '--x': 150 } as React.CSSProperties}
              onClick={() => setActiveNav('Network')}
            >
              <svg viewBox="0 0 13 13">
                <circle cx="6.5" cy="6.5" r="5.5" />
                <path d="M1 6.5h11M6.5 1c-2 2-2 9 0 11M6.5 1c2 2 2 9 0 11" />
              </svg>
              Network
            </button>
            <button
              type="button"
              className={`dn ${activeNav === 'Analytics' ? 'is-active' : ''}`}
              style={{ '--x': 227 } as React.CSSProperties}
              onClick={() => setActiveNav('Analytics')}
            >
              <svg viewBox="0 0 13 13">
                <path d="M1 12h11M3 9V6M6.5 9V3M10 9V5" />
              </svg>
              Analytics
            </button>
            <button
              type="button"
              className={`dn ${activeNav === 'Setting' ? 'is-active' : ''}`}
              style={{ '--x': 307 } as React.CSSProperties}
              onClick={() => setActiveNav('Setting')}
            >
              <svg viewBox="0 0 13 13">
                <circle cx="6.5" cy="6.5" r="2" />
                <path d="M6.5 1v2M6.5 10v2M1 6.5h2M10 6.5h2M2.6 2.6L4 4M9 9l1.4 1.4M2.6 10.4L4 9M9 4l1.4-1.4" />
              </svg>
              Setting
            </button>

            <span className="dn-user">
              <span className="dn-user__av">
                <img
                  src={ZENITH_ASSETS.avatar}
                  width="256"
                  height="256"
                  alt=""
                  aria-hidden="true"
                />
                <i></i>
              </span>
              Maya R.
            </span>
          </nav>

          {/* Tabs */}
          <div className="tabs" aria-hidden="true">
            <button
              type="button"
              className={activeTab === 'Orbit' ? 'is-active' : ''}
              style={{ '--x': 0 } as React.CSSProperties}
              onClick={() => setActiveTab('Orbit')}
            >
              Orbit
            </button>
            <button
              type="button"
              className={activeTab === 'Fleet' ? 'is-active' : ''}
              style={{ '--x': 142 } as React.CSSProperties}
              onClick={() => setActiveTab('Fleet')}
            >
              Fleet
            </button>
            <button
              type="button"
              className={activeTab === 'Signals' ? 'is-active' : ''}
              style={{ '--x': 300 } as React.CSSProperties}
              onClick={() => setActiveTab('Signals')}
            >
              Signals
            </button>
          </div>

          {/* Card 1: Revenue */}
          <div className="card card--revenue">
            <span className="card__title">Revenue</span>
            <span className="card__figure">
              $14,205,890<i>.00</i>
            </span>
            <span className="card__delta">
              <b>+32.4%</b>vs. previous period ($10.7M)
            </span>
            <svg className="area" viewBox="0 0 245.5 69.5" aria-hidden="true">
              <defs>
                <linearGradient id="af" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#fff" stopOpacity=".28" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <g stroke="#fff" strokeOpacity=".1">
                <path d="M11.5 0v69.5M66.5 0v69.5M121.5 0v69.5M176.5 0v69.5M231.5 0v69.5" />
              </g>
              <path
                d="M0 66.5h245.5"
                stroke="#fff"
                strokeOpacity=".35"
                strokeDasharray="5 4"
              />
              <path
                d="M0 58C18 56 30 44 50 46S80 30 98 33 128 20 146 24 176 12 196 15 228 4 245.5 6V69.5H0Z"
                fill="url(#af)"
                stroke="none"
              />
              <path
                d="M0 58C18 56 30 44 50 46S80 30 98 33 128 20 146 24 176 12 196 15 228 4 245.5 6"
                strokeWidth="1.4"
              />
            </svg>
            <span className="axis">
              <i style={{ '--x': 3 } as React.CSSProperties}>10:00</i>
              <i style={{ '--x': 59 } as React.CSSProperties}>12:00</i>
              <i style={{ '--x': 114 } as React.CSSProperties}>14:00</i>
              <i style={{ '--x': 169 } as React.CSSProperties}>16:00</i>
              <i style={{ '--x': 223 } as React.CSSProperties}>18:00</i>
            </span>
          </div>

          {/* Card 2: Launch Leads */}
          <div className="card card--leads">
            <span className="card__title">Launch Leads</span>
            <svg className="dots" viewBox="0 0 238 109" aria-hidden="true">
              {dotsData.map((dot, idx) => (
                <circle
                  key={idx}
                  cx={dot.cx}
                  cy={dot.cy}
                  r={3.5}
                  fillOpacity={dot.opacity}
                />
              ))}
            </svg>
            <span className="stat" style={{ '--x': 0 } as React.CSSProperties}>
              <span className="stat__label">Total Generated</span>
              <span className="stat__value">84,592</span>
            </span>
            <span className="stat" style={{ '--x': 128 } as React.CSSProperties}>
              <span className="stat__label">AI-Qualified (AQI)</span>
              <span className="stat__value">94.2%</span>
            </span>
          </div>

          {/* Card 3: Sales Velocity */}
          <div className="card card--sales">
            <span className="card__title">Sales Velocity</span>
            <svg className="bars" viewBox="0 0 246 120" aria-hidden="true">
              <path d="M0 .5h246" strokeOpacity=".1" />
              <path d="M60 .5h57M123 .5h110" />
              {barHeights.map((h, i) => {
                const x = i * 42;
                return (
                  <React.Fragment key={i}>
                    <rect
                      x={x}
                      y={120 - h}
                      width={35}
                      height={h}
                      fill="#D9D9D9"
                      fillOpacity={0.1}
                    />
                    <rect x={x} y={120 - h} width={35} height={2} fill="#fff" />
                  </React.Fragment>
                );
              })}
            </svg>
            <span
              className="stat stat--sm"
              style={{ '--x': 0 } as React.CSSProperties}
            >
              <span className="stat__label">Active Pipeline</span>
              <span className="stat__value">$4.8M</span>
            </span>
            <span
              className="stat stat--sm"
              style={{ '--x': 120 } as React.CSSProperties}
            >
              <span className="stat__label">Win Rate Prediction</span>
              <span className="stat__value">85%</span>
            </span>
          </div>

          {/* Card 4: Mission Log */}
          <div className="card card--log">
            <span className="card__title">Mission Log</span>
            <ul className="log">
              <li>
                <b>SYS</b>Initiating deep-scan protocol
                {onOpenFriendverse ? (
                  <button
                    type="button"
                    onClick={onOpenFriendverse}
                    className="ml-auto text-xs px-2 py-0.5 rounded bg-[#9353d3]/30 hover:bg-[#9353d3]/60 text-[#c9b2ff] border border-[#c9b2ff]/40 transition-colors cursor-pointer"
                    title="Launch Friendverse 3D simulation"
                  >
                    RUN 3D ↗
                  </button>
                ) : (
                  <em>DONE</em>
                )}
              </li>
              <li>
                <b>AI</b>Model &apos;Zenith-V4&apos; loaded. Latency: 0.08ms
              </li>
              <li>
                <b>NET</b>Re-routing traffic to Global Node Alpha
              </li>
            </ul>
          </div>

          {/* Card 5: Trajectory */}
          <div className="card card--trajectory">
            <span className="card__title">Trajectory</span>
            <span className="stat" style={{ '--x': 0 } as React.CSSProperties}>
              <span className="stat__label">Escape Velocity</span>
              <span className="stat__value">99.98%</span>
            </span>
            <span className="stat" style={{ '--x': 141 } as React.CSSProperties}>
              <span className="stat__label">Target ARR</span>
              <span className="stat__value">$50,000,000</span>
            </span>
            <span className="stat" style={{ '--x': 275 } as React.CSSProperties}>
              <span className="stat__label">Confidence Score</span>
              <span className="stat__value">99.98%</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
