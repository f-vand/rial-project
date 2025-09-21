import { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/app/hooks/useAuth";

export function RequireAuth({ children }: { children: ReactNode }) {
    const { isAuthed, loading } = useAuth();
    if (loading) return <div className="p-6">Loading…</div>;
    if (!isAuthed) return <Navigate to="/login" replace />;
    return <>{children}</>;
}
