import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/app/hooks/useAuth";

export default function Login() {
    const nav = useNavigate();
    const { login } = useAuth();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [err, setErr] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setLoading(true);
        setErr(null);
        try {
            await login(email, password);
            nav("/app", { replace: true });
        } catch (e: any) {
            setErr(e?.response?.data?.detail || "Login failed");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="mx-auto max-w-sm bg-white border rounded-xl p-6">
            <h1 className="text-lg font-semibold mb-4">Login</h1>
            <form onSubmit={onSubmit} className="space-y-4">
                <div className="grid gap-2">
                    <label className="text-sm">Email</label>
                    <input className="rounded-md border px-3 py-2" type="email" required
                        value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="grid gap-2">
                    <label className="text-sm">Password</label>
                    <input className="rounded-md border px-3 py-2" type="password" required
                        value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
                {err && <div className="text-sm text-red-600">{err}</div>}
                <button disabled={loading} className="rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-60">
                    {loading ? "Signing in…" : "Sign in"}
                </button>
            </form>
        </div>
    );
}
