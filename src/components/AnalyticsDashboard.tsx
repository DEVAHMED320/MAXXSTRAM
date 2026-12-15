import React, { useEffect, useState, useCallback } from 'react';
import {
  Activity,
  BarChart2,
  Globe,
  Monitor,
  MousePointerClick,
  RefreshCw,
  Smartphone,
  Tablet,
  Trash2,
  TrendingUp,
  Users,
  UserX,
  Zap,
  ChevronLeft,
  ChevronRight,
  ShoppingCart,
} from 'lucide-react';

import { getAdminToken, getAuthToken } from '../lib/api';

// ─── Types ──────────────────────────────────────────────────────────────────

interface SessionSummary {
  date: string;
  totalVisitors: number;
  totalSessions: number;
  totalPageViews: number;
  totalInteractions: number;
  totalConversions: number;
  bounceRate: number;
  conversionRate: number;
  avgSessionDuration: number;
  deviceBreakdown: { desktop: number; mobile: number; tablet: number };
}

interface CountryData {
  country: string;
  visitors: number;
}

interface RealtimeData {
  activeVisitors: number;
  sessions: Array<{
    sessionId: string;
    country?: string;
    device: string;
    pageViews: number;
    hasInteraction: boolean;
    startedAt: string;
  }>;
}

interface DailyPoint {
  date: string;
  visitors: number;
  interactions: number;
  conversions: number;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '0s';
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getToday(): string {
  return new Date().toISOString().split('T')[0];
}

function getPastDates(days: number): string[] {
  return Array.from({ length: days }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (days - 1 - i));
    return d.toISOString().split('T')[0];
  });
}

const COUNTRY_FLAGS: Record<string, string> = {
  'Tunisia': '🇹🇳', 'Morocco': '🇲🇦', 'Algeria': '🇩🇿', 'Egypt': '🇪🇬',
  'Saudi Arabia': '🇸🇦', 'UAE': '🇦🇪', 'Qatar': '🇶🇦', 'Kuwait': '🇰🇼',
  'Jordan': '🇯🇴', 'Libya': '🇱🇾', 'France': '🇫🇷', 'Germany': '🇩🇪',
  'United Kingdom': '🇬🇧', 'United States': '🇺🇸', 'Canada': '🇨🇦',
  'Spain': '🇪🇸', 'Italy': '🇮🇹', 'Netherlands': '🇳🇱', 'Belgium': '🇧🇪',
  'Sweden': '🇸🇪', 'Turkey': '🇹🇷', 'Iraq': '🇮🇶', 'Unknown': '🌍',
};

function getFlag(country: string): string {
  return COUNTRY_FLAGS[country] ?? '🌍';
}

// ─── Mini Bar Chart ──────────────────────────────────────────────────────────

