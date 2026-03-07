import { useEffect, useState, useRef } from 'react';

interface CountUpNumberProps {
  target: number;
  duration?: number;
  prefix?: string;
  className?: string;
}

export function CountUpNumber({ target, duration = 800, prefix = '₹', className = '' }: CountUpNumberProps) {
  const [current, setCurrent] = useState(0);
  const prevTarget = useRef(target);
  const frameRef = useRef<number>();

  useEffect(() => {
    const start = prevTarget.current !== target ? current : 0;
    prevTarget.current = target;
    const startTime = performance.now();

    const animate = (time: number) => {
      const elapsed = time - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCurrent(Math.round(start + (target - start) * eased));
      if (progress < 1) frameRef.current = requestAnimationFrame(animate);
    };

    frameRef.current = requestAnimationFrame(animate);
    return () => { if (frameRef.current) cancelAnimationFrame(frameRef.current); };
  }, [target, duration]);

  return (
    <span className={`font-mono ${className}`}>
      {prefix}{current.toLocaleString('en-IN')}
    </span>
  );
}
