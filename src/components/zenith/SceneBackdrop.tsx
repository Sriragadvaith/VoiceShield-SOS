import React, { useState } from 'react';
import { ZENITH_ASSETS } from '../../lib/assets';

export const SceneBackdrop: React.FC = () => {
  const [loadError, setLoadError] = useState(false);

  return (
    <div className="scene__backdrop">
      <div className="scene__camera">
        {!loadError ? (
          <img
            className="scene__photo"
            src={ZENITH_ASSETS.hero}
            width="1536"
            height="2752"
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            onError={() => setLoadError(true)}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0B0918] text-[#c9b2ff] text-sm">
            <span>Asset loading fallback</span>
          </div>
        )}
      </div>
      <div className="scene__glow"></div>
    </div>
  );
};
