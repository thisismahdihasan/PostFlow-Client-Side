import React from 'react';

const VERDICT_STYLES = {
  Good: 'badge-success',
  Watch: 'badge-warning',
  'Review seed': 'badge-error',
  'Not enough data': 'badge-ghost',
};

const formatUsPercent = (value) =>
  typeof value === 'number' ? `${value.toFixed(1)}%` : '—';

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
      <span>
        Checked {seedYield.checked} · US {seedYield.us} · {formatUsPercent(seedYield.usPercent)}
        {seedYield.missingGeography > 0 && ` · ${seedYield.missingGeography} unknown geo`}
      </span>
      <SeedVerdictBadge verdict={seedYield.verdict} />
    </div>
  );
};
