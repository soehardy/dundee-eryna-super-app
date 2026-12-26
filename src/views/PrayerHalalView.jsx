import React, { useState } from 'react';
import { ArrowLeft, Compass, ExternalLink, MapPin, Moon } from 'lucide-react';
import { HALAL_AND_ESSENTIALS } from '../data/dundeeData';

const CATEGORIES = ['All', 'Mosque', 'Halal Food', 'Asian Grocery'];

export default function PrayerHalalView({ prayer, onBack }) {
  const [category, setCategory] = useState('All');

  const places =
    category === 'All'
      ? HALAL_AND_ESSENTIALS
      : HALAL_AND_ESSENTIALS.filter((p) => p.category === category);

  const nextKey = prayer?.nextPrayer?.key;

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
          <h1 className="font-display text-lg font-bold">Dundee Prayer & Halal</h1>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {prayer?.hijriDate || 'Dundee, Scotland'} · {prayer?.gregorianDate || 'Today'}
          </p>
        </div>
      </div>

      {/* Next Prayer Hero */}
      <div className="mb-4 rounded-3xl p-4 text-white shadow-sm" style={{ background: 'var(--hero-gradient)' }}>
        <div className="flex items-center justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs text-amber-200">
              <Moon className="h-3.5 w-3.5" />
              Next Prayer in Dundee
            </div>
            <div className="mt-1 font-display text-2xl font-extrabold">
              {prayer?.nextPrayer?.name || 'Isya'} · {prayer?.nextPrayer?.time12 || '6:50 pm'}
            </div>
            <div className="mt-0.5 text-xs text-white/80">
              {prayer?.nextPrayer?.countdown || ''} · {prayer?.method || 'Shafi’i · Scotland High-Lat'}
            </div>
          </div>

          {/* Visual Qibla Dial */}
          <div className="flex flex-col items-center rounded-2xl bg-white/15 px-3 py-2">
            <Compass
              className="h-7 w-7 text-amber-200"
              style={{ transform: `rotate(${(prayer?.qiblaDegrees || 121) - 45}deg)` }}
            />
            <span className="mt-1 text-[10px] font-bold">Qibla {prayer?.qiblaDegrees || 121}°</span>
            <span className="text-[9px] text-white/75">ESE</span>
          </div>
        </div>
      </div>

      {/* Full Daily Prayer Timetable */}
      <div className="surface-card mb-4 rounded-3xl p-4 shadow-sm">
        <h2 className="mb-3 font-display text-sm font-bold">Today’s Dundee Prayer Times</h2>
        <div className="space-y-2">
          {(prayer?.schedule || []).map((row) => {
            const isNext = row.key === nextKey;
            return (
              <div
                key={row.key}
                className="flex items-center justify-between rounded-2xl px-3.5 py-2.5"
                style={{
                  backgroundColor: isNext ? 'var(--rose-primary)' : 'var(--bg-soft)',
                  color: isNext ? '#fff' : 'var(--text-main)',
                }}
              >
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm font-bold">{row.name}</span>
                  <span className={`text-xs ${isNext ? 'text-white/80' : 'opacity-60'}`}>({row.english})</span>
                </div>
                <div className="flex items-center gap-2">
                  {isNext && (
                    <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold">NEXT</span>
                  )}
                  <span className="font-display text-sm font-bold tabular-nums">{row.time12}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Dundee Halal Food, Mosques & Asian Groceries */}
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="font-display text-base font-bold">Halal & Asian Spots in Dundee</h2>
      </div>

      <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className="tap-scale shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold"
            style={{
              backgroundColor: category === c ? 'var(--rose-primary)' : 'var(--bg-card)',
              color: category === c ? '#fff' : 'var(--text-muted)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {places.map((p) => (
          <div key={p.id} className="surface-card rounded-2xl p-3.5 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span
                  className="inline-block rounded-full px-2 py-0.5 text-[10px] font-bold"
                  style={{ backgroundColor: 'var(--bg-soft)', color: 'var(--rose-primary)' }}
                >
                  {p.category}
                </span>
                <h3 className="mt-1 font-display text-sm font-bold">{p.name}</h3>
                <div className="mt-0.5 flex items-center gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span>{p.area}</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {p.note}
                </p>
              </div>
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(p.mapsQuery)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="tap-scale inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold text-white"
                style={{ backgroundColor: 'var(--rose-primary)' }}
              >
                Maps <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
