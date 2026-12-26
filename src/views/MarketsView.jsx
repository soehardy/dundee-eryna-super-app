import React from 'react';
import { ArrowLeft, Coins, TrendingDown, TrendingUp } from 'lucide-react';
import InteractiveChart from '../components/InteractiveChart';
import Sparkline from '../components/Sparkline';

const SYMBOLS = [
  { id: 'XAU', label: 'Gold' },
  { id: 'XAG', label: 'Silver' },
  { id: 'XRP', label: 'XRP' },
  { id: 'XLM', label: 'XLM' },
  { id: 'BTC', label: 'BTC' },
  { id: 'ETH', label: 'ETH' },
];

const RANGES = ['1D', '1W', '1M', '1Y'];
const CURRENCIES = ['USD', 'GBP', 'MYR'];

function getCurrencyMeta(asset, currency) {
  if (!asset) return { prefix: '$', multiplier: 1, price: 0 };
  if (currency === 'GBP') return { prefix: '£', multiplier: asset.usdToGbp || 0.79, price: asset.priceGbp };
  if (currency === 'MYR') return { prefix: 'RM ', multiplier: asset.usdToMyr || 4.21, price: asset.priceMyr };
  return { prefix: '$', multiplier: 1, price: asset.priceUsd };
}

export default function MarketsView({
  selectedSymbol,
  onSelectSymbol,
  assetDetail,
  watchlist = [],
  range,
  onSelectRange,
  currency,
  onSelectCurrency,
  loading,
  onBack,
}) {
  const { prefix, multiplier, price } = getCurrencyMeta(assetDetail, currency);
  const decimals = assetDetail?.decimals ?? 2;
  const isUp = (assetDetail?.changePct || 0) >= 0;

  return (
    <div className="px-4 pb-28 pt-4">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Home"
              className="tap-scale flex h-11 w-11 items-center justify-center rounded-2xl surface-card"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <div>
            <h1 className="font-display text-lg font-bold">Live Spot Markets</h1>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Gold, Silver, XRP, XLM & Crypto
            </p>
          </div>
        </div>

        {/* Currency Switcher */}
        <div className="flex rounded-full p-1 surface-card">
          {CURRENCIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onSelectCurrency(c)}
              className="tap-scale rounded-full px-2.5 py-1 text-[11px] font-bold"
              style={{
                backgroundColor: currency === c ? 'var(--rose-primary)' : 'transparent',
                color: currency === c ? '#fff' : 'var(--text-muted)',
              }}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Asset Selector Pills */}
      <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto pb-1">
        {SYMBOLS.map((s) => {
          const active = selectedSymbol === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectSymbol(s.id)}
              className="tap-scale shrink-0 rounded-full px-4 py-2 text-xs font-bold"
              style={{
                backgroundColor: active ? 'var(--rose-primary)' : 'var(--bg-card)',
                color: active ? '#fff' : 'var(--text-main)',
                border: active ? '1px solid transparent' : '1px solid var(--border-subtle)',
              }}
            >
              {s.label} <span className="opacity-75">{s.id}</span>
            </button>
          );
        })}
      </div>

      {/* Hero Interactive Chart Card */}
      <div className="surface-card mb-4 rounded-3xl p-4 shadow-sm">
        <div className="mb-1 flex items-center justify-between">
          <div>
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
              <span>{assetDetail?.name || selectedSymbol} ({selectedSymbol}) {assetDetail?.unit === 'oz' ? '· Per Troy Oz' : ''}</span>
              {loading && (
                <span className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ backgroundColor: 'var(--bg-soft)', color: 'var(--rose-primary)' }}>
                  Updating…
                </span>
              )}
            </span>
            <div className="mt-0.5 font-display text-3xl font-extrabold">
              {loading && !assetDetail
                ? '...'
                : `${prefix}${Number(price || 0).toLocaleString('en-US', {
                    minimumFractionDigits: decimals,
                    maximumFractionDigits: decimals,
                  })}`}
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
              isUp ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
            }`}
          >
            {isUp ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
            {isUp ? '+' : ''}
            {assetDetail?.changePct ?? 0}%
          </span>
        </div>

        {/* Timeframe Selector */}
        <div className="my-3 flex gap-2">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onSelectRange(r)}
              className="tap-scale flex-1 rounded-xl py-1.5 text-xs font-bold"
              style={{
                backgroundColor: range === r ? 'var(--rose-primary)' : 'var(--bg-soft)',
                color: range === r ? '#fff' : 'var(--text-muted)',
              }}
            >
              {r}
            </button>
          ))}
        </div>

        <InteractiveChart
          points={assetDetail?.points || []}
          color={assetDetail?.accent || '#B4466C'}
          currencyPrefix={prefix}
          multiplier={multiplier}
          decimals={decimals}
          height={195}
        />

        {/* Malaysian Gold Per-Gram Helper */}
        {assetDetail?.category === 'metal' && assetDetail?.myrPerGram999 && (
          <div
            className="mt-3 flex items-center justify-between rounded-2xl p-3 text-xs"
            style={{ backgroundColor: 'var(--bg-soft)' }}
          >
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-amber-600" />
              <span className="font-semibold">
                {assetDetail.id === 'XAU' ? 'Malaysia Gold / gram' : 'Malaysia Silver / gram'}
              </span>
            </div>
            <div className="text-right font-bold" style={{ color: 'var(--rose-primary)' }}>
              <div>999: RM {assetDetail.myrPerGram999.toFixed(2)}/g</div>
              {assetDetail.myrPerGram916 && (
                <div className="text-[11px] opacity-80">916: RM {assetDetail.myrPerGram916.toFixed(2)}/g</div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Full Spot Watchlist */}
      <h2 className="mb-2.5 font-display text-sm font-bold">All Live Spot Assets</h2>
      <div className="space-y-2.5">
        {watchlist.map((item) => {
          const itemPrice =
            currency === 'GBP' ? item.priceGbp : currency === 'MYR' ? item.priceMyr : item.priceUsd;
          const itemPrefix = currency === 'GBP' ? '£' : currency === 'MYR' ? 'RM ' : '$';
          const up = item.changePct >= 0;
          const isSelected = item.id === selectedSymbol;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSymbol(item.id)}
              className="tap-scale surface-card flex w-full items-center justify-between rounded-2xl p-3.5 text-left shadow-sm"
              style={{
                borderColor: isSelected ? 'var(--rose-primary)' : 'var(--border-subtle)',
                borderWidth: isSelected ? '1.5px' : '1px',
              }}
            >
              <div className="min-w-[82px]">
                <div className="font-display text-sm font-bold">{item.name}</div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {item.symbol}
                </div>
              </div>
              <div className="w-24 px-2">
                <Sparkline data={item.spark} color={item.accent} height={30} width={88} />
              </div>
              <div className="text-right">
                <div className="font-display text-sm font-bold">
                  {itemPrefix}
                  {Number(itemPrice || 0).toLocaleString('en-US', {
                    minimumFractionDigits: item.decimals,
                    maximumFractionDigits: item.decimals,
                  })}
                </div>
                <div className={`text-xs font-semibold ${up ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {up ? '+' : ''}
                  {item.changePct}%
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
