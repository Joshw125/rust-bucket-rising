// ═══════════════════════════════════════════════════════════════════════════════
// RUST BUCKET RISING - ScaledSection Component
// Wraps a section with CSS transform: scale() while adjusting layout dimensions
// ═══════════════════════════════════════════════════════════════════════════════

import { useRef, useState, useEffect, type ReactNode } from 'react';

interface ScaledSectionProps {
  scale: number;
  children: ReactNode;
  className?: string;
  /** For sections with known fixed dimensions, skip ResizeObserver */
  fixedWidth?: number;
  fixedHeight?: number;
  /** Transform origin. Default: 'top left' */
  origin?: string;
}

/**
 * Scales its content DOWN (never up past maxScale) so it always fits the
 * container — the fix for tall/wide content clipping at small window sizes.
 */
export function AutoFitSection({
  children,
  className,
  maxScale = 1,
  sizeToContent = false,
}: {
  children: ReactNode;
  className?: string;
  maxScale?: number;
  /** Fit WIDTH only, and let the container's height follow the scaled content
      (for bands whose height isn't externally constrained). */
  sizeToContent?: boolean;
}) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, h: 0 });

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    const update = () => {
      const availW = outer.clientWidth;
      const availH = outer.clientHeight;
      const w = inner.scrollWidth;
      const h = inner.scrollHeight;
      if (w > 0 && h > 0 && availW > 0) {
        const scale = sizeToContent
          ? Math.min(maxScale, availW / w)
          : (availH > 0 ? Math.min(maxScale, availW / w, availH / h) : 1);
        setFit({ scale, h });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(outer);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [maxScale, sizeToContent]);

  const { scale, h } = fit;
  return (
    <div
      ref={outerRef}
      className={className}
      style={{
        display: 'flex',
        alignItems: sizeToContent ? 'flex-start' : 'center',
        justifyContent: 'center',
        width: '100%',
        height: sizeToContent ? (h > 0 ? h * scale : undefined) : '100%',
        overflow: 'hidden',
      }}
    >
      <div
        ref={innerRef}
        style={{ transform: scale !== 1 ? `scale(${scale})` : undefined, transformOrigin: sizeToContent ? 'top center' : 'center center', flex: 'none' }}
      >
        {children}
      </div>
    </div>
  );
}

export function ScaledSection({
  scale,
  children,
  className,
  fixedWidth,
  fixedHeight,
  origin = 'top left',
}: ScaledSectionProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState({ width: 0, height: 0 });

  useEffect(() => {
    // Skip measurement if fixed dimensions provided
    if (fixedWidth !== undefined && fixedHeight !== undefined) return;

    const el = contentRef.current;
    if (!el) return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setMeasured({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [fixedWidth, fixedHeight]);

  const baseWidth = fixedWidth ?? measured.width;
  const baseHeight = fixedHeight ?? measured.height;

  // Only constrain dimensions when we have known sizes
  const hasFixedWidth = fixedWidth !== undefined;
  const hasFixedHeight = fixedHeight !== undefined;

  return (
    <div
      className={className}
      style={{
        ...(hasFixedWidth ? { width: baseWidth * scale } : {}),
        ...(hasFixedHeight ? { height: baseHeight * scale } : {}),
        overflow: 'visible',
      }}
    >
      <div
        ref={contentRef}
        style={{
          transform: scale !== 1 ? `scale(${scale})` : undefined,
          transformOrigin: origin,
          willChange: scale !== 1 ? 'transform' : undefined,
        }}
      >
        {children}
      </div>
    </div>
  );
}
