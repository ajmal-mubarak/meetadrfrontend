import React, { useState, useRef, useLayoutEffect } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface ExpandablePillListProps {
  children: React.ReactNode;
  collapsedMaxHeight?: number;
  className?: string;
  isArabic?: boolean;
  moreLabel?: string;
  lessLabel?: string;
}

/**
 * Displays a flex-wrap list of pills capped at roughly 3 lines when collapsed,
 * showing a clean "More..." / "Show less" button whenever content exceeds the cap.
 */
export const ExpandablePillList: React.FC<ExpandablePillListProps> = ({
  children,
  collapsedMaxHeight = 108,
  className = 'flex flex-wrap gap-2',
  isArabic = false,
  moreLabel,
  lessLabel,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      setHasOverflow(el.scrollHeight > collapsedMaxHeight + 4);
    };

    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const obs = new ResizeObserver(measure);
      obs.observe(el);
      return () => obs.disconnect();
    }
  }, [children, collapsedMaxHeight]);

  return (
    <div>
      <div
        ref={containerRef}
        className={`${className} overflow-hidden transition-all`}
        style={!expanded ? { maxHeight: `${collapsedMaxHeight}px` } : undefined}
      >
        {children}
      </div>

      {hasOverflow && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#0E7490] hover:text-[#2DA7B5] transition-colors cursor-pointer"
        >
          <span>
            {expanded
              ? (lessLabel || (isArabic ? 'عرض أقل' : 'Show less'))
              : (moreLabel || (isArabic ? 'عرض المزيد...' : 'More...'))}
          </span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      )}
    </div>
  );
};
