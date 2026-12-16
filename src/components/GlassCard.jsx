import React from 'react';

export function GlassCard({ children, className = '', hover = false, ...props }) {
  return (
    <div
      className={`glass-panel animate-fade-up ${hover ? 'glass-card-hover' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
