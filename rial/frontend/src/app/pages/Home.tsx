// src/pages/Home.tsx
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api, { getCompanyId, setCompanyId } from "@/api/client";

export default function Home() {
    const [company, setCompany] = useState<string>(getCompanyId() || "");

    // GET /api/public/health/ (no tenant header required)
    const healthQ = useQuery({
        queryKey: ["health"],
        queryFn: async () => {
            const r = await api.get("/public/health/");
            return r.data as { status: string; company: number | null };
        },
        enabled: false, // run on button click
    });

    // GET /api/v1/codesets/currency/values (needs X-Company-ID)
    const currenciesQ = useQuery({
        queryKey: ["codeset", "currency", company],
        queryFn: async () => {
            const r = await api.get("/v1/codesets/currency/values");
            return r.data as Array<{ value: string; label: string }>;
        },
        enabled: false, // run on button click
    });

    const onSaveCompany = () => {
        const trimmed = (company || "").trim();
        setCompanyId(trimmed || null);
        alert(`X-Company-ID set to: ${trimmed || "(none)"}`);
    };

    return (
        <div className="max-w-5xl mx-auto p-6 space-y-6">
            <header>
                <h1 className="text-2xl font-semibold">Rial Portal</h1>
                <p className="text-sm text-gray-500">Multi-tenant FINTRAC compliance portal</p>
            </header>

            {/* Tenant header control */}
            <section className="border rounded-lg p-4">
                <div className="flex items-end gap-2">
                    <div className="flex-1">
                        <label className="block text-sm font-medium mb-1">
                            Company ID (sends X-Company-ID)
                        </label>
                        <input
                            value={company}
                            onChange={(e) => setCompany(e.target.value)}
                            placeholder="e.g. 1"
                            className="w-full border rounded px-3 py-2"
                        />
                    </div>
                    <button
                        onClick={onSaveCompany}
                        className="px-3 py-2 rounded bg-black text-white"
                    >
                        Save
                    </button>
                </div>
            </section>

            {/* Health */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="border rounded-lg p-4">
                    <h2 className="font-semibold mb-3">Health (API)</h2>
                    <div className="mb-3 text-sm text-gray-600">
                        Calls <code>GET /api/public/health/</code>
                    </div>
                    <button
                        onClick={() => healthQ.refetch()}
                        className="px-3 py-2 rounded bg-black text-white"
                    >
                        Check health
                    </button>
                    <pre className="mt-3 bg-gray-50 p-3 rounded text-sm overflow-x-auto">
                        {healthQ.isFetching
                            ? "Loading…"
                            : healthQ.data
                                ? JSON.stringify(healthQ.data, null, 2)
                                : "Click the button…"}
                    </pre>
                    {healthQ.error && (
                        <div className="text-red-600 text-sm mt-2">
                            {(healthQ.error as any)?.message ?? "Error"}
                        </div>
                    )}
                </div>

                {/* CodeSets example */}
                <div className="border rounded-lg p-4">
                    <h2 className="font-semibold mb-3">CodeSets (example)</h2>
                    <div className="mb-3 text-sm text-gray-600">
                        Calls <code>GET /api/v1/codesets/currency/values</code> with <code>X-Company-ID</code>
                    </div>
                    <button
                        onClick={() => currenciesQ.refetch()}
                        className="px-3 py-2 rounded bg-black text-white"
                    >
                        Load currencies
                    </button>
                    <pre className="mt-3 bg-gray-50 p-3 rounded text-sm overflow-x-auto">
                        {currenciesQ.isFetching
                            ? "Loading…"
                            : currenciesQ.data
                                ? JSON.stringify(currenciesQ.data, null, 2)
                                : "Click to load…"}
                    </pre>
                    {currenciesQ.error && (
                        <div className="text-red-600 text-sm mt-2">
                            {(currenciesQ.error as any)?.message ?? "Error"}
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
}
