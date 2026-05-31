'use client';

import { useEffect, useState } from 'react';

const COLORS = ['#F59E0B', '#3B82F6', '#10B981', '#EC4899', '#8B5CF6', '#EF4444', '#F97316'];
const SHAPES = ['■', '●', '▲', '★', '◆'];

interface Particle {
  id: number;
  left: number;
  color: string;
  shape: string;
  duration: number;
  delay: number;
  size: number;
}

function makeParticles(count: number): Particle[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    shape: SHAPES[Math.floor(Math.random() * SHAPES.length)],
    duration: 2.5 + Math.random() * 2,
    delay: Math.random() * 1.2,
    size: 10 + Math.floor(Math.random() * 10),
  }));
}

export default function Confetti({ active }: { active: boolean }) {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    if (active) {
      setParticles(makeParticles(60));
    } else {
      setParticles([]);
    }
  }, [active]);

  if (!active || particles.length === 0) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {particles.map(p => (
        <span
          key={p.id}
          style={{
            position: 'absolute',
            left: `${p.left}%`,
            top: '-20px',
            color: p.color,
            fontSize: `${p.size}px`,
            animationName: 'confetti-fall',
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
            animationTimingFunction: 'linear',
            animationFillMode: 'forwards',
            lineHeight: 1,
          }}
        >
          {p.shape}
        </span>
      ))}
    </div>
  );
}
