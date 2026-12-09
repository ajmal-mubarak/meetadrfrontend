import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  isArabic?: boolean;
  scrollToTop?: number;
  className?: string;
}

/**
 * Computes a compact list of page numbers with `'ellipsis'` markers so large
 * page counts (e.g. 110 pages) stay on one clean row: `1 ... 4 5 6 ... 110`.
 */
export function getVisiblePages(currentPage: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const keep = new Set<number>([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
  if (currentPage <= 3) {
    keep.add(2);
    keep.add(3);
    keep.add(4);
  }
  if (currentPage >= totalPages - 2) {
    keep.add(totalPages - 1);
    keep.add(totalPages - 2);
    keep.add(totalPages - 3);
  }

  const sorted = Array.from(keep)
    .filter((p) => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b);

  const items: Array<number | 'ellipsis'> = [];
  for (let i = 0; i < sorted.length; i++) {
    const page = sorted[i];
    if (i > 0) {
      const prev = sorted[i - 1];
      if (page - prev === 2) {
        items.push(prev + 1);
      } else if (page - prev > 2) {
        items.push('ellipsis');
      }
    }
    items.push(page);
  }
  return items;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  isArabic = false,
  scrollToTop,
  className = '',
}) => {
  if (totalPages <= 1) return null;

  const goTo = (page: number) => {
    const target = Math.min(totalPages, Math.max(1, page));
    if (target === currentPage) return;
    onPageChange(target);
    if (scrollToTop !== undefined) {
      window.scrollTo({ top: scrollToTop, behavior: 'smooth' });
    }
  };

  const visible = getVisiblePages(currentPage, totalPages);

  return (
    <div className={`flex items-center gap-1.5 flex-wrap ${className}`}>
      <button
        type="button"
        onClick={() => goTo(currentPage - 1)}
        disabled={currentPage <= 1}
        className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-40 disabled:pointer-events-none transition-all cursor-pointer flex items-center gap-1"
      >
        <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" />
        <span>{isArabic ? 'السابق' : 'Previous'}</span>
      </button>

      {visible.map((item, idx) =>
        item === 'ellipsis' ? (
          <span
            key={`ellipsis-${idx}`}
            className="w-7 text-center text-xs font-bold text-slate-400 select-none"
          >
            ...
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => goTo(item)}
            aria-current={item === currentPage ? 'page' : undefined}
            className={`w-8 h-8 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${
              item === currentPage
                ? 'bg-[#2DA7B5] text-white shadow-xs font-black'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {item}
          </button>
        )
      )}

      <button
        type="button"
        onClick={() => goTo(currentPage + 1)}
        disabled={currentPage >= totalPages}
        className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-40 disabled:pointer-events-none transition-all cursor-pointer flex items-center gap-1"
      >
        <span>{isArabic ? 'التالي' : 'Next'}</span>
        <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
      </button>
    </div>
  );
};
