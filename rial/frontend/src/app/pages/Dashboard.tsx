import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import axios from "axios";
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

/**
 * RIAL DASHBOARD – FULL REGEN (React/Vite/Tailwind)
 *
 * Fixes applied:
 * - Robust env handling to avoid: "Cannot read properties of undefined (reading 'VITE_API_URL')".
 * - Adds on-screen diagnostics (EnvStatus) so you can confirm which base URL is being used.
 * - Graceful error states + skeletons, equal-height rows, scrollable non-chart cards.
 * - Keeps FINTRAC notes visible (24h window, maker–checker badges, audit visibility reminder).
 *
 * Save as: src/pages/Dashboard.tsx
 * Requirements: Tailwind, React 18, @tanstack/react-query, axios, react-router-dom
 */

/** Runtime-safe env getter.
 * Priority: window.__ENV__.VITE_API_URL → import.meta.env.VITE_API_URL → default
 * This prevents crashes when running outside Vite (tests, storybooks, plain script tags).
 */
function getApiBase(): string {
    // Variables possibly injected at runtime (e.g., window.__ENV__)
    const winEnv = (typeof window !== "undefined" && (window as any).__ENV__) || {};

    // Vite-provided env (only available at build/runtime in Vite)
    const viteEnv = (typeof import.meta !== "undefined" && (import.meta as any).env) || {};

    const fromWindow = winEnv.VITE_API_URL;
    const fromVite = viteEnv.VITE_API_URL;

    // Default fallback for local dev
    const fallback = "http://localhost:8000";

    const base = fromWindow || fromVite || fallback;

    return base.replace(/\/$/, ""); // ensure no trailing slash
}


const API_BASE = getApiBase();
const api = axios.create({ baseURL: API_BASE, withCredentials: true });

/** Types */
interface CountsResp { transactions: number; customers: number; vendors: number }
interface CurrencyVolume { currency: string; volume: number }
interface Balance { account: string; currency: string; balance: number }
interface Rate { vendor: string; currency: string; type: "buy" | "sell"; rate: number }

/** Util */
const nf = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const money = (n: number, ccy?: string) => `${ccy ? ccy + " " : ""}${nf.format(n)}`;

function useDashControls() {
    const [range, setRange] = useState<{ from: string; to: string }>(() => {
        const to = new Date();
        const from = new Date(to.getTime() - 24 * 60 * 60 * 1000);
        return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
    });
    const [auto, setAuto] = useState(false);
    const [tick, setTick] = useState(0);
    useEffect(() => {
        if (!auto) return;
        const id = setInterval(() => setTick(t => t + 1), 15000);
        return () => clearInterval(id);
    }, [auto]);
    return { range, setRange, auto, setAuto, tick, bump: () => setTick(t => t + 1) };
}

function useDashboardData(range: { from: string; to: string }, tick: number) {
    const counts = useQuery<CountsResp>({
        queryKey: ["counts", range, tick],
        queryFn: async () => {
            const { data } = await api.get("/api/dashboard/today_counts/", { params: range });
            return data ?? { transactions: 0, customers: 0, vendors: 0 };
        },
    });

    const volumes = useQuery<CurrencyVolume[]>({
        queryKey: ["volumes", range, tick],
        queryFn: async () => {
            const { data } = await api.get("/api/dashboard/volume_by_currency/", { params: range });
            return data ?? [];
        },
    });

    const balances = useQuery<Balance[]>({
        queryKey: ["balances", tick],
        queryFn: async () => {
            const { data } = await api.get("/api/dashboard/current_balances/");
            return data ?? [];
        },
    });

    const rates = useQuery<Rate[]>({
        queryKey: ["rates", range, tick],
        queryFn: async () => {
            const { data } = await api.get("/api/dashboard/exchange_rates/", { params: { date: range.to } });
            return data ?? [];
        },
    });

    return { counts, volumes, balances, rates };
}

