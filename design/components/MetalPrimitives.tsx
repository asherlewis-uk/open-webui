/**
 * Reference Machined-Metal Primitives (Web / React)
 * Pairs directly with ../metal.css and ./tokens.ts.
 * Drop-in fallback when the libraries.dev Pro registry is unavailable (e.g. Replit).
 */

import React from 'react';

export interface MetalSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  active?: boolean;
  disabled?: boolean;
}

export function MetalSheet({ className = '', children, ...rest }: MetalSurfaceProps) {
  return (
    <div className={`metal-sheet ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}

export function MetalCard({ active, disabled, className = '', children, ...rest }: MetalSurfaceProps) {
  const stateCls = `${active ? 'is-active' : ''} ${disabled ? 'is-disabled' : ''}`.trim();
  return (
    <div className={`metal-card ${stateCls} ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}

export interface MetalButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  volt?: boolean;
  active?: boolean;
}

export function MetalButton({ volt, active, disabled, className = '', children, ...rest }: MetalButtonProps) {
  if (disabled) {
    return (
      <button type="button" disabled className={`ow-btn-disabled ${className}`.trim()} {...rest}>
        {children}
      </button>
    );
  }
  return (
    <button
      type="button"
      className={`ow-metal-btn ${volt ? 'is-volt' : ''} ${active ? 'is-active' : ''} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}

export interface MetalGlyphProps extends React.HTMLAttributes<HTMLDivElement> {
  hot?: boolean;
  size?: number;
}

export function MetalGlyph({ hot, size = 44, className = '', style, children, ...rest }: MetalGlyphProps) {
  return (
    <div
      className={`ow-glyph ${hot ? 'is-hot' : ''} ${className}`.trim()}
      style={{ width: size, height: size, ...style }}
      {...rest}
    >
      {children}
    </div>
  );
}
