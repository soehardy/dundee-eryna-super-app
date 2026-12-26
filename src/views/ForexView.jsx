import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpDown, Bell, Check, TrendingDown, TrendingUp } from 'lucide-react';
import InteractiveChart from '../components/InteractiveChart';

const QUICK_AMOUNTS = [5, 20, 50, 100, 500];

export default function ForexView({ forex, range, onSelectRange, targetRate, onSaveTargetRate, onBack }) {
  const rate = forex?.rate || 5.31;
  const [direction, setDirection] = useState('GBP_TO_MYR');
  const [amountStr, setAmountStr] = useState('100');
  const [targetInput, setTargetInput] = useState(String(targetRate || 5.25));
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    if (targetRate) setTargetInput(String(targetRate));
  }, [targetRate]);

  const numericAmount = Math.max(0, parseFloat(amountStr) || 0);
  const converted =
    direction === 'GBP_TO_MYR' ? numericAmount * rate : rate > 0 ? numericAmount / rate : 0;

  const targetNum = parseFloat(targetRate) || 0;
  const isGoodRate = targetNum > 0 && rate <= targetNum;

  const handleSaveAlert = (e) => {
    e.preventDefault();
    const val = parseFloat(targetInput);
    if (!Number.isFinite(val) || val <= 0) return;
    onSaveTargetRate(Number(val.toFixed(4)));
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  return (
    <div className="px-4 pb-28 pt-4">
      <div className="mb-4 flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Home"
          className="tap-scale flex h-11 w-11 items-center justify-center rounded-2xl surface-card"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="font-display text-lg font-bold">GBP ↔ MYR Forex</h1>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Live mid-market rate · {forex?.date || 'Today'}
          </p>
        </div>
      </div>

      {/* Live Rate Card */}
      <div className="surface-card mb-4 rounded-3xl p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
            British Pound to Ringgit
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
              (forex?.changePct || 0) >= 0
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
            }`}
          >
            {(forex?.changePct || 0) >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
            {(forex?.changePct || 0) >= 0 ? '+' : ''}
            {forex?.changePct ?? 0}%
          </span>
        </div>

        <div className="mb-3 flex items-baseline gap-2">
          <span className="font-display text-3xl font-extrabold">£1 = RM {rate.toFixed(4)}</span>
        </div>

        <div className="mb-3 flex gap-2">
          {['7d', '30d', '90d'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onSelectRange(r)}
              className="tap-scale rounded-full px-3.5 py-1.5 text-xs font-semibold"
              style={{
                backgroundColor: range === r ? 'var(--rose-primary)' : 'var(--bg-soft)',
                color: range === r ? '#fff' : 'var(--text-muted)',
              }}
            >
              {r.toUpperCase()}
            </button>
          ))}
        </div>

        <InteractiveChart
          points={forex?.series || []}
          color="#B4466C"
          currencyPrefix="RM "
          decimals={4}
          height={175}
        />

        <div className="mt-3 grid grid-cols-2 gap-2 border-t pt-3 text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="rounded-xl p-2" style={{ backgroundColor: 'var(--bg-soft)' }}>
            <div style={{ color: 'var(--text-muted)' }}>USD → MYR</div>
            <div className="font-semibold">RM {(forex?.usdToMyr || 4.21).toFixed(4)}</div>
          </div>
          <div className="rounded-xl p-2" style={{ backgroundColor: 'var(--bg-soft)' }}>
            <div style={{ color: 'var(--text-muted)' }}>GBP → EUR</div>
            <div className="font-semibold">€{(forex?.gbpToEur || 1.19).toFixed(4)}</div>
          </div>
        </div>
      </div>

      {/* Instant Converter */}
      <div className="surface-card mb-4 rounded-3xl p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-base font-bold">Instant Converter</h2>
          <button
            type="button"
            onClick={() => setDirection((d) => (d === 'GBP_TO_MYR' ? 'MYR_TO_GBP' : 'GBP_TO_MYR'))}
            className="tap-scale inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--rose-primary)' }}
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            Swap
          </button>
        </div>

        <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
          {direction === 'GBP_TO_MYR' ? 'Amount in British Pounds (£ GBP)' : 'Amount in Malaysian Ringgit (RM MYR)'}
        </label>
        <input
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          value={amountStr}
          onChange={(e) => setAmountStr(e.target.value)}
          className="mb-3 w-full rounded-2xl border px-4 py-3 font-display text-xl font-bold outline-none"
          style={{ backgroundColor: 'var(--bg-soft)', borderColor: 'var(--border-subtle)', color: 'var(--text-main)' }}
          placeholder="0.00"
        />

        <div className="mb-3 flex flex-wrap gap-2">
          {QUICK_AMOUNTS.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => setAmountStr(String(amt))}
              className="tap-scale rounded-full px-3 py-1.5 text-xs font-semibold"
              style={{ backgroundColor: 'var(--bg-soft)', color: 'var(--rose-primary)' }}
            >
              {direction === 'GBP_TO_MYR' ? `£${amt}` : `RM ${amt}`}
            </button>
          ))}
        </div>

        <div className="rounded-2xl p-4" style={{ backgroundColor: 'var(--bg-soft)' }}>
          <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            {direction === 'GBP_TO_MYR' ? 'Converted to Malaysian Ringgit' : 'Converted to British Pounds'}
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold" style={{ color: 'var(--rose-primary)' }}>
            {direction === 'GBP_TO_MYR'
              ? `RM ${converted.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
              : `£${converted.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          </div>
          <div className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Tip: Compare Wise, Maybank MAE & BigPay before transferring tuition or allowance.
          </div>
        </div>
      </div>

      {/* Target Rate Alert */}
      <form onSubmit={handleSaveAlert} className="surface-card rounded-3xl p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4" style={{ color: 'var(--rose-primary)' }} />
            <h2 className="font-display text-sm font-bold">Good-Time-to-Transfer Target</h2>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              isGoodRate ? 'bg-emerald-500/15 text-emerald-700' : 'bg-amber-500/15 text-amber-700'
            }`}
          >
            {isGoodRate ? 'Great Rate Now!' : `Target ≤ RM ${targetNum.toFixed(2)}`}
          </span>
        </div>
        <p className="mb-3 text-xs" style={{ color: 'var(--text-muted)' }}>
          Set your ideal MYR per £1 rate so you can tell at a glance when sending Ringgit to Dundee is cheaper.
        </p>
        <div className="flex items-center gap-2">
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            value={targetInput}
            onChange={(e) => setTargetInput(e.target.value)}
            aria-label="Target MYR per GBP rate"
            className="min-w-0 flex-1 rounded-2xl border px-3.5 py-2.5 font-semibold outline-none"
            style={{ backgroundColor: 'var(--bg-soft)', borderColor: 'var(--border-subtle)', color: 'var(--text-main)' }}
          />
          <button
            type="submit"
            className="tap-scale inline-flex shrink-0 items-center gap-1 rounded-2xl px-4 py-2.5 text-sm font-semibold text-white"
            style={{ backgroundColor: 'var(--rose-primary)' }}
          >
            {savedToast ? <Check className="h-4 w-4" /> : null}
            {savedToast ? 'Saved' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}
