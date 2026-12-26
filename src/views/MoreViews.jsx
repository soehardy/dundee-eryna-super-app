import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bus,
  Check,
  CloudRain,
  Droplets,
  ExternalLink,
  Heart,
  MessageCircle,
  Newspaper,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Share,
  ShieldAlert,
  Smartphone,
  Sun,
  Sunrise,
  Sunset,
  Trash2,
  Wallet,
  Wind,
  X,
} from 'lucide-react';
import { DUNDEE_TRANSPORT, EMERGENCY_DIRECTORY } from '../data/dundeeData';

// ==========================================
// 1. BUS & RAIL VIEW (NINEWELLS & SCOTLAND)
// ==========================================
export function TransportView({ onBack }) {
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
          <h1 className="font-display text-lg font-bold">Dundee Bus & Rail</h1>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Ninewells Hospital, Edinburgh & Glasgow
          </p>
        </div>
      </div>

      <div className="mb-4 rounded-3xl p-4 text-white" style={{ background: 'var(--hero-gradient)' }}>
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
          <Bus className="h-4 w-4" /> Scottish Student Tip
        </div>
        <p className="mt-1 text-sm font-medium leading-relaxed">
          Under 22 in Scotland? Your <strong>Young Scot NEC Card</strong> gives you <strong>FREE</strong> bus travel on
          Xplore Dundee (including Ninewells buses) AND Ember electric coaches to Edinburgh & Glasgow!
        </p>
      </div>

      <div className="space-y-3">
        {DUNDEE_TRANSPORT.map((t) => (
          <div key={t.id} className="surface-card rounded-2xl p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className="rounded-xl px-2.5 py-1 font-display text-xs font-extrabold text-white"
                    style={{ backgroundColor: 'var(--rose-primary)' }}
                  >
                    {t.line}
                  </span>
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                    {t.operator}
                  </span>
                </div>
                <div className="mt-2 text-sm font-semibold">{t.route}</div>
                <div className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  Frequency: {t.freq}
                </div>
                <div className="mt-1.5 text-xs font-medium" style={{ color: 'var(--rose-primary)' }}>
                  {t.highlight}
                </div>
              </div>
              <a
                href={t.url}
                target="_blank"
                rel="noopener noreferrer"
                className="tap-scale inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold"
                style={{ backgroundColor: 'var(--bg-soft)', color: 'var(--rose-primary)' }}
              >
                Live <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ==========================================
// 2. DUAL-CURRENCY STUDENT BUDGET TRACKER
// ==========================================
const BUDGET_CATEGORIES = ['Groceries', 'Halal & Asian', 'Transport', 'Campus', 'Rent & Bills', 'Personal'];

export function BudgetView({ userData, fxRate = 5.31, onUpdateUserData, onBack }) {
  const budget = userData.budget || { monthlyLimitGbp: 650, expenses: [] };
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('GBP');
  const [category, setCategory] = useState('Groceries');
  const [editingLimit, setEditingLimit] = useState(false);
  const [limitInput, setLimitInput] = useState(String(budget.monthlyLimitGbp || 650));

  useEffect(() => {
    if (budget.monthlyLimitGbp) setLimitInput(String(budget.monthlyLimitGbp));
  }, [budget.monthlyLimitGbp]);

  const totalGbp = (budget.expenses || []).reduce((acc, e) => acc + (Number(e.amountGbp) || 0), 0);
  const totalMyr = totalGbp * fxRate;
  const limitGbp = Number(budget.monthlyLimitGbp) || 650;
  const remainingGbp = limitGbp - totalGbp;
  const usedPct = Math.min(100, Math.round((totalGbp / limitGbp) * 100));

  const handleAddExpense = (e) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!label.trim() || !Number.isFinite(num) || num <= 0) return;
    const gbpVal = currency === 'GBP' ? num : num / fxRate;
    const item = {
      id: `e-${Date.now()}`,
      label: label.trim(),
      amountGbp: Number(gbpVal.toFixed(2)),
      category,
      date: new Date().toISOString().slice(0, 10),
    };
    onUpdateUserData({
      budget: {
        ...budget,
        expenses: [item, ...(budget.expenses || [])],
      },
    });
    setLabel('');
    setAmount('');
  };

  const handleDeleteExpense = (id) => {
    onUpdateUserData({
      budget: {
        ...budget,
        expenses: (budget.expenses || []).filter((x) => x.id !== id),
      },
    });
  };

  const handleSaveLimit = (e) => {
    e.preventDefault();
    const val = parseFloat(limitInput);
    if (!Number.isFinite(val) || val <= 0) return;
    onUpdateUserData({ budget: { ...budget, monthlyLimitGbp: Number(val.toFixed(0)) } });
    setEditingLimit(false);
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
          <h1 className="font-display text-lg font-bold">Student Budget (£ / RM)</h1>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Synced to live rate £1 = RM {fxRate.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Monthly Summary Card */}
      <div className="mb-4 rounded-3xl p-4 text-white shadow-sm" style={{ background: 'var(--hero-gradient)' }}>
        <div className="flex items-start justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs text-white/80">
              <Wallet className="h-3.5 w-3.5" /> Spent This Month
            </div>
            <div className="mt-1 font-display text-3xl font-extrabold">£{totalGbp.toFixed(2)}</div>
            <div className="text-sm font-semibold text-amber-200">≈ RM {totalMyr.toFixed(2)}</div>
          </div>
          <div className="text-right">
            <div className="text-xs text-white/80">Remaining</div>
            <div className="font-display text-lg font-bold">
              {remainingGbp >= 0 ? `£${remainingGbp.toFixed(2)}` : `-£${Math.abs(remainingGbp).toFixed(2)}`}
            </div>
            <button
              type="button"
              onClick={() => setEditingLimit((v) => !v)}
              className="mt-1 text-[11px] underline underline-offset-2"
            >
              Limit: £{limitGbp}
            </button>
          </div>
        </div>

        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-white/20">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${usedPct}%`,
              backgroundColor: usedPct > 90 ? '#FCA5A5' : '#FDE68A',
            }}
          />
        </div>

        {editingLimit && (
          <form onSubmit={handleSaveLimit} className="mt-3 flex gap-2">
            <input
              type="number"
              inputMode="decimal"
              value={limitInput}
              onChange={(e) => setLimitInput(e.target.value)}
              className="flex-1 rounded-xl bg-white px-3 py-2 text-sm text-slate-900"
              placeholder="Monthly GBP limit"
            />
            <button type="submit" className="tap-scale rounded-xl bg-amber-300 px-4 py-2 text-xs font-bold text-slate-900">
              Update
            </button>
          </form>
        )}
      </div>

      {/* Add Expense Form */}
      <form onSubmit={handleAddExpense} className="surface-card mb-4 space-y-2.5 rounded-3xl p-4 shadow-sm">
        <h2 className="font-display text-sm font-bold">Log New Expense</h2>
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="e.g. Tesco meal deal, Lidl groceries..."
          className="w-full rounded-2xl border px-3.5 py-2.5 outline-none"
          style={{ backgroundColor: 'var(--bg-soft)', borderColor: 'var(--border-subtle)', color: 'var(--text-main)' }}
        />
        <div className="grid grid-cols-3 gap-2">
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="col-span-2 rounded-2xl border px-3.5 py-2.5 font-semibold outline-none"
            style={{ backgroundColor: 'var(--bg-soft)', borderColor: 'var(--border-subtle)', color: 'var(--text-main)' }}
          />
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            aria-label="Expense currency"
            className="rounded-2xl border px-3 py-2.5 text-sm font-bold outline-none"
            style={{ backgroundColor: 'var(--bg-soft)', borderColor: 'var(--border-subtle)', color: 'var(--text-main)' }}
          >
            <option value="GBP">£ GBP</option>
            <option value="MYR">RM MYR</option>
          </select>
        </div>
        <div className="flex gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Expense category"
            className="flex-1 rounded-2xl border px-3 py-2.5 text-sm outline-none"
            style={{ backgroundColor: 'var(--bg-soft)', borderColor: 'var(--border-subtle)', color: 'var(--text-main)' }}
          >
            {BUDGET_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="tap-scale inline-flex items-center gap-1 rounded-2xl px-4 py-2.5 text-sm font-bold text-white"
            style={{ backgroundColor: 'var(--rose-primary)' }}
          >
            <Plus className="h-4 w-4" /> Log
          </button>
        </div>
      </form>

      {/* Expenses List */}
      <h2 className="mb-2.5 font-display text-sm font-bold">Recent Expenses</h2>
      <div className="space-y-2">
        {(budget.expenses || []).map((item) => (
          <div key={item.id} className="surface-card flex items-center justify-between rounded-2xl p-3.5 shadow-sm">
            <div className="min-w-0 flex-1 pr-2">
              <div className="truncate text-sm font-semibold">{item.label}</div>
              <div className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                {item.category} · {item.date}
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="text-right">
                <div className="font-display text-sm font-bold">£{Number(item.amountGbp).toFixed(2)}</div>
                <div className="text-[11px]" style={{ color: 'var(--rose-primary)' }}>
                  RM {(Number(item.amountGbp) * fxRate).toFixed(2)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteExpense(item.id)}
                aria-label={`Delete ${item.label}`}
                className="tap-scale p-1.5 opacity-55 hover:opacity-100"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ==========================================
// 3. LIVE NEWS VIEW (DUNDEE / UK / MALAYSIA)
// ==========================================
export function NewsView({ region, onSelectRegion, articles = [], loading, onRefresh, onBack }) {
  const [query, setQuery] = useState('');
  const filtered = query.trim()
    ? articles.filter(
        (a) =>
          a.title.toLowerCase().includes(query.toLowerCase()) ||
          (a.summary || '').toLowerCase().includes(query.toLowerCase())
      )
    : articles;

  return (
    <div className="px-4 pb-28 pt-4">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            className="tap-scale flex h-11 w-11 items-center justify-center rounded-2xl surface-card"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="font-display text-lg font-bold">Live News Hub</h1>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Dundee · UK & NHS · Malaysia
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          aria-label="Refresh news"
          className="tap-scale flex h-10 w-10 items-center justify-center rounded-2xl surface-card"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="mb-3 flex gap-2">
        {[
          { id: 'dundee', label: 'Dundee' },
          { id: 'uk', label: 'UK & NHS' },
          { id: 'malaysia', label: 'Malaysia' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectRegion(tab.id)}
            className="tap-scale flex-1 rounded-full py-2 text-xs font-bold"
            style={{
              backgroundColor: region === tab.id ? 'var(--rose-primary)' : 'var(--bg-card)',
              color: region === tab.id ? '#fff' : 'var(--text-muted)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 opacity-50" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter headlines..."
          className="w-full rounded-2xl border py-2.5 pl-10 pr-4 text-sm outline-none surface-card"
        />
      </div>

      {loading && filtered.length === 0 ? (
        <div className="py-12 text-center text-sm opacity-60">Loading live headlines...</div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center text-sm opacity-60">No matching stories found.</div>
      ) : (
        <div className="space-y-3">
          {filtered.map((a) => (
            <a
              key={a.id}
              href={a.link}
              target="_blank"
              rel="noopener noreferrer"
              className="tap-scale surface-card flex gap-3 rounded-2xl p-3.5 shadow-sm"
            >
              {a.image ? (
                <img
                  src={a.image}
                  alt=""
                  loading="lazy"
                  className="h-16 w-16 shrink-0 rounded-xl object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              ) : (
                <div
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: 'var(--bg-soft)', color: 'var(--rose-primary)' }}
                >
                  <Newspaper className="h-6 w-6" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="line-clamp-2 font-display text-sm font-bold leading-snug">{a.title}</div>
                {a.summary && (
                  <p className="mt-1 line-clamp-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {a.summary}
                  </p>
                )}
                <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium" style={{ color: 'var(--rose-primary)' }}>
                  <span>{a.source}</span>
                  <span>·</span>
                  <span>{a.timeAgo}</span>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

// ==========================================
// 4. SOS, FAMILY & MALAYSIAN SUPPORT VIEW
// ==========================================
export function SosHomeView({ userData, onUpdateUserData, onBack }) {
  const contacts = userData.familyContacts || [];
  const [editingId, setEditingId] = useState(null);
  const [editPhone, setEditPhone] = useState('');

  const myHour = Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kuala_Lumpur', hour: '2-digit', hour12: false }).format(new Date())
  );
  const goodToCall = myHour >= 8 && myHour <= 22;
  const myTimeStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kuala_Lumpur',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date());

  const saveContact = (id) => {
    const cleanPhone = editPhone.trim();
    if (!cleanPhone) return;
    const wa = cleanPhone.replace(/[^0-9]/g, '');
    const updated = contacts.map((c) => (c.id === id ? { ...c, phone: cleanPhone, whatsapp: wa } : c));
    onUpdateUserData({ familyContacts: updated });
    setEditingId(null);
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
          <h1 className="font-display text-lg font-bold">SOS & Family Home</h1>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            One-tap family dial & UK/Malaysia emergencies
          </p>
        </div>
      </div>

      {/* Good Time to Call Home Banner */}
      <div className="mb-4 rounded-3xl p-4 text-white" style={{ background: 'var(--hero-gradient)' }}>
        <div className="flex items-center justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs text-amber-200">
              <Heart className="h-3.5 w-3.5" /> Malaysia Home Status
            </div>
            <div className="mt-1 font-display text-lg font-bold">
              {goodToCall ? 'Great time to call home!' : 'Late night in Malaysia'}
            </div>
            <div className="text-xs text-white/80">Current time in Malaysia: {myTimeStr}</div>
          </div>
          <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
            {goodToCall ? 'Awake' : 'Sleeping'}
          </span>
        </div>
      </div>

      {/* Family Quick Dial */}
      <h2 className="mb-2.5 font-display text-sm font-bold">Call or WhatsApp Family</h2>
      <div className="mb-5 space-y-2.5">
        {contacts.map((c) => (
          <div key={c.id} className="surface-card rounded-2xl p-3.5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-display text-sm font-bold">{c.label}</div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {c.phone}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={`tel:${c.phone}`}
                  className="tap-scale flex h-10 w-10 items-center justify-center rounded-xl text-white"
                  style={{ backgroundColor: 'var(--rose-primary)' }}
                  aria-label={`Call ${c.label}`}
                >
                  <Phone className="h-4 w-4" />
                </a>
                <a
                  href={`https://wa.me/${c.whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tap-scale flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white"
                  aria-label={`WhatsApp ${c.label}`}
                >
                  <MessageCircle className="h-4 w-4" />
                </a>
              </div>
            </div>

            {editingId === c.id ? (
              <div className="mt-2.5 flex items-center gap-2">
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  aria-label={`Edit ${c.label} phone number`}
                  placeholder="+6012..."
                  className="min-w-0 flex-1 rounded-xl border px-3 py-1.5 text-sm outline-none"
                  style={{ backgroundColor: 'var(--bg-soft)', borderColor: 'var(--border-subtle)', color: 'var(--text-main)' }}
                />
                <button
                  type="button"
                  onClick={() => saveContact(c.id)}
                  aria-label={`Save ${c.label} phone number`}
                  className="tap-scale shrink-0 rounded-xl px-3 py-2 text-xs font-bold text-white"
                  style={{ backgroundColor: 'var(--rose-primary)' }}
                >
                  <Check className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  aria-label="Cancel editing phone number"
                  className="tap-scale shrink-0 rounded-xl px-3 py-2 text-xs font-bold"
                  style={{ backgroundColor: 'var(--bg-soft)', color: 'var(--text-main)' }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setEditingId(c.id);
                  setEditPhone(c.phone);
                }}
                className="mt-2 text-[11px] font-semibold underline underline-offset-2"
                style={{ color: 'var(--rose-primary)' }}
              >
                Edit phone number
              </button>
            )}
          </div>
        ))}
      </div>

      {/* UK & Malaysia Emergency Contacts */}
      <h2 className="mb-2.5 font-display text-sm font-bold">UK, Campus & Consular Support</h2>
      <div className="space-y-2.5">
        {EMERGENCY_DIRECTORY.map((e) => (
          <div key={e.id} className="surface-card flex items-center justify-between rounded-2xl p-3.5 shadow-sm">
            <div className="min-w-0 flex-1 pr-3">
              <div className="flex items-center gap-1.5">
                {e.urgent && <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600" />}
                <span className="font-display text-sm font-bold">{e.name}</span>
              </div>
              <div className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                {e.desc}
              </div>
              <div className="mt-1 text-xs font-bold" style={{ color: 'var(--rose-primary)' }}>
                {e.display || e.number}
              </div>
            </div>
            <a
              href={`tel:${e.number}`}
              className={`tap-scale inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white ${
                e.urgent ? 'bg-rose-600' : ''
              }`}
              style={e.urgent ? undefined : { backgroundColor: 'var(--rose-primary)' }}
            >
              <Phone className="h-3.5 w-3.5" /> Call
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}

// ==========================================
// 5. FULL WEATHER COMPARISON VIEW (DUNDEE VS KL)
// ==========================================
export function WeatherView({ weather, onBack }) {
  const [city, setCity] = useState('dundee');
  const data = city === 'dundee' ? weather?.dundee : weather?.kl;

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
          <h1 className="font-display text-lg font-bold">Live Weather</h1>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Dundee windchill & daylight vs Kuala Lumpur
          </p>
        </div>
      </div>

      <div className="mb-4 flex gap-2">
        {[
          { id: 'dundee', label: `Dundee (${weather?.dundee?.temp ?? '--'}°C)` },
          { id: 'kl', label: `Kuala Lumpur (${weather?.kl?.temp ?? '--'}°C)` },
        ].map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCity(c.id)}
            className="tap-scale flex-1 rounded-full py-2.5 text-xs font-bold"
            style={{
              backgroundColor: city === c.id ? 'var(--rose-primary)' : 'var(--bg-card)',
              color: city === c.id ? '#fff' : 'var(--text-muted)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {c.label}
          </button>
        ))}
      </div>

      {data && (
        <>
          <div className="mb-4 rounded-3xl p-5 text-white shadow-sm" style={{ background: 'var(--hero-gradient)' }}>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-white/85">{data.name}</div>
                <div className="mt-1 font-display text-5xl font-extrabold">{data.temp}°C</div>
                <div className="mt-1 text-sm font-medium">
                  {data.condition} · Feels like {data.feelsLike}°C
                </div>
              </div>
              {data.icon === 'rain' ? (
                <CloudRain className="h-14 w-14 text-sky-200" />
              ) : (
                <Sun className="h-14 w-14 text-amber-200" />
              )}
            </div>

            <div className="mt-4 grid grid-cols-4 gap-2 rounded-2xl bg-white/15 p-3 text-center text-xs">
              <div>
                <Wind className="mx-auto mb-1 h-4 w-4 text-white/85" />
                <div className="font-bold">{data.windKmh} km/h</div>
                <div className="text-[10px] text-white/75">Wind</div>
              </div>
              <div>
                <Droplets className="mx-auto mb-1 h-4 w-4 text-white/85" />
                <div className="font-bold">{data.humidity}%</div>
                <div className="text-[10px] text-white/75">Humidity</div>
              </div>
              <div>
                <Sunrise className="mx-auto mb-1 h-4 w-4 text-amber-200" />
                <div className="font-bold">{data.sunrise}</div>
                <div className="text-[10px] text-white/75">Sunrise</div>
              </div>
              <div>
                <Sunset className="mx-auto mb-1 h-4 w-4 text-amber-200" />
                <div className="font-bold">{data.sunset}</div>
                <div className="text-[10px] text-white/75">Sunset</div>
              </div>
            </div>
          </div>

          {/* Hourly Forecast */}
          <div className="surface-card mb-4 rounded-3xl p-4 shadow-sm">
            <h2 className="mb-3 font-display text-sm font-bold">Next 12 Hours</h2>
            <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
              {(data.hourly || []).map((h, i) => (
                <div
                  key={i}
                  className="flex min-w-[64px] flex-col items-center rounded-2xl p-2.5 text-center"
                  style={{ backgroundColor: 'var(--bg-soft)' }}
                >
                  <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {h.time}
                  </span>
                  <span className="my-1 font-display text-base font-bold">{h.temp}°</span>
                  <span className="text-[10px] font-semibold text-sky-600">{h.rainChance}% 💧</span>
                </div>
              ))}
            </div>
          </div>

          {/* 5-Day Forecast */}
          <div className="surface-card rounded-3xl p-4 shadow-sm">
            <h2 className="mb-3 font-display text-sm font-bold">5-Day Outlook</h2>
            <div className="space-y-2.5">
              {(data.daily || []).map((d) => (
                <div
                  key={d.date}
                  className="flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm"
                  style={{ backgroundColor: 'var(--bg-soft)' }}
                >
                  <span className="w-12 font-display font-bold">{d.day}</span>
                  <span className="flex-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {d.label} · {d.rainChance}% rain
                  </span>
                  <span className="font-display font-bold">
                    {d.min}° / {d.max}°
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ==========================================
// 6. IPHONE INSTALL GUIDE MODAL
// ==========================================
export function InstallGuideModal({ open, onClose }) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Add Dundee Eryna to iPhone Home Screen"
    >
      <div
        className="surface-card w-full max-w-[400px] rounded-3xl p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src="/icon-180.png" alt="Dundee Eryna app icon" className="h-11 w-11 rounded-2xl shadow-sm" />
            <div>
              <h2 className="font-display text-base font-bold">Install on Alya’s iPhone</h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Works full-screen like a native iOS app
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install guide"
            className="tap-scale flex h-9 w-9 items-center justify-center rounded-full"
            style={{ backgroundColor: 'var(--bg-soft)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ol className="space-y-2.5 text-sm">
          <li className="flex items-start gap-3 rounded-2xl p-3" style={{ backgroundColor: 'var(--bg-soft)' }}>
            <span
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: 'var(--rose-primary)' }}
            >
              1
            </span>
            <span>
              Open this app’s link in <strong>Safari</strong> on iPhone (not inside the WhatsApp preview browser).
            </span>
          </li>
          <li className="flex items-start gap-3 rounded-2xl p-3" style={{ backgroundColor: 'var(--bg-soft)' }}>
            <span
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: 'var(--rose-primary)' }}
            >
              2
            </span>
            <span className="inline-flex flex-wrap items-center gap-1">
              Tap the <Share className="inline h-4 w-4" style={{ color: 'var(--rose-primary)' }} />{' '}
              <strong>Share</strong> icon at the bottom of Safari.
            </span>
          </li>
          <li className="flex items-start gap-3 rounded-2xl p-3" style={{ backgroundColor: 'var(--bg-soft)' }}>
            <span
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: 'var(--rose-primary)' }}
            >
              3
            </span>
            <span>
              Scroll down and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong> — the cute rose
              Dundee Eryna icon will appear on her iPhone!
            </span>
          </li>
        </ol>

        <div className="mt-3 flex items-center gap-2 rounded-2xl px-3 py-2 text-xs" style={{ color: 'var(--text-muted)' }}>
          <Smartphone className="h-4 w-4 shrink-0" style={{ color: 'var(--rose-primary)' }} />
          <span>Note: iPhones use Safari Web Apps (PWA) instead of Android .apk files.</span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="tap-scale mt-4 w-full rounded-2xl py-3 font-display text-sm font-bold text-white"
          style={{ backgroundColor: 'var(--rose-primary)' }}
        >
          Got It
        </button>
      </div>
    </div>
  );
}
