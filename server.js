import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '256kb' }));

// Simple TTL in-memory cache to keep iPhone responses fast and resilient
const cache = new Map();
async function getCached(key, ttlMs, fetcher, fallback = null) {
  const hit = cache.get(key);
  const now = Date.now();
  if (hit && now - hit.ts < ttlMs) {
    return hit.value;
  }
  try {
    const value = await fetcher();
    cache.set(key, { value, ts: now });
    return value;
  } catch (err) {
    if (hit) return hit.value;
    if (fallback !== null) return fallback;
    throw err;
  }
}

const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 DundeeEryna/1.0';

async function fetchJson(url, timeoutMs = 8000) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function fetchText(url, timeoutMs = 8000) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'application/xml, text/xml, */*' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

// ==========================================
// 1. FOREX (GBP <-> MYR, USD, EUR)
// ==========================================
async function fetchForex(range = '30d') {
  const daysMap = { '7d': 10, '30d': 35, '90d': 95 };
  const days = daysMap[range] || 35;

  const [latest, hist] = await Promise.all([
    fetchJson('https://api.frankfurter.app/latest?from=GBP&to=MYR,USD,EUR'),
    (async () => {
      const start = new Date(Date.now() - days * 86400_000).toISOString().slice(0, 10);
      return fetchJson(`https://api.frankfurter.app/${start}..?from=GBP&to=MYR`);
    })(),
  ]);

  const gbpToMyr = Number(latest?.rates?.MYR || 5.31);
  const gbpToUsd = Number(latest?.rates?.USD || 1.26);
  const gbpToEur = Number(latest?.rates?.EUR || 1.19);
  const usdToMyr = Number((gbpToMyr / gbpToUsd).toFixed(4));
  const usdToGbp = Number((1 / gbpToUsd).toFixed(4));

  const series = Object.entries(hist?.rates || {})
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, obj]) => ({
      t: new Date(date + 'T12:00:00Z').getTime(),
      label: date.slice(5),
      price: Number(obj.MYR),
    }))
    .filter((p) => Number.isFinite(p.price));

  let changePct = 0;
  if (series.length >= 2) {
    const prev = series[series.length - 2].price;
    const curr = series[series.length - 1].price;
    changePct = Number((((curr - prev) / prev) * 100).toFixed(2));
  }

  return {
    base: 'GBP',
    quote: 'MYR',
    rate: Number(gbpToMyr.toFixed(4)),
    usdToMyr,
    usdToGbp,
    gbpToUsd: Number(gbpToUsd.toFixed(4)),
    gbpToEur: Number(gbpToEur.toFixed(4)),
    changePct,
    date: latest?.date || new Date().toISOString().slice(0, 10),
    updatedAt: new Date().toISOString(),
    range,
    series,
  };
}

// ==========================================
// 2. WEATHER (Dundee, UK & Kuala Lumpur, MY)
// ==========================================
function describeWmo(code) {
  if (code === 0) return { label: 'Clear Sky', icon: 'sun' };
  if ([1, 2].includes(code)) return { label: 'Partly Cloudy', icon: 'partly-cloudy' };
  if (code === 3) return { label: 'Overcast', icon: 'cloud' };
  if ([45, 48].includes(code)) return { label: 'Foggy', icon: 'fog' };
  if ([51, 53, 55, 56, 57].includes(code)) return { label: 'Light Drizzle', icon: 'rain' };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { label: 'Light Rain', icon: 'rain' };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: 'Snow', icon: 'snow' };
  if ([95, 96, 99].includes(code)) return { label: 'Thunderstorm', icon: 'storm' };
  return { label: 'Cloudy', icon: 'cloud' };
}

