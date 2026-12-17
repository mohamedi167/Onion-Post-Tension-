import { useEffect, useRef, useState } from 'react';
import { Language } from '../data/content';

interface AnimatedCounterProps {
  target: number;
  lang: Language;
  reducedMotion: boolean;
}

export function AnimatedCounter({ target, lang, reducedMotion }: AnimatedCounterProps) {
  const [displayValue, setDisplayValue] = useState(reducedMotion ? target : 0);
  const elRef = useRef<HTMLSpanElement>(null);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (reducedMotion) {
      setDisplayValue(target);
      return;
    }

    const el = elRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !hasAnimatedRef.current) {
          hasAnimatedRef.current = true;
          const start = performance.now();
          const duration = 1100;

          const step = (now: number) => {
            const p = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            setDisplayValue(Math.round(target * eased));
            if (p < 1) {
              requestAnimationFrame(step);
            }
          };
          requestAnimationFrame(step);
        }
      },
      { threshold: 0.3 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [target, reducedMotion]);

  const formatted = new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US').format(
    displayValue
  );

  return (
    <span ref={elRef} className="tabular-nums font-mono-tech">
      {formatted}
    </span>
  );
}
