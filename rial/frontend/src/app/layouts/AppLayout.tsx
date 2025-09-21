import { Outlet, Link, NavLink } from "react-router-dom";
import { useAuth } from "@/app/hooks/useAuth";
import CompanySwitcher from "@/app/widgets/CompanySwitcher";

export default function AppLayout() {
    const { profile, logout } = useAuth();
    return (
        <div className="min-h-screen grid grid-cols-[240px_1fr]">
            <aside className="bg-white border-r">
                <div className="p-4 font-semibold">Rial</div>
                <nav className="px-2 text-sm space-y-1">
                    <NavLink to="/app" end className={({ isActive }) => baseLink(isActive)}>Dashboard</NavLink>
                    <NavLink to="/app/company" className={({ isActive }) => baseLink(isActive)}>Company</NavLink>
                    <NavLink to="/app/billing" className={({ isActive }) => baseLink(isActive)}>Billing</NavLink>
                </nav>
            </aside>
            <div className="min-h-screen">
                <header className="h-14 border-b bg-white flex items-center justify-between px-4">
                    <CompanySwitcher />
                    <div className="flex items-center gap-3 text-sm">
                        <span className="text-slate-600">{profile?.email}</span>
                        <button onClick={logout} className="rounded-md border px-3 py-1.5 hover:bg-slate-100">Logout</button>
                    </div>
                </header>
                <main className="p-6">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

function baseLink(active: boolean) {
    return `block rounded-md px-3 py-2 ${active ? "bg-slate-900 text-white" : "hover:bg-slate-100"}`;
}
