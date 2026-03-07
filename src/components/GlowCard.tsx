import { ReactNode } from 'react';

interface GlowCardProps {
  color?: 'teal' | 'red' | 'purple' | 'amber';
  children: ReactNode;
  className?: string;
}

const glowMap = {
  teal: 'glow-teal',
  red: 'glow-red',
  purple: 'glow-purple',
  amber: 'glow-amber',
};

export function GlowCard({ color = 'teal', children, className = '' }: GlowCardProps) {
  return (
    <div className={`card-finance p-5 ${glowMap[color]} ${className}`}>
      {children}
    </div>
  );
}
