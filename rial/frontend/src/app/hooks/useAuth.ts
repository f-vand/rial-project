import { useCallback, useEffect, useState } from "react";
import api, { setTokens, hasAuth } from "@/api/client";

type Profile = {
    email: string;
    first_name?: string;
    last_name?: string;
    role?: string;
};

export function useAuth() {
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState<boolean>(hasAuth());

    const fetchProfile = useCallback(async () => {
        if (!hasAuth()) { setProfile(null); setLoading(false); return; }
        try {
            const { data } = await api.get("/auth/user/");
            setProfile(data);
        } catch {
            // token invalid
            setTokens(null, null);
            setProfile(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchProfile(); }, [fetchProfile]);

    const login = useCallback(async (email: string, password: string) => {
        const { data } = await api.post("/auth/login/", { email, password });
        // dj-rest-auth (JWT mode) returns { access, refresh }
        setTokens(data.access, data.refresh);
        await fetchProfile();
    }, [fetchProfile]);

    const logout = useCallback(async () => {
        try { await api.post("/auth/logout/"); } catch { }
        setTokens(null, null);
        setProfile(null);
    }, []);

    return { profile, loading, login, logout, isAuthed: !!profile };
}
