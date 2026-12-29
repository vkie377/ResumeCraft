import { useLayoutEffect, useRef, useState } from 'react';
import type { ResumeData } from '../../types/resume';
import { hasResumeContent } from '../../utils/resumeDefaults';
import { ClassicAtsTemplate } from './ClassicAtsTemplate';
import { MinimalTemplate } from './MinimalTemplate';
import { ModernTemplate } from './ModernTemplate';
import { TechnicalTemplate } from './TechnicalTemplate';
import { A4_SHEET_HEIGHT } from './ScaledResumePreview';

export type FitTier = 'normal' | 'cozy' | 'compact' | 'tight';

export interface FitReport {
  fitTier: FitTier;
  estimatedPages: number;
  overflowsSinglePage: boolean;
}

const FIT_ORDER: FitTier[] = ['normal', 'cozy', 'compact', 'tight'];

interface ResumeDocumentProps {
  resume: ResumeData;
  isPrint?: boolean;
  /** Optional explicit fit tier (used by the hidden print mirror to match preview). */
  forcedFitTier?: FitTier;
  /** Callback invoked when auto-fit measures the A4 sheet. */
  onFitReport?: (report: FitReport) => void;
}

export function ResumeDocument({
  resume,
  isPrint = false,
  forcedFitTier,
  onFitReport,
}: ResumeDocumentProps) {
  const { design } = resume;
  const empty = !hasResumeContent(resume);
  const articleRef = useRef<HTMLElement | null>(null);
  const [autoFitTier, setAutoFitTier] = useState<FitTier>('normal');
  const fitAttemptRef = useRef<number>(0);

  const shouldAutoFit = !isPrint && !forcedFitTier && !empty && design.pageTarget === 1 && design.autoFit;
  const activeFit: FitTier = forcedFitTier ?? (shouldAutoFit ? autoFitTier : 'normal');

  useLayoutEffect(() => {
    const el = articleRef.current;
    if (!el || isPrint || empty) {
      if (empty && onFitReport) {
        onFitReport({ fitTier: 'normal', estimatedPages: 1, overflowsSinglePage: false });
      }
      return;
    }

    if (!shouldAutoFit) {
      const estimatedPages = Math.max(1, Math.ceil((el.scrollHeight - 4) / A4_SHEET_HEIGHT));
      onFitReport?.({
        fitTier: 'normal',
        estimatedPages,
        overflowsSinglePage: design.pageTarget === 1 && el.scrollHeight > A4_SHEET_HEIGHT + 6,
      });
      return;
    }

    // Step gently through readable tiers without shrinking below the CSS floor.
    let selected: FitTier = 'normal';
    let overflows = false;
    const prevAttr = el.getAttribute('data-fit');
    for (const tier of FIT_ORDER) {
      el.setAttribute('data-fit', tier);
      if (el.scrollHeight <= A4_SHEET_HEIGHT + 4) {
        selected = tier;
        overflows = false;
        break;
      }
      selected = tier;
      overflows = true;
    }
    if (prevAttr) el.setAttribute('data-fit', prevAttr);

    const estimatedPages = overflows
      ? Math.max(2, Math.ceil((el.scrollHeight - 4) / A4_SHEET_HEIGHT))
      : 1;

    if (selected !== autoFitTier) {
      fitAttemptRef.current += 1;
      setAutoFitTier(selected);
    }

    onFitReport?.({
      fitTier: selected,
      estimatedPages,
      overflowsSinglePage: overflows,
    });
  }, [resume, shouldAutoFit, isPrint, empty, autoFitTier, onFitReport, design.pageTarget]);

  return (
    <article
      ref={articleRef}
      className={`rc-doc w-[794px] min-h-[1123px] ${isPrint ? '' : 'border border-line'}`}
      data-font={design.fontFamily}
      data-size={design.fontSize}
      data-spacing={design.lineSpacing}
      data-margin={design.pageMargin}
      data-accent={design.accentColor}
      data-fit={activeFit}
    >
      {empty ? (
        <div className="print:hidden flex min-h-[1123px] flex-col items-center justify-center px-16 text-center">
          <div className="w-24 border-t border-line-strong mb-8" />
          <h2 className="font-display text-2xl font-normal text-ink tracking-tight">
            Your resume starts blank
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
            Fill in your personal details and sections on the left, or import an existing PDF, DOCX, or pasted draft. Every change appears here live on A4.
          </p>
          <div className="w-24 border-t border-line-strong mt-8" />
        </div>
      ) : design.template === 'modern' ? (
        <ModernTemplate resume={resume} />
      ) : design.template === 'minimal' ? (
        <MinimalTemplate resume={resume} />
      ) : design.template === 'technical' ? (
        <TechnicalTemplate resume={resume} />
      ) : (
        <ClassicAtsTemplate resume={resume} />
      )}
    </article>
  );
}
