import React from 'react';

export function Skeleton({ w = '100%', h = 16, rounded = 'var(--radius-xs)', className = '' }) {
  return (
    <div className={`skeleton ${className}`}
      style={{ width: w, height: h, borderRadius: rounded, flexShrink: 0 }} />
  );
}

export function StatCardSkeleton() {
  return (
    <div className="stat-card" style={{ display:'flex', flexDirection:'column', gap:12 }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
        <Skeleton w={100} h={12} />
        <Skeleton w={36} h={36} rounded={10} />
      </div>
      <Skeleton w={80} h={32} />
      <Skeleton w={120} h={10} />
    </div>
  );
}
