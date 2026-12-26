import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Bus,
  CandlestickChart,
  Cloud,
  CloudRain,
  CloudSun,
  HeartPulse,
  Home,
  LayoutGrid,
  Moon,
  Newspaper,
  RefreshCw,
  Shield,
  Smartphone,
  Snowflake,
  Stethoscope,
  Sun,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import Sparkline from './components/Sparkline';
import ForexView from './views/ForexView';
import MarketsView from './views/MarketsView';
import MedHubView from './views/MedHubView';
import PrayerHalalView from './views/PrayerHalalView';
import {
  BudgetView,
  InstallGuideModal,
  NewsView,
  SosHomeView,
  TransportView,
  WeatherView,
} from './views/MoreViews';

function WeatherMiniIcon({ icon }) {
  if (icon === 'rain' || icon === 'storm') return <CloudRain className="h-4 w-4 text-sky-200" />;
  if (icon === 'sun') return <Sun className="h-4 w-4 text-amber-200" />;
  if (icon === 'partly-cloudy') return <CloudSun className="h-4 w-4 text-amber-200" />;
  if (icon === 'snow') return <Snowflake className="h-4 w-4 text-sky-100" />;
  return <Cloud className="h-4 w-4 text-white/85" />;
}

function getCityTime(tz) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date());
}

const DEFAULT_USER_DATA = {
  profile: { name: 'Alya Eryna', subtitle: 'University of Dundee · Medicine', targetFxRate: 5.25 },
  osceExam: { title: 'Ninewells OSCE Assessment', date: '2027-02-18' },
  medTasks: [],
  budget: { monthlyLimitGbp: 650, expenses: [] },
  familyContacts: [],
};

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 10000) {
  const controller = new AbortController();
  const externalSignal = options.signal;
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
    if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);
  }
}

function getDundeeMinutes() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
  const hh = Number(parts.find((p) => p.type === 'hour')?.value || 12);
  const mm = Number(parts.find((p) => p.type === 'minute')?.value || 0);
  return hh * 60 + mm;
}

function parseHm(str, fallbackMin) {
  if (!str || !str.includes(':')) return fallbackMin;
  const [h, m] = str.split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : fallbackMin;
}

function isDundeeEvening(dundeeWeather) {
  const nowMin = getDundeeMinutes();
  const sunriseMin = parseHm(dundeeWeather?.sunrise, 7 * 60 + 30);
  const sunsetMin = parseHm(dundeeWeather?.sunset, 17 * 60 + 30);
  return nowMin < sunriseMin || nowMin >= sunsetMin;
}

