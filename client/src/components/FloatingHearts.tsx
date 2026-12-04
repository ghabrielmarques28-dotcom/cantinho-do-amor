import React, { useMemo } from 'react';

export function FloatingHearts({ count = 12 }: { count?: number }) {
  const hearts = useMemo(() => {
    return Array.from({ length: count }, (_, idx) => ({
      id: idx,
      left: `${(idx * 8.3 + 4) % 96}%`,
      size: 12 + (idx % 4) * 5,
      duration: 14 + (idx % 5) * 3.5,
      delay: (idx * 1.7) % 10,
      color: idx % 3 === 0 ? '#f43f5e' : idx % 3 === 1 ? '#c084fc' : '#fb7185',
    }));
  }, [count]);

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
      {hearts.map((h) => (
        <span
          key={h.id}
          className="animate-float-heart absolute -bottom-10 select-none opacity-25"
          style={{
            left: h.left,
            fontSize: `${h.size}px`,
            color: h.color,
            animationDuration: `${h.duration}s`,
            animationDelay: `${h.delay}s`,
          }}
        >
          ♥
        </span>
      ))}
    </div>
  );
}
