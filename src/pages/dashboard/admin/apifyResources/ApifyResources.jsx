import React from 'react';
import { AlertTriangle, CircleSlash, Gauge, Info, RefreshCw } from 'lucide-react';
import { useMe } from '../../../../hooks/useMe';
import { useApifyResources } from '../../../../hooks/useApifyResources';
import LoadingState from '../../../../components/common/LoadingState';
import ErrorState from '../../../../components/common/ErrorState';
import { formatDisplayDateTime } from '../../../../utils/dateTime';

const LOW_BUDGET_RATIO = 0.1;

const STATUS_META = {
  AVAILABLE: { label: 'Available', badge: 'badge-success' },
  BUDGET_EXHAUSTED: { label: 'Budget exhausted', badge: 'badge-error' },
  INSUFFICIENT_CREDIT: { label: 'Insufficient credit', badge: 'badge-error' },
  BILLING_OR_PLAN_LIMIT: { label: 'Billing / plan limit', badge: 'badge-warning' },
  AUTHENTICATION_ERROR: { label: 'Authentication error', badge: 'badge-error' },
  CONCURRENCY_LIMIT: { label: 'Concurrency limit', badge: 'badge-warning' },
};

const humanize = (s) =>
  s.toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

const statusMeta = (status) =>
  STATUS_META[status] || {
    label: status ? humanize(status) : 'Unknown',
    badge: 'badge-ghost',
  };