export default function App() {
  const [screen, setScreen] = useState('home'); // home | markets | med | more | forex | prayer | bus | budget | news | sos | weather
  const [themeMode, setThemeMode] = useState(() => {
    try {
      const saved = window.localStorage.getItem('dundee_eryna_theme');
      if (saved === 'auto' || saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore storage errors
    }
    return 'auto';
  });
  const [installOpen, setInstallOpen] = useState(false);

  // Live Clocks & Updated Counter
  const [clocks, setClocks] = useState({
    uk: getCityTime('Europe/London'),
    my: getCityTime('Asia/Kuala_Lumpur'),
  });
  const [autoEvening, setAutoEvening] = useState(() => isDundeeEvening(null));
  const [lastUpdatedAt, setLastUpdatedAt] = useState(Date.now());
  const [lastUpdatedMin, setLastUpdatedMin] = useState(0);

  // Live API Data
  const [overview, setOverview] = useState(null);
  const [loadingOverview, setLoadingOverview] = useState(true);

  // Forex detail state
  const [forexData, setForexData] = useState(null);
  const [forexRange, setForexRange] = useState('30d');

  // Markets detail state
  const [selectedSymbol, setSelectedSymbol] = useState('XAU');
  const [marketRange, setMarketRange] = useState('1M');
  const [marketCurrency, setMarketCurrency] = useState('USD');
  const [assetDetail, setAssetDetail] = useState(null);
  const [loadingMarket, setLoadingMarket] = useState(false);

  // News state
  const [newsRegion, setNewsRegion] = useState('dundee');
  const [newsMap, setNewsMap] = useState({ dundee: [], uk: [], malaysia: [] });
  const [loadingNews, setLoadingNews] = useState(false);

  // Persistent Student Data
  const [userData, setUserData] = useState(DEFAULT_USER_DATA);

  // Abort refs to prevent race conditions or page hanging during rapid taps
  const marketAbortRef = React.useRef(null);
  const forexAbortRef = React.useRef(null);
  const newsAbortRef = React.useRef(null);

  const darkMode = themeMode === 'dark' || (themeMode === 'auto' && autoEvening);

  const updateThemeMode = (nextMode) => {
    setThemeMode(nextMode);
    try {
      window.localStorage.setItem('dundee_eryna_theme', nextMode);
    } catch {
      // ignore storage errors
    }
  };

  const cycleThemeMode = () => {
    const order = ['auto', 'light', 'dark'];
    const next = order[(order.indexOf(themeMode) + 1) % order.length];
    updateThemeMode(next);
  };

  // Theme sync + meta theme-color for iOS Safari status bar
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', darkMode ? '#68213D' : '#B4466C');
  }, [darkMode]);

  // Recompute Dundee daytime/evening mood whenever weather loads or clock ticks
  useEffect(() => {
    setAutoEvening(isDundeeEvening(overview?.weather?.dundee));
  }, [overview?.weather?.dundee]);

  // Live ticking UK & Malaysia clock + accurate elapsed-minutes counter + Dundee auto-mood tick
  useEffect(() => {
    const id = setInterval(() => {
      setClocks({ uk: getCityTime('Europe/London'), my: getCityTime('Asia/Kuala_Lumpur') });
      setLastUpdatedMin(Math.max(0, Math.floor((Date.now() - lastUpdatedAt) / 60_000)));
      setAutoEvening(isDundeeEvening(overview?.weather?.dundee));
    }, 15_000);
    return () => clearInterval(id);
  }, [lastUpdatedAt, overview?.weather?.dundee]);

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const [data, ud] = await Promise.all([
        fetchJsonWithTimeout('/api/overview', {}, 12000),
        fetchJsonWithTimeout('/api/user-data', {}, 8000).catch(() => null),
      ]);
      if (data) {
        setOverview(data);
        setForexData(data.forex);
        setNewsMap((prev) => ({ ...prev, dundee: data.dundeeNews?.articles || prev.dundee }));
        setLastUpdatedAt(Date.now());
        setLastUpdatedMin(0);
      }
      if (ud) setUserData(ud);
    } catch {
      // graceful offline / timeout fallback without hanging UI
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  // Fetch forex history when range changes (aborting any previous in-flight request)
  const handleSelectForexRange = async (range) => {
    setForexRange(range);
    forexAbortRef.current?.abort();
    const ctrl = new AbortController();
    forexAbortRef.current = ctrl;
    try {
      const data = await fetchJsonWithTimeout(`/api/forex?range=${range}`, { signal: ctrl.signal }, 10000);
      if (!ctrl.signal.aborted) setForexData(data);
    } catch {
      // ignore aborted or failed fetch
    }
  };

  // Fetch specific asset detail for Markets screen (aborting stale requests on rapid tap)
  const loadAssetDetail = useCallback(async (symbol, range) => {
    marketAbortRef.current?.abort();
    const ctrl = new AbortController();
    marketAbortRef.current = ctrl;
    setLoadingMarket(true);
    try {
      const json = await fetchJsonWithTimeout(
        `/api/markets?symbol=${symbol}&range=${range}`,
        { signal: ctrl.signal },
        10000
      );
      if (!ctrl.signal.aborted) {
        setAssetDetail(json.asset);
        if (json.watchlist) {
          setOverview((prev) => (prev ? { ...prev, watchlist: json.watchlist } : prev));
        }
      }
    } catch {
      // ignore aborted or transient error
    } finally {
      if (!ctrl.signal.aborted) setLoadingMarket(false);
    }
  }, []);

  useEffect(() => {
    if (screen === 'markets') {
      loadAssetDetail(selectedSymbol, marketRange);
    }
  }, [screen, selectedSymbol, marketRange, loadAssetDetail]);

  // Fetch news region on demand with abort safety
  const loadNewsRegion = useCallback(async (region, force = false) => {
    setNewsRegion(region);
    if (!force && newsMap[region]?.length > 0) return;
    newsAbortRef.current?.abort();
    const ctrl = new AbortController();
    newsAbortRef.current = ctrl;
    setLoadingNews(true);
    try {
      const data = await fetchJsonWithTimeout(`/api/news?region=${region}`, { signal: ctrl.signal }, 10000);
      if (!ctrl.signal.aborted) {
        setNewsMap((prev) => ({ ...prev, [region]: data.articles || [] }));
      }
    } catch {
      // ignore aborted/failed fetch
    } finally {
      if (!ctrl.signal.aborted) setLoadingNews(false);
    }
  }, [newsMap]);

  useEffect(() => {
    if (screen === 'news' && (!newsMap[newsRegion] || newsMap[newsRegion].length === 0)) {
      loadNewsRegion(newsRegion, true);
    }
  }, [screen, newsRegion, newsMap, loadNewsRegion]);

  // Persist user data updates
  const handleUpdateUserData = async (patch) => {
    const next = { ...userData, ...patch };
    setUserData(next);
    try {
      const saved = await fetchJsonWithTimeout(
        '/api/user-data',
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        },
        8000
      );
      setUserData(saved);
    } catch {
      // keep optimistic state
    }
  };

  const openAssetChart = (symbol) => {
    setSelectedSymbol(symbol);
    setScreen('markets');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigate = (nextScreen) => {
    setScreen(nextScreen);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const fxRate = forexData?.rate || overview?.forex?.rate || 5.31;
  const watchlist = overview?.watchlist || [];
  const nextPrayer = overview?.prayer?.nextPrayer;
  const dundeeWeather = overview?.weather?.dundee;
  const klWeather = overview?.weather?.kl;
  const activeNews = newsMap[newsRegion] || [];

  const quickActions = [
    { id: 'forex', label: 'GBP:MYR', icon: ArrowLeftRight, bg: '#E6F4EC', fg: '#2C7A5B' },
    { id: 'markets', label: 'Spot Charts', icon: CandlestickChart, bg: '#FCEEE4', fg: '#D47B42' },
    { id: 'med', label: 'Med Hub', icon: Stethoscope, bg: '#EAEFFF', fg: '#546EBD' },
    { id: 'prayer', label: 'Prayer & Halal', icon: Moon, bg: '#FCF5DF', fg: '#B88928' },
    { id: 'bus', label: 'Bus & Rail', icon: Bus, bg: '#E5F2FA', fg: '#397B9C' },
    { id: 'budget', label: 'Budget £/RM', icon: Wallet, bg: '#FCE8EE', fg: '#B84A6E' },
    { id: 'news', label: 'News', icon: Newspaper, bg: '#EAF3EB', fg: '#4F7A5B' },
    { id: 'sos', label: 'SOS & Home', icon: Shield, bg: '#FDE9E6', fg: '#CC5B4E' },
  ];

  const activeBottomTab =
    screen === 'home'
      ? 'home'
      : screen === 'markets'
      ? 'markets'
      : screen === 'med'
      ? 'med'
      : 'more';

  return (
    <div className="app-shell">
      {/* ================= HOME SCREEN (Approved Rose-Pink Option 3) ================= */}
      {screen === 'home' && (
        <div className="pb-28">
          {/* Rose-Pink Hero Card */}
          <header className="hero-card rounded-b-[30px] px-5 pb-5 text-white shadow-md">
            {/* Top App Brand Row */}
            <div className="mb-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <img
                  src="/icon-180.png"
                  alt="Dundee Eryna Icon"
                  className="h-7 w-7 rounded-lg border border-white/25 shadow-sm"
                />
                <span className="font-display text-base font-bold tracking-tight">Dundee Eryna</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={cycleThemeMode}
                  aria-label="Toggle dark mode"
                  title={`Theme: ${themeMode === 'auto' ? 'Auto (Dundee Sun)' : themeMode === 'dark' ? 'Evening Rose' : 'Daytime Rose'}`}
                  className="tap-scale flex h-9 items-center gap-1 rounded-full bg-white/15 px-2.5 text-[11px] font-bold"
                >
                  {darkMode ? <Moon className="h-3.5 w-3.5 text-amber-200" /> : <Sun className="h-3.5 w-3.5 text-amber-200" />}
                  <span>{themeMode === 'auto' ? 'Auto' : themeMode === 'dark' ? 'Eve' : 'Day'}</span>
                </button>
                <button
                  type="button"
                  onClick={loadOverview}
                  aria-label="Refresh live data"
                  className="tap-scale flex h-9 w-9 items-center justify-center rounded-full bg-white/15"
                >
                  <RefreshCw className={`h-4 w-4 ${loadingOverview ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => setInstallOpen(true)}
                  aria-label="Install on iPhone"
                  className="tap-scale flex h-9 w-9 items-center justify-center rounded-full bg-white/15"
                >
                  <Smartphone className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Greeting Row */}
            <div className="flex items-center gap-3.5 border-b border-white/15 pb-3.5">
              <div className="relative shrink-0">
                <img
                  src="/icon-180.png"
                  alt="Alya Eryna"
                  className="h-12 w-12 rounded-full border-2 border-white/40 object-cover shadow"
                />
                <span
                  className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-white text-[9px] font-extrabold text-white"
                  style={{ backgroundColor: '#B4466C' }}
                >
                  AE
                </span>
              </div>
              <div>
                <h1 className="font-display text-xl font-extrabold leading-tight">
                  Hi {userData.profile?.name || 'Alya Eryna'}
                </h1>
                <p className="text-xs text-white/80">
                  {userData.profile?.subtitle || 'University of Dundee · Medicine'}
                </p>
              </div>
            </div>

            {/* Dual Weather & Time Strip (Tappable -> Full Weather View) */}
            <button
              type="button"
              onClick={() => navigate('weather')}
              className="tap-scale mt-3 grid w-full grid-cols-2 gap-3 text-left"
            >
              <div className="border-r border-white/15 pr-2">
                <div className="text-[11px] font-medium text-white/75">Dundee</div>
                <div className="mt-0.5 flex items-center gap-1.5 text-sm font-bold">
                  <span>{dundeeWeather ? `${dundeeWeather.temp}°C` : '--°C'}</span>
                  <WeatherMiniIcon icon={dundeeWeather?.icon} />
                  <span className="font-normal text-white/85">· {clocks.uk}</span>
                </div>
              </div>
              <div className="pl-1">
                <div className="text-[11px] font-medium text-white/75">Kuala Lumpur</div>
                <div className="mt-0.5 flex items-center gap-1.5 text-sm font-bold">
                  <span>{klWeather ? `${klWeather.temp}°C` : '--°C'}</span>
                  <WeatherMiniIcon icon={klWeather?.icon} />
                  <span className="font-normal text-white/85">· {clocks.my}</span>
                </div>
              </div>
            </button>

            {/* Live Forex Pill Row */}
            <button
              type="button"
              onClick={() => navigate('forex')}
              className="tap-scale mt-3.5 flex w-full items-center gap-2.5 text-left"
            >
              <span className="rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 font-display text-sm font-extrabold tracking-tight">
                £1 = RM {fxRate.toFixed(2)}
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-white/85">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-300" />
                Live Rate · {lastUpdatedMin === 0 ? 'Updated just now' : `Updated ${lastUpdatedMin}m ago`}
              </span>
            </button>

            {/* Requested Addition: Next Prayer Line right below Forex rate */}
            <button
              type="button"
              onClick={() => navigate('prayer')}
              className="tap-scale mt-2.5 flex w-full items-center justify-between border-t border-white/12 pt-2.5 text-xs"
            >
              <span className="inline-flex items-center gap-1.5 font-medium text-white/95">
                <Moon className="h-3.5 w-3.5 fill-amber-200 text-amber-200" />
                <span>
                  Next Prayer: <strong>{nextPrayer?.name || 'Isya'}</strong> · {nextPrayer?.time12 || '--:--'}
                </span>
              </span>
              <span className="text-[11px] font-medium text-white/80">
                Dundee · {nextPrayer?.countdown || 'Live'}
              </span>
            </button>
          </header>

          {/* 4x2 Super-App Quick-Action Grid */}
          <section className="px-4 pt-4" aria-label="Quick Actions">
            <div className="grid grid-cols-4 gap-2.5">
              {quickActions.map((tile) => {
                const Icon = tile.icon;
                return (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => navigate(tile.id)}
                    className="tap-scale flex flex-col items-center justify-center rounded-2xl border px-1.5 py-3 shadow-xs"
                    style={{
                      backgroundColor: darkMode ? 'var(--bg-card)' : tile.bg,
                      borderColor: darkMode ? 'var(--border-subtle)' : 'rgba(180,70,108,0.10)',
                    }}
                  >
                    <Icon className="mb-1.5 h-6 w-6" style={{ color: tile.fg }} strokeWidth={2.1} />
                    <span className="text-center text-[11px] font-semibold leading-tight" style={{ color: 'var(--text-main)' }}>
                      {tile.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Live Spot Watchlist Carousel */}
          <section className="mt-5 px-4" aria-label="Live Spot Watchlist">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="font-display text-base font-bold">Live Spot Watchlist</h2>
              <button
                type="button"
                onClick={() => navigate('markets')}
                className="text-xs font-bold"
                style={{ color: 'var(--rose-primary)' }}
              >
                See All
              </button>
            </div>

            <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
              {(watchlist.length > 0 ? watchlist.slice(0, 4) : [{ id: 'XAU' }, { id: 'XAG' }, { id: 'XRP' }, { id: 'XLM' }]).map(
                (item) => {
                  const up = (item.changePct || 0) >= 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openAssetChart(item.id)}
                      className="tap-scale surface-card flex w-[132px] shrink-0 flex-col justify-between rounded-2xl p-3 text-left shadow-xs"
                    >
                      <div className="flex items-baseline gap-1">
                        <span className="font-display text-sm font-bold">{item.name || item.id}</span>
                        <span className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                          {item.symbol || item.id}
                        </span>
                      </div>
                      <div className="mt-1 font-display text-base font-extrabold">
                        {item.priceUsd !== undefined
                          ? `$${Number(item.priceUsd).toLocaleString('en-US', {
                              minimumFractionDigits: item.decimals ?? 2,
                              maximumFractionDigits: item.decimals ?? 2,
                            })}`
                          : '...'}
                      </div>
                      <div className="my-1.5">
                        <Sparkline data={item.spark || []} color={item.accent || '#B4466C'} height={30} width={104} />
                      </div>
                      <span
                        className={`inline-block w-fit rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                          up ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {up ? '+' : ''}
                        {item.changePct ?? 0}%
                      </span>
                    </button>
                  );
                }
              )}
            </div>
          </section>

          {/* Latest Headlines Section */}
          <section className="mt-5 px-4" aria-label="Latest Headlines">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="font-display text-base font-bold">Latest Headlines</h2>
              <button
                type="button"
                onClick={() => {
                  loadNewsRegion(newsRegion);
                  navigate('news');
                }}
                className="text-xs font-bold"
                style={{ color: 'var(--rose-primary)' }}
              >
                All News
              </button>
            </div>

            <div className="mb-3 flex gap-2">
              {[
                { id: 'dundee', label: 'Dundee' },
                { id: 'uk', label: 'UK' },
                { id: 'malaysia', label: 'Malaysia' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => loadNewsRegion(tab.id)}
                  className="tap-scale rounded-full px-4 py-1.5 text-xs font-bold"
                  style={{
                    backgroundColor: newsRegion === tab.id ? 'var(--rose-primary)' : 'var(--bg-soft)',
                    color: newsRegion === tab.id ? '#fff' : 'var(--text-muted)',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              {loadingNews && activeNews.length === 0 ? (
                <div className="surface-card rounded-2xl p-4 text-center text-xs opacity-60">Loading {newsRegion} headlines...</div>
              ) : (
                activeNews.slice(0, 4).map((article) => (
                  <a
                    key={article.id}
                    href={article.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tap-scale surface-card flex items-center gap-3 rounded-2xl p-3 shadow-xs"
                  >
                    {article.image ? (
                      <img
                        src={article.image}
                        alt=""
                        loading="lazy"
                        className="h-12 w-12 shrink-0 rounded-xl object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
                        style={{ backgroundColor: 'var(--bg-soft)', color: 'var(--rose-primary)' }}
                      >
                        <Newspaper className="h-5 w-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="line-clamp-2 text-[13px] font-bold leading-snug">{article.title}</div>
                      <div className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {article.timeAgo} · {article.source}
                      </div>
                    </div>
                  </a>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {/* ================= SECONDARY SCREENS ================= */}
      {screen === 'forex' && (
        <ForexView
          forex={forexData || overview?.forex}
          range={forexRange}
          onSelectRange={handleSelectForexRange}
          targetRate={userData.profile?.targetFxRate}
          onSaveTargetRate={(val) =>
            handleUpdateUserData({ profile: { ...userData.profile, targetFxRate: val } })
          }
          onBack={() => navigate('home')}
        />
      )}

      {screen === 'markets' && (
        <MarketsView
          selectedSymbol={selectedSymbol}
          onSelectSymbol={setSelectedSymbol}
          assetDetail={assetDetail}
          watchlist={watchlist}
          range={marketRange}
          onSelectRange={setMarketRange}
          currency={marketCurrency}
          onSelectCurrency={setMarketCurrency}
          loading={loadingMarket}
          onBack={() => navigate('home')}
        />
      )}

      {screen === 'med' && (
        <MedHubView userData={userData} onUpdateUserData={handleUpdateUserData} onBack={() => navigate('home')} />
      )}

      {screen === 'prayer' && <PrayerHalalView prayer={overview?.prayer} onBack={() => navigate('home')} />}

      {screen === 'bus' && <TransportView onBack={() => navigate('home')} />}

      {screen === 'budget' && (
        <BudgetView
          userData={userData}
          fxRate={fxRate}
          onUpdateUserData={handleUpdateUserData}
          onBack={() => navigate('home')}
        />
      )}

      {screen === 'news' && (
        <NewsView
          region={newsRegion}
          onSelectRegion={(r) => loadNewsRegion(r)}
          articles={activeNews}
          loading={loadingNews}
          onRefresh={() => loadNewsRegion(newsRegion, true)}
          onBack={() => navigate('home')}
        />
      )}

      {screen === 'sos' && (
        <SosHomeView userData={userData} onUpdateUserData={handleUpdateUserData} onBack={() => navigate('home')} />
      )}

      {screen === 'weather' && <WeatherView weather={overview?.weather} onBack={() => navigate('home')} />}

      {/* ================= MORE HUB SCREEN ================= */}
      {screen === 'more' && (
        <div className="px-4 pb-28 pt-4">
          <div className="mb-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('home')}
              aria-label="Back to Home"
              className="tap-scale flex h-11 w-11 items-center justify-center rounded-2xl surface-card"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <img src="/icon-180.png" alt="Dundee Eryna" className="h-11 w-11 rounded-2xl shadow-sm" />
            <div>
              <h1 className="font-display text-lg font-bold">Dundee Eryna Toolkit</h1>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                All student tools, weather & iPhone setup
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {[
              { id: 'forex', title: 'GBP ↔ MYR Forex', desc: 'Converter & rate chart', icon: ArrowLeftRight },
              { id: 'prayer', title: 'Prayer & Halal', desc: 'Dundee times & food', icon: Moon },
              { id: 'weather', title: 'Live Weather', desc: 'Dundee vs KL forecast', icon: CloudRain },
              { id: 'bus', title: 'Bus & Rail', desc: 'Ninewells & Ember', icon: Bus },
              { id: 'budget', title: 'Student Budget', desc: 'Track £ & RM spending', icon: Wallet },
              { id: 'news', title: 'News Hub', desc: 'Dundee, UK & Malaysia', icon: Newspaper },
              { id: 'sos', title: 'SOS & Family', desc: 'Ayah, Ibu & 999/111', icon: Shield },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => navigate(card.id)}
                  className="tap-scale surface-card flex flex-col items-start rounded-2xl p-4 text-left shadow-xs"
                >
                  <div
                    className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl"
                    style={{ backgroundColor: 'var(--bg-soft)', color: 'var(--rose-primary)' }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="font-display text-sm font-bold">{card.title}</div>
                  <div className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {card.desc}
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setInstallOpen(true)}
              className="tap-scale surface-card flex flex-col items-start rounded-2xl p-4 text-left shadow-xs"
            >
              <div
                className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl text-white"
                style={{ backgroundColor: 'var(--rose-primary)' }}
              >
                <Smartphone className="h-5 w-5" />
              </div>
              <div className="font-display text-sm font-bold">Add to iPhone</div>
              <div className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                Home Screen icon guide
              </div>
            </button>
          </div>

          {/* Daytime / Evening Mood Auto-Switch Card */}
          <div className="surface-card mt-4 rounded-2xl p-4 shadow-xs">
            <div className="mb-3">
              <div className="font-display text-sm font-bold">Daytime / Evening Mood</div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {themeMode === 'auto'
                  ? `Auto-follows Dundee sun (${dundeeWeather?.sunrise || '07:30'}–${dundeeWeather?.sunset || '17:30'}) · Currently ${darkMode ? 'Evening Rose' : 'Daytime Blush'}`
                  : darkMode
                  ? 'Evening Rose Midnight (Dark)'
                  : 'Daytime Rose Blush (Light)'}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'auto', label: 'Auto (Sun)' },
                { id: 'light', label: 'Daytime' },
                { id: 'dark', label: 'Evening' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateThemeMode(opt.id)}
                  className="tap-scale rounded-xl py-2 text-xs font-bold"
                  style={{
                    backgroundColor: themeMode === opt.id ? 'var(--rose-primary)' : 'var(--bg-soft)',
                    color: themeMode === opt.id ? '#fff' : 'var(--text-muted)',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= FIXED IOS BOTTOM TAB BAR ================= */}
      <nav
        className="bottom-nav fixed bottom-0 left-1/2 z-40 flex w-full max-w-[440px] -translate-x-1/2 items-center justify-around px-2 pt-2.5"
        aria-label="Primary Navigation"
      >
        {[
          { id: 'home', label: 'Home', icon: Home },
          { id: 'markets', label: 'Markets', icon: CandlestickChart },
          { id: 'med', label: 'Med', icon: HeartPulse },
          { id: 'more', label: 'More', icon: LayoutGrid },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeBottomTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigate(tab.id)}
              className="tap-scale flex min-h-[44px] min-w-[64px] flex-col items-center justify-center gap-0.5 rounded-xl px-2"
              style={{ color: active ? 'var(--rose-primary)' : 'var(--text-muted)' }}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.9} />
              <span className={`text-[11px] ${active ? 'font-bold' : 'font-medium'}`}>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <InstallGuideModal open={installOpen} onClose={() => setInstallOpen(false)} />
    </div>
  );
}
