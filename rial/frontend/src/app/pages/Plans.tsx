import { useQuery } from "@tanstack/react-query";
import api from "@/api/client";
import { money } from "@/app/lib/currency";
import { useNavigate } from "react-router-dom";

type PlanPrice = { id: number; currency: string; unit_amount: number; interval: string; is_active: boolean; trial_days: number; };
type Plan = {
    code: string; name: string; description: string; is_public: boolean;
    prices: PlanPrice[]; features: { key: string; value: string }[];
};

export default function Plans() {
    const { data, isLoading } = useQuery({
        queryKey: ["plans"],
        queryFn: async () => (await api.get<Plan[]>("/public/plans/")).data,
    });
    const nav = useNavigate();

    if (isLoading) return <div>Loading plans…</div>;
    if (!data?.length) return <div>No plans available.</div>;

    return (
        <div className="grid gap-6 md:grid-cols-2">
            {data.map((p) => {
                const monthly = p.prices.find((x) => x.interval === "month" && x.is_active);
                const yearly = p.prices.find((x) => x.interval === "year" && x.is_active);
                return (
                    <div key={p.code} className="rounded-2xl border bg-white p-6 shadow-sm">
                        <h3 className="text-lg font-semibold">{p.name}</h3>
                        <p className="text-slate-600 text-sm mb-4">{p.description}</p>
                        <div className="flex items-baseline gap-6">
                            {monthly && <PriceTag label="Monthly" amount={monthly.unit_amount} currency={monthly.currency} />}
                            {yearly && <PriceTag label="Yearly" amount={yearly.unit_amount} currency={yearly.currency} />}
                            {!monthly && !yearly && <span className="text-sm text-slate-500">Contact us</span>}
                        </div>
                        <ul className="mt-4 space-y-1 text-sm text-slate-700">
                            {p.features.map((f) => (
                                <li key={f.key}>• {f.key}: <span className="font-medium">{f.value}</span></li>
                            ))}
                        </ul>
                        <div className="mt-5 flex gap-3">
                            {monthly && (
                                <button
                                    className="rounded-md bg-slate-900 px-4 py-2 text-white text-sm"
                                    onClick={() => nav(`/signup?plan=${p.code}&interval=month&currency=${monthly.currency}&priceId=${monthly.id}`)}
                                >
                                    Choose Monthly
                                </button>
                            )}
                            {yearly && (
                                <button
                                    className="rounded-md border px-4 py-2 text-sm"
                                    onClick={() => nav(`/signup?plan=${p.code}&interval=year&currency=${yearly.currency}&priceId=${yearly.id}`)}
                                >
                                    Choose Yearly
                                </button>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

function PriceTag({ label, amount, currency }: { label: string; amount: number; currency: string }) {
    return (
        <div>
            <div className="text-xs uppercase text-slate-500">{label}</div>
            <div className="text-2xl font-semibold">{money(amount, currency)}</div>
        </div>
    );
}