const MiniBarChart: React.FC<{
  data: DailyPoint[];
  metric: 'visitors' | 'interactions' | 'conversions';
  color: string;
  height?: number;
}> = ({ data, metric, color, height = 80 }) => {
  const max = Math.max(1, ...data.map((d) => d[metric]));
  return (
    <div className="flex items-end gap-[3px] w-full" style={{ height }}>
      {data.map((d, i) => {
        const pct = (d[metric] / max) * 100;
        const isToday = i === data.length - 1;
        return (
          <div key={d.date} className="flex-1 h-full flex flex-col items-center justify-end gap-1 group relative">
            <div
              className="w-full rounded-t-sm transition-all duration-300"
              style={{
                height: `${Math.max(pct, 2)}%`,
                backgroundColor: isToday ? color : color + '80',
              }}
            />
            {/* Tooltip */}
            <div className="absolute bottom-full mb-1 hidden group-hover:flex flex-col items-center z-10 pointer-events-none">
              <div className="bg-zinc-900 text-white text-[10px] px-2 py-1 rounded-lg whitespace-nowrap shadow-lg">
                <span className="font-semibold">{d[metric].toLocaleString()}</span>
                <br />
                <span className="opacity-70">{formatDate(d.date)}</span>
              </div>
              <div className="border-4 border-transparent border-t-zinc-900" />
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ─── KPI Card ───────────────────────────────────────────────────────────────

const KpiCard: React.FC<{
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ReactNode;
  accent?: string;
  trend?: number;
}> = ({ label, value, sub, icon, accent = 'text-blue-700', trend }) => (
  <div className="rounded-2xl border border-zinc-200 bg-white p-5 flex flex-col gap-3">
    <div className="flex items-center justify-between">
      <p className="text-xs font-medium text-zinc-500">{label}</p>
      <span className={`${accent} opacity-80`}>{icon}</span>
    </div>
    <div>
      <p className={`font-mono text-3xl font-bold tabular-nums ${accent}`}>{value}</p>
      {sub && <p className="text-[11px] text-zinc-400 mt-1">{sub}</p>}
    </div>
    {trend !== undefined && (
      <div className={`flex items-center gap-1 text-xs font-semibold ${trend >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
        <TrendingUp className={`h-3 w-3 ${trend < 0 ? 'rotate-180' : ''}`} />
        <span>{trend >= 0 ? '+' : ''}{trend}% vs yesterday</span>
      </div>
    )}
  </div>
);

// ─── Device Donut ────────────────────────────────────────────────────────────

const DeviceBar: React.FC<{ breakdown: { desktop: number; mobile: number; tablet: number } }> = ({
  breakdown,
}) => {
  const total = breakdown.desktop + breakdown.mobile + breakdown.tablet || 1;
  const pctD = Math.round((breakdown.desktop / total) * 100);
  const pctM = Math.round((breakdown.mobile / total) * 100);
  const pctT = 100 - pctD - pctM;
  return (
    <div className="space-y-3">
      <div className="flex h-3 w-full rounded-full overflow-hidden gap-[2px]">
        {pctD > 0 && <div className="bg-blue-500 transition-all" style={{ width: `${pctD}%` }} />}
        {pctM > 0 && <div className="bg-violet-500 transition-all" style={{ width: `${pctM}%` }} />}
        {pctT > 0 && <div className="bg-sky-400 transition-all" style={{ width: `${pctT}%` }} />}
      </div>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 text-xs text-zinc-600">
          <Monitor className="h-3.5 w-3.5 text-blue-500" />
          <span>Desktop</span>
          <span className="font-mono font-semibold text-zinc-900">{pctD}%</span>
          <span className="text-zinc-400">({breakdown.desktop})</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-zinc-600">
          <Smartphone className="h-3.5 w-3.5 text-violet-500" />
          <span>Mobile</span>
          <span className="font-mono font-semibold text-zinc-900">{pctM}%</span>
          <span className="text-zinc-400">({breakdown.mobile})</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-zinc-600">
          <Tablet className="h-3.5 w-3.5 text-sky-400" />
          <span>Tablet</span>
          <span className="font-mono font-semibold text-zinc-900">{pctT}%</span>
          <span className="text-zinc-400">({breakdown.tablet})</span>
        </div>
      </div>
    </div>
  );
};

// ─── Main Component ──────────────────────────────────────────────────────────

export const AnalyticsDashboard: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState<string>(getToday());
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [countries, setCountries] = useState<CountryData[]>([]);
  const [realtime, setRealtime] = useState<RealtimeData | null>(null);
  const [dailySeries, setDailySeries] = useState<DailyPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [realtimeLoading, setRealtimeLoading] = useState(false);
  const [error, setError] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [cleanupStatus, setCleanupStatus] = useState<{
    totalSessions: number;
    totalPageViews: number;
    totalEvents: number;
    databaseSize: string;
  } | null>(null);
  const [cleanupLoading, setCleanupLoading] = useState(false);

  // ── Fetch Summary ──
  const fetchSummary = useCallback(async (date: string) => {
    try {
      const res = await fetch(`/api/admin/analytics/summary?date=${date}`, {
        headers: {
          Authorization: `Bearer ${(getAdminToken() || getAuthToken() || '')}`,
        },
      });
      if (!res.ok) return;
      const data = await res.json();
      setSummary(data);
    } catch {/* silent */}
  }, []);

  // ── Fetch Countries ──
  const fetchCountries = useCallback(async (date: string) => {
    try {
      const res = await fetch(`/api/admin/analytics/countries?date=${date}`, {
        headers: {
          Authorization: `Bearer ${(getAdminToken() || getAuthToken() || '')}`,
        },
      });
      if (!res.ok) return;
      const data = await res.json();
      setCountries(data.countries || []);
    } catch {/* silent */}
  }, []);

  // ── Fetch Realtime ──
  const fetchRealtime = useCallback(async () => {
    setRealtimeLoading(true);
    try {
      const res = await fetch('/api/admin/analytics/realtime', {
        headers: {
          Authorization: `Bearer ${(getAdminToken() || getAuthToken() || '')}`,
        },
      });
      if (!res.ok) return;
      const data = await res.json();
      setRealtime(data);
    } catch {/* silent */}
    finally { setRealtimeLoading(false); }
  }, []);

  // ── Fetch 14-day series ──
  const fetchDailySeries = useCallback(async () => {
    const dates = getPastDates(14);
    const results: DailyPoint[] = [];
    await Promise.all(
      dates.map(async (date) => {
        try {
          const res = await fetch(`/api/admin/analytics/summary?date=${date}`, {
            headers: {
              Authorization: `Bearer ${(getAdminToken() || getAuthToken() || '')}`,
            },
          });
          if (!res.ok) {
            results.push({ date, visitors: 0, interactions: 0, conversions: 0 });
            return;
          }
          const d = await res.json();
          results.push({
            date,
            visitors: d.totalVisitors ?? 0,
            interactions: d.totalInteractions ?? 0,
            conversions: d.totalConversions ?? 0,
          });
        } catch {
          results.push({ date, visitors: 0, interactions: 0, conversions: 0 });
        }
      }),
    );
    results.sort((a, b) => a.date.localeCompare(b.date));
    setDailySeries(results);
  }, []);

  // ── Fetch Cleanup Status ──
  const fetchCleanupStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/analytics/cleanup/status', {
        headers: {
          Authorization: `Bearer ${(getAdminToken() || getAuthToken() || '')}`,
        },
      });
      if (!res.ok) return;
      const data = await res.json();
      setCleanupStatus(data);
    } catch {/* silent */}
  }, []);

  // ── Manual Cleanup ──
  const handleManualCleanup = async () => {
    if (!confirm('⚠️ هذا سيحذف جميع بيانات Analytics بشكل نهائي!\n\nهل أنت متأكد؟')) {
      return;
    }

    setCleanupLoading(true);
    try {
      const res = await fetch('/api/admin/analytics/cleanup/trigger', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${(getAdminToken() || getAuthToken() || '')}`,
        },
      });

      const data = await res.json();

      if (data.success) {
        alert(`✅ تم حذف البيانات بنجاح!\n\n- Sessions: ${data.stats.sessionsDeleted}\n- Page Views: ${data.stats.pageViewsDeleted}\n- Events: ${data.stats.eventsDeleted}\n- Summaries: ${data.stats.summariesDeleted}`);
        // إعادة تحميل البيانات
        loadAll(selectedDate);
        fetchCleanupStatus();
      } else {
        alert(`❌ فشل الحذف: ${data.message}`);
      }
    } catch (error) {
      alert('❌ خطأ في الاتصال بالخادم');
    } finally {
      setCleanupLoading(false);
    }
  };

  // ── Load All ──
  const loadAll = useCallback(async (date: string) => {
    setLoading(true);
    setError('');
    try {
      await Promise.all([
        fetchSummary(date),
        fetchCountries(date),
        fetchRealtime(),
        fetchDailySeries(),
        fetchCleanupStatus(),
      ]);
    } catch {
      setError('Failed to load analytics data.');
    } finally {
      setLoading(false);
    }
  }, [fetchSummary, fetchCountries, fetchRealtime, fetchDailySeries, fetchCleanupStatus]);

  useEffect(() => {
    loadAll(selectedDate);
  }, [selectedDate, loadAll]);

  // ── SSE: Real-time stream + fallback polling ──
  useEffect(() => {
    if (!autoRefresh) return;

    let es: EventSource | null = null;
    let fallbackTimer: ReturnType<typeof setInterval> | null = null;

    const token = (getAdminToken() || getAuthToken() || '');
    const sseUrl = `/api/admin/analytics/realtime/stream?token=${token}`;

    try {
      es = new EventSource(sseUrl);

      es.onmessage = (e) => {
        try {
          const payload = JSON.parse(e.data);
          if (payload.type === 'realtime') {
            setRealtime({ activeVisitors: payload.activeVisitors, sessions: payload.sessions });
            if (selectedDate === getToday()) {
              fetchSummary(selectedDate);
            }
          } else if (payload.type === 'update') {
            fetchRealtime();
            if (selectedDate === getToday()) {
              fetchSummary(selectedDate);
              fetchCountries(selectedDate);
            }
          }
        } catch {/* ignore parse errors */}
      };

      // Also refresh every 30s as promised in the header
      fallbackTimer = setInterval(() => {
        fetchRealtime();
        if (selectedDate === getToday()) {
          fetchSummary(selectedDate);
          fetchCountries(selectedDate);
        }
      }, 30_000);

      es.onerror = () => {
        // SSE failed — fall back to polling every 30s
        es?.close();
        es = null;
        fallbackTimer = setInterval(() => {
          fetchRealtime();
          if (selectedDate === getToday()) fetchSummary(selectedDate);
        }, 30_000);
      };
    } catch {
      // EventSource not supported — use polling
      fallbackTimer = setInterval(() => {
        fetchRealtime();
        if (selectedDate === getToday()) fetchSummary(selectedDate);
      }, 30_000);
    }

    return () => {
      es?.close();
      if (fallbackTimer) clearInterval(fallbackTimer);
    };
  }, [autoRefresh, selectedDate, fetchRealtime, fetchSummary]);

  // ── Date navigation ──
  const shiftDate = (days: number) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + days);
    const next = d.toISOString().split('T')[0];
    if (next <= getToday()) setSelectedDate(next);
  };

  const isToday = selectedDate === getToday();

  // ── Max country count for bar width ──
  const maxCountry = Math.max(1, ...countries.map((c) => c.visitors));

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-zinc-900">Analytics</h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Real visitor tracking · Daily data · Updated every 30s
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Date Picker */}
          <div className="flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-1 py-1">
            <button
              onClick={() => shiftDate(-1)}
              className="p-1.5 rounded-lg hover:bg-zinc-100 transition-colors"
            >
              <ChevronLeft className="h-4 w-4 text-zinc-600" />
            </button>
            <input
              type="date"
              value={selectedDate}
              max={getToday()}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-xs font-semibold text-zinc-800 bg-transparent border-none outline-none px-1"
            />
            <button
              onClick={() => shiftDate(1)}
              disabled={isToday}
              className="p-1.5 rounded-lg hover:bg-zinc-100 transition-colors disabled:opacity-30"
            >
              <ChevronRight className="h-4 w-4 text-zinc-600" />
            </button>
          </div>

          {/* Auto-refresh toggle */}
          <button
            onClick={() => setAutoRefresh((p) => !p)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold border transition-colors ${
              autoRefresh
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            <span>Live</span>
          </button>

          {/* Manual refresh */}
          <button
            onClick={() => loadAll(selectedDate)}
            disabled={loading}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {/* Manual Cleanup */}
          <button
            onClick={handleManualCleanup}
            disabled={cleanupLoading}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors disabled:opacity-50"
            title="حذف جميع البيانات (يتم التنظيف تلقائياً كل 24 ساعة)"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{cleanupLoading ? 'Deleting...' : 'Clear All'}</span>
          </button>
        </div>
      </div>

      {/* ── Cleanup Status Banner ── */}
      {cleanupStatus && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-amber-800">
            <Activity className="h-4 w-4" />
            <span>
              <strong>Database:</strong> {cleanupStatus.totalSessions.toLocaleString()} sessions · {cleanupStatus.totalPageViews.toLocaleString()} page views · {cleanupStatus.totalEvents.toLocaleString()} events · {cleanupStatus.databaseSize}
            </span>
          </div>
          <span className="text-xs text-amber-600 font-medium">
            🕐 Auto-cleanup: Every midnight
          </span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* ── Realtime Badge ── */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="h-3 w-3 rounded-full bg-emerald-500" />
            {autoRefresh && (
              <div className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75" />
            )}
          </div>
          <div>
            <p className="text-sm font-bold text-emerald-800">
              {realtimeLoading ? '...' : (realtime?.activeVisitors ?? 0)}{' '}
              <span className="font-normal">visitors active right now</span>
            </p>
            <p className="text-xs text-emerald-600">Last 5 minutes · refreshes every 30s</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs text-emerald-700">
          {realtime?.sessions.slice(0, 4).map((s) => (
            <span key={s.sessionId} className="flex items-center gap-1 bg-white/70 rounded-lg px-2 py-1 border border-emerald-100">
              {s.device === 'mobile' ? <Smartphone className="h-3 w-3" /> : <Monitor className="h-3 w-3" />}
              <span>{s.country ?? 'Unknown'}</span>
              <span className="opacity-60">· {s.pageViews}pv</span>
            </span>
          ))}
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Total Visitors"
          value={(summary?.totalVisitors ?? 0).toLocaleString()}
          sub={`${summary?.totalPageViews ?? 0} page views`}
          icon={<Users className="h-5 w-5" />}
          accent="text-blue-700"
        />
        <KpiCard
          label="Interactions"
          value={(summary?.totalInteractions ?? 0).toLocaleString()}
          sub={`${summary ? (summary.totalVisitors > 0 ? Math.round((summary.totalInteractions / summary.totalVisitors) * 100) : 0) : 0}% of visitors`}
          icon={<MousePointerClick className="h-5 w-5" />}
          accent="text-violet-600"
        />
        <KpiCard
          label="Conversions"
          value={(summary?.totalConversions ?? 0).toLocaleString()}
          sub={`${summary?.conversionRate ?? 0}% conversion rate`}
          icon={<ShoppingCart className="h-5 w-5" />}
          accent="text-emerald-600"
        />
        <KpiCard
          label="Bounce Rate"
          value={`${summary?.bounceRate ?? 0}%`}
          sub={`${summary ? summary.totalVisitors - summary.totalInteractions : 0} left without action`}
          icon={<UserX className="h-5 w-5" />}
          accent={
            (summary?.bounceRate ?? 0) > 60
              ? 'text-rose-600'
              : (summary?.bounceRate ?? 0) > 40
              ? 'text-amber-600'
              : 'text-emerald-600'
          }
        />
      </div>

      {/* ── 14-Day Charts ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Visitors chart */}
        <div className="lg:col-span-2 rounded-2xl border border-zinc-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-zinc-900">Daily Visitors — Last 14 Days</p>
              <p className="text-xs text-zinc-400 mt-0.5">Blue bar = today</p>
            </div>
            <BarChart2 className="h-5 w-5 text-blue-300" />
          </div>
          {dailySeries.length > 0 ? (
            <>
              <MiniBarChart data={dailySeries} metric="visitors" color="#2563eb" height={100} />
              <div className="flex justify-between text-[10px] text-zinc-400 font-mono pt-1">
                <span>{formatDate(dailySeries[0]?.date ?? '')}</span>
                <span>{formatDate(dailySeries[dailySeries.length - 1]?.date ?? '')}</span>
              </div>
            </>
          ) : (
            <div className="h-24 flex items-center justify-center text-xs text-zinc-400">
              No data yet
            </div>
          )}
        </div>

        {/* Interactions vs Conversions */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4">
          <div>
            <p className="text-sm font-semibold text-zinc-900">Interactions & Conversions</p>
            <p className="text-xs text-zinc-400 mt-0.5">14-day trend</p>
          </div>
          {dailySeries.length > 0 ? (
            <div className="space-y-3">
              <div>
                <p className="text-xs text-zinc-500 mb-1 flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-full bg-violet-500" />
                  Interactions
                </p>
                <MiniBarChart data={dailySeries} metric="interactions" color="#7c3aed" height={50} />
              </div>
              <div>
                <p className="text-xs text-zinc-500 mb-1 flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
                  Conversions
                </p>
                <MiniBarChart data={dailySeries} metric="conversions" color="#059669" height={50} />
              </div>
            </div>
          ) : (
            <div className="h-24 flex items-center justify-center text-xs text-zinc-400">
              No data yet
            </div>
          )}
        </div>
      </div>

      {/* ── Countries + Devices ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Countries */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-zinc-900">Visitors by Country</p>
            <Globe className="h-5 w-5 text-zinc-300" />
          </div>
          {countries.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-400">
              No country data yet — visits will appear here once tracked
            </div>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {countries.slice(0, 15).map((c, i) => (
                <div key={c.country} className="flex items-center gap-3">
                  <span className="text-xs text-zinc-400 w-4 text-right font-mono">{i + 1}</span>
                  <span className="text-base">{getFlag(c.country)}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-zinc-700 truncate">{c.country}</span>
                      <span className="text-xs font-mono font-semibold text-zinc-900 ml-2">
                        {c.visitors.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 rounded-full transition-all duration-500"
                        style={{ width: `${(c.visitors / maxCountry) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Devices + Session Stats */}
        <div className="space-y-4">
          {/* Devices */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4">
            <p className="text-sm font-semibold text-zinc-900">Device Breakdown</p>
            {summary ? (
              <DeviceBar breakdown={summary.deviceBreakdown} />
            ) : (
              <div className="h-12 flex items-center justify-center text-xs text-zinc-400">
                Loading…
              </div>
            )}
          </div>

          {/* Session Stats */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-3">
            <p className="text-sm font-semibold text-zinc-900">Session Statistics</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-zinc-50 p-3 border border-zinc-100">
                <p className="text-[10px] text-zinc-500 uppercase tracking-wide">Avg. Duration</p>
                <p className="font-mono text-lg font-bold text-zinc-900 mt-1">
                  {formatDuration(summary?.avgSessionDuration ?? 0)}
                </p>
              </div>
              <div className="rounded-xl bg-zinc-50 p-3 border border-zinc-100">
                <p className="text-[10px] text-zinc-500 uppercase tracking-wide">Pages / Session</p>
                <p className="font-mono text-lg font-bold text-zinc-900 mt-1">
                  {summary
                    ? (summary.totalSessions > 0
                        ? (summary.totalPageViews / summary.totalSessions).toFixed(1)
                        : '0.0')
                    : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-zinc-50 p-3 border border-zinc-100">
                <p className="text-[10px] text-zinc-500 uppercase tracking-wide">Interactions</p>
                <p className="font-mono text-lg font-bold text-violet-700 mt-1">
                  {summary?.totalInteractions ?? 0}
                </p>
              </div>
              <div className="rounded-xl bg-zinc-50 p-3 border border-zinc-100">
                <p className="text-[10px] text-zinc-500 uppercase tracking-wide">Conversions</p>
                <p className="font-mono text-lg font-bold text-emerald-700 mt-1">
                  {summary?.totalConversions ?? 0}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Funnel ── */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-amber-500" />
          <p className="text-sm font-semibold text-zinc-900">Visitor Funnel</p>
        </div>
        {summary ? (
          <div className="space-y-2">
            {[
              {
                label: 'Visited the site',
                count: summary.totalVisitors,
                pct: 100,
                color: 'bg-blue-500',
              },
              {
                label: 'Interacted (clicked, scrolled, etc.)',
                count: summary.totalInteractions,
                pct:
                  summary.totalVisitors > 0
                    ? Math.round((summary.totalInteractions / summary.totalVisitors) * 100)
                    : 0,
                color: 'bg-violet-500',
              },
              {
                label: 'Started purchase',
                count: Math.max(summary.totalConversions, Math.floor(summary.totalInteractions * 0.3)),
                pct:
                  summary.totalVisitors > 0
                    ? Math.round(
                        (Math.max(summary.totalConversions, Math.floor(summary.totalInteractions * 0.3)) /
                          summary.totalVisitors) *
                          100,
                      )
                    : 0,
                color: 'bg-amber-500',
              },
              {
                label: 'Completed purchase',
                count: summary.totalConversions,
                pct: summary.conversionRate,
                color: 'bg-emerald-500',
              },
            ].map((step) => (
              <div key={step.label} className="flex items-center gap-3">
                <div
                  className={`h-7 rounded-lg flex items-center px-3 text-white text-xs font-semibold transition-all duration-500 ${step.color}`}
                  style={{ width: `${Math.max(step.pct, 4)}%` }}
                >
                  {step.pct}%
                </div>
                <span className="text-xs text-zinc-600 whitespace-nowrap">
                  {step.label} —{' '}
                  <span className="font-semibold text-zinc-900">{step.count.toLocaleString()}</span>
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="h-20 flex items-center justify-center text-xs text-zinc-400">
            Loading funnel data…
          </div>
        )}
      </div>
    </div>
  );
};
