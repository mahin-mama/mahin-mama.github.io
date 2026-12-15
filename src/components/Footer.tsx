import React from 'react';
import { SITE_CONTENT } from '../data/content';
import { useGoatCounter } from '../hooks/useGoatCounter';

interface FooterProps {
  onBackToTop: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onBackToTop }) => {
  const currentYear = new Date().getFullYear();
  const { totalViews, status } = useGoatCounter();

  return (
    <footer className="bg-[#171C25] text-[#F2EEE5] border-t-2 border-[#794B55]/60 py-12 md:py-14">
      <div className="editorial-container">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-center pb-8 border-b border-[#34475A]/60">
          <div className="md:col-span-4">
            <p className="font-serif text-2xl text-[#F2EEE5]">
              {SITE_CONTENT.owner.displayName}
            </p>
          </div>

          <div className="md:col-span-5">
            <p className="font-sans text-sm leading-relaxed text-[#C9C2B5]/90 max-w-[44ch]">
              {SITE_CONTENT.owner.closingStatement}
            </p>
          </div>

          <div className="md:col-span-3 flex md:justify-end">
            <button
              type="button"
              onClick={onBackToTop}
              className="inline-flex items-center min-h-[44px] px-2 -mx-2 md:mx-0 font-mono text-xs uppercase tracking-[0.12em] text-[#D99F79] hover:text-[#F2EEE5] transition-colors cursor-pointer touch-manipulation"
            >
              {SITE_CONTENT.microcopy.backToTop}
            </button>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 font-mono text-xs text-[#A6A888]">
          <p className="tabular-nums">
            &copy; {currentYear} {SITE_CONTENT.owner.fullName}. All rights reserved.
          </p>

          <p className="tabular-nums flex items-center gap-2 text-[#A6A888]" aria-live="polite">
            <span>Total page views</span>
            <span aria-hidden="true" className="text-[#34475A]">
              ·
            </span>
            <span className="text-[#D99F79]">
              {status === 'ready' && totalViews !== null
                ? totalViews
                : status === 'loading'
                  ? '…'
                  : '—'}
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
};
