import { createBrowserRouter } from "react-router-dom";
import PublicLayout from "@/app/layouts/PublicLayout";
import AppLayout from "@/app/layouts/AppLayout";
import Plans from "@/app/pages/Plans";
import Signup from "@/app/pages/Signup";
import Login from "@/app/pages/Login";
import CheckoutReturn from "@/app/pages/CheckoutReturn";
import Dashboard from "@/app/pages/Dashboard";
import CompanyProfile from "@/app/pages/CompanyProfile";
import Billing from "@/app/pages/Billing";
import { RequireAuth } from "./secure";

export const router = createBrowserRouter([
    {
        element: <PublicLayout />,
        children: [
            { path: "/", element: <Plans /> }, // simple landing uses Plans
            { path: "/plans", element: <Plans /> },
            { path: "/signup", element: <Signup /> },
            { path: "/login", element: <Login /> },
            { path: "/checkout/return", element: <CheckoutReturn /> },
        ],
    },
    {
        path: "/app",
        element: <RequireAuth><AppLayout /></RequireAuth>,
        children: [
            { index: true, element: <Dashboard /> },
            { path: "company", element: <CompanyProfile /> },
            { path: "billing", element: <Billing /> },
        ],
    },
]);