async function fetchCityWeather(name, lat, lon, tz) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m` +
    `&hourly=temperature_2m,precipitation_probability,weather_code` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max` +
    `&timezone=${encodeURIComponent(tz)}&forecast_days=5`;

  const data = await fetchJson(url);
  const cur = data.current || {};
  const wmo = describeWmo(cur.weather_code);

  const nowLocalHour = new Date().toLocaleString('sv-SE', { timeZone: tz }).slice(0, 13).replace(' ', 'T') + ':00';
  const times = data.hourly?.time || [];
  let startIdx = times.findIndex((t) => t >= nowLocalHour);
  if (startIdx < 0) startIdx = 0;

  const hourly = times.slice(startIdx, startIdx + 12).map((t, i) => {
    const idx = startIdx + i;
    return {
      time: t.slice(11, 16),
      temp: Math.round(data.hourly.temperature_2m[idx]),
      rainChance: data.hourly.precipitation_probability?.[idx] ?? 0,
      ...describeWmo(data.hourly.weather_code[idx]),
    };
  });

  const daily = (data.daily?.time || []).map((d, idx) => ({
    date: d,
    day: new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short' }),
    max: Math.round(data.daily.temperature_2m_max[idx]),
    min: Math.round(data.daily.temperature_2m_min[idx]),
    rainChance: data.daily.precipitation_probability_max?.[idx] ?? 0,
    sunrise: (data.daily.sunrise?.[idx] || '').slice(11, 16),
    sunset: (data.daily.sunset?.[idx] || '').slice(11, 16),
    ...describeWmo(data.daily.weather_code[idx]),
  }));

  return {
    name,
    timezone: tz,
    temp: Math.round(cur.temperature_2m ?? 0),
    feelsLike: Math.round(cur.apparent_temperature ?? cur.temperature_2m ?? 0),
    humidity: Math.round(cur.relative_humidity_2m ?? 0),
    windKmh: Math.round(cur.wind_speed_10m ?? 0),
    condition: wmo.label,
    icon: wmo.icon,
    sunrise: daily[0]?.sunrise || '08:30',
    sunset: daily[0]?.sunset || '15:45',
    hourly,
    daily,
  };
}

async function fetchWeather() {
  const [dundee, kl] = await Promise.all([
    fetchCityWeather('Dundee', 56.462, -2.9707, 'Europe/London'),
    fetchCityWeather('Kuala Lumpur', 3.139, 101.6869, 'Asia/Kuala_Lumpur'),
  ]);
  return { dundee, kl, updatedAt: new Date().toISOString() };
}

