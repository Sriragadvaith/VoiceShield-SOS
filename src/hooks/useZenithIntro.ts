import { useEffect, useCallback } from 'react';

export function useZenithIntro() {
  const open = useCallback(() => {
    document.documentElement.classList.add('is-open');
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('js');

    const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const initialProgress = window.scrollY / (window.innerHeight * 3 || 1);

    if (REDUCED || initialProgress > 0.02) {
      root.classList.add('is-instant', 'is-open');
      return;
    }

    let started = false;
    let timer1: ReturnType<typeof setTimeout> | undefined;
    let timer2: ReturnType<typeof setTimeout> | undefined;

    const start = () => {
      if (started) return;
      started = true;
      root.classList.add('is-ready');

      const subtitle = document.querySelector('.hero__subtitle');
      if (subtitle) {
        subtitle.addEventListener('animationend', open, { once: true });
      }
      timer2 = setTimeout(open, 1800);
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(start).catch(start);
    } else {
      start();
    }

    timer1 = setTimeout(start, 1200);

    return () => {
      if (timer1) clearTimeout(timer1);
      if (timer2) clearTimeout(timer2);
    };
  }, [open]);

  return { open };
}
