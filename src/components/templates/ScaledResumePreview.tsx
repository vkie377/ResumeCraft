import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

interface ScaledResumePreviewProps {
  children: ReactNode;
  /** When true, clamps the preview height to a single A4 sheet (794x1123). */
  singlePageCrop?: boolean;
  /** Show subtle non-printing horizontal page-break guide(s) at A4 sheet boundaries. */
  showPageGuides?: boolean;
  /** Optional upper cap on scale factor. */
  maxScale?: number;
  className?: string;
}

export const A4_SHEET_WIDTH = 794;
export const A4_SHEET_HEIGHT = 1123;

export function ScaledResumePreview({
  children,
  singlePageCrop = false,
  showPageGuides = false,
  maxScale = 1,
  className = '',
}: ScaledResumePreviewProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [pageCount, setPageCount] = useState(1);

  useEffect(() => {
    const stage = stageRef.current;
    const content = contentRef.current;
    if (!stage || !content) return;

    const update = () => {
      const availableWidth = stage.clientWidth;
      if (availableWidth <= 0) return;
      const scale = Math.min(maxScale, availableWidth / A4_SHEET_WIDTH);
      const measured = content.scrollHeight;
      const naturalHeight = singlePageCrop
        ? A4_SHEET_HEIGHT
        : Math.max(A4_SHEET_HEIGHT, measured);
      stage.style.setProperty('--rc-scale', String(scale));
      stage.style.setProperty('--rc-stage-height', `${Math.ceil(naturalHeight * scale)}px`);
      const nextPages = Math.max(1, Math.ceil((measured - 4) / A4_SHEET_HEIGHT));
      setPageCount(nextPages);
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(stage);
    ro.observe(content);
    return () => ro.disconnect();
  }, [singlePageCrop, maxScale, children]);

  return (
    <div ref={stageRef} className={`rc-preview-stage ${className}`}>
      <div ref={contentRef} className="rc-preview-scaler">
        {children}
        {showPageGuides && !singlePageCrop && pageCount > 1
          ? Array.from({ length: pageCount - 1 }).map((_, idx) => (
              <div
                key={idx}
                aria-hidden="true"
                className="print:hidden pointer-events-none absolute left-0 right-0 flex items-center justify-end pr-3 border-t border-dashed border-sage/60"
                style={{ top: `${(idx + 1) * A4_SHEET_HEIGHT}px` }}
              >
                <span className="-mt-5 bg-surface px-2 py-0.5 text-[11px] font-medium text-sage border border-sage-line">
                  End of A4 page {idx + 1}
                </span>
              </div>
            ))
          : null}
      </div>
    </div>
  );
}
