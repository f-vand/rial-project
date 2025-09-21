import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import api from "@/api/client";

type Payload = {
    email: string;
    password: string;
    company_name: string;
    plan_code: string;
    interval: string;
    currency: string;
    payment_method: "offline_cash" | "offline_wire" | "stripe" | "paypal";
    price_id?: number;
};

export default function Signup() {
    const qs = new URLSearchParams(useLocation().search);
    const [form, setForm] = useState<Payload>({
        email: "",
        password: "",
        company_name: "",
        plan_code: qs.get("plan") || "free",
        interval: qs.get("interval") || "month",
        currency: qs.get("currency") || "CAD",
        payment_method: "offline_cash",
        price_id: qs.get("priceId") ? Number(qs.get("priceId")) : undefined,
    });
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState<any>(null);
    const isOnline = useMemo(() => ["stripe", "paypal"].includes(form.payment_method), [form.payment_method]);

    useEffect(() => { setResult(null); }, [form.payment_method]);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setSubmitting(true);
        setResult(null);
        try {
            const { data } = await api.post("/public/signup/", form);
            // Stripe/PayPal: redirect to checkout
            if (data.checkout_url) {
                window.location.href = data.checkout_url;
                return;
            }
            // Offline: show invoice info
            setResult(data);
        } catch (err: any) {
            const msg = err?.response?.data || { detail: "Signup failed" };
            setResult(msg);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="mx-auto max-w-xl">
            <h1 className="text-xl font-semibold mb-4">Create your company</h1>
            <form onSubmit={onSubmit} className="space-y-4 bg-white rounded-xl border p-6">
                <div className="grid gap-3">
                    <label className="text-sm">Email</label>
                    <input className="rounded-md border px-3 py-2" type="email" required
                        value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="grid gap-3">
                    <label className="text-sm">Password</label>
                    <input className="rounded-md border px-3 py-2" type="password" required
                        value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
                </div>
                <div className="grid gap-3">
                    <label className="text-sm">Company name</label>
                    <input className="rounded-md border px-3 py-2" required
                        value={form.company_name} onChange={e => setForm({ ...form, company_name: e.target.value })} />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-sm">Plan</label>
                        <input className="mt-1 w-full rounded-md border px-3 py-2" value={form.plan_code}
                            onChange={e => setForm({ ...form, plan_code: e.target.value })} />
                    </div>
                    <div>
                        <label className="text-sm">Interval</label>
                        <select className="mt-1 w-full rounded-md border px-3 py-2" value={form.interval}
                            onChange={e => setForm({ ...form, interval: e.target.value })}>
                            <option value="month">Monthly</option>
                            <option value="year">Yearly</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-sm">Currency</label>
                        <input className="mt-1 w-full rounded-md border px-3 py-2" value={form.currency}
                            onChange={e => setForm({ ...form, currency: e.target.value })} />
                    </div>
                    <div>
                        <label className="text-sm">Payment method</label>
                        <select className="mt-1 w-full rounded-md border px-3 py-2"
                            value={form.payment_method}
                            onChange={e => setForm({ ...form, payment_method: e.target.value as any })}>
                            <option value="offline_cash">Offline – Cash</option>
                            <option value="offline_wire">Offline – Wire</option>
                            <option value="stripe">Stripe</option>
                            <option value="paypal">PayPal</option>
                        </select>
                    </div>
                    {isOnline && (
                        <div className="col-span-2">
                            <label className="text-sm">Price ID (from plans API)</label>
                            <input className="mt-1 w-full rounded-md border px-3 py-2" type="number"
                                value={form.price_id ?? ""} onChange={e => setForm({ ...form, price_id: Number(e.target.value) || undefined })} />
                            <p className="text-xs text-slate-500 mt-1">For Stripe/PayPal, send the plan price id (e.g., 2) you saw in /api/public/plans/.</p>
                        </div>
                    )}
                </div>

                <button disabled={submitting}
                    className="rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-60">
                    {submitting ? "Creating…" : "Create account"}
                </button>
            </form>

            {result && (
                <div className="mt-6 rounded-xl border bg-white p-6">
                    <pre className="text-sm overflow-auto">{JSON.stringify(result, null, 2)}</pre>
                </div>
            )}
        </div>
    );
}
