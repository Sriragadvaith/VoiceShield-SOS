import React from 'react';

export const HeroContent: React.FC = () => {
  return (
    <div className="hero__content">
      <div className="hero__badge">
        <div className="hero__badge-row">
          <span className="hero__badge-label">Backed by:</span>
          <span className="hero__badge-logo">
            <b>◆</b> Halley Ventures
          </span>
        </div>
      </div>
      <h1 className="hero__title">
        <span className="line">
          <span className="line__in">Launch your&nbsp;</span>
        </span>
        <span className="line">
          <span className="line__in">mission data past&nbsp;</span>
        </span>
        <span className="line">
          <span className="line__in">the horizon</span>
        </span>
      </h1>
      <p className="hero__subtitle">
        Orbital-grade forecasting and reasoning models built for what comes next
      </p>
    </div>
  );
};
