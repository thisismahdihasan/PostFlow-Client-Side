import React from 'react';

const VERDICT_STYLES = {
  Good: 'badge-success',
  Watch: 'badge-warning',
  'Review seed': 'badge-error',
  'Not enough data': 'badge-ghost',
};

const MIN_CHECKED = 50; // mirrors the server's provisional verdict threshold

const formatUsPercent = (value) =>
  typeof value === 'number' ? `${value.toFixed(1)}%` : '—';

export const SeedChecked = ({ seedYield }) => (
  <div className="whitespace-nowrap">
    {seedYield.checked < MIN_CHECKED ? (
      <>
        <div title={`${seedYield.checked} of ${MIN_CHECKED} checked needed for a verdict`}>
          {seedYield.checked}/{MIN_CHECKED} checked
        </div>
        <progress
          className="progress progress-primary w-16 h-1 block mx-auto"
          value={seedYield.checked}
          max={MIN_CHECKED}
          aria-hidden="true"
        />
      </>
    ) : (
      seedYield.checked
    )}
    {seedYield.missingGeography > 0 && (
      <div
        className="text-[10px] text-base-content/50"
        title="Completed candidates without a reliable geography result"
      >
        {seedYield.missingGeography} unknown
      </div>
    )}
  </div>
);

export const SeedUsPercent = ({ value }) => <>{formatUsPercent(value)}</>;

export const SeedVerdictBadge = ({ verdict }) => (
  <span className={`badge badge-sm font-semibold whitespace-nowrap ${VERDICT_STYLES[verdict] || 'badge-ghost'}`}>
    {verdict || '—'}
  </span>
);

/**
 * Compact one-line yield summary for the mobile card.
 */
export const SeedYieldSummary = ({ seedYield }) => {
  if (!seedYield) return null;
  return (
    <div className="flex items-center justify-between gap-2 border-t border-base-200/60 pt-2 text-xs text-base-content/70">
      <span className="flex flex-wrap gap-x-1.5">
        <span className="whitespace-nowrap">
          {seedYield.checked < MIN_CHECKED ? `${seedYield.checked}/${MIN_CHECKED} checked` : `${seedYield.checked} checked`}
        </span>
        <span className="whitespace-nowrap">· US {seedYield.us}</span>
        <span className="whitespace-nowrap">· {formatUsPercent(seedYield.usPercent)}</span>
        {seedYield.missingGeography > 0 && (
          <span className="whitespace-nowrap">· {seedYield.missingGeography} unknown</span>
        )}
      </span>
      <SeedVerdictBadge verdict={seedYield.verdict} />
    </div>
  );
};