const usd = (v) =>
  v === null || v === undefined
    ? 'Unknown'
    : `$${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Totals only include known values; prefix "≥" when some accounts are unknown.
const usdTotal = (t, total) =>
  t.knownCount === 0 && total > 0
    ? 'Unknown'
    : `${t.knownCount < total ? '≥ ' : ''}${usd(t.totalUsd)}`;

const isLowBudget = (r) =>
  r.monthlyLimitUsd !== null &&
  r.remainingUsd !== null &&
  r.monthlyLimitUsd > 0 &&
  r.remainingUsd / r.monthlyLimitUsd <= LOW_BUDGET_RATIO;

// Each enabled account lands in at most one alert group (highest priority first).
const ALERT_GROUPS = [
  { key: 'exhausted', title: 'Monthly budget exhausted', tone: 'alert-error', hint: 'The monthly usage budget is used up.' },
  { key: 'credit', title: 'Insufficient credit', tone: 'alert-error', hint: 'Apify reports not enough credit to run.' },
  { key: 'auth', title: 'Authentication errors', tone: 'alert-error', hint: 'The stored token was rejected.' },
  { key: 'billing', title: 'Billing or plan limit', tone: 'alert-warning', hint: 'A billing or plan limit blocks this account.' },
  { key: 'other', title: 'Other account health issues', tone: 'alert-warning', hint: 'The account is not in a healthy state.' },
  { key: 'low', title: 'Low remaining monthly budget', tone: 'alert-warning', hint: '10% or less of the monthly limit remains.' },
];

const classify = (r) => {
  if (r.enabled !== true) return null;
  switch (r.status) {
    case 'BUDGET_EXHAUSTED': return 'exhausted';
    case 'INSUFFICIENT_CREDIT': return 'credit';
    case 'AUTHENTICATION_ERROR': return 'auth';
    case 'BILLING_OR_PLAN_LIMIT': return 'billing';
    case 'AVAILABLE': return isLowBudget(r) ? 'low' : null;
    default: return 'other';
  }
};

const SummaryCard = ({ label, value, sub, tone = '' }) => (
  <div className="rounded-2xl border border-base-200 bg-base-100 p-4 shadow-sm min-w-0">
    <p className="text-xs font-medium text-base-content/60">{label}</p>
    <p className={`mt-1 text-2xl font-semibold tabular-nums truncate ${tone}`}>{value}</p>
    {sub && <p className="mt-1 text-xs text-base-content/50">{sub}</p>}
  </div>
);

const UsageBar = ({ r }) => {
  if (r.monthlyLimitUsd === null || r.usedUsd === null || r.monthlyLimitUsd <= 0) {
    return <span className="text-xs text-base-content/40">Unknown</span>;
  }
  const pct = Math.min(100, Math.max(0, (r.usedUsd / r.monthlyLimitUsd) * 100));
  const color = pct >= 100 ? 'progress-error' : pct >= 90 ? 'progress-warning' : 'progress-primary';
  return (
    <div className="flex items-center gap-2 min-w-32">
      <progress className={`progress ${color} w-24`} value={pct} max="100" />
      <span className="text-xs tabular-nums text-base-content/60">{Math.round(pct)}%</span>
    </div>
  );
};

const ApifyResources = () => {
  const { isAdmin, isLoading: meLoading } = useMe();
  const { data, isLoading, isError, refetch, refresh, isRefreshing, refreshError } = useApifyResources(isAdmin);

  if (meLoading) return <LoadingState message="Checking access..." fullScreen />;

  if (!isAdmin) {
    return (
      <div className="p-6 text-center text-error">
        You do not have permission to view this page.
      </div>
    );
  }

  if (isLoading) return <LoadingState message="Loading Apify resources..." fullScreen />;

  // Only a failure with nothing loaded replaces the page; a failed refresh keeps old data.
  if (isError && !data) {
    return (
      <ErrorState
        message="Apify resource data could not be loaded. Check the server configuration or try again."
        onRetry={() => refetch()}
      />
    );
  }

  const { resources, summary, fetchedAt } = data;
  const groups = ALERT_GROUPS.map((g) => ({
    ...g,
    items: resources.filter((r) => classify(r) === g.key),
  })).filter((g) => g.items.length > 0);
  const disabled = resources.filter((r) => r.enabled === false);
  const unknownState = resources.filter((r) => r.enabled === null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2">
            <Gauge className="size-6 text-primary" /> Apify Resources
          </h1>
          <p className="text-sm text-base-content/60 mt-1">
            Data fetched {formatDisplayDateTime(fetchedAt)}. Refresh runs a new health check on every
            account, which can take several seconds. Status is not monitored continuously.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-sm btn-outline rounded-xl"
          onClick={() => refresh()}
          disabled={isRefreshing}
        >
          <RefreshCw className={`size-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          {isRefreshing ? 'Checking accounts...' : 'Refresh'}
        </button>
      </div>

      {refreshError && !isRefreshing && (
        <div role="alert" className="alert alert-warning">
          <AlertTriangle className="size-5" />
          <span>
            Refresh failed. Showing previously loaded data from {formatDisplayDateTime(fetchedAt)},
            which may be outdated.
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
        <SummaryCard label="Total accounts" value={summary.totalAccounts} sub={`${summary.disabledAccounts} disabled`} />
        <SummaryCard label="Available" value={summary.availableAccounts} tone="text-success" sub={`${usdTotal(summary.availableRemaining, summary.availableAccounts)} remaining`} />
        <SummaryCard label="With issues" value={summary.issueAccounts} tone={summary.issueAccounts ? 'text-error' : ''} />
        <SummaryCard label="Exhausted" value={summary.exhaustedAccounts} tone={summary.exhaustedAccounts ? 'text-warning' : ''} />
        <SummaryCard label="Monthly usage budget" value={usdTotal(summary.monthlyLimit, summary.totalAccounts)} />
        <SummaryCard label="Used" value={usdTotal(summary.used, summary.totalAccounts)} />
        <SummaryCard label="Remaining budget" value={usdTotal(summary.remaining, summary.totalAccounts)} sub="Not wallet balance" />
      </div>
      {!summary.budgetComplete && summary.totalAccounts > 0 && (
        <p className="text-xs text-base-content/60 -mt-3">
          Some budget values are unknown, so totals marked “≥” are incomplete.
        </p>
      )}

      {(groups.length > 0 || disabled.length > 0 || unknownState.length > 0) && (
        <div className="space-y-3">
          {groups.map((g) => (
            <div key={g.key} role="alert" className={`alert ${g.tone} alert-soft items-start`}>
              <AlertTriangle className="size-5 mt-0.5" />
              <div className="min-w-0">
                <h3 className="font-semibold">{g.title} ({g.items.length})</h3>
                <p className="text-sm opacity-80">{g.hint}</p>
                <ul className="mt-1 text-sm list-disc pl-5">
                  {g.items.map((r) => (
                    <li key={r.resourceId} className="break-words">
                      <span className="font-medium">{r.resourceId}</span>
                      {g.key === 'low' && ` — ${usd(r.remainingUsd)} of ${usd(r.monthlyLimitUsd)} left`}
                      {g.key === 'other' && ` — ${statusMeta(r.status).label}`}
                      {r.lastError && g.key !== 'low' && `: ${r.lastError}`}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
          {disabled.length > 0 && (
            <div role="alert" className="alert alert-soft items-start">
              <CircleSlash className="size-5 mt-0.5" />
              <span className="text-sm">
                Disabled by configuration (not failed): {disabled.map((r) => r.resourceId).join(', ')}
              </span>
            </div>
          )}
          {unknownState.length > 0 && (
            <div role="alert" className="alert alert-soft items-start">
              <Info className="size-5 mt-0.5" />
              <span className="text-sm">
                Enabled state unknown: {unknownState.map((r) => r.resourceId).join(', ')}
              </span>
            </div>
          )}
        </div>
      )}

      <div className="rounded-2xl border border-base-200 bg-base-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table table-md w-full">
            <thead className="bg-base-200/50">
              <tr>
                <th>Account</th>
                <th className="text-right">Monthly budget</th>
                <th className="text-right">Used</th>
                <th className="text-right">Remaining</th>
                <th>Usage</th>
                <th>Status</th>
                <th className="text-right">Slots</th>
                <th>Last checked</th>
                <th>Latest error</th>
              </tr>
            </thead>
            <tbody>
              {resources.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-10 text-base-content/60">
                    No Apify accounts were returned.
                  </td>
                </tr>
              ) : (
                resources.map((r) => {
                  const meta = statusMeta(r.status);
                  return (
                    <tr key={r.resourceId} className="hover hover:bg-base-200/20">
                      <td className="font-medium whitespace-nowrap">{r.resourceId}</td>
                      <td className="text-right tabular-nums">{usd(r.monthlyLimitUsd)}</td>
                      <td className="text-right tabular-nums">{usd(r.usedUsd)}</td>
                      <td className="text-right tabular-nums">{usd(r.remainingUsd)}</td>
                      <td><UsageBar r={r} /></td>
                      <td>
                        <div className="flex flex-wrap gap-1">
                          <span className={`badge badge-soft badge-sm whitespace-nowrap ${meta.badge}`}>{meta.label}</span>
                          {r.enabled === false && <span className="badge badge-soft badge-sm badge-neutral">Disabled</span>}
                          {r.enabled === null && <span className="badge badge-soft badge-sm badge-ghost">State unknown</span>}
                        </div>
                      </td>
                      <td className="text-right tabular-nums">{r.availableConcurrentSlots ?? 'Unknown'}</td>
                      <td className="whitespace-nowrap text-sm">{formatDisplayDateTime(r.lastCheckedAt, 'Never')}</td>
                      <td className="max-w-xs text-sm text-base-content/70">
                        {r.lastError ? <span className="line-clamp-2" title={r.lastError}>{r.lastError}</span> : '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ApifyResources;
