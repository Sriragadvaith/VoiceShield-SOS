import { useEffect, type RefObject } from 'react';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const linear = (t: number) => t;
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const outQuart = (t: number) => 1 - Math.pow(1 - t, 4);
const inOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const track = (p: number, a: number, b: number, ease: (t: number) => number) =>
  ease(clamp01((p - a) / (b - a)));

export function useZenithScroll(sceneRef: RefObject<HTMLElement | null>, onTriggerOpen?: () => void) {
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    const root = document.documentElement;
    const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const progress = () => {
      const scrollY = window.scrollY;
      const offsetTop = scene.offsetTop;
      const range = scene.offsetHeight - window.innerHeight;
      if (range <= 0) return 0;
      return clamp01((scrollY - offsetTop) / range);
    };

    const set = (k: string, v: string | number) => root.style.setProperty(k, String(v));

    const render = (p: number) => {
      const q = clamp01(p / 0.86);
      set('--cam-x', `${lerp(-47.957, -50, q)}%`);
      set('--cam-y', `${lerp(-80.097, -36.716, q)}%`);
      set('--cam-z', REDUCED ? 1 : 1 + 0.11 * Math.sin(Math.PI * q));

      const exit = track(p, 0.297, 0.508, linear);
      set('--hero-out', Math.pow(exit, 1.75));
      set('--hero-o', Math.pow(1 - clamp01((exit - 0.38) / 0.62), 1.25));
      set('--hero-filter', exit > 0 && exit < 1 ? `blur(calc(${(18 * Math.pow(exit, 0.9)).toFixed(3)} * var(--u-hero)))` : 'none');
      set('--hero-vis', exit >= 1 ? 'hidden' : 'visible');

      if (exit > 0) {
        set('--badge-backdrop', 'none');
      } else {
        root.style.removeProperty('--badge-backdrop');
      }

      set('--glow-o', 1 - track(p, 0.55, 0.95, inOutCubic));
      set('--plat-o', track(p, 0.557, 0.623, outCubic));
      set('--plat-text-p', track(p, 0.563, 0.967, outQuart));
      set('--plat-shot-p', track(p, 0.557, 0.984, outCubic));
      set('--plat-vis', p > 0.54 ? 'visible' : 'hidden');

      root.classList.toggle('is-moving', p > 0.001 && p < 0.999);

      if (p > 0.05 && onTriggerOpen) {
        onTriggerOpen();
      }
    };

    const SETTLE = 9;
    const MAX_RATE = 0.4;
    const EPSILON = 0.0004;

    let target = progress();
    let current = target;
    let last = 0;
    let raf = 0;

    function tick(now: number) {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
      last = now;

      if (REDUCED) {
        current = target;
      } else {
        const step = (target - current) * (1 - Math.exp(-SETTLE * dt));
        const cap = MAX_RATE * dt;
        current += Math.max(-cap, Math.min(cap, step));
        if (Math.abs(target - current) < EPSILON) {
          current = target;
        }
      }

      render(current);

      if (current !== target) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
        last = 0;
      }
    }

    const wake = () => {
      target = progress();
      if (!raf) {
        raf = requestAnimationFrame(tick);
      }
    };

    // Initial render
    render(current);

    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', wake);
      root.classList.remove('is-moving');
    };
  }, [sceneRef, onTriggerOpen]);
}
