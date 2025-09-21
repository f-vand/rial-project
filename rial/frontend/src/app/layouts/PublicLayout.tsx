import { Link, Outlet } from "react-router-dom";

export default function PublicLayout() {
    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <header className="border-b bg-white">
                <div className="mx-auto max-w-6xl px-4 h-14 flex items-center justify-between">
                    <Link to="/" className="font-semibold">Rial</Link>
                    <nav className="flex items-center gap-4 text-sm">
                        <Link to="/plans" className="hover:underline">Plans</Link>
                        <Link to="/login" className="rounded-md border px-3 py-1.5 hover:bg-slate-100">Login</Link>
                    </nav>
                </div>
            </header>
            <main className="mx-auto max-w-6xl px-4 py-8">
                <Outlet />
            </main>
            <footer className="mt-16 border-t py-6 text-center text-xs text-slate-500">
                © {new Date().getFullYear()} Rial — FINTRAC compliant MSB portal
            </footer>
        </div>
    );
}
