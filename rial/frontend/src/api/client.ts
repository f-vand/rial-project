import axios from "axios";

// Safely read env and provide a default for dev
const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? "http://localhost:8000";
const DEV_COMPANY_ID = import.meta.env.VITE_DEV_COMPANY_ID ? String(import.meta.env.VITE_DEV_COMPANY_ID) : null;

const api = axios.create({
    baseURL: `${API_BASE}/api`,
    withCredentials: false,
});

// --- token / company state (in-memory + localStorage sync) ---
let accessToken: string | null = localStorage.getItem("access") || null;
let refreshToken: string | null = localStorage.getItem("refresh") || null;
let currentCompanyId: string | null = localStorage.getItem("companyId") || DEV_COMPANY_ID || null;

export function setTokens(access: string | null, refresh: string | null) {
    accessToken = access;
    refreshToken = refresh;
    if (access) localStorage.setItem("access", access); else localStorage.removeItem("access");
    if (refresh) localStorage.setItem("refresh", refresh); else localStorage.removeItem("refresh");
}

export function setCompanyId(id: string | null) {
    currentCompanyId = id;
    if (id) localStorage.setItem("companyId", id); else localStorage.removeItem("companyId");
}
export function getCompanyId() { return currentCompanyId; }
export function hasAuth() { return !!accessToken; }

// --- request / response interceptors ---
api.interceptors.request.use((cfg) => {
    if (accessToken) cfg.headers.Authorization = `Bearer ${accessToken}`;
    if (currentCompanyId) cfg.headers["X-Company-ID"] = currentCompanyId;
    return cfg;
});

let refreshing: Promise<void> | null = null;
api.interceptors.response.use(
    (r) => r,
    async (err) => {
        const status = err?.response?.status;
        if (status === 401 && refreshToken) {
            if (!refreshing) {
                refreshing = axios
                    .post(`${API_BASE}/api/auth/jwt/refresh/`, { refresh: refreshToken })
                    .then((res) => {
                        const newAccess = res.data?.access as string | undefined;
                        if (newAccess) setTokens(newAccess, refreshToken);
                    })
                    .finally(() => { refreshing = null; });
            }
            await refreshing;
            return api.request(err.config);
        }
        throw err;
    }
);

export default api;





// import axios from "axios";

// const api = axios.create({
//     baseURL: `${import.meta.env.VITE_API_BASE}/api`,
//     withCredentials: false,
// });

// // --- token / company state (simple in-memory + localStorage sync) ---
// let accessToken: string | null = localStorage.getItem("access") || null;
// let refreshToken: string | null = localStorage.getItem("refresh") || null;
// let currentCompanyId: string | null =
//     localStorage.getItem("companyId") || import.meta.env.VITE_DEV_COMPANY_ID || null;

// export function setTokens(access: string | null, refresh: string | null) {
//     accessToken = access;
//     refreshToken = refresh;
//     if (access) localStorage.setItem("access", access); else localStorage.removeItem("access");
//     if (refresh) localStorage.setItem("refresh", refresh); else localStorage.removeItem("refresh");
// }
// export function setCompanyId(id: string | null) {
//     currentCompanyId = id;
//     if (id) localStorage.setItem("companyId", id); else localStorage.removeItem("companyId");
// }
// export function getCompanyId() { return currentCompanyId; }
// export function hasAuth() { return !!accessToken; }

// // --- request/response interceptors ---
// api.interceptors.request.use((cfg) => {
//     if (accessToken) cfg.headers.Authorization = `Bearer ${accessToken}`;
//     if (currentCompanyId) cfg.headers["X-Company-ID"] = currentCompanyId;
//     return cfg;
// });

// let refreshing: Promise<void> | null = null;
// api.interceptors.response.use(
//     (r) => r,
//     async (err) => {
//         const status = err?.response?.status;
//         if (status === 401 && refreshToken) {
//             if (!refreshing) {
//                 refreshing = axios
//                     .post(`${import.meta.env.VITE_API_BASE}/api/auth/jwt/refresh/`, { refresh: refreshToken })
//                     .then((res) => {
//                         const newAccess = res.data?.access as string | undefined;
//                         if (newAccess) setTokens(newAccess, refreshToken);
//                     })
//                     .finally(() => {
//                         refreshing = null;
//                     });
//             }
//             await refreshing;
//             return api.request(err.config);
//         }
//         throw err;
//     }
// );

// export default api;