// ==========================================
// 3. DUNDEE PRAYER TIMES & QIBLA
// ==========================================
function formatTo12h(hhmm) {
  const [hStr, mStr] = (hhmm || '00:00').split(':');
  const h = Number(hStr);
  const suffix = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${suffix}`;
}

function getDundeeNowMinutes() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
  const hh = Number(parts.find((p) => p.type === 'hour')?.value || 0);
  const mm = Number(parts.find((p) => p.type === 'minute')?.value || 0);
  return hh * 60 + mm;
}

function parseMinutes(hhmm) {
  const clean = String(hhmm || '00:00').split(' ')[0];
  const [h, m] = clean.split(':').map(Number);
  return h * 60 + m;
}

function computeNextPrayer(timings) {
  const order = [
    { key: 'Fajr', malay: 'Subuh', english: 'Fajr' },
    { key: 'Dhuhr', malay: 'Zohor', english: 'Dhuhr' },
    { key: 'Asr', malay: 'Asar', english: 'Asr' },
    { key: 'Maghrib', malay: 'Maghrib', english: 'Maghrib' },
    { key: 'Isha', malay: 'Isya', english: 'Isha' },
  ];
  const nowMin = getDundeeNowMinutes();
  for (const p of order) {
    const t24 = String(timings[p.key] || '00:00').split(' ')[0];
    const pMin = parseMinutes(t24);
    if (pMin > nowMin) {
      const diff = pMin - nowMin;
      const hrs = Math.floor(diff / 60);
      const mins = diff % 60;
      const countdown = hrs > 0 ? `in ${hrs}h ${mins}m` : `in ${mins}m`;
      return {
        key: p.key,
        name: p.malay,
        english: p.english,
        time24: t24,
        time12: formatTo12h(t24),
        minutesUntil: diff,
        countdown,
        tomorrow: false,
      };
    }
  }
  // Wrap to tomorrow's Subuh
  const fajr24 = String(timings.Fajr || '06:20').split(' ')[0];
  const diff = 24 * 60 - nowMin + parseMinutes(fajr24);
  const hrs = Math.floor(diff / 60);
  const mins = diff % 60;
  return {
    key: 'Fajr',
    name: 'Subuh',
    english: 'Fajr',
    time24: fajr24,
    time12: formatTo12h(fajr24),
    minutesUntil: diff,
    countdown: `in ${hrs}h ${mins}m`,
    tomorrow: true,
  };
}

async function fetchPrayerTimes() {
  // Method 3 = Muslim World League, school=0 = Shafi'i (standard in Malaysia), latitudeAdjustmentMethod=3 = Angle-Based (important for Scotland!)
  const url =
    'https://api.aladhan.com/v1/timingsByCity?city=Dundee&country=United%20Kingdom&method=3&school=0&latitudeAdjustmentMethod=3';
  const json = await fetchJson(url);
  const t = json?.data?.timings || {};
  const hijri = json?.data?.date?.hijri;
  const gregorian = json?.data?.date?.readable || '';

  const schedule = [
    { key: 'Fajr', name: 'Subuh', english: 'Fajr', time24: String(t.Fajr || '06:22').split(' ')[0] },
    { key: 'Sunrise', name: 'Syuruk', english: 'Sunrise', time24: String(t.Sunrise || '08:46').split(' ')[0] },
    { key: 'Dhuhr', name: 'Zohor', english: 'Dhuhr', time24: String(t.Dhuhr || '12:12').split(' ')[0] },
    { key: 'Asr', name: 'Asar', english: 'Asr', time24: String(t.Asr || '13:25').split(' ')[0] },
    { key: 'Maghrib', name: 'Maghrib', english: 'Maghrib', time24: String(t.Maghrib || '15:39').split(' ')[0] },
    { key: 'Isha', name: 'Isya', english: 'Isha', time24: String(t.Isha || '17:58').split(' ')[0] },
  ].map((row) => ({ ...row, time12: formatTo12h(row.time24) }));

  return {
    city: 'Dundee, Scotland',
    method: 'MWL · Shafi’i · Scotland High-Lat',
    qiblaDegrees: 121,
    qiblaCardinal: 'ESE (121°)',
    gregorianDate: gregorian,
    hijriDate: hijri ? `${hijri.day} ${hijri.month?.en || ''} ${hijri.year} AH` : '',
    schedule,
    nextPrayer: computeNextPrayer(t),
    updatedAt: new Date().toISOString(),
  };
}

// ==========================================
// 4. LIVE MARKETS & SPOT CHARTS (Gold, Silver, XRP, XLM, BTC, ETH)
// ==========================================
const ASSETS = {
  XAU: { id: 'XAU', name: 'Gold', symbol: 'XAU', unit: 'oz', yahoo: 'GC=F', category: 'metal', accent: '#D99B26', decimals: 2 },
  XAG: { id: 'XAG', name: 'Silver', symbol: 'XAG', unit: 'oz', yahoo: 'SI=F', category: 'metal', accent: '#7B8794', decimals: 2 },
  XRP: { id: 'XRP', name: 'XRP', symbol: 'XRP', unit: 'coin', yahoo: 'XRP-USD', cgId: 'ripple', category: 'crypto', accent: '#1F9D68', decimals: 4 },
  XLM: { id: 'XLM', name: 'Stellar', symbol: 'XLM', unit: 'coin', yahoo: 'XLM-USD', cgId: 'stellar', category: 'crypto', accent: '#B84A6E', decimals: 4 },
  BTC: { id: 'BTC', name: 'Bitcoin', symbol: 'BTC', unit: 'coin', yahoo: 'BTC-USD', cgId: 'bitcoin', category: 'crypto', accent: '#E07A2F', decimals: 0 },
  ETH: { id: 'ETH', name: 'Ethereum', symbol: 'ETH', unit: 'coin', yahoo: 'ETH-USD', cgId: 'ethereum', category: 'crypto', accent: '#6366F1', decimals: 2 },
};

const RANGE_CFG = {
  '1D': { range: '1d', interval: '15m', fallbackRange: '5d', fallbackInterval: '1h' },
  '1W': { range: '5d', interval: '1h', fallbackRange: '1mo', fallbackInterval: '1d' },
  '1M': { range: '1mo', interval: '1d', fallbackRange: '3mo', fallbackInterval: '1d' },
  '1Y': { range: '1y', interval: '1wk', fallbackRange: '1y', fallbackInterval: '1wk' },
};

async function fetchYahooSeries(yahooSymbol, rangeKey = '1M') {
  const cfg = RANGE_CFG[rangeKey] || RANGE_CFG['1M'];
  const parseResult = (data) => {
    const res = data?.chart?.result?.[0];
    if (!res) return null;
    const meta = res.meta || {};
    const timestamps = res.timestamp || [];
    const closes = res.indicators?.quote?.[0]?.close || [];
    const points = [];
    for (let i = 0; i < timestamps.length; i++) {
      const c = closes[i];
      if (typeof c === 'number' && Number.isFinite(c)) {
        const dt = new Date(timestamps[i] * 1000);
        const label =
          rangeKey === '1D'
            ? dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' })
            : dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
        points.push({ t: timestamps[i] * 1000, label, price: Number(c.toFixed(4)) });
      }
    }
    const price = Number(meta.regularMarketPrice ?? points[points.length - 1]?.price ?? 0);
    const prevClose = Number(meta.chartPreviousClose ?? meta.previousClose ?? points[0]?.price ?? price);
    const changePct = prevClose ? Number((((price - prevClose) / prevClose) * 100).toFixed(2)) : 0;
    return { price, prevClose, changePct, points };
  };

  let parsed = null;
  try {
    const d1 = await fetchJson(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?range=${cfg.range}&interval=${cfg.interval}`
    );
    parsed = parseResult(d1);
  } catch {
    parsed = null;
  }

  // On weekends/holidays metals 1D may return < 5 intraday points; automatically fall back to 5d hourly
  if (!parsed || parsed.points.length < 5) {
    const d2 = await fetchJson(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?range=${cfg.fallbackRange}&interval=${cfg.fallbackInterval}`
    );
    parsed = parseResult(d2);
  }
  return parsed;
}

async function fetchAssetDetail(assetId, rangeKey = '1M') {
  const meta = ASSETS[assetId] || ASSETS.XAU;
  const fx = await getCached('forex:30d', 120_000, () => fetchForex('30d'));
  const data = await fetchYahooSeries(meta.yahoo, rangeKey);
  if (!data) throw new Error(`Failed to load ${assetId}`);

  const priceUsd = data.price;
  const priceGbp = Number((priceUsd * fx.usdToGbp).toFixed(meta.decimals));
  const priceMyr = Number((priceUsd * fx.usdToMyr).toFixed(meta.decimals));
  const myrPerGram999 = meta.category === 'metal' ? Number((priceMyr / 31.1034768).toFixed(2)) : null;
  const myrPerGram916 = meta.id === 'XAU' ? Number((myrPerGram999 * 0.916).toFixed(2)) : null;

  return {
    ...meta,
    range: rangeKey,
    priceUsd: Number(priceUsd.toFixed(meta.decimals)),
    priceGbp,
    priceMyr,
    myrPerGram999,
    myrPerGram916,
    changePct: data.changePct,
    highUsd: Math.max(...data.points.map((p) => p.price)),
    lowUsd: Math.min(...data.points.map((p) => p.price)),
    usdToGbp: fx.usdToGbp,
    usdToMyr: fx.usdToMyr,
    points: data.points,
    updatedAt: new Date().toISOString(),
  };
}

async function fetchWatchlistSummary() {
  const keys = ['XAU', 'XAG', 'XRP', 'XLM', 'BTC', 'ETH'];
  const settled = await Promise.allSettled(
    keys.map((k) => getCached(`asset:${k}:1W`, 90_000, () => fetchAssetDetail(k, '1W')))
  );
  return settled
    .filter((r) => r.status === 'fulfilled')
    .map((r) => {
      const a = r.value;
      // Downsample sparkline to ~24 points for ultra-lightweight mobile rendering
      const step = Math.max(1, Math.floor(a.points.length / 24));
      const spark = a.points.filter((_, idx) => idx % step === 0 || idx === a.points.length - 1).map((p) => p.price);
      return {
        id: a.id,
        name: a.name,
        symbol: a.symbol,
        category: a.category,
        accent: a.accent,
        decimals: a.decimals,
        priceUsd: a.priceUsd,
        priceGbp: a.priceGbp,
        priceMyr: a.priceMyr,
        myrPerGram999: a.myrPerGram999,
        myrPerGram916: a.myrPerGram916,
        changePct: a.changePct,
        spark,
      };
    });
}

// ==========================================
// 5. LIVE NEWS (Dundee, UK, Malaysia)
// ==========================================
function decodeXml(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;|&#039;/g, "'")
    .replace(/&pound;/g, '£')
    .replace(/&rsquo;|&lsquo;/g, "'")
    .replace(/&rdquo;|&ldquo;/g, '"')
    .replace(/&ndash;|&mdash;/g, '–')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function relativeTime(dateStr) {
  const ts = Date.parse(dateStr);
  if (!Number.isFinite(ts)) return 'Recent';
  const diffMin = Math.max(1, Math.floor((Date.now() - ts) / 60_000));
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

function parseRss(xml, sourceName) {
  const items = [];
  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  for (const block of itemMatches.slice(0, 14)) {
    const title = decodeXml((block.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
    const link = decodeXml((block.match(/<link[^>]*>([\s\S]*?)<\/link>/i) || [])[1] || '');
    const description = decodeXml((block.match(/<description[^>]*>([\s\S]*?)<\/description>/i) || [])[1] || '');
    const pubDate = decodeXml((block.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i) || [])[1] || '');
    const thumbMatch =
      block.match(/<media:thumbnail[^>]*url=["']([^"']+)["']/i) ||
      block.match(/<media:content[^>]*url=["']([^"']+)["']/i) ||
      block.match(/<enclosure[^>]*url=["']([^"']+)["']/i);
    const image = thumbMatch ? thumbMatch[1].replace(/&amp;/g, '&') : null;
    if (title && link) {
      items.push({
        id: Buffer.from(link).toString('base64').slice(0, 16),
        title,
        summary: description.slice(0, 160),
        link,
        source: sourceName,
        pubDate,
        timeAgo: relativeTime(pubDate),
        ts: Date.parse(pubDate) || 0,
        image,
      });
    }
  }
  return items;
}

const NEWS_FEEDS = {
  dundee: [
    { url: 'https://feeds.bbci.co.uk/news/scotland/tayside_and_central/rss.xml', source: 'BBC Tayside & Dundee' },
    { url: 'https://feeds.bbci.co.uk/news/scotland/rss.xml', source: 'BBC Scotland' },
  ],
  uk: [
    { url: 'https://feeds.bbci.co.uk/news/uk/rss.xml', source: 'BBC UK' },
    { url: 'https://feeds.bbci.co.uk/news/health/rss.xml', source: 'BBC Health & NHS' },
  ],
  malaysia: [
    { url: 'https://www.freemalaysiatoday.com/category/nation/feed/', source: 'Free Malaysia Today' },
    { url: 'https://www.malaymail.com/feed/rss/malaysia', source: 'Malay Mail' },
  ],
};

async function fetchNewsRegion(region = 'dundee') {
  const feeds = NEWS_FEEDS[region] || NEWS_FEEDS.dundee;
  const settled = await Promise.allSettled(
    feeds.map(async (f) => {
      const xml = await fetchText(f.url, 8000);
      return parseRss(xml, f.source);
    })
  );
  const combined = [];
  const seen = new Set();
  for (const r of settled) {
    if (r.status === 'fulfilled') {
      for (const item of r.value) {
        const key = item.title.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          combined.push(item);
        }
      }
    }
  }
  combined.sort((a, b) => b.ts - a.ts);
  return {
    region,
    articles: combined.slice(0, 16),
    updatedAt: new Date().toISOString(),
  };
}

// ==========================================
// 6. PERSISTENT STUDENT DATA (OSCE, Budget, Family Contacts)
// ==========================================
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'user-data.json');

const DEFAULT_USER_DATA = {
  profile: {
    name: 'Alya Eryna',
    subtitle: 'University of Dundee · Medicine',
    targetFxRate: 5.25,
  },
  osceExam: {
    title: 'Ninewells OSCE Assessment',
    date: '2027-02-18',
  },
  medTasks: [
    { id: 't1', title: 'Cardiovascular examination practice (Geeky Medics)', rotation: 'Medicine', done: true },
    { id: 't2', title: 'Review NHS Tayside antibiotic prescribing in BNF', rotation: 'Medicine', done: true },
    { id: 't3', title: 'Respiratory history taking & chest X-ray cases', rotation: 'Medicine', done: false },
    { id: 't4', title: 'Abdominal & surgical exam station rehearsal', rotation: 'Surgery', done: false },
    { id: 't5', title: 'Paediatrics developmental milestones flashcards', rotation: 'Paeds', done: false },
    { id: 't6', title: 'Ninewells Ward logbook supervisor sign-off', rotation: 'GP / Ward', done: false },
  ],
  budget: {
    monthlyLimitGbp: 650,
    expenses: [
      { id: 'e1', label: 'Lidl Dundee weekly groceries', amountGbp: 36.4, category: 'Groceries', date: '2026-12-24' },
      { id: 'e2', label: 'Xplore Dundee student weekly pass', amountGbp: 18.0, category: 'Transport', date: '2026-12-23' },
      { id: 'e3', label: 'Matthews Foods Asian groceries & sambal', amountGbp: 22.8, category: 'Halal & Asian', date: '2026-12-22' },
      { id: 'e4', label: 'Ninewells canteen coffee & lunch', amountGbp: 7.5, category: 'Campus', date: '2026-12-21' },
    ],
  },
  familyContacts: [
    { id: 'c1', label: 'Ayah (Malaysia)', phone: '+60123456789', whatsapp: '60123456789' },
    { id: 'c2', label: 'Ibu (Malaysia)', phone: '+60129876543', whatsapp: '60129876543' },
  ],
};

function loadUserData() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      return { ...DEFAULT_USER_DATA, ...parsed };
    }
  } catch {
    // ignore corrupt file
  }
  return structuredClone(DEFAULT_USER_DATA);
}

function saveUserData(data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

// ==========================================
// API ROUTES
// ==========================================
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, app: 'Dundee Eryna Super App', time: new Date().toISOString() });
});

app.get('/api/overview', async (_req, res) => {
  try {
    const [forex, weather, prayer, watchlist, dundeeNews] = await Promise.all([
      getCached('forex:30d', 120_000, () => fetchForex('30d')),
      getCached('weather', 300_000, fetchWeather),
      getCached('prayer', 900_000, fetchPrayerTimes),
      getCached('watchlist', 90_000, fetchWatchlistSummary),
      getCached('news:dundee', 300_000, () => fetchNewsRegion('dundee')),
    ]);
    // Recompute live nextPrayer countdown on every overview request
    const timingsObj = Object.fromEntries(prayer.schedule.map((s) => [s.key, s.time24]));
    const livePrayer = { ...prayer, nextPrayer: computeNextPrayer(timingsObj) };
    res.json({ forex, weather, prayer: livePrayer, watchlist, dundeeNews });
  } catch (err) {
    res.status(502).json({ error: 'Failed to load overview', detail: err.message });
  }
});

app.get('/api/forex', async (req, res) => {
  const range = ['7d', '30d', '90d'].includes(req.query.range) ? req.query.range : '30d';
  try {
    const data = await getCached(`forex:${range}`, 120_000, () => fetchForex(range));
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: 'Forex unavailable', detail: err.message });
  }
});

app.get('/api/weather', async (_req, res) => {
  try {
    const data = await getCached('weather', 300_000, fetchWeather);
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: 'Weather unavailable', detail: err.message });
  }
});

app.get('/api/prayer', async (_req, res) => {
  try {
    const prayer = await getCached('prayer', 900_000, fetchPrayerTimes);
    const timingsObj = Object.fromEntries(prayer.schedule.map((s) => [s.key, s.time24]));
    res.json({ ...prayer, nextPrayer: computeNextPrayer(timingsObj) });
  } catch (err) {
    res.status(502).json({ error: 'Prayer times unavailable', detail: err.message });
  }
});

app.get('/api/markets', async (req, res) => {
  const symbol = ASSETS[String(req.query.symbol || 'XAU').toUpperCase()] ? String(req.query.symbol).toUpperCase() : 'XAU';
  const range = RANGE_CFG[String(req.query.range || '1M').toUpperCase()] ? String(req.query.range).toUpperCase() : '1M';
  try {
    const [asset, watchlist] = await Promise.all([
      getCached(`asset:${symbol}:${range}`, 60_000, () => fetchAssetDetail(symbol, range)),
      getCached('watchlist', 90_000, fetchWatchlistSummary),
    ]);
    res.json({ asset, watchlist });
  } catch (err) {
    res.status(502).json({ error: 'Market data unavailable', detail: err.message });
  }
});

app.get('/api/news', async (req, res) => {
  const region = ['dundee', 'uk', 'malaysia'].includes(req.query.region) ? req.query.region : 'dundee';
  try {
    const data = await getCached(`news:${region}`, 300_000, () => fetchNewsRegion(region));
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: 'News unavailable', detail: err.message });
  }
});

app.get('/api/user-data', (_req, res) => {
  res.json(loadUserData());
});

app.put('/api/user-data', (req, res) => {
  try {
    const current = loadUserData();
    const incoming = req.body || {};
    const merged = {
      profile: { ...current.profile, ...(incoming.profile || {}) },
      osceExam: { ...current.osceExam, ...(incoming.osceExam || {}) },
      medTasks: Array.isArray(incoming.medTasks) ? incoming.medTasks.slice(0, 100) : current.medTasks,
      budget: incoming.budget
        ? {
            monthlyLimitGbp: Number(incoming.budget.monthlyLimitGbp) || current.budget.monthlyLimitGbp,
            expenses: Array.isArray(incoming.budget.expenses)
              ? incoming.budget.expenses.slice(0, 200)
              : current.budget.expenses,
          }
        : current.budget,
      familyContacts: Array.isArray(incoming.familyContacts)
        ? incoming.familyContacts.slice(0, 10)
        : current.familyContacts,
    };
    saveUserData(merged);
    res.json(merged);
  } catch (err) {
    res.status(400).json({ error: 'Failed to save user data', detail: err.message });
  }
});

// Serve built Vite SPA
const distDir = path.join(__dirname, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found' });
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
app.listen(PORT, HOST, () => {
  console.log(`Dundee Eryna Super App listening at http://localhost:${PORT}`);
});