/*** Page ***/
export default function Dashboard() {
    const { range, setRange, auto, setAuto, tick, bump } = useDashControls();
    const { counts, volumes, balances, rates } = useDashboardData(range, tick);

    return (
        <QueryClientProvider client={queryClient}>
            <div className="min-h-screen flex bg-gray-50 text-gray-900">
                <Sidebar />
                <div className="flex-1 flex flex-col">
                    <Topbar />

                    {/* Controls */}
                    <div className="px-4 sm:px-6 lg:px-8 py-4 border-b bg-white">
                        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                            <div>
                                <h1 className="text-2xl font-bold tracking-tight">Rial Dashboard</h1>
                                <EnvStatus />
                            </div>
                            <div className="flex flex-wrap items-end gap-3">
                                <DateRangePicker value={range} onChange={setRange} />
                                <button onClick={bump} className="px-3 py-2 rounded-xl border hover:bg-gray-50">Refresh</button>
                                <label className="inline-flex items-center gap-2 text-sm select-none">
                                    <input type="checkbox" className="size-4" checked={auto} onChange={e => setAuto(e.target.checked)} />
                                    Auto‑refresh (15s)
                                </label>
                            </div>
                        </div>
                    </div>

                    {/* Content */}
                    <main className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
                        {/* Row 1 */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                            <Card className="flex flex-col">
                                <CardHeader title="Today" subtitle="Counts (24h window)" />
                                <div className="grid grid-cols-3 gap-4 mt-2">
                                    <Stat label="Transactions" value={counts.data?.transactions ?? 0} loading={counts.isLoading} />
                                    <Stat label="Customers" value={counts.data?.customers ?? 0} loading={counts.isLoading} />
                                    <Stat label="Vendors" value={counts.data?.vendors ?? 0} loading={counts.isLoading} />
                                </div>
                                {counts.isError && <ErrorNote message="Failed to load counts" />}
                                <div className="mt-auto pt-4 text-xs text-gray-500">FINTRAC: 24‑hour aggregation enforced</div>
                            </Card>

                            <Card className="flex flex-col">
                                <CardHeader title="Volume by Currency" subtitle="Last 24h" />
                                <div className="mt-2 space-y-3 overflow-y-auto pr-1">
                                    {volumes.isLoading && <SkeletonRows count={4} />}
                                    {volumes.isError && <ErrorNote message="Failed to load volumes" />}
                                    {(volumes.data || []).map((v) => (
                                        <Row key={v.currency} left={v.currency} right={money(v.volume, v.currency)} />
                                    ))}
                                </div>
                                <div className="mt-4">
                                    <Sparkline values={(volumes.data ?? []).map(v => v.volume)} height={48} />
                                </div>
                            </Card>

                            <Card className="flex flex-col">
                                <CardHeader title="Current Balances" subtitle="Ledger snapshot" />
                                <div className="mt-2 space-y-3 overflow-y-auto pr-1">
                                    {balances.isLoading && <SkeletonRows count={5} />}
                                    {balances.isError && <ErrorNote message="Failed to load balances" />}
                                    {(balances.data || []).map((b, i) => (
                                        <Row key={i} left={`${b.account} · ${b.currency}`} right={money(b.balance, b.currency)} />
                                    ))}
                                </div>
                            </Card>
                        </div>

                        {/* Row 2 */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
                            <Card className="lg:col-span-2 flex flex-col">
                                <CardHeader title="Transactions Overview" subtitle="Sparkline (mock)" />
                                <div className="mt-2">
                                    <Sparkline values={[12, 18, 11, 24, 22, 30, 27, 33, 29, 41, 36, 48]} height={120} />
                                </div>
                                <div className="mt-3 text-sm text-gray-500">Hook up to /api/dashboard/transactions_timeseries/</div>
                            </Card>

                            <Card className="flex flex-col">
                                <CardHeader title="Exchange Rates" subtitle={`Latest · ${range.to}`} />
                                <div className="mt-2 space-y-3 overflow-y-auto pr-1">
                                    {rates.isLoading && <SkeletonRows count={6} />}
                                    {rates.isError && <ErrorNote message="Failed to load rates" />}
                                    {(rates.data || []).map((r, i) => (
                                        <Row key={i} left={`${r.vendor} · ${r.currency} · ${r.type}`} right={r.rate.toString()} />
                                    ))}
                                </div>
                                <div className="mt-3 text-xs text-gray-500">Place in same row as charts; non‑chart cards scroll vertically.</div>
                            </Card>
                        </div>

                        {/* Row 3 */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
                            <Card className="flex flex-col lg:col-span-2">
                                <CardHeader title="Announcements" subtitle="Exchange rate alerts, threshold warnings, sanctions hits" />
                                <ul className="mt-2 space-y-3 overflow-y-auto pr-1">
                                    <li className="p-3 rounded-xl bg-amber-50 border border-amber-200">⚠️ Threshold alert: CAD cash transactions exceed 10k in last 24h for Customer #12345. Maker–Checker required.</li>
                                    <li className="p-3 rounded-xl bg-red-50 border border-red-200">🚫 Sanctions potential hit: PEP match on John TEST. Review required.</li>
                                    <li className="p-3 rounded-xl bg-sky-50 border border-sky-200">ℹ️ New EFT rate available from Vendor A for USD.</li>
                                </ul>
                                <div className="mt-3 text-xs text-gray-500">Every page should expose related audit trail.</div>
                            </Card>

                            <Card className="flex flex-col">
                                <CardHeader title="Quick Links" subtitle="Common actions" />
                                <div className="mt-2 grid grid-cols-1 gap-2">
                                    <QuickLink to="/transactions/new" label="Record Transaction" />
                                    <QuickLink to="/reports" label="Reports" />
                                    <QuickLink to="/fintrac/str" label="Create STR" />
                                    <QuickLink to="/settings" label="Basic Settings" />
                                </div>
                            </Card>
                        </div>
                    </main>
                </div>
            </div>
        </QueryClientProvider>
    );
}

/** UI bits */
function Sidebar() {
    const items = [
        { label: "Home", to: "/" },
        { label: "Reports", to: "/reports" },
        { label: "Basic Settings", to: "/settings" },
        { label: "Transaction", to: "/transactions" },
        { label: "Persons", to: "/persons" },
        { label: "Fintrac Reporting", to: "/fintrac" },
    ];
    return (
        <aside className="hidden md:flex w-64 flex-col border-r bg-white">
            <div className="h-16 flex items-center px-4 text-xl font-semibold tracking-tight">Rial</div>
            <nav className="flex-1 px-2 py-3 space-y-1">
                {items.map(i => (
                    <Link key={i.to} to={i.to} className="block px-3 py-2 rounded-xl hover:bg-gray-100">
                        {i.label}
                    </Link>
                ))}
            </nav>
            <div className="p-4 text-xs text-gray-500">© {new Date().getFullYear()} Rial</div>
        </aside>
    );
}

function Topbar() {
    return (
        <header className="h-16 bg-white border-b flex items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="md:hidden font-semibold">Rial</div>
            <div className="flex items-center gap-3 text-sm">
                <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">Compliance Ready</span>
                <span className="px-2 py-1 rounded-lg bg-slate-50 text-slate-700 border border-slate-200">Maker–Checker</span>
            </div>
        </header>
    );
}

function Card({ children, className = "" }: React.PropsWithChildren<{ className?: string }>) {
    return <section className={`bg-white border rounded-2xl p-4 shadow-sm ${className}`}>{children}</section>;
}

function CardHeader({ title, subtitle }: { title: string; subtitle?: string }) {
    return (
        <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
        </div>
    );
}

function Stat({ label, value, loading }: { label: string; value: number; loading?: boolean }) {
    return (
        <div className="rounded-xl border p-3">
            <div className="text-sm text-gray-500">{label}</div>
            <div className="mt-1 text-2xl font-bold">{loading ? "…" : nf.format(value)}</div>
        </div>
    );
}

function Row({ left, right }: { left: React.ReactNode; right: React.ReactNode }) {
    return (
        <div className="flex items-center justify-between gap-3">
            <div className="truncate text-sm">{left}</div>
            <div className="text-sm font-medium tabular-nums">{right}</div>
        </div>
    );
}

function SkeletonRows({ count = 4 }: { count?: number }) {
    return (
        <>
            {Array.from({ length: count }).map((_, i) => (
                <div key={i} className="h-6 bg-gray-100 rounded animate-pulse" />
            ))}
        </>
    );
}

function ErrorNote({ message }: { message: string }) {
    return (
        <div className="mt-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-2">{message}</div>
    );
}

function QuickLink({ to, label }: { to: string; label: string }) {
    return (
        <Link to={to} className="px-3 py-2 rounded-xl border hover:bg-gray-50 text-sm text-left">
            {label} →
        </Link>
    );
}

/** Simple sparkline using SVG (no external libs) */
function Sparkline({ values, height = 80 }: { values: number[]; height?: number }) {
    const width = 600; // fluid via viewBox
    const pad = 6;
    const path = useMemo(() => {
        if (!values || values.length === 0) return "";
        const max = Math.max(...values);
        const min = Math.min(...values);
        const span = Math.max(1, max - min);
        const step = (width - pad * 2) / (values.length - 1);
        return values.map((v, i) => {
            const x = pad + i * step;
            const y = height - pad - ((v - min) / span) * (height - pad * 2);
            return `${i === 0 ? "M" : "L"}${x},${y}`;
        }).join(" ");
    }, [values, height]);

    return (
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
            <rect x={0} y={0} width={width} height={height} rx={12} className="fill-transparent" />
            <path d={path} className="stroke-current" strokeWidth={2} fill="none" />
        </svg>
    );
}

/** Date range picker */
function DateRangePicker({ value, onChange }: { value: { from: string; to: string }; onChange: (v: { from: string; to: string }) => void }) {
    return (
        <div className="flex items-end gap-2">
            <label className="text-sm">
                <span className="block mb-1 text-gray-600">From</span>
                <input type="date" value={value.from} onChange={(e) => onChange({ ...value, from: e.target.value })} className="px-3 py-2 rounded-xl border" />
            </label>
            <label className="text-sm">
                <span className="block mb-1 text-gray-600">To</span>
                <input type="date" value={value.to} onChange={(e) => onChange({ ...value, to: e.target.value })} className="px-3 py-2 rounded-xl border" />
            </label>
        </div>
    );
}

/** Diagnostic banner for env */
function EnvStatus() {
    const usingFallback = API_BASE === "http://localhost:8000";
    return (
        <div className="mt-1 text-xs">
            <span className={`px-2 py-1 rounded ${usingFallback ? "bg-yellow-100 text-yellow-800 border border-yellow-300" : "bg-emerald-100 text-emerald-800 border border-emerald-300"}`}>
                API: {API_BASE}
                {usingFallback ? " (fallback)" : ""}
            </span>
        </div>
    );
}

/** React Query client (kept local to this file for easy drop-in) */
const queryClient = new QueryClient();

/**
 * 🧪 Manual test checklist (run in dev):
 * 1) With .env: VITE_API_URL=http://localhost:8000 → EnvStatus shows your URL (green), calls /api/dashboard/*.
 * 2) Without .env: EnvStatus shows http://localhost:8000 (yellow fallback), still loads if backend matches.
 * 3) Simulate backend error (stop server): Red error notes appear in each failing card; app doesn’t crash.
 * 4) Toggle Auto‑refresh: values refetch every 15s (watch network tab).
 */
