import React, { useRef } from 'react';
import { SceneBackdrop } from './SceneBackdrop';
import { HeroContent } from './HeroContent';
import { PlatformContent } from './PlatformContent';
import { useZenithScroll } from '../../hooks/useZenithScroll';

interface SceneProps {
  onOpenFriendverse?: () => void;
  onTriggerOpen?: () => void;
}

export const Scene: React.FC<SceneProps> = ({ onOpenFriendverse, onTriggerOpen }) => {
  const sceneRef = useRef<HTMLElement>(null);

  useZenithScroll(sceneRef, onTriggerOpen);

  return (
    <section ref={sceneRef} className="scene" id="scene">
      <div className="scene__viewport">
        <SceneBackdrop />
        <HeroContent />
        <PlatformContent onOpenFriendverse={onOpenFriendverse} />
      </div>
    </section>
  );
};
